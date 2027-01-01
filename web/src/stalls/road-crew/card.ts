// The card with the road rules (specs/stalls/w04-road-crew.md RC-05, RC-26): each rule with its two roads in their colors, its plain words, its
// proper word, and a tick while it holds.
import { box, path } from '../../town-games/draw.ts'
import { widthOf, wrap } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { words } from '../shop/look.ts'
import { awake } from './house.ts'
import { icon, ruler, rulerWide } from './icons.ts'
import { at, DARK, KEPT, n, ring, TERM, tick, type Spot } from './pen.ts'
import { rect } from './plan.ts'
import type { Job, Standing } from './rounds.ts'
import { CARD, rowsOf, type Row } from './words.ts'

/** A stretch of words in one ink. */
type Run = readonly [text: string, kind: 'text' | 'plain' | 'term']
interface Cell {
  readonly row: Row
  readonly box: Rect
  readonly lines: readonly (readonly Run[])[]
  /** How long the bridge may be, in words; '' for every other rule. */
  readonly most: string
  /** Where its strip of pegs is: after the words, or under them, or left out. */
  readonly strip: 'after' | 'under' | 'none'
  /** How high its words are, and how much room it has to have. */
  readonly tall: number
  readonly high: number
}
export interface Sheet {
  readonly size: number
  readonly cols: number
  readonly cells: readonly Cell[]
  readonly head: (Spot & { readonly size: number }) | null
  readonly count: Rect & { readonly size: number }
}
const PAD = 10
const LINE = 1.2
/** What a drawing of two roads takes, and a tick, in letters' heights. */
const ICON = 3
const TICK = 1.9
/** What the words on the bridge's length take with their strip, in lines. */
const STRIP = { after: 1.15, under: 2.35, none: 1 } as const

/** Big letters first, then a heading, and rules under each other before rules side by side. */
const worth = (size: number, headed: boolean, cols: number): number =>
  Math.min(size, 17) * 1.5 +
  size * 0.2 +
  Math.min(0, size - 14) * 3 +
  (headed ? 1.2 : 0) -
  (cols - 1) * 1.5

/** What the proper word means, and after it the word itself, in lines: "never meet: parallel". */
function named({ plain, term }: Row, wide: number, size: number): readonly (readonly Run[])[] {
  if (!plain) return term ? [[[term, 'term']]] : []
  // The proper word is never torn.
  const all = wrap(`${plain}: ${term.replaceAll(' ', '\u00a0')}`, wide, size).map((t) =>
    t.replaceAll('\u00a0', ' '),
  )
  return all.map((t): readonly Run[] => {
    if (t === term) return [[t, 'term']]
    const i = t.indexOf(': ')
    return i < 0
      ? [[t, 'plain']]
      : [
          [t.slice(0, i + 1), 'plain'],
          [t.slice(i + 2), 'term'],
        ]
  })
}
const INKS = { text: undefined, plain: '#6a4b2c', term: TERM } as const
const wideOf = (line: readonly Run[], size: number): number =>
  line.reduce((sum, [t]) => sum + widthOf(t, size, 700), (line.length - 1) * size * 0.28)

