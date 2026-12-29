import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { Location, Vec } from '../journey'
import { view } from '../world/view'
import { HORSE_GREEN, HORSE_OUTER, type HorsePoint } from './lloydsHorse'
import { Place } from './Place'
import { Sketch } from './sketch'
import type { PlaceGeometry } from './sketch'

const HORSE = 0
const TOWER = 1
const GROUND = 2

type Look = { tint?: number; glow?: number }
type Point2 = readonly [number, number]

function inside(point: Point2, contour: readonly HorsePoint[]) {
  let hit = false
  for (let i = 0, j = contour.length - 1; i < contour.length; j = i++) {
    const [xi, yi] = contour[i]
    const [xj, yj] = contour[j]
    if ((yi > point[1]) !== (yj > point[1])
      && point[0] < (xj - xi) * (point[1] - yi) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

function horseRig([x, y]: Point2, wTail: number): readonly [number, number, number, number] {
  const wHip = x < 0.35 ? THREE.MathUtils.smoothstep(y, 0.08, 1.10) : 1
  const wFore = THREE.MathUtils.smoothstep(x, 0.68, 0.94) * (1 - THREE.MathUtils.smoothstep(y, 2.18, 2.38))
  const wNeck = THREE.MathUtils.smoothstep(y, 2.18, 2.50)
  return [wHip, wFore, wNeck, wTail]
}

/** The traced Lloyds emblem, Elizabeth Tower, and their shared ground. */
export function experience(density: number) {
  const s = new Sketch(13, density)
  const sets: number[] = []
  const towers: number[] = []
  const tintB: number[] = []
  const glowB: number[] = []
  const rigs: number[] = []

  const node = (
    at: Vec,
    look: Look = {},
    set = HORSE,
    bt = look.tint ?? 0,
    bg = look.glow ?? 0,
    rig: readonly [number, number, number, number] = [0, 0, 0, 0],
  ) => {
    const id = s.dot(at, look)
    sets.push(set)
    towers.push(...at)
    tintB.push(bt)
    glowB.push(bg)
    rigs.push(...rig)
    return id
  }

  const path = (points: Vec[], look: Look = {}, set = TOWER, step = 0.1, bt = look.tint ?? 0, bg = look.glow ?? 0) => {
    let last = node(points[0], look, set, bt, bg)
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]
      const b = points[i]
      const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step))
      for (let j = 1; j <= steps; j++) {
        const t = j / steps
        const at: Vec = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
        const id = node(at, look, set, bt, bg)
        s.link(last, id)
        last = id
      }
    }
  }
  const loop = (points: Vec[], look: Look = {}, set = TOWER, step = 0.1, bt = look.tint ?? 0, bg = look.glow ?? 0) =>
    path([...points, points[0]], look, set, step, bt, bg)

  const horseNode = (point: Point2, look: Look, wTail: number) =>
    node([point[0], point[1], 0], look, HORSE, 0, 0, horseRig(point, wTail))
  const trace = (
    contour: readonly HorsePoint[],
    look: Look,
    tailFor: (point: Point2, index: number) => number,
  ) => {
    const ids = contour.map((point, i) => horseNode(point, look, tailFor(point, i)))
    for (let i = 0; i < ids.length; i++) s.link(ids[i], ids[(i + 1) % ids.length])
    return ids
  }

  // Single flat silhouette at z = 0 keeps outlines sharp while orbiting.
  const outerTail = (_point: Point2, i: number) =>
    THREE.MathUtils.clamp((i - 57) / 3, 0, 1) * THREE.MathUtils.clamp((97 - i) / 3, 0, 1)
  trace(HORSE_OUTER, { tint: 0.96, glow: 0.10 }, outerTail)

  // Green print regions are traced separately so they remain emerald rather
  // than becoming part of the silver silhouette. HORSE_GREEN[2] is the tail.
  HORSE_GREEN.forEach((contour, region) => {
    const wTail = region === 2 ? 1 : 0
    trace(contour, { tint: 0, glow: 0.14 }, () => wTail)
    const minX = Math.min(...contour.map((p) => p[0]))
    const maxX = Math.max(...contour.map((p) => p[0]))
    const minY = Math.min(...contour.map((p) => p[1]))
    const maxY = Math.max(...contour.map((p) => p[1]))
    for (let i = 0; i < s.count(45); i++) {
      const point: HorsePoint = [s.between(minX, maxX), s.between(minY, maxY)]
      if (inside(point, contour)) horseNode(point, { tint: 0, glow: 0.08 }, wTail)
    }
  })

  // Sparse dark interior dots fill the flat z = 0 silhouette.
  const minX = Math.min(...HORSE_OUTER.map((p) => p[0]))
  const maxX = Math.max(...HORSE_OUTER.map((p) => p[0]))
  for (let i = 0; i < s.count(850); i++) {
    const point: HorsePoint = [s.between(minX, maxX), s.between(0, 3.25)]
    if (!inside(point, HORSE_OUTER)) continue
    const wTail = 1 - THREE.MathUtils.smoothstep(point[0], -1.24, -1.13)
    horseNode(point, { tint: s.between(0.3, 0.55), glow: 0 }, wTail)
  }
  const horseEnd = s.size

  const towerNode = (at: Vec, tint: number, glow = 0) => node(at, { tint: 0, glow: 0 }, TOWER, tint, glow)
  const towerPath = (points: Vec[], tint: number, glow = 0, step = 0.1) =>
    path(points, { tint: 0, glow: 0 }, TOWER, step / Math.pow(density, 0.25), tint, glow)
  const towerLoop = (points: Vec[], tint: number, glow = 0, step = 0.1) =>
    loop(points, { tint: 0, glow: 0 }, TOWER, step / Math.pow(density, 0.25), tint, glow)
  const rect = (x: number, y: number, z: number, w: number, d: number, tint: number, glow = 0) => {
    const a = w / 2
    const b = d / 2
    towerLoop([[x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b]], tint, glow)
  }
  const cx = 0.10
  const shaft = 0.31
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    towerPath([[cx + sx * shaft, 0, sz * shaft], [cx + sx * shaft, 1.72, sz * shaft]], 0.55)
  }
  for (const side of [-1, 1]) {
    for (const u of [-0.155, 0, 0.155]) {
      towerPath([[cx + u, 0, side * shaft], [cx + u, 1.72, side * shaft]], 0.28)
      towerPath([[cx + side * shaft, 0, u], [cx + side * shaft, 1.72, u]], 0.28)
    }
  }
  for (const y of [0, 0.42, 0.86, 1.30, 1.66, 1.72]) rect(cx, y, 0, shaft * 2, shaft * 2, y === 1.72 ? 0.65 : 0.25)
  for (let i = 0; i < s.count(600); i++) {
    const y = s.rnd() * 1.72
    const side = s.rnd() < 0.5 ? 1 : -1
    const u = s.between(-shaft, shaft)
    towerNode(s.rnd() < 0.5 ? [cx + u, y, side * shaft] : [cx + side * shaft, y, u], s.between(0.05, 0.22))
  }

  // Overhanging clock stage.
  const stage = 0.38
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
    towerPath([[cx + sx * stage, 1.70, sz * stage], [cx + sx * stage, 2.66, sz * stage]], 0.55)
  for (const y of [1.72, 2.48]) rect(cx, y, 0, stage * 2, stage * 2, 0.65)
  // Only the camera-facing +Z and +X dials are built. Additive blending has
  // no depth test, so hidden faces would otherwise show through the stage.
  const clockFace = (axis: 'x' | 'z', sign: number) => {
    const offset = sign * 0.395
    const point = (u: number, v: number): Vec => axis === 'z'
      ? [cx + sign * u, 2.10 + v, offset]
      : [cx + offset, 2.10 + v, -sign * u]
    for (const [radius, glow] of [[0.26, 0.1], [0.21, 0.02]] as const) {
      towerLoop(Array.from({ length: 32 }, (_, i): Vec => {
        const a = i / 32 * Math.PI * 2
        return point(Math.cos(a) * radius, Math.sin(a) * radius)
      }), 1, glow, 0.055)
    }
    towerLoop([point(-0.32, -0.32), point(0.32, -0.32), point(0.32, 0.32), point(-0.32, 0.32)], 0.55, 0, 0.07)
    for (let k = 0; k < 12; k++) {
      const a = k / 12 * Math.PI * 2
      towerPath([point(Math.cos(a) * 0.22, Math.sin(a) * 0.22), point(Math.cos(a) * 0.26, Math.sin(a) * 0.26)], 1, 0.1, 0.04)
    }
    // 10:10, measured clockwise from twelve.
    towerPath([point(0, 0), point(Math.sin(Math.PI / 3) * 0.20, Math.cos(Math.PI / 3) * 0.20)], 1, 0.25, 0.035)
    towerPath([point(0, 0), point(Math.sin(305 * Math.PI / 180) * 0.13, Math.cos(305 * Math.PI / 180) * 0.13)], 1, 0.25, 0.035)
    towerNode(point(0, 0), 1, 0.7)
  }
  clockFace('z', 1)
  clockFace('x', 1)

  // Stepped cornice, steep mansard roof, lantern, and needle spire.
  for (const [y, half] of [[2.48, 0.40], [2.54, 0.42], [2.60, 0.40]] as const) rect(cx, y, 0, half * 2, half * 2, 0.65)
  const roofHalf = (y: number) => 0.34 - 0.19 * (y - 2.60) / 0.38
  for (const y of [2.60, 2.72, 2.86, 2.98]) rect(cx, y, 0, roofHalf(y) * 2, roofHalf(y) * 2, 0.35)
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    towerPath([[cx + sx * 0.34, 2.60, sz * 0.34], [cx + sx * 0.15, 2.98, sz * 0.15]], 0.45)
  }
  for (const side of [-1, 1]) {
    towerPath([[cx, 2.60, side * 0.34], [cx, 2.98, side * 0.15]], 0.4)
    towerPath([[cx + side * 0.34, 2.60, 0], [cx + side * 0.15, 2.98, 0]], 0.4)
  }
  const lantern = 0.14
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
    towerPath([[cx + sx * lantern, 2.98, sz * lantern], [cx + sx * lantern, 3.16, sz * lantern]], 0.8)
  for (const side of [-1, 1]) {
    for (const u of [-0.07, 0.07]) {
      towerPath([[cx + u, 2.98, side * lantern], [cx + u, 3.16, side * lantern]], 0.7)
      towerPath([[cx + side * lantern, 2.98, u], [cx + side * lantern, 3.16, u]], 0.7)
    }
  }
  rect(cx, 2.98, 0, lantern * 2, lantern * 2, 0.7)
  rect(cx, 3.16, 0, lantern * 2, lantern * 2, 0.8)
  for (let i = 0; i < s.count(30); i++)
    towerNode([cx + s.between(-0.07, 0.07), s.between(3.03, 3.13), s.between(-0.07, 0.07)], 1, 0.9)
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
    towerPath([[cx + sx * 0.13, 3.16, sz * 0.13], [cx, 3.50, 0]], 0.85)
  for (const y of [3.16, 3.28, 3.40]) {
    const half = 0.13 * (1 - (y - 3.16) / 0.34)
    rect(cx, y, 0, half * 2, half * 2, 0.65)
  }
  towerPath([[cx, 3.50, 0], [cx, 3.58, 0]], 1, 0.55, 0.04)
  towerNode([cx, 3.58, 0], 1, 0.8)

  // A low Palace of Westminster wing and two bridge arches stay secondary.
  const wingX = -0.935
  rect(wingX, 0, 0, 1.43, 0.56, 0.25)
  rect(wingX, 0.58, 0, 1.43, 0.56, 0.3)
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
    towerPath([[wingX + sx * 0.715, 0, sz * 0.28], [wingX + sx * 0.715, 0.58, sz * 0.28]], 0.3)
  for (const z of [-0.28, 0.28]) towerPath([[-1.65, 0.58, z], [-0.22, 0.58, z]], 0.3)
  towerPath([[-1.65, 0.70, 0], [-0.22, 0.70, 0]], 0.35)
  for (const x of [-1.65, -0.22]) towerLoop([[x, 0.58, -0.28], [x, 0.70, 0], [x, 0.58, 0.28]], 0.3)
  for (let i = 0; i < 5; i++) {
    const x = -1.55 + i * 0.27
    towerPath([[x, 0, 0.285], [x, 0.48, 0.285], [x, 0.58, 0.285]], 0.2)
  }
  for (const x of [-1.30, -0.55]) {
    towerPath([[x, 0.70, 0], [x, 0.92, 0]], 0.25)
    towerNode([x, 0.92, 0], 0.3, 0.04)
  }
  for (const z of [0.18, 0.28]) {
    const arch = Array.from({ length: 17 }, (_, i): Vec => {
      const t = i / 16
      return [0.45 + 1.40 * t, 0.03 + 0.19 * Math.sin(Math.PI * t), z]
    })
    towerPath(arch, 0.18, 0.03, 0.08)
    for (const x of [0.45, 1.85]) towerPath([[x, 0, z], [x, 0.22, z]], 0.18)
  }
  const towerEnd = s.size

  // Shared plinth and constellation field.
  const ring = Array.from({ length: 72 }, (_, i): Vec => {
    const a = i / 72 * Math.PI * 2
    return [Math.cos(a) * 1.45, 0, Math.sin(a) * 1.05]
  })
  loop([...ring, ring[0]], { tint: 0.22, glow: 0.05 }, GROUND, 0.1 / Math.pow(density, 0.25), 0.12, 0.03)
  for (let i = 0; i < s.count(450); i++) {
    const a = s.rnd() * Math.PI * 2
    const r = 0.6 + 2.3 * Math.sqrt(s.rnd())
    const at: Vec = [Math.cos(a) * r, -0.14 * Math.pow((r - 0.6) / 2.3, 2), Math.sin(a) * r * 0.72]
    node(at, { tint: s.between(0.05, 0.18), glow: 0.14 * (s.rnd() ** 16) }, GROUND, s.between(0.08, 0.18), 0.02)
  }

  // Pair horse nodes to tower nodes in vertical height bands. Excess nodes
  // wrap within a band, so the morph has no orphaned horse vertices.
  const bands: number[][] = Array.from({ length: 16 }, () => [])
  const towerStart = horseEnd
  for (let id = towerStart; id < towerEnd; id++) {
    const band = THREE.MathUtils.clamp(Math.floor(s.at(id)[1] / 3.58 * bands.length), 0, bands.length - 1)
    bands[band].push(id)
  }
  const cursors = new Map<number, number>()
  const horseIds = Array.from({ length: horseEnd }, (_, i) => i).sort((a, b) => s.at(a)[1] - s.at(b)[1])
  for (const id of horseIds) {
    const y = s.at(id)[1] + (s.rnd() - 0.5) * 0.24
    let band = THREE.MathUtils.clamp(Math.floor(y / 3.58 * bands.length), 0, bands.length - 1)
    if (!bands[band].length) {
      band = bands.findIndex((list) => list.length > 0)
      for (let d = 1; d < bands.length; d++) {
        if (bands[band - d]?.length) band = band - d
        else if (bands[band + d]?.length) band = band + d
        if (bands[band].length) break
      }
    }
    const list = bands[band]
    const cursor = cursors.get(band) ?? 0
    const target = list[cursor % list.length]
    cursors.set(band, cursor + 1)
    towers.splice(id * 3, 3, ...s.at(target))
    tintB[id] = tintB[target]
    glowB[id] = glowB[target]
  }

  return s.finish(3, 0.24, [
    ['aTower', towers, 3], ['aSet', sets, 1],
    ['aTintB', tintB, 1], ['aGlowB', glowB, 1], ['aRig', rigs, 4],
  ])
}

