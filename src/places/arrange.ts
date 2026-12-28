import { PROJECTS } from '../content'
import type { Vec } from '../journey'
import { STARS } from './stars'

/** Half the height of an open shape. */
export const REACH = 0.42

/** Half the width of a project's label, for a screen with this many pixels to one unit. */
const labelHalf = (i: number, pixels: number) => ((PROJECTS[i]?.name.length ?? 0) * 7.6 + 32) / 2 / pixels

/** The space a star takes up around its centre: half width, then down and up. */
function box(i: number, open: boolean) {
  const half = labelHalf(i, 88)
  return open ? { half: Math.max(0.74, half + 0.06), down: REACH + 0.79, up: 0.62 } : { half, down: 0.78, up: 0.24 }
}

/** Coming closer pushes a star outward on screen, so an open shape is pulled back in by this much. */
const INWARD = 0.88
const RISE = REACH * 0.4

/** Keeps a star between the text, the navbar and the edges of the screen. */
function limit(p: number[], i: number, open: boolean) {
  const half = open ? 0.68 : labelHalf(i, 130)
  p[0] = Math.min(Math.max(p[0], -2.72 + half), 2.92 - half)
  p[1] = Math.min(Math.max(p[1], -1.6), open ? 1.15 : 1.75)
}

/** The nearest place to x, y that a star may be dragged to. */
export function allowed(x: number, y: number, i: number, open: boolean): [number, number] {
  const pull = open ? INWARD : 1
  const p = [x / pull, y]
  limit(p, i, open)
  return [p[0] * pull, p[1]]
}

/** The home that makes a star stand at x, y. The reverse of what `arrange` does to the picked star. */
export const homeFor = (x: number, y: number, open: boolean): [number, number] =>
  open ? [x / INWARD, y - RISE] : [x, y]

/**
 * Finds where every star stands while one is picked, so the open shape and all the labels have room.
 * Stars the visitor has dropped are hard to push, and the one in `held` does not move at all.
 */
export function arrange(homes: number[][], picked: number, dropped: Set<number>, held = -1): Vec[] {
  const at = homes.map(([x, y]) => [x, y])
  // The shape sits above its label. High stars move down, to stay clear of the navbar.
  at[picked][1] = Math.min(at[picked][1] + RISE, 1.15)
  const boxes = STARS.map((_, i) => box(i, i === picked))
  const weights = STARS.map((_, i) => (i === held ? 1e6 : dropped.has(i) ? 6 : i === picked ? 1.5 : 1))

  for (let round = 0; round < 300; round++) {
    for (let a = 0; a < at.length; a++) {
      for (let b = a + 1; b < at.length; b++) {
        const [p, q] = [at[a], at[b]]
        const x = boxes[a].half + boxes[b].half - Math.abs(p[0] - q[0])
        const y = p[1] > q[1] ? q[1] + boxes[b].up - (p[1] - boxes[a].down) : p[1] + boxes[a].up - (q[1] - boxes[b].down)
        if (x <= 0 || y <= 0) continue
        // Part them along the shorter way out. The heavier one moves less.
        // A held star does not give way, so its neighbour goes sideways when the top or bottom edge is in the way.
        const other = a === held ? b : b === held ? a : -1
        const above = other >= 0 && at[other][1] > at[held][1]
        const room = above ? (other === picked ? 1.15 : 1.75) - at[other][1] : other >= 0 ? at[other][1] + 1.6 : Infinity
        const axis = x < y || room < y ? 0 : 1
        const push = 0.3 * Math.min(x, y) * (p[axis] > q[axis] ? 1 : -1)
        const share = weights[b] / (weights[a] + weights[b])
        p[axis] += push * share
        q[axis] -= push * (1 - share)
      }
    }
    at.forEach((p, i) => limit(p, i, i === picked))
  }

  return at.map(([x, y], i): Vec => (i === picked ? [x * INWARD, y, STARS[i][2] + 1.1] : [x, y, STARS[i][2]]))
}
