import { useCallback, useEffect, useRef, useState } from 'react'
import { ABOUT, CONTACT, EDUCATION, EXPERIENCE, LINKS, TAGLINE } from '../content'
import { locate, STOPS, type Location } from '../journey'
import { getSunMoodSnapshot, onSunMood, type SunEyebrow, type SunMoodSnapshot } from '../network/sunMood'
import { onScroll } from '../world/scroll'
import { reduced, Stop } from './Stop'

const ramp = (x: number, a: number, b: number) => Math.min(Math.max((x - a) / (b - a), 0), 1)

export function About() {
  return (
    <Stop index={1} className="compact:pb-4">
      <div className="column read-scrim short:max-w-[54vw]">
        <h2 id="about-title" className="heading-2 heading-fade text-balance compact:text-2xl">{ABOUT.title}</h2>
        {ABOUT.body.map((p) => <p key={p} className="body-3 mt-4 text-pretty text-[#C9C9C9] compact:mt-2 compact:text-sm compact:leading-snug short:mt-1.5 short:text-[13px] short:leading-[1.35]">{p}</p>)}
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
      </div>
    </Stop>
  )
}

/** The first job slides up, then the text returns to the top for the second to do the same. */
const slidePerJob = (hold: number) => ramp(hold, 0.2, 0.38) - ramp(hold, 0.42, 0.58) + ramp(hold, 0.68, 0.92)

export function Experience() {
  const jobs = useRef<(HTMLElement | null)[]>([])
  // The two jobs share the stop: the second takes over as the horse becomes Big Ben.
  const swap = useCallback(({ index, hold }: Location) => {
    const t = index > 3 ? 1 : index < 3 ? 0 : hold
    const still = reduced()
    const show = [1 - ramp(t, 0.42, 0.5), ramp(t, 0.5, 0.58)]
    jobs.current.forEach((el, i) => {
      if (!el) return
      const amount = still ? Number(i === 0 ? t < 0.5 : t >= 0.5) : show[i]
      el.style.opacity = String(amount)
      el.style.transform = still ? '' : `translateY(${(1 - amount) * (i ? 24 : -24)}px)`
    })
  }, [])
  return (
    <Stop index={3} className="compact:pb-4" onMove={swap} slide={slidePerJob}>
      <div className="column read-scrim short:max-w-[54vw]">
        <h2 id="experience-title" className="heading-2 heading-fade text-balance compact:text-2xl">{EXPERIENCE.title}</h2>
        <div className="mt-4 grid compact:mt-2 short:mt-2">
          {EXPERIENCE.jobs.map((job, i) => (
            <article key={job.role} ref={(el) => { jobs.current[i] = el }} className="col-start-1 row-start-1">
              <h3 className="title-2 text-balance text-white compact:text-base">{job.role}</h3>
              <p className="caption-2 mt-1" style={{ color: i === 0 ? '#4DE0A3' : STOPS[3].accent }}>{job.when}</p>
              <p className="body-3 mt-2 text-pretty text-[#C9C9C9] compact:text-sm compact:leading-snug">{job.body}</p>
            </article>
          ))}
        </div>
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

function LinkedInIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 fill-current">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  )
}

function GitHubIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 fill-current">
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  )
}

function eyebrowCopy(eyebrow: SunEyebrow) {
  if (eyebrow === 'warn') return CONTACT.rogue.warnEyebrow
  if (eyebrow === 'angry') return CONTACT.rogue.angryEyebrow
  if (eyebrow === 'overdrive') return CONTACT.rogue.overdriveEyebrow
  if (eyebrow === 'calming' || eyebrow === 'calming-fade') return CONTACT.rogue.calmingEyebrow
  return ''
}

function eyebrowColor(eyebrow: SunEyebrow) {
  if (eyebrow === 'warn') return '#FF7A45'
  if (eyebrow === 'angry' || eyebrow === 'overdrive') return '#FF453A'
  if (eyebrow === 'calming' || eyebrow === 'calming-fade') return '#FFA05C'
  return '#FF7A45'
}

