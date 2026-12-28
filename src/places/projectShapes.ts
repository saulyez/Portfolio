import type { Vec } from '../journey'
import type { Sketch } from './sketch'

/** Draws a shape about two units wide, centred on 0. Returns the point that glows brightest. */
type Draw = (s: Sketch, step: number) => Vec

const LINE = { tint: 0.75, glow: 0.05 }
const FAINT = { tint: 0.2 }
const BRIGHT = { tint: 1, glow: 0.24 }

const rect = (x0: number, y0: number, x1: number, y1: number, z = 0): Vec[] =>
  [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]

const circle = (x: number, y: number, r: number, z = 0): Vec[] =>
  Array.from({ length: 16 }, (_, i) => [x + r * Math.cos((i / 8) * Math.PI), y + r * Math.sin((i / 8) * Math.PI), z])

/** A flat outline with some thickness, so it reads as solid when it turns. */
function plate(s: Sketch, step: number, points: Vec[], depth = 0.12, look = LINE) {
  s.loop(points.map(([x, y, z]): Vec => [x, y, z + depth]), look, step)
  s.loop(points.map(([x, y, z]): Vec => [x, y, z - depth]), FAINT, step * 1.4)
  if (points.length < 8)
    for (const [x, y, z] of points) s.path([[x, y, z + depth], [x, y, z - depth]], FAINT, step)
}

