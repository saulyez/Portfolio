import { HERO, LINKS } from '../content'

export function Nav() {
  return (
    <nav
      aria-label="Main"
      className="rise fixed inset-x-0 top-4 z-20 mx-auto flex w-fit items-center gap-6 rounded-2xl border border-white/10 bg-[#181818]/60 p-2 backdrop-blur-xl"
    >
      <a href="#top" className="focus-ring title-4 rounded-lg px-3 py-2 text-white">
        {HERO.name}
      </a>
      <a
        href={LINKS.email}
        className="focus-ring button-sm rounded-lg bg-white/10 px-3 py-2 text-white transition-colors duration-300 ease-out-soft hover:bg-white/20 active:scale-[0.98]"
      >
        Email me
      </a>
    </nav>
  )
}
