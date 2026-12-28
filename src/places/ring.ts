import { MathUtils } from 'three/src/math/MathUtils.js'
import { SKILLS } from '../content'
import { LOGOS } from './logos'

/** The Skills ring: which tools stand on it, and how far it is turned. */
export const TOOLS = SKILLS.groups.flatMap((g, group) =>
  g.items.flatMap((item) => {
    const logo = LOGOS[item.name]
    return logo ? [{ ...item, group, logo }] : []
  }))

/** First tool index for each group on the ring. */
export const GROUP_STARTS = SKILLS.groups.map((_, group) =>
  Math.max(TOOLS.findIndex((tool) => tool.group === group), 0),
)

const FULL = Math.PI * 2
/** The angle between neighbours. */
export const STEP = FULL / TOOLS.length
/** Where each tool stands on the ring, as an angle. */
const SLOTS = TOOLS.map((_, i) => i * STEP)
/** Seconds for one full turn, and how long a tool the visitor picked stays in front. */
const LAP = 60
const REST = 7

export const ring = {
  /** The angle that is at the front right now. */
  turn: 0,
  /** The tool nearest the front. */
  front: 0,
  /** Whether the mouse is over a logo, which pauses the ring. */
  hovered: false,
  /** Whether the visitor is reading or interacting with the spotlight UI. */
  paused: false,
}

let speed = 0
/** The angle the ring is heading for. */
let goal = 0
/** Explicit tool chosen via tab, tap, or stepper; prevents spotlight strobing mid-spin. */
let target: number | null = null
let rest = 0
let dragging = false

const listeners = new Set<() => void>()
/** Calls back when the ring needs a new frame, or another tool comes to the front. */
export function onRing(fn: () => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}
const changed = () => listeners.forEach((fn) => fn())

/** The same angle, from half a turn below 0 to half a turn above. */
const wrap = (angle: number) => angle - FULL * Math.round(angle / FULL)

/** How far a tool is from the front, as an angle. It is negative on the left. */
export const fromFront = (tool: number) => wrap(SLOTS[tool] - ring.turn)

const nearest = (angle: number) =>
  SLOTS.reduce((best, slot, i) => (Math.abs(wrap(slot - angle)) < Math.abs(wrap(SLOTS[best] - angle)) ? i : best), 0)

/** Brings a tool to the front, the short way round, and lets it rest there. */
export function bring(tool: number) {
  goal += wrap(SLOTS[tool] - goal)
  target = tool
  ring.front = tool
  rest = REST
  changed()
}

/** Brings the first tool of a category group to the front. */
export function bringGroup(group: number) {
  bring(GROUP_STARTS[group] ?? 0)
}

/** Steps to the previous or next tool around the ring. */
export function stepTool(delta: -1 | 1) {
  bring((nearest(goal) + delta + TOOLS.length) % TOOLS.length)
}

/** Turns the ring along with the pointer. */
export function spin(angle: number) {
  dragging = true
  target = null
  goal += angle
  changed()
}

/** Lets go. The ring carries on a little, then settles on a tool. */
export function release() {
  if (!dragging) return
  dragging = false
  bring(nearest(goal + MathUtils.clamp(speed * 0.18, -3 * STEP, 3 * STEP)))
}

/** Glides on by itself while its section shows, unless the visitor is using it. */
export function updateRing(shown: boolean, delta: number, still: boolean) {
  const dt = Math.min(delta, 0.05)
  if (!shown) {
    ring.hovered = false
    ring.paused = false
  } else if (!still && !dragging && !ring.hovered && !ring.paused) {
    if (rest > 0) rest -= dt
    else goal += (FULL / LAP) * dt
  }

  if (still) {
    ring.turn = goal
    speed = 0
  } else {
    // The same critically damped spring as the projects, stiffer under a finger.
    const pull = dragging ? 24 : 7
    const gap = ring.turn - goal
    const push = speed + pull * gap
    const fade = Math.exp(-pull * dt)
    ring.turn = goal + (gap + push * dt) * fade
    speed = (speed - pull * push * dt) * fade
  }
  if (target !== null && Math.abs(wrap(SLOTS[target] - ring.turn)) < STEP * 0.35) {
    target = null
  }
  const front = target ?? nearest(ring.turn)
  if (front !== ring.front) {
    ring.front = front
    changed()
  }
}

/** Page elements that go with the ring, and where each logo is on screen, for taps. */
export const ringPage = {
  halo: null as HTMLElement | null,
  logos: [] as (HTMLImageElement | null)[],
  /** x, y and half the size in pixels. Logos at the back have no size. */
  spots: TOOLS.map(() => [0, 0, 0]),
  /** How many pixels the front moves when the ring turns by one radian. */
  pixels: 300,
}
