import { useEffect, useRef } from 'react'
import { daylightAmount, locate, orbitPosition, snap } from '../journey'
import { onScroll } from '../world/scroll'
import { reduced } from './Stop'

const FOLDER = `${import.meta.env.BASE_URL}campus/`
const FRAMES = 235
const FPS = 24

/**
 * Education: an aerial shot of the campus that the scroll moves through.
 * Daylight opens out of the glowing clock tower, and closes again on the way out.
 * Until the video is ready, or if it never arrives, the tower simply stays.
 */
export function Campus() {
  const layer = useRef<HTMLDivElement>(null)
  const light = useRef<HTMLDivElement>(null)
  const photo = useRef<HTMLImageElement>(null)
  const video = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const [box, circle, still, film] = [layer.current, light.current, photo.current, video.current]
    if (!box || !circle || !still || !film) return
    const wide = window.matchMedia('(min-width: 768px)').matches
    const name = wide ? 'wide' : 'tall'
    const abort = new AbortController()
    let url = ''
    let started = false
    let frame = 0
    let shown = -1

    const showPhoto = () => {
      still.onload = () => { box.dataset.photo = 'true' }
      still.src = `${FOLDER}${name}.webp`
    }

    // The whole file is held in memory, because many hosts can't seek within a stream.
    const loadFilm = async () => {
      try {
        const reply = await fetch(`${FOLDER}${name}.mp4`, { signal: abort.signal })
        if (!reply.ok) return
        url = URL.createObjectURL(await reply.blob())
        film.src = url
      } catch {
        // Offline or blocked: the glowing tower is the fallback.
      }
    }

    // Ask for one frame at a time, so a fast scroll never queues up seeks.
    const seek = () => {
      if (film.readyState < 1 || film.seeking || frame === shown) return
      shown = frame
      film.currentTime = (frame + 0.5) / FPS
    }
    const seeked = () => {
      box.dataset.film = 'true'
      seek()
    }
    film.addEventListener('loadedmetadata', seek)
    film.addEventListener('seeked', seeked)

    // Safari on iPhone only paints a paused video after it has been played once.
    const prime = () => {
      if (!url) return
      film.play().then(() => film.pause()).catch(() => {})
      window.removeEventListener('touchend', prime)
    }
    window.addEventListener('touchend', prime, { passive: true })

    const stop = onScroll((progress) => {
      const calm = reduced()
      const at = calm ? snap(locate(progress)) : locate(progress)
      if (!started && (at.index > 0 || at.flight > 0.5) && at.index < 4) {
        started = true
        if (calm) showPhoto()
        else void loadFilm()
      }
      const open = daylightAmount(at)
      box.style.visibility = open > 0 ? 'visible' : 'hidden'
      if (open === 0) return
      circle.style.opacity = String(calm ? open : Math.min(open * 5, 1))
      // Without a mask the browser has far less to do, so drop it once fully open.
      circle.style.maskImage = calm || open === 1 ? 'none' : ''
      circle.style.setProperty('--open', String(open))
      frame = Math.round(orbitPosition(at) * (FRAMES - 1))
      seek()
    })

    return () => {
      stop()
      abort.abort()
      film.removeEventListener('loadedmetadata', seek)
      film.removeEventListener('seeked', seeked)
      window.removeEventListener('touchend', prime)
      if (url) URL.revokeObjectURL(url)
    }
  }, [])

  return (
    <div ref={layer} className="campus jump-fade" style={{ visibility: 'hidden' }} aria-hidden="true">
      <div ref={light} className="campus-light">
        <img ref={photo} alt="" className="campus-photo" />
        <video ref={video} muted playsInline preload="auto" tabIndex={-1} className="campus-film" />
      </div>
    </div>
  )
}
