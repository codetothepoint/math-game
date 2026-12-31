// Science Fair's line plot (specs/stalls/w04-science-fair.md SN-16): a line from 1 to 3 inches with a mark at every eighth, and the
// plants' letters over their heights.
import { box, oval, path, word } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import { tile } from './book.ts'
import { at, DARK, GIVEN, GLOW, inches, inchesWide, n, SOFT, TEAMS } from './pen.ts'
import { markX, type Plot } from './plan.ts'
import { badge, button, type Hue } from './ribbon.ts'
import { LETTERS, type Eighths, type Fair } from './rounds.ts'
import { SIGN } from './words.ts'

/** Where a letter stands: over its mark, on those that stand there already. */
export function seats(p: Plot, plot: readonly (Eighths | null)[]): (Point | null)[] {
  return plot.map((h, i) => {
    if (h === null) return null
    const under = plot.slice(0, i).filter((k) => k === h).length
    return { x: markX(p, h), y: p.y - 9 - p.h / 2 - under * (p.h + 3) }
  })
}
/** The mark nearest a point, wherever that is over the paper. */
export const nearest = (p: Plot, x: number): Eighths =>
  Math.max(8, Math.min(24, 8 + Math.round((x - p.x) / p.step)))

export function letterArt(f: Fair, p: Plot, i: number, fixed: boolean): string {
  const name = LETTERS[i] ?? ''
  if (f.level === 5) {
    const t = TEAMS[i < f.red ? 0 : 1]
    const r = Math.min(p.step * 0.47, 17)
    return (
      oval(0, 0, r, r, { fill: t.deep, ink: t.ink, w: 2.6 }) +
      word(0, r * 0.42, r * 1.2, name, '#fff')
    )
  }
  return tile(p, name, fixed ? '#f3ead6' : '#fff', fixed ? '#5a4a52' : '#1463a8')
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
export function paperArt(p: Plot): string {
  const { paper: r } = p
  const mid = r.x + r.w / 2
  return (
    box(r.x + 3, r.y + 5, r.w, r.h, 8, { fill: 'rgba(70,40,30,.22)', w: 0 }) +
    box(r.x, r.y, r.w, r.h, 8, { fill: '#fffdf6', ink: '#7a6a72', w: 3 }) +
    word(mid, r.y + 25, Math.min(20, r.w * 0.05 + 3), SIGN.title, DARK) +
    word(mid, Math.min(r.y + r.h - 9, p.y + 60), 15.5, SIGN.axis, SOFT) +
    path(`M${n(p.x - 12)} ${n(p.y)}H${n(p.x + 16 * p.step + 12)}`, { w: 4 }) +
    [true, false]
      .map((big) =>
        path(
          Array.from({ length: 17 }, (_, i) => {
            const long = i % 8 === 0 ? 10 : i % 4 === 0 ? 8 : 5
            return (i % 4 === 0) === big
              ? `M${n(p.x + i * p.step)} ${n(p.y - long)}v${n(long * 2)}`
              : ''
          }).join(''),
          { w: big ? 3.4 : 2.4 },
        ),
      )
      .join('') +
    [8, 12, 16, 20, 24]
      .map((h) => inches(markX(p, h), p.y + 28, h, h % 8 ? 14.5 : 16, GIVEN))
      .join('')
  )
}
/** The mark a held letter would go over. */
export const landing = (p: Plot, h: Eighths, top: number): string =>
  box(markX(p, h) - p.step / 2 - 1, top, p.step + 2, p.y - top, 6, {
    fill: GLOW,
    w: 0,
    more: 'opacity=".55"',
  })
/** Where a letter's ribbon hangs: over it, or at its corner where another letter stands on it. Its own letter is never under it. */
export function badgeAt(
  spots: readonly (Point | null)[],
  who: number,
  p: Plot,
): (Point & { readonly corner: boolean }) | null {
  const s = spots[who]
  if (!s) return null
  const corner = spots.some((q) => !!q && q.x === s.x && q.y < s.y)
  return corner
    ? { x: s.x + p.w / 2 + 5, y: s.y - p.h / 2 + 4, corner }
    : { x: s.x, y: s.y - p.h / 2 - 25, corner }
}
export function seatBadge(
  spots: readonly (Point | null)[],
  who: number,
  p: Plot,
  hue: Hue,
): string {
  const b = badgeAt(spots, who, p)
  if (!b) return ''
  return b.corner ? button(b.x, b.y, hue, 0.42) : badge(b.x, b.y, hue, 0.62)
}
export { at }
