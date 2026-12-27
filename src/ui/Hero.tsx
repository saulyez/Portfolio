import { HERO, LINKS } from '../content'
import { Stop } from './Stop'

export function Hero() {
  return (
    <Stop index={0}>
      <div className="rise max-w-[680px] short:max-w-[56vw]">
        <h1 id="top-title" className="heading-1 heading-fade">
          {HERO.heading.map((line) => <span key={line} className="block">{line}</span>)}
        </h1>
        <p className="body-3 mt-4 max-w-[480px] short:mt-2 text-pretty text-[#C9C9C9]">{HERO.sub}</p>
        <a href={LINKS.linkedin} target="_blank" rel="noreferrer" className="focus-ring button-main mt-6 short:mt-4">
          {HERO.cta}
        </a>
      </div>
      <p className="rise caption-4 hidden self-end text-[#9B9B9B] md:block">{HERO.hint}</p>
    </Stop>
  )
}
