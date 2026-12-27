import { Sketch, WAVE } from './sketch'

/** Contact: the Pacific at sunrise. The opening sphere is the sun. */
export function ocean(density: number) {
  const s = new Sketch(16, density)
  for (let i = 0; i < s.count(4200); i++) {
    // More nodes close to the camera, thinning out towards the horizon.
    const z = 8 - 26 * Math.pow(s.rnd(), 1.25)
    const x = s.between(-1, 1) * (6 + (8 - z) * 0.55)
    // Light from the sun lies on the water in a widening path.
    const inPath = Math.exp(-((x / (0.7 + (8 - z) * 0.05)) ** 2))
    s.skin([x, 0, z], { tint: inPath, glow: inPath * 0.35 * s.rnd() + s.rnd() ** 16, kind: WAVE })
  }
  return s.finish(3, 0.62)
}
