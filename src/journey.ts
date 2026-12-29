import { MathUtils } from 'three/src/math/MathUtils.js'

export type Vec = [number, number, number]

interface Stop {
  id: string
  label: string
  accent: string
  /** Screens of scroll spent here, and flying here from the previous stop. */
  hold: number
  flight: number
  /** Where the place stands in the world. */
  origin: Vec
  /** Camera position and target, relative to the place. */
  eye: Vec
  look: Vec
  /** Camera position by the end of the stop, for places it circles. */
  eyeEnd?: Vec
  /** Extra distance on tall screens, for places that are wide. */
  tall?: number
  /** Share of the usual sideways shift on wide screens. 0 keeps the place centred. */
  side?: number
}

/**
 * The whole trip, in order. The camera, the text and the navbar all read this
 * list, so changing a stop here changes it everywhere.
 */
export const STOPS: Stop[] = [
  { id: 'top', label: 'Home', accent: '#FFB347', hold: 0.3, flight: 0, origin: [0, 0, 0], eye: [0, 0, 4.1], look: [0, 0, -4] },
  { id: 'about', label: 'About', accent: '#FF8A3D', hold: 0.8, flight: 2.1, origin: [0, -1.2, -22], eye: [-1, 1.9, 9.5], look: [0, 1.7, 0], eyeEnd: [0.4, 2.1, 9.2] },
  { id: 'education', label: 'Education', accent: '#FF9E6B', hold: 1.6, flight: 1.9, origin: [11, -1.2, -33], eye: [2.4, 6.4, 18.8], look: [0, 1.4, 0], side: 0.2 },
  { id: 'experience', label: 'Experience', accent: '#6FC3FF', hold: 1.8, flight: 1.9, origin: [23, -1.2, -27], eye: [-2.8, 1.7, 8.3], look: [0, 1.6, 0], eyeEnd: [3.2, 2.3, 8.1], tall: 1.2 },
  { id: 'projects', label: 'Projects', accent: '#E8EEFF', hold: 1.2, flight: 2, origin: [25, 9, -41], eye: [-0.3, -1.2, 8.2], look: [0, 0, 0], eyeEnd: [0.3, -0.9, 8], tall: 1.4 },
  { id: 'skills', label: 'Skills', accent: '#7BE3A0', hold: 0.9, flight: 2, origin: [15, -2, -56], tall: 0.94, side: 1.2, eye: [-0.5, 6.4, 10.6], look: [0, 1.5, 0], eyeEnd: [0.5, 6.4, 10.6] },
  { id: 'contact', label: 'Contact', accent: '#FFB347', hold: 0.5, flight: 2.4, origin: [3, -1.2, -74], eye: [0, 1.0, 9], look: [0, 1.7, -3], eyeEnd: [0, 1.1, 8.6] },
]

const starts: number[] = []
let length = 0
for (const stop of STOPS) {
  length += stop.flight
  starts.push(length)
  length += stop.hold
}

/** Total scroll distance of the journey, in screens. */
export const LENGTH = length

export interface Location {
  /** The stop we are at, or have just left. */
  index: number
  /** How far through the stop, 0 to 1. */
  hold: number
  /** How far along the flight to the next stop, 0 to 1. */
  flight: number
}

export function locate(progress: number): Location {
  const at = progress * LENGTH
  let index = STOPS.length - 1
  while (index > 0 && at < starts[index]) {
    // Still flying towards this stop, so we belong to the one before it.
    index--
  }
  const hold = MathUtils.clamp((at - starts[index]) / STOPS[index].hold, 0, 1)
  const next = STOPS[index + 1]
  const left = starts[index] + STOPS[index].hold
  const flight = next ? MathUtils.clamp((at - left) / next.flight, 0, 1) : 0
  return { index, hold, flight }
}

/** For reduced motion: always at a stop, never between two. */
export function snap({ index, hold, flight }: Location): Location {
  return flight > 0.5 ? { index: index + 1, hold: 0, flight: 0 } : { index, hold, flight: 0 }
}

/** The scroll progress a link to this stop should land on. */
export const anchor = (index: number, holdOffset = 0.2) =>
  index === 0 ? 0 : index === STOPS.length - 1 ? 1 : (starts[index] + STOPS[index].hold * holdOffset) / LENGTH

/** Position along the route line, 0 at the start and 1 at Contact. */
export const routePosition = ({ index, flight }: Location) => (index + flight) / (STOPS.length - 1)

/** How visible a stop's text is. */
export function textAmount(stop: number, { index, flight }: Location) {
  if (index === stop) return 1 - MathUtils.smoothstep(flight, 0.02, 0.2)
  if (index === stop - 1) return MathUtils.smoothstep(flight, 0.78, 0.97)
  return 0
}

const CAMPUS = 2
const OPENS = 0.8
const CLOSES = 0.34

/** How fully a place is built. It assembles on the way in and melts on the way out. */
export function buildAmount(stop: number, { index, flight }: Location) {
  // The clock tower melts while daylight still covers it, so two towers never show at once.
  if (index === stop) return 1 - (stop === CAMPUS ? MathUtils.smoothstep(flight, 0, 0.16) : MathUtils.smoothstep(flight, 0.12, 0.7))
  if (index === stop - 1) return MathUtils.smoothstep(flight, stop === 3 ? 0.22 : 0.25, stop === 3 ? 0.62 : 0.95)
  return 0
}

/** How far the campus daylight has opened: 0 is night, 1 fills the screen. */
export function daylightAmount({ index, flight }: Location) {
  if (index === CAMPUS) return 1 - MathUtils.smoothstep(flight, 0.04, CLOSES)
  if (index === CAMPUS - 1) return MathUtils.smoothstep(flight, OPENS, 0.98)
  return 0
}

/** Position through the campus shot, 0 to 1. It slows down while there is text to read. */
export function orbitPosition({ index, hold, flight }: Location) {
  const { hold: stay, flight: arrive } = STOPS[CAMPUS]
  const leave = STOPS[CAMPUS + 1].flight * CLOSES
  const before = arrive * (1 - OPENS)
  const at = index < CAMPUS ? arrive * (flight - OPENS) : before + (index > CAMPUS ? stay + leave : hold * stay + flight * STOPS[CAMPUS + 1].flight)
  const t = MathUtils.clamp(at / (before + stay + leave), 0, 1)
  return t - (0.4 / (2 * Math.PI)) * Math.sin(2 * Math.PI * (t - 0.5))
}
