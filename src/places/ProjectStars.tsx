import { useEffect, useMemo } from 'react'
import { invalidate, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { PROJECTS } from '../content'
import type { Vec } from '../journey'
import { direction } from '../network/shapes'
import { moves, picks } from './picked'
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

/** Shared by every star, so changing a pick never rebuilds anything. */
const EXTRA = {
  defines: { STARS: STARS.length },
  uniforms: {
    uPick: { value: picks },
    uLight: { value: STARS.map(() => 1) },
    uStars: { value: STARS.map((at) => new THREE.Vector3(...at)) },
    uMove: { value: moves.map((by) => new THREE.Vector3(...by)) },
  },
}

/** The project stars. The picked one flows into its shape and lights lines to related projects. */
export function ProjectStars({ density, colors, still }: { density: number; colors: readonly [string, string]; still: boolean }) {
  const geometry = useMemo(() => build(density), [density])
  useEffect(() => invalidate(), [geometry])
  useFrame(() => {
    moves.forEach((by, i) => EXTRA.uniforms.uMove.value[i].set(...by))
    // Everything but the picked star dims, and related projects dim less.
    STARS.forEach((_, i) => {
      const tied = picks.reduce((sum, p, j) => sum + p * (i === j ? 1 : 0.65 * TIES[j][i]), 0)
      EXTRA.uniforms.uLight.value[i] = 0.42 + 0.58 * Math.min(1, tied)
    })
  })
  return <Place stop={4} geometry={geometry} colors={colors} still={still} extra={EXTRA} />
}
