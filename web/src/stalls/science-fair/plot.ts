// Science Fair's line plot (specs/stalls/w04-science-fair.md SN-16): a line from 1 to 3 inches with a mark at every eighth, and the
// plants' letters over their heights.
import { box, path, word } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import { MOVES, STAYS, tile } from './book.ts'
import { at, DARK, GIVEN, GLOW, inches, inchesWide, n, SOFT, TEAMS } from './pen.ts'
import { markX, POINT, type Plot } from './plan.ts'
import { badge, button, type Hue } from './ribbon.ts'
import { LETTERS, type Eighths, type Fair } from './rounds.ts'
import { SIGN } from './words.ts'

/** The middle of a letter's tile, and how high it is. */
export interface Seat extends Point {
  readonly h: number
}
/** Where a letter stands: over its mark, on those that stand there already. `more`: a mark that another one is held over. */
export function seats(
  p: Plot,
  plot: readonly (Eighths | null)[],
  order: readonly number[] = plot.map((_, i) => i),
  more: Eighths | null = null,
): (Seat | null)[] {
  return plot.map((h, i) => {
    if (h === null) return null
    const under = order.slice(0, order.indexOf(i)).filter((k) => plot[k] === h).length
    return seatOver(p, h, under, plot.filter((k) => k === h).length + (h === more ? 1 : 0))
  })
}
/** The place over a mark that has so many letters `under` it, of `many` in all: all of them are lower where they have to be. */
export function seatOver(p: Plot, mark: Eighths, under: number, many = under + 1): Seat {
  const low = p.y - POINT
  const h = Math.min(p.h, (low - p.top) / many - 2)
  return { x: markX(p, mark), y: low - h / 2 - under * (h + 2), h }
}
/** The mark nearest a point, wherever that is over the paper. */
export const nearest = (p: Plot, x: number): Eighths =>
  Math.max(8, Math.min(24, 8 + Math.round((x - p.x) / p.step)))

