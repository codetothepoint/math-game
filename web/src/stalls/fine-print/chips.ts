// A price on its chip, which may have a raised exponent in it (specs/stalls/w09-hollow-shops.md HS-02, HS-04), and a chip that is
// crossed off.
import { box, f, path, see, wide } from '../shop/pen.ts'
import { MEANS } from '../shop/hollow.ts'
import { script, scriptSize, type Script } from '../shop/script.ts'
import { INK } from '../shop/world-09.ts'
import type { Ink, Piece } from './bill.ts'

export const COLOR: Readonly<Record<Ink, string>> = {
  ink: INK,
  teal: MEANS.much,
  coral: MEANS.every,
  blue: MEANS.times,
  plum: MEANS.once,
  gold: MEANS.goal,
}
export const lineOf = (text: readonly Piece[]): Script =>
  text.map((p) => (p.up ? { up: [p.text] } : p.text))
/** How high a chip is, for letters of a size. */
export const CHIPS = 1.36
const raised = (text: readonly Piece[]): boolean => text.some((p) => p.up)
export const piecesWide = (text: readonly Piece[], size: number): number =>
  scriptSize(lineOf(text), size).w + size * 0.8
/** With its left edge at x and its middle at y. An exponent has a little more room over it. */
export function piecesChip(
  x: number,
  y: number,
  size: number,
  text: readonly Piece[],
  ink: Ink,
): string {
  const [w, h] = [piecesWide(text, size), size * CHIPS]
  const over = raised(text) ? size * 0.22 : 0
  return (
    box(x, y - h / 2 - over, w, h + over, size * 0.42, {
      fill: COLOR[ink],
      ink: INK,
      w: size > 18 ? 2.2 : 1.8,
    }) + script(lineOf(text), x + size * 0.4, y + 0.3, size, { ink: '#fff' })
  )
}
const RED = '#d23b2f'
/** A red stroke from the lower left to the upper right, as much of it as `k`. */
export function stroke(
  x: number,
  y: number,
  w: number,
  h: number,
  k: number,
  line: number,
): string {
  if (k <= 0) return ''
  const e = Math.min(1, k)
  const d = `M${f(x)} ${f(y + h)}L${f(x + w * e)} ${f(y + h * (1 - e))}`
  return path(d, { ink: 'rgba(255,250,240,.92)', w: line + 3 }) + path(d, { ink: RED, w: line })
}
/** What a crossed-off price stands on. */
export const BLANK = '#fff7ea'
/** Letters that a stroke runs behind: with an edge of paper round each, so that they can still be read (FP-03). */
export const clear = (inner: string, size: number, edge = BLANK): string =>
  `<g stroke="${edge}" stroke-width="${f(size * 0.15)}" stroke-linejoin="round" paint-order="stroke">${inner}</g>`
/** Paper over a decimal point, between the stroke and the letters: a bit of red there would read as a second point, 1:2 for 1.2 (FP-03). */
export function overPoint(text: readonly Piece[], x: number, y: number, size: number): string {
  const said = text[0]?.text ?? ''
  const at = said.indexOf('.')
  if (at < 0) return ''
  const from = x + wide(said.slice(0, at), size)
  return box(from - 1, y - size * 0.42, wide('.', size) + 2, size * 0.56, 0, { fill: BLANK })
}
/**
 * A chip as far crossed off as `k`: its color goes to its edge and its letters, and the stroke runs behind those. What was crossed
 * off is what a miss is about, so it is read as well as before.
 */
export function struckChip(
  x: number,
  y: number,
  size: number,
  text: readonly Piece[],
  ink: Ink,
  k: number,
): string {
  if (k <= 0) return piecesChip(x, y, size, text, ink)
  const [w, h] = [piecesWide(text, size), size * CHIPS]
  const over = raised(text) ? size * 0.22 : 0
  return (
    see(1 - k, piecesChip(x, y, size, text, ink)) +
    see(
      k,
      box(x, y - h / 2 - over, w, h + over, size * 0.42, {
        fill: BLANK,
        ink: COLOR[ink],
        w: size > 18 ? 2 : 1.6,
        more: 'stroke-opacity=".6"',
      }),
    ) +
    stroke(
      x - 7,
      y - size * 0.44,
      w + 14,
      size * 0.88,
      k,
      Math.max(2.8, Math.min(4.4, size * 0.15)),
    ) +
    see(
      k,
      overPoint(text, x + size * 0.4, y, size) +
        clear(script(lineOf(text), x + size * 0.4, y + 0.3, size, { ink: COLOR[ink] }), size),
    )
  )
}
