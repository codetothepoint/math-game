import { rrect } from '../../drawing/kit.js'
import { C, makeParts } from '../town/parts.js'
import { buildBarn } from './barn.js'
import { buildClockTower } from './clock-tower.js'
import { buildFestival } from './festival.js'
import { buildGarden } from './garden.js'
import { buildGround } from './ground.js'
import { leaping } from './days.js'
import { GRID, SPOTS, blocked, height } from './land.js'
import { buildLanding } from './landing.js'
import { buildPaddock } from './paddock.js'
import { WHEEL } from './parts.js'
import { buildSieve } from './sieve.js'
import { buildTownHall } from './town-hall.js'
// Evenwheel (its id is cogsworth): the ring of four cogs, the four stalls round it, and what grows and stands between
// (specs/design/world-04/cogsworth/evenwheel.md §3). Each stall has a file of its own.

/** Trees, pines and bushes, where they hide neither a front nor a cog from the usual view: [x, z, size]. */
const TREES = [
    ...[[-22.4, -25, 1.2], [-9.4, -26, 1.15], [1.6, -26, 1.2], [15.6, -28, 1.1], [-23.4, -13.4, 1]], // prettier-ignore
    ...[[-27.6, -1.4, 1.1], [-4.2, 19.6, 1.05], [9.6, 21.4, 1.1], [24.8, 20.6, 1.1], [12.6, 26.6, 1.15]], // prettier-ignore
    ...[[-1.6, 27, 1.15], [23.6, 28, 1.1], [-34, -21.6, 1.2], [29.4, -28, 1.15], [27, -17.4, 1.05]], // prettier-ignore
    ...[[-35.6, -3, 1.1], [-9.4, 26.4, 1.1], [16.6, -22.4, 1]], // prettier-ignore
  ],
  PINES = [[-26.4, -27.6, 1.3], [-15, -29.4, 1.25], [6.4, -29.6, 1.3], [-30, -9.6, 1.15], [33.4, -27, 1.2], [29.6, 25.8, 1.2], [-37, 9.6, 1.2]], // prettier-ignore
  BUSHES = [
    ...[[-22, -11.4, '#7fa8ea'], [-7.2, -23, '#ffffff'], [3.4, -20.4, '#ff8fa8'], [16.6, -20, null]], // prettier-ignore
    ...[[-19.4, -0.8, '#ffffff'], [17.2, -3.4, '#ffd45e'], [-1.2, 14.6, '#ff8fa8'], [13.6, 12.2, '#ffffff']], // prettier-ignore
    ...[[-24.6, -3, '#ffd45e'], [20.8, 18.6, '#b79df0'], [-10.4, 18.4, null], [30.6, 18.4, '#ffffff']], // prettier-ignore
    ...[[31.8, 3.4, '#ff8fa8'], [-28.4, 12.8, '#ffd45e'], [2.4, 16.8, null]], // prettier-ignore
  ],
  LAMPS = [
    ...[[-18.8, -16], [5, -14.7], [17.4, -6], [12.5, 3.4], [-13.2, 3.6], [-20.4, -8.9]], // prettier-ignore
    ...[[12, 16.2], [21.4, 16.9], [29.4, 17], [23.4, -19], [-1.4, 11.6]], // prettier-ignore
  ],
  BENCHES = [[-19.6, -13.2, 1.1], [-0.6, 13.2, Math.PI], [15.6, -0.4, -1.35], [26.4, 17.4, Math.PI - 0.1]] // prettier-ignore

