// A ticket: a picture, a name and how much it is (specs/stalls/w04-festival-planner.md FV-02), and amounts as they are written, with their
// fractions stacked. Sizes are in the drawing's units, and `dp` is one dp of those.
import { box, INK, path, word } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import { MADE, move } from '../shop/look.ts'
import { BREAK, briefest, briefly, type Word } from './amount.ts'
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
/** A ticket's words keep so far from its edges, in dp: 6, and half of the line that is drawn there. */
export const EDGE = 7.4
/** A stacked fraction's own letters, beside words of a size, and a whole number's before it. */
const digits = (size: number, dp: number): number => Math.max((LEAST + 1) * dp, size * 0.86)
const WHOLE = 1.34
/** How a word in a row is written: a whole number is bigger where a fraction goes with it. */
const sizeIn = (line: readonly Word[], i: number, size: number): number =>
  typeof line[i] === 'string' && line[i + 1] !== undefined && typeof line[i + 1] !== 'string'
    ? size * WHOLE
    : size
const barOf = (w: readonly [number, number], d: number): number =>
  d * (Math.max(...w.map((v) => String(v).length)) * 0.56 + 0.26)
const wideOf = (w: Word, size: number, dp: number): number => {
  if (typeof w === 'string') return widthOf(w, size, 700)
  const d = digits(size, dp)
  return barOf(w, d) + 2.2 * dp
}
/** What is between two words of a row: air on both sides of a fraction. */
const airOf = (a: Word | undefined, b: Word | undefined, size: number): number =>
  typeof a === 'string' && typeof b === 'string' ? size * 0.26 : size * 0.34
const longOf = (line: readonly Word[], size: number, dp: number): number =>
  line.reduce<number>(
    (sum, w, i) =>
      sum + wideOf(w, sizeIn(line, i, size), dp) + (i ? airOf(line[i - 1], w, size) : 0),
    0,
  )
const highOf = (line: readonly Word[], size: number, dp: number): number =>
  line.some((w) => typeof w !== 'string') ? digits(size, dp) * 2.06 : size * 1.12
/** One number over another, its bar at 0, 0. */
const stacked = (w: readonly [number, number], d: number, dp: number, fill: string): string =>
  word(0, -0.22 * d, d, String(w[0]), fill) +
  path(`M${n(-barOf(w, d) / 2)} 0H${n(barOf(w, d) / 2)}`, { ink: fill, w: 2.2 * dp }) +
  word(0, 0.95 * d, d, String(w[1]), fill)
