import { rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { LAWN_EDGE, SPOTS } from './land.js'
import { pole, roof, valance, walls } from './canvas.js'
import { flag } from './live.js'
import { FAIR, cut, fill, rule } from './parts.js'
// What there is to see between the tents (specs/design/world-04/fairgrounds/fourfair.md §3): the giant vegetables on their table, with the
// pumpkin on the grass; the show ring; the lawn with a goat on it; the mirror tent; the prize table. What moves in them belongs to their games.

const LEAF = { c: C.leaf, ink: C.leafI }

export function buildSights(town) {
  vegetables(town)
  pumpkin(town)
  ring(town)
  lawn(town)
  mirrors(town)
  prizes(town)
}

/** A cloth over a table's top, with a scalloped edge in front and behind. */
function cloth(k, w, d, top, cols, ink) {
  k.box(0, top - 0.06, 0, w, 0.06, d, { c: '#fffaf0', ink })
  for (const s of [0, 1, 2, 3]) {
    const long = s % 2 ? d : w,
      out = (s % 2 ? w : d) / 2,
      n = Math.round(long / 0.42)
    k.push().ry((s * Math.PI) / 2).move(0, top - 0.05, out + 0.02) // prettier-ignore
    for (let i = 0; i < n; i++) {
      const u = -long / 2 + (i * long) / n,
        e = long / n,
        p = [[u, 0]]
      for (let j = 0; j <= 5; j++) p.push([u + e / 2 - (Math.cos((j / 5) * Math.PI) * e) / 2, -0.12 - Math.sin((j / 5) * Math.PI) * 0.12]) // prettier-ignore
      p.push([u + e, 0])
      k.slab(p, -0.015, 0.015, { c: cols[i % 2], ink, edge: 0, w: 0.6 })
    }
    k.pop()
  }
}
const legs = (k, w, d, top, n) => {
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) k.box(-w / 2 + 0.3 + (i * (w - 0.6)) / (n - 1), 0, s * (d / 2 - 0.2), 0.12, top - 0.05, 0.12, { c: C.wood, ink: C.woodI, w: 0.75, edge: 0 }) // prettier-ignore
}