const EXTRA = {
  defines: { EXPERIENCE: 1 },
  uniforms: {
    uRear: { value: 1 },
    uMorph: { value: 0 },
    uShimmer: { value: 0 },
    uStill: { value: 0 },
    uBoost: { value: 1.25 },
    uBaseB: { value: new THREE.Color('#3882DC') },
    uAccentB: { value: new THREE.Color('#FFE2A0') },
  },
}

type Amounts = { rear: number; morph: number; shimmer: number }

function amounts(at: Location, still: boolean, out: Amounts) {
  let rear = 1
  if (!still) {
    if (at.index < 2) rear = 0
    else if (at.index === 2) rear = THREE.MathUtils.clamp((at.flight - 0.64) / 0.36, 0, 1) * 0.68
    else if (at.index === 3) rear = 0.68 + THREE.MathUtils.clamp(at.hold / 0.18, 0, 1) * 0.32
  }
  let morph = at.index > 3 ? 1 : 0
  let shimmer = 0
  if (at.index === 3) {
    morph = still ? Number(at.hold >= 0.50) : THREE.MathUtils.smoothstep(at.hold, 0.38, 0.64)
    if (!still) {
      shimmer = THREE.MathUtils.smoothstep(at.hold, 0.22, 0.28)
        * (1 - THREE.MathUtils.smoothstep(at.hold, 0.46, 0.52))
    }
  }
  out.rear = rear
  out.morph = morph
  out.shimmer = shimmer
}

/** Experience is special: one geometry rears, then morphs into Big Ben. */
export function ExperiencePlace({ geometry, colors, still, boost }: {
  geometry: PlaceGeometry
  colors: readonly [string, string]
  still: boolean
  boost: boolean
}) {
  const current = useRef<Amounts>({ rear: 1, morph: 0, shimmer: 0 })
  useFrame(() => {
    amounts(view.at, still, current.current)
    EXTRA.uniforms.uRear.value = current.current.rear
    EXTRA.uniforms.uMorph.value = current.current.morph
    EXTRA.uniforms.uShimmer.value = current.current.shimmer
    EXTRA.uniforms.uStill.value = still ? 1 : 0
    // Additive lines and points need extra gain when bloom is disabled.
    EXTRA.uniforms.uBoost.value = boost ? 5 : 1.25
  })
  return <Place stop={3} geometry={geometry} colors={colors} still={still} extra={EXTRA} />
}
