import { rrect } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { SHOP } from './land.js'
import { BRASS, EW, chalk, sill } from './parts.js'
// The Lighthouse (specs/design/world-04/compass-point/eulerwick.md §3, §4): white with coral bands, eight of them, and eight windows an
// eighth of a turn apart; a brass gallery, and a lamp that turns. The keeper's low house is joined to it.

/** Its middle behind its door, how wide it is at the foot and at the top, and how high its bands begin and each of them is. */
export const TOWER = { v: -3.35, r0: 2.95, r1: 1.86, y0: 0.55, band: 1.28, bands: 8, windows: 8 }
const TOP = TOWER.y0 + TOWER.band * TOWER.bands,
  LOOK = { rim: EW.coral, ink: EW.coralI, c: EW.cream, t: '#a53518' },
  N = 24
/** How wide it is, so high: it draws in a little faster at the foot. */
const wide = (y) => {
  const t = Math.max(0, Math.min(1, (y - TOWER.y0) / (TOP - TOWER.y0)))
  return TOWER.r0 + (TOWER.r1 - TOWER.r0) * (1.35 * t - 0.35 * t * t)
}

export function buildLighthouse(town) {
  const { out, zone, put, spotFrame, stall, vol, solid, round, aboard, pot, doorway, board, gable } = town, // prettier-ignore
    k = zone(),
    { x, z, a } = SHOP.light,
    f = spotFrame(x, z, a)
  put(f, () => {
    k.push().move(0, 0, TOWER.v)
    k.cyl(0, 0, 0, TOWER.r0 + 0.3, TOWER.r0 + 0.14, TOWER.y0, N, { c: '#e9e2d0', ink: '#8a7d63' })
    for (let i = 0; i < TOWER.bands; i++) {
      const y = TOWER.y0 + i * TOWER.band
      k.cyl(0, y, 0, wide(y), wide(y + TOWER.band), TOWER.band, N, { c: i % 2 ? EW.coral : EW.white, ink: EW.coralI, rim: 0 }) // prettier-ignore
      k.path(Array.from({ length: N }, (_, j) => [Math.sin((j / N) * 6.28319) * wide(y), y, Math.cos((j / N) * 6.28319) * wide(y)]), EW.coralI, 0.6, true) // prettier-ignore
    }
    windows(k)
    gallery(k)
    k.pop()
    // a porch with a small roof of its own before the door
    k.box(0, 0, -0.75, 3.5, 3.5, 1.5, { c: EW.white, ink: EW.whiteI })
    for (const s of [-1, 1]) k.box(s * 1.66, 0, -0.03, 0.34, 3.5, 0.18, { c: EW.coral, ink: EW.coralI, w: 0.8 }) // prettier-ignore
    gable(k, 3.5, 1.5, 3.5, 1.05, { c: EW.slate, tc: EW.slateL, over: 0.28, wall: EW.white, ink: EW.slateI, ink2: EW.whiteI, line: EW.slateI, rows: 4 }) // prettier-ignore
    sill(k, 2.7)
    doorway(k, 'light', 0, 1.9, 2.4, { step: 0, frame: '#f2ead6', c: EW.sea, cl: '#7cc3e2', cI: EW.seaI, trim: EW.cream, in: '#5b2f1e' }) // prettier-ignore
    board(k, 0, 3.16, 0.03, 3.9, 0.82, 'Lighthouse', LOOK)
    k.ball(0, 4.66, -0.03, 0.13, BRASS)
    for (const s of [-1, 1]) lantern(k, s * 1.5, 2.2, 0.1)
    house(town, k)
    // on its back, its name once more, for whoever has turned the view
    k.push().move(0, 0, TOWER.v).ry(Math.PI).move(0, 0, TOWER.r0 + 0.1) // prettier-ignore
    k.box(0, 0, -0.5, 3.3, 2.6, 1.1, { c: EW.white, ink: EW.whiteI })
    k.box(0, 2.6, -0.5, 3.6, 0.16, 1.3, { c: EW.slate, tc: EW.slateL, ink: EW.slateI })
    board(k, 0, 1.9, 0.05, 3.1, 0.66, 'Lighthouse', LOOK)
    for (const s of [-1, 1]) k.slab(rrect(0.66, 0.8, 0.05, 2, s * 0.8, 0.8), 0.04, 0.1, { c: C.glass, ink: EW.coralI }) // prettier-ignore
    k.pop()
  })
  aboard(k, ...f.w(-2.5, 0.75), f.a + 0.2, chalk(['1/4 turn', '= 90°']))
  pot(k, ...f.w(2.2, 0.3), 'flowers')
  pot(k, ...f.w(-2, -0.35), 'ball')
  lamp(town, f)

  round(f, 0, TOWER.v, TOWER.r0 + 0.24)
  solid(f, -1.8, 1.8, -1.6, 0.1)
  solid(f, -1.7, 1.7, TOWER.v * 2 - 0.7, TOWER.v)
  solid(f, 2.9, 9.06, -6.5, -1.3)
  for (const [y0, y1, r] of [
    [0, 4.5, 2.5],
    [4.5, 8, 2],
    [8, 11, 1.7],
    [11, 14, 1.5],
  ])
    vol(f, -r, r, TOWER.v - r, TOWER.v + r, y0, y1)
  vol(f, 3, 9, -6.4, -1.4, 0, 3.2)
  vol(f, 3, 9, -4.9, -2.9, 3.2, 4.4)
  const box = (r, y0, y1) => [-r, r, TOWER.v - r, TOWER.v + r, y1, y0]
  stall('light', 'Lighthouse', f, [0, 0.05], [0, 1.6], [-1.9, 1.9, -1.6, 0.25, 4.5], {
    over: [
      box(2.9, 0, 4),
      box(2.4, 4, 8),
      box(2, 8, 10.6),
      box(2.5, 10.6, 11.8),
      box(1.7, 11.8, 14.6),
      [2.9, 9.2, -6.6, -1.2, 2.9, 0.01],
      [2.9, 9.2, -5.3, -2.5, 4.4, 2.9],
      [-2.95, -2.05, 0.35, 1.15, 1.2, 0.01],
    ],
    ...{ dw: 1.9, dh: 2.4 },
  })
  out.keepers.light = f.w(1.75, 1)
  out.serve.light = f.w(1.8, 2.75)
}