/** A carrot, a cucumber and a leek, each longer than AST-3R, side by side. */
function vegetables(town) {
  const { zone, spotFrame, put, solid } = town,
    k = zone(),
    { x, z, a, w, d, top } = SPOTS.vegetables,
    f = spotFrame(x, z, a)
  put(f, () => {
    legs(k, w, d, top, 4)
    cloth(k, w, d, top, [FAIR.blue, FAIR.cream], FAIR.blueI)
    k.push().move(0.35, top, 0.4)
    carrot(k, 4.6)
    k.pop()
    k.push().move(-0.35, top, -0.08)
    cucumber(k, 5.3)
    k.pop()
    k.push().move(0.1, top, -0.5)
    leek(k, 5.6)
    k.pop()
  })
  solid(f, -w / 2, w / 2, -d / 2, d / 2)
}
/** All three lie along x, with their tops to the right. */
function carrot(k, long) {
  const o = { c: '#f28a35', ink: '#7a3606' },
    n = 9,
    r = (t) => 0.28 * Math.sin(Math.min(1, t * 1.12 + 0.1) * Math.PI * 0.5) ** 0.75
  k.push().move(-long / 2, 0.29, 0).rz(-Math.PI / 2) // prettier-ignore
  k.lathe(0, 0, 0, [[0.02, 0], ...Array.from({ length: n }, (_, i) => [r((i + 1) / n), ((i + 1) * long) / n]), [0.12, long + 0.07]], 14, o) // prettier-ignore
  for (const [t, a] of [
    [0.25, 0.6],
    [0.4, -0.5],
    [0.52, 0.9],
    [0.66, 0.1],
    [0.78, -0.8],
    [0.88, 0.7],
  ]) {
    // prettier-ignore
    const m = r(t) + 0.004,
      at = (b) => [Math.sin(b) * m, t * long, Math.cos(b) * m]
    // up is -x here
    k.path([a - 0.35, a, a + 0.35].map((b) => at(b - Math.PI / 2 + 0.5)), '#c25f12', 0.8) // prettier-ignore
  }
  k.pop()
  for (const [y, v, l, s] of [
    [0.32, 0, 1, 1],
    [0.44, 0.1, 0.82, 0.85],
    [0.42, -0.12, 0.86, 0.9],
    [0.24, 0.16, 0.7, 0.8],
  ]) {
    // prettier-ignore
    k.tube([[long / 2 + 0.02, 0.29, v * 0.4], [long / 2 + l * 0.4, y, v], [long / 2 + l * 0.8, y + 0.05, v * 1.6]], 0.035, 5, { c: '#7cc468', ink: C.leafI, w: 0.6 }) // prettier-ignore
    for (const [u, r0] of [[0.45, 0.14], [0.66, 0.16], [0.86, 0.13]]) k.ball(long / 2 + l * u, y + 0.05, v * (0.6 + u), r0 * s, { ...LEAF, n: 7, m: 4, sy: 0.75, w: 0.7 }) // prettier-ignore
  }
}
function cucumber(k, long) {
  const o = { c: '#5aa552', ink: '#1d4a22' },
    n = 10,
    r = (t) => 0.23 * Math.min(1, Math.sin(Math.PI * Math.min(0.5, t * 2.2 + 0.05)) * Math.sin(Math.PI * Math.min(0.5, (1 - t) * 2.6 + 0.05)) ) // prettier-ignore
  k.push().move(-long / 2, 0.23, 0).rz(-Math.PI / 2) // prettier-ignore
  k.lathe(0, 0, 0, Array.from({ length: n + 1 }, (_, i) => [r(i / n), (i * long) / n]), 12, { ...o, wedges: ['#5aa552', '#5aa552', '#6fb863'] }) // prettier-ignore
  for (let i = 0; i < 26; i++) {
    const t = 0.06 + (i / 26) * 0.88,
      a = -Math.PI / 2 + ((i * 7) % 5) * 0.4 - 0.4,
      m = r(t)
    k.ball(Math.sin(a) * m, t * long, Math.cos(a) * m, 0.024, { c: '#cfe8a8', ink: '#1d4a22', n: 5, m: 3, w: 0.35 }) // prettier-ignore
  }
  k.pop()
  k.rod([long / 2 - 0.02, 0.23, 0], [long / 2 + 0.24, 0.32, 0.03], 0.045, 6, { c: '#8fbf6a', ink: '#1d4a22', w: 0.7 }) // prettier-ignore
}
function leek(k, long) {
  k.push().move(-long / 2, 0.18, 0).rz(-Math.PI / 2) // prettier-ignore
  k.lathe(0, 0, 0, [[0.06, 0], [0.19, 0.08], [0.2, 0.24], [0.15, 0.42], [0.145, long * 0.35], [0.16, long * 0.6], [0.17, long * 0.7]], 12, { c: '#ffffff', ink: '#4a6a3c', bands: ['#fffaf0', '#fffaf0', '#fffaf0', '#fdfdea', '#d8ecb0', '#9fd07c'] }) // prettier-ignore
  k.pop()
  for (let i = 0; i < 9; i++) k.seg([-long / 2, 0.18, 0], [-long / 2 - 0.22, 0.1 + ((i * 5) % 7) * 0.035, (i - 4) * 0.045], '#b9a67c', 0.7) // prettier-ignore
  const u = long * 0.2
  for (const [y, v, l, c] of [
    [0.3, 0, 0.36, C.leafD],
    [0.2, 0.16, 0.33, C.leaf],
    [0.26, -0.15, 0.34, C.leaf],
  ]) {
    // prettier-ignore
    const p = [[u - 0.15, 0.16, -0.1], [u - 0.15, 0.16, 0.1], [u + l * long * 0.5, y + 0.08, v + 0.13], [u + l * long, y - 0.12, v * 1.7], [u + l * long * 0.5, y + 0.08, v - 0.13]] // prettier-ignore
    k.solid([...p, ...p.map(([a, b, d]) => [a, b - 0.03, d])], [[0, 1, 2, 4], [4, 2, 3], [9, 7, 6, 5], [8, 7, 9], [0, 5, 6, 1], [1, 6, 7, 2], [2, 7, 8, 3], [3, 8, 9, 4], [4, 9, 5, 0]], { c, ink: C.leafI, w: 0.75 }) // prettier-ignore
  }
}

