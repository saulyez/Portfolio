import { useFrame } from '@react-three/fiber'
import { Vector3 } from 'three'
import { STOPS, textAmount } from '../journey'
import { view } from '../world/view'
import { REACH } from './arrange'
import { moves, picks } from './picked'
import { STARS } from './stars'
import { starSpots } from './starSpots'

const spot = new Vector3()

/** Keeps each project button on top of its star. On phones they sit in a row instead. */
export function StarTracker() {
  useFrame(({ camera, size }) => {
    if (textAmount(4, view.at) === 0) return
    const row = size.width < 768
    camera.updateMatrixWorld()
    starSpots.forEach((el, i) => {
      if (!el || !STARS[i]) return
      if (row) {
        el.style.transform = ''
        return
      }
      const [x, y, z] = STOPS[4].origin
      // A picked star moves, and its label hangs from the bottom of the open shape.
      const [dx, dy, dz] = moves[i]
      spot.set(STARS[i][0] + x + dx, STARS[i][1] + y + dy - REACH * picks[i], STARS[i][2] + z + dz).project(camera)
      el.style.transform = `translate(${((spot.x + 1) / 2) * size.width}px, ${((1 - spot.y) / 2) * size.height}px)`
    })
  })
  return null
}
