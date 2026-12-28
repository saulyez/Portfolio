import { useMemo, type PointerEvent } from 'react'
import { starsHaveLabels } from '../world/path'
import { drag, drop } from './picked'

/** Pixels a press may wander and still count as a click. Fingers are less steady. */
const SLACK = 6
const TOUCH_SLACK = 10
/** Milliseconds a finger rests on a star before picking it up. */
const HOLD = 300

interface Press {
  star: number
  id: number
  from: number[]
  /** The star is in hand. */
  holding: boolean
  moved: boolean
  /** Waiting for a finger to rest long enough. */
  timer: number
}

/**
 * Tells a click from a drag. Spread `handlers(i)` on whatever drags star i, and ignore
 * its click when `dragged()` says it was the end of a drag.
 *
 * On larger screens a star moves as soon as the pointer does. On phones a swipe has to
 * scroll the page, so a star is picked up by holding it.
 */
export function useStarDrag() {
  return useMemo(() => {
    let press: Press | null = null
    let endedAt = -Infinity

    const end = (e: PointerEvent<HTMLElement>) => {
      if (press?.id !== e.pointerId) return
      const { holding, moved, timer } = press
      press = null
      window.clearTimeout(timer)
      if (!holding) return
      delete e.currentTarget.dataset.dragging
      drop(moved)
      // Browsers send a click soon after the release.
      if (e.type === 'pointerup') endedAt = performance.now()
    }

    return {
      dragged: () => performance.now() - endedAt < 400,
      /** Whether a star is in hand, so the page must not scroll. */
      holding: () => press?.holding ?? false,
      handlers: (star: number, onStar = false) => ({
        onPointerDown(e: PointerEvent<HTMLElement>) {
          if (press || e.button !== 0 || !e.isPrimary) return
          endedAt = -Infinity
          const labels = starsHaveLabels(window.innerWidth, window.innerHeight)
          // On small screens the buttons are in a row that swipes, so only the stars themselves can be held.
          if (!labels && !onStar) return
          const el = e.currentTarget
          const started: Press = { star, id: e.pointerId, from: [e.clientX, e.clientY], holding: false, moved: false, timer: 0 }
          press = started
          if (labels) {
            el.setPointerCapture(e.pointerId)
            return
          }
          started.timer = window.setTimeout(() => {
            if (press !== started) return
            started.holding = true
            el.setPointerCapture(started.id)
            el.dataset.dragging = ''
            drag(star, started.from, started.from)
          }, HOLD)
        },
        onPointerMove(e: PointerEvent<HTMLElement>) {
          if (press?.id !== e.pointerId) return
          const to = [e.clientX, e.clientY]
          const far = Math.hypot(to[0] - press.from[0], to[1] - press.from[1])
          if (press.timer && !press.holding) {
            // Moving early means a swipe, so leave it to the page.
            if (far > TOUCH_SLACK) {
              window.clearTimeout(press.timer)
              press = null
            }
            return
          }
          if (!press.moved && far <= SLACK) return
          press.holding = press.moved = true
          e.currentTarget.dataset.dragging = ''
          drag(star, press.from, to)
        },
        onPointerUp: end,
        onPointerCancel: end,
        onLostPointerCapture: end,
      }),
    }
  }, [])
}
