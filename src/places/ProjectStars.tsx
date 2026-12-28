import { useEffect, useMemo, useRef } from 'react'
import { invalidate, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PROJECTS } from '../content'
import type { Vec } from '../journey'
import { direction } from '../network/shapes'
import { held, picks, places } from './picked'
import { Place } from './Place'
import { SHAPES } from './projectShapes'
import { Sketch } from './sketch'
import { JOINS, STARS } from './stars'

/** What a node belongs to. The shader reads these numbers. */
const BALL = 0
const SHAPE = 1
const JOIN = 2
const TECH = 3

const SIZE = 0.5

/** How strongly two projects are tied by the tech they share, 0 to 1. */
const TIES = STARS.map((_, a) => STARS.map((_, b) => {
  if (a === b || !PROJECTS[a] || !PROJECTS[b]) return 0
  const shared = PROJECTS[a].tech.filter((t) => PROJECTS[b].tech.includes(t)).length
  return shared && Math.min(1, 0.4 + 0.2 * shared)
}))

function build(density: number) {
  const s = new Sketch(14, density)
  const step = 0.085 / Math.sqrt(density)
  const shape: number[] = []
  const owner: number[] = []
  const part: number[] = []
  const d = new THREE.Vector3()
  const own = (id: number, target: Vec, star: number, other: number, along: number, kind: number, weight = 1) => {
    shape.splice(id * 3, 3, ...target)
    owner.splice(id * 3, 3, star, other, along)
    part.splice(id * 2, 2, kind, weight)
  }

  STARS.forEach((star, i) => {
    const near = (r: number): Vec => [star[0] + d.x * r, star[1] + d.y * r, star[2] + d.z * r]
    // The shape is drawn first, then its nodes are tucked into the ball they pour out of.
    const from = s.size
    const heart = SHAPES[PROJECTS[i]?.shape ?? 'ball'](s, step)
    const to = s.size
    const scaled = (id: number) => s.at(id).map((v) => v * SIZE) as Vec
    for (let id = from; id < to; id++) {
      own(id, scaled(id), i, i, 0, SHAPE)
      direction((id * 7) % (to - from), to - from, d)
      s.move(id, near(0.16))
    }
    const centre = s.dot(star, { tint: 1, glow: 1 })
    own(centre, heart.map((v) => v * SIZE) as Vec, i, i, 0, BALL)
    for (let k = 0; k < 22; k++) {
      direction(k, 22, d)
      const id = s.skin(near(s.between(0.13, 0.19)), { tint: 0.5 })
      const target = from + Math.floor(s.rnd() * (to - from))
      own(id, shape.slice(target * 3, target * 3 + 3) as Vec, i, i, 0, BALL)
      if (k % 4 === 0) s.link(centre, id)
    }
  })

  const line = (a: number, b: number, kind: number, look: { tint: number }, gap: number, weight?: number) => {
    const from = s.size
    s.path([STARS[a], STARS[b]], look, gap)
    for (let id = from; id < s.size; id++) own(id, [0, 0, 0], a, b, (id - from) / (s.size - from - 1), kind, weight)
  }
  for (const [a, b] of JOINS) line(a, b, JOIN, { tint: 0.3 }, 0.3)
  TIES.forEach((row, a) => row.forEach((tie, b) => { if (a < b && tie) line(a, b, TECH, { tint: 0.9 }, 0.09, tie) }))

  return s.finish(3, 0.24, [['aShape', shape, 3], ['aOwner', owner, 3], ['aPart', part, 2]])
}

/** Taken from the other scenes: ice blue, amber, green, coral and periwinkle. */
const PALETTE = ['#6FC3FF', '#FFB347', '#7BE3A0', '#FF7A5C', '#8FA2FF'].map((c) => new THREE.Color(c))
/** Seconds a star keeps a colour, and takes to fade to the next. */
const HOLD = 6
const FADE = 3

/**
 * Each star is one colour ahead of the star before it, so with today's lines no two joined
 * stars match. Later stars change first, or a star would briefly catch up with the next one.
 */
function colour(star: number, time: number, out: THREE.Color) {
  const at = Math.max(0, time - (STARS.length - 1 - star) * 0.3) / (HOLD + FADE)
  const turn = Math.floor(at)
  const fade = THREE.MathUtils.smoothstep((at - turn) * (HOLD + FADE), HOLD, HOLD + FADE)
  out.lerpColors(PALETTE[(star + turn) % PALETTE.length], PALETTE[(star + turn + 1) % PALETTE.length], fade)
}

/** Shared by every star, so changing a pick never rebuilds anything. */
const EXTRA = {
  defines: { STARS: STARS.length },
  uniforms: {
    uPick: { value: picks },
    uLight: { value: STARS.map(() => 1) },
    uStars: { value: STARS.map((at) => new THREE.Vector3(...at)) },
    uMove: { value: STARS.map(() => new THREE.Vector3()) },
    uColor: { value: STARS.map((_, i) => PALETTE[i % PALETTE.length].clone()) },
  },
}

/** The project stars. The picked one flows into its shape and lights lines to related projects. */
export function ProjectStars({ density, colors, still }: { density: number; colors: readonly [string, string]; still: boolean }) {
  const geometry = useMemo(() => build(density), [density])
  useEffect(() => invalidate(), [geometry])
  const time = useRef(0)
  const grips = useRef(STARS.map(() => 0))
  useFrame((_, delta) => {
    if (!still) time.current += Math.min(delta, 0.05)
    places.forEach(([x, y, z], i) => {
      EXTRA.uniforms.uMove.value[i].set(x - STARS[i][0], y - STARS[i][1], z - STARS[i][2])
      colour(i, time.current, EXTRA.uniforms.uColor.value[i])
    })
    // Everything but the picked star dims, and related projects dim less.
    STARS.forEach((_, i) => {
      const tied = picks.reduce((sum, p, j) => sum + p * (i === j ? 1 : 0.65 * TIES[j][i]), 0)
      // A star in hand glows, so a finger resting on it knows it has been picked up.
      const goal = held.star === i ? 1 : 0
      grips.current[i] += (goal - grips.current[i]) * (still ? 1 : 1 - Math.exp(-delta * 14))
      EXTRA.uniforms.uLight.value[i] = 0.58 + 0.42 * Math.min(1, tied) + 1.1 * grips.current[i]
    })
  })
  return <Place stop={4} geometry={geometry} colors={colors} still={still} extra={EXTRA} />
}
