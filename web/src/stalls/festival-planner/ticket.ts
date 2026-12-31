// A ticket: a picture, a name and how much it is (specs/stalls/w04-festival-planner.md FV-02), and amounts as they are written, with their
// fractions stacked. Sizes are in the drawing's units, and `dp` is one dp of those.
import { box, INK, path, word } from '../../town-games/draw.ts'
import { fracSvg, widthOf } from '../bakery/view/writing.js'
import { MADE, move } from '../shop/look.ts'
import { BREAK, briefly, type Word } from './amount.ts'
import { picture, SIZE } from './pictures.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
/** Tints behind the pictures, one for each ticket of a round, and the strong color that goes with each. */
export const TINT = ['#ffdca3', '#bfe3f7', '#cbeeb6', '#f9c6d2', '#dccff6', '#fff1a6'] as const
export const STRONG = ['#e8862a', '#2f82c4', '#4d9a3f', '#d64f78', '#7b51bd', '#b58a00'] as const
export const PINNED = '#d5dbe2'
export const tintOf = (i: number | null): string =>
  i === null ? PINNED : (TINT[i % TINT.length] ?? '#fff')
export const strongOf = (i: number | null): string =>
  i === null ? '#66727f' : (STRONG[i % STRONG.length] ?? INK)

// ── amounts ──
/** The least that letters are, in dp. */
export const LEAST = 14
/** A stacked fraction's own letters, beside words of a size. */
const digits = (size: number, dp: number): number => Math.max(LEAST * dp, size * 0.8)
const wideOf = (w: Word, size: number, dp: number): number =>
  typeof w === 'string'
    ? widthOf(w, size, 700)
    : digits(size, dp) * (Math.max(...w.map((v) => String(v).length)) * 0.56 + 0.45)
const highOf = (line: readonly Word[], size: number, dp: number): number =>
  line.some((w) => typeof w !== 'string') ? digits(size, dp) * 2.05 : size * 1.12
interface Set1 {
  readonly size: number
  readonly lines: readonly (readonly Word[])[]
  readonly h: number
}
function set(words: readonly Word[], width: number, size: number, dp: number): Set1 | null {
  const gap = size * 0.26
  const whole = words.filter((w) => w !== BREAK)
  const long = (row: readonly Word[]): number =>
    row.reduce((sum, w) => sum + wideOf(w, size, dp) + gap, -gap)
  // In one row, or parted where that says to, or as it comes.
  const cut = words.indexOf(BREAK)
  const parted = cut < 0 ? [] : [words.slice(0, cut), words.slice(cut + 1)]
  let lines: (readonly Word[])[]
  if (long(whole) <= width) lines = [whole]
  else if (parted.length && parted.every((row) => long(row) <= width)) lines = parted
  else {
    const rows: Word[][] = []
    for (const w of whole) {
      if (wideOf(w, size, dp) > width) return null
      const last = rows.at(-1)
      if (last && long([...last, w]) <= width) last.push(w)
      else rows.push([w])
    }
    lines = rows
  }
  return { size, lines, h: lines.reduce((sum, l) => sum + highOf(l, size, dp), 0) }
}
/** As big as it goes in so much room, or null where it doesn't at all. */
export function fitted(
  words: readonly Word[],
  w: number,
  h: number,
  most: number,
  dp: number,
  rows = 9,
): Set1 | null {
  for (let size = most; size >= LEAST * dp - 1e-6; size -= 0.5 * dp) {
    const s = set(words, w, size, dp)
    if (s && s.h <= h + 1e-6 && s.lines.length <= rows) return s
  }
  return null
}
/** An amount with its middle at x, y. */
export function amountAt(
  words: readonly Word[],
  x: number,
  y: number,
  w: number,
  h: number,
  most: number,
  dp: number,
  fill = MADE,
): string {
  const s = fitted(words, w, h, most, dp) ?? set(words, 1e6, LEAST * dp, dp)
  if (!s) return ''
  let top = y - s.h / 2
  let out = ''
  for (const line of s.lines) {
    const high = highOf(line, s.size, dp)
    const gap = s.size * 0.26
    // Words beside each other are one text, as they are read.
    const bits: Word[] = []
    for (const v of line) {
      const was = bits.at(-1)
      if (typeof v === 'string' && typeof was === 'string') bits[bits.length - 1] = `${was} ${v}`
      else bits.push(v)
    }
    const wide = bits.map((v) => wideOf(v, s.size, dp))
    let left = x - (wide.reduce((a, b) => a + b, 0) + gap * (bits.length - 1)) / 2
    bits.forEach((v, i) => {
      const its = wide[i] ?? 0
      const mid = left + its / 2
      out +=
        typeof v === 'string'
          ? word(mid, top + high / 2 + s.size * 0.355, s.size, v, fill)
          : move(
              mid,
              top + high / 2,
              fracSvg(v[0], v[1], { size: digits(s.size, dp), fill, bar: 2.2 * dp }),
            )
      left += its + gap
    })
    top += high
  }
  return out
}

