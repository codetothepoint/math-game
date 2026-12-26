// Port Myriad as World 4's map shows it (specs/design/world-04/places.md §1): the town of
// specs/design/world-04/port-ledger/port-myriad.md in small, on the same stone quay. The numbers of its floor and its roof are the
// town's own (its §4).
import { QUAYSIDE, half, rx } from './land.js'

const PI = Math.PI,
  P = (c, ink, m = {}) => ({ c, ink, edge: 0.5, ...m, w: (m.w ?? 1) * 1.25 }),
  rect = (x0, z0, x1, z1) => [
    [x0, z0],
    [x1, z0],
    [x1, z1],
    [x0, z1],
  ]
const BRICK = '#5d2114',
  STONE = '#8a6a45',
  WOOD = '#5e3112',
  YELLOW = ['#fbc84a', '#7d4a0c'],
  STEEL = ['#8a97a3', '#2b3640'],
  CRATE = ['#e2ac6c', WOOD, { tc: '#efc286', w: 0.7, edge: 0.4 }],
  /** Red, yellow, teal and blue: one tooth of Loading Dock's roof, and one truck, each. */
  TEETH = [
    ['#e0564a', '#6b1a14'],
    ['#fbc84a', '#7d4a0c'],
    ['#4fb0a6', '#174b48'],
    ['#5b86c9', '#1c3259'],
  ]
export const PAVING = '#f3e6cb'
/** The middle of the floor, and how far it is across: ten slabs by ten. */
const FLOOR = { x: 3.52, z: 8.2, s: 1.4 }

