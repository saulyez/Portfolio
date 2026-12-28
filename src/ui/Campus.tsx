import { useEffect, useRef } from 'react'
import { daylightAmount, locate, orbitPosition, snap } from '../journey'
import { onScroll } from '../world/scroll'
import { campusFilm } from './campusFilm'
import { reduced } from './Stop'

const FOLDER = `${import.meta.env.BASE_URL}campus/`
const FRAMES = 235
const FPS = 24

/**
 * Education: an aerial shot of the campus that the scroll moves through.
 * Daylight opens out of the glowing clock tower, and closes again on the way out.
 * Computers use a video. Phones and tablets draw its frames themselves, see campusFilm.ts.
 * A photo shows until either is ready, and stays if it never arrives.
 */
export function Campus() {
  const layer = useRef<HTMLDivElement>(null)
  const light = useRef<HTMLDivElement>(null)
  const photo = useRef<HTMLImageElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const [box, circle, still, film, paper] = [layer.current, light.current, photo.current, video.current, canvas.current]
    if (!box || !circle || !still || !film || !paper) return
    const touch = window.matchMedia('(max-width: 767px), (pointer: coarse)').matches
    const wide = window.matchMedia('(min-width: 768px), (max-height: 540px) and (min-aspect-ratio: 9/10)').matches
    const name = wide ? 'wide' : 'tall'
    const abort = new AbortController()
    let url = ''
    let started = false
    /** Where the scroll is in the film, 0 to 1, and as a frame. */
    let point = 0
    let frame = 0
    let shown = -1
    let drawing: ReturnType<typeof campusFilm> | undefined

    const showPhoto = () => {
      still.onload = () => { box.dataset.photo = 'true' }
      still.src = `${FOLDER}${name}.webp`
    }

    // The whole file is held in memory, because many hosts can't seek within a stream.
    const loadFilm = async () => {
      try {
        const reply = await fetch(`${FOLDER}${name}.mp4`, { signal: abort.signal })
        if (!reply.ok) return
        if (touch) {
          drawing = campusFilm(paper, new Uint8Array(await reply.arrayBuffer()), () => { box.dataset.film = 'true' })
          drawing.show(point)
          return
        }
        url = URL.createObjectURL(await reply.blob())
        film.src = url
      } catch {
        // Offline or blocked: the photo is the fallback.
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

    const stop = onScroll((progress) => {
      const calm = reduced()
      const at = calm ? snap(locate(progress)) : locate(progress)
      if (!started && (at.index > 0 || at.flight > 0.5) && at.index < 4) {
        started = true
        showPhoto()
        // Nothing can draw the film on phones without this, so don't download it.
        if (!calm && (!touch || 'VideoDecoder' in window)) void loadFilm()
      }
      const open = daylightAmount(at)
      box.style.visibility = open > 0 ? 'visible' : 'hidden'
      if (open === 0) return
      circle.style.opacity = String(calm ? open : Math.min(open * 5, 1))
      // Without a mask the browser has far less to do, so drop it once fully open.
      circle.style.maskImage = calm || open === 1 ? 'none' : ''
      circle.style.setProperty('--open', String(open))
      point = orbitPosition(at)
      drawing?.show(point)
      frame = Math.round(point * (FRAMES - 1))
      seek()
    })

    return () => {
      stop()
      drawing?.stop()
      abort.abort()
      film.removeEventListener('loadedmetadata', seek)
      film.removeEventListener('seeked', seeked)
      if (url) URL.revokeObjectURL(url)
    }
  }, [])

  return (
    <div ref={layer} className="campus jump-fade" style={{ visibility: 'hidden' }} aria-hidden="true">
      <div ref={light} className="campus-light">
        <img ref={photo} alt="" className="campus-photo" />
        <video ref={video} muted playsInline preload="auto" tabIndex={-1} className="campus-film" />
        <canvas ref={canvas} className="campus-film" />
      </div>
    </div>
  )
}
