import { rrect } from '../../drawing/kit.js'
import { chairs, SIDES } from '../../town-games/party-tables/tables.ts'
import { C } from '../town/parts.js'
import { COG } from './land.js'
import { BAND, WHEEL } from './parts.js'
// The harvest festival that the Hall plans: six tables on its lawn, and the flagpole in the middle of its cog
// (specs/design/world-04/cogsworth/evenwheel.md §3, §4).

/** How wide a table is with its cloth: so far apart, two of them stand side to side. */
const WIDE = 1.12
/** Five tables pushed together, by where each is in their two rows, and one that stands apart. It would fit in the gap they leave. */
export const PUSHED = [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1]] // prettier-ignore
export const GAP = [2, 1]
export const spotOf = ([i, j]) => ({ x: 23.4 + i * WIDE, z: -11.8 + j * WIDE })
export const TABLES = [...PUSHED.map(spotOf), { x: 28.2, z: -9.6 }]
/** So far along its side a chair is moved that would stand in another one, in the corner between two tables. */
const ASIDE = 0.28
/** A chair at every side of a table where no other table stands, as up close: which side, how far along it, where it is, which way it faces. */
const seats = (cells, spots) =>
  chairs(cells).map(({ table, side, along }) => {
    const [[u, v], [p, q], { x, z }] = [SIDES[side], SIDES[(side + 1) % 4], spots[table]],
      [du, dv] = [p * along * ASIDE, q * along * ASIDE]
    return {
      table,
      u,
      v,
      du,
      dv,
      x: x + u * 0.88 + du,
      z: z + v * 0.88 + dv,
      a: Math.atan2(-u, -v),
    }
  })
const FIVE = seats(PUSHED, TABLES)
/** For each table. */
export const CHAIRS = [
  ...PUSHED.map((_, i) => FIVE.filter((c) => c.table === i)),
  seats([[0, 0]], TABLES.slice(5)),
]
/** Where strings of bunting are tied round the lawn. */
const POSTS = [[22.1, -13.9], [26, -14.2], [30.6, -13.8], [31.4, -9.2]] // prettier-ignore

