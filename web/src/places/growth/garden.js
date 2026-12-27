import { disc } from '../../drawing/kit.js'
import { S } from '../world-09/land.js'
import { C, aqueduct, cypress, olive, rnd, shrub, smooth } from '../world-09/look.js'
import { gap } from '../town/parts.js'
import { GOLDEN } from './culture.js'
import {
  AT_GLASS,
  END,
  EDGE,
  GLASS,
  RAMP,
  STALLS,
  START,
  STOP,
  TURN,
  WALK,
  beside,
  half,
  height,
  placeAt,
  reach,
  rim,
  wall,
} from './land.js'
// What lies between the buildings of Halflife Hollow: the ways to each door, the channel and its basin, the pond, the beds, and all
// that grows (specs/design/world-09/growth/halflife-hollow.md §3, §4).

const PI = Math.PI
const WAY = '#f3e6cb',
  WAY_L = '#b79c7c',
  STONE = { c: C.stone, ink: C.stoneI }

/** The pond by the Timber Lab. Its weed doubles every day, and today it covers exactly half. */
export const POND = { i: 3.55, dr: 5, a: 2.4, b: 1.5 }
/** Beds by the road at place 1, with so many sprouts. */
export const BEDS = [1, 2, 4, 8],
  bedAt = (n) => beside(1.28 + n * 0.12, 4.9)
/** The round bed: how many plants, and how far each is turned from the one before. */
export const FLOWERS = { i: 1.38, dr: -4.9, n: 150, turn: GOLDEN, r: 1.7 }
/** Where the channel's water comes down. */
export const BASIN = { i: 2.58, dr: 4.4 }
/** The channel: from the spring on its mesa in the north-east to where it lets some of its water go. */
export const CHANNEL = { from: [58, 4.4, -52.5], to: [18, 1.7, -19.7] },
  /** The bay on the rim that is high and wide enough to go through under it, for whoever goes all the way round. */
  UNDER = 5

/** The ways that leave the road, each a line of [x, z]. */
export function ways() {
  const all = []
  const nearest = ([x, z]) => {
    let [best, far] = [null, 1e9]
    for (let i = START; i < 7.2; i += 0.01)
      for (const s of [-1, 1]) {
        const p = beside(i, s * (half(i) - 0.1)),
          d = Math.hypot(p[0] - x, p[1] - z)
        if (d < far) [best, far] = [p, d]
      }
    return best
  }
  for (const [id, u] of [
    ['luthier', -1.25],
    ['print', 1.45],
    ['savings', 0],
    ['timber', -1.35],
    ['rumor', -1.2],
    ['vine', -0.2],
  ]) {
    const { f } = STALLS[id],
      p = f.w(u, 0.3),
      q = nearest(f.w(u, 1.3)),
      l = Math.hypot(q[0] - p[0], q[1] - p[1])
    all.push({ line: [p, f.w(u, 0.3 + l * 0.45), q], w: 0.75 })
  }
  // from the cable car to the top of the walk along the rim
  const spot = (i, r) => beside(i, r - reach(i))
  all.push({
    line: [beside(START + 0.06, -1.86), spot(3.83, 34), spot(3.9, 31.8), TOP.at],
    w: 1.05,
  })
  // and from the round floor there on to the walk itself
  all.push({ line: [TOP.at, spot(WALK.i1 + 0.02, TOP_R), spot(WALK.i1 - 0.01, TOP_R)], w: 1.05 })
  // straight across, behind the Seed Bank: from the Rumor Mill to the Vine Wall
  all.push({ line: CROSS.map(([i, r]) => spot(i, r)), w: 0.72 })
  // and from the last of the road to the glasshouse
  all.push({
    line: [beside(END - 0.12), beside(END + 0.1, 0.02), [AT_GLASS[0], GLASS.z + GLASS.r + 1.4]],
    w: 0.74,
  })
  return all.map(({ line, w }) => ({ line: smooth(line, 9), w }))
}
/** The middle of the walk along the rim, at its top. */
const TOP_R = (rim(WALK.i1) + wall(WALK.i1)) / 2
/** The round floor where one turns onto it: all of it on the rim, before the walk goes down and clear of the wall. */
export const TOP = (() => {
  const [i, r] = [WALK.i1 + 0.065, 1.45]
  return { at: beside(i, wall(i) + r + 0.35 - reach(i)), r }
})()
/** The two sides of a way w to each side of a line. Inside a tight bend a side waits, so that it never runs back over itself. */
export const sidesOf = (line, w) => {
  const sides = [[], []]
  line.forEach(([x, z], i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      [u, v] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    for (const [n, s] of [w, -w].entries()) {
      const p = [x - v * s, z + u * s],
        was = sides[n].at(-1)
      sides[n].push(was && (p[0] - was[0]) * u + (p[1] - was[1]) * v < 0 ? was : p)
    }
  })
  return sides
}
/** Its bends: [place, how far from the middle]. No nearer than 6, so that it is no steeper than 1 in 12. */
export const CROSS = [
  [5.42, reach(5.42) - 1.1],
  [5.55, 9],
  [5.75, 6.9],
  [6, 6.05],
  [6.25, 6.05],
  [6.5, 6.7],
  [6.68, reach(6.68) - 1.1],
]

