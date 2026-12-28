// Level 4's machine (specs/stalls/w04-garden-plots.md GP-18): a planter that digs rows of one length, seen as it comes towards us,
// and the trailer behind it that takes the trays.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, sign } from '../shop/look.ts'
import { hole } from './garden.ts'
import { at } from './plants.ts'
import { fit } from './scene.ts'
import { rowsOf } from './words.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)
const RED = ['#f0593e', '#ff8a6b', '#7c2417'] as const

/** One of the arms that dig, its point at 0, 0, for squares 44 wide. */
const arm =
  path('M0 -34V-12', { ink: '#33465a', w: 10 }) +
  path('M0 -34V-12', { ink: '#aebdc9', w: 4.6 }) +
  path('M-10 -15H10L0 3Z', { fill: '#dfe8ef', ink: INK, w: 3 })
/**
 * The machine with its arms over a row of `n` squares of width `c`, the row's middle at 0, 0. `dig` runs from 0 to 1 and puts the
 * arms down and up again; `roll` turns its wheels.
 */
export function machine(n: number, c: number, dig = 0, roll = 0, glad = false): string {
  const w = n * c
  const k = Math.min(1.25, Math.max(0.62, c / 44))
  const down = Math.sin(Math.min(1, dig) * Math.PI) * 9 * k
  const body = Math.min(w * 0.72, 190 * k)
  const top = -(46 * k) - 8
  const wheel = (x: number): string => {
    let treads = ''
    for (let i = 0; i < 4; i++) {
      const y = top - 8 * k - ((i * 14 + roll * 40) % 56) * k + 10 * k
      treads += `M${f(x - 10 * k)} ${f(y)}h${f(20 * k)}`
    }
    return (
      box(x - 14 * k, top - 58 * k, 28 * k, 72 * k, 11 * k, {
        fill: '#454052',
        ink: '#1d1926',
        w: 3.6,
      }) + path(treads, { ink: '#6d667e', w: 4 * k })
    )
  }
  let arms = ''
  for (let i = 0; i < n; i++) arms += at((i - (n - 1) / 2) * c, down - 2, k, arm)
  const [eye, by] = [body * 0.25, top - 27 * k]
  return (
    wheel(-body / 2 - 15 * k) +
    wheel(body / 2 + 15 * k) +
    path(
      `M${f(-body / 2)} ${f(top + 6)}V${f(top - 44 * k)}Q${f(-body / 2)} ${f(top - 62 * k)} ${f(-body / 2 + 20 * k)} ${f(top - 62 * k)}H${f(body / 2 - 20 * k)}Q${f(body / 2)} ${f(top - 62 * k)} ${f(body / 2)} ${f(top - 44 * k)}V${f(top + 6)}Z`,
      { fill: RED[0], ink: RED[2], w: 4 },
    ) +
    path(`M${f(-body / 2 + 16 * k)} ${f(top - 54 * k)}H${f(body / 2 - 16 * k)}`, {
      ink: RED[1],
      w: 5 * k,
    }) +
    // Lamps for eyes, and a grin.
    [-eye, eye]
      .map(
        (x) =>
          oval(x, by, 15 * k, 15 * k, { fill: '#fffbe6', ink: RED[2], w: 3.6 }) +
          (glad
            ? path(`M${f(x - 7 * k)} ${f(by + 2 * k)}q${f(7 * k)} ${f(-10 * k)} ${f(14 * k)} 0`, {
                w: 4 * k,
              })
            : oval(x + 2 * k, by + 3 * k, 5.4 * k, 6.6 * k, { fill: INK, w: 0 }) +
              oval(x + 4 * k, by, 2 * k, 2 * k, { fill: '#fff', w: 0 })),
      )
      .join('') +
    path(
      `M${f(-15 * k)} ${f(top - 14 * k)}q${f(15 * k)} ${f(glad ? 17 * k : 11 * k)} ${f(30 * k)} 0Z`,
      { fill: '#7c2417', ink: RED[2], w: 3 },
    ) +
    // The bar that carries the arms.
    arms +
    box(-w / 2 - 6 * k, top - 3 + down * 0.4, w + 12 * k, 17 * k, 7 * k, {
      fill: '#ffc93c',
      ink: '#7a4d00',
      w: 4,
    }) +
    path(`M${f(-w / 2 + 6 * k)} ${f(top + 2 + down * 0.4)}h${f(w - 12 * k)}`, {
      ink: '#ffe79a',
      w: 3.4 * k,
    })
  )
}
/** The planter as it stands at the start: its sign, and one row dug under it. `least` is the smallest letters. */
export function parked(r: Rect, n: number, least: number): string {
  const c = Math.min(58, (r.w - 34) / n)
  const k = Math.min(1.25, Math.max(0.62, c / 44))
  const x = r.x + r.w / 2
  const deep = c * 0.92
  const need = 116 * k + 8 + deep / 2
  const text = rowsOf(n)
  const h = Math.min(62, Math.max(least * 1.7, r.h - need - deep / 2 - 10))
  const spare = Math.max(0, r.h - need - deep / 2 - h - 6)
  const y = r.y + r.h - deep / 2 - 6 - spare / 2
  const size = fit(text, Math.min(r.w - 20, 260), h, 44)
  const w = text.length * size * 0.56 + 34
  let row = ''
  for (let i = 0; i < n; i++) row += at(x + (i - (n - 1) / 2) * c, y, c / 50, hole)
  const top = y - 112 * k - 14
  return (
    path(
      `M${f(x - (n * c) / 2 - 8)} ${f(y - deep / 2)}h${f(n * c + 16)}q8 0 8 8v${f(deep - 16)}q0 8 -8 8h${f(-n * c - 16)}q-8 0 -8 -8v${f(16 - deep)}q0 -8 8 -8Z`,
      { fill: '#a46a3e', ink: '#5d3417', w: 4 },
    ) +
    row +
    path(
      `M${f(x - w * 0.3)} ${f(top + 14)}V${f(top - 14)}M${f(x + w * 0.3)} ${f(top + 14)}V${f(top - 14)}`,
      { ink: '#6e3c17', w: 8 },
    ) +
    `<g transform="translate(${f(x)} ${f(y)})">${machine(n, c)}</g>` +
    box(x - w / 2, top - h, w, h, 11, { fill: '#fff3d0', ink: '#8a5426', w: 4 }) +
    sign(x, top - h / 2, text, size, GIVEN)
  )
}

