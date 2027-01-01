import { disc, rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { SHOP } from './land.js'
import { BRASS, EW, sill } from './parts.js'
// Stained Glass (specs/design/world-04/compass-point/eulerwick.md §3, §4): a small whitewashed hall under a steep roof of slate, and over
// its door a tall window of colored glass, the same on both its halves to the last pane.

const W = 7,
  D = 8.4,
  H = 4.1,
  RISE = 4.7,
  LOOK = { rim: EW.violet, ink: EW.violetI, c: EW.cream, t: '#4a2a86' },
  LEAD = '#2c2336'
/** The window: how high its sill is, half as wide, and how high above the sill its sides begin to lean in, and its point. */
const WIN = { y: 3.98, w: 1.34, side: 1.45, high: 3.4 }
/** The edge of a pointed arch, from its right foot over the point to its left. half: how wide to each side. */
const pointed = (w, side, high, n = 8) => {
  const r = (w * w + (high - side) ** 2) / (2 * w), // each side is an arc round a place on the other
    p = [[-w, 0], [w, 0]] // prettier-ignore
  for (let i = 0; i <= n; i++) {
    const y = ((high - side) * i) / n
    p.push([w - r + Math.sqrt(Math.max(0, r * r - y * y)), side + y])
  }
  for (let i = n - 1; i >= 0; i--) p.push([-p[2 + i][0], p[2 + i][1]])
  return p
}
const halfAt = (y) => {
  const { w, side, high } = WIN,
    r = (w * w + (high - side) ** 2) / (2 * w)
  return y <= side ? w : w - r + Math.sqrt(Math.max(0, r * r - (y - side) ** 2))
}

/** Every pane: { p, c }. Those to the right of the middle are there on the left as well. */
export const PANES = (() => {
  const all = [],
    add = (p, c) => {
      all.push({ p, c })
      if (p.some(([x]) => x > 1e-6) && !p.some(([x]) => x < -1e-6)) all.push({ p: p.map(([x, y]) => [-x, y]).reverse(), c }) // prettier-ignore
    },
    cy = 2.02,
    at = (t, r) => [Math.sin(t) * r, cy + Math.cos(t) * r],
    SKY = [['#8d63c9', '#b18fe0'], ['#5fb56a', '#8fd08a'], ['#3f7fcb', '#7fb0e8'], ['#8d63c9', '#b18fe0']], // prettier-ignore
    petal = [EW.yellow, EW.coral, '#f27fa0', EW.coral, EW.yellow]
  // the sea at the foot, in waves of two blues, four to each half of a row
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3; i++) {
      const s = WIN.w / 3,
        [y0, y1] = [j * 0.3, (j + 1) * 0.3]
      add([[i * s, y0], [(i + 1) * s, y0], [(i + 1) * s, y1 + (i % 2 ? 0.06 : -0.06) * (j < 2 ? 1 : 0)], [i * s, y1 + (i % 2 ? -0.06 : 0.06) * (j < 2 ? 1 : 0)]], [EW.sea, '#7cc3e2', '#2f7fa8'][(i + j) % 3]) // prettier-ignore
    }
  // over it a sun, with eight rays round it
  for (let i = 0; i < 4; i++) {
    const [a, b] = [(i * Math.PI) / 4, ((i + 1) * Math.PI) / 4],
      m = (a + b) / 2
    add([at(a, 0.36), at(m, 0.38), at(b, 0.36), at(b, 0.86), at(m, 0.92), at(a, 0.86)].map(([x, y]) => [Math.max(0, x), y]), petal[i]) // prettier-ignore
    // and the sky as far as the edge
    const reach = (t) => {
      let r = 0.86
      while (r < 2.2) {
        const [x, y] = at(t, r + 0.02)
        if (x > halfAt(y) || y < 0.9 || y > WIN.high - 0.02) break
        r += 0.02
      }
      return at(t, r)
    }
    // in two panes, and where the sides come down to the sea there is a corner
    for (const [s, t] of [
      [a, m],
      [m, b],
    ]) {
      const mid = (s + t) / 2,
        corner = s < 2.26 && t > 2.26 ? [[WIN.w, 0.9]] : [reach(mid)]
      add([at(s, s === m ? 0.92 : 0.86), at(t, t === m ? 0.92 : 0.86), reach(t), ...corner, reach(s)].map(([x, y]) => [Math.max(0, x), y]), SKY[i][s === m ? 1 : 0]) // prettier-ignore
    }
  }
  return all
})()