export function buildTown(R) {
  const parts = makeParts(R, height),
    { out, slim, zone, cottage, tree, pine, bush, lamp, bench } = parts,
    town = { ...parts }
  buildGround(town)
  buildClockTower(town)
  buildTownHall(town)
  buildGarden(town)
  buildBarn(town)
  buildPaddock(town)
  buildSieve(town)
  buildFestival(town)
  buildLanding(town)

  /* ---- homes, not stalls ---- */
  const k = zone()
  cottage(-31, -14.4, 0.6, '#ffd9a8', '#7a4a1c', '#5b9fc9', '#1f4a6b')
  cottage(4, 25.6, -0.2, '#fff1d2', C.stoneL, '#4fb0a6', C.tealI)
  cottage(28.6, -22, -0.45, '#bfe0f2', '#2f5f80', '#e0a33a', C.yellowI)
  cottage(18.2, 26, 0.3, '#f6c3c9', '#7a2c44', '#7f8fc9', '#2c3668')

  /* ---- what grows and stands between ---- */
  for (const at of TREES) tree(k, ...at)
  for (const at of PINES) pine(k, ...at)
  for (const [x, z, c] of BUSHES) bush(k, x, z, 1.1, c)
  for (const at of LAMPS) lamp(slim, ...at)
  for (const at of BENCHES) bench(...at)
  flowerCart(k, town, 1.6, -15.4, 0.5)
  hives(k, town, 9.2, 17.6)
  signpost(k, town, -21.6, -4.2, [['Octus Valley', Math.PI + 0.1]]) // prettier-ignore
  signpost(k, town, 18.2, -17.8, [['Fourfair', Math.PI / 2 - 0.2]]) // prettier-ignore
  hens(town)
  out.moving.push(leaping)

  parts.build()
  parts.signs()
  return Object.assign(out, {
    height,
    blocked,
    steps: () => false, // there are none
    grid: GRID,
    /** Where someone new to the town starts: on the garden's cog, with the middle of the ring before them. */
    start: [5.3, 1.9],
    standing: ['clock', 'hall', 'garden', 'barn'],
    /** Where small games go (evenwheel.md §6). */
    places: SPOTS,
    /** Where people stop on the way somewhere: all in the open. */
    spots: [
      ...[[-8.6, -7.8], [-4.4, -1.2], [-15.8, -5.4], [-14.4, -12.3], [-3.4, -12.4], [10.8, -12.1]], // prettier-ignore
      ...[[2.4, -2.7], [12.2, -3], [8.8, 3], [2.4, 10.6], [-3.4, 9.6], [-10, 9.4], [-8.8, 3]], // prettier-ignore
      ...[[-22, -7], [19.8, -15.6], [16.4, 15.4], [27, 15.2], [22.6, 7.8], [-18.6, 14.2]], // prettier-ignore
      ...[[-1.2, -15.2], [18.6, -9.2], [27.4, -0.4], [-6, 23], [11.4, 14.4]], // prettier-ignore
    ],
  })
}

/** A cart of cut flowers, for the festival. */
function flowerCart(k, { flowers, out }, x, z, a) {
  k.push().move(x, 0, z).ry(a)
  const wood = { c: '#5fae5a', ink: '#1f4a26' }
  k.box(0, 0.42, 0, 1.5, 0.36, 0.86, { ...wood, tc: WHEEL.soil })
  for (const s of [-1, 1]) {
    k.push().move(-0.2, 0.34, s * 0.5)
    k.push().rx(Math.PI / 2)
    k.cyl(0, -0.05, 0, 0.34, 0.34, 0.1, 16, { c: WHEEL.brass, ink: WHEEL.brassI })
    k.cyl(0, -0.07, 0, 0.09, 0.09, 0.14, 8, { c: '#fffaf0', ink: WHEEL.brassI, w: 0.6 })
    k.pop()
    k.pop()
    k.rod([0.6, 0.6, s * 0.3], [1.3, 0.72, s * 0.3], 0.035, 5, { c: C.wood, ink: C.woodI, w: 0.7 })
    k.box(0.6, 0, s * 0.3, 0.08, 0.44, 0.08, { c: C.wood, ink: C.woodI, w: 0.7 })
  }
  const rows = [['#e0564a', '#ff8fa8'], ['#ffd45e', '#ffffff'], ['#7fa8ea', '#b79df0']] // prettier-ignore
  rows.forEach((c, i) => flowers(k, -0.68, 0.68, 0.84, -0.27 + i * 0.27, 8, c))
  k.pop()
  out.solids.push({ x, z, w: 0.84, d: 0.6, a })
}
/** Three straw hives on a bench. Their cells have six sides, which is the best there is. */
function hives(k, { out }, x, z) {
  k.push().move(x, 0, z).ry(0.5)
  k.box(0, 0.24, 0, 2.3, 0.1, 0.7, { c: C.woodL, ink: C.woodI })
  for (const u of [-0.95, 0.95]) k.box(u, 0, 0, 0.1, 0.24, 0.6, { c: C.wood, ink: C.woodI })
  for (const u of [-0.74, 0, 0.74]) {
    k.lathe(u, 0.34, 0, [[0.29, 0], [0.31, 0.12], [0.3, 0.26], [0.25, 0.4], [0.15, 0.52], [0.04, 0.58]], 14, { c: '#f0c95e', ink: '#8a5c17', bands: ['#e8bf5e', '#f8dc8c', '#e8bf5e', '#f8dc8c', '#e8bf5e'] }) // prettier-ignore
    k.slab(rrect(0.14, 0.12, 0.04, 2, u, 0.42), 0.27, 0.32, {
      c: '#5a3518',
      ink: '#5a3518',
      w: 0.4,
    })
  }
  k.pop()
  out.solids.push({ x, z, w: 1.2, d: 0.42, a: 0.5 })
}
/** Which way the roads go. The arrows can be read from both sides. */
function signpost(k, { out, paint, word }, x, z, arms) {
  k.box(x, 0, z, 0.16, 2.3, 0.16, { c: C.wood, ink: C.woodI })
  k.ball(x, 2.36, z, 0.13, { c: WHEEL.brass, ink: WHEEL.brassI, n: 8, m: 5 })
  arms.forEach(([text, a], i) => {
    // `a` is the way it points, from east towards north
    k.push().move(x, 1.78 - i * 0.46, z).ry(a) // prettier-ignore
    const p = [[-0.3, -0.2], [1.5, -0.2], [1.78, 0], [1.5, 0.2], [-0.3, 0.2]] // prettier-ignore
    k.slab(p, 0.08, 0.16, { c: WHEEL.cream, ink: C.woodI })
    k.slab(p, -0.16, -0.08, { c: WHEEL.cream, ink: C.woodI })
    paint(k, 0.62, 0, 0.166, 1.7, 0.36, word(text, '#7a2f1c', 0.86))
    k.push().ry(Math.PI)
    paint(k, -0.62, 0, 0.166, 1.7, 0.36, word(text, '#7a2f1c', 0.86))
    k.pop()
    k.pop()
  })
  out.solids.push({ x, z, r: 0.2 })
}

