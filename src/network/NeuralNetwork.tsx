import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { STOPS } from '../journey'
import { layoutFor } from '../world/path'
import { view } from '../world/view'
import { buildNetwork, buildRing } from './shapes'
import {
  CORE_FRAG, CORE_VERT, LINE_FRAG, LINE_VERT, NODE_FRAG, NODE_VERT, POKE_SLOTS,
  RING_FRAG, RING_VERT,
} from './shaders'
import { clock, LOOP, weights } from './timeline'

const AMBER = new THREE.Vector3(1, 0.55, 0.18)
const PALE = new THREE.Vector3(1, 0.86, 0.66)
const ICE = new THREE.Vector3(0.2, 0.55, 1)

/** How deep a poke presses into the sun, in shares of its radius. */
const POKE_AMP = 0.28
/** Seconds a poke keeps sloshing before its slot retires. Late enough that the
 *  leftover motion is far below notice when it goes. */
const POKE_LIFE = 7
/** The ease-out window a stolen poke gets. Its length is set per click from
 *  the click rate: a slot comes round again after POKE_SLOTS clicks, so a
 *  window of 0.9 · POKE_SLOTS / rate always finishes before the slot is
 *  needed again — at any steady rate the stolen motion has gone by the time
 *  it is reused, and nothing is ever cut. The ceiling keeps the ease slow
 *  and readable at normal rates. The gap floor in the tap handler keeps the
 *  rate, and so this window, within reach. */
const POKE_FADE_MAX = 0.4
/** Hit radius in shares of the sphere's radius, matching what is drawn: the
 *  node shell, its gentle swell, and the extent of the point sprites. */
const POKE_HIT = 1.05
/** Pixels a press may wander and still count as a tap. Fingers are less steady. */
const TAP_SLACK = 10

const ray = new THREE.Raycaster()
const ndc = new THREE.Vector2()
const ball = new THREE.Sphere()
const hit = new THREE.Vector3()

const RINGS = [
  { radius: 1.24, segments: 260, tilt: [0.35, 0, 0.18], speed: 0.1 },
  { radius: 1.36, segments: 200, tilt: [1.2, 0, -0.35], speed: -0.07 },
  { radius: 0.56, segments: 130, tilt: [-0.7, 0, 0.5], speed: 0.22 },
] as const

function createMaterials() {
  // Uniform objects in `shared` are used by every material, so one write updates all.
  const shared = {
    uTime: { value: 0 },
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
    uPokeDir: { value: Array.from({ length: POKE_SLOTS }, () => new THREE.Vector4(0, 0, 0, -1)) },
    uPokePrev: { value: Array.from({ length: POKE_SLOTS }, () => new THREE.Vector4(0, 0, 0, -1)) },
    uPokeFade: { value: Array.from({ length: POKE_SLOTS }, () => new THREE.Vector2(-1, 0)) },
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
    ring: make(RING_VERT, RING_FRAG, { uOpacity: { value: 1 } }),
    core: make(CORE_VERT, CORE_FRAG, {
      uOpacity: { value: 1 },
      uSize: { value: 1 },
      uColor: { value: new THREE.Vector3() },
    }),
  }
}

interface Props {
  count: number
  still: boolean
}

