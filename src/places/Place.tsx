import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { buildAmount, STOPS } from '../journey'
import { LINE_FRAG, NODE_FRAG } from '../network/shaders'
import { sunMood } from '../network/sunMood'
import { layoutFor } from '../world/path'
import { view } from '../world/view'
import { PLACE_LINE_VERT, PLACE_NODE_VERT } from './shaders'
import type { PlaceGeometry } from './sketch'

// Stop 6 (Contact ocean) palette transitions driven by sunMood.
const OCEAN_BASE_CALM = new THREE.Color('#2A62A8')
const OCEAN_BASE_WARN2 = new THREE.Color('#224880')
const OCEAN_BASE_ANGRY = new THREE.Color('#1B2848')
const OCEAN_BASE_OVER = new THREE.Color('#17203B')
const OCEAN_ACCENT_CALM = new THREE.Color('#FFAE4A')
const OCEAN_ACCENT_WARN1 = new THREE.Color('#FF7338')
const OCEAN_ACCENT_WARN2 = new THREE.Color('#FF5232')
const OCEAN_ACCENT_ANGRY = new THREE.Color('#FF2E2E')
const OCEAN_ACCENT_OVER = new THREE.Color('#FF3B30')
const tmpOceanA = new THREE.Color()
const tmpOceanB = new THREE.Color()

interface Props {
  stop: number
  geometry: PlaceGeometry
  /** The place's two colours, main and highlight. */
  colors: readonly [string, string]
  still: boolean
  /** Additions to the shader, for a place that does more than stand there. Must not change. */
  extra?: { defines: Record<string, number>; uniforms: Record<string, THREE.IUniform> }
}

const between = (a: number, b: number) =>
  new THREE.Vector3(...STOPS[b].origin).sub(new THREE.Vector3(...STOPS[a].origin)).setLength(7)

/** Draws one place, and pours it in from its neighbours as the camera travels. */
export function Place({ stop, geometry, colors, still, extra }: Props) {
  const group = useRef<THREE.Group>(null)
  const [base, accent] = colors
  const { shared, nodes, lines, before, after } = useMemo(() => {
    const shared = {
      uTime: { value: 0 },
      uBuild: { value: 0 },
      uDist: { value: 9 },
      uTextOn: { value: 1 },
      uText: { value: new THREE.Vector2() },
      uFrom: { value: new THREE.Vector3() },
      uBase: { value: new THREE.Color(base) },
      uAccent: { value: new THREE.Color(accent) },
      uPixel: { value: 900 },
      uPulse: { value: 0 },
      uOpacity: { value: 1 },
      uBoost: { value: 1.25 },
      uAnger: { value: 0 },
      ...extra?.uniforms,
    }
    const make = (vertexShader: string, fragmentShader: string, defines = {}) =>
      new THREE.ShaderMaterial({
        vertexShader, fragmentShader, uniforms: shared, defines: { ...extra?.defines, ...defines }, transparent: true,
        depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
      })
    return {
      shared,
      nodes: make(PLACE_NODE_VERT, NODE_FRAG),
      lines: make(PLACE_LINE_VERT, LINE_FRAG, { LINES: 1 }),
      before: between(stop, stop - 1),
      after: stop < STOPS.length - 1 ? between(stop, stop + 1) : new THREE.Vector3(),
    }
  }, [stop, base, accent, extra])

  useEffect(() => () => {
    geometry.points.dispose()
    geometry.lines.dispose()
  }, [geometry])

  useFrame(({ camera, size, gl }, delta) => {
    if (!group.current) return
    const build = buildAmount(stop, view.at)
    group.current.visible = build > 0.001
    if (!group.current.visible) return
    if (!still) {
      const dt = Math.min(delta, 0.05)
      shared.uTime.value += dt
      shared.uPulse.value += dt * 0.1
    }
    shared.uBuild.value = build
    shared.uFrom.value.copy(view.at.index < stop ? before : after)
    shared.uDist.value = camera.position.distanceTo(group.current.position)
    shared.uTextOn.value = view.text
    shared.uText.value.set(...layoutFor(size.width, size.height).text)
    shared.uPixel.value = size.height * gl.getPixelRatio()
    if (stop === STOPS.length - 1) {
      const { agitation, anger, rage } = sunMood
      if (agitation === 0 && anger === 0 && rage === 0) {
        shared.uBase.value.copy(OCEAN_BASE_CALM)
        shared.uAccent.value.copy(OCEAN_ACCENT_CALM)
      } else {
        const wT = Math.min(agitation / 0.85, 1)
        tmpOceanA.copy(OCEAN_BASE_CALM).lerp(OCEAN_BASE_WARN2, wT)
        tmpOceanB.copy(OCEAN_BASE_ANGRY).lerp(OCEAN_BASE_OVER, rage)
        shared.uBase.value.copy(tmpOceanA).lerp(tmpOceanB, anger)

        if (agitation <= 0.45) {
          tmpOceanA.copy(OCEAN_ACCENT_CALM).lerp(OCEAN_ACCENT_WARN1, agitation / 0.45)
        } else {
          tmpOceanA.copy(OCEAN_ACCENT_WARN1).lerp(OCEAN_ACCENT_WARN2, Math.min((agitation - 0.45) / 0.40, 1))
        }
        tmpOceanB.copy(OCEAN_ACCENT_ANGRY).lerp(OCEAN_ACCENT_OVER, rage)
        shared.uAccent.value.copy(tmpOceanA).lerp(tmpOceanB, anger)
      }
    }
  })

  return (
    <group ref={group} position={STOPS[stop].origin} visible={false}>
      <lineSegments geometry={geometry.lines} material={lines} frustumCulled={false} />
      <points geometry={geometry.points} material={nodes} frustumCulled={false} />
    </group>
  )
}
