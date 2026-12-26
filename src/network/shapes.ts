import * as THREE from 'three'

/** Small seeded generator, so the network looks the same on every visit. */
function random(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5))

/** Evenly spread directions over a sphere. */
function direction(i: number, n: number, out: THREE.Vector3) {
  const y = 1 - (2 * (i + 0.5)) / n
  const r = Math.sqrt(1 - y * y)
  return out.set(Math.cos(GOLDEN * i) * r, y, Math.sin(GOLDEN * i) * r)
}

interface NodeData {
  count: number
  sphere: Float32Array
  brain: Float32Array
  ultron: Float32Array
  /** Morph delay, 0 to 1. Close neighbours get close values, so changes ripple. */
  delay: Float32Array
  rand: Float32Array
}

/** Links every node to its nearest neighbours. Returns pairs of node indices. */
function connect({ count, sphere }: NodeData, neighbours: number) {
  const cell = Math.max(0.05, 2.6 / Math.sqrt(count))
  const key = (x: number, y: number, z: number) => (x + 64) * 16384 + (y + 64) * 128 + (z + 64)
  const at = (i: number, axis: number) => Math.floor(sphere[i * 3 + axis] / cell)
  const grid = new Map<number, number[]>()
  for (let i = 0; i < count; i++) {
    const k = key(at(i, 0), at(i, 1), at(i, 2))
    const bucket = grid.get(k)
    if (bucket) bucket.push(i)
    else grid.set(k, [i])
  }

  const pairs: number[] = []
  const seen = new Set<number>()
  for (let i = 0; i < count; i++) {
    const near: [number, number][] = []
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (let dz = -1; dz <= 1; dz++)
          for (const j of grid.get(key(at(i, 0) + dx, at(i, 1) + dy, at(i, 2) + dz)) ?? []) {
            if (j === i) continue
            const x = sphere[i * 3] - sphere[j * 3]
            const y = sphere[i * 3 + 1] - sphere[j * 3 + 1]
            const z = sphere[i * 3 + 2] - sphere[j * 3 + 2]
            near.push([x * x + y * y + z * z, j])
          }
    near.sort((a, b) => a[0] - b[0])
    for (const [, j] of near.slice(0, neighbours)) {
      const id = Math.min(i, j) * count + Math.max(i, j)
      if (seen.has(id)) continue
      seen.add(id)
      pairs.push(i, j)
    }
  }
  return pairs
}

function toGeometries(nodes: NodeData, neighbours: number) {
  const attr = (a: Float32Array, size: number) => new THREE.BufferAttribute(a, size)

  const points = new THREE.BufferGeometry()
  points.setAttribute('position', attr(nodes.sphere, 3))
  points.setAttribute('aBrain', attr(nodes.brain, 3))
  points.setAttribute('aUltron', attr(nodes.ultron, 3))
  points.setAttribute('aDelay', attr(nodes.delay, 1))
  points.setAttribute('aRand', attr(nodes.rand, 1))

  // Each line vertex carries its own node's data, so lines follow nodes exactly.
  const pairs = connect(nodes, neighbours)
  const pick = (src: Float32Array, size: number) => {
    const out = new Float32Array(pairs.length * size)
    pairs.forEach((n, v) => {
      for (let c = 0; c < size; c++) out[v * size + c] = src[n * size + c]
    })
    return attr(out, size)
  }
  const along = new Float32Array(pairs.length)
  const phase = new Float32Array(pairs.length)
  const rnd = random(91)
  for (let v = 0; v < pairs.length; v += 2) {
    along[v + 1] = 1
    phase[v] = phase[v + 1] = rnd()
  }
  const lines = new THREE.BufferGeometry()
  lines.setAttribute('position', pick(nodes.sphere, 3))
  lines.setAttribute('aBrain', pick(nodes.brain, 3))
  lines.setAttribute('aUltron', pick(nodes.ultron, 3))
  lines.setAttribute('aDelay', pick(nodes.delay, 1))
  lines.setAttribute('aRand', pick(nodes.rand, 1))
  lines.setAttribute('aAlong', attr(along, 1))
  lines.setAttribute('aPhase', attr(phase, 1))
  return { points, lines }
}

const allocate = (count: number): NodeData => ({
  count,
  sphere: new Float32Array(count * 3),
  brain: new Float32Array(count * 3),
  ultron: new Float32Array(count * 3),
  delay: new Float32Array(count),
  rand: new Float32Array(count),
})

