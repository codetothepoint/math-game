import * as THREE from 'three'
import { PACKED, read, repack, write } from '../../../town-games/cart-1729/cart.ts'
// Cart 1729 (HG-601 to HG-603), with its two solid cubes of small blocks, drawn true to size.
export { read }
export const at = { x: -7.4, z: 5 }
const TURN = 0.35 + Math.PI, // so that the lamp post in front hides neither the number nor the single block
  WHEEL = 0.44, // the wheels are at one end, clear of the number
  B = 0.064, // one block
  BED = 0.5,
  LONG = 1.56,
  DEEP = 0.86,
  GAP = 0.09,
  FRONT = -0.1,
  LOOKS = [
    [
      { c: '#e2714f', ink: '#7a2f1b' },
      { c: '#ffd45e', ink: '#8a5a14' },
    ],
    [
      { c: '#3fa7a0', ink: '#174b48' },
      { c: '#ffd45e', ink: '#8a5a14' },
    ],
  ],
  GO = 1.25,
  FLYING = 48
/** Where each way's two cubes stand along the bed. The single block has the end of the bed to itself, or the big cube would hide it. */
const PLACES = PACKED.map(([a, b]) => {
  const all = (a + b) * B + GAP
  return b === 1 ? [-0.14, LONG / 2 - 0.16] : [-all / 2 + (a * B) / 2, all / 2 - (b * B) / 2]
})

export const solids = [
  { x: at.x, z: at.z, a: TURN, w: LONG / 2 + 0.05, d: DEEP / 2 + 0.12 },
  { x: at.x - Math.cos(TURN) * 1.05, z: at.z + Math.sin(TURN) * 1.05, a: TURN, w: 0.3, d: 0.3 },
]
export const box = { x: at.x, z: at.z, a: TURN, w: LONG / 2 + 0.05, d: DEEP / 2 + 0.12, h: 1.4 }

// the number as a sign painter's strokes, each in a box 0.6 wide and 1 high
const arc = (x, y, rx, ry, a, b, n = 12) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = a + ((b - a) * i) / n
    return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]
  })
const DIGITS = {
  1: [
    [
      [0.12, 0.76],
      [0.34, 1],
      [0.34, 0],
    ],
  ],
  7: [
    [
      [0.02, 1],
      [0.6, 1],
      [0.2, 0],
    ],
  ],
  2: [[...arc(0.3, 0.7, 0.28, 0.3, Math.PI * 0.95, -0.35), [0.02, 0], [0.6, 0]]],
  9: [arc(0.3, 0.7, 0.27, 0.3, 0, Math.PI * 2, 16), arc(-0.05, 0.62, 0.62, 0.62, 0.13, -0.95, 8)],
}

export function still(k) {
  const wood = { c: '#4b83c4', tc: '#74a5dd', ink: '#1c3a63' },
    dark = { c: '#a5642f', ink: '#5e3112', w: 0.8 }
  k.push().ry(TURN)
  k.box(0, BED - 0.09, 0, LONG, 0.09, DEEP, wood)
  for (const s of [-1, 1]) {
    k.box(0, BED - 0.24, s * (DEEP / 2 - 0.025), LONG, 0.25, 0.05, wood)
    k.box(s * (LONG / 2 - 0.025), BED, 0, 0.05, 0.02, DEEP, wood)
    // the number on both sides (TG-13)
    k.push()
      .ry(s > 0 ? 0 : Math.PI)
      .move(-s * 0.29, BED - 0.24, DEEP / 2)
    k.face(
      [
        [-0.44, 0.03],
        [0.44, 0.03],
        [0.44, 0.27],
        [-0.44, 0.27],
      ],
      0.034,
      '#fff3cf',
    )
    ;[...'1729'].forEach((d, i) => {
      for (const stroke of DIGITS[d])
        k.path(
          stroke.map(([x, y]) => [-0.35 + i * 0.19 + x * 0.21, 0.055 + y * 0.19, 0.036]),
          '#b5342a',
          1.5,
        )
    })
    k.pop()
    // a wheel on each side, and a shaft to push by
    k.push().move(WHEEL, 0.3, s * (DEEP / 2 + 0.07))
    k.push().rx(Math.PI / 2)
    k.cyl(0, -0.03, 0, 0.3, 0.3, 0.06, 18, {
      c: '#8f5324',
      tc: '#c78946',
      bc: '#c78946',
      ink: '#4a240c',
    })
    k.cyl(0, -0.055, 0, 0.07, 0.07, 0.11, 8, { c: '#fbc84a', ink: '#8a5a14', w: 0.7 })
    k.pop()
    for (const z of [-0.032, 0.032])
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4,
          [p, q] = [Math.cos(a) * 0.23, Math.sin(a) * 0.23]
        k.seg([-p, -q, z], [p, q, z], '#4a240c', 0.9)
      }
    k.pop()
    k.rod(
      [-LONG / 2 + 0.1, BED - 0.06, s * 0.3],
      [-LONG / 2 - 0.52, BED + 0.2, s * 0.3],
      0.03,
      6,
      dark,
    )
  }
  k.rod([-LONG / 2 - 0.5, BED + 0.19, -0.36], [-LONG / 2 - 0.5, BED + 0.19, 0.36], 0.034, 6, dark)
  k.box(-LONG / 2 + 0.12, 0, 0, 0.07, BED - 0.08, 0.5, dark)
  k.pop()
}

