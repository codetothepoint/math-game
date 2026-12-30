import { C } from '../town/parts.js'
import { COGS, LANDING, RIM, SPOTS, TOOTH, bank, farBank } from './land.js'
import { WHEEL, arcOf, cogOutline, fill, pane, rule, tileRound } from './parts.js'
import { BEYOND, WAYS } from './ways.js'
// The ground of Evenwheel: the green on both sides of the river, the ways, and the four cogs of stone, tooth in tooth
// (specs/design/world-04/cogsworth/evenwheel.md §3). All of it is level: one stone lies on another only in the drawing.
const TAU = Math.PI * 2,
  SAND = '#f6e3b9',
  SANDL = '#cfa873'
/** Flat things lie in this order, a hair apart. */
const Y = { grass: -0.02, sand: -0.006, dark: 0, cog: 0.012, lawn: 0.018, line: 0.024, tile: 0.024 }

/** Half the width of a spoke, and how far the paved way round a cog comes in from its radius. */
export const SPOKE = { clock: 0.75, hall: 0.8, garden: 0.7, barn: 0.85 },
  PAVED = 2
/** The lawns of a cog: between each spoke and the next. The first spoke points down a tooth. */
export const lawns = (c) =>
  Array.from({ length: c.spokes }, (_, i) => {
    const t = c.turn + (i * TAU) / c.spokes
    return [t, t + TAU / c.spokes]
  })
/** The bed of flowers in the middle of each: how far out, how far to each side of its middle, how wide. */
export const BEDS = {
  clock: { r: 5.7, half: 0.31, w: 0.42, colors: ['#ffffff', '#7fa8ea', '#5b7fd0'] },
  hall: { r: 4.05, half: 0.5, w: 0.4, colors: ['#e0564a', '#ffd45e', '#e0564a'] },
  garden: { r: 3.3, half: 0.31, w: 0.33, colors: ['#ff8fa8', '#ffd45e', '#b79df0'] },
  barn: { r: 2.75, half: 0.66, w: 0.3, colors: ['#ffb347', '#ffffff', '#ff8fa8'] },
}

export function buildGround(town) {
  const { zone, out, q } = town
  const k = zone()
  green(k)
  ways(k, q)
  dark(k)
  for (const c of COGS) cog(k, c, out, q)
  middle(k)
}

function green(k) {
  const edge = (u, v, z, face) => {
    k.solid(
      [
        [u, Y.grass, z],
        [u, -1.1, z],
        [v, -1.1, z + 1.5],
        [v, Y.grass, z + 1.5],
      ],
      [face],
      { flat: 1, c: '#c7a06a' },
    )
    // under the landing stage there is no edge to see
    if (u !== bank(z) || Math.abs(z + 0.75 - LANDING.z) > LANDING.w)
      k.seg([u, 0, z], [v, 0, z + 1.5], '#5f7f4a', 0.9)
  }
  for (let z = -151; z < 151; z += 1.5) {
    const [a, b, f, g] = [bank(z), bank(z + 1.5), farBank(z), farBank(z + 1.5)]
    k.floor([[-170, z], [a, z], [b, z + 1.5], [-170, z + 1.5]], Y.grass, C.grass) // prettier-ignore
    k.floor([[f, z], [180, z], [180, z + 1.5], [g, z + 1.5]], Y.grass, C.grass) // prettier-ignore
    edge(a, b, z, [3, 2, 1, 0])
    edge(f, g, z, [0, 1, 2, 3])
  }
}

function ways(k, q) {
  const pebbles = (line, w) => {
    line.forEach(([x, z], i) => {
      if (i % 2 || Math.abs(x) > 60) return
      const [u, v] = [x + (q() - 0.5) * w * 1.5, z + (q() - 0.5) * w * 1.5],
        s = 0.13 + q() * 0.06
      k.floor([[u - s, v - 0.05], [u + s, v - 0.05], [u + s * 0.8, v + 0.06], [u - s * 0.8, v + 0.06]], Y.sand + 0.003, C.path2) // prettier-ignore
    })
  }
  for (const { outline, lines, line, w } of WAYS) {
    fill(k, outline, Y.sand, SAND)
    for (const l of lines) rule(k, l, Y.sand + 0.006, SANDL, 0.7)
    pebbles(line, w)
  }
  const side = (s) => BEYOND.map(({ p, d }) => [p[0] - d[1] * s, p[1] + d[0] * s])
  fill(k, [...side(1.6), ...side(-1.6).reverse()], Y.sand, SAND)
  for (const s of [1.6, -1.6]) rule(k, side(s), Y.sand + 0.006, SANDL, 0.7)
}