export const SHAPES = {
  /** Boxes joined by arrows. */
  diagram(s, step) {
    plate(s, step, rect(-0.4, 0.4, 0.4, 0.9), 0.12, BRIGHT)
    plate(s, step, rect(-1, -0.85, -0.25, -0.35))
    plate(s, step, rect(0.25, -0.85, 1, -0.35))
    for (const side of [-1, 1]) {
      const x = side * 0.62
      s.path([[side * 0.2, 0.4, 0], [side * 0.2, 0.05, 0], [x, 0.05, 0], [x, -0.3, 0]], LINE, step)
      s.path([[x - 0.11, -0.16, 0], [x, -0.33, 0], [x + 0.11, -0.16, 0]], LINE, step * 0.7)
    }
    return [0, 0.65, 0]
  },
  /** An envelope with a tick. */
  envelope(s, step) {
    plate(s, step, rect(-1, -0.65, 1, 0.65))
    s.path([[-1, 0.65, 0.12], [0, -0.1, 0.12], [1, 0.65, 0.12]], LINE, step)
    s.path([[0.4, -0.55, 0.3], [0.65, -0.82, 0.3], [1.12, -0.2, 0.3]], BRIGHT, step * 0.6)
    return [0.65, -0.82, 0.3]
  },
  house(s, step) {
    const [w, d] = [0.72, 0.45]
    const [floor, eaves, top] = [-0.8, 0.05, 0.75]
    for (const z of [d, -d]) {
      const look = z > 0 ? LINE : FAINT
      s.loop([[-w, floor, z], [w, floor, z], [w, eaves, z], [0, top, z], [-w, eaves, z]], look, step)
    }
    for (const [x, y] of [[-w, floor], [w, floor], [-w - 0.14, eaves - 0.13], [w + 0.14, eaves - 0.13], [0, top]])
      s.path([[x, y, d], [x, y, -d]], LINE, step)
    s.path([[-w - 0.14, eaves - 0.13, d], [0, top, d], [w + 0.14, eaves - 0.13, d]], LINE, step)
    s.path([[-0.16, floor, d], [-0.16, -0.3, d], [0.16, -0.3, d], [0.16, floor, d]], LINE, step * 0.8)
    for (const x of [-0.45, 0.45]) s.loop(rect(x - 0.11, -0.4, x + 0.11, -0.15, d), BRIGHT, step * 0.8)
    s.path([[0.35, 0.5, 0], [0.35, 0.85, 0], [0.53, 0.85, 0], [0.53, 0.32, 0]], LINE, step)
    return [0, 0.25, d]
  },
  /** Bars with one standing out. */
  bars(s, step) {
    s.path([[-1, 0.9, 0], [-1, -0.8, 0], [1.05, -0.8, 0]], LINE, step)
    ;[0.55, 0.7, 1.6, 0.6].forEach((h, i) => {
      const x = -0.8 + i * 0.46
      plate(s, step, rect(x, -0.8, x + 0.32, -0.8 + h), 0.12, i === 2 ? BRIGHT : LINE)
    })
    return [0.28, 0.8, 0]
  },
  /** A rising line on axes. */
  forecast(s, step) {
    s.path([[-1, 0.9, 0], [-1, -0.8, 0], [1.05, -0.8, 0]], LINE, step)
    for (const y of [-0.3, 0.2, 0.7]) s.path([[-1, y, -0.1], [1, y, -0.1]], FAINT, step * 1.8)
    s.path([[-0.9, -0.55, 0.05], [-0.6, -0.2, 0.05], [-0.35, -0.4, 0.05], [0, 0.15, 0.05], [0.25, -0.05, 0.05], [0.9, 0.8, 0.05]], BRIGHT, step * 0.6)
    s.path([[0.6, 0.76, 0.05], [0.92, 0.83, 0.05], [0.9, 0.48, 0.05]], BRIGHT, step * 0.6)
    return [0.92, 0.83, 0.05]
  },
  candles(s, step) {
    ;[[-0.5, 0.05], [-0.25, 0.3], [-0.45, 0.0], [-0.1, 0.5], [0.25, 0.8]].forEach(([low, high], i) => {
      const x = -0.84 + i * 0.42
      const look = i === 4 ? BRIGHT : LINE
      plate(s, step, rect(x - 0.13, low, x + 0.13, high), 0.1, look)
      s.path([[x, high, 0], [x, high + 0.2, 0]], look, step * 0.7)
      s.path([[x, low, 0], [x, low - 0.28, 0]], look, step * 0.7)
    })
    return [0.84, 1, 0]
  },
  shield(s, step) {
    const half: [number, number][] = [[0, 0.95], [0.35, 0.78], [0.78, 0.7], [0.76, 0.1], [0.6, -0.35], [0.33, -0.7], [0, -0.95]]
    const outline = (k: number, z: number): Vec[] =>
      [...half, ...half.slice(1, -1).reverse().map(([x, y]): [number, number] => [-x, y])].map(([x, y]) => [x * k, y * k, z])
    plate(s, step, outline(1, 0))
    s.loop(outline(0.72, 0.2), BRIGHT, step * 0.8)
    // A padlock in the middle.
    s.loop(rect(-0.22, -0.3, 0.22, 0.05, 0.24), LINE, step * 0.7)
    s.path([[-0.14, 0.05, 0.24], [-0.14, 0.2, 0.24], [0, 0.31, 0.24], [0.14, 0.2, 0.24], [0.14, 0.05, 0.24]], LINE, step * 0.7)
    return [0, -0.12, 0.24]
  },
  /** A framed landscape. */
  picture(s, step) {
    plate(s, step, rect(-1, -0.75, 1, 0.75))
    s.loop(rect(-0.84, -0.59, 0.84, 0.59, 0.1), LINE, step)
    s.path([[-0.84, -0.35, 0], [-0.3, 0.25, 0], [0, -0.12, 0], [0.3, 0.1, 0], [0.84, -0.45, 0]], LINE, step * 0.7)
    s.loop(circle(0.48, 0.34, 0.13), BRIGHT, step)
    return [0.48, 0.34, 0]
  },
  /** A graduation cap. */
  cap(s, step) {
    const top: Vec[] = [[-1.05, 0.3, 0], [0, 0.72, -0.5], [1.05, 0.3, 0], [0, -0.12, 0.5]]
    s.loop(top, LINE, step * 0.8)
    s.loop(top.map(([x, y, z]): Vec => [x, y - 0.08, z]), FAINT, step)
    s.path([[-0.55, 0.02, 0.2], [-0.55, -0.45, 0.2], [-0.3, -0.62, 0.38], [0, -0.68, 0.45], [0.3, -0.62, 0.38], [0.55, -0.45, 0.2], [0.55, 0.02, 0.2]], LINE, step * 0.8)
    s.path([[0, 0.3, 0], [0.82, 0.2, 0.15], [0.86, -0.4, 0.15]], BRIGHT, step * 0.6)
    for (const x of [0.78, 0.86, 0.94]) s.path([[0.86, -0.4, 0.15], [x, -0.65, 0.15]], BRIGHT, step * 0.6)
    return [0.86, -0.4, 0.15]
  },
  /** A browser window with a small network inside. */
  browser(s, step) {
    plate(s, step, rect(-1, -0.75, 1, 0.75))
    s.path([[-1, 0.47, 0.12], [1, 0.47, 0.12]], LINE, step)
    for (const x of [-0.86, -0.72, -0.58]) s.dot([x, 0.61, 0.12], { tint: 1, glow: 0.4 })
    const layers = [[-0.25, 0.2], [-0.45, 0, 0.35], [-0.12]].map((ys, i) =>
      ys.map((y) => s.dot([-0.55 + i * 0.55, y - 0.08, 0.05], { tint: 1, glow: 0.5 })))
    for (let i = 0; i < 2; i++) for (const a of layers[i]) for (const b of layers[i + 1]) s.link(a, b)
    return [0.55, -0.2, 0.05]
  },
  /** For a project with no shape of its own: a larger ball. */
  ball(s, step) {
    s.loop(circle(0, 0, 0.8), LINE, step)
    s.loop(circle(0, 0, 0.8).map(([x, y]): Vec => [0, x, y]), LINE, step)
    s.loop(circle(0, 0, 0.8).map(([x, y]): Vec => [x, 0, y]), LINE, step)
    return [0, 0, 0]
  },
} satisfies Record<string, Draw>

export type Shape = keyof typeof SHAPES
