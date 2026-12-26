import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { scroll } from '../world/scroll'
import { CLUSTER, layoutFor } from '../world/path'
import { buildCluster, buildNetwork, buildRing } from './shapes'
import {
  CORE_FRAG, CORE_VERT, LINE_FRAG, LINE_VERT, NODE_FRAG, NODE_VERT, RING_FRAG, RING_VERT,
} from './shaders'
import { clock, LOOP, weights } from './timeline'

const AMBER = new THREE.Vector3(1, 0.55, 0.18)
const PALE = new THREE.Vector3(1, 0.86, 0.66)
const ICE = new THREE.Vector3(0.2, 0.55, 1)

const RINGS = [
  { radius: 1.24, segments: 260, tilt: [0.35, 0, 0.18], speed: 0.1 },
  { radius: 1.36, segments: 200, tilt: [1.2, 0, -0.35], speed: -0.07 },
  { radius: 0.56, segments: 130, tilt: [-0.7, 0, 0.5], speed: 0.22 },
] as const

function createMaterials() {
  // Uniform objects in `shared` are used by every material, so one write updates all.
  const shared = {
    uTime: { value: 0 },
    uLoop: { value: 0 },
    uWake: { value: 0 },
    uCalm: { value: 0 },
    uDist: { value: 4 },
    uAspect: { value: 1 },
    uHover: { value: 0 },
    uPointer: { value: new THREE.Vector2() },
    uText: { value: new THREE.Vector2() },
    uPixel: { value: 900 },
    uPulse: { value: 0 },
  }
  const make = (
    vertexShader: string,
    fragmentShader: string,
    own: Record<string, THREE.IUniform>,
  ) =>
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { ...shared, ...own },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  const one = () => ({ uOpacity: { value: 1 }, uBoost: { value: 1 } })
  return {
    shared,
    nodes: make(NODE_VERT, NODE_FRAG, one()),
    lines: make(LINE_VERT, LINE_FRAG, one()),
    clusterNodes: make(NODE_VERT, NODE_FRAG, one()),
    clusterLines: make(LINE_VERT, LINE_FRAG, one()),
    ring: make(RING_VERT, RING_FRAG, { uOpacity: { value: 1 } }),
    core: make(CORE_VERT, CORE_FRAG, {
      uOpacity: { value: 1 },
      uSize: { value: 1 },
      uColor: { value: new THREE.Vector3() },
    }),
  }
}

interface Props {
  count: number
  still: boolean
}