export function buildGlass(town) {
  const { out, zone, put, spotFrame, stall, vol, solid, aboard, pot, doorway, board, gable, side, left, rear, apart, backDoor } = town, // prettier-ignore
    k = zone(),
    { x, z, a } = SHOP.glass,
    f = spotFrame(x, z, a),
    stone = { c: '#e9e2d0', ink: '#8a7d63' }
  put(f, () => {
    k.box(0, 0, -D / 2, W, H, D, { c: EW.white, ink: EW.whiteI })
    k.box(0, 0, -D / 2, W + 0.16, 0.42, D + 0.16, stone)
    gable(k, W, D, H, RISE, { c: EW.slate, tc: EW.slateL, over: 0.34, wall: EW.white, ink: EW.slateI, ink2: EW.whiteI, line: EW.slateI, rows: 8 }) // prettier-ignore
    // stones up its corners
    for (const s of [-1, 1])
      for (let i = 0; i < 8; i++) k.box(s * (W / 2 - (i % 2 ? 0.2 : 0.3)), 0.42 + i * 0.46, 0.02, i % 2 ? 0.44 : 0.64, 0.44, 0.14, { ...stone, w: 0.7, edge: 0 }) // prettier-ignore
    k.ball(0, H + RISE + 0.1, 0.2, 0.2, BRASS)
    k.ball(0, H + RISE + 0.1, -D - 0.2, 0.2, BRASS)
    bigWindow(k)
    sill(k, 2.7)
    doorway(k, 'glass', 0, 1.9, 2.42, { step: 0, frame: '#f2ead6', c: EW.violet, cl: '#a988da', cI: EW.violetI, trim: EW.brass }) // prettier-ignore
    board(k, 0, 3.04, 0.04, 4.5, 0.78, 'Stained Glass', LOOK)
    for (const s of [-1, 1]) lancet(k, s * 2.45, 0.95, 0.62, 1.7, s)
    const flank = (k, at) => {
      for (const u of [1.7, 4.2, 6.7]) lancet(k, at(u), 1, 0.7, 2.2, u > 4 ? 1 : -1)
      for (const u of [0.35, 2.95, 5.45, 8.05]) {
        k.box(at(u), 0, 0.2, 0.5, 2.9, 0.44, { c: EW.white, ink: EW.whiteI, w: 0.85 })
        k.solid([[-0.3, 2.9, 0], [0.3, 2.9, 0], [0.3, 2.9, 0.5], [-0.3, 2.9, 0.5], [-0.3, 3.35, 0], [0.3, 3.35, 0]].map(([p, q, r]) => [p + at(u), q, r]), [[3, 2, 5, 4], [0, 3, 4], [2, 1, 5]], { c: EW.slateL, ink: EW.slateI, w: 0.8 }) // prettier-ignore
      }
    }
    side(k, W / 2, (k) => flank(k, (u) => u))
    apart(() => {
      left(k, W / 2, (k) => flank(k, (u) => -u))
      rear(k, D, (k) => {
        rose(k, 0, 5.5, 1)
        board(k, 0, 3.4, 0.04, 4.3, 0.74, 'Stained Glass', LOOK)
        backDoor(k, 0, 1, 1.9, EW.violet, EW.violetI)
        for (const s of [-1, 1]) lancet(k, s * 2.1, 0.95, 0.7, 1.7, s)
      })
    })
    rack(k, 2.66, 0.56)
  })
  aboard(k, ...f.w(-2.6, 0.95), f.a + 0.25, butterfly)
  pot(k, ...f.w(1.56, 0.3), 'ball')
  pot(k, ...f.w(-1.55, 0.34), 'ball')
  solid(f, -W / 2 - 0.12, W / 2 + 0.12, -D - 0.1, 0.12)
  solid(f, W / 2, W / 2 + 0.42, -D, -0.1)
  solid(f, -W / 2 - 0.42, -W / 2, -D, -0.1)
  solid(f, 2.02, 3.3, 0.26, 0.86)
  vol(f, -W / 2, W / 2, -D, 0, 0, H)
  vol(f, -2.4, 2.4, -D, 0, H, 6)
  vol(f, -1.3, 1.3, -D, 0, 6, 8)
  stall('glass', 'Stained Glass', f, [0, 0.05], [0, 1.6], [-W / 2, W / 2, -D, 0.2, H], {
    over: [
      [-2.7, 2.7, -D - 0.2, 0.3, 5.8, H],
      [-1.6, 1.6, -D - 0.2, 0.3, 7.5, 5.8],
      [-0.6, 0.6, -D - 0.2, 0.3, 8.8, 7.5],
      [2, 3.45, 0.3, 1, 1.7, 0.01],
      [-3.05, -2.15, 0.55, 1.35, 1.2, 0.01],
    ],
    ...{ dw: 1.9, dh: 2.42 },
  })
  out.keepers.glass = f.w(1.9, 1.35)
  out.serve.glass = f.w(1.9, 2.8)
}

