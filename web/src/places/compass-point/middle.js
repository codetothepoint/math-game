import { FLOOR, YAW, arcOf } from './land.js'
import { Y } from './ground.js'
import { BRASS, EW, fill, rule, tileRound } from './parts.js'
// The middle of Eulerwick (specs/design/world-04/compass-point/eulerwick.md §3): a compass laid in 36 stones, ten degrees each, with a
// coral point to the true north, and on its plinth a brass octahedron with panes of colored glass.

const TAU = Math.PI * 2,
  /** A place on the floor, so far round from north by east, so far out. */
  at = (t, d) => [Math.sin(t) * d, -Math.cos(t) * d]
/** The eight panes, and how big the thing is: from its middle to a point. */
export const PANES = ['#e4573d', '#fbc231', '#4fa9d0', '#5fb56a', '#f28a35', '#8d63c9', '#f27fa0', '#2f9c93'] // prettier-ignore
export const GEM = { r: 1.16, y: 1.94 }

export function buildMiddle(town) {
  const k = town.zone()
  floor(k, town)
  plinth(k, town)
  gem(town)
}

function wedge(k, a, b, d0, d1, y, c, n = 4) {
  const p = []
  for (let i = 0; i <= n; i++) p.push(at(a + ((b - a) * i) / n, d1))
  for (let i = n; i >= 0; i--) p.push(at(a + ((b - a) * i) / n, d0))
  fill(k, p, y, c)
}
function floor(k, { paint }) {
  const { r, stones } = FLOOR,
    y = Y.floor,
    step = TAU / stones,
    joint = '#b9a078',
    [inner, core] = [r * 0.74, r * 0.34]
  tileRound(k, 0, 0, r, y - 0.004)
  for (const d of [0, 0.31]) rule(k, arcOf(0, 0, r + d, 0, TAU, 72).slice(1), y + 0.006, EW.ink, 0.6, true) // prettier-ignore
  for (let i = 0; i < stones; i++) {
    // ten degrees each, and the first lies with its middle to the north
    const t = (i - 0.5) * step,
      ninth = i % 9 === 0
    wedge(k, t, t + step, inner, r, y + 0.003, ninth ? (i ? '#8fc9e4' : EW.coral) : i % 2 ? '#fdf3dd' : '#f3dcb2', 2) // prettier-ignore
    rule(k, [at(t, inner), at(t, r)], y + 0.008, joint, 0.6)
  }
  // the field inside them, in eight
  for (let i = 0; i < 8; i++) wedge(k, (i - 0.5) * (TAU / 8), (i + 0.5) * (TAU / 8), 0, inner, y + 0.002, i % 2 ? '#f8e7c4' : '#fdf3dd', 6) // prettier-ignore
  for (const d of [inner, core]) rule(k, arcOf(0, 0, d, 0, TAU, 60).slice(1), y + 0.008, joint, 0.8, true) // prettier-ignore
  // the rose: four long points and four short ones, each in a light and a dark half
  const point = (t, long, wide, [a, b]) => {
    const tip = at(t, long)
    for (const s of [-1, 1]) {
      const p = [tip, at(t + (s * Math.PI) / 4, wide), [0, 0]]
      fill(k, p, y + 0.011, s < 0 ? a : b)
      rule(k, p, y + 0.016, EW.ink, 0.6, true)
    }
  }
  for (let i = 0; i < 4; i++) point(Math.PI / 4 + (i * Math.PI) / 2, inner * 0.74, 1.1, ['#f7d98e', '#e8b94e']) // prettier-ignore
  for (let i = 0; i < 4; i++) point((i * Math.PI) / 2, inner * 0.97, 1.06, i ? ['#7fbfe0', '#4b93b8'] : ['#ff9a7d', '#e2603f']) // prettier-ignore
  // its letters, upright for whoever looks the usual way
  for (const [i, t] of ['N', 'E', 'S', 'W'].entries()) {
    const [x, z] = at((i * Math.PI) / 2, (inner + r) / 2)
    k.push().move(x, y + 0.014, z).ry(YAW).rx(-Math.PI / 2) // prettier-ignore
    paint(k, 0, 0, 0, 0.95, 0.95, (c, w, h) => {
      c.fillStyle = i ? '#173f55' : '#fffdf6'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = `700 ${h * 0.96}px Fredoka, "Trebuchet MS", sans-serif`
      c.fillText(t, w / 2, h * 0.54)
    })
    k.pop()
  }
}

function plinth(k, { out }) {
  const stone = { c: EW.chalk, ink: '#8a7d63' }
  k.cyl(0, 0, 0, 1.22, 1.16, 0.2, 24, stone)
  k.cyl(0, 0.2, 0, 0.86, 0.72, 0.34, 20, { ...stone, c: EW.chalkS })
  k.cyl(0, 0.54, 0, 0.98, 0.98, 0.12, 24, stone)
  k.cyl(0, 0.66, 0, 0.26, 0.1, 0.16, 10, BRASS)
  for (let i = 0; i < 12; i++) {
    const t = (i * TAU) / 12
    k.seg([Math.sin(t) * 0.86, 0.22, Math.cos(t) * 0.86], [Math.sin(t) * 0.73, 0.52, Math.cos(t) * 0.73], '#b9ad90', 0.6) // prettier-ignore
  }
  out.solids.push({ x: 0, z: 0, r: 1.24 })
  out.shades.push({ x: 0, y: GEM.y, z: 0, r: 0.9 })
}

