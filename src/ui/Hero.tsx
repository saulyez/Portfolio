import { useEffect, useRef } from 'react'
import { EXPERIENCE, HERO, LINKS } from '../content'
import { onScroll } from '../world/scroll'

const ramp = (x: number, a: number, b: number) => Math.min(Math.max((x - a) / (b - a), 0), 1)

/** The text over the scene. Scroll progress fades each block in and out. */
export function Hero() {
  const hero = useRef<HTMLElement>(null)
  const experience = useRef<HTMLElement>(null)

  useEffect(() => onScroll((progress) => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const show = (el: HTMLElement | null, amount: number, shift: number) => {
      if (!el) return
      el.style.opacity = String(amount)
      el.style.transform = still ? '' : `translateY(${shift}px)`
      el.style.pointerEvents = amount > 0.5 ? '' : 'none'
    }
    const leaving = ramp(progress, 0.03, 0.2)
    const arriving = ramp(progress, 0.74, 0.92)
    show(hero.current, 1 - leaving, leaving * -32)
    show(experience.current, arriving, (1 - arriving) * 32)
  }), [])

  return (
    <>
      <section ref={hero} aria-labelledby="hero-title" className="stage">
        <div className="rise max-w-[680px]">
          <h1 id="hero-title" className="heading-1 heading-fade">
            {HERO.heading.map((line) => <span key={line} className="block">{line}</span>)}
          </h1>
          <p className="body-3 mt-4 max-w-[480px] text-pretty text-[#C9C9C9]">{HERO.sub}</p>
          <a
            href={LINKS.email}
            // Keyboard users can reach this after it fades, so bring it back into view.
            onFocus={() => { if (window.scrollY > window.innerHeight * 0.3) window.scrollTo({ top: 0 }) }}
            className="focus-ring button-md mt-6 inline-flex min-h-11 items-center rounded-lg bg-white px-3 py-2 text-black transition-[background-color,scale] duration-300 ease-out-soft hover:bg-[#FFD9A3] active:scale-[0.98]"
          >
            {HERO.cta}
          </a>
        </div>
        <p className="rise caption-4 hidden text-[#9B9B9B] md:block">{HERO.hint}</p>
      </section>

      <section ref={experience} aria-labelledby="experience-title" className="stage" style={{ opacity: 0 }}>
        <div className="max-w-[440px]">
          <h2 id="experience-title" className="heading-2 heading-fade">{EXPERIENCE.title}</h2>
          <p className="title-2 mt-4 text-balance text-white">{EXPERIENCE.role}</p>
          <p className="caption-2 mt-1 text-[#FFB347]">{EXPERIENCE.when}</p>
          <p className="body-3 mt-4 text-pretty text-[#C9C9C9]">{EXPERIENCE.body}</p>
        </div>
      </section>
    </>
  )
}
