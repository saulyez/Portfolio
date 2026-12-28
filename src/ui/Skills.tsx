import { useMemo, useSyncExternalStore, type PointerEvent } from 'react'
import { EXPERIENCE, PROJECTS, SKILLS } from '../content'
import { STOPS } from '../journey'
import { pick } from '../places/picked'
import { bring, bringGroup, onRing, release, ring, ringPage, spin, stepTool, TOOLS } from '../places/ring'
import { jumpTo } from './navigate'
import { Stop } from './Stop'

/** Pixels a press may wander and still count as a tap. */
const SLACK = 8

/** The logo under a point on the page, with some allowance for the small ones. */
function logoAt({ clientX, clientY }: PointerEvent) {
  const [tool] = ringPage.spots
    .map(([x, y, half], i) => ({ i, half, far: Math.hypot(clientX - x, clientY - y) }))
    .filter(({ half, far }) => half > 0 && far < Math.max(half, 24))
    .sort((a, b) => a.far / a.half - b.far / b.half)
  return tool?.i
}

/** Dragging sideways spins the ring, and a tap brings a logo to the front. Swiping up or down still scrolls. */
function useSpin() {
  return useMemo(() => {
    let press: { id: number; from: number; last: number; y: number; moved: boolean } | null = null

    const end = (e: PointerEvent<HTMLElement>) => {
      if (press?.id !== e.pointerId) return
      const { moved } = press
      press = null
      delete e.currentTarget.dataset.dragging
      if (moved) release()
      else if (e.type === 'pointerup') {
        const tool = logoAt(e)
        if (tool !== undefined) bring(tool)
      }
    }

    return {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (press || e.button !== 0 || !e.isPrimary) return
        press = { id: e.pointerId, from: e.clientX, last: e.clientX, y: e.clientY, moved: false }
        e.currentTarget.setPointerCapture(e.pointerId)
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        if (e.pointerType === 'mouse') ring.hovered = logoAt(e) !== undefined
        if (press?.id !== e.pointerId) return
        if (!press.moved && Math.hypot(e.clientX - press.from, e.clientY - press.y) <= SLACK) return
        press.moved = true
        e.currentTarget.dataset.dragging = ''
        spin((press.last - e.clientX) / ringPage.pixels)
        press.last = e.clientX
      },
      onPointerLeave() {
        ring.hovered = false
      },
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
    }
  }, [])
}

/** Skill-to-Proof spotlight paired with the 3D orbital ring of logos. */
export function Skills() {
  const frontIndex = useSyncExternalStore(onRing, () => ring.front)
  const front = TOOLS[frontIndex] ?? TOOLS[0]
  const group = SKILLS.groups[front.group]
  const handlers = useSpin()

  return (
    <Stop index={5} className="low:pb-4">
      <div
        className="relative z-10 flex min-w-0 max-w-[440px] flex-col short:max-w-[52vw]"
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') ring.paused = true }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') ring.paused = false }}
        onFocus={() => { ring.paused = true }}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) ring.paused = false
        }}
      >
        <h2 id="skills-title" className="heading-2 heading-fade text-balance low:text-3xl">{SKILLS.title}</h2>
        <p className="caption-2 mt-2 hidden text-[#A9A9A9] md:block short:hidden">Drag the ring or pick a group.</p>
        <p className="caption-2 mt-2 text-[#A9A9A9] md:hidden short:hidden">Swipe the ring or pick a group.</p>

        <ul className="skill-tabs" aria-label="Skill groups">
          {SKILLS.groups.map((g, i) => (
            <li key={g.name} className="flex-none">
              <button
                type="button"
                aria-pressed={i === front.group}
                onClick={() => bringGroup(i)}
                className="skill-tab focus-ring button-sm"
              >
                {g.name}
              </button>
            </li>
          ))}
        </ul>

        <article
          aria-live="polite"
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft') { e.preventDefault(); stepTool(-1) }
            else if (e.key === 'ArrowRight') { e.preventDefault(); stepTool(1) }
          }}
          className="skill-spotlight"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="title-2 text-white">{front.name}</h3>
              <p className="caption-2 mt-0.5" style={{ color: STOPS[5].accent }}>{group.name}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="caption-4 mr-1 tabular-nums text-[#8F8F8F]">{frontIndex + 1}/{TOOLS.length}</span>
              <button
                type="button"
                aria-label="Previous tool"
                onClick={() => stepTool(-1)}
                className="skill-step focus-ring"
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="Next tool"
                onClick={() => stepTool(1)}
                className="skill-step focus-ring"
              >
                ›
              </button>
            </div>
          </div>

          <p className="body-3 mt-3 text-pretty text-[#E2E2E2] short:mt-1.5 low:mt-2 low:text-sm">{front.note}</p>

          {front.proof && front.proof.length > 0 && (
            <div className="mt-3 short:mt-1.5 low:mt-2">
              <p className="caption-4 text-[#9B9B9B]">Used in</p>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {front.proof.map((item) => {
                  const label = item.label
                    ?? (item.kind === 'project' ? PROJECTS[item.index]?.name : EXPERIENCE.jobs[item.index]?.role)
                  if (!label) return null
                  const open = () => {
                    if (item.kind === 'project') {
                      pick(item.index)
                      jumpTo(4)
                    } else {
                      jumpTo(3, item.index === 1 ? 0.72 : 0.2)
                    }
                  }
                  return (
                    <button
                      key={`${item.kind}-${item.index}`}
                      type="button"
                      onClick={open}
                      className="skill-proof-chip focus-ring caption-4"
                    >
                      <span>{label}</span>
                      <span aria-hidden="true" style={{ color: STOPS[5].accent }}>↗</span>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </article>
      </div>

      {/* For pointers only. Category tabs and stepper controls above provide keyboard and screen-reader access. */}
      <div aria-hidden="true" className="ring-area" {...handlers}>
        <div ref={(el) => { ringPage.halo = el }} className="ring-halo" />
        {TOOLS.map(({ name, logo }, i) => (
          <img key={name} ref={(el) => { ringPage.logos[i] = el }} src={logo} alt="" draggable={false} className="ring-logo" />
        ))}
      </div>
    </Stop>
  )
}