export function buildFestival(town) {
  const { zone, out, slim } = town
  const k = zone()
  TABLES.forEach(({ x, z }, t) => {
    const c = BAND[t < 5 ? 2 : 0],
      ink = '#4a2318',
      free = CHAIRS[t]
    k.push().move(x, 0, z)
    for (const u of [-0.4, 0.4]) for (const v of [-0.4, 0.4]) k.box(u, 0, v, 0.09, 0.6, 0.09, { c: C.wood, ink: C.woodI, w: 0.7, edge: 0 }) // prettier-ignore
    k.box(0, 0.6, 0, WIDE, 0.08, WIDE, { c: C.white, ink })
    // the cloth hangs over, with a colored edge, where no other table is
    for (const { u, v } of free) {
      k.push().ry(Math.atan2(u, v))
      k.face(rrect(1.12, 0.22, 0.01, 1, 0, 0.53), 0.572, c)
      k.path(rrect(1.12, 0.22, 0.01, 1, 0, 0.53).map((p) => [...p, 0.576]), ink, 0.45, true) // prettier-ignore
      k.pop()
    }
    k.floor(
      [
        [-0.2, -0.56],
        [0.2, -0.56],
        [0.2, 0.56],
        [-0.2, 0.56],
      ],
      0.684,
      c,
    )
    // a plate for every chair, and a pumpkin in the middle
    for (const { u, v, du, dv } of free)
      k.cyl(u * 0.38 + du, 0.684, v * 0.38 + dv, 0.12, 0.14, 0.02, 10, { c: C.white, ink: '#7a6a62', w: 0.5 }) // prettier-ignore
    k.ball(0, 0.79, 0, 0.13, { c: '#ff9a3d', ink: '#7a360b', n: 9, m: 5, sy: 0.8, w: 0.7 })
    k.rod([0, 0.87, 0], [0.02, 0.97, 0], 0.025, 5, { c: '#4f8a46', ink: C.leafI, w: 0.5 })
    k.pop()
    out.solids.push({ x, z, w: WIDE / 2, d: WIDE / 2, a: 0 })
  })
  for (const { x, z, a } of CHAIRS.flat()) {
    k.push().move(x, 0, z).ry(a)
    const wood = { c: C.woodL, ink: C.woodI, w: 0.7, edge: 0.4 }
    for (const u of [-0.16, 0.16]) {
      k.box(u, 0, 0.15, 0.06, 0.38, 0.06, { ...wood, edge: 0 })
      k.box(u, 0, -0.17, 0.06, 0.86, 0.06, { ...wood, edge: 0 })
    }
    k.box(0, 0.36, 0, 0.42, 0.06, 0.42, wood)
    k.box(0, 0.62, -0.17, 0.36, 0.2, 0.05, wood)
    k.pop()
    out.solids.push({ x, z, r: 0.24 })
  }

  const post = (x, z, h) => {
    slim.cyl(x, 0, z, 0.07, 0.05, h, 7, { c: '#fffaf0', ink: C.woodI })
    slim.ball(x, h + 0.06, z, 0.11, { c: WHEEL.brass, ink: WHEEL.brassI, n: 8, m: 5 })
    out.solids.push({ x, z, r: 0.14 })
  }
  for (const [x, z] of POSTS) post(x, z, 3)
  POSTS.slice(1).forEach(([x, z], i) => bunting(slim, [POSTS[i][0], 2.95, POSTS[i][1]], [x, 2.95, z], 0.55, 11)) // prettier-ignore

  /* ---- the flagpole, with a string of flags to the lawn beside each spoke ---- */
  const c = COG.hall,
    top = 6.6
  k.cyl(c.x, 0, c.z, 0.5, 0.44, 0.22, 16, { c: C.stone, ink: C.stoneL })
  slim.cyl(c.x, 0.2, c.z, 0.09, 0.055, top - 0.2, 8, { c: '#fffaf0', ink: C.woodI })
  slim.ball(c.x, top + 0.1, c.z, 0.16, { c: WHEEL.brass, ink: WHEEL.brassI, n: 10, m: 6 })
  out.solids.push({ x: c.x, z: c.z, r: 0.52 })
  for (let i = 0; i < c.spokes; i++) {
    const t = c.turn + (i * 2 * Math.PI) / c.spokes + 0.26,
      [x, z] = [c.x + Math.cos(t) * 4.85, c.z + Math.sin(t) * 4.85]
    post(x, z, 2.5)
    bunting(slim, [c.x, top - 1.5, c.z], [x, 2.45, z], 0.35, 11)
  }
  // the town's own flag: green, with a brass cog
  slim.push().move(c.x + 0.06, top - 1.2, c.z).ry(0.35) // prettier-ignore
  for (const s of [0, 1]) {
    slim.push().move(s ? 0 : 0, 0, 0)
    const p = [[0, 0], [0.9, 0.1], [1.75, 0], [1.75, 1.02], [0.9, 1.12], [0, 1.02]] // prettier-ignore
    if (s) slim.ry(Math.PI)
    slim.face(p.map(([x, y]) => [s ? -x : x, y]), 0.006, WHEEL.green) // prettier-ignore
    const at = s ? -0.88 : 0.88,
      cog = Array.from({ length: 32 }, (_, i) => {
        const r = i % 4 < 2 ? 0.36 : 0.27,
          a = ((i + (i % 2 ? -0.12 : 0.12)) / 32) * Math.PI * 2
        return [at + Math.cos(a) * r, 0.56 + Math.sin(a) * r]
      })
    for (let i = 0; i < 32; i++) slim.face([[at, 0.56], cog[i], cog[(i + 1) % 32]], 0.012, WHEEL.brass) // prettier-ignore
    slim.face(Array.from({ length: 12 }, (_, i) => [at + Math.cos((i * Math.PI) / 6) * 0.12, 0.56 + Math.sin((i * Math.PI) / 6) * 0.12]), 0.016, WHEEL.green) // prettier-ignore
    slim.path(p.map(([x, y]) => [s ? -x : x, y, 0.014]), '#123f36', 0.7, true) // prettier-ignore
    slim.pop()
  }
  slim.pop()
}

/** A string of flags from one place to another, that sags in the middle. */
function bunting(k, a, b, sag, n) {
  const at = (t) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t - (i === 1 ? Math.sin(t * Math.PI) * sag : 0)), // prettier-ignore
    l = Math.hypot(b[0] - a[0], b[2] - a[2]),
    [X, Z] = [((b[0] - a[0]) / l) * 0.15, ((b[2] - a[2]) / l) * 0.15]
  k.path(Array.from({ length: 13 }, (_, i) => at(i / 12)), '#6e5a4a', 0.5) // prettier-ignore
  for (let i = 1; i < n; i++) {
    const [x, y, z] = at(i / n),
      p = [[x - X, y - 0.02, z - Z], [x + X, y - 0.02, z + Z], [x, y - 0.36, z]] // prettier-ignore
    k.solid(p, [[0, 1, 2], [2, 1, 0]], { flat: 1, c: BAND[i % 4] }) // prettier-ignore
    k.path(p, '#4a2318', 0.4, true)
  }
}