/** As high as AST-3R and a little more, on the grass. */
function pumpkin({ add, out }) {
  const { x, z, r } = SPOTS.pumpkin
  // by itself, since it can be pumped up (FF-1001)
  out.pumpkin = add(grown, x, 0, z, true)
  out.solids.push({ x, z, r: r + 0.02 })
}
function grown(k) {
  const { r, h } = SPOTS.pumpkin,
    n = 11
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2
    k.push().ry(t)
    k.ball(0, h * 0.47, r * 0.46, r * 0.54, { c: i % 2 ? '#f39a3c' : '#ee8a2c', ink: '#7a3606', n: 12, m: 9, sy: (h * 0.47) / (r * 0.54), sx: 0.86 }) // prettier-ignore
    k.pop()
  }
  k.tube([[0, h * 0.84, 0], [0.03, h * 1.02, 0.02], [0.16, h * 1.13, 0.05]], 0.11, 7, { c: '#7d9a4a', ink: '#33441a' }) // prettier-ignore
  k.tube([[0.04, h * 0.95, 0.03], [0.3, h * 1.06, 0.2], [0.52, h * 0.95, 0.46], [0.66, h * 0.98, 0.42], [0.62, h * 1.05, 0.34]], 0.028, 5, { c: '#7cc468', ink: C.leafI, w: 0.6 }) // prettier-ignore
  for (const [u, y, v, s, a] of [
    [-0.36, h * 1.0, 0.3, 0.3, 2.6],
    [-0.2, h * 1.0, -0.34, 0.24, 4],
  ]) {
    // prettier-ignore
    k.push().move(u, y, v).ry(a) // prettier-ignore
    k.ball(0, 0, 0, s, { ...LEAF, n: 8, m: 4, sy: 0.3 })
    k.ball(s * 0.7, -0.02, 0.05, s * 0.62, { c: C.leafD, ink: C.leafI, n: 7, m: 4, sy: 0.32 })
    k.pop()
  }
}

/** Sand in the round, raked, and a rail with posts. */
function ring(town) {
  const { zone, out, slim } = town,
    k = zone(),
    { x, z, r } = SPOTS.ring,
    round = (d, n = 56) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.28319) * d, z + Math.sin((i / n) * 6.28319) * d]) // prettier-ignore
  fill(k, round(r + 0.05), 0.01, '#edcf98')
  for (const d of [0.8, 1.6, 2.4, 3.1]) rule(k, round(d, 40), 0.016, '#d9b678', 0.8, true)
  const n = 20,
    R = r + 0.14,
    white = { c: '#fffaf0', ink: FAIR.redI, w: 0.75 }
  for (let i = 0; i < n; i++) {
    const t = ((i + 0.5) / n) * Math.PI * 2,
      [u, v] = [x + Math.cos(t) * R, z + Math.sin(t) * R]
    k.push().move(u, 0, v).ry(-t)
    k.box(0, 0, 0, 0.13, 0.62, 0.13, { c: i % 2 ? '#fffaf0' : FAIR.red, ink: FAIR.redI, w: 0.75, edge: 0 }) // prettier-ignore
    k.pop()
  }
  // the rail is one round, in lengths of red and of white
  const m = 60
  for (let i = 0; i < m; i++) {
    const at = (j, y) => [
      x + Math.cos((j / m) * 6.28319) * R,
      y,
      z + Math.sin((j / m) * 6.28319) * R,
    ]
    for (const y of [0.28, 0.6]) k.rod(at(i, y), at(i + 1.02, y), y > 0.5 ? 0.06 : 0.04, 6, { ...white, c: y > 0.5 && Math.floor(i / 3) % 2 ? FAIR.red : '#fffaf0' }) // prettier-ignore
  }
  out.solids.push({ x, z, r: R + 0.08, ring: true })
  // two flags, on the far side
  for (const t of [-2.75, -1.95]) {
    const [u, v] = [x + Math.cos(t) * (R + 0.02), z + Math.sin(t) * (R + 0.02)]
    slim.cyl(u, 0, v, 0.06, 0.05, 1.7, 7, { c: '#fffaf0', ink: FAIR.redI, w: 0.75, rim: 0 })
    flag(town, u, 1.68, v, { h: 0.55, long: 0.85, wide: 0.38, c: t < -2 ? FAIR.yellow : FAIR.red, d: FAIR.cream, ink: t < -2 ? FAIR.yellowI : FAIR.redI, late: t }) // prettier-ignore
  }
}

