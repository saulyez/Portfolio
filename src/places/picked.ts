import type { Vec } from '../journey'
import { allowed, arrange, homeFor } from './arrange'
import { STARS } from './stars'

/** How fully each star is picked, 0 to 1. The camera rig updates it once per frame. */
export const picks: number[] = STARS.map((_, i) => (i === 0 ? 1 : 0))
/** Where each star stands right now, after making room for the open shape and any dragging. */
export const places: Vec[] = STARS.map((at) => [...at])
/** Where the camera leans: the picked star, blended while the pick changes. */
export const focus: Vec = [...STARS[0]]
/** The star being dragged, and the pointer in pixels: where it was pressed and where it is. */
export const held = { star: -1, from: [0, 0], to: [0, 0] }

/** Where each star belongs. Dragging changes it, and reloading the page resets it. */
const homes = STARS.map(([x, y]) => [x, y])
const dropped = new Set<number>()
const plan = () => STARS.map((_, picked) => arrange(homes, picked, dropped))
/** goals[picked][star] */
let goals = plan()

const speeds = STARS.map(() => 0)
const listeners = new Set<() => void>()
let current = 0

/** After a drop, what is left of each star's way to its new place, and the camera's. */
const left: Vec[] = [...STARS, focus].map(() => [0, 0, 0])
let since = Infinity
const PULL = 4.2
const remaining = () => (since > 4 ? 0 : (1 + PULL * since) * Math.exp(-PULL * since))

const changed = () => listeners.forEach((fn) => fn())

/** Calls back when something changes that needs a new frame. */
export function onChange(fn: () => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

export const pickedIndex = () => current

export function pick(index: number) {
  current = index
  changed()
}

export function drag(star: number, from: number[], to: number[]) {
  Object.assign(held, { star, from, to })
  changed()
}

/** Puts the dragged star as near to x, y as it may go. */
export function carry(x: number, y: number) {
  const { star } = held
  ;[places[star][0], places[star][1]] = allowed(x, y, star, star === current)
}

/** Lets go. A star that moved stays where it is, and any it covers glide aside. */
export function drop(moved: boolean) {
  const { star } = held
  if (star < 0) return
  held.star = -1
  if (!moved) {
    changed()
    return
  }
  const [x, y] = places[star]
  homes[star] = homeFor(x, y, star === current)
  dropped.add(star)
  goals = plan()
  goals[current] = arrange(homes, current, dropped, star)
  // Start from what is on screen, so nothing jumps.
  places.forEach((at, i) => blend(i).forEach((v, c) => { left[i][c] = at[c] - v }))
  leaning().forEach((v, c) => { left[STARS.length][c] = focus[c] - v })
  since = 0
  changed()
}

const blend = (star: number) =>
  [0, 1, 2].map((c) => picks.reduce((sum, p, j) => sum + p * goals[j][star][c], 0))

const leaning = () =>
  [0, 1, 2].map((c) => picks.reduce((sum, p, j) => sum + p * (c < 2 ? homes[j][c] : STARS[j][2]), 0))

/** Moves every pick towards its goal. A spring, so a new pick part way through never jerks. */
export function updatePicks(delta: number, still: boolean) {
  const dt = Math.min(delta, 0.05)
  STARS.forEach((_, i) => {
    const goal = i === current ? 1 : 0
    if (still) {
      picks[i] = goal
      speeds[i] = 0
    } else {
      // The exact solution of a critically damped spring, so any frame rate gives the same motion.
      const gap = picks[i] - goal
      const push = speeds[i] + PULL * gap
      const fade = Math.exp(-PULL * dt)
      picks[i] = goal + (gap + push * dt) * fade
      speeds[i] = (speeds[i] - PULL * push * dt) * fade
    }
    // Come to a full stop, instead of creeping the last fraction of a pixel.
    if (Math.abs(picks[i] - goal) < 0.002 && Math.abs(speeds[i]) < 0.01) {
      picks[i] = goal
      speeds[i] = 0
    }
  })
  since = still ? Infinity : since + dt
  const rest = remaining()
  places.forEach((at, i) => {
    blend(i).forEach((v, c) => {
      // The pointer decides where a dragged star is, but not its depth.
      if (i !== held.star || c === 2) at[c] = v + left[i][c] * rest
    })
  })
  // The camera waits while a star is dragged, so the scene does not slide under the pointer.
  if (held.star < 0) leaning().forEach((v, c) => { focus[c] = v + left[STARS.length][c] * rest })
}
