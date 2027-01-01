import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { locate, routePosition, STOPS } from '../journey'
import { getSunMoodSnapshot, onSunMood, type SunMoodSnapshot } from '../network/sunMood'
import { onScroll } from '../world/scroll'
import { goTo } from './navigate'

/** The navbar: a route line with a signal that travels along it as you scroll. */
export function Route() {
  const bar = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const [current, setCurrent] = useState(0)
  const [open, setOpen] = useState(false)
  const [mood, setMood] = useState<SunMoodSnapshot>(getSunMoodSnapshot)

  useEffect(() => onSunMood(setMood), [])

  useEffect(() => onScroll((progress) => {
    const at = locate(progress)
    bar.current?.style.setProperty('--route', String(routePosition(at)))
    // A stop becomes current once the flight towards it is mostly done.
    setCurrent(at.flight > 0.6 ? at.index + 1 : at.index)
  }), [])

  useEffect(() => {
    if (!open) return
    const close = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      toggle.current?.focus()
    }
    // Turning the phone sideways swaps the menu for the full bar.
    const turn = () => { if (!toggle.current?.offsetParent) setOpen(false) }
    window.addEventListener('keydown', close)
    window.addEventListener('resize', turn)
    document.documentElement.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', close)
      window.removeEventListener('resize', turn)
      document.documentElement.style.overflow = ''
    }
  }, [open])

  let accentColor = STOPS[current].accent
  if (current === STOPS.length - 1) {
    if (mood.eyebrow === 'warn') accentColor = '#FF7A45'
    else if (mood.textAngry) accentColor = '#FF453A'
  }
  const accent = { '--accent': accentColor } as CSSProperties
  const link = (i: number) => ({
    href: `#${STOPS[i].id}`,
    'aria-current': i === current ? ('location' as const) : undefined,
  })

  return (
    <nav ref={bar} aria-label="Journey" style={accent} className="rise fixed inset-x-0 top-4 z-30 px-4 short:top-2">
      <div className="route-bar relative mx-auto hidden w-full max-w-[768px] rounded-2xl border border-white/10 bg-[#181818]/80 px-2 pt-2 pb-1 backdrop-blur-xl md:block short:block">
        <div className="route-track" aria-hidden="true"><span className="route-fill" /><span className="route-signal"><i /></span></div>
        <ol className="relative flex">
          {STOPS.map((stop, i) => (
            <li key={stop.id} className="flex-1">
              <a {...link(i)} onClick={goTo(i)} className="route-stop focus-ring caption-4" data-reached={i <= current}>
                <span className="route-dot" />
                {stop.label}
              </a>
            </li>
          ))}
        </ol>
      </div>

      <div className="relative z-10 rounded-2xl border border-white/10 bg-[#181818]/80 p-2 backdrop-blur-xl md:hidden short:hidden">
        <div className="flex items-center justify-between pl-2">
          <span className="title-4 text-white">{STOPS[current].label}</span>
          <span className="flex items-center gap-2">
            <span className="caption-2 text-[#C9C9C9]">{current === 0 ? 'Start' : `${current} of ${STOPS.length - 1}`}</span>
            <button
              ref={toggle}
              type="button"
              aria-expanded={open}
              aria-controls="route-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen(!open)}
              className="focus-ring menu-toggle"
            >
              <span /><span />
            </button>
          </span>
        </div>
        <div className="route-track route-track-phone" aria-hidden="true"><span className="route-fill" /><span className="route-signal"><i /></span></div>
      </div>

      <div id="route-menu" inert={!open} data-open={open} className="route-menu md:hidden short:hidden">
        <ol className="flex flex-col gap-2">
          {STOPS.map((stop, i) => (
            <li key={stop.id} className="route-menu-item" style={{ '--i': i, '--accent': stop.accent } as CSSProperties}>
              <a {...link(i)} onClick={(e) => { setOpen(false); goTo(i)(e) }} className="focus-ring heading-4 flex items-center gap-4 rounded-lg py-2 text-white">
                <span className="size-2 rounded-full" style={{ background: i <= current ? stop.accent : '#4A4A4A' }} />
                {stop.label}
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  )
}
