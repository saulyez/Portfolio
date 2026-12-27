type Listener = (progress: number) => void

/** Smoothed page progress, 0 at the top and 1 at the bottom. */
export const scroll = { current: 0 }

const listeners = new Set<Listener>()
let frame = 0
let last = 0

function target() {
  const room = document.documentElement.scrollHeight - window.innerHeight
  return room > 0 ? Math.min(Math.max(window.scrollY / room, 0), 1) : 0
}

function tick(now: number) {
  const dt = Math.min((now - last) / 1000, 0.05)
  last = now
  const goal = target()
  const gap = goal - scroll.current
  // Reduced motion follows the page exactly, with no trailing movement.
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const settled = still || Math.abs(gap) < 0.0004
  scroll.current = settled ? goal : scroll.current + gap * (1 - Math.exp(-dt * 4))
  listeners.forEach((fn) => fn(scroll.current))
  // Sleep once settled. The next scroll event wakes the loop.
  frame = settled ? 0 : requestAnimationFrame(tick)
}

function wake() {
  if (frame) return
  last = performance.now()
  frame = requestAnimationFrame(tick)
}

export function onScroll(fn: Listener) {
  if (listeners.size === 0) {
    window.addEventListener('scroll', wake, { passive: true })
    window.addEventListener('resize', wake, { passive: true })
  }
  listeners.add(fn)
  wake()
  return () => {
    listeners.delete(fn)
    if (listeners.size > 0) return
    window.removeEventListener('scroll', wake)
    window.removeEventListener('resize', wake)
    cancelAnimationFrame(frame)
    frame = 0
  }
}

let flight = 0
let fade = 0

function stopFlight() {
  cancelAnimationFrame(flight)
  flight = 0
}

/** Scrolls the page to a point in the journey. Any input from the visitor takes over. */
export function flyTo(progress: number, instant = false) {
  stopFlight()
  window.clearTimeout(fade)
  document.documentElement.classList.remove('is-jumping')
  const room = document.documentElement.scrollHeight - window.innerHeight
  const from = window.scrollY
  const distance = progress * room - from
  if (instant || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.scrollTo({ top: from + distance, behavior: 'instant' })
    scroll.current = progress
    wake()
    return
  }
  // Racing past several places at once is dizzying, so long trips dip to black instead.
  const screens = Math.abs(distance) / window.innerHeight
  if (screens > 4.5) {
    document.documentElement.classList.add('is-jumping')
    fade = window.setTimeout(() => flyTo(progress, true), 400)
    return
  }
  const time = 1400 + screens * 500
  const began = performance.now()
  const step = (now: number) => {
    const t = Math.min(Math.max((now - began) / time, 0), 1)
    const eased = t * t * t * (t * (t * 6 - 15) + 10)
    window.scrollTo({ top: from + distance * eased, behavior: 'instant' })
    flight = t < 1 ? requestAnimationFrame(step) : 0
  }
  flight = requestAnimationFrame(step)
}

for (const type of ['wheel', 'touchstart', 'keydown'] as const)
  window.addEventListener(type, stopFlight, { passive: true })
