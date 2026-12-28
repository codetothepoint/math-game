// The Luthier's lengths and sums as they are written (specs/stalls/w09-luthier.md LU-02, LU-04, LU-10, specs/stalls/w09-hollow-shops.md
// HS-03, HS-04): what lengths.ts says stands in a line, in the town's own hand, and the paper with it.
import { ease } from '../../town-games/stage.ts'
import { CHIP, chipWide, rowAt, rowsOf } from '../shop/board.ts'
import { needs, outcome, WORDS } from '../shop/goal.ts'
import { MEANS } from '../shop/hollow.ts'
import type { Rect } from '../shop/kind.ts'
import { box, see, text, wide } from '../shop/pen.ts'
import { script, scriptSize, type Mark as Bit, type Script } from '../shop/script.ts'
import { GOAL, INK, MISS } from '../shop/world-09.ts'
import { marksOf, type Fraction, type Length, type Mark } from './lengths.ts'
import type { Square } from './rounds.ts'

/** HS-02: a root is what doesn't go away by itself. */
export const ROOT = MEANS.every
const over = ({ top, bottom }: Fraction): Bit =>
  bottom === 1 ? String(top) : { over: [String(top)], under: [String(bottom)] }
/** A sign's room on each side, in parts of the size. */
const wideSign = 0.26
const thinSign = 0.1

/** A share of a root in one letter, as the game's letters have it. */
const IN_ONE: Readonly<Record<string, string>> = { '1/2': '½', '1/4': '¼', '3/4': '¾' }
/**
 * One mark in the town's hand. The place of what isn't picked yet is drawn by the paper. `flat`: a fraction in one row, `1/3`,
 * where there is no height for one over the other.
 */
function bitsOf(m: Mark, room: number, flat = false): Script {
  if (flat && m.kind === 'number' && m.part)
    return [
      ...(m.whole === null ? [] : [String(m.whole), { gap: 0.18 }]),
      `${String(m.part.top)}/${String(m.part.bottom)}`,
    ]
  if (flat && m.kind === 'root' && m.share && m.share.bottom > 1) {
    const share = `${String(m.share.top)}/${String(m.share.bottom)}`
    const root: Script = [IN_ONE[share] ?? share, { root: String(m.of) }]
    return m.gone ? [{ gone: root }] : root
  }
  switch (m.kind) {
    case 'number':
      return [...(m.whole === null ? [] : [String(m.whole)]), ...(m.part ? [over(m.part)] : [])]
    case 'root': {
      const root: Script = [...(m.share ? [over(m.share)] : []), { root: String(m.of) }]
      return m.gone ? [{ gone: root }] : root
    }
    case 'sign':
      return [{ gap: room }, m.sign, { gap: room }]
    case 'open':
      return ['(']
    case 'close':
      return [')']
    case 'power':
      return powerScript(m.exponent.top)
    case 'space':
      return []
  }
}
/** A length as it stands on a piece. */
export const labelOf = (x: Length): Script => marksOf(x).flatMap((m) => bitsOf(m, thinSign))
/** How big its length is on a piece so wide, of `most` at best: 0 where it has no room to be read. */
export function sizeOn(x: Length, w: number, most: number): number {
  const line = labelOf(x)
  for (let size = most; size >= 14; size -= 0.5) if (scriptSize(line, size).w + 5 <= w) return size
  return 0
}
export const scriptOf = (marks: readonly Mark[]): Script =>
  marks.flatMap((m) => bitsOf(m, thinSign))
export const sideScript = (s: Square): Script => (s.root ? [{ root: String(s.n) }] : [String(s.n)])
/** 2^(5/12): the exponent in one row, so that it stands clear of the line over it (HS-04). */
export const powerScript = (twelfths: number): Script => [
  '2',
  { up: [`${String(twelfths)}/12`], round: true },
]
/** A script with its middle at x. */
export const centered = (line: Script, x: number, y: number, size: number, ink = INK): string =>
  script(line, x - scriptSize(line, size).w / 2, y, size, { ink })