// ── names ──
/** A name in one or two rows. */
export function nameRows(name: string, w: number, size: number): readonly string[] {
  if (widthOf(name, size, 700) <= w) return [name]
  const words = name.split(' ')
  let best = [words.join(' ')]
  let least = Infinity
  for (let i = 1; i < words.length; i++) {
    const rows = [words.slice(0, i).join(' '), words.slice(i).join(' ')]
    const wide = Math.max(...rows.map((r) => widthOf(r, size, 700)))
    if (wide < least) [best, least] = [rows, wide]
  }
  return best
}

/** What all tickets of a round have in common, so that they look like one set. */
export interface Style {
  readonly dp: number
  readonly name: number
  /** The names, and how many rows they have at most. */
  readonly names: readonly string[]
  readonly rows: number
  readonly amount: number
  /** How high the amounts are at most. */
  readonly room: number
}
/** Under this a ticket on a full board is only its picture and its amount (FV-03); its name is at its own place still. */
export const SMALL = 74

export interface Face {
  readonly i: number | null
  readonly who: string
  readonly name: string
  readonly words: readonly Word[]
}
const PAD = 2.5
const pinArt = (dp: number): string =>
  `<g transform="scale(${n(dp)})">` +
  path('M0 2V13', { w: 3.4 }) +
  '<ellipse cx="0" cy="0" rx="7.5" ry="7" fill="#e4483a" stroke="#2b2230" stroke-width="2.6"/><ellipse cx="-2" cy="-2.4" rx="2.4" ry="2" fill="#ffc2b8"/></g>'

