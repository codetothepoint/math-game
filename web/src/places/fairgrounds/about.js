import { arch } from '../../drawing/kit.js'
import { C } from '../town/parts.js'
import { finial } from './canvas.js'
import { bunting } from './live.js'
import { atHome } from './answers.js'
import { FAIR } from './parts.js'
// What stands about the fair (specs/design/world-04/fairgrounds/fourfair.md §3): lamps with strings of flags between them, the caravans
// the people of the fair live in, and the signposts.

/** The fair's lamps are taller than a town's, so that the flags hang clear of every head. */
const LAMP = 3.5
/** How low a string of flags hangs, at its middle, that goes so far. */
export const lowest = (far) => LAMP - 0.55 - sag(far) - 0.36
const sag = (far) => Math.min(0.6, far * 0.09)
/** Where they stand. */
export const LAMPS = {
  // round the middle, from north to south by the east
  a: [4.2, -9.6],
  q: [7.6, -13.2],
  b: [7.6, -5.8],
  c: [10.3, 2.9],
  d: [5.6, 9.2],
  e: [-1.3, 10.2],
  g: [-8.4, 7.2],
  // along the lane to the north
  h: [-2.3, -17.6],
  i: [4.2, -17.6],
  // by the river, by Rope and Tailor, and on the lane in the south
  j: [-33, -3.2],
  k: [-33, -9.4],
  l: [12.6, 13.2],
  m: [6.3, 17.4],
  n: [-24.2, 17.4],
  o: [-14.6, 5.9],
  p: [28.1, -10.4],
  r: [-11.9, -22.4],
}
/** Which of them have a string of flags between them. Each has 12. */
export const STRINGS = [['a', 'q'], ['b', 'c'], ['d', 'e'], ['e', 'g'], ['h', 'i'], ['j', 'k'], ['l', 'm']] // prettier-ignore

export function buildAbout(town, places) {
  const { zone, slim } = town,
    k = zone()
  for (const [x, z] of Object.values(LAMPS)) lamp(town, slim, x, z)
  STRINGS.forEach(([a, b], i) => {
    const [p, q] = [LAMPS[a], LAMPS[b]],
      far = Math.hypot(q[0] - p[0], q[1] - p[1])
    bunting(town, [p[0], LAMP - 0.55, p[1]], [q[0], LAMP - 0.55, q[1]], { sag: sag(far), late: i * 1.3 }) // prettier-ignore
  })
  const homes = places.caravans.map((c) => ({ ...caravan(town, k, ...c), stage: !!c[5] }))
  atHome(
    town,
    homes.filter((h) => !h.stage),
  )
  for (const c of places.signposts) signpost(town, k, ...c)
}

function lamp({ out }, k, x, z) {
  const iron = { c: '#3d6a72', ink: C.tealI }
  k.push().move(x, 0, z)
  k.cyl(0, 0, 0, 0.19, 0.13, 0.26, 8, iron)
  k.cyl(0, 0.24, 0, 0.06, 0.05, LAMP - 0.9, 7, iron)
  k.ball(0, LAMP - 0.55, 0, 0.085, { c: FAIR.brass, ink: FAIR.brassI, n: 8, m: 5, w: 0.7 })
  k.cyl(0, LAMP - 0.5, 0, 0.12, 0.21, 0.42, 6, { c: '#ffe9a0', ink: C.tealI, round: false, edge: 0.5 }) // prettier-ignore
  k.cyl(0, LAMP - 0.08, 0, 0.29, 0.04, 0.24, 6, { ...iron, round: false })
  k.pop()
  out.solids.push({ x, z, r: 0.38 })
}

