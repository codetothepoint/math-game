// What Price Tags draws its numbers on (specs/stalls/w04-price-tags.md): the tags and the holes in them, the stamps, the dollar in a
// hundred parts, and the card a fraction is on.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import {
  frac,
  fracWide,
  GIVEN,
  MADE,
  move,
  plaque,
  sign,
  sum,
  sumWide,
  TERM,
} from '../shop/look.ts'
import { cents, type Stamped, type Tag, type Verdict, type Worth } from './rounds.ts'
import { SHOWN } from './words.ts'

const s1 = (v: number): string => v.toFixed(1)
/** A tag's size, before it is made smaller. */
export const TAG = { w: 214, h: 92 } as const
/** Where the eye for its string is, from its middle. */
export const EYE = -TAG.w / 2 + 18
const SIZE = 50
const WIDE: Readonly<Record<string, number>> = { $: 33, '.': 15, _: 47 }

/** What is written on a tag, one after another, with where the middle of each is. */
function letters(t: Tag): { readonly text: string; readonly x: number; readonly hole: boolean }[] {
  const [a, b, c] = t.digits.map((d, i) => (i === t.hole ? '_' : String(d)))
  const all = ['$', a ?? '', '.', b ?? '', c ?? '']
  const wide = (s: string): number => WIDE[s] ?? 32
  let x = 15 - all.reduce((sum, s) => sum + wide(s), 0) / 2
  return all.map((text) => {
    const at = x + wide(text) / 2
    x += wide(text)
    return { text, x: at, hole: text === '_' }
  })
}
/** Where a tag's hole is, from its middle. */
export const holeAt = (t: Tag): number => letters(t).find((l) => l.hole)?.x ?? 0

export const shape = (fill = '#ffe9b8', ink = '#7a4d1c'): string => {
  const [w, h] = [TAG.w / 2, TAG.h / 2]
  return path(
    `M${s1(-w + 26)} ${s1(-h)}H${s1(w - 12)}q12 0 12 12V${s1(h - 12)}q0 12 -12 12H${s1(-w + 26)}L${s1(-w)} ${s1(h - 26)}V${s1(-h + 26)}Z`,
    { fill, ink },
  )
}
/** Where a tag was before a finger took it. */
export const empty = (): string =>
  path(
    `M${s1(-TAG.w / 2 + 26)} ${s1(-TAG.h / 2)}H${s1(TAG.w / 2)}V${s1(TAG.h / 2)}H${s1(-TAG.w / 2 + 26)}L${s1(-TAG.w / 2)} ${s1(TAG.h / 2 - 26)}V${s1(-TAG.h / 2 + 26)}Z`,
    { ink: '#2f8fd6', w: 5, more: 'stroke-dasharray="12 11" opacity=".55"' },
  )
/** PT-03: what a mouse's teeth leave of a digit's place. */
const bite = (x: number, lit: boolean, filled: boolean): string =>
  path(
    `M${s1(x - 20)} -31q6 -8 12 1q6 -9 13 0q8 -8 15 0q-5 9 1 17q-5 8 0 16q-6 9 0 17q-5 6 -1 12q-7 7 -14 0q-7 8 -13 0q-7 7 -13 -1q5 -8 0 -15q6 -9 0 -17q6 -8 1 -16q4 -7 -1 -14Z`,
    {
      fill: filled ? '#fffdf6' : '#fff4f0',
      ink: lit ? '#e8628f' : '#7a4d1c',
      w: lit ? 5.5 : 3.5,
    },
  )
/** A tag with its middle at 0, 0. `ask`: its hole is one a stamp can go to now. */
export function tagArt(
  t: Tag,
  stamp: Stamped,
  { ask = false, bare = false }: { ask?: boolean; bare?: boolean } = {},
): string {
  return (
    shape() +
    path(`M${s1(-TAG.w / 2 + 34)} ${s1(-TAG.h / 2 + 8)}H${s1(TAG.w / 2 - 16)}`, {
      ink: '#fff6da',
      w: 5,
    }) +
    oval(EYE, 0, 6.5, 6.5, { fill: '#8a5426', ink: '#7a4d1c', w: 3 }) +
    letters(t)
      .map((l) =>
        l.hole
          ? bite(l.x, ask, stamp !== null && !bare) +
            (stamp === null || bare ? '' : sign(l.x, 1, String(stamp), SIZE, MADE))
          : sign(l.x, 1, l.text, SIZE),
      )
      .join('')
  )
}
/** Round a tag that is chosen, or that is about to change places. */
export const halo = (): string =>
  box(-TAG.w / 2 - 9, -TAG.h / 2 - 9, TAG.w + 18, TAG.h + 18, 18, { ink: '#2f8fd6', w: 6.5 })