/** A flat pane with a line of lead round it. */
const pane = (k, p, z, c, w = 0.9) => {
  k.face(p, z, c)
  k.path(p.map(([x, y]) => [x, y, z + 0.006]), LEAD, w, true) // prettier-ignore
}
function bigWindow(k) {
  const { y, w, side, high } = WIN
  k.push().move(0, y, 0)
  k.push().move(0, -0.16, 0)
  k.slab(pointed(w + 0.28, side + 0.16, high + 0.5), -0.1, 0.16, { c: '#f2ead6', ink: '#8a7d63' })
  k.pop()
  k.face(pointed(w + 0.03, side, high + 0.02), 0.165, LEAD)
  for (const { p, c } of PANES) pane(k, p, 0.172, c)
  // the sun, and a boat on the sea
  k.face(disc(0.36, 16, 0, 2.02), 0.176, '#fff3b8')
  k.path(disc(0.36, 16, 0, 2.02).map((p) => [...p, 0.184]), LEAD, 1, true) // prettier-ignore
  k.path(pointed(w + 0.03, side, high + 0.02).map((p) => [...p, 0.186]), LEAD, 1.5, true) // prettier-ignore
  k.box(0, -0.28, 0.06, w * 2 + 0.7, 0.14, 0.26, { c: '#f2ead6', ink: '#8a7d63' })
  k.pop()
}
/** A narrow pointed window of five panes. */
function lancet(k, x, y, w, h, s) {
  const cols = s > 0 ? [EW.sea, EW.yellow, EW.coral, '#5fb56a'] : [EW.sea, EW.yellow, EW.coral, '#5fb56a'] // prettier-ignore
  k.push().move(x, y, 0)
  k.slab(pointed(w / 2 + 0.12, h * 0.66, h + 0.16, 5).map(([a, b]) => [a, b - 0.08]), -0.02, 0.09, { c: '#f2ead6', ink: '#8a7d63', w: 0.85 }) // prettier-ignore
  k.face(pointed(w / 2, h * 0.64, h, 5), 0.094, '#b79df0')
  for (let i = 0; i < 4; i++) {
    const [a, b] = [(i * h * 0.64) / 4, ((i + 1) * h * 0.64) / 4]
    for (const e of [-1, 1]) pane(k, [[0, a], [(e * w) / 2, a], [(e * w) / 2, b], [0, b]], 0.097 + (e > 0 ? 0.0004 : 0), cols[(i + (e > 0 ? 0 : 1)) % 4], 0.6) // prettier-ignore
  }
  k.path(pointed(w / 2, h * 0.64, h, 5).map((p) => [...p, 0.106]), LEAD, 0.9, true) // prettier-ignore
  k.pop()
}
/** A round window with eight petals. */
function rose(k, x, y, r) {
  k.push().move(x, y, 0)
  k.slab(disc(r + 0.18, 24), -0.04, 0.12, { c: '#f2ead6', ink: '#8a7d63' })
  k.face(disc(r, 24), 0.124, LEAD)
  for (let i = 0; i < 8; i++) {
    const at = (t, d) => [Math.sin(t) * d, Math.cos(t) * d],
      a = (i * Math.PI) / 4
    pane(k, [at(a, 0.28), at(a + 0.39, 0.3), at(a + 0.785, 0.28), at(a + 0.72, r * 0.9), at(a + 0.39, r * 0.97), at(a + 0.06, r * 0.9)], 0.128, [EW.coral, EW.yellow, EW.sea, '#5fb56a'][i % 4]) // prettier-ignore
  }
  k.face(disc(0.26, 12), 0.13, '#fff3b8')
  k.pop()
}
/** Sheets of glass on their edges in a rack. */
function rack(k, x, z) {
  k.push().move(x, 0, z)
  k.box(0, 0, 0, 1.25, 0.16, 0.56, { c: C.wood, ink: C.woodI })
  for (const s of [-1, 1]) k.box(s * 0.58, 0.16, 0, 0.08, 1, 0.5, { c: C.wood, ink: C.woodI, edge: 0 }) // prettier-ignore
  for (const [i, [c, h, w]] of [
    [EW.sea, 1.35, 0.86],
    [EW.yellow, 1.1, 0.72],
    [EW.coral, 0.86, 0.92],
  ].entries()) {
    k.push().move(-0.04 + i * 0.05, 0.16, -0.16 + i * 0.16).rx(-0.1) // prettier-ignore
    k.slab(rrect(w, h, 0.03, 1, 0, h / 2), 0, 0.045, { c, ink: LEAD, w: 0.8 })
    k.face([[-w * 0.34, h * 0.5], [-w * 0.34, h * 0.72], [-w * 0.1, h * 0.94], [0.02, h * 0.94]], 0.05, '#ffffff') // prettier-ignore
    k.pop()
  }
  k.pop()
}
/** Half a butterfly, and the line it will be folded over. */
function butterfly(c, w, h) {
  const m = w * 0.5
  c.lineWidth = w * 0.03
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = '#fffaf0'
  c.setLineDash?.([w * 0.05, w * 0.06])
  c.beginPath()
  c.moveTo(m, h * 0.1)
  c.lineTo(m, h * 0.9)
  c.stroke()
  c.setLineDash?.([])
  const wing = (pts, col) => {
    c.beginPath()
    c.moveTo(m, h * pts[0])
    c.bezierCurveTo(...pts.slice(1).map((v, i) => (i % 2 ? h * v : m + w * v)))
    c.closePath()
    c.fillStyle = col
    c.fill()
    c.stroke()
  }
  // from the middle out and back: where it starts, two handles and where it ends
  wing([0.52, 0.1, -0.06, 0.78, 0.2, 0, 0.52], '#f5a7bd')
  wing([0.5, 0.56, 0.5, 0.3, 1.06, 0, 0.66], '#ffe08a')
  c.beginPath()
  c.moveTo(m, h * 0.3)
  c.quadraticCurveTo(m + w * 0.05, h * 0.16, m + w * 0.16, h * 0.14)
  c.stroke()
}
