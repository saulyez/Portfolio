import { useEffect, useRef, type ReactNode } from 'react'
import { anchor, locate, snap, STOPS, textAmount, type Location } from '../journey'
import { flyTo, onScroll, scroll } from '../world/scroll'

interface Props {
  index: number
  children: ReactNode
  className?: string
  onMove?: (at: Location) => void
  /** How far text that is too tall for the screen has slid up, 0 to 1, at a point in the stop. */
  slide?: (hold: number) => number
}

const slideOnce = (hold: number) => Math.min(Math.max((hold - 0.25) / 0.6, 0), 1)

export const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** One screen of text that fades in on arrival and out on departure. */
export function Stop({ index, children, className = '', onMove, slide = slideOnce }: Props) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    const text = el?.firstElementChild as HTMLElement | null
    if (!el || !text) return
    let extra = 0
    const slideText = (at: Location) => {
      const t = at.index < index ? 0 : at.index > index ? 1 : slide(at.hold)
      text.style.translate = extra > 0 ? `0 ${-extra * t}px` : ''
    }
    // Reading sizes while scrolling is slow, so they are only read when they change.
    const watch = new ResizeObserver(() => {
      const { paddingTop, paddingBottom } = getComputedStyle(el)
      extra = Math.max(0, text.offsetHeight - (el.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom)))
      el.dataset.tall = String(extra > 0)
      slideText(locate(scroll.current))
    })
    watch.observe(el)
    watch.observe(text)
    const stop = onScroll((progress) => {
      const still = reduced()
      const at = still ? snap(locate(progress)) : locate(progress)
      const amount = textAmount(index, at)
      el.style.opacity = String(amount)
      el.style.pointerEvents = amount > 0.5 ? '' : 'none'
      const from = at.index < index ? 32 : -32
      el.style.transform = still ? '' : `translateY(${(1 - amount) * from}px)`
      slideText(at)
      onMove?.(at)
    })
    return () => {
      watch.disconnect()
      stop()
    }
  }, [index, onMove, slide])

  return (
    <section
      ref={ref}
      aria-labelledby={`${STOPS[index].id}-title`}
      className={`stage ${className}`}
      style={{ opacity: index === 0 ? 1 : 0 }}
      // Keyboard focus can land on a stop that is out of view, so travel to it.
      onFocus={(e) => { if (Number(e.currentTarget.style.opacity) < 0.5) flyTo(anchor(index)) }}
    >
      {children}
    </section>
  )
}
