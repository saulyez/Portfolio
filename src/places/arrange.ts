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
  return open ? { half: Math.max(0.74, half + 0.06), down: REACH + 0.75, up: 0.62 } : { half, down: 0.7, up: 0.2 }
}

/** Finds how far every star moves when one is picked, so the open shape and all the labels have room. */
function arrange(picked: number): Vec[] {
  const at = STARS.map(([x, y]) => [x, y])
  // The shape sits above its label. High stars move down, to stay clear of the navbar.
  at[picked][1] = Math.min(at[picked][1] + REACH * 0.4, 1.15)
  const boxes = STARS.map((_, i) => box(i, i === picked))

  for (let round = 0; round < 200; round++) {
    for (let a = 0; a < at.length; a++) {
      for (let b = a + 1; b < at.length; b++) {
        const [p, q] = [at[a], at[b]]
        const x = boxes[a].half + boxes[b].half - Math.abs(p[0] - q[0])
        const y = p[1] > q[1] ? q[1] + boxes[b].up - (p[1] - boxes[a].down) : p[1] + boxes[a].up - (q[1] - boxes[b].down)
        if (x <= 0 || y <= 0) continue
        // Part them along the shorter way out. The open shape is heavier, so it moves less.
        const axis = x < y ? 0 : 1
        const push = 0.3 * Math.min(x, y) * (p[axis] > q[axis] ? 1 : -1)
        const share = a === picked ? 0.4 : b === picked ? 0.6 : 0.5
        p[axis] += push * share
        q[axis] -= push * (1 - share)
      }
    }
    // Keep everything between the text and the edge of the screen.
    at.forEach((p, i) => {
      const half = i === picked ? 0.68 : labelHalf(i, 130)
      p[0] = Math.min(Math.max(p[0], -2.72 + half), 2.92 - half)
      p[1] = Math.min(Math.max(p[1], -1.6), i === picked ? 1.15 : 1.75)
    })
  }

  return at.map(([x, y], i): Vec => {
    if (i !== picked) return [x - STARS[i][0], y - STARS[i][1], 0]
    // Coming closer also pushes a star outward on screen, so pull it back in.
    return [x * 0.88 - STARS[i][0], y - STARS[i][1], 1.1]
  })
}

/** MOVES[picked][star] */
export const MOVES = STARS.map((_, i) => arrange(i))
