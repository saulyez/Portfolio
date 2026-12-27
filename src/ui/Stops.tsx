import { useCallback, useEffect, useRef } from 'react'
import { ABOUT, CONTACT, EDUCATION, EXPERIENCE, LINKS, SKILLS, TAGLINE } from '../content'
import { locate, STOPS, type Location } from '../journey'
import { onScroll } from '../world/scroll'
import { reduced, Stop } from './Stop'

const ramp = (x: number, a: number, b: number) => Math.min(Math.max((x - a) / (b - a), 0), 1)

export function About() {
  return (
    <Stop index={1}>
      <div className="column">
        <h2 id="about-title" className="heading-2 heading-fade text-balance">{ABOUT.title}</h2>
        {ABOUT.body.map((p) => <p key={p} className="body-3 mt-4 text-pretty text-[#C9C9C9] short:mt-2">{p}</p>)}
      </div>
    </Stop>
  )
}

export function Education() {
  const { main, earlier } = EDUCATION
  return (
    <Stop index={2} className="low:pb-4">
      <div className="campus-panel">
        <h2 id="education-title" className="heading-2 heading-fade text-balance low:text-2xl">{EDUCATION.title}</h2>
        <h3 className="title-2 mt-4 text-white short:mt-2 low:mt-2 low:text-base">{main.name}</h3>
        <p className="caption-2 mt-1" style={{ color: STOPS[2].accent }}>{main.where}</p>
        <p className="body-3 mt-2 text-pretty low:text-sm text-[#C9C9C9]">{main.detail}</p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 short:mt-2 short:grid-cols-2 low:mt-2 low:grid-cols-2">
          {earlier.map((e) => (
            <li key={e.name}>
              <h3 className="title-4 text-white">{e.name}</h3>
              <p className="caption-2 mt-1 text-pretty text-[#C9C9C9]">{e.detail}</p>
            </li>
          ))}
        </ul>
        <p className="caption-5 mt-4 text-pretty text-[#A8A8A8] short:mt-2 low:mt-2">{EDUCATION.credit}</p>
      </div>
    </Stop>
  )
}

/** The first job slides up, then the text returns to the top for the second to do the same. */
const slidePerJob = (hold: number) => ramp(hold, 0.2, 0.38) - ramp(hold, 0.42, 0.58) + ramp(hold, 0.68, 0.92)

export function Experience() {
  const jobs = useRef<(HTMLElement | null)[]>([])
  // The two jobs share the stop: the second takes over halfway round the castle.
  const swap = useCallback(({ index, hold }: Location) => {
    const t = index > 3 ? 1 : index < 3 ? 0 : hold
    const still = reduced()
    const show = [1 - ramp(t, 0.42, 0.5), ramp(t, 0.5, 0.58)]
    jobs.current.forEach((el, i) => {
      if (!el) return
      const amount = still ? Number(show[i] > 0.5 || (i === 1 && t >= 0.5)) : show[i]
      el.style.opacity = String(amount)
      el.style.transform = still ? '' : `translateY(${(1 - amount) * (i ? 24 : -24)}px)`
    })
  }, [])
  return (
    <Stop index={3} onMove={swap} slide={slidePerJob}>
      <div className="column">
        <h2 id="experience-title" className="heading-2 heading-fade text-balance">{EXPERIENCE.title}</h2>
        <div className="mt-4 grid short:mt-2">
          {EXPERIENCE.jobs.map((job, i) => (
            <article key={job.role} ref={(el) => { jobs.current[i] = el }} className="col-start-1 row-start-1">
              <h3 className="title-2 text-balance text-white">{job.role}</h3>
              <p className="caption-2 mt-1" style={{ color: STOPS[3].accent }}>{job.when}</p>
              <p className="body-3 mt-2 text-pretty text-[#C9C9C9]">{job.body}</p>
            </article>
          ))}
        </div>
      </div>
    </Stop>
  )
}

export function Skills() {
  return (
    <Stop index={5}>
      <div className="column">
        <h2 id="skills-title" className="heading-2 heading-fade text-balance">{SKILLS.title}</h2>
        <dl className="mt-4 grid gap-3 short:mt-2 short:grid-cols-2">
          {SKILLS.groups.map((g) => (
            <div key={g.name}>
              <dt className="title-4" style={{ color: STOPS[5].accent }}>{g.name}</dt>
              <dd className="body-3 text-pretty text-[#E2E2E2]">{g.items.join(', ')}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Stop>
  )
}

/** One large line that lights up word by word on the flight to Contact. */
export function Tagline() {
  const ref = useRef<HTMLParagraphElement>(null)
  useEffect(() => onScroll((progress) => {
    const el = ref.current
    if (!el) return
    const { index, flight } = locate(progress)
    const still = reduced()
    const near = index === 5 ? flight : 0
    // With no flight to fill, reduced motion leaves this line out.
    el.style.opacity = still ? '0' : String(Math.min(ramp(near, 0.2, 0.28), 1 - ramp(near, 0.7, 0.78)))
    const words = el.querySelectorAll<HTMLElement>('[data-word]')
    words.forEach((word, i) => {
      word.style.opacity = near > 0.28 + (i / words.length) * 0.3 ? '1' : '0.3'
    })
  }), [])
  return (
    <p ref={ref} className="heading-2 pointer-events-none fixed inset-0 z-10 m-auto flex h-fit max-w-[768px] flex-col px-6 text-center text-balance text-white" style={{ opacity: 0 }}>
      {TAGLINE.map((line) => (
        <span key={line}>
          {line.split(' ').map((word, i) => <span key={i}><span data-word className="tagline-word">{word}</span> </span>)}
        </span>
      ))}
    </p>
  )
}

export function Contact() {
  return (
    <Stop index={6}>
      <div className="column">
        <h2 id="contact-title" className="heading-1 heading-fade">{CONTACT.title}</h2>
        <p className="body-3 mt-4 text-pretty text-[#C9C9C9]">{CONTACT.body}</p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <a href={LINKS.linkedin} target="_blank" rel="noreferrer" className="focus-ring button-main">{CONTACT.cta}</a>
          <a href={LINKS.github} target="_blank" rel="noreferrer" className="focus-ring button-quiet">{CONTACT.github}</a>
        </div>
      </div>
    </Stop>
  )
}
