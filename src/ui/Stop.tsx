import { useEffect, useRef, type ReactNode } from 'react'
import { anchor, locate, snap, STOPS, textAmount, type Location } from '../journey'
import { flyTo, onScroll } from '../world/scroll'

interface Props {
  index: number
  children: ReactNode
  className?: string
  onMove?: (at: Location) => void
}

export const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** One screen of text that fades in on arrival and out on departure. */
export function Stop({ index, children, className = '', onMove }: Props) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => onScroll((progress) => {
    const el = ref.current
    if (!el) return
    const still = reduced()
    const at = still ? snap(locate(progress)) : locate(progress)
    const amount = textAmount(index, at)
    el.style.opacity = String(amount)
    el.style.pointerEvents = amount > 0.5 ? '' : 'none'
    const from = at.index < index ? 32 : -32
    el.style.transform = still ? '' : `translateY(${(1 - amount) * from}px)`
    onMove?.(at)
  }), [index, onMove])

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