/** The main network. Every shape is a deformation of the same layered sphere. */
export function buildNetwork(count: number) {
  const rnd = random(7)
  const nodes = allocate(count)
  const layers = [
    { share: 0.66, radius: 1 },
    { share: 0.22, radius: 0.7 },
    { share: 0.12, radius: 0.4 },
  ]

  // Ultron: soft lobes swell out of the sphere by different amounts, like hot wax.
  const lobes = Array.from({ length: 9 }, (_, i) => ({
    dir: direction(i, 9, new THREE.Vector3())
      .add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(0.7))
      .normalize(),
    swell: 0.2 + rnd() * 0.42,
    // Higher is narrower. Kept low so every lobe melts into its neighbours.
    focus: 5 + rnd() * 4,
  }))

  const dir = new THREE.Vector3()
  const p = new THREE.Vector3()
  let n = 0
  layers.forEach(({ share, radius }, layer) => {
    const size = layer === layers.length - 1 ? count - n : Math.round(count * share)
    for (let i = 0; i < size; i++, n++) {
      direction(i, size, dir)
      const wobble = 1.6 / Math.sqrt(size)
      dir.x += (rnd() - 0.5) * wobble
      dir.y += (rnd() - 0.5) * wobble
      dir.z += (rnd() - 0.5) * wobble
      dir.normalize()
      const r = radius * (1 + (rnd() - 0.5) * 0.03)

      p.copy(dir).multiplyScalar(r).toArray(nodes.sphere, n * 3)

      // Brain: two lobes with folds. tanh keeps the split smooth for the connections.
      const fold =
        Math.sin(dir.x * 9 + Math.sin(dir.y * 7) * 1.6) * Math.sin(dir.z * 8 + dir.y * 5) * 0.06
      const side = Math.tanh(dir.x * 7)
      const pinch = 1 - 0.16 * Math.exp(-dir.x * dir.x * 30)
      p.copy(dir).multiplyScalar(r * (1 + fold) * pinch)
      p.set(p.x * 0.86 + side * 0.17 * radius, p.y * 0.84 + 0.05, p.z * 1.2)
      p.toArray(nodes.brain, n * 3)

      let swell = 0.74
      for (const lobe of lobes) {
        swell += lobe.swell * Math.exp(lobe.focus * (lobe.dir.dot(dir) - 1))
      }
      p.copy(dir).multiplyScalar(r * swell).toArray(nodes.ultron, n * 3)

      nodes.delay[n] = THREE.MathUtils.clamp(
        0.5 + dir.y * 0.3 + dir.x * 0.15 + (rnd() - 0.5) * 0.03,
        0,
        1,
      )
      nodes.rand[n] = rnd()
    }
  })
  return toGeometries(nodes, 3)
}

/** The small dense cluster the camera flies to. It keeps its shape. */
export function buildCluster(count: number, radius: number) {
  const rnd = random(23)
  const nodes = allocate(count)
  const p = new THREE.Vector3()
  for (let i = 0; i < count; i++) {
    direction(i, count, p).multiplyScalar(radius * (0.35 + 0.65 * Math.cbrt(rnd())))
    p.toArray(nodes.sphere, i * 3)
    nodes.delay[i] = 0.5
    nodes.rand[i] = rnd()
  }
  nodes.brain.set(nodes.sphere)
  nodes.ultron.set(nodes.sphere)
  return toGeometries(nodes, 4)
}

/** Thin broken rings around the calm sphere. */
export function buildRing(radius: number, segments: number, seed: number) {
  const rnd = random(seed)
  const out: number[] = []
  let gap = 0
  for (let i = 0; i < segments; i++) {
    if (gap > 0) {
      gap--
      continue
    }
    if (rnd() < 0.03) gap = Math.floor(rnd() * segments * 0.09)
    const a = (i / segments) * Math.PI * 2
    const b = ((i + 0.62) / segments) * Math.PI * 2
    out.push(Math.cos(a) * radius, 0, Math.sin(a) * radius)
    out.push(Math.cos(b) * radius, 0, Math.sin(b) * radius)
    if (i % 9 === 0) {
      const outer = radius * (i % 27 === 0 ? 1.05 : 1.022)
      out.push(Math.cos(a) * radius, 0, Math.sin(a) * radius)
      out.push(Math.cos(a) * outer, 0, Math.sin(a) * outer)
    }
  }
  return new THREE.BufferGeometry().setAttribute(
    'position',
    new THREE.Float32BufferAttribute(out, 3),
  )
}
