// The cards of the story (specs/stalls/w04-town-hall-errands.md TE-02, TE-03): a picture with its numbers and a few words.
import { widthOf, wrap } from '../bakery/view/writing.js'
import { box } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, MADE } from '../shop/look.ts'
import { picture } from './pictures.ts'
import { at } from './folk.ts'
import type { Card, Errand } from './rounds.ts'
import { cardWords } from './words.ts'

const s1 = (v: number): string => v.toFixed(1)
/** How much bigger a number is than the words after it, and how far one row is from the next. */
const NUMBER = 1.24
const ROW = 1.16

/** What a card says, in as many rows as it takes, as big as its place lets it be. */
function rowsOf(said: readonly string[], w: number, h: number, dp: number) {
  const least = 13.2 * dp
  const set = (size: number): string[] => said.flatMap((t) => wrap(t, w / 1.08 - size * 0.24, size))
  const fits = (rows: readonly string[], size: number): boolean =>
    rows.length * size * ROW <= h &&
    rows.every((r) => widthOf(r, size, 700) * 1.05 + (/^\d/.test(r) ? size * 0.24 : 0) <= w)
  // Rather a row smaller than a word by itself, for as long as the letters aren't small.
  const [big, small] = [21 * dp, 15 * dp]
  for (let size = big; size > small; size -= 0.5) {
    const rows = set(size)
    if (rows.length === said.length && fits(rows, size)) return { size, rows }
  }
  let size = big
  while (size > least && !fits(set(size), size)) size = Math.max(least, size - 0.5)
  return { size, rows: set(size) }
}
/** Where a card's words begin, from its top, where it has a picture over them. */
export function pictureHigh(e: Errand, card: Card, { w, h }: Rect, dp: number): number {
  const { size, rows } = rowsOf(cardWords(e, card), w - 12 * dp, h * 0.4, dp)
  return h - rows.length * size * ROW - 7 * dp
}
export type Look = 'here' | 'gone' | 'held'
/** A card with its corner at 0, 0. `gone`: what stays behind of one that is on the lawn. */
export function cardArt(e: Errand, card: Card, { w, h }: Rect, dp: number, look: Look): string {
  const said = cardWords(e, card)
  const { size, rows } = rowsOf(said, w - 12 * dp, h * 0.4, dp)
  const high = rows.length * size * ROW
  let foot = high + 7 * dp
  const r = 13 * dp
  const edge = 5 * dp
  const room = { w: w - 2 * edge - 8 * dp, h: h - foot - edge - 7 * dp }
  // On the smallest phones there is only room for the words.
  const seen = room.h > 13 * dp
  const pic = seen ? picture(e, card, room) : { w: 1, h: 1, svg: '' }
  if (!seen) foot = (h + high) / 2
  const k = Math.min(room.w / pic.w, room.h / pic.h, 1.6 * Math.max(1, dp * 0.8))
  // Every number starts a row: the card's own, and how many are in each.
  const starts = new Set(said.map((t) => t.split(' ')[0]))
  const text = rows
    .map((row, i) => {
      const [first = '', ...rest] = row.split(' ')
      const inner =
        starts.has(first) && /^\d/.test(first)
          ? `<tspan fill="${MADE}" font-size="${s1(size * NUMBER)}">${first}</tspan> ${rest.join(' ')}`
          : row
      return `<text x="${s1(w / 2)}" y="${s1(h - foot + (i + 0.8) * size * ROW)}" font-size="${s1(size)}" text-anchor="middle" fill="${GIVEN}">${inner}</text>`
    })
    .join('')
  return (
    (look === 'gone'
      ? box(0, 0, w, h, r, { fill: '#e2f1d3', ink: '#b9cfa6', w: 3 * dp }) + '<g opacity=".42">'
      : box(3, look === 'held' ? 13 : 5, w, h, r, { fill: 'rgba(40,70,30,.28)', w: 0 }) +
        box(0, 0, w, h, r, { fill: '#fffaf0', ink: '#8a5426', w: 3.4 * dp }) +
        '<g>') +
    (seen
      ? box(edge, edge, w - 2 * edge, h - foot - edge - 2 * dp, r * 0.62, { fill: '#cdebb8', w: 0 })
      : '') +
    at(w / 2, h - foot - 4 * dp - (room.h - pic.h * k) / 2, pic.svg, k) +
    text +
    '</g>'
  )
}
