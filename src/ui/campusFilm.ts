interface Film {
  config: VideoDecoderConfig
  samples: { at: number; size: number; full: boolean }[]
}

/**
 * Finds the frames in an mp4. It only understands files like ours: one H.264 track, with the frames
 * stored in the order they are shown. Make them with `ffmpeg -c:v libx264 -bf 0 -g 8 -an`.
 */
function readFilm(bytes: Uint8Array<ArrayBuffer>): Film {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  /** The contents of a box, given the path to it. Some boxes have fields before the boxes inside them. */
  const find = (path: string[], from = 0, to = bytes.length): [number, number] => {
    for (let at = from; at + 8 <= to;) {
      const size = view.getUint32(at)
      const name = String.fromCharCode(...bytes.subarray(at + 4, at + 8))
      if (size < 8) break
      if (name === path[0]) {
        const skip = name === 'stsd' ? 16 : name === 'avc1' ? 86 : 8
        return path.length > 1 ? find(path.slice(1), at + skip, at + size) : [at + 8, at + size]
      }
      at += size
    }
    throw new Error(`No ${path[0]} in the film`)
  }
  const table = ['moov', 'trak', 'mdia', 'minf', 'stbl']
  const inTable = (...names: string[]) => find([...table, ...names])

  const [avcC, end] = inTable('stsd', 'avc1', 'avcC')
  const codec = `avc1.${[...bytes.subarray(avcC + 1, avcC + 4)].map((b) => b.toString(16).padStart(2, '0')).join('')}`

  const [full] = inTable('stss')
  const fulls = new Set(Array.from({ length: view.getUint32(full + 4) }, (_, i) => view.getUint32(full + 8 + i * 4) - 1))

  // Frames are stored in chunks. Each entry says how many frames the chunks from there on hold.
  const [sizes] = inTable('stsz')
  const [chunks] = inTable('stco')
  const [runs] = inTable('stsc')
  const samples: Film['samples'] = []
  const count = view.getUint32(sizes + 8)
  for (let chunk = 0, run = 0; chunk < view.getUint32(chunks + 4); chunk++) {
    if (run + 1 < view.getUint32(runs + 4) && view.getUint32(runs + 8 + (run + 1) * 12) === chunk + 1) run++
    let at = view.getUint32(chunks + 8 + chunk * 4)
    for (let n = view.getUint32(runs + 12 + run * 12); n > 0 && samples.length < count; n--) {
      const i = samples.length
      const size = view.getUint32(sizes + 12 + i * 4)
      samples.push({ at, size, full: fulls.has(i) })
      at += size
    }
  }
  return { config: { codec, description: bytes.slice(avcC, end) }, samples }
}

/**
 * Draws the campus film on a canvas, frame by frame, for phones and tablets. Safari on iPhone
 * doesn't redraw a paused video while the page scrolls, so this decodes the frames itself.
 * Browsers only allow that on https. Without it nothing is drawn, and the photo stays.
 */
export function campusFilm(canvas: HTMLCanvasElement, bytes: Uint8Array<ArrayBuffer>, onFirst: () => void) {
  const pen = canvas.getContext('2d')
  let film: Film | undefined
  let decoder: VideoDecoder | undefined
  let point = 0
  let wanted = 0
  let drawn = -1
  let target = -1
  let busy = false
  /** Goes up when the page comes back, to abandon whatever was under way. */
  let visit = 0
  let failures = 0
  let stopped = false

  const paint = (frame: VideoFrame) => {
    if (frame.timestamp === target && !stopped && pen) {
      if (drawn < 0) {
        canvas.width = frame.displayWidth
        canvas.height = frame.displayHeight
      }
      pen.drawImage(frame, 0, 0, canvas.width, canvas.height)
      if (drawn < 0) onFirst()
      drawn = target
      failures = 0
    }
    // Phones run out of room for frames after only a few, so let go of each one straight away.
    frame.close()
  }

  const close = () => {
    if (decoder && decoder.state !== 'closed') decoder.close()
    decoder = undefined
  }

  /** Draws the newest wanted frame, one at a time, so a fast scroll never builds a queue. */
  const draw = async () => {
    if (!film || busy || stopped || failures > 3) return
    busy = true
    const now = visit
    while (wanted !== drawn && !stopped) {
      target = wanted
      try {
        if (!decoder || decoder.state === 'closed') {
          decoder = new VideoDecoder({ output: paint, error: () => {} })
          decoder.configure(film.config)
        }
        // Most frames only hold changes, so start from the last full picture. It is 7 frames back at most.
        let i = target
        while (i > 0 && !film.samples[i].full) i--
        for (; i <= target; i++) {
          const { at, size, full } = film.samples[i]
          decoder.decode(new EncodedVideoChunk({ type: full ? 'key' : 'delta', timestamp: i, data: bytes.subarray(at, at + size) }))
        }
        await decoder.flush()
        if (now !== visit) return
        if (drawn !== target) throw new Error('The frame never arrived')
      } catch {
        if (now !== visit) return
        // Phones close decoders in the background. The next scroll starts a new one.
        close()
        failures++
        break
      }
    }
    busy = false
  }

  const aim = () => {
    if (!film) return
    wanted = Math.round(point * (film.samples.length - 1))
    void draw()
  }

  // Coming back to the page: whatever was under way may never finish, so start afresh.
  const back = () => {
    if (document.hidden) return
    close()
    visit++
    busy = false
    failures = 0
    void draw()
  }
  document.addEventListener('visibilitychange', back)

  const start = async () => {
    if (!('VideoDecoder' in window)) return
    try {
      const found = readFilm(bytes)
      if (!(await VideoDecoder.isConfigSupported(found.config)).supported) return
      film = found
      aim()
    } catch {
      // A file or a browser that can't do this keeps the photo.
    }
  }
  void start()

  return {
    /** Shows a point in the film, 0 to 1. */
    show(at: number) {
      point = at
      aim()
    },
    stop() {
      stopped = true
      document.removeEventListener('visibilitychange', back)
      close()
    },
  }
}
