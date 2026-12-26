import * as THREE from 'three'

type Vec = [number, number, number]

/** Where the Experience cluster sits, relative to the centre of the network. */
export const CLUSTER: Vec = [0.1, 0, -0.45]

interface Layout {
  /** Centre of the network. It moves aside to leave room for the text. */
  centre: Vec
  start: Vec
  /** Final camera position, relative to the cluster. */
  end: Vec
  /** Right and top edge of the text area, in screen units from -1 to 1. */
  text: [number, number]
}

const WIDE: Layout = { centre: [0.85, 0.02, 0], start: [0, 0, 4.1], end: [-0.26, 0, 0.98], text: [-0.18, -0.1] }
const TALL: Layout = { centre: [0, 0.86, 0], start: [0, 0, 7], end: [0, -0.2, 1.45], text: [2, -0.2] }

export function layoutFor(width: number, height: number): Layout {
  const aspect = width / height
  if (aspect < 0.9) return TALL
  // Between square and widescreen, step back so the network still fits.
  const back = THREE.MathUtils.clamp((1.6 - aspect) * 2.2, 0, 1.6)
  return { ...WIDE, start: [0, 0, WIDE.start[2] + back] }
}

const from = new THREE.Vector3()
const mid = new THREE.Vector3()
const to = new THREE.Vector3()

/** Moves the camera along one curve: hero view, through the shell, to the cluster. */
export function flyCamera(
  camera: THREE.PerspectiveCamera, progress: number, width: number, height: number,
) {
  const { centre, start, end } = layoutFor(width, height)
  // Holds still at both ends, where there is something to read.
  const t = THREE.MathUtils.smootherstep(progress, 0.04, 0.84)

  from.set(...start)
  to.set(...CLUSTER).add(mid.set(...centre)).add(mid.set(...end))
  mid.set(centre[0] - 0.2, centre[1] + 0.22, 1.5)
  const a = (1 - t) * (1 - t)
  const b = 2 * t * (1 - t)
  const c = t * t
  camera.position.set(0, 0, 0).addScaledVector(from, a).addScaledVector(mid, b).addScaledVector(to, c)

  const pass = Math.sin(Math.PI * t)
  camera.rotation.set(0, 0, pass * 0.16)
  const fov = 40 + pass * 20
  if (Math.abs(camera.fov - fov) > 0.001) {
    camera.fov = fov
    camera.updateProjectionMatrix()
  }
}
