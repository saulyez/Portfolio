import type { Vec } from '../journey'
import { Sketch } from './sketch'

const circle = (n: number, f: (c: number, s: number) => Vec) =>
  Array.from({ length: n }, (_, i) => f(Math.cos((i / n) * Math.PI * 2), Math.sin((i / n) * Math.PI * 2)))

/** Education: Old Joe, the University of Birmingham clock tower. */
export function clockTower(density: number) {
  const s = new Sketch(12, density)
  const half = (y: number) => 0.4 - 0.06 * (y / 3.9)

  // The shaft: four corners, brick courses, and long vertical recesses.
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    s.path([[sx * half(0), 0, sz * half(0)], [sx * half(3.9), 3.9, sz * half(3.9)]], { tint: 0.4 }, 0.12)
    for (const k of [0.35, -0.35]) {
      s.path([[sx * half(0.5), 0.5, k * half(0.5)], [sx * half(3.5), 3.5, k * half(3.5)]], {}, 0.2)
      s.path([[k * half(0.5), 0.5, sz * half(0.5)], [k * half(3.5), 3.5, sz * half(3.5)]], {}, 0.2)
    }
  }
  for (let y = 0; y <= 3.6; y += 0.45) s.square(0, y, 0, half(y) * 2, half(y) * 2, { tint: 0.2 }, 0.2)
  for (let i = 0; i < s.count(700); i++) {
    const y = s.rnd() * 3.9
    const [u, side] = [s.between(-1, 1) * half(y), s.rnd() < 0.5 ? 1 : -1]
    s.skin(s.rnd() < 0.5 ? [u, y, side * half(y)] : [side * half(y), y, u], { glow: s.rnd() ** 14 })
  }

  // Clock stage, overhanging balcony, belfry and pointed roof.
  s.block(0, 3.6, 0, 0.8, 0.8, 0.8, 0, { tint: 0.6 })
  for (const y of [4.4, 4.48, 4.58]) s.square(0, y, 0, 1, 1, { tint: 0.7 }, 0.08)
  s.block(0, 4.58, 0, 0.62, 0.42, 0.62, 0, { tint: 0.5 })
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
    s.path([[x * 0.34, 5, z * 0.34], [0, 5.75, 0]], { tint: 0.7 }, 0.1)
  s.path([[0, 5.75, 0], [0, 6.05, 0]], { tint: 1, glow: 0.4 }, 0.1)

  for (const side of [1, -1]) {
    for (const [r, glow] of [[0.3, 0.35], [0.25, 0.1]] as const) {
      s.loop(circle(24, (c, n) => [c * r, 4 + n * r, side * 0.41]), { tint: 1, glow }, 0.1)
      s.loop(circle(24, (c, n) => [side * 0.41, 4 + n * r, c * r]), { tint: 1, glow }, 0.1)
    }
    const hand = { tint: 1, glow: 0.5 }
    for (const [u, v] of [[-0.12, 0.09], [0.15, 0.12]]) {
      s.path([[0, 4, side * 0.42], [u * side, 4 + v, side * 0.42]], hand, 0.04)
      s.path([[side * 0.42, 4, 0], [side * 0.42, 4 + v, -u * side]], hand, 0.04)
    }
  }

  // The curved red brick buildings and domes behind the tower.
  const R = 3.4
  const arc = (a: number, y: number, r = R): Vec => [Math.cos(a) * r, y, -Math.sin(a) * r * 0.75]
  const sweep = Array.from({ length: 41 }, (_, i) => -0.1 + (i / 40) * (Math.PI + 0.2))
  for (const y of [0, 0.35, 0.75]) s.path(sweep.map((a) => arc(a, y)), {}, 0.16)
  sweep.forEach((a, i) => { if (i % 2 === 0) s.path([arc(a, 0), arc(a, 0.75)], {}, 0.2) })
  for (let d = 0; d < 5; d++) {
    const [x, , z] = arc(0.25 + (d / 4) * (Math.PI - 0.5), 0)
    s.block(x, 0, z, 0.8, 0.95, 0.6, 0, { tint: 0.2 })
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI
      s.path(Array.from({ length: 9 }, (_, i): Vec => {
        const b = (i / 8) * Math.PI
        return [x + Math.cos(b) * Math.cos(a) * 0.38, 0.95 + Math.sin(b) * 0.42, z + Math.cos(b) * Math.sin(a) * 0.38]
      }), { tint: 0.5 }, 0.16)
    }
  }
  for (let i = 0; i < s.count(700); i++) {
    const a = s.rnd() * Math.PI * 2
    const r = 0.6 + 5 * Math.sqrt(s.rnd())
    s.skin([Math.cos(a) * r, -0.02 + 0.03 * s.rnd(), Math.sin(a) * r * 0.8], { glow: s.rnd() ** 16 })
  }
  return s.finish(3, 0.36)
}