// ── the paper ──
/** What stands on the paper: the work up to the equals sign, and what comes after it. */
export interface Sheet {
  readonly marks: readonly Mark[]
  /** The place where the next one goes, while there is none. */
  readonly next: boolean
  readonly goal: string
  /** After a result: how far it is seen, whether it is right, and what a miss came to. */
  readonly why: number
  readonly right: boolean
  readonly came: { readonly text: string; readonly about: boolean } | null
  readonly cameMarks: readonly Mark[] | null
  /** A root is left in it, which is what to look at next. */
  readonly rooted: boolean
  /** LU-25: the jumps as one. */
  readonly added: Mark | null
  /** LU-23: nothing makes it true. */
  readonly never: boolean
}
interface Part {
  readonly w: number
  readonly up: number
  readonly down: number
  /** It can't be the first of a row. */
  readonly holds: boolean
  draw(x: number, y: number): string
}
const EMPTY = 1.15
/** How high a fraction is, in parts of the size. */
const TALL = 1.3
const FLAT = 0.95
function parts(it: Sheet, size: number, flat: boolean): Part[] {
  const out: Part[] = []
  let deep = false
  let joined = false
  const add = (bits: Script, ink: string, holds: boolean, mark = false): void => {
    const s = scriptSize(bits, size)
    const times = bits.includes('×')
    out.push({
      ...s,
      holds,
      draw: (x, y0) => {
        // The sign stands low in the game's letters.
        const y = y0 - (times ? size * 0.07 : 0)
        return (
          (mark
            ? box(x - 2, y - s.up - 3, s.w + 4, s.up + s.down + 6, 5, {
                fill: '#fbe3da',
                ink: ROOT,
                w: 1.8,
              })
            : '') + script(bits, x, y, size, { ink })
        )
      },
    })
  }
  const space = (): void => {
    const w = size * EMPTY
    out.push({
      w,
      up: w / 2,
      down: w / 2,
      holds: joined,
      draw: (x, y) =>
        box(x, y - w / 2, w, w, size * 0.3, {
          fill: '#f3ead9',
          ink: '#8d7a92',
          w: 1.8,
          more: `stroke-dasharray="${String(Math.round(size * 0.26))} ${String(Math.round(size * 0.2))}"`,
        }),
    })
  }
  const all: readonly Mark[] = it.next
    ? [...it.marks, { kind: 'sign', sign: '+' }, { kind: 'space', of: 'diamond' }]
    : it.marks
  for (const m of all) {
    if (m.kind === 'open') deep = true
    if (m.kind === 'space') space()
    // What to look at after a miss is what doesn't go away (HS-11).
    else {
      const left = m.kind === 'root' && it.rooted && it.why > 0.5
      add(
        bitsOf(m, deep ? thinSign : wideSign, flat),
        m.kind === 'root' ? ROOT : m.kind === 'power' ? MEANS.times : INK,
        // A row starts with a sign, never with what comes after one.
        joined || m.kind === 'close' || (m.kind === 'sign' && deep),
        left,
      )
    }
    joined = m.kind === 'sign' || m.kind === 'open' || deep
    if (m.kind === 'close') {
      deep = false
      joined = false
    }
  }
  return out
}
/** The parts in rows no wider than `width`. */
function rowed(all: readonly Part[], width: number): Part[][] {
  const words: Part[][] = []
  for (const p of all) {
    const last = words.at(-1)
    if (p.holds && last) last.push(p)
    else words.push([p])
  }
  const rows: Part[][] = []
  let used = 0
  for (const word of words) {
    const w = word.reduce((s, p) => s + p.w, 0)
    const row = rows.at(-1)
    if (row && used + w <= width) {
      row.push(...word)
      used += w
    } else {
      rows.push([...word])
      used = w
    }
  }
  return rows
}
const wideOf = (row: readonly Part[]): number => row.reduce((s, p) => s + p.w, 0)
const upOf = (row: readonly Part[]): number => Math.max(0, ...row.map((p) => p.up))
const downOf = (row: readonly Part[]): number => Math.max(0, ...row.map((p) => p.down))

