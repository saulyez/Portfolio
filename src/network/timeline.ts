import { MathUtils } from 'three'

/** One full morph, in seconds: sphere, brain, Ultron, and back to the sphere. */
export const LOOP = 30
/** The furthest a node can lag behind the timeline, in seconds. */
export const RIPPLE = 2.6

export const TO_BRAIN = [4, 9.5] as const
export const TO_ULTRON = [12.5, 18] as const
export const TO_SPHERE = [21.5, 27] as const

const ramp = (t: number, [a, b]: readonly [number, number]) => MathUtils.smootherstep(t, a, b)

/** Average share of each shape at a time in the loop. Mirrors the shader. */
export function weights(loop: number, calm: number) {
  const t = loop - RIPPLE / 2
  const active = 1 - calm
  const brain = (ramp(t, TO_BRAIN) - ramp(t, TO_ULTRON)) * active
  const ultron = (ramp(t, TO_ULTRON) - ramp(t, TO_SPHERE)) * active
  return { brain, ultron, sphere: 1 - brain - ultron }
}

/** Shared clock. Tests can set `hold` to pin the loop at a given second. */
export const clock = { hold: null as number | null }
