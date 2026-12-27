import * as THREE from 'three'
import { SKILLS } from '../content'
import type { Vec } from '../journey'
import { direction } from '../network/shapes'
import { Sketch } from './sketch'

const TREES: { at: [number, number]; tall: number; wide: number }[] = [
  { at: [-2.9, -0.6], tall: 2.5, wide: 0.95 },
  { at: [-1.35, 0.7], tall: 1.75, wide: 0.75 },
  { at: [0.15, -0.9], tall: 3.1, wide: 1.1 },
  { at: [1.65, 0.5], tall: 2.1, wide: 0.85 },
  { at: [3.1, -0.7], tall: 2.7, wide: 1 },
]

/** Skills: a rainforest. Each tree is one group, and its lights are the skills. */
export function forest(density: number) {
  const s = new Sketch(15, density)
  const d = new THREE.Vector3()
  const floor = (x: number, z: number) => 0.08 * Math.sin(x * 1.3) + 0.07 * Math.sin(z * 1.7 + x)

  TREES.forEach(({ at: [x, z], tall, wide }, t) => {
    const base = floor(x, z)
    // Buttress roots twist up into one trunk, then spread into the crown.
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + t
      const turn = (r: number, y: number, twist: number): Vec => [x + Math.cos(a + twist) * r, base + y, z + Math.sin(a + twist) * r]
      s.path([turn(0.34, 0, 0), turn(0.13, 0.4, 0.3), turn(0.08, tall * 0.55, 0.9), turn(0.12, tall * 0.78, 1.2), turn(wide * 0.6, tall + 0.15, 1.4)], { tint: 0.15 }, 0.16)
    }
    const crown = s.count(300)
    for (let i = 0; i < crown; i++) {
      direction(i, crown, d)
      const lumps = 1 + 0.13 * Math.sin(d.x * 6 + t) * Math.sin(d.z * 6) + 0.06 * Math.sin(d.y * 9)
      s.skin([x + d.x * wide * lumps, base + tall + 0.2 + d.y * wide * 0.52 * lumps, z + d.z * wide * lumps], { tint: 0.3 + 0.4 * s.rnd() })
    }
    const lights = SKILLS.groups[t].items.length
    for (let i = 0; i < lights; i++) {
      direction(i, lights, d)
      s.dot([x + d.x * wide * 0.72, base + tall + 0.2 + d.y * wide * 0.36, z + Math.abs(d.z) * wide * 0.72], { tint: 1, glow: 0.9 })
    }
  })
  for (let i = 0; i < s.count(1300); i++) {
    const [x, z] = [s.between(-7, 7), s.between(-5, 4)]
    s.skin([x, floor(x, z) + 0.12 * s.rnd() ** 3, z], { glow: s.rnd() ** 14 })
  }
  // Fireflies between the trunks.
  for (let i = 0; i < s.count(60); i++)
    s.dot([s.between(-4.5, 4.5), s.between(0.3, 1.8), s.between(-2, 2.5)], { tint: 1, glow: 0.4 * s.rnd() })
  return s.finish(3, 0.42)
}
