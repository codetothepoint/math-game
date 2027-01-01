import { sides } from '../town/curves.js'
import { makeNet } from '../fairgrounds/lay.js'
import {
  APRONS,
  CLIFF,
  DOWN,
  FLOOR,
  LANDWARD,
  LANES,
  PLAY,
  SHOP,
  SIX,
  WAYS,
  before,
} from './land.js'
import { EW, fill, rule, seeded } from './parts.js'
import { curve } from '../town/curves.js'
// The top of Eulerwick's bluff (specs/design/world-04/compass-point/eulerwick.md §3): short grass, the twelve lanes of pale crushed shell
// laid as one shape with the aprons, edged with round white stones at every step, and the roads out.

/** Flat things lie in this order, a hair apart. */
export const Y = { grass: -0.03, patch: -0.024, shell: -0.006, line: 0.002, floor: 0.008 }
/** What is laid on the net: what lies past it runs on in straight pieces. */
const NET = { x0: -52, z0: -50, x1: 50, z1: 58 }
const inNet = ([x, z], m = 0) =>
  x > NET.x0 + m && x < NET.x1 - m && z > NET.z0 + m && z < NET.z1 - m
/** The way down is laid with the lanes as far as here; then it is on a slope of its own (./coast.js). */
export const LEVEL = 20
/** A white stone at every step along the edge of the lanes. */
export const STONES = { step: 0.72, r: 0.2, h: 0.1 }

/** Where the shell goes in under each door. */
const thresholds = () =>
  SIX.map((id) => {
    const s = SHOP[id],
      d = [Math.sin(s.a), Math.cos(s.a)]
    return curve([
      { p: before(s, 0, -0.3), d },
      { p: before(s, 0, 1.6), d },
    ])
  })

/** All the ways as they lie: the outlines, and for each the stones along it. Worked out once, however often the town is opened. */
let laid
export const lay = () => (laid ??= layAll())
function layAll() {
  const net = makeNet(NET)
  for (const { x, z, r } of Object.values(APRONS)) net.disc(x, z, r)
  for (const { line, w } of LANES) net.way(line, w)
  const lanes = net.copy()
  net.disc(0, 0, FLOOR.ring)
  for (const line of thresholds()) net.way(line, 1.2)
  for (const { id, line, w } of WAYS)
    net.way(id === 'landing' ? line.filter((_, i) => DOWN.far[i] <= LEVEL) : line, w)
  return net.edges().map((line) => ({ line, stones: stonesOf(line, lanes, net) }))
}
/** Where the stones go: evenly along the true length of the line, on what is a lane's own edge. */
function stonesOf(line, lanes, net) {
  const n = line.length,
    far = [0]
  for (let i = 0; i < n; i++) {
    const [a, b] = [line[i], line[(i + 1) % n]]
    far.push(far[i] + Math.hypot(b[0] - a[0], b[1] - a[1]))
  }
  const long = far.at(-1),
    m = Math.round(long / STONES.step),
    out = []
  for (let k = 0, i = 0; k < m; k++) {
    const d = (long * k) / m
    while (far[i + 1] < d) i++
    const t = (d - far[i]) / (far[i + 1] - far[i]),
      [a, b] = [line[i], line[(i + 1) % n]],
      p = [0, 1].map((e) => a[e] * (1 - t) + b[e] * t)
    if (lanes.at(...p) > 0.12) continue
    // just inside the edge
    const e = 0.2,
      g = [net.at(p[0] + e, p[1]) - net.at(p[0] - e, p[1]), net.at(p[0], p[1] + e) - net.at(p[0], p[1] - e)], // prettier-ignore
      l = Math.hypot(...g) || 1
    out.push([p[0] - (g[0] / l) * 0.06, p[1] - (g[1] / l) * 0.06])
  }
  return out
}

export function buildGround(town) {
  const q = seeded(4001)
  // the top of the bluff, all of it
  fill(town.zone(), [...CLIFF, ...LANDWARD], Y.grass, EW.grass)
  ways(town.zone(), q)
  stones(town.zone(), q)
}

