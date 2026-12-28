import { useFrame } from '@react-three/fiber'
import { Vector3, type Camera } from 'three'
import { STOPS, textAmount } from '../journey'
import { starsHaveLabels } from '../world/path'
import { view } from '../world/view'
import { REACH } from './arrange'
import { carry, held, picks, places } from './picked'
import { starGrips, starSpots } from './starSpots'

const spot = new Vector3()
const [X, Y, Z] = STOPS[4].origin
/** Which star is in hand, and how far its centre is from the pointer. */
const grip = { star: -1, x: 0, y: 0 }

/** Where a point on screen lands in the scene, at the given depth. */
function under([px, py]: number[], z: number, camera: Camera, size: { width: number; height: number }) {
  spot.set((px / size.width) * 2 - 1, 1 - (py / size.height) * 2, 0.5).unproject(camera).sub(camera.position)
  const far = (z + Z - camera.position.z) / spot.z
  return [camera.position.x + spot.x * far - X, camera.position.y + spot.y * far - Y]
}

/** On phones, keeps a finger's star in the clear: below the navbar, and above or beside the text. */
function inTheClear([px, py]: number[], open: boolean, { width, height }: { width: number; height: number }) {
  const text = document.getElementById('projects-title')?.parentElement?.getBoundingClientRect()
  const margin = open ? 44 : 28
  const sideways = width > height
  const left = (sideways ? text?.right ?? 0 : 0) + margin
  const top = (sideways ? 60 : 92) + margin
  const bottom = (sideways ? height : text?.top ?? height) - margin
  return [Math.min(Math.max(px, left), width - margin), Math.max(Math.min(py, bottom), top)]
}

/** Keeps each project button on its star, and a dragged star under the pointer. On phones the buttons sit in a row instead. */
export function StarTracker() {
  useFrame(({ camera, size }) => {
    if (textAmount(4, view.at) === 0) return
    const row = !starsHaveLabels(size.width, size.height)
    camera.updateMatrixWorld()

    // A star that is held but has not moved yet stays exactly where it is.
    if (held.star >= 0 && held.to !== held.from) {
      const at = places[held.star]
      if (grip.star !== held.star) {
        // Remember which part of the star was grabbed, so it does not jump to the pointer.
        const [x, y] = under(held.from, at[2], camera, size)
        Object.assign(grip, { star: held.star, x: at[0] - x, y: at[1] - y })
      }
      const [x, y] = under(row ? inTheClear(held.to, picks[held.star] > 0.5, size) : held.to, at[2], camera, size)
      carry(x + grip.x, y + grip.y)
    } else grip.star = -1

    starSpots.forEach((el, i) => {
      if (!el || !places[i]) return
      // The label of a picked star hangs from the bottom of the open shape.
      const [x, y, z] = places[i]
      spot.set(X + x, Y + y - (row ? 0 : REACH * picks[i]), Z + z).project(camera)
      const to = `translate(${((spot.x + 1) / 2) * size.width}px, ${((1 - spot.y) / 2) * size.height}px)`
      el.style.transform = row ? '' : to
      const area = starGrips[i]
      if (area) area.style.transform = to
    })
  })
  return null
}