/** RC-35: the rules with all that is said about them, or where there is no room for that, without what their proper words mean and the strip of pegs. */
export function sheet(c: Rect, job: Job, small: boolean): Sheet {
  const all = rowsOf(job)
  const full = laidOut(c, job, all, small)
  if (full && full.size >= 10.5) return full
  const short = laidOut(
    c,
    job,
    all.map((r) => ({ ...r, plain: '' })),
    small,
    true,
  )
  const best = short && (!full || short.size > full.size + 0.5) ? short : full
  if (!best) throw new Error(`no room on the card for ${job.id} in ${n(c.w)} by ${n(c.h)}`)
  return best
}
/** The biggest letters that everything goes in with, and air round each rule. */
function laidOut(
  c: Rect,
  job: Job,
  all: readonly Row[],
  small: boolean,
  brief = false,
): Sheet | null {
  const inner = c.w - PAD * 2
  const many = all.length
  let best: Sheet | null = null
  // The heading goes first where there is no room, and then big letters.
  const good = (q: Sheet | null): number => (q ? worth(q.size, q.head !== null, q.cols) : 0)
  for (let cols = 1; cols <= many; cols++)
    for (let size = 20; size >= 9.5; size -= 0.5) {
      for (const headed of small ? [false] : [true, false]) {
        if (worth(size, headed, cols) <= good(best)) continue
        const top = headed ? size * (cols > 1 ? 2.1 : 1.65) : size * 0.45
        const foot = size * (small ? 1.85 : 2.1)
        // Beside the heading, where the card is wide.
        const shared = cols > 1 && headed
        const gap = 14
        const wide = (inner - gap * (cols - 1)) / cols
        // The count is smaller where it has no room for letters of this size.
        const counted = shared ? size : Math.min(size, (size * inner) / countWide(job, size))
        if (counted < size * 0.84) continue
        const text = wide - size * (ICON + 0.5) - size * (TICK + 0.3)
        const cells = all.map((row) => {
          const most =
            row.about === 'ray' || row.about === 'river' || row.about.is !== 'joins'
              ? ''
              : CARD.most(job.most)
          const lines = [
            ...wrap(row.text, text, size).map((t): readonly Run[] => [[t, 'text']]),
            ...named(row, text, size),
          ]
          const strip: Cell['strip'] = brief
            ? 'none'
            : widthOf(most, size, 700) + size * 0.5 + rulerWide(job.most, size) < text
              ? 'after'
              : 'under'
          const extra = most ? STRIP[strip] : 0
          const tall = (lines.length + extra) * size * LINE
          return { row, lines, most, strip, tall, high: Math.max(1.9 * size * LINE, tall) }
        })
        if (
          cells.some(
            (q) =>
              q.lines.some((l) => wideOf(l, size) > text + 1) ||
              widthOf(q.most, size, 700) > text + 1,
          )
        )
          continue
        // Side by side only where the words don't get too narrow to read on.
        if (cols > 1 && cells.some((q) => q.lines.length > 3 || (q.most && q.strip === 'under')))
          continue
        const rows = Math.ceil(many / cols)
        const highs = Array.from({ length: rows }, (_, i) =>
          Math.max(...cells.slice(i * cols, (i + 1) * cols).map((q) => q.high)),
        )
        const need = highs.reduce((a, b) => a + b, 0)
        const have = c.h - top - (shared ? size * 0.4 : foot + 7)
        const air = (have - need) / rows
        if (air < size * (size > 13 ? 0.6 : 0.26)) continue
        // Spread out, but not lost.
        const between = Math.min(air, size * 2.2)
        let y = c.y + top + (have - need - between * rows) / 2
        const placed = cells.map((q, i) => {
          const row = Math.floor(i / cols)
          if (i && i % cols === 0) y += (highs[row - 1] ?? 0) + between
          return {
            ...q,
            box: rect(c.x + PAD + (i % cols) * (wide + gap), y, wide, (highs[row] ?? 0) + between),
          }
        })
        const big = Math.min(size * 1.15, 21)
        best = {
          size,
          cols,
          cells: placed,
          head: headed ? { x: c.x + PAD + 2, y: c.y + size * 1.5, size: big } : null,
          count: shared
            ? {
                ...rect(
                  c.x + c.w - PAD - countWide(job, size),
                  c.y + 3,
                  countWide(job, size),
                  foot,
                ),
                size,
              }
            : { ...rect(c.x + PAD, c.y + c.h - foot - 3, inner, foot), size: counted },
        }
      }
    }
  return best
}
const countWide = (job: Job, size: number): number =>
  widthOf(CARD.count(job.homes.length, job.homes.length), size, 700) + size * 4.6

export function card(c: Rect, s: Sheet, job: Job, now: Standing, pop = 1): string {
  const { size } = s
  const all = now.homes.filter(Boolean).length
  const full = all === now.homes.length
  let out =
    box(c.x + 2, c.y + 5, c.w, c.h, 14, { fill: 'rgba(60,40,20,.24)', w: 0 }) +
    box(c.x, c.y, c.w, c.h, 14, {
      fill: '#fffaf0',
      ink: now.done ? KEPT : '#8a5426',
      w: now.done ? 5 : 3.6,
    })
  if (s.head) out += words(s.head.x, s.head.y, s.head.size, CARD.head, '#6b3d14')
  s.cells.forEach((q) => {
    const { box: b } = q
    const mid = b.y + b.h / 2
    const x = b.x + size * (ICON + 0.5)
    let y = mid - q.tall / 2 + size * 0.95
    const k = Math.min((size * ICON) / 50, (b.h - 4) / 50)
    out += at(b.x + (size * ICON) / 2, mid, icon(job.roads, q.row.about), k)
    const line = (runs: readonly Run[]): void => {
      let to = x
      for (const [t, kind] of runs) {
        out += words(to, y, size, t, INKS[kind])
        to += widthOf(t, size, 700) + size * 0.28
      }
      y += size * LINE
    }
    for (const l of q.lines.filter(([r]) => r?.[1] === 'text')) line(l)
    if (q.most) {
      out += words(x, y, size, q.most, DARK.Bridge)
      if (q.strip === 'after')
        out += ruler(x + widthOf(q.most, size, 700) + size * 0.5, y - size * 0.34, job.most, size)
      else if (q.strip === 'under') out += ruler(x, y + size * 0.96, job.most, size)
      y += size * LINE * STRIP[q.strip]
    }
    for (const l of q.lines.filter(([r]) => r?.[1] !== 'text')) line(l)
    const kept = q.row.kept(now)
    if (kept === null) return
    const far = b.x + b.w - size * 0.95
    out += kept ? tick(far, mid, size * 0.85, pop) : ring(far, mid, size * 0.8)
  })
  const f = s.count
  const big = f.size
  const mid = f.y + f.h / 2
  const under = s.cells.every((q) => q.box.y + q.box.h <= f.y + 4)
  if (under) out += path(`M${n(f.x)} ${n(f.y - 1)}h${n(f.w)}`, { ink: '#ead9b8', w: 2.4 })
  return (
    out +
    at(f.x + big * 0.95, mid + big * 0.62, awake(0, ''), big / 24) +
    words(f.x + big * 2.3, mid + big * 0.36, big, CARD.count(all, now.homes.length)) +
    (full
      ? tick(f.x + f.w - big * 0.95, mid, big * 0.85)
      : ring(f.x + f.w - big * 0.95, mid, big * 0.8))
  )
}