/** Everything of the town but the landing stage and its road, at its place on the map. */
export function portMyriad(k) {
  const at = (x, z, turn, f) => {
    k.push().move(x, 0, z).ry(turn)
    f()
    k.pop()
  }
  // the quay, pale stone in big squares, right to the water's edge
  const [x0, z0, x1, z1] = QUAYSIDE,
    water = (z) => rx(z) + half(z),
    /** Paved from so far in from the water to x, a little way at a time, because the bank curves. */
    pave = (inland, x, z0, z1, y, c) => {
      for (let i = 0; i < 16; i++) {
        const [a, b] = [i, i + 1].map((j) => z0 + ((z1 - z0) * j) / 16)
        k.floor(
          [
            [water(a) + inland, a],
            [x ?? water(a) + inland + 0.1, a],
            [x ?? water(b) + inland + 0.1, b],
            [water(b) + inland, b],
          ],
          y,
          c,
        )
      }
    }
  pave(0, x1 + 0.05, z0 - 0.05, z1 + 0.05, 0.0605, '#cdb68a')
  pave(0, x1, z0, z1, 0.0615, PAVING)
  for (let i = 1; i < 12; i++) {
    const x = x0 + ((x1 - x0) * i) / 12
    k.floor(rect(x - 0.012, z0, x + 0.012, z1), 0.0622, '#dcc9a0')
  }
  for (let i = 1; i < 8; i++) {
    const z = z0 + ((z1 - z0) * i) / 8
    k.floor(rect(water(z), z - 0.012, x1, z + 0.012), 0.0622, '#dcc9a0')
  }
  // coping stones along the edge
  pave(0, null, z0, z1, 0.063, '#fffaf0')

  // the floor: a slab's colour goes by the last digit of its column times its row, and the four-colour tile band runs round it
  {
    const { x, z, s } = FLOOR,
      e = s / 2,
      t = s / 10,
      tones = ['#fff4dc', '#bfe3d6', '#7cc7bd', '#f6cf8a', '#f0a06b', '#e2745c'],
      band = ['#2f9c93', '#fff3d9', '#d95b45', '#fbc84a']
    k.floor(rect(x - e - 0.1, z - e - 0.1, x + e + 0.1, z + e + 0.1), 0.065, '#7a5a3c')
    for (let col = 0; col < 10; col++)
      for (let row = 1; row <= 10; row++) {
        const d = (col * row) % 10,
          u = x + e - row * t,
          v = z - e + col * t
        k.floor(rect(u, v, u + t, v + t), 0.068, tones[Math.min(d, 10 - d)])
      }
    for (let i = 0; i < 20; i++) {
      const a = -e - 0.08 + (i * (s + 0.16)) / 20,
        b = a + (s + 0.16) / 20,
        c = band[i % 4]
      k.floor(rect(x + a, z - e - 0.08, x + b, z - e), 0.068, c)
      k.floor(rect(x - b, z + e, x - a, z + e + 0.08), 0.068, c)
      k.floor(rect(x + e, z + a, x + e + 0.08, z + b), 0.068, c)
      k.floor(rect(x - e - 0.08, z - b, x - e, z - a), 0.068, c)
    }
  }

  // Warehouse Floor: a long brick shed, its roof tiled 23 by 14 in four colours
  at(4.3, 6.86, -0.2, () => {
    const [w, d, h, up, over] = [2.1, 1.0, 0.62, 0.6, 0.1],
      run = d / 2 + over,
      turn = Math.atan2(up, run),
      long = Math.hypot(up, run)
    k.box(0, 0, 0, w, h, d, P('#cf6a4c', BRICK))
    for (const s of [-1, 1]) {
      k.push()
        .move(s * (w / 2 - 0.05), 0, 0)
        .ry(PI / 2)
      k.slab(
        [
          [-d / 2, h],
          [d / 2, h],
          [0, h + up * 0.84],
        ],
        -0.05,
        0.05,
        P('#fdf0d0', BRICK),
      )
      k.pop()
    }
    const slope = (back) => {
      k.push().move(0, h + up, 0)
      if (back) k.ry(PI)
      k.rx(turn)
      k.box(0, -0.07, long / 2, w + 0.2, 0.07, long, P(back ? '#3a8d86' : '#8f5a3a', BRICK))
      if (!back) {
        const tw = (w + 0.14) / 23,
          th = (long - 0.05) / 14,
          tile = {
            a: ['#45b3a8', '#37998e'],
            b: ['#fbc84a', '#eab02f'],
            c: ['#ee8a63', '#dd7249'],
            d: ['#fff3d9', '#f0d9a8'],
          }
        for (let i = 0; i < 23; i++)
          for (let j = 0; j < 14; j++) {
            const [x, z] = [-(w + 0.14) / 2 + i * tw, 0.02 + j * th],
              c = tile[i < 20 ? (j < 10 ? 'a' : 'c') : j < 10 ? 'b' : 'd']
            k.floor(rect(x, z, x + tw, z + th), 0.012, c[(i + j) % 2])
          }
      }
      k.pop()
    }
    slope(true)
    slope(false)
    k.box(0, h + up - 0.03, 0, w + 0.24, 0.07, 0.12, P('#fdf0d0', BRICK, { w: 0.8 }))
    // the big door, and an arched window each side
    k.push().move(0, 0, d / 2)
    const arched = (x, y, aw, ah, z, c) => {
      const r = aw / 2
      k.face(
        [
          [x - r, y],
          [x + r, y],
          ...Array.from({ length: 9 }, (_, i) => [
            x + Math.cos((i / 8) * PI) * r,
            y + ah - r + Math.sin((i / 8) * PI) * r,
          ]),
        ],
        z,
        c,
      )
    }
    arched(0, 0, 0.52, 0.5, 0.006, '#f6ecd6')
    arched(0, 0, 0.42, 0.44, 0.012, '#6b3a2a')
    for (const s of [-1, 1]) {
      arched(s * 0.68, 0.16, 0.28, 0.34, 0.006, '#fffdf6')
      arched(s * 0.68, 0.19, 0.2, 0.27, 0.012, '#8fcdea')
    }
    k.pop()
  })

  // Loading Dock: a blue shed under four saw-teeth, and a truck backing up in the colour of two of them
  at(5.42, 9.08, -0.24, () => {
    const [w, d, h, up] = [1.6, 0.84, 0.46, 0.42],
      a = (w + 0.1) / 4
    k.box(0, 0, 0, w, h, d, P('#7fb0d8', '#234a6b'))
    TEETH.forEach(([c, ink], i) => {
      const x = -(w + 0.1) / 2 + a * i
      k.push().move(x, h, 0)
      // the wall of a tooth is cream, and its slope the colour
      k.slab(
        [
          [0, 0],
          [a, 0],
          [0, up],
        ],
        -d / 2 - 0.02,
        d / 2 + 0.02,
        P('#fdf0d0', ink, { w: 0.8 }),
      )
      const turn = Math.atan2(up, a),
        long = Math.hypot(up, a)
      k.push().move(0, up, 0).rz(-turn)
      k.box(long / 2, 0.005, 0, long + 0.02, 0.06, d + 0.14, P(c, ink, { w: 0.8 }))
      k.pop()
      k.pop()
    })
    k.push().move(0, 0, d / 2)
    for (const x of [-0.5, 0, 0.5])
      k.face(
        [
          [x - 0.17, 0],
          [x + 0.17, 0],
          [x + 0.17, 0.34],
          [x - 0.17, 0.34],
        ],
        0.008,
        '#33526e',
      )
    k.pop()
    for (const [i, x] of [
      [0, -0.5],
      [1, 0.02],
    ]) {
      const [c, ink] = TEETH[i]
      k.push().move(x, 0, d / 2 + 0.16)
      k.box(0, 0.05, 0.16, 0.28, 0.1, 0.32, P('#f0c48b', WOOD, { w: 0.7 }))
      k.box(0, 0.15, 0.15, 0.22, 0.13, 0.24, P(...CRATE))
      k.box(0, 0.05, 0.43, 0.29, 0.27, 0.2, P(c, ink, { w: 0.7 }))
      k.face(
        [
          [-0.1, 0.18],
          [0.1, 0.18],
          [0.1, 0.28],
          [-0.1, 0.28],
        ],
        0.54,
        '#c9edfb',
      )
      for (const s of [-1, 1])
        for (const z of [0.1, 0.42])
          k.push()
            .move(s * 0.15, 0.065, z)
            .rz(PI / 2)
            .cyl(0, -0.025, 0, 0.065, 0.065, 0.05, 9, P('#3a3f49', '#15181e', { w: 0.5 }))
            .pop()
      k.pop()
    }
  })

  // the harbour crane, its hook over the edge of the quay
  at(1.2, 6.95, 0, () => {
    const [c, ink] = YELLOW
    for (const x of [-1, 1])
      for (const z of [-1, 1])
        k.rod([x * 0.3, 0.02, z * 0.27], [x * 0.17, 0.8, z * 0.16], 0.04, 6, P(c, ink, { edge: 0 }))
    for (const s of [-1, 1])
      k.rod(
        [-0.26, 0.26, 0.24 * s],
        [0.2, 0.66, 0.19 * s],
        0.022,
        5,
        P(c, ink, { edge: 0, w: 0.6 }),
      )
    k.cyl(0, 0.78, 0, 0.27, 0.27, 0.08, 14, P(...STEEL, { w: 0.8 }))
    k.box(0.04, 0.86, 0, 0.4, 0.34, 0.36, P('#d95b45', BRICK))
    k.box(0.04, 1.2, 0, 0.5, 0.06, 0.46, P('#fdf0d0', STONE))
    const tip = [-0.74, 1.6, 0.28]
    k.rod([-0.12, 0.98, 0.05], tip, 0.045, 6, P(c, ink, { edge: 0 }))
    k.rod([0.12, 1.24, 0], [0.16, 1.62, 0], 0.03, 5, P(c, ink, { edge: 0, w: 0.7 }))
    k.seg([0.16, 1.6, 0], tip, '#4a2318', 0.8)
    k.ball(...tip, 0.06, P('#d95b45', BRICK, { n: 8, m: 5, w: 0.7 }))
    k.seg([tip[0], 1.58, tip[2]], [tip[0], 0.92, tip[2]], '#4a2318', 0.8)
    k.box(tip[0], 0.68, tip[2], 0.24, 0.22, 0.22, P(...CRATE))
  })

  // cargo on the quay: a thousand crates, a hundred, ten and one
  {
    const pile = (x, z, w, h, d) => {
      k.box(x, 0.02, z, w, h, d, P(...CRATE))
      const n = 5 // lines on the top, enough to say that it is made of small ones
      for (let i = 1; i < n; i++) {
        const [u, v] = [x - w / 2 + (w * i) / n, z - d / 2 + (d * i) / n]
        if (w > 0.2) k.seg([u, 0.026 + h, z - d / 2], [u, 0.026 + h, z + d / 2], '#b5793c', 0.35)
        if (d > 0.2) k.seg([x - w / 2, 0.026 + h, v], [x + w / 2, 0.026 + h, v], '#b5793c', 0.35)
        if (h > 0.2) {
          const y = 0.02 + (h * i) / n
          k.seg([u, 0.02, z + d / 2 + 0.006], [u, 0.02 + h, z + d / 2 + 0.006], '#b5793c', 0.35)
          k.seg(
            [x - w / 2, y, z + d / 2 + 0.006],
            [x + w / 2, y, z + d / 2 + 0.006],
            '#b5793c',
            0.35,
          )
        }
      }
    }
    pile(1.0, 9.32, 0.44, 0.44, 0.44)
    pile(1.68, 9.36, 0.44, 0.07, 0.44)
    pile(2.3, 9.34, 0.07, 0.07, 0.44)
    pile(2.62, 9.5, 0.08, 0.08, 0.08)
  }

  // red bollards by the water, and a little green where the stone ends
  for (const z of [6.5, 7.55, 9.85])
    k.cyl(water(z) + 0.2, 0.02, z, 0.055, 0.065, 0.13, 8, P('#d95b45', BRICK, { w: 0.7 }))
  for (const [x, z, r, c] of [
    [6.55, 7.5, 0.19, '#6fbb63'],
    [6.53, 7.92, 0.15, '#4f9f57'],
  ])
    k.ball(x, r + 0.06, z, r, P(c, '#23582d', { n: 9, m: 6 }))
}
