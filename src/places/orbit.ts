import { SKILLS } from '../content'
import type { Vec } from '../journey'
import { Sketch } from './sketch'

const RADIUS = 3.55

/** Skills: the orbital track, front focal beacon, and dust around the ring of logos. */
export function orbit(density: number) {
  const s = new Sketch(15, density)
  for (const [radius, y, tint, glow] of [
    [RADIUS, 0.65, 0.28, 0.05],
    [RADIUS + 0.35, 0.58, 0.16, 0],
    [RADIUS - 0.33, 0.62, 0.12, 0],
  ] as const) {
    s.loop(Array.from({ length: 72 }, (_, i): Vec => {
      const a = (i / 72) * Math.PI * 2
      return [Math.sin(a) * radius, y, Math.cos(a) * radius]
    }), { tint, glow })
  }

  // Front focal beacon directly beneath the spotlight logo (angle = 0).
  const arc = Array.from({ length: 13 }, (_, i): Vec => {
    const a = -0.24 + (i / 12) * 0.48
    return [Math.sin(a) * RADIUS, 0.69, Math.cos(a) * RADIUS]
  })
  s.path(arc, { tint: 0.88, glow: 0.38 }, 0.14)
  for (const side of [-0.24, 0.24]) {
    s.path(
      [
        [Math.sin(side) * (RADIUS - 0.2), 0.65, Math.cos(side) * (RADIUS - 0.2)],
        [Math.sin(side) * (RADIUS + 0.25), 0.62, Math.cos(side) * (RADIUS + 0.25)],
      ],
      { tint: 0.72, glow: 0.22 },
      0.16,
    )
  }
  s.path([[0, 0.48, RADIUS], [0, 0.94, RADIUS]], { tint: 0.95, glow: 0.45 }, 0.15)

  // Subtle radial ticks echoing the skill domains.
  const groups = SKILLS.groups.length
  for (let i = 0; i < groups; i++) {
    const a = (i / groups) * Math.PI * 2
    s.path(
      [
        [Math.sin(a) * RADIUS, 0.65, Math.cos(a) * RADIUS],
        [Math.sin(a) * (RADIUS + 0.35), 0.58, Math.cos(a) * (RADIUS + 0.35)],
      ],
      { tint: 0.35, glow: 0.08 },
      0.18,
    )
  }

  for (let i = 0; i < s.count(460); i++)
    s.dot([s.between(-9, 9), s.between(-3, 7), s.between(-9, 2)], { tint: s.rnd(), glow: 0.45 * s.rnd() ** 7 })
  return s.finish(3, 0.1)
}
