// The beans and what comes up from them, as SVG text (specs/stalls/w09-seed-bank.md SB-20): many plants in one line of ink, so that a
// bed of a hundred moves as lightly as one of three.
import type { Rect } from '../shop/kind.ts'
import { f, f2, oval, path, put } from '../shop/pen.ts'
import { INK } from '../shop/world-09.ts'
import { BIG } from './grow.ts'

export const LEAF = {
  old: ['#6fa85f', '#2f5a3a', '#7dbb69'],
  young: ['#a5d47c', '#3d6b35', '#c3e88f'],
} as const
const STEM = '#3f6e4a'
/** A plant's foot, and how big it is of its bed's own size. */
export interface Plant {
  readonly x: number
  readonly y: number
  readonly k: number
  /** It came up this season. */
  readonly young: boolean
}
export type Spot = readonly [x: number, y: number]
/** How the plants of a bed stand: how big one is, and where. */
export interface Stand {
  readonly s: number
  /** Small ones in rows of ten, and how much higher than wide they are drawn, to fill their rows. */
  readonly tiny: number
  readonly at: readonly Spot[]
}
const [WIDE, HIGH] = [31, 40]
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))

/** Where `n` plants stand in a bed. `most`: the most in any bed beside it, so that more plants never look like fewer. */
export function standOf(n: number, most: number, r: Rect): Stand {
  if (most > BIG) return tens(n, most, r)
  // A few may be bigger than many are, but not by so much that they look like more.
  const own = best(n, r)
  const s = Math.min(own.s, best(most, r).s * 1.5)
  const cols = Math.ceil(n / own.rows)
  const used = Math.max(1, Math.ceil(n / cols))
  const each = Math.ceil(n / used)
  const step = Math.min(r.w / each, WIDE * s * 1.9)
  const high = Math.min(r.h / used, HIGH * s * 1.12)
  return {
    s,
    tiny: 0,
    at: Array.from({ length: n }, (_, i): Spot => {
      const row = Math.floor(i / each)
      const here = Math.min(each, n - row * each)
      return [
        r.x + r.w / 2 + ((i % each) - (here - 1) / 2) * step,
        r.y + (r.h - used * high) / 2 + (row + 1) * high - (high - 35 * s) / 2,
      ]
    }),
  }
}
/** In how many rows so many plants are biggest, and how big. Three or fewer stand side by side. */
function best(n: number, r: Rect): { rows: number; s: number } {
  let it = { rows: 1, s: 0 }
  for (let rows = 1; rows <= (n > 3 ? 4 : 1); rows++) {
    const s = Math.min(r.w / Math.ceil(n / rows) / WIDE, r.h / rows / HIGH, 1.35)
    if (s > it.s + 0.01) it = { rows, s }
  }
  return it
}
/** Small, in rows of ten: one lot of rows, or two beside each other. */
function tens(n: number, most: number, r: Rect): Stand {
  const rows = Math.ceil(most / 10)
  const ways = [1, 2].map((lots) => {
    const deep = Math.ceil(rows / lots)
    const [w, h] = [r.w / (lots * 10 + (lots - 1) * 0.8), r.h / deep]
    return {
      lots,
      deep,
      w: Math.min(w, h * 1.5, 36),
      h: Math.min(h, w * 1.9, 42),
      s: Math.min(w, h, 34),
    }
  })
  const [a, b] = ways
  const way = a && b && b.s > a.s ? b : a
  if (!way) throw new Error('no way to stand')
  const { lots, deep, w, h } = way
  const lot = 10.8 * w
  const left = r.x + (r.w - (lots * lot - 0.8 * w)) / 2
  const top = r.y + (r.h - deep * h) / 2
  const s = Math.min(w, h * 1.1) / 11.4
  const tall = clamp(h / (13 * s), 0.8, 1.6)
  return {
    s,
    tiny: tall,
    at: Array.from({ length: n }, (_, i): Spot => {
      const row = Math.floor(i / 10)
      return [
        left + Math.floor(row / deep) * lot + ((i % 10) + 0.5) * w,
        top + ((row % deep) + 0.5) * h + 5 * s * tall,
      ]
    }),
  }
}

