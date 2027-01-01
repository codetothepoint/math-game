import { BEACH, CLIFF, DOWN, KNOLL, PLAY, blocked, fall, inland, sand, seen } from './land.js'
import { LEVEL } from './ground.js'
import { EW, WHITE, blend, seeded, strip } from './parts.js'
// The way down from Eulerwick to its beach (specs/design/world-04/compass-point/eulerwick.md §3, TS-43): one smooth curve, 1 in 14, as wide
// as a lane, with a low wall on the side of the sea. And the rail of white posts and rope along the top of the cliff.

const WALL = { h: 0.42, w: 0.34 }

export function buildDown(town) {
  const k = town.zone(),
    q = seeded(77),
    { line, far, w, to } = DOWN,
    i0 = far.findIndex((d) => d > LEVEL - 0.3),
    list = line.slice(i0).map((o, i) => ({ ...o, y: fall(far[i0 + i]), far: far[i0 + i] })),
    // to the right of the way down is the sea
    at = (o, side, y = o.y) => [o.p[0] - o.d[1] * side, y, o.p[1] + o.d[0] * side]
  // which side the sea is on
  const s = inland(...[0, 2].map((m) => at(list[20], 1)[m])) < inland(...[0, 2].map((m) => at(list[20], -1)[m])) ? 1 : -1 // prettier-ignore
  const edge = (side, dy = 0) => list.map((o) => at(o, side * s, o.y + dy))
  strip(k, edge(-w, 0.001), edge(w, 0.001), [0, 1, 0], EW.shell)
  for (const side of [-w, w]) k.path(edge(side, 0.008), EW.shellL, 0.85)
  for (const o of list)
    if (q() < 0.8) {
      const [x, y, z] = at(o, (q() - 0.5) * w * 1.6, o.y + 0.006)
      k.floor([[x - 0.1, z], [x, z - 0.06], [x + 0.1, z], [x, z + 0.06]], y, ['#ffffff', '#f6cdb6', '#e6c894'][(q() * 3) | 0]) // prettier-ignore
    }
  // on the land's side the ground lies level with it as far as the cliff
  const slope = list.filter((o) => o.far < to + 0.3),
    shelf = slope.map((o) => {
      let d = w
      while (d < 9) {
        const [x, , z] = at(o, -d * s)
        if (inland(x, z) > -0.3) break
        d += 0.1
      }
      return at(o, -d * s, o.y - 0.004)
    })
  strip(k, slope.map((o) => at(o, -w * s, o.y - 0.004)), shelf, [0, 1, 0], (i) => blend('#a5d48c', EW.sand, Math.min(1, (slope[i].y / BEACH) * 1.5))) // prettier-ignore

  /* ---- the bank under it, and the wall on top of that ---- */
  const wall = list.filter((o) => o.far > LEVEL - 3 && o.far < to - 0.6),
    out = (i) => {
      const o = wall[i]
      return [-o.d[1] * s, 0.1, o.d[0] * s]
    },
    low = wall.map((o) => {
      const [x, , z] = at(o, (w + 0.5) * s)
      return inland(x, z) > 0 ? -0.02 : sand(x, z) - 0.02
    }),
    [a, b] = [w + 0.02, w + 0.02 + WALL.w]
  strip(k, wall.map((o) => at(o, b * s, o.y)), wall.map((o, i) => at(o, (b + 0.12) * s, Math.min(o.y, low[i]))), out, EW.chalkS) // prettier-ignore
  k.path(wall.map((o, i) => at(o, (b + 0.12) * s, Math.min(o.y, low[i]) + 0.02)), '#b8925a', 0.6) // prettier-ignore
  // stones, one after another, each with its own top
  let i = 0
  while (i < wall.length - 2) {
    const n = Math.min(wall.length - 1, i + 3 + ((q() * 2) | 0)),
      part = wall.slice(i, n + 1),
      h = WALL.h * (0.94 + q() * 0.14),
      c = ['#fffdf3', '#f4ecd9', '#fbf5e6'][(q() * 3) | 0]
    const [p0, p1] = [part[0], part.at(-1)],
      g = 0.02,
      e0 = at(p0, a * s),
      e1 = at(p1, a * s),
      f0 = at(p0, b * s),
      f1 = at(p1, b * s),
      lift = (p, y) => [p[0], p[1] + y, p[2]],
      pts = [e0, e1, f1, f0].flatMap((p) => [lift(p, -0.1), lift(p, h)])
    k.solid(
      pts.map(([x, y, z]) => [x, y, z]),
      s > 0
        ? [[0, 2, 3, 1].reverse(), [2, 4, 5, 3].reverse(), [4, 6, 7, 5].reverse(), [6, 0, 1, 7].reverse(), [1, 3, 5, 7].reverse()] // prettier-ignore
        : [
            [0, 2, 3, 1],
            [2, 4, 5, 3],
            [4, 6, 7, 5],
            [6, 0, 1, 7],
            [1, 3, 5, 7],
          ],
      { c, ink: '#8a7d63', w: 0.75, edge: 0 },
    )
    town.out.solids.push({
      ...{ x: (e0[0] + f1[0]) / 2, z: (e0[2] + f1[2]) / 2, r: WALL.w / 2 + g },
      wall: true,
    })
    i = n
  }
  // a round stone at each end
  for (const o of [wall[0], wall.at(-1)]) {
    const [x, y, z] = at(o, ((a + b) / 2) * s)
    k.cyl(x, y - 0.1, z, 0.29, 0.26, 0.66, 10, { c: '#fffdf3', ink: '#8a7d63' })
    k.ball(x, y + 0.66, z, 0.24, { c: EW.coral, ink: EW.coralI, n: 10, m: 6, w: 0.8 })
    town.out.solids.push({ x, z, r: 0.3, wall: true })
  }
  rail(town, k)
}