export function NeuralNetwork({ count, still }: Props) {
  const network = useMemo(() => buildNetwork(count), [count])
  const rings = useMemo(() => RINGS.map((r, i) => buildRing(r.radius, r.segments, 40 + i)), [])
  const mats = useMemo(createMaterials, [])

  const place = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  const ringRefs = useRef<(THREE.Group | null)[]>([])
  const pointer = useRef({ x: 0, y: 0, active: 0 })
  const time = useRef({ now: 0, pulse: 0 })
  const poke = useRef({
    press: null as null | { id: number; x: number; y: number },
    /** When the last poke landed, and the fastest click rate of late, in
     *  clicks per second. The memory decays, so a burst sets the rate from
     *  its very first click. */
    last: -1,
    rate: 0,
  })
  const cam = useRef<THREE.PerspectiveCamera | null>(null)

  useEffect(() => () => {
    network.points.dispose()
    network.lines.dispose()
  }, [network])

  // A tap on the rising sun pokes it, like a finger pressed into a water
  // balloon. Links and buttons keep their own clicks, and a press that wanders
  // was a swipe for the page, so it never pokes. With reduced motion there is
  // no wobble to give.
  useEffect(() => {
    if (still) return
    const s = poke.current
    const { shared } = mats
    const interactive = (target: EventTarget | null) =>
      target instanceof Element && !!target.closest('a, button, input, select, textarea, [role="button"]')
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
      // Every tap pokes at once, however fast the visitor clicks: nothing is
      // ever dropped or delayed. A slot in use eases its previous poke out
      // over a short window, so motion already in progress is never cut off
      // in a single frame.
      // How long a stolen poke may take to ease out: short enough to always
      // finish before this slot comes round again (POKE_SLOTS clicks later),
      // long enough to read as smooth. The rate is the fastest of this
      // click's interval and a decaying memory of the ones before it, and
      // every tap counts, even one that misses the sphere, so the window is
      // always sized for the clicking speed of the moment. The gap is floored
      // at one frame, so clicks landing inside the same frame cannot inflate
      // the rate and collapse the window to a cut.
      const now = shared.uTime.value
      const gap = Math.max(now - s.last, 1 / 60)
      s.last = now
      s.rate = Math.max(1 / gap, s.rate * Math.exp(-gap * 3))
      const fade = Math.min((0.9 * POKE_SLOTS) / s.rate, POKE_FADE_MAX)
      if (!place.current || !spin.current || !cam.current || !place.current.visible) return
      // Only the sun can be poked; elsewhere a tap belongs to the page.
      if (view.at.index < STOPS.length - 2) return
      ndc.set((e.clientX / window.innerWidth) * 2 - 1, 1 - (e.clientY / window.innerHeight) * 2)
      ray.setFromCamera(ndc, cam.current)
      ball.center.copy(place.current.position)
      ball.radius = place.current.scale.x * POKE_HIT
      // Only the part of the sphere above the sea can be poked.
      if (!ray.ray.intersectSphere(ball, hit) || hit.y < shared.uFloor.value) return
      // Store the poke in the spinning network's own space, so the dent stays
      // fixed in the water as the sphere turns.
      spin.current.updateWorldMatrix(true, false)
      spin.current.worldToLocal(hit).normalize()
      const dirs = shared.uPokeDir.value
      const prevs = shared.uPokePrev.value
      const fades = shared.uPokeFade.value
      // Prefer an empty slot; failing that, one whose previous poke has
      // finished easing out, oldest first. Reusing one of those cuts nothing.
      let slot = -1
      let oldest = Infinity
      for (let i = 0; i < POKE_SLOTS; i++) {
        if (dirs[i].w >= 0 && fades[i].x >= 0 && now - fades[i].x < fades[i].y) continue
        if (dirs[i].w < 0) { slot = i; break }
        if (dirs[i].w < oldest) { oldest = dirs[i].w; slot = i }
      }
      if (slot < 0) {
        // Every slot still carries a poke that has not finished easing out,
        // which the window above makes all but impossible: take the one
        // closest to finished, where the leftover is smallest.
        let least = Infinity
        for (let i = 0; i < POKE_SLOTS; i++) {
          const left = fades[i].x + fades[i].y - now
          if (left < least) { least = left; slot = i }
        }
      }
      const dir = dirs[slot]
      if (dir.w >= 0) {
        prevs[slot].set(dir.x, dir.y, dir.z, dir.w)
        fades[slot].set(now, fade)
      } else {
        prevs[slot].w = -1
        fades[slot].set(-1, 0)
      }
      dir.set(hit.x, hit.y, hit.z, now)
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
    const { shared } = mats
    cam.current = camera as THREE.PerspectiveCamera
    if (!still) T.now += dt

    const layout = layoutFor(size.width, size.height)
    const { index, flight } = view.at
    const last = STOPS.length - 1
    // The network opens the journey, then returns at the end as the rising sun.
    const isSun = index >= last - 1
    const rise = index === last ? 1 : isSun ? THREE.MathUtils.smoothstep(flight, 0.3, 1) : 0
    place.current.visible = index === 0 || rise > 0
    // Only the sun can be poked. Wherever the sphere is not the sun, retire
    // every poke so no wobble can ever carry over to the opening network.
    if (!isSun || !place.current.visible) {
      for (let i = 0; i < POKE_SLOTS; i++) {
        shared.uPokeDir.value[i].w = -1
        shared.uPokePrev.value[i].w = -1
        shared.uPokeFade.value[i].set(-1, 0)
      }
    }
    if (!place.current.visible) return
    const enter = isSun ? 0 : THREE.MathUtils.smoothstep(flight, 0.05, 0.4)
    const calm = isSun ? 1 : THREE.MathUtils.smoothstep(flight, 0, 0.25)
    const loop = still ? 0 : (clock.hold ?? T.now % LOOP)
    const w = weights(loop, calm)
    const wake = still ? 1 : Math.min(T.now / 2.5, 1)

    T.pulse += dt * (0.11 + 0.08 * w.brain + 0.12 * w.ultron)
    shared.uTime.value = T.now
    shared.uLoop.value = loop
    shared.uWake.value = wake
    shared.uCalm.value = calm
    shared.uPulse.value = T.pulse
    shared.uAspect.value = size.width / size.height
    shared.uPixel.value = size.height * gl.getPixelRatio()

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
      place.current.scale.setScalar(1.75)
      shared.uFloor.value = y
    } else {
      place.current.position.set(...layout.centre)
      place.current.scale.setScalar(1)
      shared.uFloor.value = -100
    }
    place.current.rotation.y = shared.uPointer.value.x * 0.22 * (1 - enter)
    place.current.rotation.x = -shared.uPointer.value.y * 0.16 * (1 - enter)
    spin.current.rotation.y += dt * (still ? 0 : 0.1 + 0.06 * w.ultron)
    spin.current.rotation.z = Math.sin(T.now * 0.11) * 0.12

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

    shared.uDist.value = camera.position.distanceTo(place.current.position)

    const calmShare = w.sphere * THREE.MathUtils.smoothstep(wake, 0.6, 1)
    mats.ring.uniforms.uOpacity.value = isSun ? 0 : calmShare * 0.42 * (1 - enter)
    ringRefs.current.forEach((ring, i) => {
      if (!ring) return
      ring.rotation.y += dt * (still ? 0 : RINGS[i].speed)
      ring.scale.setScalar(1 + (1 - w.sphere) * 0.18)
    })

    const core = mats.core.uniforms
    const beat = 1 + 0.06 * Math.sin(T.now * 1.6) + 0.05 * w.ultron * Math.sin(T.now * 2.7)
    core.uSize.value = (0.5 + 0.12 * w.brain) * beat * place.current.scale.x
    core.uOpacity.value = THREE.MathUtils.smoothstep(wake, 0, 0.12) * (isSun ? rise : 1 - enter)
    core.uColor.value.set(0, 0, 0)
      .addScaledVector(AMBER, w.sphere)
      .addScaledVector(PALE, w.brain)
      .addScaledVector(ICE, w.ultron)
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
        <mesh material={mats.core} frustumCulled={false}>
          <planeGeometry args={[2, 2]} />
        </mesh>
      </group>
    </>
  )
}
