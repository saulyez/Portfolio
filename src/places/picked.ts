import type { Vec } from '../journey'
import { MOVES } from './arrange'
import { STARS } from './stars'

/** How fully each star is picked, 0 to 1. The camera rig updates it once per frame. */
export const picks: number[] = STARS.map((_, i) => (i === 0 ? 1 : 0))
/** Where the camera leans: the picked star, blended while the pick changes. */
export const focus: Vec = [...STARS[0]]

/** How far each star has moved to make room for the open shape. */
export const moves = STARS.map((_, i): Vec => [...MOVES[0][i]])

const speeds = STARS.map(() => 0)
const listeners = new Set<() => void>()
let current = 0

export function pick(index: number) {
  current = index
  listeners.forEach((fn) => fn())
}

export function onPick(fn: () => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

/** Moves every pick towards its goal. A spring, so a new pick part way through never jerks. */
export function updatePicks(delta: number, still: boolean) {
  const dt = Math.min(delta, 0.05)
  const pull = 4.2
  focus.fill(0)
  STARS.forEach((star, i) => {
    const goal = i === current ? 1 : 0
    if (still) {
      picks[i] = goal
      speeds[i] = 0
    } else {
      // The exact solution of a critically damped spring, so any frame rate gives the same motion.
      const gap = picks[i] - goal
      const push = speeds[i] + pull * gap
      const fade = Math.exp(-pull * dt)
      picks[i] = goal + (gap + push * dt) * fade
      speeds[i] = (speeds[i] - pull * push * dt) * fade
    }
    // Come to a full stop, instead of creeping the last fraction of a pixel.
    if (Math.abs(picks[i] - goal) < 0.002 && Math.abs(speeds[i]) < 0.01) {
      picks[i] = goal
      speeds[i] = 0
    }
    for (let c = 0; c < 3; c++) focus[c] += star[c] * picks[i]
  })
  moves.forEach((move, i) => {
    for (let c = 0; c < 3; c++) move[c] = picks.reduce((sum, p, j) => sum + p * MOVES[j][i][c], 0)
  })
}
