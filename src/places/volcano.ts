import { MathUtils } from 'three'
import type { Vec } from '../journey'
import { EMBER, Sketch } from './sketch'

const RIM = 0.42

function height(r: number, a: number) {
  const slope = 3.5 * Math.pow(Math.max(0, 1 - r / 4.6), 1.7)
  const ridges = Math.sin(a * 9 + r * 1.4) * 0.11 * MathUtils.smoothstep(r, 0.5, 2) * MathUtils.smoothstep(5, 5 - r, 3)
  const hills = r > 3 ? (Math.sin(a * 5 + r) + Math.sin(a * 8 - r * 2)) * 0.09 * (r - 3) * 0.5 : 0
  const crater = r < RIM ? (1 - r / RIM) * 0.55 : 0
  return slope + ridges + hills - crater
}

const at = (r: number, a: number): Vec => [Math.cos(a) * r, height(r, a), Math.sin(a) * r]

/** About: a Costa Rican volcano with rainforest around its feet. */
export function volcano(density: number) {
  const s = new Sketch(11, density)
  for (let i = 0; i < s.count(2700); i++) {
    const r = RIM * 0.4 + 4.6 * Math.pow(s.rnd(), 0.75)
    s.skin(at(r, s.rnd() * Math.PI * 2), { tint: MathUtils.clamp(1 - r / 2.6, 0, 1), glow: s.rnd() ** 12 })
  }
  // Forest canopy: small round crowns over the lower ground.
  for (let i = 0; i < s.count(70); i++) {
    const [x, y, z] = at(s.between(3, 6.4), s.rnd() * Math.PI * 2)
    const size = s.between(0.16, 0.34)
    for (let k = 0; k < 12; k++) {
      const a = s.rnd() * Math.PI * 2
      const up = s.rnd()
      const w = Math.sqrt(1 - up * up) * size
      s.skin([x + Math.cos(a) * w, y + size * (0.4 + up), z + Math.sin(a) * w])
    }
  }
  const ring = Array.from({ length: 28 }, (_, i) => at(RIM, (i / 28) * Math.PI * 2))
  s.loop(ring, { tint: 1, glow: 0.5 }, 0.1)
  // Lava running down the slopes that face the camera.
  for (const start of [0.7, 1.25, 1.75, 2.5]) {
    let a = start
    const run: Vec[] = []
    for (let r = RIM; r < s.between(1.6, 2.6); r += 0.14) {
      a += s.between(-0.07, 0.07)
      run.push(at(r, a))
    }
    s.path(run, { tint: 1, glow: 0.45 }, 0.09)
  }
  for (let i = 0; i < s.count(170); i++) {
    const a = s.rnd() * Math.PI * 2
    const r = s.rnd() * RIM
    s.dot([Math.cos(a) * r, 2.7, Math.sin(a) * r], { tint: s.rnd(), glow: s.between(0.2, 0.7), kind: EMBER })
  }
  return s.finish(3, 0.42)
}