interface Set1 {
  readonly size: number
  readonly lines: readonly (readonly Word[])[]
  readonly h: number
}
function set(words: readonly Word[], width: number, size: number, dp: number): Set1 | null {
  const whole = words.filter((w) => w !== BREAK)
  const long = (row: readonly Word[]): number => longOf(row, size, dp)
  // In one row, or parted where that says to, or as it comes.
  const cut = words.indexOf(BREAK)
  const parted = cut < 0 ? [] : [words.slice(0, cut), words.slice(cut + 1)]
  let lines: (readonly Word[])[]
  if (long(whole) <= width) lines = [whole]
  else if (parted.length && parted.every((row) => long(row) <= width)) lines = parted
  else {
    const rows: Word[][] = []
    for (const [i, w] of whole.entries()) {
      if (wideOf(w, size, dp) > width) return null
      const last = rows.at(-1)
      // A fraction stays with its whole number.
      if (last && (long([...last, w]) <= width || (i > 0 && typeof w !== 'string'))) last.push(w)
      else rows.push([w])
    }
    if (rows.some((row) => long(row) > width)) return null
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
  least = LEAST,
): Set1 | null {
  for (let size = most; size >= least * dp - 1e-6; size -= 0.5 * dp) {
    const s = set(words, w, size, dp)
    if (s && s.h <= h + 1e-6) return s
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
  least = LEAST,
): string {
  const s = fitted(words, w, h, most, dp, least) ?? set(words, 1e6, least * dp, dp)
  if (!s) return ''
  let top = y - s.h / 2
  let out = ''
  for (const line of s.lines) {
    const high = highOf(line, s.size, dp)
    let left = x - longOf(line, s.size, dp) / 2
    let run: string[] = []
    let start = left
    const mid = top + high / 2
    // Words beside each other are one text, as they are read.
    const flush = (size: number): void => {
      if (run.length) {
        const all = run.join(' ')
        out += word(start + widthOf(all, size, 700) / 2, mid + size * 0.355, size, all, fill)
      }
      run = []
    }
    line.forEach((v, i) => {
      const its = sizeIn(line, i, s.size)
      const wide = wideOf(v, its, dp)
      if (typeof v === 'string') {
        if (!run.length) start = left
        run.push(v)
        if (typeof line[i + 1] !== 'string') flush(its)
      } else out += move(left + wide / 2, mid, stacked(v, digits(s.size, dp), dp, fill))
      left += wide + airOf(v, line[i + 1], s.size)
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
  readonly faces: readonly Face[]
  /** The largest that names and amounts are. */
  readonly most: { readonly name: number; readonly amount: number }
  /** What was worked out, by a ticket's size. */
  readonly known: Map<string, Type>
  /** FV-06, the smallest phones: less room round everything. `bare`: tickets have no name at home either. */
  readonly snug: 'named' | 'bare' | null
  readonly close: Map<string, Close>
}
/** How a ticket is set there, as all of its size are. */
interface Close {
  /** 0: there is no room for names. */
  readonly name: number
  readonly amount: number
  /** How the amounts are written: as they are, or in few letters, or in fewer. */
  readonly how: (words: readonly Word[]) => readonly Word[]
  /** How high the amount that needs the most is. */
  readonly high: number
}
/** In dp: the least letters there, what words keep from a ticket's sides, and what a picture has at least, if it can. */
const CLOSE = { least: 13, edge: 4.4, picture: 34, air: 6 } as const
function closely(s: Style, f: Face, w: number, h: number): Close {
  const key = `${f.i === null ? 'pin' : ''}${w.toFixed(1)}:${h.toFixed(1)}`
  let its = s.close.get(key)
  if (its) return its
  const { dp } = s
  const faces = f.i === null ? [f] : s.faces
  const wide = w - 2 * CLOSE.edge * dp
  let name = 0
  if (f.i === null || s.snug === 'named')
    for (let size = 15 * dp; !name && size >= CLOSE.least * dp - 1e-6; size -= 0.5 * dp)
      if (faces.every((q) => widthOf(q.name, size, 700) <= wide)) name = size
  // As big as they go with room for a picture, or else what leaves it the most.
  let most = -Infinity
  its = { name, amount: CLOSE.least * dp, how: briefest, high: h * 0.6 }
  for (const how of [(q: readonly Word[]) => q, briefly, briefest])
    for (let size = 18 * dp; size >= CLOSE.least * dp - 1e-6; size -= 0.5 * dp) {
      const all = faces.map((q) => set(how(q.words), wide, size, dp))
      const high = Math.max(...all.map((q) => q?.h ?? Infinity))
      const left = Math.min(h - high - name * 1.1 - CLOSE.air * dp, CLOSE.picture * dp)
      if (left > most + 0.5 * dp) [most, its] = [left, { name, amount: size, how, high }]
    }
  if (s.close.size > 200) s.close.clear()
  s.close.set(key, its)
  return its
}
/** The letters of tickets of a size: the same on all of them. */
export interface Type {
  readonly name: number
  readonly amount: number
  /** How high a name and an amount are together, on the ticket that needs the most. */
  readonly room: number
  /** "min" for minutes, where two rows would leave a picture hardly any room. */
  readonly brief?: boolean
  /** A name is too long for it even in the smallest letters. */
  readonly tight?: boolean
}
/** In dp, between the picture, the name, the amount and the ticket's foot. */
const AIR = 10
/** Letters as big as they go on tickets of a size, with as few rows as there can be. */
export function typeOf(
  faces: readonly Face[],
  w: number,
  h: number,
  dp: number,
  { name: big, amount: most }: Style['most'],
): Type {
  const wide = w - 2 * EDGE * dp
  const rowsAt = (size: number): number =>
    Math.max(...faces.map((f) => nameRows(f.name, wide, size).length))
  const down = (from: number): number[] =>
    Array.from({ length: Math.max(1, Math.floor((from / dp - LEAST) * 2 + 1.01)) }, (_, i) =>
      Math.max(LEAST * dp, from - i * 0.5 * dp),
    )
  // Only where every row of every name fits.
  const names = down(big).filter((size) =>
    faces.every((f) => nameRows(f.name, wide, size).every((r) => widthOf(r, size, 700) <= wide)),
  )
  const one = names.filter((size) => rowsAt(size) === 1)
  const at = (name: number, size: number): { more: number; room: number } => {
    let [more, room] = [0, 0]
    for (const f of faces) {
      const s = set(f.words, wide, size, dp)
      if (!s) return { more: Infinity, room: Infinity }
      more += Math.max(0, s.lines.length - (f.words.includes(BREAK) ? 2 : 1))
      room = Math.max(room, nameRows(f.name, wide, name).length * name * 1.1 + s.h)
    }
    return { more, room }
  }
  const make = (name: number): Type => {
    const all = down(most).map((amount) => ({ name, amount, ...at(name, amount) }))
    const least = Math.min(...all.map((q) => q.more))
    const few = all.filter((q) => q.more === least)
    const best = few.find((q) => q.room <= h * 0.5 - AIR * dp) ?? few.at(-1)
    return { name, amount: best?.amount ?? LEAST * dp, room: best?.room ?? 0 }
  }
  // The amount is never smaller than the name, unless both are as small as letters are.
  const list = one.length ? one : h > w * 1.25 ? names : names.slice(-1)
  let best = make(list[0] ?? LEAST * dp)
  for (const name of list.slice(1)) if (best.amount < best.name) best = make(name)
  return names.length ? best : { ...best, tight: true }
}
const inOne = (words: readonly Word[]): readonly Word[] => words.filter((w) => w !== BREAK)
function typeFor(s: Style, f: Face, w: number, h: number): Type {
  // What is pinned has a width of its own.
  const key = `${f.i === null ? 'pin' : ''}${w.toFixed(1)}:${h.toFixed(1)}`
  let its = s.known.get(key)
  if (!its) {
    if (s.known.size > 200) s.known.clear()
    const faces = f.i === null ? [f] : s.faces
    its = typeOf(faces, w, h, s.dp, s.most)
    if (h - its.room < (PICTURE + 4 + AIR) * s.dp) {
      const small = faces.map((q) => ({ ...q, words: inOne(briefly(q.words)) }))
      const less = typeOf(small, w, h, s.dp, s.most)
      if (less.room < its.room - s.dp) its = { ...less, brief: true }
    }
    s.known.set(key, its)
  }
  return its
}
/** Under this a ticket on a full board is only its picture and its amount (FV-03); its name is at its own place still. */
export const SMALL = 74
/** And where its name doesn't fit, or its words would leave its picture less than this. */
const PICTURE = 32

/** The most of a small ticket its amount has, and how high all of a round's are on tickets so wide. */
const mostIn = (h: number, dp: number): number => Math.min(h * 0.64, 66 * dp)
function smallRoom(s: Style, faces: readonly Face[], w: number, h: number): number {
  const key = `small${String(faces.length)}:${w.toFixed(1)}:${h.toFixed(1)}`
  let its = s.known.get(key)
  if (!its) {
    const most = mostIn(h, s.dp)
    const amount = 17 * s.dp
    const high = faces.map(
      (f) => fitted(smallWords(f, w, h, s.dp), w - 2 * EDGE * s.dp, most, amount, s.dp)?.h ?? most,
    )
    its = { name: 0, amount, room: Math.min(most, Math.max(...high) + 12 * s.dp) }
    s.known.set(key, its)
  }
  return its.room
}
/** What a ticket with no name on it says: short where the whole words don't fit. */
function smallWords(f: Face, w: number, h: number, dp: number): readonly Word[] {
  const whole = fitted(f.words, w - 2 * EDGE * dp, mostIn(h, dp), 17 * dp, dp)
  // As big as the others', or in fewer letters.
  return f.words.includes('minutes') || !whole || whole.size < 17 * dp - 1e-6
    ? briefly(f.words)
    : f.words
}

export interface Face {
  readonly i: number | null
  readonly who: string
  readonly name: string
  readonly words: readonly Word[]
}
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
  if (s.snug) {
    const { name, amount, how, high } = closely(s, f, w, h)
    return drawn(f, w, h, dp, look, {
      names: name ? [f.name] : [],
      name,
      cut: h - high - name * 1.1 - CLOSE.air * dp,
      words: how(f.words),
      wide: w - 2 * CLOSE.edge * dp,
      most: high,
      amount,
      least: CLOSE.least,
      air: 2.5,
      foot: 2.5,
      room: 4,
    })
  }
  const wide = w - 2 * EDGE * dp
  const full = w < SMALL * dp ? null : typeFor(s, f, w, h)
  const small =
    !full || (look === 'here' && (full.tight || h - full.room - AIR * dp < PICTURE * dp))
  const type = small || !full ? { name: LEAST * dp, amount: 17 * dp } : full
  const named = !small || look === 'home'
  const names = !named ? [] : nameRows(f.name, wide, type.name)
  const nameH = names.length * type.name * 1.1
  const most = small && !named ? smallRoom(s, f.i === null ? [f] : s.faces, w, h) : 1e6
  const words = !small
    ? full?.brief
      ? inOne(briefly(f.words))
      : f.words
    : named
      ? briefly(f.words)
      : smallWords(f, w, h, dp)
  const own = fitted(words, wide, most, type.amount, dp)
  const amountH = own?.h ?? type.amount
  const room = full && !small ? full.room : nameH + (small && !named ? most : amountH)
  return drawn(f, w, h, dp, look, {
    names,
    name: type.name,
    cut: h - room - (small ? 6 : AIR) * dp,
    words,
    wide,
    most,
    amount: type.amount,
    least: LEAST,
    air: small ? 2 : 5,
    foot: small ? 4 : AIR - 5,
    room: 7,
  })
}
/** Where all that is on a ticket goes. Sizes are in the drawing's units, but for the last four, which are in dp. */
interface Set2 {
  readonly names: readonly string[]
  readonly name: number
  /** Where the picture ends. */
  readonly cut: number
  readonly words: readonly Word[]
  /** Room for the amount, and its largest letters. */
  readonly wide: number
  readonly most: number
  readonly amount: number
  readonly least: number
  /** Over the words, and under them; and round the picture. */
  readonly air: number
  readonly foot: number
  readonly room: number
}
function drawn(
  f: Face,
  w: number,
  h: number,
  dp: number,
  look: Look,
  { names, name, cut, words, wide, most, amount, least, air, foot, room: round }: Set2,
): string {
  const nameH = names.length * name * 1.1
  const room = h - cut - (air + foot) * dp
  if (look === 'gone')
    return (
      `<path d="${paper(w, h, cut, dp)}" fill="rgba(255,255,255,.34)" stroke="rgba(60,90,40,.55)" stroke-width="${n(2.4 * dp)}" stroke-dasharray="${n(6 * dp)} ${n(6 * dp)}"/>` +
      names
        .map((r, i) =>
          word(
            w / 2,
            h / 2 + (i - (names.length - 1) / 2) * name * 1.15 + name * 0.35,
            name,
            r,
            '#4b6b3c',
          ),
        )
        .join('')
    )
  const k = Math.min((w - round * dp) / SIZE.w, (cut - round * dp) / SIZE.h)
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
          cut + (least < LEAST ? 3 : 4) * dp + name * (0.86 + i * 1.1),
          name,
          r,
          '#3a2320',
        ),
      )
      .join('') +
    // In the middle of what the name leaves.
    amountAt(
      words,
      w / 2,
      cut + air * dp + nameH + (room - nameH) / 2,
      wide,
      most,
      amount,
      dp,
      MADE,
      least,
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
