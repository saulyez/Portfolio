export type SunPhase = 'calm' | 'warn' | 'angry' | 'overdrive' | 'calming'
export type SunEyebrow = 'none' | 'warn' | 'angry' | 'overdrive' | 'calming' | 'calming-fade'
export type SunAnnouncement = '' | 'angry' | 'calm'

export interface SunMoodSnapshot {
  phase: SunPhase
  eyebrow: SunEyebrow
  textAngry: boolean
  announcement: SunAnnouncement
}

/**
 * Shared state for the Contact sun easter egg. Continuous values are written
 * by NeuralNetwork in useFrame and read by Place (stop 6 ocean) with zero
 * React re-renders. Discrete UI changes notify listeners via onSunMood.
 */
export const sunMood = {
  agitation: 0,
  anger: 0,
  rage: 0,
  rogueShape: 0,
  phase: 'calm' as SunPhase,
  eyebrow: 'none' as SunEyebrow,
  textAngry: false,
  announcement: '' as SunAnnouncement,
}

const listeners = new Set<(mood: SunMoodSnapshot) => void>()

export function onSunMood(fn: (mood: SunMoodSnapshot) => void) {
  listeners.add(fn)
  return () => { listeners.delete(fn) }
}

export function getSunMoodSnapshot(): SunMoodSnapshot {
  return {
    phase: sunMood.phase,
    eyebrow: sunMood.eyebrow,
    textAngry: sunMood.textAngry,
    announcement: sunMood.announcement,
  }
}

export function setSunMoodUI(
  phase: SunPhase,
  eyebrow: SunEyebrow,
  textAngry: boolean,
  announcement?: SunAnnouncement,
) {
  const nextAnnouncement = announcement ?? sunMood.announcement
  if (
    sunMood.phase === phase &&
    sunMood.eyebrow === eyebrow &&
    sunMood.textAngry === textAngry &&
    sunMood.announcement === nextAnnouncement
  ) return
  sunMood.phase = phase
  sunMood.eyebrow = eyebrow
  sunMood.textAngry = textAngry
  sunMood.announcement = nextAnnouncement
  const snap = getSunMoodSnapshot()
  listeners.forEach((fn) => fn(snap))
}

export function resetSunMood() {
  sunMood.agitation = 0
  sunMood.anger = 0
  sunMood.rage = 0
  sunMood.rogueShape = 0
  setSunMoodUI('calm', 'none', false, '')
}