/** The biggest letters at which every way the round's sum can stand has room, so that they stay the same all through it. */
export function sheet(at: Rect, it: Sheet): string {
  const inner = at.w - 20
  const low = at.h < 72
  const most = low ? 23 : at.h > 104 && at.w > 420 ? 34 : 27
  let size = most
  let rows: Part[][] = []
  let chipSize = 0
  let all = 0
  const lead = low ? (at.h < 50 ? 1 : 3) : 7
  const spare = at.h < 50 ? 2 : 6
  let flat = false
  const tall = (): number => (flat ? FLAT : TALL)
  // The jumps as one stand in the last row, with an exponent that reaches up out of it.
  const lastHigh = (s: number): number =>
    Math.max(s * CHIP, hasJumps(it) ? scriptSize(powerScript(24), s).up * 2 - (low ? 4 : 0) : 0)
  const fit = (s: number): boolean => {
    rows = rowed(parts(it, s, flat), inner)
    chipSize = Math.min(s, low ? 19 : most > 30 ? 29 : 24)
    // As high as with a fraction in it, whether there is one or not, so that nothing changes size as pieces come and go.
    all =
      rows.reduce((sum, r) => sum + Math.max(upOf(r) + downOf(r), s * tall()), 0) +
      (rows.length - 1) * lead +
      lastHigh(chipSize) +
      lead
    return all <= at.h - spare && rows.every((r) => wideOf(r) <= inner)
  }
  while (!fit(size) && size > 13) size -= 0.5
  if (all > at.h - spare) {
    // A long sum in a low window.
    flat = true
    size = 16
    while (!fit(size) && size > 12.5) size -= 0.5
  }
  let y = at.y + (at.h - all) / 2
  let out = ''
  for (const row of rows) {
    const more = Math.max(0, size * tall() - upOf(row) - downOf(row)) / 2
    y += upOf(row) + more
    let x = at.x + at.w / 2 - wideOf(row) / 2
    for (const p of row) {
      out += p.draw(x, y)
      x += p.w
    }
    y += downOf(row) + more + lead
  }
  const end = y + (at.y + at.h - (at.h - all) / 2 - y) / 2
  return out + after({ ...at, x: at.x + 10, w: inner }, end, chipSize, it)
}
const hasJumps = (it: Sheet): boolean =>
  it.marks.some((m) => m.kind === 'power' || (m.kind === 'space' && m.of === 'jump'))
/** How wide that is at its widest. */
function afterWide(size: number, it: Sheet): number {
  const small = Math.max(13, Math.min(19, size * 0.7))
  const room = size * 1.25
  const added = hasJumps(it) ? room + scriptSize(powerScript(24), size).w + 4 : 0
  const came = Math.max(chipWide('0.000', size), chipWide(it.came?.text ?? '', size))
  const need = rowsOf(needs(it.goal, GOAL), 400, small)[0]?.w ?? 0
  return added + room + came + 10 + need
}
/** The equals sign and what is after it, in the middle of its row. */
function after(at: Rect, y: number, most: number, it: Sheet): string {
  let size = most
  while (size > 13 && afterWide(size, it) > at.w) size -= 0.5
  const small = Math.max(13, Math.min(19, size * 0.7))
  const room = size * 1.25
  const { goal, why, right, came, never } = it
  const k = ease(why)
  const line = (
    x: number,
    comes: { text: string; about: boolean; seen: number } | null,
    got: number,
  ): string =>
    outcome({
      x,
      y,
      right: at.x + at.w + 6,
      size,
      small,
      sign: { room, size: size * 1.3 },
      need: goal,
      got,
      comes,
      not: never,
      says: [],
      look: GOAL,
    })
  const open = room + chipWide(goal, size) + 8 + wide(WORDS.goal, small)
  // LU-25: the parts of 12 as one stand between two equals signs.
  const added = it.added ? scriptOf([it.added]) : null
  const first = added ? room + scriptSize(added, size).w + 4 : 0
  const front = (x: number): string =>
    added
      ? text(x + room / 2, y, size * 0.96, '=') +
        script(added, x + room, y, size, { ink: MEANS.times })
      : ''
  const mid = at.x + at.w / 2
  const before = line(mid - open / 2, null, 0)
  if (why <= 0) return before
  if (right || !came) {
    const w = first + room + chipWide(goal, size)
    return (
      see(1 - k, before) +
      see(k, front(mid - w / 2) + line(mid - w / 2 + first, null, right ? 1 : 0))
    )
  }
  // What it came to, and what is needed beside it.
  const need = rowsOf(needs(goal, GOAL), 400, small)[0]
  const needW = need?.w ?? 0
  const own = it.cameMarks && it.cameMarks.length > 0 ? scriptOf(it.cameMarks) : null
  const cameW = own ? scriptSize(own, size).w + size * 0.8 : chipWide(came.text, size)
  const w = first + room + cameW + 10 + needW
  const x = mid - w / 2
  const h = size * CHIP
  const it1 = own
    ? text(x + first + room / 2, y, size * 0.96, '=') +
      box(x + first + room, y - h / 2, cameW, h, size * 0.42, { fill: '#fff', ink: INK, w: 1.7 }) +
      script(own, x + first + room + size * 0.4, y, size * 0.94, { ink: MISS })
    : line(x + first, { ...came, seen: 1 }, 0)
  return (
    see(1 - k, before) +
    see(
      k,
      front(x) + it1 + (need ? rowAt(need, x + w - needW, y, small, { ink: INK, edge: INK }) : ''),
    )
  )
}