/** The darker stone the teeth lie in, and the line round all of it, but not where a way comes in or another cog lies. */
function dark(k) {
  for (const c of COGS) {
    const r = c.r + RIM,
      n = c.teeth * 4,
      within = ([x, z]) => COGS.some((o) => o !== c && Math.hypot(x - o.x, z - o.z) < o.r + RIM),
      open = (t) =>
        WAYS.some(({ cog, mouth: [a, b] }) => cog === c.id && (((t - a) % TAU) + TAU) % TAU < b - a)
    fill(k, arcOf(c.x, c.z, r, 0, TAU, n).slice(1), Y.dark, WHEEL.dark)
    const m = n * 3
    for (let i = 0; i < m; i++) {
      const [t, u] = [(i / m) * TAU, ((i + 1) / m) * TAU],
        [a, b] = [t, u].map((t) => [c.x + Math.cos(t) * r, c.z + Math.sin(t) * r])
      if (!within(a) && !within(b) && !open((t + u) / 2))
        rule(k, [a, b], Y.dark + 0.01, WHEEL.ink, 0.8)
    }
  }
}

function cog(k, c, out, q) {
  const { x, z, r, teeth, turn, tone, hub } = c,
    put = (p) => p.map(([u, v]) => [x + u, z + v]),
    line = cogOutline(teeth, r, turn),
    inner = r - PAVED,
    spoke = SPOKE[c.id],
    joint = WHEEL.joint[tone]
  fill(k, put(line), Y.cog, WHEEL.stone[tone])
  rule(k, put(line), Y.line, WHEEL.ink, 0.95, true)
  // one slab of the way round it to each tooth
  for (let i = 0; i < teeth; i++) {
    const t = turn + ((i + 0.5) * TAU) / teeth,
      [a, b] = [r - TOOTH.deep, inner].map((d) => [x + Math.cos(t) * d, z + Math.sin(t) * d])
    rule(k, [a, b], Y.lawn, joint, 0.6)
  }
  rule(k, arcOf(x, z, r - 1.22, 0, TAU, teeth * 3).slice(1), Y.lawn, joint, 0.5, true)

  /* ---- lawns between the spokes, each with a bed of flowers ---- */
  const bed = BEDS[c.id]
  for (const [t0, t1] of lawns(c)) {
    const p = put(pane(hub, inner, t0, t1, { side: spoke, round: 0.42 }))
    fill(k, p, Y.lawn, WHEEL.lawn)
    rule(k, p, Y.line, '#5f8f4a', 0.75, true)
    planted(k, c, bed, (t0 + t1) / 2, out, q)
  }

  /* ---- its hub ---- */
  const inside = hub - 0.55
  tileRound(k, x, z, inside, Y.tile)
  for (const d of [0, 0.29]) rule(k, arcOf(x, z, inside + d, 0, TAU, 48).slice(1), Y.tile + 0.006, WHEEL.ink, 0.5, true) // prettier-ignore
  fill(k, arcOf(x, z, inside, 0, TAU, 48).slice(1), Y.tile + 0.005, WHEEL.stone[tone])
  HUB[c.id](k, x, z, inside)
}

