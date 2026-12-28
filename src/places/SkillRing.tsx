import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { STOPS, textAmount } from '../journey'
import { view } from '../world/view'
import { fromFront, ringPage, STEP, TOOLS } from './ring'

const STOP = 5
/** Size of the ring, and how high it floats. */
const RADIUS = 3.55
const HEIGHT = 1.9
const BACK_SIZE = 0.42
const FRONT_SIZE = 1.3
/** About how far the camera is from the front logo. */
const NEAREST = 6
/** Base CSS pixel size of .ring-halo, scaled via GPU transform. */
const HALO_BASE = 240

const origin = new THREE.Vector3(...STOPS[STOP].origin)
const at = new THREE.Vector3()
let height = 0
/** The width the logos are drawn at. They only ever shrink from there, so they stay sharp. */
let drawn = 0

/** Lays the logos on the page around the ring in the 3D scene. The one at the front is the largest. */
export function SkillRing() {
  useFrame(({ camera, size }) => {
    if (textAmount(STOP, view.at) <= 0) return
    camera.updateMatrixWorld()
    const pixels = size.height / 2 / Math.tan((20 * Math.PI) / 180)
    if (height !== size.height || !ringPage.logos[0]?.style.width) {
      height = size.height
      drawn = Math.ceil((FRONT_SIZE / NEAREST) * pixels)
      for (const logo of ringPage.logos) if (logo) logo.style.width = `${drawn}px`
    }

    let best = -1
    TOOLS.forEach((_, i) => {
      const away = fromFront(i)
      const near = 1 - THREE.MathUtils.smoothstep(Math.abs(away), 0, STEP)
      // The large front logo needs room, so the others part around it.
      const part = 0.17 * (1 - Math.exp(-Math.abs(away) / (0.5 * STEP))) * (1 - Math.abs(away) / Math.PI)
      const angle = away + Math.sign(away) * part
      at.set(Math.sin(angle) * RADIUS, HEIGHT, Math.cos(angle) * RADIUS).add(origin)
      const depth = at.distanceTo(camera.position)
      at.project(camera)
      const x = ((at.x + 1) / 2) * size.width
      const y = ((1 - at.y) / 2) * size.height
      const wide = (THREE.MathUtils.lerp(BACK_SIZE, FRONT_SIZE, near) / depth) * pixels
      // Only the logos on the near half can be tapped.
      const spot = ringPage.spots[i]
      ;[spot[0], spot[1], spot[2]] = [x, y, Math.cos(angle) > -0.1 ? wide / 2 : 0]

      const logo = ringPage.logos[i]
      if (logo) {
        const depthFactor = (Math.cos(angle) + 1) / 2
        const colorOn = THREE.MathUtils.smoothstep(near, 0.15, 0.85)
        const saturate = THREE.MathUtils.lerp(0.08, 1, colorOn)
        const brightness = THREE.MathUtils.lerp(0.28, 0.62, depthFactor) + 0.38 * colorOn
        logo.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${wide / drawn})`
        // Muted in the background to match the WebGL world; full crisp color when focused at front.
        logo.style.filter = `saturate(${saturate.toFixed(3)}) brightness(${brightness.toFixed(3)})`
        logo.style.opacity = '1'
        logo.style.zIndex = String(Math.round((Math.cos(angle) + 1) * 100))
      }

      if (near <= best) return
      best = near
      ringPage.pixels = (RADIUS / depth) * pixels
      if (ringPage.halo) {
        const haloScale = (wide * 2.15) / HALO_BASE
        ringPage.halo.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${haloScale.toFixed(3)})`
        ringPage.halo.style.opacity = String(THREE.MathUtils.smoothstep(near, 0.35, 0.85))
      }
    })
  })
  return null
}
