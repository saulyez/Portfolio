import { useEffect, useRef, useState } from 'react'
import { Canvas, invalidate, useFrame } from '@react-three/fiber'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import type { PerspectiveCamera } from 'three'
import { NeuralNetwork } from '../network/NeuralNetwork'
import { clock } from '../network/timeline'
import { textAmount } from '../journey'
import { flyCamera } from './path'
import { onChange, updatePicks } from '../places/picked'
import { Places } from '../places/Places'
import { onRing, updateRing } from '../places/ring'
import { StarTracker } from '../places/StarTracker'
import { onScroll } from './scroll'
import { updateView, view } from './view'

/** Quality steps, best first. The scene moves down one when frames run slow. */
const TIERS = [
  { dpr: 2, nodes: 1, bloom: true, smooth: 4 },
  { dpr: 1.25, nodes: 1, bloom: true, smooth: 0 },
  { dpr: 1, nodes: 0.5, bloom: true, smooth: 0 },
  { dpr: 1, nodes: 0.5, bloom: false, smooth: 0 },
]

function CameraRig({ still }: { still: boolean }) {
  useFrame(({ camera, size }, delta) => {
    updateView(still)
    updatePicks(delta, still)
    updateRing(textAmount(5, view.at) > 0, delta, still)
    flyCamera(camera as PerspectiveCamera, view.at, size.width, size.height, still)
  }, -1)
  // With reduced motion the scene only redraws when the page moves or a star is picked or dragged.
  useEffect(() => {
    if (!still) return
    const stops = [onScroll(() => invalidate()), onChange(() => invalidate()), onRing(() => invalidate())]
    return () => stops.forEach((stop) => stop())
  }, [still])
  return null
}

/** Reports when the average frame rate stays under 45 for two seconds. */
function FrameWatch({ onSlow }: { onSlow: () => void }) {
  const seen = useRef({ time: 0, frames: 0, warmup: 0 })
  useFrame((_, delta) => {
    const s = seen.current
    // Long gaps come from hidden tabs, not slow frames.
    if (delta > 0.5) return
    if (s.warmup < 1.5) {
      s.warmup += delta
      return
    }
    s.time += delta
    s.frames++
    if (s.time < 2) return
    const slow = s.frames / s.time < 45
    seen.current = { time: 0, frames: 0, warmup: slow ? 0 : 1.5 }
    if (slow) onSlow()
  })
  return null
}

export default function World({ still }: { still: boolean }) {
  const [tier, setTier] = useState(() => {
    const forced = import.meta.env.DEV && new URLSearchParams(window.location.search).get('tier')
    return forced ? Number(forced) : 0
  })
  const [phone] = useState(() => window.matchMedia('(max-width: 767px), (pointer: coarse)').matches)
  const { dpr, nodes, bloom, smooth } = TIERS[tier]
  const count = Math.round((phone ? 1800 : 5000) * nodes)

  return (
    <Canvas
      dpr={[1, dpr]}
      frameloop={still ? 'demand' : 'always'}
      camera={{ fov: 40, near: 0.01, far: 80, position: [0, 0, 4.1] }}
      gl={{ antialias: false, alpha: false, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.setClearColor('#000000')
        if (import.meta.env.DEV) Object.assign(window, { __clock: clock, __gl: gl })
      }}
    >
      <CameraRig still={still} />
      {!still && <FrameWatch onSlow={() => setTier((t) => Math.min(t + 1, TIERS.length - 1))} />}
      <NeuralNetwork count={count} still={still} bloom={bloom} pointMul={nodes < 1 ? 1.12 : 1} />
      <Places density={(phone ? 0.5 : 1) * (nodes < 1 ? 0.6 : 1)} still={still} bloom={bloom} />
      <StarTracker />
      {bloom && (
        <EffectComposer multisampling={smooth}>
          <Bloom mipmapBlur intensity={0.9} luminanceThreshold={0.12} luminanceSmoothing={0.3} radius={0.7} />
        </EffectComposer>
      )}
    </Canvas>
  )
}
