import { arch, rrect } from '../../drawing/kit.js'
import { C, makeParts } from '../town/parts.js'
import { buildDock } from './dock.js'
import { buildHall } from './hall.js'
import { buildHarbor } from './harbor.js'
import {
  BARGE,
  FLOOR,
  GRID,
  QUAY,
  ROAD,
  RODS,
  SCALE,
  STAGE,
  bank,
  blocked,
  farBank,
  height,
  yard,
} from './land.js'
import { buildOffice } from './office.js'
import { buildScale } from './scale.js'
import { buildStore } from './store.js'
import { buildTower } from './tower.js'
// Port Myriad: the quay, Napier's Landing, the floor, the rods and all that stands on them
// (specs/design/world-04/port-ledger/port-myriad.md §3, §4). The stalls and the harbor have files of their own.

/** The four colors of the port, and the ink round each. */
export const PORT = {
  teal: '#2f9c93',
  tealI: '#174b48',
  red: '#d95b45',
  yellow: '#fbc84a',
  cream: '#fff6e0',
  stone: '#f6ecd6',
  stoneI: '#8a6a45',
  crate: '#e2ac6c',
  crateT: '#efc286',
}
const rect = (x0, z0, x1, z1) => [
  [x0, z0],
  [x1, z0],
  [x1, z1],
  [x0, z1],
]
const mix = (a, b, k) =>
  '#' +
  [1, 3, 5]
    .map((i) =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')

/** The paved yard in front of Weigh Station, from the road to the shed and round its side to the tow truck. */
const APRON = { x0: SCALE.x - SCALE.w / 2 - 0.8, x1: SCALE.x + SCALE.w / 2 + 5, z: SCALE.z - 4 }
/** Where the road's north side is: past x = 34 it begins to bend. */
const kerb = (x) => -6.6 - 0.011 * Math.max(0, x - 34) ** 2
const LAMPS = [
  [1.1, -5.6],
  [1.1, 5.6],
  [11.4, -5.8],
  [11.6, 5.6],
  [12.2, -19],
  [1.1, -25.4],
  [1.1, 24.2],
  [12.2, 23.2],
  [24.8, -2.2],
]

export function buildTown(R) {
  const parts = makeParts(R, height),
    { out, slim, zone, paint, board, lamp, bench, pot, barrel, q } = parts
  const flat = (k, p, y, c) => k.floor(p, y, c)
  const town = { ...parts, PORT }

  /* ---- land, water's edge and quay ---- */
  {
    const k = zone(),
      GRASS = '#b7d996',
      SAND = '#f3e2bd',
      SANDL = '#d6b67f',
      L = PORT.stoneI,
      line = (p, c = L, w = 0.8) =>
        k.path(
          p.map(([x, z]) => [x, 0.005, z]),
          c,
          w,
        )
    for (let z = -150; z < 150; z += 1.5) {
      const [a, b, f, g] = [bank(z), bank(z + 1.5), farBank(z), farBank(z + 1.5)]
      flat(
        k,
        [
          [a, z],
          [170, z],
          [170, z + 1.5],
          [b, z + 1.5],
        ],
        -0.02,
        GRASS,
      )
      flat(
        k,
        [
          [-150, z],
          [f, z],
          [g, z + 1.5],
          [-150, z + 1.5],
        ],
        -0.02,
        GRASS,
      )
      const wall = (u, v, face) => {
        k.solid(
          [
            [u, -0.02, z],
            [u, -1.1, z],
            [v, -1.1, z + 1.5],
            [v, -0.02, z + 1.5],
          ],
          [face],
          { flat: 1, c: '#c7a06a' },
        )
        k.seg([u, 0, z], [v, 0, z + 1.5], '#5f7f4a', 0.9)
      }
      wall(f, g, [3, 2, 1, 0])
      if (z < -QUAY.z || z >= QUAY.z) wall(a, b, [0, 1, 2, 3])
    }
    // the quay: pale stone in big squares, right to the water's edge
    k.plate(rect(-0.35, -QUAY.z, QUAY.x, QUAY.z), -1.12, 0, {
      ...{ c: '#ece0c8', sc: '#d9c7a2', ink: L, flat: 1, edge: 0 },
    })
    // the yards behind it, and the road out
    flat(k, rect(QUAY.x, -6.6, 34, -3), -0.004, SAND)
    for (let z = -3; z < 21; z += 0.5)
      flat(
        k,
        [
          [QUAY.x, z],
          [yard(z), z],
          [yard(z + 0.5), z + 0.5],
          [QUAY.x, z + 0.5],
        ],
        -0.004,
        SAND,
      )
    flat(k, rect(QUAY.x, -QUAY.z, 14.4, -8.4), -0.002, '#ece0c8')
    flat(k, rect(QUAY.x, 22.6, 14.4, QUAY.z), -0.002, '#ece0c8')
    // the paved yard where trucks wait to be weighed
    flat(k, rect(APRON.x0, APRON.z, APRON.x1, -6.3), -0.006, '#ece0c8')
    for (let x = APRON.x0 + 2; x < APRON.x1; x += 2)
      k.seg([x, 0.002, APRON.z], [x, 0.002, kerb(x)], '#cdb892', 0.45)
    k.seg([APRON.x0, 0.002, -8.6], [APRON.x1, 0.002, -8.6], '#cdb892', 0.45)
    line(
      [
        [APRON.x0, -6.6],
        [APRON.x0, APRON.z],
        [APRON.x1, APRON.z],
        [APRON.x1, kerb(APRON.x1)],
      ],
      L,
      0.6,
    )
    for (const s of [-1, 1])
      line([
        [-0.3, s * QUAY.z],
        [QUAY.x, s * QUAY.z],
      ])
    line(
      [
        [QUAY.x, -8.4],
        [QUAY.x, -6.6],
      ],
      L,
      0.5,
    )
    line(
      [
        [QUAY.x, -8.4],
        [14.4, -8.4],
      ],
      L,
      0.6,
    )
    line(
      [
        [14.4, -QUAY.z],
        [QUAY.x, -QUAY.z],
      ],
      L,
      0.6,
    )
    line(
      [
        [QUAY.x, 22.6],
        [14.4, 22.6],
        [14.4, QUAY.z],
        [QUAY.x, QUAY.z],
      ],
      L,
      0.6,
    )
    line(
      [
        [QUAY.x, -6.6],
        [34, -6.6],
      ],
      SANDL,
      0.6,
    )
    line(
      [
        [34, -3],
        ...Array.from({ length: 49 }, (_, i) => [yard(i / 2 - 3), i / 2 - 3]),
        [QUAY.x, 21],
        [QUAY.x, 22.6],
      ],
      SANDL,
      0.6,
    )
    {
      const way = parts.curve(...ROAD).fine.filter(([x]) => x > 30),
        side = (i, w) => {
          const [a, b] = [way[Math.max(0, i - 1)], way[Math.min(way.length - 1, i + 1)]],
            l = Math.hypot(b[0] - a[0], b[1] - a[1])
          return [way[i][0] - ((b[1] - a[1]) / l) * w, way[i][1] + ((b[0] - a[0]) / l) * w]
        }
      for (let i = 0; i < way.length - 1; i++)
        flat(k, [side(i, -1.8), side(i + 1, -1.8), side(i + 1, 1.8), side(i, 1.8)], -0.004, SAND)
      for (const w of [-1.8, 1.8])
        line(
          way.map((_, i) => side(i, w)),
          SANDL,
          0.6,
        )
    }
    for (let i = 0; i < 130; i++) {
      const [x, z] = [12.8 + q() * 11.3, -6.3 + q() * 27]
      k.plate(
        rrect(0.26, 0.14, 0.05, 1).map((p) => [p[0] + x, p[1] + z]),
        -0.003,
        0.003,
        { c: '#ead09b', flat: 1, edge: 0 },
      )
    }
    for (let z = 2 - QUAY.z; z < QUAY.z; z += 2)
      k.seg([-0.2, 0.004, z], [QUAY.x, 0.004, z], '#cdb892', 0.45)
    for (let x = 2; x < QUAY.x; x += 2)
      k.seg([x, 0.004, -QUAY.z], [x, 0.004, QUAY.z], '#cdb892', 0.45)
    // coping stones along the edge, but not where the landing stage joins it: that way is level
    for (let z = -QUAY.z; z < QUAY.z; z++) {
      if (Math.abs(z + 0.5) > STAGE.z)
        k.box(-0.12, 0, z + 0.5, 0.62, 0.09, 0.96, { c: PORT.stone, ink: L, edge: 0.4, w: 0.7 })
      for (const [y, o] of [
        [-0.25, 0],
        [-0.5, 0.5],
      ])
        k.seg([-0.37, y, z + o], [-0.37, y, z + o + 0.9], '#b59a6c', 0.5)
      k.seg([-0.37, -0.25, z + 0.2], [-0.37, -0.5, z + 0.2], '#b59a6c', 0.5)
    }
  }

  /* ---- the floor at the heart: ten by ten slabs, each of ten by ten little tiles, and a slab's color goes by the last digit of
     its row times its column ---- */
  // the band of four-color tiles that every town of Tessera has
  const band = (k, x0, z0, x1, z1, n = 0) => {
    const l = Math.hypot(x1 - x0, z1 - z0),
      m = Math.round(l / 0.27),
      [ux, uz] = [(x1 - x0) / m, (z1 - z0) / m],
      [nx, nz] = [(-uz * m * 0.24) / l, (ux * m * 0.24) / l],
      cs = [PORT.teal, '#fff3d9', PORT.red, PORT.yellow]
    for (let i = 0; i < m; i++) {
      const at = (t) => [x0 + ux * (i + t), z0 + uz * (i + t)],
        [a, b] = [at(0.06), at(0.94)]
      flat(k, [a, b, [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz]], 0.024, cs[(i + n) % 4])
    }
  }
  {
    const k = zone(),
      { x, z, side } = FLOOR,
      [x1, z1] = [x + side, z + side],
      SLAB = side / 10,
      TILE = SLAB / 10
    k.plate(rect(x - 0.34, z - 0.34, x1 + 0.34, z1 + 0.34), -0.02, 0.016, {
      ...{ c: '#7a5a3c', ink: PORT.stoneI, edge: 0 },
    })
    band(k, x - 0.29, z - 0.29, x1 + 0.29, z - 0.29)
    band(k, x - 0.29, z1 + 0.05, x1 + 0.29, z1 + 0.05, 2)
    band(k, x - 0.05, z, x - 0.05, z1, 1)
    band(k, x1 + 0.29, z, x1 + 0.29, z1, 3)
    const tones = ['#fff4dc', '#bfe3d6', '#7cc7bd', '#f6cf8a', '#f0a06b', '#e2745c']
    for (let col = 0; col < 10; col++)
      for (let row = 1; row <= 10; row++) {
        const d = (col * row) % 10,
          tone = tones[Math.min(d, 10 - d)],
          shades = Array.from({ length: 10 }, (_, i) =>
            mix(tone, i % 2 ? '#ffffff' : '#a07850', (((i >> 1) + 1) / 5) * 0.1),
          ),
          [u, v] = [x1 - row * SLAB, z + col * SLAB]
        flat(
          k,
          rect(u + 0.011, v + 0.011, u + SLAB - 0.011, v + SLAB - 0.011),
          0.02,
          mix(tone, '#7a5a3c', 0.34),
        )
        for (let i = 0; i < 10; i++)
          for (let j = 0; j < 10; j++) {
            const [a, b] = [u + (i + 0.2) * TILE, v + (j + 0.2) * TILE],
              n = (i * 13 + j * 7 + col * 3 + row * 5) % 5
            flat(
              k,
              rect(a, b, a + TILE * 0.78, b + TILE * 0.78),
              0.024,
              shades[n * 2 + ((i + j) % 2)],
            )
          }
      }
  }

  /* ---- Napier's rods: ten tiled posts, 0 to 9. Down each runs its digit's times table, tens and ones either side of a
     slanting line ---- */
  {
    const k = zone(),
      { x } = RODS,
      INKS = [
        [PORT.teal, PORT.tealI],
        [PORT.red, C.brickI],
        ['#e0a33a', C.yellowI],
        ['#4f7fb8', '#1c3259'],
      ]
    k.box(x + 0.05, 0, 0, 1.3, 0.26, 8.9, { c: PORT.stone, ink: PORT.stoneI })
    k.box(x + 0.05, 0.26, 0, 1.02, 0.14, 8.6, { c: '#e4d3ae', ink: PORT.stoneI })
    const pen = (c, s, w = 700) => {
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = `${w} ${s}px Fredoka, "Trebuchet MS", sans-serif`
    }
    for (let d = 0; d < 10; d++) {
      const [c, i] = INKS[d % 4]
      k.push()
        .move(x, 0.4, FLOOR.z + (d + 0.5) * 0.8)
        .ry(-Math.PI / 2)
      k.slab(rrect(0.68, 3.5, 0.12, 3, 0, 1.75), -0.2, 0.12, { c, ink: i })
      k.slab(arch(0.68, 0.5, 10, 0, 3.36), -0.2, 0.12, { c, ink: i, edge: 0.5 })
      k.ball(0, 3.98, -0.04, 0.13, { c: PORT.yellow, ink: C.yellowI, n: 9, m: 6 })
      paint(k, 0, 1.83, 0.13, 0.56, 3.22, (g, w, h) => {
        const H = h / 10
        for (let r = 0; r < 10; r++) {
          const y = r * H
          g.fillStyle = r ? (r % 2 ? '#fffaf0' : '#fbeccb') : '#ffffff'
          g.fillRect(w * 0.03, y + H * 0.05, w * 0.94, H * 0.9)
          if (!r) {
            g.fillStyle = i
            pen(g, H * 0.92)
            g.fillText(String(d), w / 2, y + H * 0.55)
            continue
          }
          g.strokeStyle = c
          g.lineWidth = H * 0.05
          g.beginPath()
          g.moveTo(w * 0.95, y + H * 0.08)
          g.lineTo(w * 0.05, y + H * 0.92)
          g.stroke()
          g.fillStyle = '#4a2318'
          pen(g, H * 0.46)
          g.fillText(String(Math.floor((d * r) / 10)), w * 0.27, y + H * 0.36)
          g.fillText(String((d * r) % 10), w * 0.73, y + H * 0.7)
        }
      })
      // and from behind, which one it is
      k.push().ry(Math.PI)
      k.face(rrect(0.5, 3.1, 0.06, 2, 0, 1.8), 0.21, '#fbeccb')
      paint(k, 0, 2.9, 0.22, 0.5, 0.6, (g, w, h) => {
        g.fillStyle = i
        pen(g, h * 0.86)
        g.fillText(String(d), w / 2, h * 0.55)
      })
      k.pop()
      k.pop()
    }
    band(k, x - 0.62, -4.4, x - 0.62, 4.4)
    out.solids.push({ x: x + 0.05, z: 0, w: 0.65, d: RODS.z, a: 0 })
    out.shades.push({ x: x + 0.04, z: 0, w: 0.17, d: 4, a: 0, y0: 0, y1: 4.2 })
  }

  /* ---- Napier's Landing: the stage out over the water, and its gate ---- */
  {
    const k = zone(),
      { x, z: w } = STAGE
    k.box(x / 2 - 0.175, -0.42, 0, -x - 0.35, 0.4, w * 2, {
      ...{ c: '#d9a566', ink: C.woodI, tc: '#e6bd84' },
    })
    for (let z = -4; z < 4.2; z += 0.48)
      k.seg([x + 0.01, -0.015, z], [-0.4, -0.015, z], '#a5743f', 0.5)
    for (const z of [-4, -1.75, 1.75, 4]) {
      k.cyl(x + 0.2, -1.2, z, 0.2, 0.2, 1.85, 9, { c: C.woodD, ink: C.woodI, tc: C.woodL })
      out.solids.push({ x: x + 0.2, z, r: 0.22 })
    }
    for (const z of [-2.7, 2.7])
      k.seg([x - 0.01, -0.2, z - 0.4], [x - 0.01, -0.2, z + 0.4], C.woodI, 0.5)
    // the gate that says where you are, from both sides
    for (const z of [-2.9, 2.9]) {
      slim.box(0.75, 0, z, 0.34, 3.5, 0.34, { c: PORT.teal, ink: PORT.tealI })
      k.box(0.75, 0, z, 0.56, 0.34, 0.56, { c: PORT.stone, ink: PORT.stoneI })
      slim.ball(0.75, 3.66, z, 0.19, { c: PORT.yellow, ink: C.yellowI, n: 10, m: 6 })
      out.solids.push({ x: 0.75, z, w: 0.28, d: 0.28, a: 0 })
    }
    for (const [x, a] of [
      [0.75, -Math.PI / 2],
      [0.75, Math.PI / 2],
    ]) {
      k.push().move(x, 3.02, 0).ry(a).move(0, 0, 0.004)
      board(k, 0, 0, 0, 5.46, 0.98, "Napier's Landing", {
        ...{ rim: PORT.teal, ink: PORT.tealI, c: PORT.cream, t: PORT.tealI },
      })
      k.pop()
    }
  }

  buildStore(town)
  buildDock(town)
  buildHall(town)
  buildTower(town)
  buildScale(town)
  buildOffice(town)

  /* ---- cargo you can count at a glance: a crate, a row of ten, a layer of a hundred, a block of a thousand ---- */
  {
    const k = zone(),
      U = 0.27
    const cargo = (x, z, a, b, c) => {
      const [X, Z, H] = [a * U, b * U, c * U],
        cut = (n, f) => {
          for (let i = 1; i < n; i++) f(i * U)
        },
        ink = (p, r) => k.seg(p, r, C.woodI, 0.4)
      k.box(x, 0, z, X + 0.14, 0.12, Z + 0.14, { c: '#a5743f', ink: C.woodI })
      k.box(x, 0.12, z, X, H, Z, { c: PORT.crate, tc: PORT.crateT, ink: C.woodI })
      const [x0, x1, z0, z1] = [x - X / 2, x + X / 2, z - Z / 2, z + Z / 2]
      cut(a, (d) => {
        ink([x0 + d, 0.124 + H, z0], [x0 + d, 0.124 + H, z1])
        for (const e of [z0 - 0.004, z1 + 0.004]) ink([x0 + d, 0.12, e], [x0 + d, 0.12 + H, e])
      })
      cut(b, (d) => {
        ink([x0, 0.124 + H, z0 + d], [x1, 0.124 + H, z0 + d])
        for (const e of [x0 - 0.004, x1 + 0.004]) ink([e, 0.12, z0 + d], [e, 0.12 + H, z0 + d])
      })
      cut(c, (d) => {
        for (const e of [x0 - 0.004, x1 + 0.004]) ink([e, 0.12 + d, z0], [e, 0.12 + d, z1])
        for (const e of [z0 - 0.004, z1 + 0.004]) ink([x0, 0.12 + d, e], [x1, 0.12 + d, e])
      })
      out.solids.push({ x, z, w: X / 2 + 0.07, d: Z / 2 + 0.07, a: 0 })
      if (H > 1) out.shades.push({ x, z, w: X / 2, d: Z / 2, a: 0, y0: 0, y1: H + 0.12 })
    }
    cargo(3.6, 8.4, 10, 10, 10)
    cargo(3.6, 12.6, 10, 10, 1)
    cargo(3.6, 15.5, 10, 1, 1)
    cargo(2.4, 17, 1, 1, 1)
  }

  /* ---- odds and ends of a port, few and where they belong ---- */
  {
    const k = zone(),
      rope = (...p) => k.path(p, PORT.stoneI, 1.1)
    for (const z of [-34, -28.4, -23, -18.5, -10.6, -6.2, 6.2, 10.4, 14.6, 18.6, 27, 33.6]) {
      k.lathe(
        0.62,
        0,
        z,
        [
          [0.2, 0],
          [0.17, 0.36],
          [0.27, 0.42],
          [0.25, 0.56],
          [0.1, 0.6],
        ],
        12,
        {
          ...{ c: PORT.red, ink: C.brickI },
        },
      )
      out.solids.push({ x: 0.62, z, r: 0.27 })
    }
    rope([0.62, 0.4, -10.6], [-1.4, -0.1, -11.2], [BARGE.x + 1.25, -0.05, -11.6])
    rope([0.62, 0.4, -18.5], [-1.6, -0.1, -18.3], [BARGE.x + 1.25, -0.05, -17.8])
    for (const [x, z] of [
      [1.5, -7.6],
      [1.4, 6.9],
      [1.5, -21.8],
      [1.5, 28.6],
    ]) {
      for (let i = 0; i < 4; i++) {
        const r = i * 0.03
        k.lathe(
          x,
          i * 0.1,
          z,
          [
            [0.44 - r, 0],
            [0.5 - r, 0.05],
            [0.44 - r, 0.1],
            [0.28, 0.1],
            [0.24, 0.05],
            [0.28, 0],
          ],
          16,
          {
            ...{ c: '#e8c98f', ink: PORT.stoneI, w: 0.7 },
          },
        )
      }
      out.solids.push({ x, z, r: 0.52 })
    }
    for (const at of LAMPS) lamp(slim, ...at)
    bench(12, -3.2, -Math.PI / 2)
    bench(12, 3, -Math.PI / 2)
    // and out along the quay, one at each end to watch the river from
    bench(3.6, -31.6, -Math.PI / 2)
    bench(3.6, 32.2, -Math.PI / 2)
    pot(k, 12.9, -19.6, 'ball')
    pot(k, 14.2, -7.9, 'ball')
    for (const [x, z] of [
      [8.2, 8],
      [8.9, 8.6],
      [8.05, 8.9],
    ])
      barrel(x, z)
    // signal flags from the gate to the first lamps
    const flags = (a, b, sag, n) => {
      const at = (t) =>
          [0, 1, 2].map(
            (i) => a[i] + (b[i] - a[i]) * t - (i === 1 ? Math.sin(t * Math.PI) * sag : 0),
          ),
        l = Math.hypot(b[0] - a[0], b[2] - a[2]),
        [X, Z] = [((b[0] - a[0]) / l) * 0.17, ((b[2] - a[2]) / l) * 0.17]
      slim.path(
        Array.from({ length: 17 }, (_, i) => at(i / 16)),
        '#6e5a4a',
        0.5,
      )
      for (let i = 1; i < n; i++) {
        const [x, y, z] = at(i / n),
          p = [
            [x - X, y - 0.02, z - Z],
            [x + X, y - 0.02, z + Z],
            [x + X, y - 0.36, z + Z],
            [x - X, y - 0.36, z - Z],
          ]
        slim.solid(
          p,
          [
            [0, 1, 2, 3],
            [3, 2, 1, 0],
          ],
          { flat: 1, c: [PORT.red, PORT.cream, PORT.teal, PORT.yellow][i % 4] },
        )
        slim.path(p, '#4a2318', 0.4, true)
      }
    }
    for (const s of [-1, 1]) flags([0.75, 3.6, s * 2.9], [1.1, 2.6, s * 5.55], 0.25, 6)
  }

  buildHarbor(town)

  /* ---- homes, not stalls, and what grows round them ---- */
  {
    const { cottage, tree, pine, bush } = parts,
      k = zone()
    cottage(28.6, -23.4, -Math.PI / 2 + 0.2, '#ffd9a8', '#7a4a1c', '#5b9fc9', '#1f4a6b')
    cottage(41, 3.4, -Math.PI / 2 + 0.1, '#fff1d2', C.stoneL, '#d0644a', C.brickI)
    cottage(29.4, 18.4, -Math.PI / 2 - 0.05, '#bfe0f2', '#2f5f80', '#e0a33a', C.yellowI)
    cottage(27, 30.6, -Math.PI / 2 + 0.25, '#f6c3c9', '#7a2c44', '#7f8fc9', '#2c3668')
    for (const [x, z, s] of [
      ...[
        [23.6, -22.6, 1.2],
        [33.4, -20.6, 1.1],
        [36.4, 12.6, 1.15],
        [28, 13.2, 1],
        [26.6, 23.6, 1.1],
        [24.4, 36.2, 1.1],
      ],
      ...[
        [34.6, 20.6, 1.2],
        [38.4, 9.4, 1],
        [24.4, -31, 1.15],
        [22.6, -35.4, 1.05],
        [40.6, -17.4, 1.2],
      ],
    ])
      tree(k, x, z, s)
    for (const at of [
      [26.4, -28.2, 1.2],
      [36.4, -21.4, 1.3],
      [32.8, 26.4, 1.2],
      [38.6, 15.6, 1.15],
    ])
      pine(k, ...at)
    for (const [x, z, c] of [
      ...[
        [30.4, -1.6, '#ffd45e'],
        [26.6, 16.4],
        [16, -22.6, '#ff8fa8'],
        [22.6, 21.6, '#ffffff'],
        [16.4, 23.4],
      ],
      [24.4, -11.4, '#ffffff'],
      [35.6, 0.6],
    ])
      bush(k, x, z, 1.1, c)
  }

  parts.build()
  parts.signs()
  return Object.assign(out, {
    height,
    blocked,
    steps: () => false, // there are none anyone can get to but Loading Dock's own, and those are part of it
    grid: GRID,
    /** Where someone new to the town starts, and where those off the boat go: on the floor. */
    start: [5.7, 2.6],
    standing: ['warehouse', 'counting', 'harbor', 'weigh', 'ledger'],
    /** Where people stop on the way somewhere: all in the open. */
    spots: [
      ...[
        [2.6, 5.4],
        [6.4, 5.6],
        [9.6, -5.6],
        [4.2, -6.2],
        [7.8, -9.6],
        [6.8, -16.6],
        [9.4, -18],
        [11, 6.6],
      ],
      ...[
        [7, 12.6],
        [8.4, 16.8],
        [6.2, 18.4],
        [5.6, 0.4],
        [3, -2.6],
        [13.6, -1.2],
        [19.4, 0.4],
        [22.6, 6.4],
      ],
      // out by the four later stalls, in front of each and on the way to it
      ...[
        [5.2, 24.6],
        [7.6, 31.4],
        [3, 34],
        [10.6, 26.4],
        [5.4, -23.6],
        [7.8, -31.4],
        [3, -27],
        [10.4, -25.4],
      ],
      ...[
        [25.2, -4.8],
        [36.8, -7.6],
        [24.4, 3],
        [25.6, 8.8],
      ],
    ],
  })
}
