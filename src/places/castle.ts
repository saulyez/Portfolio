import { MathUtils } from 'three'
import type { Vec } from '../journey'
import { Sketch } from './sketch'

const TOP = 1.55

/** Castle Rock: steep cliffs, a flat top, and a gentler slope to the east. */
function rock(x: number, z: number) {
  const a = Math.atan2(z, x)
  const r = Math.hypot(x * 0.8, z * 1.15) * (1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7))
  const ramp = x > 0 ? 0.5 * MathUtils.smoothstep(x, 1.5, 4) : 0
  const cliff = 1 - MathUtils.smoothstep(r, 1.75, 2.75 + ramp * 2)
  const crag = Math.sin(a * 23 + r * 5) * 0.09 * cliff * (1 - cliff) * 4
  return TOP * cliff + crag
}

/** Experience: Edinburgh Castle. */
export function castle(density: number) {
  const s = new Sketch(13, density)
  for (let i = 0; i < s.count(3000); i++) {
    const a = s.rnd() * Math.PI * 2
    const r = 1.2 + 3.6 * Math.pow(s.rnd(), 0.85)
    const [x, z] = [Math.cos(a) * r * 1.2, Math.sin(a) * r * 0.88]
    s.skin([x, rock(x, z), z], { glow: s.rnd() ** 14 })
  }

  // The outer wall follows the cliff edge, with battlements along the top.
  const wall = Array.from({ length: 96 }, (_, i): Vec => {
    const a = (i / 96) * Math.PI * 2
    const r = 1.62 / (1 + 0.07 * Math.sin(a * 3 + 1))
    return [Math.cos(a) * r * 1.22, TOP, Math.sin(a) * r * 0.86]
  })
  const raise = (p: Vec[], h: (i: number) => number) => p.map(([x, y, z], i): Vec => [x, y + h(i), z])
  s.loop(raise(wall, () => -0.06), { tint: 0.3 }, 0.1)
  s.loop(raise(wall, (i) => (i % 2 ? 0.26 : 0.18)), { tint: 0.6 }, 0.1)

  // Half Moon Battery: the big curved wall facing the city.
  const moon = (y: number) => Array.from({ length: 25 }, (_, i): Vec => {
    const a = -0.6 + (i / 24) * (Math.PI + 0.4)
    return [1.15 + Math.cos(a) * 0.62, y, 0.75 + Math.sin(a) * 0.5]
  })
  for (let y = TOP - 0.3; y <= TOP + 0.5; y += 0.16) s.path(moon(y), { tint: 0.5 }, 0.08)

  // Royal Palace and its clock turret, the Great Hall, and the barracks.
  s.block(0.95, TOP + 0.2, -0.1, 0.8, 0.95, 0.55, 0.16, { tint: 0.7 })
  s.block(0.62, TOP + 0.2, 0.2, 0.24, 1.35, 0.24, 0, { tint: 1 })
  s.path([[0.62, TOP + 1.55, 0.2], [0.62, TOP + 2.1, 0.2]], { tint: 1, glow: 0.3 }, 0.08)
  s.block(0.05, TOP, 0.35, 0.95, 0.5, 0.4, 0.26, { tint: 0.6 })
  s.block(0.1, TOP, -0.55, 0.7, 0.75, 0.42, 0.22, { tint: 0.5 })
  s.block(-1.05, TOP, 0.05, 0.95, 0.72, 0.45, 0.2, { tint: 0.5 })
  s.block(-0.62, TOP, 0.75, 0.42, 0.34, 0.26, 0.16, { tint: 0.8 })
  s.block(-1.5, TOP, -0.45, 0.4, 0.45, 0.35, 0.16, { tint: 0.4 })
  return s.finish(3, 0.38)
}
