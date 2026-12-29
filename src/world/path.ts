import * as THREE from 'three'
import { focus } from '../places/picked'
import { STOPS, type Location, type Vec } from '../journey'

interface Layout {
  /** Centre of the opening network. It moves aside to leave room for the text. */
  centre: Vec
  /** Camera distance in the opening scene, and how much further back to stand at places. */
  start: number
  back: number
  /** How far to shift places on screen, as a share of its width and height. */
  shift: [number, number]
  /** Right and top edge of the text area, in screen units from -1 to 1. */
  text: [number, number]
  /** How far the camera moves towards the picked project, 0 to 1. */
  lean: number
  /** Scales the distance to the projects. Tablets stand closer, so the labels have room. */
  tall?: number
  /** How much further than other places the projects are shifted on screen. */
  aside?: number
  /** Extra distance on short landscape phones for About and Experience. */
  land?: number
}

const PROJECTS = 4
const SKILLS = 5

const WIDE: Layout = { centre: [0.85, 0.02, 0], start: 4.1, back: 1, shift: [0.17, 0], text: [-0.18, 0.4], lean: 0.05 }
const TALL: Layout = { centre: [0, 0.86, 0], start: 7, back: 1.65, shift: [0, 0.2], text: [2, 0], lean: 0.05, tall: 0.78 }

/** Phones held sideways. The same rule as the `short` variant in index.css. */
const isShort = (width: number, height: number) => height <= 540 && width / height >= 0.9
const SHORT: Layout = { ...WIDE, centre: [1.4, 0, 0], shift: [0.17, -0.06], text: [0.06, 0.9], lean: 0.05, aside: 1.62 }

/** Whether the project buttons sit on their stars, where they can be dragged. Small screens show a row instead. */
export const starsHaveLabels = (width: number, height: number) => width >= 768 && height > 540

export function layoutFor(width: number, height: number): Layout {
  const aspect = width / height
  if (aspect < 0.9) {
    // On short phones the text reaches higher up the screen.
    // There the constellation is smaller and higher, so its stars stay clear of the text and can be touched.
    const squeeze = THREE.MathUtils.clamp((780 - height) / 140, 0, 1)
    return { ...TALL, ...(width < 768 && { lean: 0.08, tall: 1 + 0.28 * squeeze, aside: 1 + 0.16 * squeeze }), text: [2, THREE.MathUtils.clamp(920 / height - 1.1, 0, 0.05)] }
  }
  // Narrower screens step back, so every star fits beside the text.
  if (isShort(width, height)) {
    return {
      ...SHORT,
      tall: THREE.MathUtils.clamp(1.1 + (2.16 - aspect) * 0.47, 1, 1.4),
      land: THREE.MathUtils.clamp(1 + (2.16 - aspect) * 0.45, 1, 1.18),
    }
  }
  // Between square and widescreen, step back so the scene still fits.
  const extra = THREE.MathUtils.clamp(1.6 - aspect, 0, 0.7)
  return { ...WIDE, start: WIDE.start + extra * 2.2, back: 1 + extra * 0.5 }
}

const eye = new THREE.Vector3()
const look = new THREE.Vector3()
const eyeB = new THREE.Vector3()
const lookB = new THREE.Vector3()
const bend = new THREE.Vector3()

/** Camera position and target while at a stop. */
function stand(index: number, hold: number, layout: Layout, outEye: THREE.Vector3, outLook: THREE.Vector3) {
  const stop = STOPS[index]
  outLook.set(...stop.look)
  if (index === 0) {
    outEye.set(0, 0, layout.start)
    return
  }
  outEye.set(...stop.eye)
  if (stop.eyeEnd) outEye.lerp(bend.set(...stop.eyeEnd), THREE.MathUtils.smoothstep(hold, 0, 1))
  const portraitTall = layout.shift[1] > 0 ? stop.tall ?? 1 : 1
  // On short upright phones, stand farther back for the tower finial. At
  // 390x844 layout.tall is 1, so the existing framing is left unchanged.
  const shortUpright = index === 3 && layout.shift[1] > 0 ? Math.max(1, layout.tall ?? 1) : 1
  const shortLand = layout.land && (index === 1 || index === 3) ? layout.land : 1
  outEye.sub(outLook).multiplyScalar(layout.back * portraitTall * shortUpright * shortLand).add(outLook)
  if (index === PROJECTS) {
    // Drift towards the picked project. Phones have more room, as no labels sit on the stars.
    outEye.sub(outLook).multiplyScalar((1 - layout.lean) * (layout.tall ?? 1)).add(outLook)
    bend.set(...focus).multiplyScalar(layout.lean)
    outEye.add(bend)
    outLook.add(bend)
  }
  // Beside two columns of text there is less room for the ring.
  if (index === SKILLS && layout.aside && layout.shift[0]) outEye.sub(outLook).multiplyScalar(1.24).add(outLook)
  // Stepping back must not sink the camera below the ground.
  if (index !== PROJECTS) outEye.y = Math.max(outEye.y, 0.6)
  bend.set(...stop.origin)
  outEye.add(bend)
  outLook.add(bend)
}

/** Flies the camera through the journey. */
export function flyCamera(
  camera: THREE.PerspectiveCamera, at: Location, width: number, height: number, still: boolean,
) {
  const layout = layoutFor(width, height)
  if (still) layout.lean = 0
  const { index, hold, flight } = at
  stand(index, hold, layout, eye, look)
  // A gentle curve: it starts and ends at rest without rushing through the middle.
  const t = THREE.MathUtils.smoothstep(flight, 0, 1)
  if (t > 0) {
    stand(index + 1, 0, layout, eyeB, lookB)
    if (index === 0) {
      // Bend the first flight so it passes straight through the network's core.
      bend.set(layout.centre[0] / 0.375, layout.centre[1] / 0.375, -4)
    } else {
      bend.addVectors(eye, eyeB).multiplyScalar(0.5)
      bend.y = (eye.y + eyeB.y) / 2 + 1
    }
    eye.multiplyScalar((1 - t) * (1 - t)).addScaledVector(bend, 2 * t * (1 - t)).addScaledVector(eyeB, t * t)
    look.lerp(lookB, t)
  }

  const pass = Math.sin(Math.PI * t)
  camera.position.copy(eye)
  camera.lookAt(look)
  // The horizon stays level and the zoom barely changes. Tilting or zooming
  // while moving is what makes scenes like this uncomfortable to watch.
  camera.fov = 40 + pass * 4

  // Slide the picture sideways, or up on phones, to leave room for the text.
  const side = (i: number) => {
    if (i === 0) return 0
    if (layout.land && (i === 1 || i === 3)) return 1.4
    if (i === PROJECTS && layout.aside) return layout.aside
    // Sideways phones list the skills in two columns, so the ring moves over too.
    if (i === SKILLS && layout.shift[0] && layout.aside) return layout.aside
    return layout.shift[0] ? STOPS[i].side ?? 1 : 1
  }
  const slide = t > 0 ? THREE.MathUtils.lerp(side(index), side(index + 1), t) : side(index)
  camera.setViewOffset(
    width, height, -layout.shift[0] * width * slide, layout.shift[1] * height * slide, width, height,
  )
}