export function Contact() {
  const [mood, setMood] = useState<SunMoodSnapshot>(getSunMoodSnapshot)
  const [lastEyebrow, setLastEyebrow] = useState<{ text: string; color: string }>({
    text: eyebrowCopy(mood.eyebrow),
    color: eyebrowColor(mood.eyebrow),
  })
  const [angryBodyMode, setAngryBodyMode] = useState<'angry' | 'overdrive'>('angry')

  useEffect(() => onSunMood((next) => {
    setMood(next)
    const text = eyebrowCopy(next.eyebrow)
    if (text) setLastEyebrow({ text, color: eyebrowColor(next.eyebrow) })
    if (next.phase === 'angry' || next.phase === 'overdrive') setAngryBodyMode(next.phase)
  }), [])

  const eyebrowShown = mood.eyebrow !== 'none' && mood.eyebrow !== 'calming-fade'
  const pulsing = mood.eyebrow === 'angry' || mood.eyebrow === 'overdrive'
  const showAngryBody = mood.textAngry && angryBodyMode === 'angry'
  const showOverdriveBody = mood.textAngry && angryBodyMode === 'overdrive'
  const announcement = mood.announcement === 'angry'
    ? CONTACT.rogue.announceAngry
    : mood.announcement === 'calm'
      ? CONTACT.rogue.announceCalm
      : ''

  return (
    <Stop index={6}>
      <div className="column relative">
        <div
          aria-hidden="true"
          data-shown={eyebrowShown}
          data-slow={mood.eyebrow === 'calming-fade' || undefined}
          className="rogue-eyebrow caption-4 pointer-events-none absolute -top-7 left-0 flex items-center gap-2 tracking-[0.12em] whitespace-nowrap uppercase short:-top-6 short:text-[11px]"
          style={{ color: lastEyebrow.color }}
        >
          <span
            className="rogue-dot size-1.5 rounded-full"
            data-pulse={pulsing || undefined}
            style={{ backgroundColor: lastEyebrow.color }}
          />
          {lastEyebrow.text}
        </div>
        <h2 id="contact-title" className="heading-1 grid">
          <span
            className="heading-fade rogue-swap col-start-1 row-start-1"
            data-shown={!mood.textAngry}
            aria-hidden={mood.textAngry || undefined}
          >
            {CONTACT.title}
          </span>
          <span
            className="heading-fade-rogue rogue-swap col-start-1 row-start-1"
            data-shown={mood.textAngry}
            aria-hidden={!mood.textAngry || undefined}
          >
            {CONTACT.rogue.angryTitle}
          </span>
        </h2>
        <div className="body-3 mt-4 grid text-pretty text-[#C9C9C9]">
          <p
            className="rogue-swap col-start-1 row-start-1"
            data-shown={!mood.textAngry}
            aria-hidden={mood.textAngry || undefined}
          >
            {CONTACT.body}
          </p>
          <p
            className="rogue-swap col-start-1 row-start-1 short:max-w-[70%]"
            data-shown={showAngryBody}
            aria-hidden={!showAngryBody || undefined}
          >
            {CONTACT.rogue.angryBody}
          </p>
          <p
            className="rogue-swap col-start-1 row-start-1 short:max-w-[70%]"
            data-shown={showOverdriveBody}
            aria-hidden={!showOverdriveBody || undefined}
          >
            {CONTACT.rogue.overdriveBody}
          </p>
        </div>
        <div className="mt-6 flex items-center gap-3">
          <a
            href={LINKS.linkedin}
            target="_blank"
            rel="noreferrer"
            aria-label={CONTACT.cta}
            title={CONTACT.cta}
            data-rogue={mood.textAngry || undefined}
            className="focus-ring contact-icon"
          >
            <LinkedInIcon />
          </a>
          <a
            href={LINKS.github}
            target="_blank"
            rel="noreferrer"
            aria-label={CONTACT.github}
            title={CONTACT.github}
            data-rogue={mood.textAngry || undefined}
            className="focus-ring contact-icon"
          >
            <GitHubIcon />
          </a>
        </div>
        <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
      </div>
    </Stop>
  )
}
