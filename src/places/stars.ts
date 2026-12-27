import type { Vec } from '../journey'
import { direction } from '../network/shapes'
import * as THREE from 'three'
import { Sketch } from './sketch'

/** One star per project, in the same order as PROJECTS in content.ts. Add a star here when you add a project. */
export const STARS: Vec[] = [
  [-1.9, 1.5, 0.3], [-0.25, 0.75, 0], [1.1, 1.75, -0.4], [2.3, 0.95, 0.2], [1.2, 0.05, 0.5],
  [2.5, -0.75, -0.3], [0.5, -1.05, 0.2], [-1.1, -0.45, -0.2], [-2.3, 0.35, 0.4],
  [-0.9, -1.4, 0.1],
]
const JOINS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1], [4, 5], [4, 6], [6, 7], [7, 1], [7, 8], [8, 0], [7, 9], [9, 6]]

/** Projects: a constellation in the night sky. */
export function stars(density: number) {
  const s = new Sketch(14, density)
  const centres = STARS.map((at) => s.dot(at, { tint: 1, glow: 1 }))
  const d = new THREE.Vector3()
  STARS.forEach(([x, y, z], i) => {
    // Each star is a tiny copy of the network from the opening scene.
    for (let k = 0; k < 22; k++) {
      direction(k, 22, d).multiplyScalar(s.between(0.13, 0.19))
      const id = s.skin([x + d.x, y + d.y, z + d.z], { tint: 0.5 })
      if (k % 4 === 0) s.link(centres[i], id)
    }
  })
  for (const [a, b] of JOINS) s.path([STARS[a], STARS[b]], { tint: 0.3 }, 0.3)
  for (let i = 0; i < s.count(1300); i++)
    s.dot([s.between(-13, 13), s.between(-7, 8), s.between(-9, -1)], { tint: s.rnd(), glow: 0.5 * s.rnd() ** 7 })
  return s.finish(3, 0.24)
}
