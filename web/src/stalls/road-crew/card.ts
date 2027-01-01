// The card with the road rules (specs/stalls/w04-road-crew.md RC-05, RC-26): each rule with its two roads in their colors, its plain words, its
// proper word, and a tick while it holds.
import { box, INK, path, word } from '../../town-games/draw.ts'
import { widthOf, wrap } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { words } from '../shop/look.ts'
import type { Hue, Road, Rule } from './geo.ts'
import { awake } from './house.ts'
import { at, COLOR, DARK, KEPT, n, ring, TERM, tick, type Spot } from './pen.ts'
import { rect } from './plan.ts'
import type { Job, Standing } from './rounds.ts'
import { atOne, CARD, ruleOf } from './words.ts'

interface Cell {
  readonly box: Rect
  readonly rows: readonly string[]
  readonly term: string
  /** How long the bridge may be, in words. */
  readonly extra: readonly string[]
  readonly after: boolean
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
const ICON = 3.1
const TICK = 1.9

/** Big letters first, then a heading, and rules under each other before rules side by side. */
const worth = (size: number, headed: boolean, cols: number): number =>
  Math.min(size, 17) * 1.5 +
  size * 0.2 +
  Math.min(0, size - 14) * 3 +
  (headed ? 2.5 : 0) -
  (cols - 1) * 1.5
/** The biggest letters that everything goes in with. */

export function sheet(c: Rect, job: Job, small: boolean): Sheet {
  const inner = c.w - PAD * 2
  const many = job.rules.length
  let best: Sheet | null = null
  // The heading goes first where there is no room, and then big letters.
  const good = (q: Sheet | null): number => (q ? worth(q.size, q.head !== null, q.cols) : 0)
  for (let cols = 1; cols <= many; cols++)
    for (let size = 20; size >= 9.5; size -= 0.5) {
      for (const headed of small ? [false] : [true, false]) {
        if (worth(size, headed, cols) <= good(best)) continue
        const top = headed ? size * 1.65 : size * 0.45
        const foot = size * 1.85
        // Beside the heading, where the card is wide.
        const shared = cols > 1 && headed
        const gap = 12
        const wide = (inner - gap * (cols - 1)) / cols
        // The count is smaller where it has no room for letters of this size.
        const counted = shared ? size : Math.min(size, (size * inner) / countWide(job, size))
        if (counted < size * 0.84) continue
        const text = wide - size * (ICON + 0.5) - size * (TICK + 0.3)
        const cells = job.rules.map((r) => {
          const { text: t, term } = ruleOf(job, r)
          const most = r.is === 'joins' ? CARD.most(job.most) : ''
          const extra = most ? wrap(most, text, size) : []
          const rows = wrap(t, text, size)
          // The spaces are drawn after the words, or under them where there is no room for that.
          const after =
            extra.length === 1 && widthOf(most, size, 700) + rulerWide(job.most, size) < text
          const lines = rows.length + 1 + extra.length + (extra.length && !after ? 0.8 : 0)
          return { rows, term, extra, after, high: lines * size * LINE }
        })
        if (
          cells.some((q) =>
            [...q.rows, q.term, ...q.extra].some((t) => widthOf(t, size, 700) > text + 1),
          )
        )
          continue
        // Side by side only where the words don't get too narrow to read on.
        if (cols > 1 && cells.some((q) => q.rows.length > 2)) continue
        const rows = Math.ceil(many / cols)
        const highs = Array.from({ length: rows }, (_, i) =>
          Math.max(...cells.slice(i * cols, (i + 1) * cols).map((q) => q.high)),
        )
        const need = highs.reduce((a, b) => a + b, 0)
        const have = c.h - top - (shared ? size * 0.4 : foot + 7)
        const air = (have - need) / rows
        if (air < size * (size > 15 ? 0.5 : 0.26)) continue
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
  if (!best) throw new Error(`no room on the card for ${job.id} in ${n(c.w)} by ${n(c.h)}`)
  return best
}
const countWide = (job: Job, size: number): number =>
  widthOf(CARD.count(job.homes.length, job.homes.length), size, 700) + size * 4.6

// ── the drawings beside the rules ──
const lay = (a: Spot, b: Spot, hue: Hue, arrows = 0): string => {
  const d = `M${n(a.x)} ${n(a.y)}L${n(b.x)} ${n(b.y)}`
  const turn = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
  const head = (p: Spot, r: number): string =>
    at(p.x, p.y, path('M-4 -7L7 0L-4 7Z', { fill: COLOR[hue], ink: DARK[hue], w: 2 }), 1, r)
  return (
    path(d, { ink: DARK[hue], w: 9.4 }) +
    path(d, { ink: COLOR[hue], w: 5.4 }) +
    (arrows > 0 ? head(b, turn) : '') +
    (arrows > 1 ? head(a, turn + 180) : '')
  )
}
const POND = '<ellipse rx="8.5" ry="6.5" fill="#6cc5ea" stroke="#1d5f80" stroke-width="2.4"/>'
/** In a square of 50 by 50, its middle at 0, 0. */
function icon(r: Road, s: Road, { is }: Rule): string {
  const ray = r.sort === 'ray'
  switch (is) {
    case 'beside':
      return (
        lay({ x: -18, y: 1 }, { x: 18, y: -13 }, s.hue, 2) +
        (ray ? at(-17, 16, POND) : '') +
        lay({ x: ray ? -12 : -18, y: ray ? 14 : 16 }, { x: 18, y: 2 }, r.hue, ray ? 1 : 2)
      )
    case 'square':
      if (atOne(r, s)) return pair(r, s, 90)
      return (
        lay({ x: -18, y: 4 }, { x: 18, y: 4 }, s.hue, 2) +
        (ray ? at(0, 20, POND) : '') +
        lay({ x: 0, y: ray ? 15 : 20 }, { x: 0, y: -16 }, r.hue, ray ? 1 : 2) +
        path('M6 -7.6H13.6V-.6', { w: 2.4 })
      )
    case 'narrow':
      return pair(r, s, 42)
    case 'wide':
      return pair(r, s, 132)
    case 'joins':
      return (
        box(-25, -10, 50, 20, 4, { fill: '#8fd3f0', ink: '#2f86b0', w: 2 }) +
        path('M-20 -4q4 -4 8 0M12 5q4 -4 8 0', { ink: '#fff', w: 2.2 }) +
        path('M0 -18V18', { ink: DARK.Bridge, w: 12 }) +
        path('M0 -18V18', { ink: COLOR.Bridge, w: 8 }) +
        path('M-3 -10H3M-3 -3.4H3M-3 3.4H3M-3 10H3', { ink: DARK.Bridge, w: 1.8 }) +
        point(0, -18, 'A', 7.4) +
        point(0, 18, 'B', 7.4)
      )
  }
}
/** Two that start at one pond. */
function pair(r: Road, s: Road, deg: number): string {
  const o = { x: deg > 90 ? 3 : -17, y: deg > 90 ? 12 : 15 }
  const a = (deg * Math.PI) / 180
  const long = deg > 90 ? 29 : 37
  const arc = deg > 90 ? 14 : 18
  const e = { x: o.x + Math.cos(a) * arc, y: o.y - Math.sin(a) * arc }
  const wedge = `M${n(o.x)} ${n(o.y)}H${n(o.x + arc)}A${String(arc)} ${String(arc)} 0 0 0 ${n(e.x)} ${n(e.y)}Z`
  return (
    lay(o, { x: o.x + (deg > 90 ? 20 : 35), y: o.y }, s.hue, 1) +
    lay(o, { x: o.x + Math.cos(a) * long, y: o.y - Math.sin(a) * long }, r.hue, 1) +
    path(wedge, { fill: 'rgba(255,255,255,.75)', ink: INK, w: 2 }) +
    at(o.x, o.y, POND, 0.8)
  )
}
/** A point with its letter. */
export const point = (x: number, y: number, letter: string, r: number): string =>
  `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="#fffdf4" stroke="${INK}" stroke-width="${n(Math.max(2, r * 0.18))}"/>` +
  word(x, y + r * 0.47, r * 1.35, letter, DARK.Bridge)

const rulerWide = (most: number, size: number): number => most * size * 0.86 + size
/** So many spaces between pegs, drawn. */
function ruler(x: number, y: number, most: number, size: number): string {
  const step = size * 0.86
  const d = `M${n(x + 4)} ${n(y)}h${n(step * most)}`
  return (
    path(d, { ink: DARK.Bridge, w: size * 0.4 }) +
    path(d, { ink: COLOR.Bridge, w: size * 0.2 }) +
    Array.from(
      { length: most + 1 },
      (_, i) =>
        `<circle cx="${n(x + 4 + i * step)}" cy="${n(y)}" r="${n(size * 0.21)}" fill="#6f9a48" stroke="#fff" stroke-width="1.4"/>`,
    ).join('')
  )
}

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
  s.cells.forEach((q, i) => {
    const rule = job.rules[i]
    const [r, t] = [job.roads[rule?.who ?? 0], job.roads[rule?.to ?? 0]]
    if (!rule || !r || !t) return
    const { box: b } = q
    const mid = b.y + b.h / 2
    const x = b.x + size * (ICON + 0.5)
    let y = mid - q.high / 2 + size * 0.95
    const k = Math.min((size * ICON) / 50, (b.h - 2) / 50)
    out += at(b.x + (size * ICON) / 2, mid, icon(r, t, rule), k)
    for (const row of q.rows) {
      out += words(x, y, size, row)
      y += size * LINE
    }
    for (const row of q.extra) {
      out += words(x, y, size, row, DARK.Bridge)
      if (q.after)
        out += ruler(x + widthOf(row, size, 700) + size * 0.5, y - size * 0.35, job.most, size)
      y += size * LINE
    }
    if (q.extra.length && !q.after) {
      out += ruler(x, y - size * 0.5, job.most, size * 1.2)
      y += size * LINE * 0.8
    }
    out += words(x, y, size, q.term, TERM)
    const far = b.x + b.w - size * 0.95
    const kept = now.rules[i] ?? false
    out += kept ? tick(far, mid, size * 0.85, pop) : ring(far, mid, size * 0.8)
  })
  const f = s.count
  const big = f.size
  const mid = f.y + f.h / 2
  const under = s.cells.every((q) => q.box.y + q.box.h <= f.y + 4)
  if (under) out += path(`M${n(f.x)} ${n(f.y - 1)}h${n(f.w)}`, { ink: '#ead9b8', w: 2.4 })
  return (
    out +
    at(f.x + big * 0.95, mid + big * 0.62, awake(0, ''), big / 27) +
    words(f.x + big * 2.3, mid + big * 0.36, big, CARD.count(all, now.homes.length)) +
    (full
      ? tick(f.x + f.w - big * 0.95, mid, big * 0.85)
      : ring(f.x + f.w - big * 0.95, mid, big * 0.8))
  )
}