/** Purple and gold, and open all along its front. Its back wall is dark, and what stands before it is its game's. */
function mirrors(town) {
  const { zone, put, spotFrame, solid, vol } = town,
    k = zone(),
    { x, z, a, w, back } = SPOTS.mirrors,
    f = spotFrame(x, z, a),
    [W, Z0, Z1, EAVE, TOP] = [w / 2, -back - 0.55, 0.3, 2.75, 3.75],
    ink = FAIR.purpleI,
    outline = (u, v0, v1) => {
      const p = []
      for (let i = 0; i < 6; i++) p.push([-u + (i * u) / 3, v1])
      for (let i = 0; i < 2; i++) p.push([u, v1 + ((v0 - v1) * i) / 2])
      for (let i = 0; i < 6; i++) p.push([u - (i * u) / 3, v0])
      for (let i = 0; i < 2; i++) p.push([-u, v0 + ((v1 - v0) * i) / 2])
      return p
    },
    eave = outline(W + 0.25, Z0 - 0.25, Z1),
    wall = outline(W, Z0, 0),
    mid = (Z0 + Z1) / 2
  put(f, () => {
    k.floor([[-W, 0.05], [W, 0.05], [W, Z0], [-W, Z0]], 0.008, '#c9a2e0') // prettier-ignore
    for (let i = 0; i < 6; i++) if (i % 2) k.floor([[-W + (i * W) / 3, 0.05], [-W + ((i + 1) * W) / 3, 0.05], [-W + ((i + 1) * W) / 3, Z0], [-W + (i * W) / 3, Z0]], 0.012, '#dcbcf0') // prettier-ignore
    // inside: dark stripes, and stars on them
    const n = 13
    for (let i = 0; i < n; i++) {
      const [u, v] = [-W + (2 * W * i) / n, -W + (2 * W * (i + 1)) / n]
      k.solid([[u, 0, Z0 + 0.02], [v, 0, Z0 + 0.02], [v, EAVE, Z0 + 0.02], [u, EAVE, Z0 + 0.02]], [[0, 1, 2, 3]], { flat: 1, c: i % 2 ? '#5d3d94' : '#4c2f7d' }) // prettier-ignore
    }
    for (const s of [-1, 1]) k.solid([[s * (W - 0.02), 0, 0], [s * (W - 0.02), 0, Z0], [s * (W - 0.02), EAVE, Z0], [s * (W - 0.02), EAVE, 0]], [s < 0 ? [0, 1, 2, 3] : [3, 2, 1, 0]], { flat: 1, c: '#5d3d94' }) // prettier-ignore
    walls(k, { line: wall, y: EAVE, cols: [FAIR.purple, '#ffe08a'], ink, skip: (i) => i < 6, out: 0.08 }) // prettier-ignore
    roof(k, { eave, y: EAVE, ridge: (_, [u]) => [Math.max(-W + 1.1, Math.min(W - 1.1, u)), TOP, mid], cols: [FAIR.purple, '#ffe08a'], ink, swoop: 1.4, dip: 0.07, rows: 5 }) // prettier-ignore
    valance(k, { eave, y: EAVE, cols: ['#ffe08a', FAIR.purple], ink, drop: 0.36 })
    for (const u of [-W, W]) pole(k, u, 0.06, EAVE - 0.04, { d: FAIR.purple, c: '#ffe08a', ink, r: 0.07, ball: null }) // prettier-ignore
    for (const s of [-1, 1]) {
      // the front of it is tied back at both ends
      k.push().move(s * (W - 0.02), 0, 0.12)
      const p = [[0, EAVE - 0.1], [-s * 0.95, EAVE - 0.14], [-s * 0.5, 1.75], [-s * 0.16, 1.2], [-s * 0.34, 0.05], [0, 0.05]] // prettier-ignore
      cut(k, p, 0, 0.05, { c: FAIR.purpleD, ink })
      k.slab(rrect(0.24, 0.1, 0.03, 2, -s * 0.1, 1.2), 0.05, 0.09, { c: '#ffe08a', ink, w: 0.6 })
      k.pop()
    }
    for (const u of [-W + 1.1, W - 1.1]) k.ball(u, TOP + 0.1, mid, 0.14, { c: FAIR.brass, ink: FAIR.brassI, n: 9, m: 6, w: 0.75 }) // prettier-ignore
  })
  solid(f, -W - 0.1, W + 0.1, Z0 - 0.1, 0.1)
  vol(f, -W, W, Z0, 0, EAVE - 0.2, TOP - 0.4)
  const [u, v] = f.w(0, mid)
  flag(town, u, TOP - 0.02, v, { h: 1.05, long: 1.1, wide: 0.46, c: FAIR.purple, d: '#ffe08a', ink, late: 3 }) // prettier-ignore
}

