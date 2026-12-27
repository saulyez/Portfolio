import { Component, lazy, Suspense, useState, useSyncExternalStore, type ReactNode } from 'react'

const World = lazy(() => import('./World'))

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
const subscribe = (fn: () => void) => {
  motionQuery.addEventListener('change', fn)
  return () => motionQuery.removeEventListener('change', fn)
}

function hasWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return gl !== null
  } catch {
    return false
  }
}

function StillImage() {
  const base = import.meta.env.BASE_URL
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={`${base}network-tall.webp`} />
      <img src={`${base}network-wide.webp`} alt="" className="size-full object-cover" />
    </picture>
  )
}

class Fallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <StillImage /> : this.props.children
  }
}

/** The 3D scene behind the page, or a still image where WebGL is missing. */
export function Backdrop() {
  const [webgl] = useState(hasWebGL)
  const still = useSyncExternalStore(subscribe, () => motionQuery.matches)
  return (
    <div className="jump-fade fixed inset-0" aria-hidden="true">
      {webgl ? (
        <Fallback>
          <Suspense fallback={null}>
            <World key={String(still)} still={still} />
          </Suspense>
        </Fallback>
      ) : (
        <StillImage />
      )}
    </div>
  )
}
