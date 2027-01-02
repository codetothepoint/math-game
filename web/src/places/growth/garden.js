import { disc } from '../../drawing/kit.js'
import { S } from '../world-09/land.js'
import { C, aqueduct, cypress, drawPour, olive, rnd, shrub } from '../world-09/look.js'
import { apart } from '../town/curves.js'
import { gap } from '../town/parts.js'
import { GOLDEN } from './culture.js'
import {
  AT_GLASS,
  END,
  EDGE,
  RAMP,
  STALLS,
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
  HILLSIDE,
} from './land.js'
import { BAY } from './shops.js'
import { WAYS, within } from './ways.js'
// What lies between the buildings of Halflife Hollow: the ways to each door, the channel and its basin, the pond, the beds, and all
// that grows (specs/design/world-09/growth/halflife-hollow.md §3, §4).

const PI = Math.PI
const WAY = '#f3e6cb',
  WAY_L = '#b79c7c',
  STONE = { c: C.stone, ink: C.stoneI }

/** The pond by the Timber Lab. Its weed doubles every day, and is one of the town's games (./games/doubling-pond.js). */
export const POND = { i: 3.55, dr: 5, a: 2.4, b: 1.5, turn: 0.12 }
/** Beds by the road at place 1, with so many sprouts. */
export const BEDS = [1, 2, 4, 8],
  bedAt = (n) => beside(1.28 + n * 0.12, 4.9)
/** The round bed: how many plants, and how far each is turned from the one before. */
export const FLOWERS = { i: 1.38, dr: -4.9, n: 150, turn: GOLDEN, r: 1.7 }
/** Where the channel's water comes down: straight on from the channel's end, the way the water was going. */
export const BASIN = { i: 2.6438, dr: 4.37 }
/** The channel: from the spring on its mesa in the north-east to where it lets some of its water go. */
export const CHANNEL = { from: [58, 4.4, -52.5], to: [18, 1.7, -19.7] },
  /** The bay on the rim that is high and wide enough to go through under it, for whoever goes all the way round. */
  UNDER = 5

/** How wide the channel is, with a low wall of 0.1 on either side of the water. */
const WIDE = 0.95
/** Its water falls the way it was going, as wide as it ran, into the middle of the basin (../world-09/look.js `pour`). */
export const WATERFALL = (() => {
  const { from, to } = CHANNEL,
    basin = beside(BASIN.i, BASIN.dr),
    [u, v] = [to[0] - from[0], to[2] - from[2]],
    l = Math.hypot(u, v)
  return {
    from: [to[0], to[1] + 0.05, to[2]],
    way: [u / l, v / l],
    out: apart([to[0], to[2]], basin),
    to: height(...basin) + 0.12,
    wide: WIDE / 2 - 0.1,
  }
})()

export function buildGarden(town) {
  const { zone, slim, solid, out, spotFrame } = town,
    q = rnd(1308458808)
  /* ---- ways: each lies on the ground, whichever way that slopes, and has a line along both sides (./ways.js) ---- */
  {
    const k = zone()
    /** How high the ramp is, and beside it as high as at its edge: where it opens into the road, it does so level. */
    const ramp = (p) => {
      const { f } = STALLS.culture,
        [u, v] = within(f, p)
      return height(...f.w(Math.min(RAMP.x1 - 1e-3, Math.max(RAMP.x0 + 1e-3, u)), v))
    }
    for (const { id, road, paving, sides, seen } of WAYS) {
      if (road) continue // ./ground.js
      const [c, line, up, high] =
          id === 'ramp' ? [C.warm, C.stoneI, 0.012, ramp] : [WAY, WAY_L, 0.02, (p) => height(...p)],
        P = (p, dy = 0) => [p[0], high(p) + up + dy, p[1]]
      paving.slice(1).forEach((b, i) => {
        const a = paving[i]
        for (let n = 0; n < a.length - 1; n++)
          k.solid([P(a[n]), P(a[n + 1]), P(b[n + 1]), P(b[n])], [[0, 1, 2, 3]], { flat: 1, c })
      })
      for (const side of sides)
        k.path(
          seen(side).map((p) => P(p, 0.008)),
          line,
          0.55,
        )
    }
  }

  /* ---- the pond ---- */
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
    const { i, dr, a, b, turn } = POND,
      [x, z] = beside(i, dr)
    pool(x, z, a, b, turn, (k) => {
      // light on it, which the weed covers when there is enough
      for (let n = 0; n < 4; n++)
        k.seg(
          [0.45 + n * 0.3, 0.128, -0.4 + n * 0.22],
          [0.95 + n * 0.3, 0.128, -0.4 + n * 0.22],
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
      w: WIDE,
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
    // over the end the way it was going, and down into the basin
    drawPour(k, WATERFALL)
    pool(bx, bz, 1.35, 1.05, a, (w) => {
      w.floor(
        disc(1, 26).map(([u, v]) => [u * 1.35, v * 1.05]),
        0.13,
        C.water2,
      )
    })
  }

  /* ---- lamps along the road, first on one side and then on the other, and benches ---- */
  const k = zone()
  const near = (x, z, m) =>
    out.solids.some((s) => !s.bay && gap(s, x, z) < m) ||
    WAYS.some(
      ({ line, w, sides }) =>
        line.some((p) => Math.hypot(p[0] - x, p[1] - z) < w + m) ||
        sides.some((s) => s.some((p) => Math.hypot(p[0] - x, p[1] - z) < m)),
    ) ||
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
  /** Where the Timber Lab's bay is, and the open grass in front of it. */
  const byBay = (x, z, m) => {
    const [u, v] = within(BAY.f, [x, z])
    if (u > BAY.x0 - 0.4 - m && u < BAY.x1 + m && v > BAY.z0 - 0.3 - m && v < 2.2 + m) return true
    // and as the usual view sees it
    const [a, b] = BAY.f.w((BAY.x0 + BAY.x1) / 2, 0)
    return m > 0.5 && Math.abs(x - a) < 1.8 + m && z > b && z < b + 6
  }
  /** The small hillside under the rim, and the open grass in front of it, as the usual view sees it. */
  const byHill = (x, z, m) =>
    Math.abs(x - HILLSIDE.x) < 2 + m && z > HILLSIDE.z - 1.5 && z < HILLSIDE.z + 7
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
      // nothing grows in the bay or on the hillside, or right in front of either, and all the rest stays where it was
      const m = kind === 'olive' ? 0.9 : 0.4
      if (byBay(x, z, m) || byHill(x, z, m)) roots.push([x, z, 0.85 * s])
      else plant(kind, x, z, s)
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
    if ((r > wall(i) && green && i > WALK.i0) || byBay(x, z, 0)) continue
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