const SIDES = [
  [-1, -9, -1],
  [1, -14, 1],
  [-1, -20, -1],
  [1, -26, 1],
] as const
/** A line of ink from a foot, in its own units. */
const at =
  (p: Plant, s: number, tall = 1) =>
  (x: number, y: number): string =>
    `${f(p.x + x * s * p.k)} ${f(p.y + y * s * p.k * tall)}`
const leaves = (q: (x: number, y: number) => string): string =>
  SIDES.map(
    ([a, b, t]) =>
      `M${q(a, b)}Q${q(a + t * 6, b - 10)} ${q(a + t * 14, b - 5)}Q${q(a + t * 9, b + 4)} ${q(a, b)}z`,
  ).join('')
const sprout = (q: (x: number, y: number) => string): string =>
  `M${q(0, -3)}Q${q(-1, -9)} ${q(-5.4, -8.6)}Q${q(-4.6, -3)} ${q(0, -3)}zM${q(0, -3)}Q${q(1, -10.4)} ${q(5.4, -9.6)}Q${q(4.8, -3.4)} ${q(0, -3)}z`

/** All of a bed's plants. */
export function plants(all: readonly Plant[], s: number, tiny = 0): string {
  const seen = all.filter((p) => p.k > 0.03)
  const [first] = seen
  if (!first) return ''
  const some = (young: boolean): readonly Plant[] => seen.filter((p) => p.young === young)
  const stems = seen
    .map((p) => {
      const q = at(p, s, tiny || 1)
      return tiny ? `M${q(0, 0.5)}L${q(0, -4)}` : `M${q(0, 2)}Q${q(-1, -14)} ${q(1, -28)}`
    })
    .join('')
  let out = path(stems, { ink: tiny ? '#8fbf74' : STEM, w: tiny ? Math.max(1.1, 1.3 * s) : 3 * s })
  for (const young of [false, true]) {
    const lot = some(young)
    if (!lot.length) continue
    const [fill, ink, small] = LEAF[young ? 'young' : 'old']
    const d = lot.map((p) => (tiny ? sprout : leaves)(at(p, s, tiny || 1))).join('')
    out += tiny
      ? path(d, s > 0.95 ? { fill: small, ink: '#24452c', w: 0.8 * s } : { fill: small })
      : path(d, { fill, ink, w: 1.5 * s })
  }
  return out
}
/** One by itself, or a few that overlap. */
export const plant = (x: number, y: number, k: number, young = false): string =>
  plants([{ x, y, k: 1, young }], k)
/** What the mice leave of one. */
export const stub = (x: number, y: number, k: number): string =>
  put(
    x,
    y,
    k,
    path('M0 2Q-1 -5 0 -11', { ink: STEM, w: 3 }) +
      path('M0 -5Q5 -11 9 -10L7 -6L9 -4Q5 -1 0 -5z', { fill: '#b9a86a', ink: '#6b5a30', w: 1.4 }),
  )
/** A mouse, looking left, its feet at 0, 0. */
export const mouse = (x: number, y: number, k: number, flip = false): string =>
  `<g transform="translate(${f(x)} ${f(y)}) scale(${f2(flip ? -k : k)} ${f2(k)})">` +
  path('M13 -4Q23 -3 24 -11Q25 -17 30 -15', { ink: '#8d6f78', w: 2 }) +
  path('M-15 -3Q-15 -7 -8 -11Q-1 -17 7 -15Q15 -12 14 -4Q14 0 9 0H-11Q-15 0 -15 -3z', {
    fill: '#b7aab4',
    ink: INK,
    w: 1.9,
  }) +
  oval(-3.5, -14, 4.4, 4.8, { fill: '#e6c4c8', ink: INK, w: 1.7 }) +
  oval(-9.5, -6.8, 1.3, 1.5, { fill: INK }) +
  oval(-15.4, -3.6, 1.5, 1.4, { fill: INK }) +
  '</g>'
/** A bean, lying a little askew. */
export const bean = (x: number, y: number, k: number, turn = 29): string =>
  put(
    x,
    y,
    k,
    path('M-7 1Q-8 -6 0 -5.5T8 0Q8 6 3 5Q0 2.5 -3 4.5Q-7 5 -7 1z', {
      fill: '#c9714e',
      ink: '#5a2430',
      w: 1.6,
    }) + path('M-3 -3Q0 -4.5 3 -2.5', { ink: 'rgba(255,255,255,.7)', w: 1.4 }),
    turn,
  )