/** Four winners will stand on it: a pumpkin, a pie, a jar and an ear of corn. The awning is on four poles. */
function prizes(town) {
  const { zone, put, spotFrame, solid, round, vol } = town,
    k = zone(),
    { x, z, a, w, d, top } = SPOTS.prizes,
    f = spotFrame(x, z, a),
    [W, B, T, H] = [w / 2 + 0.35, -1.0, 0.85, 2.55],
    cols = [FAIR.red, FAIR.cream]
  put(f, () => {
    legs(k, w, d, top, 2)
    cloth(k, w, d, top, [FAIR.red, FAIR.cream], FAIR.redI)
    // four round stands, each a little higher than the cloth
    for (const u of [-1.17, -0.39, 0.39, 1.17]) k.cyl(u, top, 0, 0.27, 0.27, 0.07, 14, { c: FAIR.yellow, ink: FAIR.yellowI, w: 0.7 }) // prettier-ignore
    for (const s of [-1, 1]) {
      pole(k, s * W, B, H + 0.42, { r: 0.065, ball: null })
      pole(k, s * W, T, H - 0.06, { r: 0.065, ball: null })
    }
    const n = 9,
      e = (2 * W + 0.3) / n
    for (let i = 0; i < n; i++) {
      // the awning hangs between its back and its front
      const [u, v] = [-W - 0.15 + i * e, -W - 0.15 + (i + 1) * e],
        rows = 5,
        p = [],
        q = []
      for (let j = 0; j <= rows; j++) {
        const t = j / rows,
          y = H + 0.42 - 0.48 * t - 0.12 * Math.sin(Math.PI * t),
          zz = B - 0.15 + (T - B + 0.35) * t
        p.push([u, y, zz], [v, y, zz])
        if (j) q.push([j * 2 - 2, j * 2, j * 2 + 1, j * 2 - 1])
      }
      const under = p.map(([a, b, c]) => [a, b - 0.05, c]),
        m = p.length
      k.solid([...p, ...under], [...q, ...q.map((o) => o.map((i) => i + m).reverse()), [m - 2, m * 2 - 2, m * 2 - 1, m - 1], [0, 1, m + 1, m]], { c: cols[i % 2], ink: FAIR.redI, w: 0.85, smooth: 1 }) // prettier-ignore
    }
    k.push().move(0, H - 0.06, T + 0.2)
    valance(k, { eave: [[-W - 0.15, 0], [W + 0.15, 0]], y: 0, cols: [FAIR.cream, FAIR.red], ink: FAIR.redI, each: n, drop: 0.3, skip: (i) => i > 0 }) // prettier-ignore
    k.pop()
  })
  solid(f, -w / 2, w / 2, -d / 2, d / 2)
  for (const s of [-1, 1]) for (const v of [B, T]) round(f, s * W, v, 0.12)
  vol(f, -W, W, B, T, H - 0.2, H + 0.5)
}

/** A lawn in two greens, 10 squares by 6, with a low border of pale stones. What grows on it, and the goat, belong to its game. */
function lawn(town) {
  const { zone, spotFrame, put, solid } = town,
    k = zone(),
    { x, z, a, size } = SPOTS.lawn,
    [nx, nz, e] = [10, 6, LAWN_EDGE],
    [w, d] = [(nx * size) / 2, (nz * size) / 2],
    stone = { c: '#efe3c8', ink: '#7d6a48', w: 0.7 },
    f = spotFrame(x, z, a)
  put(f, () => {
    fill(k, [[-w, -d], [w, -d], [w, d], [-w, d]], 0.012, '#aee095') // prettier-ignore
    for (let i = 0; i < nx; i++)
      for (let j = i % 2; j < nz; j += 2) {
        const [u, v] = [i * size - w, j * size - d]
        k.floor([[u, v], [u + size, v], [u + size, v + size], [u, v + size]], 0.018, '#9bd382') // prettier-ignore
      }
    for (const s of [-1, 1]) {
      k.box(0, 0, s * (d + e / 2), 2 * (w + e), 0.1, e, stone)
      k.box(s * (w + e / 2), 0, 0, e, 0.1, 2 * d, stone)
      for (let i = 1; i < nx; i++) k.seg([i * size - w, 0.104, s * d], [i * size - w, 0.104, s * (d + e)], '#a08c66', 0.45) // prettier-ignore
      for (let j = 1; j < nz; j++) k.seg([s * w, 0.104, j * size - d], [s * (w + e), 0.104, j * size - d], '#a08c66', 0.45) // prettier-ignore
    }
  })
  solid(f, -w - e, w + e, -d - e, d + e)
}
