import type { Vec } from '../journey'
import { Sketch } from './sketch'

/** One star per project, in the same order as PROJECTS in content.ts. Add a star here when you add a project. */
export const STARS: Vec[] = [
  [-1.9, 1.5, 0.3], [-0.25, 0.75, 0], [1.1, 1.75, -0.4], [2.3, 0.95, 0.2], [1.2, 0.05, 0.5],
  [2.5, -0.75, -0.3], [0.5, -1.05, 0.2], [-1.1, -0.45, -0.2], [-2.3, 0.35, 0.4],
  [-0.9, -1.4, 0.1],
]
/** The faint lines of the constellation. */
export const JOINS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1], [4, 5], [4, 6], [6, 7], [7, 1], [7, 8], [8, 0], [7, 9], [9, 6]]

/** Projects: the night sky behind the constellation, which ProjectStars draws. */
export function stars(density: number) {
  const s = new Sketch(14, density)
  for (let i = 0; i < s.count(1300); i++)
    s.dot([s.between(-13, 13), s.between(-7, 8), s.between(-9, -1)], { tint: s.rnd(), glow: 0.5 * s.rnd() ** 7 })
  return s.finish(3, 0.24)
}