function cube(k, n, { c, ink }) {
  const e = n * B
  k.box(0, 0, 0, e, e, e, { c, ink, w: n > 1 ? 1 : 0.5 })
  for (let i = 1; i < n; i++) {
    const v = i * B,
      h = e / 2
    for (const s of [-1, 1]) {
      const o = s * (h + 0.002)
      k.seg([v - h, 0, o], [v - h, e, o], ink, 0.24)
      k.seg([-h, v, o], [h, v, o], ink, 0.24)
      k.seg([o, 0, v - h], [o, e, v - h], ink, 0.24)
      k.seg([o, v, -h], [o, v, h], ink, 0.24)
    }
    k.seg([v - h, e + 0.002, -h], [v - h, e + 0.002, h], ink, 0.24)
    k.seg([-h, e + 0.002, v - h], [h, e + 0.002, v - h], ink, 0.24)
  }
}

export function make({ add, many, calm, play, keep, person, player }) {
  const cubes = PACKED.map((way, w) =>
      way.map((n, i) => {
        const g = add((k) => cube(k, n, LOOKS[w][i]))
        g.position.set(
          at.x + PLACES[w][i] * Math.cos(TURN) + (n === 1 ? FRONT * Math.sin(TURN) : 0),
          at.y + BED,
          at.z - PLACES[w][i] * Math.sin(TURN) + (n === 1 ? FRONT * Math.cos(TURN) : 0),
        )
        g.rotation.y = TURN
        return g
      }),
    ),
    flying = many(
      (k, i) =>
        k.box(0, -B, 0, B * 2, B * 2, B * 2, {
          ...[LOOKS[0][0], LOOKS[1][0], LOOKS[0][1]][i % 3],
          w: 0.6,
        }),
      FLYING,
    ),
    [m, pos, size, turn, spin] = [
      new THREE.Matrix4(),
      new THREE.Vector3(),
      new THREE.Vector3(1, 1, 1),
      new THREE.Quaternion(),
      new THREE.Euler(),
    ],
    paths = []
  let way = 0,
    t = 99,
    hop = 9,
    drawn = false
  // a block somewhere in one of a way's two cubes, the bigger the likelier
  const inside = (w) => {
    const [a, b] = PACKED[w],
      i = Math.random() * (a ** 3 + b ** 3) < a ** 3 ? 0 : 1,
      n = PACKED[w][i] * B,
      u = PLACES[w][i] + (Math.random() - 0.5) * n,
      v = (Math.random() - 0.5) * n
    return {
      x: at.x + u * Math.cos(TURN) + v * Math.sin(TURN),
      y: at.y + BED + Math.random() * n,
      z: at.z - u * Math.sin(TURN) + v * Math.cos(TURN),
    }
  }
  return {
    show(text) {
      way = (text && read(text)) || 0
      t = 99
      drawn = false
    },
    touch() {
      drawn = false
      if (t < GO) {
        t = GO // hurried to its end (TG-26)
        return ''
      }
      const from = way
      way = repack(way)
      keep(write(way))
      for (let i = 0; i < FLYING; i++) {
        paths[i] = {
          from: inside(from),
          to: inside(way),
          late: Math.random() * 0.35,
          high: 0.3 + Math.random() * 0.6,
        }
      }
      t = calm ? GO : 0
      play('blocks')
      person('fabric', 'glad', 3)
      player('glad', 1.6)
      const [a, b] = PACKED[way]
      return `1729 blocks, packed as a cube ${String(a)} along each edge and ${b === 1 ? 'one single block' : `a cube ${String(b)} along each edge`}. Ramanujan beams.`
    },
    stir() {
      hop = 0
    },
    step(now, dt) {
      if (drawn && hop > 0.5) return
      const was = t
      t += dt
      hop += dt
      if (was < GO * 0.72 && t >= GO * 0.72 && t < GO) play('pack')
      const v = Math.min(1, t / GO)
      cubes.forEach((pair, w) =>
        pair.forEach((g, i) => {
          // the old two come apart, the blocks fly, and the new two are there
          const s = w === way ? Math.max(0, (v - 0.62) / 0.38) : Math.max(0, 1 - v / 0.3),
            k = w === way ? s + Math.sin(s * Math.PI) * 0.14 : s
          g.visible = k > 0
          g.scale.setScalar(Math.max(0.001, k))
          g.position.y =
            at.y +
            BED +
            (w === way && i === 1 && hop < 0.5 && !calm ? Math.sin(hop * 2 * Math.PI) * 0.12 : 0)
        }),
      )
      paths.forEach((p, i) => {
        const u = (v - p.late * 0.6) / 0.72,
          e = Math.max(0, Math.min(1, u)),
          up = u > 0 && u < 1
        pos.set(
          p.from.x + (p.to.x - p.from.x) * e,
          p.from.y + (p.to.y - p.from.y) * e + Math.sin(Math.PI * e) * p.high,
          p.from.z + (p.to.z - p.from.z) * e,
        )
        turn.setFromEuler(spin.set(e * 6 + i, e * 5, i))
        flying.put(i, up ? m.compose(pos, turn, size) : null)
      })
      drawn = t > GO + 0.1
    },
  }
}