/** Eight of them, an eighth of a turn apart, by turns in one band and in another: both halves of it are the same. */
function windows(k) {
  for (let i = 0; i < TOWER.windows; i++) {
    const y = TOWER.y0 + TOWER.band * (i % 2 ? 4 : 6) + 0.18,
      r = wide(y + 0.45)
    k.push().ry((i * Math.PI) / 4).move(0, y, r - 0.06) // prettier-ignore
    const arched = (w, h) => {
      const p = [[-w / 2, 0], [w / 2, 0]] // prettier-ignore
      for (let j = 0; j <= 7; j++) p.push([Math.cos((j / 7) * Math.PI) * (w / 2), h - w / 2 + Math.sin((j / 7) * Math.PI) * (w / 2)]) // prettier-ignore
      return p
    }
    k.slab(arched(0.78, 1.02), -0.1, 0.1, { c: '#f2ead6', ink: EW.coralI, w: 0.8 })
    k.push().move(0, 0.1, 0)
    k.face(arched(0.52, 0.8), 0.104, '#35566e')
    k.face([[-0.2, 0.2], [-0.2, 0.44], [0.06, 0.68], [0.18, 0.6]], 0.107, '#8fc7e0') // prettier-ignore
    k.seg([0, 0, 0.11], [0, 0.8, 0.11], '#f2ead6', 1)
    k.pop()
    k.box(0, -0.08, 0.08, 0.94, 0.1, 0.26, { c: '#f2ead6', ink: EW.coralI, w: 0.7, edge: 0 })
    k.pop()
  }
}

/** The gallery with its rail, the lamp's room with eight brass bars, and the roof. */
function gallery(k) {
  const y = TOP,
    out = 2.55
  k.lathe(0, y - 0.45, 0, [[wide(y) - 0.05, 0], [2.05, 0.2], [2.45, 0.46]], N, { c: EW.cream, ink: EW.coralI }) // prettier-ignore
  k.cyl(0, y, 0, out, out, 0.2, N, { c: EW.slate, tc: EW.slateL, ink: EW.slateI })
  for (let i = 0; i < 16; i++) {
    const t = (i / 16) * 6.28319,
      u = ((i + 1) / 16) * 6.28319,
      [p, q] = [t, u].map((v) => [Math.sin(v) * (out - 0.14), Math.cos(v) * (out - 0.14)])
    k.cyl(p[0], y + 0.2, p[1], 0.045, 0.045, 0.78, 5, { ...BRASS, w: 0.6, rim: 0 })
    for (const h of [0.58, 0.98]) k.rod([p[0], y + h, p[1]], [q[0], y + h, q[1]], h > 0.9 ? 0.06 : 0.035, 5, { ...BRASS, w: 0.6 }) // prettier-ignore
  }
  k.cyl(0, y + 0.2, 0, 1.5, 1.5, 0.5, 16, { c: EW.white, ink: EW.coralI })
  k.cyl(0, y + 0.7, 0, 1.58, 1.58, 0.1, 16, BRASS)
  // what is behind the lamp: pale glass on the far side only, so that it can be seen turning
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * 6.28319
    k.cyl(Math.sin(t) * 1.4, y + 0.8, Math.cos(t) * 1.4, 0.055, 0.055, 1.5, 5, { ...BRASS, w: 0.6, rim: 0 }) // prettier-ignore
  }
  k.cyl(0, y + 2.3, 0, 1.58, 1.58, 0.12, 16, BRASS)
  k.lathe(0, y + 2.42, 0, [[1.78, 0], [1.66, 0.16], [1.3, 0.62], [0.72, 1.02], [0.26, 1.2], [0.2, 1.42]], 20, { c: EW.coral, ink: EW.coralI }) // prettier-ignore
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) / 8) * 6.28319
    k.path([[1.68, 0.16], [1.32, 0.63], [0.74, 1.03], [0.27, 1.21]].map(([r, h]) => [Math.sin(t) * r, y + 2.43 + h, Math.cos(t) * r]), EW.coralI, 0.5) // prettier-ignore
  }
  k.ball(0, y + 4, 0, 0.24, BRASS)
  k.rod([0, y + 4.1, 0], [0, y + 4.72, 0], 0.03, 5, { ...BRASS, w: 0.6 })
}