/** A ticket's paper from 0, 0: cut in a little on both sides where the picture ends. */
export const paper = (w: number, h: number, cut: number, dp: number): string => {
  const [r, c] = [10 * dp, 5 * dp]
  return `M${n(r)} 0H${n(w - r)}Q${n(w)} 0 ${n(w)} ${n(r)}V${n(cut - c)}A${n(c)} ${n(c)} 0 0 0 ${n(w)} ${n(cut + c)}V${n(h - r)}Q${n(w)} ${n(h)} ${n(w - r)} ${n(h)}H${n(r)}Q0 ${n(h)} 0 ${n(h - r)}V${n(cut + c)}A${n(c)} ${n(c)} 0 0 0 0 ${n(cut - c)}V${n(r)}Q0 0 ${n(r)} 0Z`
}
export type Look = 'here' | 'home' | 'held' | 'gone'
/** One ticket, its corner at 0, 0. `home`: in its own place, always with its name. `gone`: only that place. */
export function ticket(f: Face, w: number, h: number, s: Style, look: Look = 'here'): string {
  const { dp } = s
  const pad = PAD * dp
  // In a low window a name in two rows would leave no room for the picture.
  const small =
    w < SMALL * dp ||
    (look !== 'gone' &&
      h < 112 * dp &&
      s.names.some((name) => nameRows(name, w - 2 * pad, s.name).length > s.rows))
  const named = !small || look === 'home'
  const names = !named ? [] : nameRows(f.name, w - 2 * pad, s.name)
  const rows = !named ? 0 : small ? names.length : Math.max(s.rows, names.length)
  const nameH = rows * s.name * 1.1
  const own = small ? null : fitted(f.words, w - 5 * dp, 1e6, s.amount, dp)
  const brief = briefly(f.words)
  const room = !small
    ? Math.max(s.room, own?.h ?? 0)
    : named
      ? (fitted(brief, w - 3 * dp, 1e6, 15 * dp, dp)?.h ?? 0)
      : Math.min(h * 0.6, 62 * dp)
  const tight =
    named || f.words.includes('minutes') || !fitted(f.words, w - 3 * dp, room, 17 * dp, dp)
  const words = small && tight ? brief : f.words
  const foot = nameH + room + (small ? 4 : 9) * dp
  const cut = h - foot
  if (look === 'gone')
    return (
      `<path d="${paper(w, h, cut, dp)}" fill="rgba(255,255,255,.34)" stroke="rgba(60,90,40,.55)" stroke-width="${n(2.4 * dp)}" stroke-dasharray="${n(6 * dp)} ${n(6 * dp)}"/>` +
      names
        .map((r, i) =>
          word(
            w / 2,
            h / 2 + (i - (names.length - 1) / 2) * s.name * 1.15 + s.name * 0.35,
            s.name,
            r,
            '#4b6b3c',
          ),
        )
        .join('')
    )
  const k = Math.min((w - 7 * dp) / SIZE.w, (cut - 7 * dp) / SIZE.h)
  const edge = '#4a2318'
  const line = 2.8 * dp
  return (
    (look === 'held'
      ? `<path d="${paper(w, h, cut, dp)}" fill="rgba(40,24,50,.28)" transform="translate(${n(7 * dp)} ${n(13 * dp)})"/>`
      : `<path d="${paper(w, h, cut, dp)}" fill="rgba(40,24,50,.3)" transform="translate(0 ${n(3.6 * dp)})"/>`) +
    `<path d="${paper(w, h, cut, dp)}" fill="#fffaf0"/>` +
    path(
      `M${n(10 * dp)} 0H${n(w - 10 * dp)}Q${n(w)} 0 ${n(w)} ${n(10 * dp)}V${n(cut - 5 * dp)}A${n(5 * dp)} ${n(5 * dp)} 0 0 0 ${n(w - 5 * dp)} ${n(cut)}H${n(5 * dp)}A${n(5 * dp)} ${n(5 * dp)} 0 0 0 0 ${n(cut - 5 * dp)}V${n(10 * dp)}Q0 0 ${n(10 * dp)} 0Z`,
      { fill: tintOf(f.i), w: 0 },
    ) +
    path(`M${n(9 * dp)} ${n(cut)}H${n(w - 9 * dp)}`, {
      ink: '#b08a62',
      w: 1.8 * dp,
      more: `stroke-dasharray="${n(0.1)} ${n(5 * dp)}"`,
    }) +
    `<path d="${paper(w, h, cut, dp)}" fill="none" stroke="${edge}" stroke-width="${n(line)}" stroke-linejoin="round"/>` +
    `<g transform="translate(${n(w / 2)} ${n(cut - 3 * dp)}) scale(${k.toFixed(3)})">${picture(f.who)}</g>` +
    names
      .map((r, i) =>
        word(
          w / 2,
          cut + 4 * dp + s.name * (0.86 + i * 1.1) + ((rows - names.length) * s.name * 1.1) / 2,
          s.name,
          r,
          '#3a2320',
        ),
      )
      .join('') +
    amountAt(
      words,
      w / 2,
      h - room / 2 - (small ? 2 : 4) * dp,
      w - (small ? 3 : 7) * dp,
      room,
      !small ? s.amount : named ? 15 * dp : 17 * dp,
      dp,
    ) +
    (f.i === null ? move(w / 2, 1 * dp, pinArt(dp)) : '')
  )
}
/** Words on a plate of its own, with its middle at x, y: a tag in the scene. */
export function tag(
  x: number,
  y: number,
  size: number,
  text: string,
  { fill = '#fffaf0', ink = INK, edge = INK }: { fill?: string; ink?: string; edge?: string } = {},
): string {
  const w = widthOf(text, size, 700) + size * 0.8
  const h = size * 1.42
  return (
    box(x - w / 2, y - h / 2, w, h, h * 0.32, { fill, ink: edge, w: size * 0.14 }) +
    word(x, y + size * 0.355, size, text, ink)
  )
}
