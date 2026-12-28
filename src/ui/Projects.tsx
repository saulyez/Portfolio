import { useEffect, useRef, useSyncExternalStore } from 'react'
import { PROJECTS } from '../content'
import { STOPS } from '../journey'
import { onChange, pick, pickedIndex } from '../places/picked'
import { starGrips, starSpots } from '../places/starSpots'
import { useStarDrag } from '../places/useStarDrag'
import { starsHaveLabels } from '../world/path'
import { reduced, Stop } from './Stop'

/** All projects at once. Picking a star shows its details. */
export function Projects() {
  const picked = useSyncExternalStore(onChange, pickedIndex)
  const { dragged, holding, handlers } = useStarDrag()
  const grips = useRef<HTMLDivElement>(null)
  const row = useRef<HTMLUListElement>(null)

  // React only listens passively for touches, and a passive listener cannot stop the page scrolling.
  useEffect(() => {
    const el = grips.current
    const keep = (e: TouchEvent) => { if (holding() && e.cancelable) e.preventDefault() }
    el?.addEventListener('touchmove', keep, { passive: false })
    return () => el?.removeEventListener('touchmove', keep)
  }, [holding])

  const choose = (i: number) => {
    if (dragged()) return
    pick(i)
  }
  const chooseStar = (i: number) => {
    if (dragged()) return
    choose(i)
    const [list, item] = [row.current, starSpots[i]]
    if (!list || !item || starsHaveLabels(window.innerWidth, window.innerHeight)) return
    // Bring the star's button into view, moving the row but never the page.
    const [a, b] = [list.getBoundingClientRect(), item.getBoundingClientRect()]
    list.scrollBy({ left: b.left + b.width / 2 - (a.left + a.width / 2), behavior: reduced() ? 'instant' : 'smooth' })
  }
  const project = PROJECTS[picked]
  return (
    <Stop index={4} className="low:pb-4">
      <div className="relative z-1 flex min-w-0 max-w-[440px] flex-col short:max-w-[52vw]">
        <h2 id="projects-title" className="heading-2 heading-fade short:py-1.5">Projects</h2>
        <p className="caption-2 mt-2 hidden text-[#A9A9A9] md:block short:hidden">Drag the stars to rearrange them.</p>
        <p className="caption-2 mt-2 text-[#A9A9A9] md:hidden short:hidden">Tap a star to open it. Hold to move it.</p>
        <ul ref={row} className="star-list" aria-label="Choose a project">
          {PROJECTS.map((p, i) => (
            <li key={p.name} ref={(el) => { starSpots[i] = el }} className="star-item">
              <button
                type="button"
                aria-pressed={i === picked}
                onClick={() => choose(i)}
                {...handlers(i)}
                className="star focus-ring button-sm"
              >
                {p.name}
              </button>
            </li>
          ))}
        </ul>
        <article aria-live="polite" className="mt-4 low:mt-2 md:min-h-[208px] short:mt-2 short:min-h-0">
          <div className="short:flex short:flex-wrap short:items-baseline short:gap-x-3">
            <h3 className="title-2 text-white">{project.name}</h3>
            <p className="caption-2 mt-1 text-[#A9BBF0]">{project.kind}</p>
          </div>
          <p className="body-3 mt-2 text-pretty short:mt-1 text-[#E2E2E2]">{project.body}</p>
          <p className="body-3 mt-2 text-pretty short:mt-1 text-[#C9C9C9]">{project.how}</p>
          <p className="caption-2 mt-2" style={{ color: STOPS[4].accent }}>{project.tech.join(', ')}</p>
          {project.link && (
            <a href={project.link} target="_blank" rel="noreferrer" className="focus-ring button-quiet mt-2 short:absolute short:top-0 short:right-0 short:mt-0">See the code</a>
          )}
        </article>
      </div>
      {/* For pointers only. The buttons do the same for keyboards and screen readers. */}
      <div ref={grips} aria-hidden="true" onContextMenu={(e) => e.preventDefault()}>
        {PROJECTS.map((p, i) => (
          <div key={p.name} ref={(el) => { starGrips[i] = el }} data-open={i === picked} onClick={() => chooseStar(i)} {...handlers(i, true)} className="star-grip" />
        ))}
      </div>
    </Stop>
  )
}