/** Which way the roads go. The arrows can be read from both sides. */
function signpost({ out, paint, word }, k, x, z, arms) {
  k.box(x, 0, z, 0.16, 2.3, 0.16, { c: C.wood, ink: C.woodI })
  k.ball(x, 2.36, z, 0.13, { c: FAIR.brass, ink: FAIR.brassI, n: 8, m: 5 })
  arms.forEach(([text, a], i) => {
    // `a` is the way it points, from east towards north
    k.push().move(x, 1.78 - i * 0.46, z).ry(a) // prettier-ignore
    const p = [[-0.3, -0.2], [1.5, -0.2], [1.78, 0], [1.5, 0.2], [-0.3, 0.2]] // prettier-ignore
    k.slab(p, 0.08, 0.16, { c: FAIR.cream, ink: C.woodI })
    k.slab(p, -0.16, -0.08, { c: FAIR.cream, ink: C.woodI })
    paint(k, 0.62, 0, 0.166, 1.7, 0.36, word(text, '#7a2f1c', 0.86))
    k.push().ry(Math.PI)
    paint(k, -0.62, 0, 0.166, 1.7, 0.36, word(text, '#7a2f1c', 0.86))
    k.pop()
    k.pop()
  })
  out.solids.push({ x, z, r: 0.2 })
}

/** How high a caravan's floor is, how long it is, and how far its ramp comes out. */
export const CARAVAN = { floor: 0.52, long: 3.5, ramp: 3.1 }
/** A curtain in red and white, from u0 to u1, so high from the floor; its folds. */
export function curtain(k, u0, u1, h) {
  const n = Math.max(2, Math.round((u1 - u0) / 0.1)),
    w = (u1 - u0) / n
  for (let i = 0; i < n; i++)
    k.slab([[u0 + i * w, 0.02], [u0 + (i + 1) * w, 0.02], [u0 + (i + 1) * w, h], [u0 + i * w, h]], 0, i % 2 ? 0.035 : 0.06, { c: i % 2 ? '#fff6e0' : FAIR.red, ink: FAIR.redI, w: 0.55, edge: 0 }) // prettier-ignore
}
/** The opening of one that is a stage, and the yellow pelmet over it. */
function opening(k, Y) {
  k.slab([[-0.52, Y + 0.02], [0.52, Y + 0.02], [0.52, Y + 1.66], [-0.52, Y + 1.66]], -0.02, 0.05, { c: '#fffaf0', ink: FAIR.blueI }) // prettier-ignore
  k.face([[-0.43, Y + 0.03], [0.43, Y + 0.03], [0.43, Y + 1.58], [-0.43, Y + 1.58]], 0.056, '#2b2140') // prettier-ignore
  const n = 5,
    w = 1.2 / n
  k.slab([[-0.62, Y + 1.56], [0.62, Y + 1.56], [0.62, Y + 1.74], [-0.62, Y + 1.74]], 0.06, 0.22, { c: FAIR.yellow, ink: FAIR.yellowI, w: 0.8 }) // prettier-ignore
  for (let i = 0; i < n; i++) {
    const u = -0.6 + (i + 0.5) * w
    k.slab([[u - w / 2, Y + 1.58], [u - w / 2, Y + 1.47], [u - w * 0.28, Y + 1.39], [u, Y + 1.36], [u + w * 0.28, Y + 1.39], [u + w / 2, Y + 1.47], [u + w / 2, Y + 1.58]], 0.13, 0.2, { c: i % 2 ? FAIR.cream : FAIR.yellow, ink: FAIR.yellowI, w: 0.6, edge: 0 }) // prettier-ignore
  }
}