/** Hens by the barn, who peck and look up. */
function hens({ add, out }) {
  for (const [x, z, a, c] of [
    [-13, 10.9, 0.6, '#fffaf0'],
    [-14.3, 12.2, 2.4, '#c98a4a'],
    [-12, 12.3, -1.2, '#fffaf0'],
  ]) {
    const ink = '#5a3a2a',
      body = add((k) => {
        for (const s of [-1, 1]) k.seg([s * 0.06, 0, 0], [s * 0.06, 0.16, 0], '#e08a2a', 1)
        k.ball(0, 0.27, 0, 0.18, { c, ink, n: 10, m: 6, sz: 1.25, w: 0.8 })
        k.solid([[-0.05, 0.3, -0.16], [0.05, 0.3, -0.16], [0, 0.52, -0.34], [0, 0.26, -0.26]], [[0, 1, 2], [0, 3, 1], [1, 3, 2], [3, 0, 2]], { c, ink, w: 0.8 }) // prettier-ignore
      }),
      head = add((k) => {
        k.rod([0, 0, 0], [0, 0.17, 0.07], 0.075, 8, { c, ink, r1: 0.06, w: 0.7 })
        k.ball(0, 0.21, 0.08, 0.085, { c, ink, n: 8, m: 6, w: 0.7 })
        k.ball(0, 0.31, 0.07, 0.05, { c: '#e0564a', ink: '#6b1a14', n: 6, m: 4, sz: 1.5, w: 0.5 })
        k.rod([0, 0.2, 0.15], [0, 0.18, 0.23], 0.03, 5, { c: '#ff9a3d', ink, r1: 0.005, w: 0.5 })
        for (const s of [-1, 1]) k.ball(s * 0.07, 0.23, 0.11, 0.017, { c: '#231512', ink, n: 5, m: 3, w: 0.2 }) // prettier-ignore
      })
    out.root.remove(head)
    head.position.set(0, 0.34, 0.13)
    body.add(head)
    body.position.set(x, 0, z)
    body.rotation.y = a
    out.solids.push({ x, z, r: 0.3 })
    out.moving.push((t) => {
      const w = Math.sin(t * 0.9 + x * 7)
      head.rotation.x = w > 0.2 ? 1.5 + Math.abs(Math.sin(t * 8)) * 0.35 : 0
      head.rotation.y = w > 0.2 ? 0 : Math.sin(t * 2.3 + z) * 0.5
    })
  }
}