/** Where the rail stands: along the cliff wherever somebody could come near it. */
export const RAIL = { in: 0.62, step: 1.75, h: 0.78 }
export function railLine() {
  const p = []
  CLIFF.forEach((a, i) => {
    const b = CLIFF[Math.min(CLIFF.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]
    p.push([a[0] + n[0] * RAIL.in, a[1] + n[1] * RAIL.in, n])
  })
  const open = ([x, z, n]) =>
    (x - z) * Math.SQRT1_2 > -46 &&
    !blocked(x + n[0] * 1.6, z + n[1] * 1.6, 0.5) &&
    // not where the way goes out, nor behind the knoll
    !DOWN.line.some(({ p: [u, v] }) => Math.hypot(u - x, v - z) < DOWN.w + 0.5) &&
    Math.hypot(x - KNOLL.x + Math.sin(KNOLL.a) * 3, z - KNOLL.z + Math.cos(KNOLL.a) * 3) > 4.9 &&
    Math.hypot(x - PLAY.x, z - PLAY.z) > 5
  const runs = []
  let run = []
  for (const o of p) {
    if (open(o)) run.push([o[0], o[1]])
    else {
      if (run.length > 4) runs.push(run)
      run = []
    }
  }
  return run.length > 4 ? [...runs, run] : runs
}
function rail({ out }, k) {
  for (const line of railLine()) {
    const far = [0]
    line.slice(1).forEach((p, i) => far.push(far[i] + Math.hypot(p[0] - line[i][0], p[1] - line[i][1]))) // prettier-ignore
    const n = Math.max(1, Math.round(far.at(-1) / RAIL.step)),
      posts = Array.from({ length: n + 1 }, (_, j) => {
        const d = (far.at(-1) * j) / n
        let i = 0
        while (i < far.length - 2 && far[i + 1] < d) i++
        const t = (d - far[i]) / (far[i + 1] - far[i] || 1)
        return [0, 1].map((m) => line[i][m] + (line[i + 1][m] - line[i][m]) * t)
      })
    posts.forEach(([x, z], j) => {
      k.cyl(x, 0, z, 0.1, 0.085, RAIL.h, 6, { ...WHITE, w: 0.8, rim: 0 })
      k.ball(x, RAIL.h + 0.02, z, 0.11, { c: EW.sea, ink: EW.seaI, n: 7, m: 4, w: 0.7 })
      const to = posts[j + 1]
      if (!to) return
      for (const y of [0.34, 0.66]) {
        const p = [0, 0.25, 0.5, 0.75, 1].map((t) => [x + (to[0] - x) * t, y - 0.36 * t * (1 - t), z + (to[1] - z) * t]) // prettier-ignore
        k.path(p, EW.ropeI, 1.5)
        k.path(p.map(([u, v, e]) => [u, v + 0.004, e]), '#e8c48c', 0.85) // prettier-ignore
      }
      out.solids.push({
        ...{ x: (x + to[0]) / 2, z: (z + to[1]) / 2, w: Math.hypot(to[0] - x, to[1] - z) / 2 },
        ...{ d: 0.1, a: Math.atan2(-(to[1] - z), to[0] - x), rail: true },
      })
    })
  }
}

/** The telescope on the headland: where it stands, and which way it looks. */
export const SCOPE = (() => {
  const [x, z] = seen(26.4, 25.6)
  return { x, z, a: (Math.PI * 3) / 4 }
})()
