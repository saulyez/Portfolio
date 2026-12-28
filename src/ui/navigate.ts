import type { MouseEvent } from 'react'
import { anchor, STOPS } from '../journey'
import { flyTo } from '../world/scroll'

const fromHash = () => Math.max(STOPS.findIndex((s) => `#${s.id}` === window.location.hash), 0)

/** Flies the journey to a stop and updates the URL hash. */
export function jumpTo(index: number, holdOffset?: number) {
  const hash = `#${STOPS[index].id}`
  if (window.location.hash !== hash) window.history.pushState(null, '', hash)
  flyTo(anchor(index, holdOffset))
}

/** Click handler for links to a stop. Leaves modified clicks to the browser. */
export const goTo = (index: number) => (e: MouseEvent) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  jumpTo(index)
}

/** Opens shared links at the right stop, and makes the back button fly there. */
export function followHash() {
  if (window.location.hash) {
    window.history.scrollRestoration = 'manual'
    flyTo(anchor(fromHash()), true)
  }
  const back = () => flyTo(anchor(fromHash()))
  window.addEventListener('popstate', back)
  return () => window.removeEventListener('popstate', back)
}
