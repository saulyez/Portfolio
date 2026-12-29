import { useEffect, useState } from 'react'
import { invalidate } from '@react-three/fiber'
import { clockTower } from './clockTower'
import { ExperiencePlace, experience } from './ExperiencePlace'
import { ocean } from './ocean'
import { orbit } from './orbit'
import { Place } from './Place'
import { ProjectStars } from './ProjectStars'
import type { PlaceGeometry } from './sketch'
import { SkillRing } from './SkillRing'
import { stars } from './stars'
import { volcano } from './volcano'

/** Each place, in journey order. The first stop is the network itself. */
const PLACES = [
  { build: volcano, colors: ['#E0481C', '#FFC46B'] },
  { build: clockTower, colors: ['#D9552F', '#FFD08A'] },
  { build: experience, colors: ['#00C47A', '#E4F0EC'] },
  { build: stars, colors: ['#7F95D8', '#FFFFFF'] },
  { build: orbit, colors: ['#1FA05C', '#CFFFB0'] },
  { build: ocean, colors: ['#2A62A8', '#FFAE4A'] },
] as const

/** Builds the places one at a time, so the opening scene never stutters. */
export function Places({ density, still, bloom }: { density: number; still: boolean; bloom: boolean }) {
  const [built, setBuilt] = useState<{ density: number; list: PlaceGeometry[] }>({ density, list: [] })
  const list = built.density === density ? built.list : []

  useEffect(() => {
    let timer = 0
    const made: PlaceGeometry[] = []
    const next = () => {
      made.push(PLACES[made.length].build(density))
      setBuilt({ density, list: [...made] })
      invalidate()
      if (made.length < PLACES.length) timer = window.setTimeout(next, 60)
    }
    timer = window.setTimeout(next, 100)
    return () => window.clearTimeout(timer)
  }, [density])

  return <>
    {list.map((geometry, i) => i === 2 ? (
      <ExperiencePlace key={PLACES[i].colors[0]} geometry={geometry} colors={PLACES[i].colors} still={still} boost={!bloom} />
    ) : (
      <Place key={PLACES[i].colors[0]} stop={i + 1} geometry={geometry} colors={PLACES[i].colors} still={still} />
    ))}
    {list.length === PLACES.length && <>
      <ProjectStars density={density} colors={PLACES[3].colors} still={still} />
      <SkillRing />
    </>}
  </>
}
