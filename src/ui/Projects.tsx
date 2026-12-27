import { useState } from 'react'
import { PROJECTS } from '../content'
import { STOPS } from '../journey'
import { pick } from '../places/picked'
import { starSpots } from '../places/starSpots'
import { Stop } from './Stop'

/** All projects at once. Picking a star shows its details. */
export function Projects() {
  const [picked, setPicked] = useState(0)
  const project = PROJECTS[picked]
  return (
    <Stop index={4}>
      <div className="flex min-w-0 max-w-[440px] flex-col">
        <h2 id="projects-title" className="heading-2 heading-fade">Projects</h2>
        <ul className="star-list" aria-label="Choose a project">
          {PROJECTS.map((p, i) => (
            <li key={p.name} ref={(el) => { starSpots[i] = el }} className="star-item">
              <button type="button" aria-pressed={i === picked} onClick={() => { setPicked(i); pick(i) }} className="star focus-ring button-sm">
                {p.name}
              </button>
            </li>
          ))}
        </ul>
        <article aria-live="polite" className="mt-4 md:min-h-[208px]">
          <h3 className="title-2 text-white">{project.name}</h3>
          <p className="caption-2 mt-1 text-[#A9BBF0]">{project.kind}</p>
          <p className="body-3 mt-2 text-pretty text-[#E2E2E2]">{project.body}</p>
          <p className="body-3 mt-2 text-pretty text-[#C9C9C9]">{project.how}</p>
          <p className="caption-2 mt-2" style={{ color: STOPS[4].accent }}>{project.tech.join(', ')}</p>
          {project.link && (
            <a href={project.link} target="_blank" rel="noreferrer" className="focus-ring button-quiet mt-2">See the code</a>
          )}
        </article>
      </div>
    </Stop>
  )
}