/** A home on wheels, with a round roof, a door at its end with a ramp up to it, a window on each side and a chimney. */
function caravan(town, k, x, z, a, [body, dark, ink], [roof, roofI], stage) {
  const { put, spotFrame, solid, vol, win, side, left, rear, apart, flowers } = town,
    f = spotFrame(x, z, a),
    [W, D, Y, H] = [1.05, CARAVAN.long, CARAVAN.floor, 1.75],
    trim = { c: FAIR.brass, ink: FAIR.brassI, w: 0.75 },
    pane = { f: '#fffaf0', ink, bars: 0 }
  put(f, () => {
    // four wheels with spokes, the back ones bigger
    for (const [v, r] of [[-0.75, 0.42], [-D + 0.75, 0.52]]) for (const s of [-1, 1]) wheel(k, s * (W - 0.02), v, r, s) // prettier-ignore
    k.box(0, Y - 0.18, -D / 2, W * 2 - 0.35, 0.2, D - 0.2, { c: C.woodD, ink: C.woodI })
    // its walls lean out a little on the way up
    const wall = [[-W, Y], [W, Y], [W + 0.14, Y + H], [-W - 0.14, Y + H]] // prettier-ignore
    k.slab(wall, -D, 0, { c: body, ink })
    const bow = (w, y, h) => Array.from({ length: 11 }, (_, i) => [-Math.cos((i / 10) * Math.PI) * w, y + Math.sin((i / 10) * Math.PI) * h]) // prettier-ignore
    k.slab(bow(W + 0.12, Y + H - 0.02, 0.55), -D, 0, { c: body, ink })
    const top = [...bow(W + 0.34, Y + H - 0.02, 0.78), ...bow(W + 0.2, Y + H - 0.04, 0.6).reverse()]
    // the roof, as a round shell over it, in pieces
    for (let i = 0; i < 10; i++) {
      const p = [top[i], top[i + 1], top[20 - i], top[21 - i]]
      k.slab(p, -D - 0.28, 0.42, { c: roof, ink: roofI, edge: 0, flat: 1 })
    }
    k.solid(
      [...bow(W + 0.34, Y + H - 0.02, 0.78).map(([u, y]) => [u, y, 0.42]), ...bow(W + 0.34, Y + H - 0.02, 0.78).map(([u, y]) => [u, y, -D - 0.28])], // prettier-ignore
      [Array.from({ length: 11 }, (_, i) => 10 - i), Array.from({ length: 11 }, (_, i) => 11 + i), ...Array.from({ length: 10 }, (_, i) => [i, i + 1, i + 12, i + 11]), [10, 0, 11, 21]], // prettier-ignore
      { shell: 1, ink: roofI, c: roof },
    )
    for (const v of [-0.55, -1.45, -2.35, -3.25]) k.path(bow(W + 0.345, Y + H - 0.015, 0.785).map(([u, y]) => [u, y, v]), roofI, 0.45) // prettier-ignore
    // its door and what is round it
    if (stage) opening(k, Y)
    else {
      k.slab(arch(0.94, 1.68, 9, 0, Y + 0.02), -0.02, 0.06, { c: '#fffaf0', ink })
      k.slab(arch(0.74, 1.54, 9, 0, Y + 0.04), 0.04, 0.1, { c: dark, ink })
      k.face(arch(0.42, 0.5, 8, 0, Y + 0.86), 0.104, C.glass)
      k.ball(0.26, Y + 0.72, 0.13, 0.045, trim)
    }
    for (const s of [-1, 1]) k.box(s * (W + 0.02), Y, 0.02, 0.1, H, 0.1, { ...trim, edge: 0 })
    // a long ramp comes down from it
    k.solid([[-0.55, Y, 0.06], [0.55, Y, 0.06], [0.55, 0, 3.1], [-0.55, 0, 3.1], [-0.55, Y - 0.08, 0.06], [0.55, Y - 0.08, 0.06], [0.55, -0.02, 3], [-0.55, -0.02, 3]], [[3, 2, 1, 0], [4, 5, 6, 7], [0, 4, 7, 3], [1, 2, 6, 5]], { c: C.woodL, ink: C.woodI, w: 0.8 }) // prettier-ignore
    for (let i = 1; i < 9; i++) k.seg([-0.55, Y * (1 - i / 9) + 0.006, 0.06 + (i * 3.04) / 9], [0.55, Y * (1 - i / 9) + 0.006, 0.06 + (i * 3.04) / 9], '#b5824a', 0.5) // prettier-ignore
    for (const s of [-1, 1]) k.box(s * 0.36, 0, 1.1, 0.08, Y * 0.62, 0.08, { c: C.wood, ink: C.woodI, w: 0.6, edge: 0 }) // prettier-ignore
    const flank = (k) => {
      win(k, 0, Y + 0.62, 0.74, 0.66, { ...pane, shut: dark, shutI: ink, box: FAIR.brass })
      for (const u of [-1.25, 1.25]) k.slab([[u - 0.26, Y + 0.3], [u + 0.26, Y + 0.3], [u + 0.26, Y + 1.4], [u - 0.26, Y + 1.4]], 0, 0.03, { c: dark, ink, w: 0.6 }) // prettier-ignore
    }
    side(k, W + 0.08, (k) => {
      k.push().move(D / 2, 0, 0)
      flank(k)
      k.pop()
    })
    apart(() => {
      left(k, W + 0.08, (k) => {
        k.push().move(-D / 2, 0, 0)
        flank(k)
        k.pop()
      })
      rear(k, D, (k) => {
        if (!stage) return win(k, 0, Y + 0.56, 0.9, 0.76, { ...pane, box: FAIR.brass })
        // a way in at the back as well, always with its curtain drawn
        opening(k, Y)
        k.push().move(0, Y, 0.06)
        curtain(k, -0.43, 0.43, 1.56)
        k.pop()
      })
    })
    k.cyl(0.6, Y + H + 0.3, -2.5, 0.09, 0.09, 0.7, 8, { c: '#5f7480', ink: '#26333c' })
    k.cyl(0.6, Y + H + 0.98, -2.5, 0.17, 0.04, 0.16, 8, { c: '#5f7480', ink: '#26333c', rim: 0 })
    finial(k, 0, Y + H + 0.82, 0.3, 0.55)
    // a pot of flowers each side of the ramp
    for (const s of [-1, 1]) {
      k.box(s * 1.25, 0, 0.75, 0.5, 0.26, 0.34, { c: C.wood, ink: C.woodI, tc: FAIR.soil })
      flowers(k, s * 1.25 - 0.22, s * 1.25 + 0.22, 0.3, 0.75, 4)
    }
  })
  solid(f, -W - 0.36, W + 0.36, -D - 0.1, 0.2)
  solid(f, -0.62, 0.62, 0.1, 3.15)
  for (const s of [-1, 1]) solid(f, s * 1.25 - 0.3, s * 1.25 + 0.3, 0.54, 0.96)
  vol(f, -W - 0.2, W + 0.2, -D, 0, Y, Y + H + 0.7)
  // where its door's window and its chimney are, and how big it is
  return { f, door: [Y + 1.08, 0.112], pipe: [0.6, Y + H + 1.14, -2.5], wide: W + 0.2, long: D, high: Y + H + 0.7 } // prettier-ignore
}
function wheel(k, x, z, r, s) {
  const red = { c: FAIR.red, ink: FAIR.redI, w: 0.7 }
  k.push().move(x + s * 0.06, r, z).ry((s * Math.PI) / 2) // prettier-ignore
  const n = 14
  for (let i = 0; i < n; i++) {
    const at = (j, d) => [Math.cos((j / n) * 6.28319) * d, Math.sin((j / n) * 6.28319) * d]
    k.slab([at(i, r - 0.09), at(i, r), at(i + 1, r), at(i + 1, r - 0.09)], -0.04, 0.04, { ...red, edge: 0 }) // prettier-ignore
  }
  for (let i = 0; i < 8; i++) k.rod([0, 0, 0], [Math.cos(i * 0.7854) * (r - 0.08), Math.sin(i * 0.7854) * (r - 0.08), 0], 0.024, 4, { c: FAIR.yellow, ink: FAIR.yellowI, w: 0.5 }) // prettier-ignore
  k.ball(0, 0, 0.03, 0.08, { c: FAIR.brass, ink: FAIR.brassI, n: 8, m: 5, w: 0.6 })
  k.pop()
}
