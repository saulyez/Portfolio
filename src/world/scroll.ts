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
  scroll.current = settled ? goal : scroll.current + gap * (1 - Math.exp(-dt * 6))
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
