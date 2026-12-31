// Why it came out so (specs/stalls/w04-festival-planner.md FV-10): what is on each board added up in the smaller unit, on a card.
import { box, path } from '../../town-games/draw.ts'
import { widthOf, wrap } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, MADE } from '../shop/look.ts'
import type { Script } from './timing.ts'
import { addends, neededOf, signOf, sumOf, totalOf } from './words.ts'

const RED = '#c22f1c'
const GREEN = '#2f8f3e'
interface Row {
  readonly text: string
  readonly fill: string
  /** How big its letters are beside the sum's. */
  readonly k: number
  /** A little room over it. */
  readonly gap: boolean
  readonly tick: boolean
}
/** How the boards' names stand with their sums: over them, before them, or not at all where a card is under its own board. */
export type Naming = 'over' | 'before' | 'none'
function rows(
  s: Script,
  boards: readonly number[],
  naming: Naming,
  w: number,
  size: number,
  least: number,
): readonly Row[] {
  const { j, v } = s
  const out: Row[] = []
  const add = (text: string, fill: string, k: number, gap: boolean, tick = false): void => {
    const its = Math.max(least, size * k)
    // One that is too long goes on from its sign.
    const [a = '', b] = text.split(' = ')
    const parted =
      b !== undefined && widthOf(text, its, 700) > w ? [...wrap(a, w, its), `= ${b}`] : null
    const all = parted ?? wrap(text, w, its)
    all.forEach((t, i) =>
      out.push({ text: t, fill, k, gap: gap && i === 0, tick: tick && i === all.length - 1 }),
    )
  }
  boards.forEach((b, i) => {
    const fine = v.ends[b] === 'just'
    const [sum, total] = [addends(j, s.w, b), totalOf(j, v, b)]
    const one = sumOf(j, s.w, v, b)
    const [name] = signOf(j, b)
    const room = w - (fine ? size * 1.5 : 0)
    const named = naming === 'before' && j.boards.length > 1
    if (naming === 'over' && j.boards.length > 1) add(name, GIVEN, 0.8, i > 0)
    if (named) add(`${name} ${one}`, MADE, 1, i > 0, fine)
    else if (widthOf(one, size, 700) <= room) add(one, MADE, 1, false, fine)
    else {
      add(sum, MADE, 1, false)
      add(total, MADE, 1, false, fine)
    }
    if (!fine) add(neededOf(j, b), RED, 0.88, false)
  })
  return out
}
const tooLong = (s: Script, b: number, w: number, size: number): boolean =>
  widthOf(addends(s.j, s.w, b), size, 700) > w ||
  (s.v.ends[b] !== 'just' &&
    widthOf(neededOf(s.j, b).split(' = ')[0] ?? '', size * 0.88, 700) > w) ||
  widthOf(totalOf(s.j, s.v, b), size, 700) + (s.v.ends[b] === 'just' ? size * 1.6 : 0) > w
/** The card in a room, no higher than it has to be. `mid`: in the middle of it, from its top. */
export function sumCard(
  s: Script,
  boards: readonly number[],
  naming: Naming,
  r: Rect,
  dp: number,
  most: number,
  mid: boolean,
): { readonly svg: string; readonly h: number } {
  const pad = 12 * dp
  let size = most
  const oneRow = (b: number, its: number): boolean =>
    widthOf(`${signOf(s.j, b)[0]} ${sumOf(s.j, s.w, s.v, b)}`, its, 700) + its * 1.5 <=
    r.w - 2 * pad
  if (naming === 'before' && s.j.boards.length > 1) {
    while (size > 15 * dp + 0.01 && !boards.every((b) => oneRow(b, size))) size -= 0.5 * dp
  }
  const how = naming === 'before' && !boards.every((b) => oneRow(b, size)) ? 'over' : naming
  const make = (): readonly Row[] => rows(s, boards, how, r.w - 2 * pad, size, 14 * dp)
  // Letters a little smaller are better than a sum in pieces.
  while (size > 15.5 * dp + 0.01 && boards.some((b) => tooLong(s, b, r.w - 2 * pad, size)))
    size -= 0.5 * dp
  let all = make()
  const line = (t: Row): number => Math.max(14 * dp, size * t.k) * 1.26
  const high = (): number =>
    all.reduce((h, t) => h + line(t) + (t.gap ? size * 0.4 : 0), 0) + 2 * pad - 6 * dp
  while (high() > r.h && size > 14 * dp) {
    size -= 0.5 * dp
    all = make()
  }
  const letters = (t: Row): number => Math.max(14 * dp, size * t.k)
  const wide = mid
    ? Math.min(
        r.w,
        Math.max(...all.map((t) => widthOf(t.text, letters(t), 700) + (t.tick ? size * 1.5 : 0))) +
          2 * pad +
          6 * dp,
      )
    : r.w
  const h = high()
  const x = mid ? r.x + (r.w - wide) / 2 : r.x
  const { y } = r
  let at = y + pad - 3 * dp
  let out =
    box(x + 2 * dp, y + 4 * dp, wide, h, 11 * dp, { fill: 'rgba(40,24,50,.26)', w: 0 }) +
    box(x, y, wide, h, 11 * dp, {
      fill: '#fffdf4',
      ink: boards.every((b) => s.v.ends[b] === 'just') ? GREEN : '#8a5426',
      w: 3 * dp,
    })
  for (const t of all) {
    const its = letters(t)
    if (t.gap) at += size * 0.4
    const its1 = line(t)
    const text = widthOf(t.text, its, 700)
    const left = mid ? x + (wide - text - (t.tick ? size * 1.4 : 0)) / 2 : x + pad
    out += `<text x="${left.toFixed(1)}" y="${(at + its1 / 2 + its * 0.355).toFixed(1)}" font-size="${its.toFixed(1)}" fill="${t.fill}">${t.text}</text>`
    if (t.tick) out += tick(left + text + size * 0.85, at + its1 / 2, size * 0.62)
    at += its1
  }
  return { svg: out, h }
}
/** PT-04. */
export const tick = (x: number, y: number, r: number): string =>
  `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="#38a548" stroke="#17532a" stroke-width="${(r * 0.2).toFixed(1)}"/>` +
  path(
    `M${(x - r * 0.45).toFixed(1)} ${(y + r * 0.02).toFixed(1)}l${(r * 0.33).toFixed(1)} ${(r * 0.36).toFixed(1)}l${(r * 0.6).toFixed(1)} ${(-r * 0.72).toFixed(1)}`,
    { ink: '#fff', w: r * 0.28 },
  )