/** A letter as it stands on the plot, its middle at 0, 0. `low`: it stands on the line itself, with a point down to its mark. */
export function letterArt(f: Fair, p: Plot, i: number, fixed: boolean, low = false): string {
  const t = TEAMS[i < f.red ? 0 : 1]
  const hue = f.level === 5 ? { fill: t.deep, ink: t.ink, text: '#fff' } : fixed ? STAYS : MOVES
  const half = Math.min(p.w * 0.3, 8)
  return (
    (low
      ? path(`M${n(-half)} ${n(p.h / 2 - 3)}H${n(half)}L0 ${n(p.h / 2 + POINT - 2)}Z`, {
          fill: hue.ink,
          ink: hue.ink,
          w: 1.6,
        })
      : '') + tile(p, LETTERS[i] ?? '', hue)
  )
}
/** All of them, each in its place. `how` changes one of them. */
export function lettersArt(
  f: Fair,
  p: Plot,
  spots: readonly (Seat | null)[],
  how: (i: number) => { readonly by?: Point; readonly under?: string } = () => ({}),
): string {
  return spots
    .map((q, i) => {
      if (!q) return ''
      const { by = { x: 0, y: 0 }, under = '' } = how(i)
      const low = q.y > p.y - POINT - q.h / 2 - 1
      const fixed = f.plot === 'given' && i < f.given
      return under + at(q.x + by.x, q.y + by.y, letterArt(f, { ...p, h: q.h }, i, fixed, low))
    })
    .join('')
}
export interface Flag {
  readonly h: Eighths
  /** The foot of the flag's pole is over whatever stands there. */
  readonly y: number
}
/** A small flag over a letter that says which mark it is over. */
export function flag({ h, y }: Flag, p: Plot, ink = '#d58a00'): string {
  const x = markX(p, h)
  const size = 17
  const w = inchesWide(h, size) + 14
  const left = Math.max(p.paper.x + 4, Math.min(p.paper.x + p.paper.w - 4 - w, x - w / 2))
  return (
    path(`M${n(x)} ${n(y)}V${n(y - 12)}`, { ink, w: 3 }) +
    box(left, y - 50, w, 40, 8, { fill: '#fff6d4', ink, w: 3 }) +
    inches(left + w / 2, y - 30, h, size, GIVEN)
  )
}
/** The same beside a letter whose middle is at x, y, where over it there is no room under the heading. */
export function flagBeside(h: Eighths, x: number, y: number, p: Plot, ink = '#d58a00'): string {
  const size = 17
  const w = inchesWide(h, size) + 14
  const s = h > 16 ? -1 : 1
  const from = x + s * (p.w / 2 + 2)
  const mid = from + s * (12 + w / 2)
  return (
    path(`M${n(from)} ${n(y)}h${n(s * 12)}`, { ink, w: 3 }) +
    box(mid - w / 2, y - 20, w, 40, 8, { fill: '#fff6d4', ink, w: 3 }) +
    inches(mid, y, h, size, GIVEN)
  )
}
/** `titled`: with its question over it, where nothing else is said there. */
export function paperArt(p: Plot, titled = true): string {
  const { paper: r } = p
  const mid = r.x + r.w / 2
  const big = Math.min(24, r.w * 0.05 + 4)
  const top = p.bare ? p.top : r.y + 44
  const each = (long: (i: number) => number | null): string =>
    Array.from({ length: 17 }, (_, i) => {
      const l = long(i)
      return l === null ? '' : `M${n(p.x + i * p.step)} ${n(p.y - 2)}v${n(l + 2)}`
    }).join('')
  return (
    box(r.x + 3, r.y + 5, r.w, r.h, 8, { fill: 'rgba(70,40,30,.22)', w: 0 }) +
    box(r.x, r.y, r.w, r.h, 8, { fill: '#fffdf6', ink: '#7a6a72', w: 3 }) +
    // Squared paper, with a column for each mark.
    path(
      Array.from({ length: 17 }, (_, i) => `M${n(p.x + i * p.step)} ${n(top)}V${n(p.y)}`).join(''),
      { ink: '#e4eef6', w: 1.6 },
    ) +
    path(
      Array.from({ length: 5 }, (_, i) => `M${n(p.x + i * 4 * p.step)} ${n(top)}V${n(p.y)}`).join(
        '',
      ),
      { ink: '#c3d9ea', w: 2.2 },
    ) +
    (titled && !p.bare ? word(mid, r.y + 14 + big * 0.7, big, SIGN.title, DARK) : '') +
    word(mid, Math.min(r.y + r.h - 10, p.y + 76), 18, SIGN.axis, SOFT) +
    path(`M${n(p.x - 12)} ${n(p.y)}H${n(p.x + 16 * p.step + 12)}`, { w: 4 }) +
    path(
      each((i) => (i % 4 ? 9 : null)),
      { w: 2.4 },
    ) +
    path(
      each((i) => (i % 8 ? (i % 4 ? null : 12) : 14)),
      { w: 3.4 },
    ) +
    [8, 12, 16, 20, 24]
      .map((h) => inches(markX(p, h), p.y + 38, h, h % 8 ? 18 : 20, GIVEN))
      .join('')
  )
}
/** The mark a held letter would go over, and its place there. */
export function landing(p: Plot, s: Seat, top: number): string {
  return (
    box(s.x - p.step / 2 - 1, top, p.step + 2, p.y - top, 6, {
      fill: GLOW,
      w: 0,
      more: 'opacity=".55"',
    }) +
    box(s.x - p.w / 2, s.y - s.h / 2, p.w, s.h, Math.min(9, p.w * 0.26), {
      fill: '#fff',
      ink: MOVES.ink,
      w: 2.6,
      more: 'stroke-dasharray="5 4"',
    })
  )
}
/** Where a letter's ribbon hangs: over it, or at its corner where another letter stands on it or the heading is over it. Its own letter is
 * never under it. */
export function badgeAt(
  spots: readonly (Seat | null)[],
  who: number,
  p: Plot,
): (Point & { readonly corner: boolean }) | null {
  const s = spots[who]
  if (!s) return null
  const corner = spots.some((q) => !!q && q.x === s.x && q.y < s.y) || s.y - s.h / 2 - 48 < p.top
  return corner
    ? { x: s.x + p.w / 2 + 6, y: s.y - s.h / 2 + 5, corner }
    : { x: s.x, y: s.y - s.h / 2 - 31, corner }
}
export function seatBadge(spots: readonly (Seat | null)[], who: number, p: Plot, hue: Hue): string {
  const b = badgeAt(spots, who, p)
  if (!b) return ''
  return b.corner ? button(b.x, b.y, hue, 0.46) : badge(b.x, b.y, hue, 0.72)
}