/** The lamp itself: a round lens, bright on two sides and dark between, so that its turning shows. */
function lamp({ live }, f) {
  const [x, z] = f.w(0, TOWER.v),
    hold = live.hold(x, TOP + 0.82, z, f.a),
    lens = live.add((k) => {
      k.cyl(0, 0, 0, 0.62, 0.62, 0.16, 16, BRASS)
      k.cyl(0, 1.3, 0, 0.62, 0.62, 0.14, 16, BRASS)
      const cols = ['#fff8cf', '#ffe98a', '#e0a33a', '#8f6420', '#e0a33a', '#ffe98a'],
        n = 24
      for (let j = 0; j < 4; j++)
        k.lathe(0, 0.16 + j * 0.285, 0, [[0.74, 0], [0.84, 0.14], [0.74, 0.285]], n, { c: '#ffe98a', wedges: Array.from({ length: n }, (_, i) => cols[Math.floor(((i + 2) % 12) / 2)]), ink: EW.brassI, w: 0.6, smooth: 0 }) // prettier-ignore
    }, hold)
  live.moves((t) => {
    lens.rotation.y = t * 0.55
  })
}

function lantern(k, x, y, z) {
  k.rod([x, y + 0.34, z - 0.06], [x, y + 0.34, z + 0.24], 0.03, 5, { ...BRASS, w: 0.5 })
  k.cyl(x, y - 0.06, z + 0.2, 0.1, 0.13, 0.28, 6, { c: '#ffe9a0', ink: EW.brassI, round: false, edge: 0.5, w: 0.7 }) // prettier-ignore
  k.cyl(x, y + 0.22, z + 0.2, 0.17, 0.03, 0.12, 6, { ...BRASS, round: false, w: 0.7 })
}

/** The keeper's house: low and white, slate on its roof, and oilskins on a hook. */
function house(town, k) {
  const { gable, win, side, rear, apart, backDoor } = town,
    [x0, x1, z0, z1, H] = [2.4, 9, -6.4, -1.4, 2.5],
    [w, d] = [x1 - x0, z1 - z0]
  k.push().move((x0 + x1) / 2, 0, z1)
  k.box(0, 0, -d / 2, w, H, d, { c: EW.white, ink: EW.whiteI })
  k.box(0, 0, -d / 2, w + 0.1, 0.3, d + 0.1, { c: '#e9e2d0', ink: '#8a7d63' })
  k.push().move(w / 2, 0, -d / 2).ry(Math.PI / 2) // prettier-ignore
  gable(k, d, w, H, 1.75, { c: EW.slate, tc: EW.slateL, over: 0.3, wall: EW.white, ink: EW.slateI, ink2: EW.whiteI, line: EW.slateI, rows: 5 }) // prettier-ignore
  k.pop()
  k.box(1.7, 3.2, -d / 2 - 0.5, 0.62, 1.5, 0.62, { c: EW.white, ink: EW.whiteI })
  k.box(1.7, 4.7, -d / 2 - 0.5, 0.78, 0.16, 0.78, { c: EW.coral, ink: EW.coralI })
  for (const u of [-1.35, 1.5]) win(k, u + 0.15, 0.95, 0.95, 0.95, { f: '#f2ead6', ink: EW.coralI, shut: EW.coral, shutI: EW.coralI, box: EW.sea, fl: ['#ffffff', EW.yellow, EW.pink] }) // prettier-ignore
  side(k, w / 2, (k) => win(k, d / 2, 0.95, 1, 0.95, { f: '#f2ead6', ink: EW.coralI, shut: EW.coral, shutI: EW.coralI })) // prettier-ignore
  apart(() =>
    rear(k, d, (k) => {
      win(k, 1.2, 0.95, 1, 0.95, { f: '#f2ead6', ink: EW.coralI })
      backDoor(k, -1.3, 0.9, 1.75, EW.sea, EW.seaI)
    }),
  )
  k.pop()
}