/** The trailer: a deck on wheels, hitched to whatever is at its left. */
export function wagon(r: Rect, lit: boolean, bare: boolean): string {
  const y = deck(r)
  const wheel = (x: number): string =>
    oval(x, y + 32, 23, 23, { fill: '#454052', ink: '#1d1926', w: 4 }) +
    oval(x, y + 32, 9.5, 9.5, { fill: '#ffc93c', ink: '#7a4d00', w: 3 })
  const [l, w] = [r.x + 34, r.w - 40]
  return (
    path(`M${f(r.x - 120)} ${f(y + 12)}H${f(l + 6)}`, { ink: '#33465a', w: 11 }) +
    path(`M${f(r.x - 120)} ${f(y + 12)}H${f(l + 6)}`, { ink: '#aebdc9', w: 5 }) +
    wheel(l + w * 0.2) +
    wheel(l + w * 0.8) +
    box(l, y, w, 24, 8, { fill: RED[0], ink: RED[2], w: 4 }) +
    path(`M${f(l + 14)} ${f(y + 7)}h${f(w - 28)}`, { ink: RED[1], w: 4 }) +
    path(`M${f(l + 4)} ${f(y)}V${f(y - 34)}M${f(l + w - 4)} ${f(y)}V${f(y - 34)}`, {
      ink: RED[2],
      w: 9,
    }) +
    path(`M${f(l + 4)} ${f(y)}V${f(y - 34)}M${f(l + w - 4)} ${f(y)}V${f(y - 34)}`, {
      ink: RED[1],
      w: 3.6,
    }) +
    (bare || lit
      ? box(l + 22, r.y + 14, w - 44, y - r.y - 24, 14, {
          fill: lit ? 'rgba(255,240,150,.75)' : 'rgba(255,253,244,.35)',
          ink: lit ? '#1463a8' : '#5d8f42',
          w: 4,
          more: 'stroke-dasharray="12 11"',
        }) + pointer(l + w / 2, r.y + 14 + (y - r.y - 24) / 2, Math.min(1.5, (y - r.y) / 90))
      : '')
  )
}
const deck = (r: Rect): number => r.y + r.h - 62
/** An arrow down: this is where they go. */
const pointer = (x: number, y: number, k: number): string =>
  at(x, y, k, path('M-11 -26H11V0H24L0 26L-24 0H-11Z', { fill: '#fffdf4', ink: '#4a7d33', w: 4.6 }))
/** Where the j-th of so many trays stands on it. */
export function place(r: Rect, j: number, many: number): Rect {
  const y = deck(r)
  const [l, w] = [r.x + 46, r.w - 64]
  const slot = w / Math.max(3, many)
  const tw = slot - 8
  const h = Math.min(tw * 1.02, y - r.y - 8)
  return { x: l + (w - slot * many) / 2 + j * slot + 4, y: y - h + 1, w: tw, h }
}
