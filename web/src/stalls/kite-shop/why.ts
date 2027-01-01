// Why it was the lost kite, or wasn't (specs/stalls/w04-kite-shop.md KS-11): a big card over the wall, as SVG text.
import { box, INK, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import {
  at,
  block,
  clamp,
  fade,
  fitted,
  foot,
  n,
  part,
  plate,
  rect,
  right,
  rowsIn,
  text,
  tick,
  wide,
} from './pen.ts'
import { answer, differs, hung, type Job, type Work } from './rounds.ts'
import { laid, marks, sail } from './sail.ts'
import { colorOf, type Scene } from './scene.ts'
import { holds, type Ask } from './shapes.ts'
import { LABELS, SAID } from './words.ts'

const says = (a: Ask, yes: boolean): string => SAID[a][yes ? 'is' : 'isnt']
/** The answers that are shown of the lost one: those that were given, or some where it was luck. */
const shown = (j: Job, w: Work): readonly Ask[] =>
  w.asked.length ? w.asked : j.asks.slice(0, j.most)

/** One kite as large as its place, with its marks. */
function large(s: Scene, i: number, r: Rect, asks: readonly Ask[], glad: boolean): string {
  const h = hung(s.job, i)
  const k = clamp(Math.min(r.w, r.h) / 190, 0.5, 1.5)
  // Numbers stand outside the sides, and arcs and strokes inside.
  const edge = 24 * k
  const tail = Math.min(r.h * 0.16, 40)
  const p = laid(h, r.w - 2 * edge, r.h - 2 * edge - tail)
  return at(
    r.x + r.w / 2,
    r.y + (r.h - tail) / 2,
    sail(p, {
      color: colorOf(s, i),
      face: s.looks.faces[i] ?? 0,
      tail,
      mood: glad ? 'glad' : 'calm',
    }) + asks.map((a) => marks(h, p, a, k)).join(''),
  )
}
export function why(s: Scene, i: number, t: number): string {
  if (t <= 0) return ''
  const { job, work, plan } = s
  const { wall, small } = plan
  const edge = small ? 4 : 9
  const r = rect(wall.x + edge, wall.y + edge, wall.w - 2 * edge, wall.h - 2 * edge - 2)
  const pad = small ? 6 : 12
  const size = clamp(Math.min(r.w * 0.055, r.h * 0.085), small ? 13 : 17, 28)
  const beside = r.w > r.h * 1.05
  const drop = (1 - part(t, 0, 0.4)) * -(foot(r) + 20)
  const rows = part(t, 0.4, 1)
  const sheet = plate(r, '#fffaf0', '#8a5426', 4, 14)
  let art: string
  if (i === job.lost) {
    const asks = shown(job, work)
    const title = text(r.x + r.w / 2, r.y + pad + size * 0.5, size, LABELS.lost)
    const from = r.y + pad + size * 1.15
    const room = foot(r) - pad - from
    const pic = beside
      ? rect(r.x + pad, from, r.w * 0.46, room)
      : rect(r.x + pad, from, r.w - 2 * pad, room * 0.58)
    const list = beside
      ? rect(right(pic) + 4, from, right(r) - pad - right(pic) - 4, room)
      : rect(r.x + pad, foot(pic), r.w - 2 * pad, foot(r) - pad - foot(pic))
    const each = Math.min(list.h / asks.length, 74)
    const y0 = list.y + (list.h - each * asks.length) / 2
    const rr = clamp(each * 0.24, 8, 15)
    const ls = clamp(each * 0.34, small ? 11 : 14, 22)
    const x = beside ? list.x + rr : list.x + list.w / 2 - Math.min(list.w * 0.38, 150)
    const long = list.x + list.w - x - rr * 1.7
    // All are as big as the longest can be, in one row where that isn't too small.
    const facts = asks.map((a) => says(a, answer(job, a)))
    const most = Math.min(...facts.map((t) => (wide(t, 15) < long ? fitted(t, ls, long, 15) : ls)))
    const sets = facts.map((t) => rowsIn(t, long, each - 2, most, 10, 2))
    const same = Math.min(...sets.map((q) => q.size))
    art =
      title +
      large(s, i, pic, asks, true) +
      facts
        .map((t, j) => {
          const y = y0 + each * (j + 0.5)
          const { rows: lines } = rowsIn(t, long, each - 2, same, same, 2)
          return fade(
            part(rows, j / (asks.length + 1), (j + 1) / (asks.length + 1)),
            tick(x, y, rr) + block(x + rr * 1.7, y, same, lines, INK, 'start'),
          )
        })
        .join('')
  } else {
    const by = differs(job, work, i) ?? job.asks[0] ?? 'P'
    const mine = holds(hung(job, i).shape, by)
    const halves = beside
      ? [
          rect(r.x + pad, r.y + pad, r.w / 2 - 1.5 * pad, r.h - 2 * pad),
          rect(r.x + r.w / 2 + pad / 2, r.y + pad, r.w / 2 - 1.5 * pad, r.h - 2 * pad),
        ]
      : [
          rect(r.x + pad, r.y + pad, r.w - 2 * pad, r.h / 2 - 1.5 * pad),
          rect(r.x + pad, r.y + r.h / 2 + pad / 2, r.w - 2 * pad, r.h / 2 - 1.5 * pad),
        ]
    const half = (q: Rect, title: string, yes: boolean, inner: (p: Rect) => string): string => {
      const set = rowsIn(says(by, yes), q.w - 12, size * 2.3, size * 0.92, small ? 10 : 13)
      const low = set.rows.length * set.size * 1.18 + 6
      const pic = rect(q.x, q.y + size * 1.5, q.w, q.h - size * 1.5 - low - 4)
      return (
        box(q.x, q.y, q.w, q.h, 10, { fill: '#f3ead6', w: 0 }) +
        text(q.x + q.w / 2, q.y + size * 0.85, size, title) +
        inner(pic) +
        block(q.x + q.w / 2, foot(q) - low / 2 - 1, set.size, set.rows, yes ? '#1d6b30' : '#a8420f')
      )
    }
    const [a, b] = halves as [Rect, Rect]
    art =
      half(a, LABELS.this, mine, (p) => large(s, i, p, [by], false)) +
      half(b, LABELS.lost, !mine, (p) => {
        const h = Math.min(p.h * 0.86, p.w * 0.8)
        const w = h * 0.8
        const [x, y] = [p.x + p.w / 2, p.y + p.h / 2]
        return (
          box(x - w / 2, y - h / 2, w, h, 10, { fill: '#d9b384', ink: '#7a5127', w: 3 }) +
          text(x, y, h * 0.6, '?', '#7a5127')
        )
      })
  }
  // Two cords that it came down by.
  const cords = path(
    `M${n(r.x + 30)} ${n(r.y - foot(r))}V${n(r.y)}M${n(right(r) - 30)} ${n(r.y - foot(r))}V${n(r.y)}`,
    { ink: '#6b3c14', w: 3 },
  )
  return `<clipPath id="wallhole"><rect x="${n(wall.x - 2)}" y="${n(wall.y)}" width="${n(wall.w + 6)}" height="${n(wall.h + 8)}" rx="14"/></clipPath><g clip-path="url(#wallhole)"><g transform="translate(0 ${n(drop)})">${cords}${sheet}${art}</g></g>`
}