export function NeuralNetwork({ count, still }: Props) {
  const network = useMemo(() => buildNetwork(count), [count])
  const cluster = useMemo(() => buildCluster(260, 0.2), [])
  const rings = useMemo(() => RINGS.map((r, i) => buildRing(r.radius, r.segments, 40 + i)), [])
  const mats = useMemo(createMaterials, [])

  const place = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  const clusterRef = useRef<THREE.Group>(null)
  const ringRefs = useRef<(THREE.Group | null)[]>([])
  const pointer = useRef({ x: 0, y: 0, active: 0 })
  const time = useRef({ now: 0, pulse: 0 })

  useEffect(() => () => {
    network.points.dispose()
    network.lines.dispose()
  }, [network])

  useEffect(() => {
    if (still || !window.matchMedia('(hover: hover)').matches) return
    const move = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = 1 - (e.clientY / window.innerHeight) * 2
      pointer.current.active = 1
    }
    const leave = () => { pointer.current.active = 0 }
    window.addEventListener('pointermove', move, { passive: true })
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      document.documentElement.removeEventListener('pointerleave', leave)
    }
  }, [still])

  useFrame(({ camera, size, gl }, delta) => {
    if (!place.current || !spin.current || !clusterRef.current) return
    const dt = Math.min(delta, 0.05)
    const T = time.current
    const { shared } = mats
    if (!still) T.now += dt

    const layout = layoutFor(size.width, size.height)
    const progress = still ? 0 : scroll.current
    const enter = THREE.MathUtils.smoothstep(progress, 0.12, 0.7)
    const calm = THREE.MathUtils.smoothstep(progress, 0, 0.3)
    const loop = still ? 0 : (clock.hold ?? T.now % LOOP)
    const w = weights(loop, calm)
    const wake = still ? 1 : Math.min(T.now / 2.5, 1)

    T.pulse += dt * (0.11 + 0.08 * w.brain + 0.12 * w.ultron)
    shared.uTime.value = T.now
    shared.uLoop.value = loop
    shared.uWake.value = wake
    shared.uCalm.value = calm
    shared.uPulse.value = T.pulse
    shared.uAspect.value = size.width / size.height
    shared.uPixel.value = size.height * gl.getPixelRatio()

    shared.uText.value.set(...layout.text)

    const p = pointer.current
    const ease = 1 - Math.exp(-dt * 4)
    shared.uPointer.value.x += (p.x - shared.uPointer.value.x) * ease
    shared.uPointer.value.y += (p.y - shared.uPointer.value.y) * ease
    shared.uHover.value += (p.active * (1 - enter) - shared.uHover.value) * ease

    place.current.position.set(...layout.centre)
    place.current.rotation.y = shared.uPointer.value.x * 0.22 * (1 - enter)
    place.current.rotation.x = -shared.uPointer.value.y * 0.16 * (1 - enter)
    spin.current.rotation.y += dt * (still ? 0 : 0.1 + 0.06 * w.ultron)
    spin.current.rotation.z = Math.sin(T.now * 0.11) * 0.12

    shared.uDist.value = camera.position.distanceTo(place.current.position)

    clusterRef.current.position.set(...CLUSTER).add(place.current.position)
    clusterRef.current.rotation.y = T.now * 0.12
    const boost = 0.3 + enter * 1.1
    mats.clusterNodes.uniforms.uBoost.value = boost
    mats.clusterLines.uniforms.uBoost.value = boost
    mats.clusterNodes.uniforms.uOpacity.value = enter
    mats.clusterLines.uniforms.uOpacity.value = enter
    // The shell dims once the camera is inside, so the cluster and text stand out.
    mats.nodes.uniforms.uOpacity.value = 1 - enter * 0.45
    mats.lines.uniforms.uOpacity.value = 1 - enter * 0.55

    const calmShare = w.sphere * THREE.MathUtils.smoothstep(wake, 0.6, 1)
    mats.ring.uniforms.uOpacity.value = calmShare * 0.42 * (1 - enter)
    ringRefs.current.forEach((ring, i) => {
      if (!ring) return
      ring.rotation.y += dt * (still ? 0 : RINGS[i].speed)
      ring.scale.setScalar(1 + (1 - w.sphere) * 0.18)
    })

    const core = mats.core.uniforms
    const beat = 1 + 0.06 * Math.sin(T.now * 1.6) + 0.05 * w.ultron * Math.sin(T.now * 2.7)
    core.uSize.value = (0.5 + 0.12 * w.brain) * beat
    core.uOpacity.value = THREE.MathUtils.smoothstep(wake, 0, 0.12) * (1 - enter)
    core.uColor.value.set(0, 0, 0)
      .addScaledVector(AMBER, w.sphere)
      .addScaledVector(PALE, w.brain)
      .addScaledVector(ICE, w.ultron)
  })

  return (
    <>
      <group ref={place}>
        <group ref={spin}>
          <lineSegments geometry={network.lines} material={mats.lines} frustumCulled={false} />
          <points geometry={network.points} material={mats.nodes} frustumCulled={false} />
        </group>
        {RINGS.map((r, i) => (
          <group key={r.radius} rotation={[...r.tilt]}>
            <group ref={(g) => { ringRefs.current[i] = g }}>
              <lineSegments geometry={rings[i]} material={mats.ring} frustumCulled={false} />
            </group>
          </group>
        ))}
        <mesh material={mats.core} frustumCulled={false}>
          <planeGeometry args={[2, 2]} />
        </mesh>
      </group>
      <group ref={clusterRef}>
        <lineSegments geometry={cluster.lines} material={mats.clusterLines} frustumCulled={false} />
        <points geometry={cluster.points} material={mats.clusterNodes} frustumCulled={false} />
      </group>
    </>
  )
}