/** A stamp, as big as `r`. */
export const block = (r: Rect, d: number, up = false): string =>
  box(r.x, r.y + 6, r.w, r.h - 4, 12, { fill: '#7a4320', w: 0 }) +
  box(r.x, r.y, r.w, r.h - 4, 12, { fill: up ? '#ffcf87' : '#f2b266', ink: '#5d2f14', w: 4 }) +
  box(r.x + 8, r.y + 7, r.w - 16, r.h - 19, 7, { fill: '#fffaf0', w: 0 }) +
  sign(r.x + r.w / 2, r.y + r.h / 2 - 2, String(d), Math.min(46, r.h * 0.56, r.w * 0.62), MADE) +
  (up ? box(r.x - 4, r.y - 4, r.w + 8, r.h + 6, 15, { ink: '#2f8fd6', w: 6 }) : '')

/** SH-09: one dollar in a hundred parts, ten to a column, with `n` of them colored in: columns first, and then squares. */
export function dollar(x: number, y: number, side: number, n: number): string {
  const u = side / 10
  const [columns, squares] = [Math.floor(n / 10), n % 10]
  let s = box(x, y, side, side, 5, { fill: '#fffdf6', w: 0 })
  if (columns) s += box(x, y, columns * u, side, 0, { fill: '#8fb9d8', w: 0 })
  if (squares)
    s += box(x + columns * u, y + side - squares * u, u, squares * u, 0, { fill: '#e8955a', w: 0 })
  let across = ''
  let down = ''
  for (let i = 1; i < 10; i++) {
    across += `M${s1(x)} ${s1(y + i * u)}h${s1(side)}`
    down += `M${s1(x + i * u)} ${s1(y)}v${s1(side)}`
  }
  return (
    s +
    path(across, { ink: 'rgba(60,60,90,.28)', w: 1.4 }) +
    path(down, { ink: 'rgba(60,60,90,.6)', w: 2.2 }) +
    box(x, y, side, side, 5, { ink: INK, w: 4 })
  )
}
/** PT-10: a line round as many parts as the tag said, over the squares it stands on. More than there are runs off the end. */
export function round100(
  x: number,
  y: number,
  side: number,
  between: number,
  dollars: number,
  n: number,
): string {
  const u = side / 10
  const b = y + side
  let d = ''
  for (let i = 0; i < dollars && n > i * 100; i++) {
    const here = Math.min(100, n - i * 100)
    const [columns, squares] = [Math.floor(here / 10), here % 10]
    const x0 = x + i * (side + between)
    if (i === dollars - 1 && n > dollars * 100) {
      d += `M${s1(x0 + side + 9)} ${s1(y)}H${s1(x0)}V${s1(b)}H${s1(x0 + side + 9)}`
      continue
    }
    const top = columns ? y : b - squares * u
    d += `M${s1(x0)} ${s1(b)}V${s1(top)}h${s1(Math.max(1, columns) * u)}`
    if (columns && squares) d += `V${s1(b - squares * u)}h${s1(u)}`
    d += `V${s1(b)}Z`
  }
  const w = Math.max(3.6, Math.min(5.5, u * 0.36))
  return path(d, { ink: '#fff', w: w * 1.6 }) + path(d, { ink: TERM, w })
}