export function buildGarden(town) {
  const { zone, slim, solid, out, spotFrame } = town,
    q = rnd(91)
  const paths = ways(),
    fromTop = ([x, z]) => Math.hypot(x - TOP.at[0], z - TOP.at[1]),
    meet = paths.filter(({ line }) => [line[0], line.at(-1)].some((p) => fromTop(p) < 0.01))
  /** Well inside one of the ways that meet at the round floor, or on that floor. */
  const inside = (x, z) =>
    fromTop([x, z]) < TOP.r - 0.02 ||
    meet.some(({ line, w }) =>
      line.slice(1).some(([u, v], i) => {
        const [a, b] = line[i],
          [dx, dz] = [u - a, v - b],
          t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)))
        return Math.hypot(a + dx * t - x, b + dz * t - z) < w - 0.02
      }),
    )
  /** The line along the edge of a way: none where it would run across another. */
  const edge = (k, a, b) => {
    const n = fromTop([a[0], a[2]]) < 5 ? 5 : 1,
      at = (t) => a.map((v, i) => v + (b[i] - v) * t)
    for (let i = 0; i < n; i++) {
      const [x, , z] = at((i + 0.5) / n)
      if (!inside(x, z)) k.seg(at(i / n), at((i + 1) / n), WAY_L, 0.55)
    }
  }
  /** A way on the ground, whichever way that slopes. */
  const lay = (k, line, w) => {
    const sides = sidesOf(line, w).map((side) =>
        side.map(([u, v], i) => {
          // over a wall's edge it stays with its middle
          const [y, mid] = [height(u, v), height(...line[i])]
          return [u, (Math.abs(y - mid) < 0.2 ? y : mid) + 0.02, v]
        }),
      ),
      [p, r] = sides
    for (let i = 0; i < line.length - 1; i++)
      k.solid(
        [p[i], p[i + 1], r[i + 1], r[i]],
        [
          [0, 1, 2, 3],
          [3, 2, 1, 0],
        ],
        { flat: 1, c: WAY },
      )
    for (const side of sides)
      side.slice(1).forEach((b, i) =>
        edge(
          k,
          side[i].map((v, n) => v + 0.008 * (n % 2)),
          b.map((v, n) => v + 0.008 * (n % 2)),
        ),
      )
  }

  /* ---- ways ---- */
  {
    const k = zone()
    for (const { line, w } of paths) lay(k, line, w)
    const round = disc(TOP.r, 36, ...TOP.at)
    k.floor(round, 0.022, WAY)
    round.forEach(([x, z], i) => {
      const [u, v] = round[(i + 1) % round.length]
      edge(k, [x, 0.03, z], [u, 0.03, v])
    })
  }

  /* ---- the pond: half weed, half open water ---- */
  const water = zone()
  const pool = (x, z, a, b, turn, draw) => {
    const y = height(x, z)
    water.push().move(x, y, z).ry(turn)
    water.plate(
      disc(1, 34).map(([u, v]) => [u * (a + 0.24), v * (b + 0.24)]),
      -0.35,
      0.12,
      STONE,
    )
    water.floor(
      disc(1, 34).map(([u, v]) => [u * a, v * b]),
      0.125,
      C.water,
    )
    draw(water)
    water.pop()
    out.solids.push(
      { x, z, w: a + 0.1, d: b * 0.72 + 0.1, a: turn },
      { x, z, w: a * 0.72 + 0.1, d: b + 0.1, a: turn },
    )
  }
  {
    const { i, dr, a, b } = POND,
      [x, z] = beside(i, dr)
    pool(x, z, a, b, 0.12, (k) => {
      // the half to the left of a line through the middle
      k.floor(
        Array.from({ length: 25 }, (_, n) => [
          Math.cos(PI / 2 + (n * PI) / 24) * a,
          Math.sin(PI / 2 + (n * PI) / 24) * b,
        ]),
        0.132,
        '#8fb56a',
      )
      for (let n = 0; n < 60; n++) {
        const [t, r] = [q() * 6.28, Math.sqrt(q()) * 0.93],
          [u, v] = [Math.cos(t) * r * a, Math.sin(t) * r * b]
        if (u > -0.12) continue
        k.floor(disc(0.1, 7, u, v), 0.137, q() < 0.5 ? '#a7c77d' : '#7da65e')
      }
      for (let n = 0; n < 4; n++)
        k.seg(
          [0.45 + n * 0.3, 0.135, -0.4 + n * 0.22],
          [0.95 + n * 0.3, 0.135, -0.4 + n * 0.22],
          C.water3,
          0.8,
        )
    })
  }

  /* ---- the round bed: every plant turned by the same part of a turn, and so its spirals ---- */
  {
    const { i, dr, n, turn, r } = FLOWERS,
      [x, z] = beside(i, dr),
      y = height(x, z),
      k = zone()
    k.push().move(x, y, z)
    k.plate(disc(r + 0.2, 34), -0.3, 0.12, STONE)
    k.floor(disc(r, 34), 0.126, '#8a6a5a')
    for (let j = 0; j < n; j++) {
      const a = j * turn,
        R = (r - 0.08) * Math.sqrt((j + 0.5) / n),
        [c, ink] =
          j < 34
            ? ['#6b4a3a', C.woodI]
            : j < 89
              ? [C.gold, C.goldI]
              : j < 130
                ? [C.gold2, C.goldI]
                : ['#8fb56a', C.treeI]
      k.ball(Math.cos(a) * R, 0.17, Math.sin(a) * R, 0.066, { c, ink, n: 6, m: 4, w: 0.45 })
    }
    k.pop()
    out.solids.push({ x, z, r: r + 0.2 })
  }

  /* ---- seed beds: one sprout, two, four, eight ---- */
  {
    const k = zone()
    for (const [n, N] of BEDS.entries()) {
      const [x, z] = bedAt(n),
        f = spotFrame(x, z, -0.3 + n * 0.08),
        [cols, rows] = [
          [1, 1],
          [2, 1],
          [2, 2],
          [4, 2],
        ][n]
      k.push().move(f.x, f.y, f.z).ry(f.a)
      k.box(0, -0.2, 0, 1.8, 0.44, 1.5, { c: C.wood, tc: '#8a6a5a', ink: C.woodI })
      for (let i = 0; i < N; i++) {
        const u = (((i % cols) + 0.5) / cols) * 1.5 - 0.75,
          v = ((Math.floor(i / cols) + 0.5) / rows) * 1.2 - 0.6
        k.ball(u, 0.36, v, 0.15, { c: C.oli2, ink: C.treeI, n: 7, m: 5, w: 0.6 })
        k.ball(u + 0.1, 0.47, v, 0.1, { c: '#b9d08a', ink: C.treeI, n: 6, m: 4, w: 0.5 })
      }
      k.pop()
      solid(f, -0.92, 0.92, -0.77, 0.77)
    }
  }

  /* ---- the channel that brings the water back: whole again, two of its bays in new stone ---- */
  {
    const k = zone(),
      { from, to } = CHANNEL,
      [bx, bz] = beside(BASIN.i, BASIN.dr)
    const { n, B } = aqueduct(k, to, from, height, {
      bay: 2.6,
      w: 0.95,
      mended: [1, 3],
      water: true,
      th: 0.26,
      pier: 0.62,
    })
    const [dx, dz] = [from[0] - to[0], from[2] - to[2]],
      l = Math.hypot(dx, dz),
      a = Math.atan2(-dz, dx)
    // its piers, and all of it on the rim but for one bay, where it is too low to go under
    for (let i = 0; i <= n; i++) {
      const [x, z] = [to[0] + (dx * i) / n, to[2] + (dz * i) / n]
      if (Math.hypot(x, z) > EDGE + 3) break
      const pier = height(x, z) < -0.5 || i === UNDER,
        mid = [x + (dx / l) * (B / 2), z + (dz / l) * (B / 2)]
      if (pier) out.solids.push({ x, z, w: 0.42, d: 0.57, a })
      else out.solids.push({ x: mid[0], z: mid[1], w: B / 2 + 0.32, d: 0.57, a })
      // its piers, and what they carry: there is nothing under the arches
      const top = from[1] * (i / n) + to[1] * (1 - i / n)
      out.shades.push(
        { x, z, w: 0.31, d: 0.47, a, y0: height(x, z), y1: top - 0.3 },
        { x: mid[0], z: mid[1], w: B / 2, d: 0.47, a, y0: top - 0.38, y1: top + 0.1 },
      )
    }
    // over the end, and down into the basin
    const y0 = height(bx, bz) + 0.12,
      y1 = to[1] + 0.06,
      side = [(dz / l) * 0.37, (-dx / l) * 0.37],
      fall = (t) => [to[0] + (bx - to[0]) * t, y1 - (y1 - y0) * t * t, to[2] + (bz - to[2]) * t]
    for (let i = 0; i < 8; i++) {
      const [p, r] = [fall(i / 8), fall((i + 1) / 8)],
        quad = [
          [p[0] + side[0], p[1], p[2] + side[1]],
          [p[0] - side[0], p[1], p[2] - side[1]],
          [r[0] - side[0], r[1], r[2] - side[1]],
          [r[0] + side[0], r[1], r[2] + side[1]],
        ]
      k.solid(
        quad,
        [
          [0, 1, 2, 3],
          [3, 2, 1, 0],
        ],
        { flat: 1, c: i % 3 === 2 ? C.water3 : C.water2 },
      )
      k.seg(quad[0], quad[3], C.waterI, 0.6)
      k.seg(quad[1], quad[2], C.waterI, 0.6)
    }
    pool(bx, bz, 1.35, 1.05, 0, (w) => {
      w.floor(
        disc(1, 26).map(([u, v]) => [u * 1.35, v * 1.05]),
        0.13,
        C.water2,
      )
      for (let i = 0; i < 5; i++)
        w.ball(-0.24 + i * 0.13, 0.16, (i % 2) * 0.14 - 0.07, 0.14, {
          c: '#f4fbfa',
          ink: '#7fb0bd',
          n: 7,
          m: 5,
          w: 0.5,
        })
    })
  }

  /* ---- lamps along the road, first on one side and then on the other, and benches ---- */
  const k = zone()
  const near = (x, z, m) =>
    out.solids.some((s) => gap(s, x, z) < m) ||
    paths.some(({ line, w }) => line.some((p) => Math.hypot(p[0] - x, p[1] - z) < w + m)) ||
    Object.values(out.stalls).some((s) => Math.hypot(s.stand[0] - x, s.stand[1] - z) < 1.7 + m) ||
    Object.values(out.serve).some((s) => Math.hypot(s[0] - x, s[1] - z) < 0.8 + m) ||
    Object.values(out.keepers).some((s) => Math.hypot(s[0] - x, s[1] - z) < 1 + m)
  const onRoad = (x, z, m) => {
    const [r, i] = [Math.hypot(x, z), placeAt(x, z)]
    return [i, i + TURN, i + 2 * TURN].some((j) => j < END && Math.abs(r - reach(j)) < half(j) + m)
  }
  const ramp = (x, z, m) => {
    const { f } = STALLS.culture,
      [c, s] = [Math.cos(f.a), Math.sin(f.a)],
      [u, v] = [(x - f.x) * c - (z - f.z) * s, (x - f.x) * s + (z - f.z) * c]
    // the way up, the terrace, and room in front of its low wall
    if (u > RAMP.x0 - m && u < RAMP.x1 + m && v > 0 && v < RAMP.z1 + m) return true
    return u > -9.8 - m && u < RAMP.x1 + 3 + m && v < RAMP.z0 + 0.6 + m && v > -7
  }
  // right in front of a stall, as the usual view sees it: nothing tall stands there (TS-52)
  const fronts = Object.values(out.stalls)
      .flatMap((s) => [s.stand, s.f.w(0, 1)])
      .concat([-5, -2.5, 0].map((u) => STALLS.culture.f.w(u, 3))),
    inFront = (x, z, m) => fronts.some(([u, v]) => Math.abs(x - u) < m && z > v - 1 && z < v + 6)
  const lamp = (x, z) => {
    slim.push().move(x, height(x, z), z)
    slim.cyl(0, 0, 0, 0.14, 0.1, 0.2, 8, { c: C.slateI, ink: C.ink })
    slim.rod([0, 0.2, 0], [0, 2.5, 0], 0.05, 6, { c: C.slateI, ink: C.ink, w: 0.7 })
    slim.ball(0, 2.7, 0, 0.24, { c: '#fff0c2', ink: C.goldI, n: 10, m: 7 })
    slim.pop()
    out.solids.push({ x, z, r: 0.2 })
  }
  for (let i = -0.8, s = 1; i < 7; i += 0.5) {
    for (const [n, side] of [
      [0, s],
      [0.1, s],
      [-0.1, s],
      [0, -s],
    ]) {
      const [x, z] = beside(i + n, side * (half(i + n) + 0.42))
      if (near(x, z, 0.5) || inFront(x, z, 1.1)) continue
      lamp(x, z)
      s = -side
      break
    }
  }
  const benches = [
    [-0.55, 2.7, PI],
    [0.98, -3, 0],
    [2.35, 2.8, PI],
    [3.4, -2.9, 0],
    [4.62, 2.7, PI],
    [6.55, 2.3, PI],
  ]
  for (const [i, dr, turn] of benches) {
    const [x, z] = beside(i, dr),
      a = Math.atan2(x, z) + turn,
      f = spotFrame(x, z, a)
    k.push().move(x, f.y, z).ry(a)
    k.box(0, -0.15, 0, 1.7, 0.57, 0.5, STONE)
    k.box(0, 0.42, 0, 1.8, 0.08, 0.58, { c: C.wood, ink: C.woodI })
    k.pop()
    solid(f, -0.92, 0.92, -0.3, 0.3)
  }

  /* ---- what grows: thick where the water runs, thin on the rim ---- */
  const trees = zone(),
    roots = []
  const clear = (x, z, m) => {
    const r = Math.hypot(x, z)
    return (
      r < EDGE + 1 &&
      !onRoad(x, z, m) &&
      !near(x, z, m) &&
      !ramp(x, z, m) &&
      !blockedStop(x, z, m) &&
      Math.hypot(x - AT_GLASS[0], z - AT_GLASS[1]) > 2 + m &&
      !roots.some((t) => Math.hypot(t[0] - x, t[1] - z) < t[2] + m + 0.35)
    )
  }
  const plant = (kind, x, z, s) => {
    const y = height(x, z),
      [r, tall] = { cypress: [0.5, 3.2], olive: [0.95, 1.4], shrub: [0.45, 0] }[kind],
      dry = Math.hypot(x, z) > rim(Math.max(0, placeAt(x, z)))
    if (kind === 'cypress') cypress(trees, x, y - 0.02, z, s)
    else if (kind === 'olive')
      olive(trees, x, y - 0.02, z, s, ...(dry ? ['#9aa57c', '#adb58c'] : []))
    else shrub(trees, x, y - 0.02, z, s * 1.4, dry ? '#b0ad7c' : C.oli)
    roots.push([x, z, r * s])
    out.solids.push({ x, z, r: (kind === 'olive' ? 0.85 : r) * s })
    if (tall)
      out.shades.push(
        kind === 'olive'
          ? { x, y: y + 1.45 * s, z, r: 0.85 * s }
          : { x, z, w: 0.36 * s, d: 0.36 * s, a: 0, y0: y, y1: y + 2.8 * s },
      )
  }
  const grow = (n, where, kinds) => {
    for (let t = 0, done = 0; t < n * 14 && done < n; t++) {
      const [x, z] = where(),
        s = 0.95 + q() * 0.35,
        u = q(),
        kind = u < kinds[0] ? 'cypress' : u < kinds[1] ? 'olive' : 'shrub'
      // nothing tall right in front of a stall, as the usual view sees it (TS-52)
      if (kind !== 'shrub' && inFront(x, z, 1.6)) continue
      if (!clear(x, z, { cypress: 0.75, olive: 1.1, shrub: 0.75 }[kind] * s)) continue
      plant(kind, x, z, s)
      done++
    }
  }
  const around = (i0, i1, r0, r1) => () => {
    const i = i0 + q() * (i1 - i0),
      r = r0(i) + q() * (r1(i) - r0(i))
    return beside(i, r - reach(i))
  }
  // the grove round the glasshouse, under the wall
  grow(
    17,
    around(
      7.3,
      9.3,
      (i) => reach(i) + 1.6,
      (i) => wall(i) - 0.7,
    ),
    [0.2, 0.9],
  )
  // both sides of every turn
  grow(
    16,
    around(
      3.35,
      7,
      (i) => reach(i) + 2,
      (i) => wall(i) - 0.7,
    ),
    [0.38, 0.76],
  )
  grow(
    14,
    around(
      0.2,
      2.5,
      (i) => wall(i + TURN) + 0.8,
      (i) => reach(i) - 2.4,
    ),
    [0.3, 0.8],
  )
  grow(
    9,
    around(
      2.4,
      4.4,
      (i) => wall(i + TURN) + 0.8,
      (i) => reach(i) - 2.2,
    ),
    [0.45, 0.8],
  )
  grow(
    17,
    around(
      0.05,
      2.75,
      (i) => reach(i) + 2.3,
      (i) => rim(i) - 0.7,
    ),
    [0.35, 0.78],
  )
  grow(
    9,
    around(
      3.3,
      3.7,
      (i) => reach(i) + 2.3,
      (i) => wall(i) - 0.7,
    ),
    [0.5, 0.8],
  )
  grow(
    8,
    around(
      -0.9,
      0,
      (i) => wall(i + TURN) + 0.8,
      (i) => reach(i) + 6,
    ),
    [0.2, 0.7],
  )
  // and here and there up on the rim
  grow(
    12,
    around(
      0,
      3.7,
      (i) => rim(i) + 1.2,
      () => EDGE,
    ),
    [0.1, 0.55],
  )

  // tufts of grass, and small stones on the sand
  const grass = zone()
  for (let n = 0; n < 420; n++) {
    const [t, r] = [q() * 2 * PI, Math.sqrt(q()) * (EDGE + 3)],
      [x, z] = [Math.cos(t) * r, Math.sin(t) * r]
    if (
      onRoad(x, z, 0.3) ||
      near(x, z, 0.35) ||
      ramp(x, z, 0.2) ||
      blockedStop(x, z, 0.3) ||
      roots.some((o) => Math.hypot(o[0] - x, o[1] - z) < o[2] + 0.2)
    )
      continue
    const y = height(x, z),
      i = placeAt(x, z),
      green = r < rim(Math.max(0, i))
    if (r > wall(i) && green && i > WALK.i0) continue
    if (green || n % 3)
      grass.path(
        [
          [x - 0.12, y + 0.17, z],
          [x - 0.03, y, z],
          [x, y + 0.22, z],
          [x + 0.04, y, z],
          [x + 0.14, y + 0.15, z],
        ],
        green ? '#7f9b68' : '#b39f6c',
        0.8,
      )
    else
      grass.ball(x, y + 0.05, z, 0.12 + q() * 0.12, {
        c: n % 2 ? S.rose : S.top2,
        ink: S.ink,
        n: 6,
        m: 4,
        sy: 0.7,
        w: 0.7,
      })
  }
}
/** On the cable car's platform, or by it. */
const blockedStop = (x, z, m) => {
  const { f } = STOP,
    [c, s] = [Math.cos(f.a), Math.sin(f.a)],
    [u, v] = [(x - f.x) * c - (z - f.z) * s, (x - f.x) * s + (z - f.z) * c]
  return Math.abs(u) < 6 + m && v > -6.5 - m && v < 4 + m
}
