// Equilibria's land. Every cliff in the world is cut through the same layers at the same heights, as real layers are, because it
// was all one plateau once (specs/design/world-09/look.md §2, §3).
import { lerp, rnd } from './look.js'

/** The ground's colors, the layers' and the rock's outline. */
export const S = {
  red: '#c9775c',
  redD: '#b5644f',
  cream: '#ecd8b6',
  rose: '#dc9f84',
  plum: '#96728a',
  ochre: '#dfb074',
  grey: '#b9a3a6',
  ink: '#5a3346',
  top: '#e7cfa2',
  top2: '#dcc190',
  sage: '#a8b98a',
  sage2: '#95aa7c',
}
// from the bottom up, over and over: how thick, and its color
const BANDS = [
  [0.5, S.plum],
  [0.28, S.cream],
  [0.62, S.redD],
  [0.2, S.ochre],
  [0.5, S.rose],
  [0.22, S.cream],
  [0.7, S.red],
  [0.3, S.ochre],
  [0.45, S.rose],
  [0.2, S.cream],
  [0.6, S.redD],
  [0.3, S.grey],
]
/** The layers between two heights: [from, to, color, which]. k: how much thicker they are drawn, up close. */
export function strata(y0, y1, k = 1) {
  const r = []
  for (let y = -6, i = 0; y < y1; i++) {
    const [t, c] = BANDS[i % BANDS.length],
      b = y + t * k
    if (b > y0 + 1e-6) r.push([Math.max(y, y0), Math.min(b, y1), c, i])
    y = b
  }
  return r
}
/** An outline that nobody drew with a compass. */
export const blob = (x, z, a, b, seed, n = 40, j = 0.1) => {
  const q = rnd(seed),
    waves = [1, 2, 3, 4, 5].map((i) => [i, q() * 6.28, (j * (q() * 0.9 + 0.3)) / Math.sqrt(i)])
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * Math.PI
    let r = 1
    for (const [m, p, s] of waves) r += s * Math.cos(m * t + p)
    return [x + Math.cos(t) * a * r, z + Math.sin(t) * b * r]
  })
}
export const scale = (p, s, cx, cz) => p.map(([x, z]) => [cx + (x - cx) * s, cz + (z - cz) * s])
/**
 * A mesa, a butte or a bluff: stacked plates, each with a small ledge of its own. flush: for a place on its outline, how much of the
 * ledges of its upper layers is cut off there, from 0 to 1, and how wide they are then for the outline's 1.
 */
export function rock(
  k,
  poly,
  y0,
  y1,
  { cx, cz, flare = 0.05, top = S.top, ledge = 0.03, band = 1, w = 0.9, seed = 5, flush } = {},
) {
  const q = rnd(seed),
    layers = strata(y0, y1, band),
    // how much wider than the outline each one is, and the highest
    wide = layers.map(
      ([, b, , i]) => 1 + (y1 - b) * flare + (i % 3 === 0 ? ledge : 0) + q() * 0.012,
    ),
    cut = poly.map((p) => flush?.(p) ?? [0, 1])
  layers.forEach(([a, b, c], n) => {
    const off = y1 - b < 0.7 ? 1 : 0,
      line = poly.map((p, j) => scale([p], lerp(wide[n], cut[j][1], cut[j][0] * off), cx, cz)[0])
    k.plate(line, a - 0.01, b, {
      c: n === layers.length - 1 ? top : c,
      sc: c,
      ink: S.ink,
      w,
      edge: 0.5,
    })
  })
}
/** One rock standing on another. */
export function hoodoo(k, x, y, z, s = 1, lean = 0) {
  k.push().move(x, y, z).size(s).rz(lean)
  let h = 0
  for (const [r, t, c] of [
    [0.42, 0.3, S.redD],
    [0.34, 0.34, S.rose],
    [0.26, 0.3, S.red],
    [0.2, 0.24, S.cream],
  ]) {
    k.cyl(0, h, 0, r, r * 0.86, t, 9, { c, ink: S.ink, turn: h * 3 })
    h += t
  }
  k.soft(0, h + 0.34, 0, 0.72, 0.4, 0.6, 0.62, {
    c: S.red,
    ink: S.ink,
    n: 14,
    m: 8,
    at: (_, b) => (b > 0.25 ? S.ochre : b < -0.45 ? S.redD : S.red),
  })
  k.pop()
}
