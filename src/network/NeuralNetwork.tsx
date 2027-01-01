import { useEffect, useMemo, useRef } from 'react'
import { invalidate, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { STOPS } from '../journey'
import { layoutFor } from '../world/path'
import { view } from '../world/view'
import { buildNetwork, buildRing } from './shapes'
import {
  CORE_FRAG, CORE_VERT, LINE_FRAG, LINE_VERT, NODE_FRAG, NODE_VERT, POKE_SLOTS,
  RING_FRAG, RING_VERT,
} from './shaders'
import { resetSunMood, setSunMoodUI, sunMood, type SunPhase } from './sunMood'
import { clock, LOOP, weights } from './timeline'

const AMBER = new THREE.Vector3(1, 0.55, 0.18)
const PALE = new THREE.Vector3(1, 0.86, 0.66)
const ICE = new THREE.Vector3(0.2, 0.55, 1)

const CORE_WARN2 = new THREE.Vector3(1.0, 0.20, 0.06)
const CORE_ANGRY = new THREE.Vector3(1.0, 0.09, 0.08)
const CORE_OVER = new THREE.Vector3(1.0, 0.14, 0.12)

const HEART_CALM = new THREE.Vector3(1.0, 0.95, 0.90)
const HEART_WARN2 = new THREE.Vector3(1.0, 0.93, 0.88)
const HEART_ANGRY = new THREE.Vector3(1.0, 0.90, 0.86)
const HEART_OVER = new THREE.Vector3(1.0, 0.94, 0.92)

const RING_CALM = new THREE.Vector3(1.0, 0.58, 0.20)
const RING_WARN2 = new THREE.Vector3(1.0, 0.28, 0.10)
const RING_ANGRY = new THREE.Vector3(1.0, 0.16, 0.14)
const RING_OVER = new THREE.Vector3(1.0, 0.22, 0.18)

const tmpA = new THREE.Vector3()
const tmpB = new THREE.Vector3()

/** How deep a poke presses into the sun, in shares of its radius. */
const POKE_AMP = 0.28
/** Seconds a poke keeps sloshing before its slot retires. */
const POKE_LIFE = 7
const POKE_FADE_MAX = 0.4
const POKE_HIT_DESKTOP = 1.05
const POKE_HIT_COARSE = 1.12
/** Pixels a press may wander and still count as a tap. */
const TAP_SLACK = 10

/** Rogue sun timing and shape parameters (see spec). */
const POKE_WINDOW = 12.0
const POKE_THRESHOLD = 6
const WARN_IDLE_DECAY = 4.0
const ANGRY_BASE_HOLD = 9.0
const ANGRY_EXTEND = 6.0
const ANGRY_MAX_HOLD = 18.0
const CALM_DURATION = 3.0
const CALM_TEXT_AT = 0.75
const CALM_EYEBROW_FADE_AT = 1.7
const CALM_EYEBROW_END_AT = 2.2
const CALM_RING_END_AT = 2.0
const SCALE_CALM = 1.75
const SCALE_SURGE = 1.88
const SCALE_ANGRY = 1.82
const SCALE_ANGRY_PORTRAIT = 1.79
const SHAPE_ANGRY = 0.85
const SHAPE_PORTRAIT_CAP = 0.78
const SHAPE_STILL_ANGRY = 0.65

const ray = new THREE.Raycaster()
const ndc = new THREE.Vector2()
const ball = new THREE.Sphere()
const hit = new THREE.Vector3()

const RINGS = [
  { radius: 1.24, segments: 260, tilt: [0.35, 0, 0.18], speed: 0.1 },
  { radius: 1.36, segments: 200, tilt: [1.2, 0, -0.35], speed: -0.07 },
  { radius: 0.56, segments: 130, tilt: [-0.7, 0, 0.5], speed: 0.22 },
] as const

function blendRogueVec(
  out: THREE.Vector3,
  calm: THREE.Vector3,
  warn2: THREE.Vector3,
  angry: THREE.Vector3,
  over: THREE.Vector3,
  agitation: number,
  anger: number,
  rage: number,
) {
  const wT = Math.min(agitation / 0.85, 1)
  tmpA.copy(calm).lerp(warn2, wT)
  tmpB.copy(angry).lerp(over, rage)
  return out.copy(tmpA).lerp(tmpB, anger)
}

function createMaterials() {
  // Uniform objects in `shared` are used by every material, so one write updates all.
  const shared = {
    uTime: { value: 0 },
    uFlowPhase: { value: 0 },
    uLoop: { value: 0 },
    uWake: { value: 0 },
    uCalm: { value: 0 },
    uDist: { value: 4 },
    uAspect: { value: 1 },
    uHover: { value: 0 },
    uPointer: { value: new THREE.Vector2() },
    uText: { value: new THREE.Vector2() },
    uTextOn: { value: 1 },
    uFloor: { value: -100 },
    uPixel: { value: 900 },
    uPulse: { value: 0 },
    uAgitation: { value: 0 },
    uAnger: { value: 0 },
    uRage: { value: 0 },
    uRogueShape: { value: 0 },
    uMotion: { value: 1 },
    uPointMul: { value: 1 },
    uPokeDir: { value: Array.from({ length: POKE_SLOTS }, () => new THREE.Vector4(0, 0, 0, -1)) },
    uPokePrev: { value: Array.from({ length: POKE_SLOTS }, () => new THREE.Vector4(0, 0, 0, -1)) },
    uPokeFade: { value: Array.from({ length: POKE_SLOTS }, () => new THREE.Vector2(-1, 0)) },
    uPokeMode: { value: Array.from({ length: POKE_SLOTS }, () => new THREE.Vector2(0, 1)) },
    uPokePrevMode: { value: Array.from({ length: POKE_SLOTS }, () => new THREE.Vector2(0, 1)) },
    uShockDir: { value: new THREE.Vector4(0, 0, 0, -1) },
    uPokeAmp: { value: POKE_AMP },
  }
  const make = (
    vertexShader: string,
    fragmentShader: string,
    own: Record<string, THREE.IUniform>,
  ) =>
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { ...shared, ...own },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  const one = () => ({ uOpacity: { value: 1 }, uBoost: { value: 1 } })
  return {
    shared,
    nodes: make(NODE_VERT, NODE_FRAG, one()),
    lines: make(LINE_VERT, LINE_FRAG, one()),
    ring: make(RING_VERT, RING_FRAG, {
      uOpacity: { value: 1 },
      uColor: { value: RING_CALM.clone() },
    }),
    core: make(CORE_VERT, CORE_FRAG, {
      uOpacity: { value: 1 },
      uSize: { value: 1 },
      uColor: { value: new THREE.Vector3() },
      uHeartColor: { value: HEART_CALM.clone() },
      uGlowGain: { value: 0.9 },
    }),
  }
}

interface AttackTween {
  start: number
  dur: number
  fromAg: number
  toAg: number
  fromAng: number
  toAng: number
  fromSh: number
  toSh: number
}

interface RogueState {
  phase: SunPhase
  recentPokes: number[]
  lastPokeWall: number
  angryStart: number
  angryUntil: number
  calmStart: number
  extraPokes: number
  agitation: number
  anger: number
  rage: number
  rogueShape: number
  surgeFrom: number
  attack: AttackTween | null
  gazeX: number
  gazeY: number
  gazeWall: number
  stillTimer: number
}

type SharedUniforms = ReturnType<typeof createMaterials>['shared']

function clearPokes(shared: SharedUniforms) {
  for (let i = 0; i < POKE_SLOTS; i++) {
    shared.uPokeDir.value[i].w = -1
    shared.uPokePrev.value[i].w = -1
    shared.uPokeFade.value[i].set(-1, 0)
    shared.uPokeMode.value[i].set(0, 1)
    shared.uPokePrevMode.value[i].set(0, 1)
  }
  shared.uShockDir.value.w = -1
}

function hardResetRogue(r: RogueState, shared: SharedUniforms) {
  if (r.stillTimer) { window.clearTimeout(r.stillTimer); r.stillTimer = 0 }
  r.phase = 'calm'
  r.recentPokes.length = 0
  r.lastPokeWall = -Infinity
  r.angryStart = 0
  r.angryUntil = 0
  r.calmStart = 0
  r.extraPokes = 0
  r.agitation = 0
  r.anger = 0
  r.rage = 0
  r.rogueShape = 0
  r.surgeFrom = SCALE_CALM
  r.attack = null
  r.gazeWall = -Infinity
  clearPokes(shared)
  resetSunMood()
}

interface Props {
  count: number
  still: boolean
  bloom: boolean
  pointMul: number
}

export function NeuralNetwork({ count, still, bloom, pointMul }: Props) {
  const network = useMemo(() => buildNetwork(count), [count])
  const rings = useMemo(() => RINGS.map((r, i) => buildRing(r.radius, r.segments, 40 + i)), [])
  const mats = useMemo(createMaterials, [])

  const place = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  const coreRef = useRef<THREE.Mesh>(null)
  const ringRefs = useRef<(THREE.Group | null)[]>([])
  const pointer = useRef({ x: 0, y: 0, active: 0 })
  const time = useRef({ now: 0, pulse: 0, flowPhase: 0, corePhase: 0 })
  const poke = useRef({
    press: null as null | { id: number; x: number; y: number },
    last: -1,
    rate: 0,
  })
  const rogue = useRef<RogueState>({
    phase: 'calm',
    recentPokes: [],
    lastPokeWall: -Infinity,
    angryStart: 0,
    angryUntil: 0,
    calmStart: 0,
    extraPokes: 0,
    agitation: 0,
    anger: 0,
    rage: 0,
    rogueShape: 0,
    surgeFrom: SCALE_CALM,
    attack: null,
    gazeX: 0,
    gazeY: 0,
    gazeWall: -Infinity,
    stillTimer: 0,
  })
  const cam = useRef<THREE.PerspectiveCamera | null>(null)
  const coarseRef = useRef(false)
  const hoverRef = useRef(true)

  useEffect(() => () => {
    network.points.dispose()
    network.lines.dispose()
  }, [network])

  useEffect(() => {
    coarseRef.current = window.matchMedia('(pointer: coarse)').matches
    hoverRef.current = window.matchMedia('(hover: hover)').matches
  }, [])

  // Clear rogue state and any reduced-motion timer on unmount.
  useEffect(() => {
    const r = rogue.current
    return () => {
      if (r.stillTimer) { window.clearTimeout(r.stillTimer); r.stillTimer = 0 }
      resetSunMood()
    }
  }, [])

  // A tap on the rising sun pokes it. 6+ valid pokes in 12s trigger the rogue
  // state. Links and buttons keep their own clicks, and drags never poke.
  useEffect(() => {
    const s = poke.current
    const r = rogue.current
    const { shared } = mats

    const interactive = (target: EventTarget | null) =>
      target instanceof Element && !!target.closest('a, button, input, select, textarea, [role="button"]')

    const prunePokes = (wall: number) => {
      const arr = r.recentPokes
      while (arr.length > 0 && wall - arr[0] > POKE_WINDOW) arr.shift()
    }

    const isFading = (i: number, now: number) =>
      shared.uPokePrev.value[i].w >= 0 &&
      shared.uPokeFade.value[i].x >= 0 &&
      now - shared.uPokeFade.value[i].x < shared.uPokeFade.value[i].y

    const insertPoke = (now: number, fade: number, mode: number, str: number) => {
      const dirs = shared.uPokeDir.value
      const prevs = shared.uPokePrev.value
      const fades = shared.uPokeFade.value
      const modes = shared.uPokeMode.value
      const prevModes = shared.uPokePrevMode.value
      let slot = -1
      let oldest = Infinity
      for (let i = 0; i < POKE_SLOTS; i++) {
        if (isFading(i, now)) continue
        if (dirs[i].w < 0) { slot = i; break }
        if (dirs[i].w < oldest) { oldest = dirs[i].w; slot = i }
      }
      if (slot < 0) {
        let least = Infinity
        for (let i = 0; i < POKE_SLOTS; i++) {
          const left = fades[i].x + fades[i].y - now
          if (left < least) { least = left; slot = i }
        }
      }
      const dir = dirs[slot]
      if (dir.w >= 0) {
        prevs[slot].set(dir.x, dir.y, dir.z, dir.w)
        prevModes[slot].copy(modes[slot])
        fades[slot].set(now, fade)
      } else if (!isFading(slot, now)) {
        prevs[slot].w = -1
        fades[slot].set(-1, 0)
      }
      dir.set(hit.x, hit.y, hit.z, now)
      modes[slot].set(mode, str)
    }

    const easeOutActivePokes = (now: number, dur: number) => {
      const dirs = shared.uPokeDir.value
      const prevs = shared.uPokePrev.value
      const fades = shared.uPokeFade.value
      const modes = shared.uPokeMode.value
      const prevModes = shared.uPokePrevMode.value
      for (let i = 0; i < POKE_SLOTS; i++) {
        if (dirs[i].w >= 0) {
          prevs[i].set(dirs[i].x, dirs[i].y, dirs[i].z, dirs[i].w)
          prevModes[i].copy(modes[i])
          fades[i].set(now, dur)
          dirs[i].w = -1
        }
      }
    }

    const scheduleStillCalm = (delayMs: number, announceCalm: boolean) => {
      if (r.stillTimer) window.clearTimeout(r.stillTimer)
      r.stillTimer = window.setTimeout(() => {
        r.stillTimer = 0
        r.phase = 'calm'
        r.agitation = 0
        r.anger = 0
        r.rage = 0
        r.rogueShape = 0
        r.extraPokes = 0
        sunMood.agitation = 0
        sunMood.anger = 0
        sunMood.rage = 0
        sunMood.rogueShape = 0
        setSunMoodUI('calm', 'none', false, announceCalm ? 'calm' : '')
        invalidate()
      }, Math.max(0, delayMs))
    }

    const down = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0 || interactive(e.target)) return
      s.press = { id: e.pointerId, x: e.clientX, y: e.clientY }
    }
    const move = (e: PointerEvent) => {
      if (s.press?.id !== e.pointerId) return
      if (Math.hypot(e.clientX - s.press.x, e.clientY - s.press.y) > TAP_SLACK) s.press = null
    }
    const up = (e: PointerEvent) => {
      if (s.press?.id !== e.pointerId) return
      s.press = null
      const now = shared.uTime.value
      const gap = Math.max(now - s.last, 1 / 60)
      s.last = now
      s.rate = Math.max(1 / gap, s.rate * Math.exp(-gap * 3))
      const fade = Math.min((0.9 * POKE_SLOTS) / s.rate, POKE_FADE_MAX)
      if (!place.current || !spin.current || !cam.current || !place.current.visible) return
      if (view.at.index < STOPS.length - 2) return
      ndc.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2)
      ray.setFromCamera(ndc, cam.current)
      ball.center.copy(place.current.position)
      ball.radius = place.current.scale.x * (coarseRef.current ? POKE_HIT_COARSE : POKE_HIT_DESKTOP)
      if (!ray.ray.intersectSphere(ball, hit) || hit.y < shared.uFloor.value) return

      // Store poke direction in spinning network local space.
      spin.current.updateWorldMatrix(true, false)
      spin.current.worldToLocal(hit).normalize()

      const wall = performance.now() / 1000
      r.gazeX = ndc.x
      r.gazeY = ndc.y
      r.gazeWall = wall
      r.lastPokeWall = wall
      prunePokes(wall)

      if (r.phase === 'angry' || r.phase === 'overdrive') {
        r.extraPokes++
        r.rage = Math.min(1, r.rage + 0.34)
        r.angryUntil = Math.min(r.angryStart + ANGRY_MAX_HOLD, Math.max(r.angryUntil, wall + ANGRY_EXTEND))
        if (r.extraPokes >= 2 && r.phase !== 'overdrive') {
          r.phase = 'overdrive'
          setSunMoodUI('overdrive', 'overdrive', true)
        }
        if (still) {
          scheduleStillCalm((r.angryUntil - wall) * 1000, true)
          invalidate()
        } else {
          insertPoke(now, fade, 1, 1)
        }
        return
      }

      r.recentPokes.push(wall)
      const count = r.recentPokes.length

      if (count >= POKE_THRESHOLD) {
        r.recentPokes.length = 0
        r.phase = 'angry'
        r.extraPokes = 0
        r.angryStart = wall
        r.angryUntil = wall + ANGRY_BASE_HOLD
        r.rage = 0
        setSunMoodUI('angry', 'angry', true, 'angry')
        if (still) {
          r.agitation = 1
          r.anger = 1
          r.rogueShape = SHAPE_STILL_ANGRY
          r.attack = null
          sunMood.agitation = 1
          sunMood.anger = 1
          sunMood.rage = 0
          sunMood.rogueShape = SHAPE_STILL_ANGRY
          scheduleStillCalm(ANGRY_BASE_HOLD * 1000, true)
          invalidate()
        } else {
          r.surgeFrom = Math.max(SCALE_CALM, place.current.scale.x)
          r.attack = {
            start: wall,
            dur: 0.35,
            fromAg: r.agitation,
            toAg: 1,
            fromAng: r.anger,
            toAng: 1,
            fromSh: r.rogueShape,
            toSh: SHAPE_ANGRY,
          }
          easeOutActivePokes(now, 0.20)
          shared.uShockDir.value.set(hit.x, hit.y, hit.z, now)
        }
      } else if (count === 4 || count === 5) {
        const isWarn2 = count === 5
        const targetAg = isWarn2 ? 0.85 : 0.45
        const targetSh = isWarn2 ? 0.35 : 0.15
        if (isWarn2 && r.phase !== 'calming') {
          r.phase = 'warn'
          setSunMoodUI('warn', 'warn', false)
        }
        if (still) {
          r.agitation = targetAg
          r.rogueShape = targetSh
          r.attack = null
          sunMood.agitation = targetAg
          sunMood.rogueShape = targetSh
          scheduleStillCalm(WARN_IDLE_DECAY * 1000, false)
          invalidate()
        } else {
          if (r.phase !== 'calming') {
            r.attack = {
              start: wall,
              dur: isWarn2 ? 0.30 : 0.35,
              fromAg: r.agitation,
              toAg: targetAg,
              fromAng: r.anger,
              toAng: 0,
              fromSh: r.rogueShape,
              toSh: targetSh,
            }
          }
          insertPoke(now, fade, 0, r.phase === 'calming' ? 1 - r.anger : 1)
        }
      } else if (!still) {
        insertPoke(now, fade, 0, r.phase === 'calming' ? 1 - r.anger : 1)
      }
    }
    const cancel = () => { s.press = null }
    window.addEventListener('pointerdown', down, { passive: true })
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerup', up, { passive: true })
    window.addEventListener('pointercancel', cancel, { passive: true })
    return () => {
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
    }
  }, [still, mats])

  useEffect(() => {
    if (still || !window.matchMedia('(hover: hover)').matches) return
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = 1 - (e.clientY / window.innerHeight) * 2
      pointer.current.active = 1
    }
    const leave = () => { pointer.current.active = 0 }
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [still])

  useFrame(({ camera, size, gl }, delta) => {
    if (!place.current || !spin.current) return
    const dt = Math.min(delta, 0.05)
    const T = time.current
    const r = rogue.current
    const { shared } = mats
    cam.current = camera as THREE.PerspectiveCamera
    if (!still) T.now += dt

    const layout = layoutFor(size.width, size.height)
    const { index, flight } = view.at
    const last = STOPS.length - 1
    const isSun = index >= last - 1
    const rise = index === last ? 1 : isSun ? THREE.MathUtils.smoothstep(flight, 0.3, 1) : 0
    place.current.visible = index === 0 || rise > 0

    // Only the sun can be poked or go rogue. Wherever the sphere is not the
    // sun, hard-reset so nothing can ever bleed into the opening network.
    if (!isSun || !place.current.visible) {
      if (r.phase !== 'calm' || r.agitation > 0 || r.anger > 0 || r.rage > 0 || r.recentPokes.length > 0) {
        hardResetRogue(r, shared)
      } else {
        clearPokes(shared)
      }
      if (!place.current.visible) return
    }

    const wall = performance.now() / 1000
    const aspect = size.width / size.height
    const portrait = aspect < 0.9
    let calmAge = 0

    if (isSun) {
      const leaving = index < last && flight < 0.75
      if (leaving) {
        if (still) {
          hardResetRogue(r, shared)
        } else {
          r.attack = null
          const decay = Math.exp(-dt * 6)
          r.anger *= decay
          r.agitation *= decay
          r.rage *= decay
          r.rogueShape *= decay
          if (r.anger < 0.002) r.anger = 0
          if (r.agitation < 0.002) r.agitation = 0
          if (r.rage < 0.002) r.rage = 0
          if (r.rogueShape < 0.002) r.rogueShape = 0
          r.phase = 'calm'
          r.recentPokes.length = 0
          r.extraPokes = 0
          setSunMoodUI('calm', 'none', false, '')
        }
      } else if (!still) {
        const arr = r.recentPokes
        while (arr.length > 0 && wall - arr[0] > POKE_WINDOW) arr.shift()

        if (r.phase === 'angry' || r.phase === 'overdrive') {
          r.rage *= Math.exp(-dt / 3.5)
          if (r.rage < 0.002) r.rage = 0
          if (wall >= r.angryUntil) {
            r.phase = 'calming'
            r.calmStart = wall
            r.attack = null
            // Clearing the angry announcement lets a second rogue episode during the
            // calm-down be announced again; an unchanged live region says nothing.
            setSunMoodUI('calming', 'calming', true, '')
          }
        }

        if (r.phase === 'calming') {
          calmAge = wall - r.calmStart
          const prog = Math.min(calmAge / CALM_DURATION, 1)
          const sm = THREE.MathUtils.smootherstep(1 - prog, 0, 1)
          r.anger = sm
          r.agitation = sm
          r.rage *= Math.exp(-dt / 2.0)
          if (r.rage < 0.002) r.rage = 0
          r.rogueShape = (0.85 + 0.15 * r.rage) * sm
          const eyebrow = calmAge < CALM_EYEBROW_FADE_AT
            ? 'calming'
            : calmAge < CALM_EYEBROW_END_AT
              ? 'calming-fade'
              : 'none'
          setSunMoodUI('calming', eyebrow, calmAge < CALM_TEXT_AT)
          if (prog >= 1) {
            r.anger = 0
            r.agitation = 0
            r.rage = 0
            r.rogueShape = 0
            r.extraPokes = 0
            const activeWarn = wall - r.lastPokeWall <= WARN_IDLE_DECAY
            if (activeWarn && arr.length === 5) {
              r.phase = 'warn'
              setSunMoodUI('warn', 'warn', false, 'calm')
            } else {
              r.phase = 'calm'
              setSunMoodUI('calm', 'none', false, 'calm')
            }
          }
        } else if (r.attack) {
          const u = Math.min((wall - r.attack.start) / r.attack.dur, 1)
          const e = 1 - Math.pow(1 - u, 3)
          r.agitation = THREE.MathUtils.lerp(r.attack.fromAg, r.attack.toAg, e)
          r.anger = THREE.MathUtils.lerp(r.attack.fromAng, r.attack.toAng, e)
          r.rogueShape = THREE.MathUtils.lerp(r.attack.fromSh, r.attack.toSh, e)
          if (u >= 1) r.attack = null
        } else if (r.phase === 'angry' || r.phase === 'overdrive') {
          r.agitation = 1
          r.anger = 1
          r.rogueShape = 0.85 + 0.15 * r.rage
        } else {
          const activeWarn = wall - r.lastPokeWall <= WARN_IDLE_DECAY
          let targetAg = 0
          let targetSh = 0
          if (activeWarn && arr.length === 4) {
            targetAg = 0.45
            targetSh = 0.15
            if (r.phase === 'warn') {
              r.phase = 'calm'
              setSunMoodUI('calm', 'none', false)
            }
          } else if (activeWarn && arr.length === 5) {
            targetAg = 0.85
            targetSh = 0.35
            if (r.phase !== 'warn') {
              r.phase = 'warn'
              setSunMoodUI('warn', 'warn', false)
            }
          } else if (r.phase === 'warn') {
            r.phase = 'calm'
            setSunMoodUI('calm', 'none', false)
          }
          const damp = 1 - Math.exp(-dt * 1.4)
          r.agitation += (targetAg - r.agitation) * damp
          r.rogueShape += (targetSh - r.rogueShape) * damp
          r.anger *= 1 - damp
          if (r.agitation < 0.001) r.agitation = 0
          if (r.rogueShape < 0.001) r.rogueShape = 0
          if (r.anger < 0.001) r.anger = 0
        }
      }
    }

    const ag = isSun ? r.agitation : 0
    const ang = isSun ? r.anger : 0
    const rg = isSun ? r.rage : 0
    const rawShape = isSun ? r.rogueShape : 0
    const drawnShape = portrait ? Math.min(rawShape, SHAPE_PORTRAIT_CAP) : rawShape
    const warnT = Math.min(ag / 0.85, 1)

    sunMood.agitation = ag
    sunMood.anger = ang
    sunMood.rage = rg
    sunMood.rogueShape = drawnShape

    const enter = isSun ? 0 : THREE.MathUtils.smoothstep(flight, 0.05, 0.4)
    const calm = isSun ? 1 : THREE.MathUtils.smoothstep(flight, 0, 0.25)
    const loop = still ? 0 : (clock.hold ?? T.now % LOOP)
    const w = weights(loop, calm)
    const wake = still ? 1 : Math.min(T.now / 2.5, 1)

    if (!still) {
      if (isSun) {
        T.flowPhase += dt * (1.0 + 2.2 * ang + 0.8 * rg)
        T.corePhase += dt * (1.6 + 2.9 * warnT * (1 - ang) + 4.8 * ang + 1.8 * rg)
        T.pulse += dt * (0.11 + 0.20 * warnT * (1 - ang) + 0.44 * ang + 0.20 * rg)
      } else {
        T.flowPhase = T.now
        T.corePhase = T.now * 1.6
        T.pulse += dt * (0.11 + 0.08 * w.brain + 0.12 * w.ultron)
      }
    }

    shared.uTime.value = T.now
    shared.uFlowPhase.value = isSun ? T.flowPhase : T.now
    shared.uLoop.value = loop
    shared.uWake.value = wake
    shared.uCalm.value = calm
    shared.uPulse.value = T.pulse
    shared.uAspect.value = aspect
    shared.uPixel.value = size.height * gl.getPixelRatio()
    shared.uAgitation.value = ag
    shared.uAnger.value = ang
    shared.uRage.value = rg
    shared.uRogueShape.value = drawnShape
    shared.uMotion.value = still ? 0 : 1
    shared.uPointMul.value = pointMul
    shared.uPokeAmp.value = isSun ? Math.max(0.16, POKE_AMP - warnT * 0.12) : POKE_AMP

    // Tier 3 (!bloom) boosts angry crimson brightness so it stays vivid.
    const boost = isSun && !bloom ? 1 + 0.35 * ang : 1
    mats.nodes.uniforms.uBoost.value = boost
    mats.lines.uniforms.uBoost.value = boost

    shared.uText.value.set(...layout.text)
    shared.uTextOn.value = view.text

    const p = pointer.current
    const ease = 1 - Math.exp(-dt * 4)
    shared.uPointer.value.x += (p.x - shared.uPointer.value.x) * ease
    shared.uPointer.value.y += (p.y - shared.uPointer.value.y) * ease
    shared.uHover.value += (p.active * (isSun ? 0 : 1 - enter) - shared.uHover.value) * ease

    if (isSun) {
      const [x, y, z] = STOPS[last].origin
      place.current.position.set(x, y - 2.6 + rise * 4.5, z - 5)
      let scale = SCALE_CALM
      if (!still) {
        const holdScale = portrait ? SCALE_ANGRY_PORTRAIT : SCALE_ANGRY
        if ((r.phase === 'angry' || r.phase === 'overdrive') && r.angryStart > 0) {
          const age = wall - r.angryStart
          if (age < 0.25) {
            scale = THREE.MathUtils.lerp(r.surgeFrom, SCALE_SURGE, 1 - Math.pow(1 - age / 0.25, 3))
          } else if (age < 0.85) {
            scale = THREE.MathUtils.lerp(SCALE_SURGE, holdScale, THREE.MathUtils.smoothstep(age, 0.25, 0.85))
          } else {
            scale = holdScale
          }
        } else {
          scale = THREE.MathUtils.lerp(SCALE_CALM, holdScale, ang)
        }
      }
      place.current.scale.setScalar(scale)
      shared.uFloor.value = y
    } else {
      place.current.position.set(...layout.centre)
      place.current.scale.setScalar(1)
      shared.uFloor.value = -100
    }

    // Gaze tracking on Contact (calm tilts 0.22 / 0.16, blending to 0.28 / 0.20 when angry).
    if (isSun) {
      let gx = 0
      let gy = 0
      const touchGaze = !hoverRef.current || coarseRef.current
      if (!still) {
        if (!touchGaze) {
          gx = shared.uPointer.value.x
          gy = shared.uPointer.value.y
        } else if (ang > 0.001) {
          const decay = Math.max(0, 1 - (wall - r.gazeWall) / 2.0)
          gx = r.gazeX * decay + Math.sin(T.flowPhase * 0.7) * (1 - decay) * (0.16 / 0.28)
          gy = r.gazeY * decay
        }
      }
      place.current.rotation.y = gx * (touchGaze ? 0.28 * ang : THREE.MathUtils.lerp(0.22, 0.28, ang))
      place.current.rotation.x = -gy * (touchGaze ? 0.20 * ang : THREE.MathUtils.lerp(0.16, 0.20, ang))
      if (coreRef.current) {
        coreRef.current.position.set(gx * 0.14 * ang, gy * 0.14 * ang, 0)
      }
      if (!still) {
        spin.current.rotation.y += dt * (0.10 + 0.18 * warnT * (1 - ang) + 0.72 * ang + 0.38 * rg)
        spin.current.rotation.x = Math.sin(T.flowPhase * 1.9) * 0.16 * ang
        spin.current.rotation.z = Math.sin(T.now * 0.11) * 0.12 + Math.cos(T.flowPhase * 2.3) * 0.14 * ang
      } else {
        spin.current.rotation.x = 0
        spin.current.rotation.z = 0
      }
    } else {
      place.current.rotation.y = shared.uPointer.value.x * 0.22 * (1 - enter)
      place.current.rotation.x = -shared.uPointer.value.y * 0.16 * (1 - enter)
      if (coreRef.current) coreRef.current.position.set(0, 0, 0)
      spin.current.rotation.x = 0
      spin.current.rotation.y += dt * (still ? 0 : 0.1 + 0.06 * w.ultron)
      spin.current.rotation.z = Math.sin(T.now * 0.11) * 0.12
    }

    // Retire pokes that have settled and easings that have finished.
    for (let i = 0; i < POKE_SLOTS; i++) {
      if (shared.uPokeDir.value[i].w >= 0 && T.now - shared.uPokeDir.value[i].w > POKE_LIFE) {
        shared.uPokeDir.value[i].w = -1
      }
      const fade = shared.uPokeFade.value[i]
      if (shared.uPokePrev.value[i].w >= 0 && T.now - fade.x >= fade.y) {
        shared.uPokePrev.value[i].w = -1
        fade.set(-1, 0)
      }
    }
    if (shared.uShockDir.value.w >= 0 && T.now - shared.uShockDir.value.w > 0.85) {
      shared.uShockDir.value.w = -1
    }

    shared.uDist.value = camera.position.distanceTo(place.current.position)

    // Orbital containment rings.
    if (isSun) {
      const warnRing = THREE.MathUtils.smoothstep(ag, 0.45, 0.85)
      let ringOp: number
      if (still) {
        ringOp = ang > 0.5 ? (bloom ? 0.40 : 0.40 * (0.68 / 0.52)) : 0
      } else if (r.phase === 'calming') {
        const ringFade = 1 - Math.min(calmAge / CALM_RING_END_AT, 1)
        const base = bloom ? 0.52 : 0.68
        ringOp = base * ringFade * rise
      } else if (ang > 0.01) {
        const warnPart = warnRing * 0.18
        const angTarget = bloom ? THREE.MathUtils.lerp(0.52, 0.65, rg) : THREE.MathUtils.lerp(0.68, 0.78, rg)
        ringOp = THREE.MathUtils.lerp(warnPart, angTarget, ang) * rise
      } else {
        ringOp = warnRing * 0.18 * rise
      }
      mats.ring.uniforms.uOpacity.value = ringOp
      blendRogueVec(mats.ring.uniforms.uColor.value, RING_CALM, RING_WARN2, RING_ANGRY, RING_OVER, ag, ang, rg)
      const speedMul = 1.0 + 1.0 * warnRing * (1 - ang) + 4.5 * ang + 2.0 * rg
      const ringScale = 1.0 - 0.10 * ang - 0.05 * rg
      ringRefs.current.forEach((ring, i) => {
        if (!ring) return
        ring.rotation.y += dt * (still ? 0 : RINGS[i].speed * speedMul)
        ring.scale.setScalar(ringScale)
      })
    } else {
      const calmShare = w.sphere * THREE.MathUtils.smoothstep(wake, 0.6, 1)
      mats.ring.uniforms.uOpacity.value = calmShare * 0.42 * (1 - enter)
      mats.ring.uniforms.uColor.value.copy(RING_CALM)
      ringRefs.current.forEach((ring, i) => {
        if (!ring) return
        ring.rotation.y += dt * (still ? 0 : RINGS[i].speed)
        ring.scale.setScalar(1 + (1 - w.sphere) * 0.18)
      })
    }

    const core = mats.core.uniforms
    if (isSun) {
      const beat = still ? 1 : 1 + (0.06 + 0.03 * warnT * (1 - ang) + 0.10 * ang) * Math.sin(T.corePhase)
      const coreMul = !bloom ? 1 + 0.15 * ang : 1
      core.uSize.value = (0.5 + 0.22 * ang + 0.08 * rg) * coreMul * beat * place.current.scale.x
      core.uOpacity.value = THREE.MathUtils.smoothstep(wake, 0, 0.12) * rise
      blendRogueVec(core.uColor.value, AMBER, CORE_WARN2, CORE_ANGRY, CORE_OVER, ag, ang, rg)
      blendRogueVec(core.uHeartColor.value, HEART_CALM, HEART_WARN2, HEART_ANGRY, HEART_OVER, ag, ang, rg)
      core.uGlowGain.value = !bloom ? THREE.MathUtils.lerp(0.9, 1.15, ang) : 0.9
    } else {
      const beat = 1 + 0.06 * Math.sin(T.now * 1.6) + 0.05 * w.ultron * Math.sin(T.now * 2.7)
      core.uSize.value = (0.5 + 0.12 * w.brain) * beat * place.current.scale.x
      core.uOpacity.value = THREE.MathUtils.smoothstep(wake, 0, 0.12) * (1 - enter)
      core.uColor.value.set(0, 0, 0)
        .addScaledVector(AMBER, w.sphere)
        .addScaledVector(PALE, w.brain)
        .addScaledVector(ICE, w.ultron)
      core.uHeartColor.value.copy(HEART_CALM)
      core.uGlowGain.value = 0.9
    }
  })

  return (
    <>
      <group ref={place}>
        <group ref={spin}>
          <lineSegments geometry={network.lines} material={mats.lines} frustumCulled={false} />
          <points geometry={network.points} material={mats.nodes} frustumCulled={false} />
        </group>
        {RINGS.map((r, i) => (
          <group key={r.radius} rotation={[...r.tilt]}>
            <group ref={(g) => { ringRefs.current[i] = g }}>
              <lineSegments geometry={rings[i]} material={mats.ring} frustumCulled={false} />
            </group>
          </group>
        ))}
        <mesh ref={coreRef} material={mats.core} frustumCulled={false}>
          <planeGeometry args={[2, 2]} />
        </mesh>
      </group>
    </>
  )
}
