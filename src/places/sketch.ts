import * as THREE from 'three'
import type { Vec } from '../journey'
import { connect, random } from '../network/shapes'

/** How a node moves once its place is built. */
export const STILL = 0
export const EMBER = 1
export const WAVE = 2

interface Look {
  /** Mix between the place's two colours, 0 to 1. */
  tint?: number
  /** Extra size and brightness, 0 to 1. */
  glow?: number
  kind?: number
}

/** Collects the nodes and connections that draw one place. */
export class Sketch {
  readonly rnd: () => number
  private pos: number[] = []
  private tint: number[] = []
  private glow: number[] = []
  private kind: number[] = []
  private pairs: number[] = []
  /** Surface nodes, linked to their neighbours when the sketch is finished. */
  private surface: number[] = []

  constructor(seed: number, readonly density: number) {
    this.rnd = random(seed)
  }

  get size() {
    return this.tint.length
  }

  at(id: number): Vec {
    return [this.pos[id * 3], this.pos[id * 3 + 1], this.pos[id * 3 + 2]]
  }

  move(id: number, to: Vec) {
    to.forEach((v, c) => { this.pos[id * 3 + c] = v })
  }

  /** Scales a node count to the current quality level. */
  count(n: number) {
    return Math.round(n * this.density)
  }

  /** Random number between a and b. */
  between(a: number, b: number) {
    return a + (b - a) * this.rnd()
  }

  dot([x, y, z]: Vec, { tint = 0, glow = 0, kind = STILL }: Look = {}) {
    this.pos.push(x, y, z)
    this.tint.push(tint)
    this.glow.push(glow)
    this.kind.push(kind)
    return this.tint.length - 1
  }

  /** A node that joins its neighbours to form a surface. */
  skin(at: Vec, look?: Look) {
    const id = this.dot(at, look)
    this.surface.push(id)
    return id
  }

  link(a: number, b: number) {
    this.pairs.push(a, b)
  }

  /** A line through several points, with nodes along it. */
  path(points: Vec[], look?: Look, step = 0.22) {
    let last = this.dot(points[0], look)
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]]
      const steps = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step))
      for (let s = 1; s <= steps; s++) {
        const t = s / steps
        const id = this.dot([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], look)
        this.link(last, id)
        last = id
      }
    }
  }

  loop(points: Vec[], look?: Look, step?: number) {
    this.path([...points, points[0]], look, step)
  }

  /** A square ring centred on x, z. */
  square(x: number, y: number, z: number, w: number, d: number, look?: Look, step?: number) {
    const [a, b] = [w / 2, d / 2]
    this.loop([[x - a, y, z - b], [x + a, y, z - b], [x + a, y, z + b], [x - a, y, z + b]], look, step)
  }

  /** A box standing on y. A ridge above zero adds a pitched roof along x. */
  block(x: number, y: number, z: number, w: number, h: number, d: number, ridge = 0, look?: Look) {
    const [a, b] = [w / 2, d / 2]
    this.square(x, y, z, w, d, look)
    this.square(x, y + h, z, w, d, look)
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]])
      this.path([[x + sx * a, y, z + sz * b], [x + sx * a, y + h, z + sz * b]], look)
    if (ridge > 0) {
      const top = y + h + ridge
      this.path([[x - a, y + h, z - b], [x - a, top, z], [x - a, y + h, z + b]], look)
      this.path([[x + a, y + h, z - b], [x + a, top, z], [x + a, y + h, z + b]], look)
      this.path([[x - a, top, z], [x + a, top, z]], look)
    }
    // Lit windows on the front and sides.
    for (let i = 0; i < Math.round(w * h * 9); i++)
      this.dot([x + this.between(-a, a) * 0.85, y + h * this.between(0.2, 0.85), z + b], { tint: 1, glow: 0.35 * this.rnd() })
  }

  /** Pass `extra` to give each node more data: a name, the values, and how many per node. */
  finish(neighbours: number, reach: number, extra: [string, ArrayLike<number>, number][] = []) {
    const n = this.tint.length
    const pos = new Float32Array(this.pos)
    const pairs = [...this.pairs, ...connect(pos, neighbours, reach, this.surface)]

    // Places build from the ground up.
    let low = Infinity
    let high = -Infinity
    for (let i = 0; i < n; i++) {
      low = Math.min(low, pos[i * 3 + 1])
      high = Math.max(high, pos[i * 3 + 1])
    }
    const delay = new Float32Array(n)
    const rand = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      delay[i] = (0.8 * (pos[i * 3 + 1] - low)) / Math.max(high - low, 0.001) + 0.2 * this.rnd()
      rand[i] = this.rnd()
    }

    const data: [string, ArrayLike<number>, number][] = [
      ['position', pos, 3], ['aTint', this.tint, 1], ['aGlow', this.glow, 1],
      ['aKind', this.kind, 1], ['aDelay', delay, 1], ['aRand', rand, 1], ...extra,
    ]
    const points = new THREE.BufferGeometry()
    const lines = new THREE.BufferGeometry()
    for (const [name, src, size] of data) {
      points.setAttribute(name, new THREE.Float32BufferAttribute(Float32Array.from(src), size))
      const out = new Float32Array(pairs.length * size)
      pairs.forEach((node, v) => {
        for (let c = 0; c < size; c++) out[v * size + c] = src[node * size + c]
      })
      lines.setAttribute(name, new THREE.Float32BufferAttribute(out, size))
    }
    const along = new Float32Array(pairs.length)
    const phase = new Float32Array(pairs.length)
    for (let v = 0; v < pairs.length; v += 2) {
      along[v + 1] = 1
      phase[v] = phase[v + 1] = this.rnd()
    }
    lines.setAttribute('aAlong', new THREE.BufferAttribute(along, 1))
    lines.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
    return { points, lines }
  }
}

export type PlaceGeometry = ReturnType<Sketch['finish']>