/** What a thing is worth, on its card, and under it what it is a part of, in letters of `label`. */
export function card(w: Worth, r: Rect, label: number): string {
  const foot = r.y + r.h - 5 - label * 0.55
  const [x, y] = [r.x + r.w / 2, (r.y + 4 + foot - label * 0.72) / 2]
  const back =
    path(`M${s1(x)} ${s1(r.y + 20)}L${s1(r.x + r.w * 0.82)} ${s1(r.y + r.h - 1)}`, {
      ink: '#8a5426',
      w: 7,
    }) + plaque(r.x, r.y, r.w, r.h - 5)
  if (w.as === 'square') return back
  const size = Math.min(
    w.as === 'sum' ? 40 : 46,
    (foot - label * 0.72 - r.y - 12) / 2.05,
    (r.w - 18) / given(w, 1).wide,
  )
  return back + given(w, size).draw(x, y) + word(x, foot, label, SHOWN.part)
}
/** How wide a sum of tenths and hundredths is, in the size of its letters. */
const SUM = sumWide([1], 10, 1) + 0.8 + sumWide([1], 100, 1)
function sums(
  w: { readonly tenths: number; readonly hundredths: number },
  x: number,
  y: number,
  size: number,
): string {
  const a = sum(x - (SUM * size) / 2, y, [w.tenths], 10, size, GIVEN)
  return (
    a.svg +
    sign(a.end + size * 0.4, y, '+', size * 0.95) +
    sum(a.end + size * 0.8, y, [w.hundredths], 100, size, GIVEN).svg
  )
}
/** How it was given, and how wide that is. */
function given(w: Worth, size: number): { wide: number; draw(x: number, y: number): string } {
  if (w.as === 'sum') return { wide: SUM * size, draw: (x, y) => sums(w, x, y, size) }
  if (w.as === 'part' && w.whole)
    return {
      wide: (fracWide(w.n, w.d, 1) + 0.95) * size,
      draw: (x, y) =>
        sign(x - fracWide(w.n, w.d, size) / 2, y, String(w.whole), size * 1.25) +
        frac(x + size * 0.45, y, [w.n, w.d], size),
    }
  const [n, d] = w.as === 'part' ? [w.n, w.d] : [w.n, 100]
  return { wide: fracWide(n, d, size), draw: (x, y) => frac(x, y, [n, d], size) }
}
/** PT-10: the slip under a thing's dollar, with its worth as a fraction and as a decimal: `7/100 = 0.07`. Its middle top is x, y. */
export function slip(w: Worth, x: number, y: number, size: number, high: number): string {
  const g = given(w, size)
  const n = cents(w)
  const decimal = `${String(Math.floor(n / 100))}.${String(n % 100).padStart(2, '0')}`
  const [eq, dec] = [size * 0.95, size * 2.5]
  const all = g.wide + eq + dec
  const wide = all + 18
  const [l, m] = [x - all / 2, y + high / 2]
  return (
    box(x - wide / 2 + 2, y + 4, wide, high, 8, { fill: 'rgba(80,40,30,.25)', w: 0 }) +
    box(x - wide / 2, y, wide, high, 8, { fill: '#fffaf0', ink: '#7a4518', w: 3.5 }) +
    g.draw(l + g.wide / 2, m) +
    sign(l + g.wide + eq / 2, m, '=', size) +
    sign(l + g.wide + eq + dec / 2, m, decimal, size * 1.15)
  )
}
/** How wide a slip is at a size, so that it can be kept beside others. */
export const slipWide = (w: Worth, size: number): number =>
  given(w, size).wide + size * (0.95 + 2.5) + 18

/** The tick on a tag that was right. */
export const tick = (x: number, y: number, k: number): string =>
  move(
    x,
    y,
    oval(0, 0, 21, 21, { fill: '#2f9e44', ink: '#1c5c2a', w: 4 }) +
      path('M-9 1l6 7l12 -14', { ink: '#fff', w: 6 }),
    ` scale(${k.toFixed(3)})`,
  )
/** What was the matter with a price, on a slip of its own under the tag. */
export function verdict(v: Exclude<Verdict, 'right'>, x: number, y: number, size: number): string {
  const wide = size * (v === 'low' ? 4 : 4.4) + 14
  return (
    box(x - wide / 2, y - size * 0.72, wide, size * 1.44, size * 0.6, {
      fill: '#fff3ee',
      ink: TERM,
      w: 3,
    }) + word(x, y + size * 0.34, size, SHOWN[v], TERM)
  )
}