/** What each hub is laid with. All of it is flat. */
const HUB = {
  /** A clock's face with no hands: whoever stands on it is one. 60 small marks, and a stone at every fifth. */
  clock(k, x, z, r) {
    const y = Y.tile + 0.01,
      mark = (t, a, b, w, c) => {
        const [s, n] = [Math.cos(t), Math.sin(t)],
          at = (d, e) => [x + s * d - n * e, z + n * d + s * e]
        k.floor([at(a, -w), at(b, -w), at(b, w), at(a, w)], y, c)
        return [at(a, -w), at(b, -w), at(b, w), at(a, w)]
      }
    fill(k, arcOf(x, z, r * 0.7, 0, TAU, 40).slice(1), Y.tile + 0.007, '#fff3d6')
    for (const d of [0.7, 0.36]) rule(k, arcOf(x, z, r * d, 0, TAU, 40).slice(1), y, WHEEL.joint[0], 0.7, true) // prettier-ignore
    for (let i = 0; i < 60; i++) {
      const t = (i * TAU) / 60
      if (i % 5) mark(t, r * 0.88, r * 0.95, 0.025, WHEEL.dark)
      else {
        const p = mark(t, r * 0.73, r * 0.95, i % 15 ? 0.13 : 0.19, i % 15 ? '#3e8e7a' : '#c8452f')
        rule(k, p, y + 0.004, WHEEL.ink, 0.5, true)
      }
    }
    sun(k, x, z, r * 0.36, y)
  },
  hall(k, x, z, r) {
    for (let i = 0; i < 24; i++) {
      const t = (i * TAU) / 24,
        at = (d) => [x + Math.cos(t) * d, z + Math.sin(t) * d]
      rule(k, [at(0.6), at(r)], Y.tile + 0.01, WHEEL.joint[1], 0.55)
    }
    rule(k, arcOf(x, z, 0.6, 0, TAU, 24).slice(1), Y.tile + 0.01, WHEEL.joint[1], 0.6, true)
    rule(k, arcOf(x, z, 1.18, 0, TAU, 32).slice(1), Y.tile + 0.01, WHEEL.joint[1], 0.6, true)
  },
  /** Good earth in the round, for the bee's flowers and their hive (evenwheel.md §6). */
  garden(k, x, z) {
    const { r } = SPOTS.bee
    fill(k, arcOf(x, z, r, 0, TAU, 40).slice(1), Y.tile + 0.01, WHEEL.soil)
    rule(k, arcOf(x, z, r, 0, TAU, 40).slice(1), Y.tile + 0.016, WHEEL.soilI, 0.8, true)
    for (const d of [0.4, 0.8]) rule(k, arcOf(x, z, r * d, 0, TAU, 32).slice(1), Y.tile + 0.016, '#855732', 0.7, true) // prettier-ignore
  },
  barn(k, x, z, r) {
    // round the pool in its middle
    rule(k, arcOf(x, z, r * 0.94, 0, TAU, 32).slice(1), Y.tile + 0.01, WHEEL.joint[1], 0.6, true)
  },
}
/** A sun of twelve rays, long and short. */
function sun(k, x, z, r, y) {
  const p = Array.from({ length: 24 }, (_, i) => {
    const t = (i * TAU) / 24,
      d = i % 2 ? 0.5 : i % 4 ? 0.78 : 0.95
    return [x + Math.cos(t) * r * d, z + Math.sin(t) * r * d]
  })
  fill(k, p, y + 0.002, '#fbc84a')
  rule(k, p, y + 0.006, WHEEL.brassI, 0.5, true)
  fill(k, arcOf(x, z, r * 0.4, 0, TAU, 20).slice(1), y + 0.006, '#fff3d6')
  rule(k, arcOf(x, z, r * 0.4, 0, TAU, 20).slice(1), y + 0.01, WHEEL.brassI, 0.5, true)
}

/** A curved bed: soil, leaves, and low flowers in rows of its colors. */
function planted(k, { x, z }, { r, half, w, colors }, mid, out, q) {
  const at = (t, d) => [x + Math.cos(t) * d, z + Math.sin(t) * d],
    outline = [],
    end = w / r
  for (let i = 0; i <= 12; i++) outline.push(at(mid - half + (2 * half * i) / 12, r + w))
  for (let i = 1; i < 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * Math.PI
    outline.push(at(mid + half + Math.cos(a) * end, r - Math.sin(a) * w))
  }
  for (let i = 0; i <= 12; i++) outline.push(at(mid + half - (2 * half * i) / 12, r - w))
  for (let i = 1; i < 8; i++) {
    const a = -Math.PI / 2 + (i / 8) * Math.PI
    outline.push(at(mid - half - Math.cos(a) * end, r + Math.sin(a) * w))
  }
  fill(k, outline, Y.lawn + 0.006, WHEEL.soil)
  rule(k, outline, Y.lawn + 0.012, WHEEL.soilI, 0.8, true)
  const long = 2 * half * r,
    n = Math.round(long / 0.3)
  for (let row = 0; row < 2; row++)
    for (let i = 0; i <= n - row; i++) {
      const t = mid - half + (2 * half * (i + row * 0.5)) / n,
        [u, v] = at(t, r + (row ? w * 0.45 : -w * 0.45))
      k.ball(u, 0.09, v, 0.15, { c: i % 2 ? C.leaf : C.leafD, ink: C.leafI, n: 6, m: 3, w: 0.7 })
      k.ball(u + (q() - 0.5) * 0.06, 0.24 + q() * 0.05, v, 0.09, {
        ...{ c: colors[(i + row) % colors.length], ink: '#7a4a5a', n: 6, m: 4, w: 0.55 },
      })
    }
  const m = Math.ceil(long / 0.7)
  for (let i = 0; i <= m; i++) {
    const [u, v] = at(mid - half + (2 * half * i) / m, r)
    out.solids.push({ x: u, z: v, r: w + 0.04 })
  }
}

/** The small round place where all four cogs face each other. */
function middle(k) {
  const { x, z } = SPOTS.middle,
    r = 1.62
  fill(k, arcOf(x, z, r, 0, TAU, 32).slice(1), Y.dark + 0.004, WHEEL.stone[0])
  rule(k, arcOf(x, z, r, 0, TAU, 32).slice(1), Y.lawn, WHEEL.ink, 0.8, true)
  tileRound(k, x, z, r - 0.38, Y.cog)
  fill(k, arcOf(x, z, r - 0.38, 0, TAU, 32).slice(1), Y.cog + 0.006, WHEEL.stone[0])
}