function ways(k, q) {
  const all = lay(),
    size = (p) => Math.abs(p.reduce((s, [a, b], i) => s + a * p.at(i - 1)[1] - p.at(i - 1)[0] * b, 0)), // prettier-ignore
    [outer, ...holes] = [...all].sort((a, b) => size(b.line) - size(a.line))
  fill(k, outer.line, Y.shell, EW.shell, holes.map((o) => o.line)) // prettier-ignore
  const end = DOWN.line.findIndex((_, i) => DOWN.far[i] > LEVEL),
    { p: to, d } = DOWN.line[end],
    hidden = ([x, z]) => {
      if (!inNet([x, z], 0.6)) return true
      // no line across the way down, nor under a shop or the playground's sand
      if (Math.hypot(x - to[0], z - to[1]) < 2.2 && (x - to[0]) * d[0] + (z - to[1]) * d[1] > -0.05)
        return true
      if (Math.hypot(x - PLAY.x, z - PLAY.z) < PLAY.r) return true
      return SIX.some((id) => {
        const s = SHOP[id],
          [u, v] = [x - s.x, z - s.z]
        return u * Math.sin(s.a) + v * Math.cos(s.a) < 0.02 && Math.hypot(u, v) < 2
      })
    }
  for (const { line } of all)
    line.forEach((p, i) => {
      const b = line[(i + 1) % line.length]
      if (!hidden(p) && !hidden(b)) rule(k, [p, b], Y.line, EW.shellL, 0.85)
    })
  // past the net, the roads run on
  for (const { id, line, w } of WAYS) {
    const on = line.filter(({ p }) => !inNet(p, 1.2))
    if (id === 'landing' || on.length < 3) continue
    const [a, b] = sides(on, w)
    fill(k, [...a, ...b.toReversed()], Y.shell, EW.shell)
    for (const s of [a, b]) rule(k, s, Y.line, EW.shellL, 0.85)
  }
  // crushed shell: flecks of white, pink and gold in it
  const fleck = (x, z) => {
    const s = 0.05 + q() * 0.07,
      a = q() * 3.14,
      [c, n] = [Math.cos(a) * s, Math.sin(a) * s]
    k.floor([[x - c, z - n], [x + n * 0.6, z - c * 0.6], [x + c, z + n], [x - n * 0.6, z + c * 0.6]], Y.shell + 0.004, ['#ffffff', '#f6cdb6', '#e6c894', '#ffffff'][(q() * 4) | 0]) // prettier-ignore
  }
  for (const { line, w } of [...LANES, ...WAYS])
    line.forEach(({ p: [x, z] }, i) => {
      if (i % 2 || Math.abs(x) + Math.abs(z) > 110 || Math.hypot(x, z) < FLOOR.ring) return
      if (line === DOWN.line && DOWN.far[i] > LEVEL) return
      fleck(x + (q() - 0.5) * w * 1.5, z + (q() - 0.5) * w * 1.5)
    })
  for (const { x, z, r } of Object.values(APRONS))
    for (let i = 0; i < 26; i++) {
      const [t, d] = [q() * 6.283, Math.sqrt(q()) * r]
      fleck(x + Math.cos(t) * d, z + Math.sin(t) * d)
    }
}

/** Round and white, each a little other than the next, and low enough to roll over. */
function stones(k, q) {
  const { r, h } = STONES,
    n = 7
  for (const { stones } of lay())
    for (const [x, z] of stones) {
      const [s, a] = [0.86 + q() * 0.3, q() * 6.283],
        p = []
      for (const [d, y] of [
        [1, 0],
        [0.62, 1],
      ])
        for (let i = 0; i < n; i++) {
          const t = a + (i / n) * 6.283
          p.push([x + Math.cos(t) * r * s * d, y * h * s, z + Math.sin(t) * r * s * d])
        }
      const f = [Array.from({ length: n }, (_, i) => n + n - 1 - i)]
      for (let i = 0; i < n; i++) f.push([i, i + n, ((i + 1) % n) + n, (i + 1) % n])
      k.solid(p, f, { c: q() < 0.2 ? '#f3ead6' : '#fffdf6', ink: '#9a8868', w: 0.62 })
    }
}
