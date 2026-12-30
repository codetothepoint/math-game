// Words with numbers in them that have a color of their own (specs/stalls/w09-culture-room.md CR-04, CR-45): a goal, a fact or a story,
// set in rows, each number on a chip that is the same color wherever that number is.
import { widthOf } from '../bakery/view/writing.js'

export interface Chip {
  readonly chip: string
  readonly fill: string
  readonly ink: string
  /** Not true yet: only an outline in dashes (TS-58). */
  readonly open?: boolean
  /** An exponent of what stands before it: smaller, and clearly raised (w09-hollow-shops.md HS-04). */
  readonly up?: boolean
  /** A line of math in the chip's place, such as a rule to follow (TS-58): `chip` is then only how it is said. */
  readonly drawn?: Drawn
}
/** What draws itself in a row: its left edge at x, and the middle of its letters at y. */
export interface Drawn {
  size(size: number): { readonly w: number; readonly up: number; readonly down: number }
  draw(x: number, y: number, size: number): string
}
/** TS-58: what a round has to come to. Dashed and pale until it does, and then in the shop's own color for a goal. */
export const goalChip = (
  words: string,
  got: boolean,
  { fill, ink }: { readonly fill: string; readonly ink: string },
): Chip =>
  got ? { chip: words, fill, ink } : { chip: words, fill: '#fff3d6', ink: '#8f5d0e', open: true }
const DASHES = '#c4861d'
/** Words, or a number on its chip. A chip has a space round it only where the words beside it have one. */
export type Bit = string | Chip

const f = (v: number): string => String(Math.round(v * 10) / 10)
export const chipWide = (words: string, size: number): number =>
  widthOf(words, size, 700) + size * 0.8
/** How high a chip is, for letters of a size. */
export const CHIP = 1.34
/** An exponent's letters, and how far its middle is over the middle of its row's. */
const [UP, RAISE] = [0.72, 0.66]
/** Never too small to read, where the row itself is small. */
const raised = (size: number): number => Math.max(Math.min(size, 12.5), size * UP)
/** How much higher a row is for an exponent in it. */
export const OVER = 0.42
export const lifted = (row: Row): boolean =>
  row.tokens.some(({ it }) => typeof it !== 'string' && it.up === true)
/** How much room a row has over and under the middle of its letters. */
export function roomOf(row: Row, size: number): { readonly up: number; readonly down: number } {
  let [up, down] = [size * (lifted(row) ? 0.71 + OVER : 0.71), size * 0.71]
  for (const { it } of row.tokens) {
    if (typeof it === 'string' || !it.drawn) continue
    const its = it.drawn.size(size)
    up = Math.max(up, its.up + 1)
    down = Math.max(down, its.down + 1)
  }
  return { up, down }
}
/** What a chip is on: its color and its edge, in dashes while it isn't true yet (TS-58). */
export const frame = (
  x: number,
  y: number,
  w: number,
  h: number,
  size: number,
  { fill, open }: Pick<Chip, 'fill' | 'open'>,
  edge: string,
): string =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${f(size * 0.42)}" fill="${fill}" stroke="${open ? DASHES : edge}" stroke-width="${f(Math.max(1.6, size * 0.085))}"${open ? ` stroke-dasharray="${f(size * 0.3)} ${f(size * 0.17)}"` : ''}/>`
/** A chip with its left edge at x and its middle at y. */
export function chip(x: number, y: number, size: number, it: Chip, edge: string): string {
  if (it.drawn) return it.drawn.draw(x, y, size)
  if (it.up) return chip(x, y - size * RAISE, raised(size), { ...it, up: false }, edge)
  const w = chipWide(it.chip, size)
  const h = size * CHIP
  return (
    frame(x, y - h / 2, w, h, size, it, edge) +
    `<text x="${f(x + w / 2)}" y="${f(y + size * 0.355)}" text-anchor="middle" font-size="${f(size)}" fill="${it.ink}">${it.chip}</text>`
  )
}

interface Token {
  readonly it: Bit
  readonly w: number
  /** Whether there is a space before it: it can start a new row only then. */
  readonly space: boolean
}
export interface Row {
  readonly tokens: readonly Token[]
  readonly w: number
}
export function rowsOf(bits: readonly Bit[], width: number, size: number): Row[] {
  const gap = widthOf(' ', size, 700)
  const tokens: Token[] = []
  let space = false
  for (const it of bits) {
    if (typeof it !== 'string') {
      const w = it.drawn?.size(size).w ?? chipWide(it.chip, it.up ? raised(size) : size)
      tokens.push({ it, w, space })
      space = false
      continue
    }
    for (const part of it.split(/( )/)) {
      if (part === ' ') space = true
      else if (part) {
        tokens.push({ it: part, w: widthOf(part, size, 700), space })
        space = false
      }
    }
  }
  // What has no space between goes on the same row.
  const words: Token[][] = []
  for (const t of tokens) {
    const last = words.at(-1)
    if (last && !t.space) last.push(t)
    else words.push([t])
  }
  const rows: { tokens: Token[]; w: number }[] = []
  for (const word of words) {
    const w = word.reduce((sum, t) => sum + t.w, 0)
    const row = rows.at(-1)
    if (row && row.w + gap + w <= width) {
      row.tokens.push(...word)
      row.w += gap + w
    } else rows.push({ tokens: [...word], w })
  }
  return rows
}
/** The same in as many rows, each as long as the others as far as that goes, so that none is a word by itself. */
export function evenRows(bits: readonly Bit[], width: number, size: number): Row[] {
  let rows = rowsOf(bits, width, size)
  for (let less = width - size / 2; less > width / 3 && rows.length > 1; less -= size / 2) {
    const tighter = rowsOf(bits, less, size)
    if (tighter.length > rows.length || widest(tighter) > less) break
    rows = tighter
  }
  return rows
}
export const widest = (rows: readonly Row[]): number => Math.max(0, ...rows.map((r) => r.w))
/** A row from x, with its middle at y. */
export function rowAt(
  row: Row,
  x: number,
  y: number,
  size: number,
  { ink, edge }: { readonly ink: string; readonly edge: string },
): string {
  const gap = widthOf(' ', size, 700)
  let at = x
  let out = ''
  let words: { x: number; text: string } | null = null
  const put = (): void => {
    if (words)
      out += `<text x="${f(words.x)}" y="${f(y + size * 0.355)}" text-anchor="start" font-size="${f(size)}" fill="${ink}">${words.text}</text>`
    words = null
  }
  row.tokens.forEach((t, i) => {
    const space = i > 0 && t.space
    if (space) at += gap
    if (typeof t.it === 'string') {
      if (words) words.text += (space ? ' ' : '') + t.it
      else words = { x: at, text: t.it }
    } else {
      put()
      out += chip(at, y, size, t.it, edge)
    }
    at += t.w
  })
  put()
  return out
}
/** The same, as somebody would read it out. */
export const spoken = (bits: readonly Bit[]): string =>
  bits.map((b) => (typeof b === 'string' ? b : b.chip)).join('')