/** It turns once round when it is tapped, and its spots of color go round the floor with it. */
function gem({ live, out }) {
  const { r, y } = GEM,
    turning = live.hold(0, 0, 0, 0.32)
  live.add((k) => {
    const c = [[r, 0, 0], [0, 0, r], [-r, 0, 0], [0, 0, -r]], // prettier-ignore
      [top, low] = [[0, r, 0], [0, -r, 0]] // prettier-ignore
    k.push().move(0, y, 0)
    for (let i = 0; i < 8; i++) {
      const [a, b] = [c[i % 4], c[(i + 1) % 4]],
        p = i < 4 ? [a, top, b] : [b, low, a],
        m = [0, 1, 2].map((e) => (p[0][e] + p[1][e] + p[2][e]) / 3),
        // a pane in each face: a light corner in it
        mix = (v, t) => v.map((n, e) => n * t + m[e] * (1 - t)),
        n = m.map((v) => v / Math.hypot(...m)),
        up = (v, d) => v.map((w, e) => w + n[e] * d)
      k.solid(p, [[0, 1, 2]], { flat: 1, c: EW.brass })
      k.solid(p.map((v) => up(mix(v, 0.82), 0.012)), [[0, 1, 2]], { flat: 1, c: PANES[i] }) // prettier-ignore
      const g = [mix(p[1], 0.7), mix(p[1], 0.42), mix(mix(p[1], 0.5).map((v, e) => (v + p[0][e]) / 2), 0.52)] // prettier-ignore
      k.solid(g.map((v) => up(v, 0.02)), [[2, 1, 0], [0, 1, 2]], { flat: 1, c: '#fff6dc' }) // prettier-ignore
      k.path(p.map((v) => up(mix(v, 0.82), 0.02)), EW.brassI, 0.55, true) // prettier-ignore
    }
    k.solid([...c, top, low], [[1, 0, 4], [2, 1, 4], [3, 2, 4], [0, 3, 4], [0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 0, 5]], { shell: 1, c: EW.brass, ink: EW.brassI, w: 1.15 }) // prettier-ignore
    for (const a of c) for (const b of [top, low]) k.rod(a, b, 0.045, 5, { c: EW.brassL, ink: EW.brassI, w: 0.5 }) // prettier-ignore
    c.forEach((a, i) =>
      k.rod(a, c[(i + 1) % 4], 0.045, 5, { c: EW.brassL, ink: EW.brassI, w: 0.5 }),
    )
    for (const a of [...c, top, low]) k.ball(...a, 0.085, { ...BRASS, n: 7, m: 5, w: 0.7 })
    k.pop()
    // what comes through them falls on the floor: eight leaning diamonds, pale at the edge
    PANES.forEach((c, i) => {
      const t = (i + 0.5) * (TAU / 8),
        d = i % 2 ? 3.3 : 2.35,
        s = i % 2 ? 0.52 : 0.42,
        [u, v] = [Math.sin(t) * d, Math.cos(t) * d],
        turn = (p) => p.map(([a, b]) => [u + a * Math.cos(t) + b * Math.sin(t), v - a * Math.sin(t) + b * Math.cos(t)]), // prettier-ignore
        kite = (e) => turn([[-s * 0.62 * e, 0], [0, -s * e], [s * 0.62 * e, 0], [0, s * 1.35 * e]]) // prettier-ignore
      k.floor(kite(1), 0.03, soft(c, 0.5))
      k.floor(kite(0.66), 0.034, soft(c, 0.24))
    })
  }, turning)
  const LONG = 5
  let t = LONG,
    calm = false
  live.moves((_, dt) => {
    if (t >= LONG) return
    t = calm ? LONG : Math.min(LONG, t + dt)
    const u = t / LONG
    turning.rotation.y = 0.32 + TAU * (u * u * (3 - 2 * u))
  })
  out.answers.push({
    id: 'octahedron',
    at: { x: 0, z: 0 },
    boxes: () => [{ x: 0, z: 0, a: 0.32, w: 1, d: 1, y: 0, h: y + r }],
    touch(how) {
      if (t >= LONG) t = 0
      calm = how.calm
      how.play('shine')
      return 'The brass octahedron turns once round, and its spots of color go round the floor.'
    },
  })
}
/** A color with so much of the floor's own in it. */
const soft = (c, t) =>
  `#${[1, 3, 5].map((i, m) => Math.round(parseInt(c.slice(i, i + 2), 16) * (1 - t) + [253, 243, 221][m] * t).toString(16).padStart(2, '0')).join('')}` // prettier-ignore
