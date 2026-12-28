// The cards of the last two levels (specs/stalls/w04-clock-tower.md CL-18, CL-19): the bells that have rung, and, once the clock
// has run, every one there was.
import { widthOf } from '../bakery/view/writing.js'
import { box, path } from '../../town-games/draw.ts'
import { lerp } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, plaque, sign, TERM } from '../shop/look.ts'
import { at, chime, list, rowsOf } from './card.ts'
import type { Hue } from './face.ts'
import { BLUE, cog, RED } from './gear.ts'
import { ringsTo, type Meet, type Nests, type Rule } from './rounds.ts'
import type { Show } from './show.ts'
import { about, rule } from './words.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const fade = (k: number, inner: string): string =>
  k <= 0 ? '' : k >= 1 ? inner : `<g opacity="${k.toFixed(2)}">${inner}</g>`
export const HUES: readonly [Hue, Hue] = [RED, BLUE]
const wideOf = (text: string): number => widthOf(text, 1, 700)

/** The biggest letters in which so many numbers go into a box. */
function biggest(many: number, w: number, h: number, least: number): number {
  for (let size = 46; size > least; size -= 1)
    if (rowsOf(many, w, size).rows * size * 1.45 <= h) return size
  return least
}
/** The first three, each under a bell, and three dots: it goes on. */
function begun(r: Rect, all: readonly number[], least: number, hue?: Hue, ink = GIVEN): string {
  const cw = Math.min(r.w / 4, 130)
  const size = clamp(Math.min(cw * 0.5, r.h * 0.44), least, 60)
  const h = clamp(size * 0.86, 22, Math.min(46, r.h * 0.4))
  const x = (i: number): number => r.x + r.w / 2 + (i - 1.5) * cw
  const y = r.y + r.h / 2 + h * 0.56
  return (
    all
      .map(
        (v, i) =>
          chime(x(i), y - size * 0.62 - h * 0.55, h, hue) + sign(x(i), y, String(v), size, ink),
      )
      .join('') +
    path(
      [-0.34, 0, 0.34]
        .map(
          (d) =>
            `M${String(Math.round(x(3) + d * size * 1.3))} ${String(Math.round(y + size * 0.16))}h.1`,
        )
        .join(''),
      {
        ink,
        w: size * 0.17,
      },
    )
  )
}

/** Level 4. */
export function nestCard(r: Rect, job: Nests, show: Show, nest: number, least: number): string {
  const all = ringsTo(job, job.nests.at(-1) ?? 0)
  const z = show.card
  let s = plaque(r.x, r.y, r.w, r.h, '#fffaf0', '#8a5426')
  s += fade(1 - z * 2, begun(r, all.slice(0, 3), least))
  if (z > 0.5) {
    const note = about(all, job.cog)
    const ns = clamp((r.w - 50) / wideOf(note), least, 36)
    // The bell is beside them all, as on the first levels' cards.
    const inner = { ...r, x: r.x + 46, w: r.w - 60 }
    const size = biggest(all.length, inner.w, r.h - ns * 2.6 - 8, least)
    const high = rowsOf(all.length, inner.w, size).rows * size * 1.45
    const top = r.y + (r.h - high - ns * 1.7) / 2
    const hit = all.includes(nest) ? { at: nest, fill: '#ffe0c2', ink: TERM } : null
    const it = list(inner, top, all, size, GIVEN, hit)
    s += fade(
      z * 2 - 1,
      chime(r.x + 28, top + high / 2, 34) +
        it.svg +
        fade(show.why, sign(r.x + r.w / 2, it.end + ns, note, ns, '#17703a')),
    )
  }
  return s
}

/** Level 5: a strip for each bell, in its own color. */
export function meetCard(r: Rect, job: Meet, show: Show, least: number): string {
  const z = show.card
  const h = (r.h - 10) / 2
  return job.bells
    .map((b: Rule, i) => {
      const hue = HUES[i] ?? RED
      const q: Rect = { x: r.x, y: r.y + i * (h + 10), w: r.w, h }
      const text = rule(b)
      // Where there is room the rule has the left of it, and else the top. Once the clock has run it has the top.
      const beside = q.w > 520 ? 1 - z : 0
      const cr = lerp(clamp(h * 0.24, 18, 26), clamp(h * 0.3, 20, 42), beside)
      const room = lerp(q.w - 28, q.w * 0.54 - 26, beside)
      const line = clamp((room - cr * 2 - 12) / wideOf(text), least, 30)
      const long = line * wideOf(text) + cr * 2 + 12
      const tx = lerp(q.x + (q.w - long) / 2, q.x + 16, beside)
      const ty = lerp(q.y + 16 + cr, q.y + 6 + h / 2, beside)
      const rest: Rect =
        beside > 0.5
          ? { x: tx + long + 10, y: q.y + 14, w: q.x + q.w - tx - long - 18, h: h - 20 }
          : { x: q.x + 10, y: ty + cr, w: q.w - 20, h: q.y + q.h - ty - cr - 4 }
      let s =
        plaque(q.x, q.y, q.w, q.h, '#fffaf0', hue.dark) +
        box(q.x + 6, q.y + 6, q.w - 12, 6, 3, { fill: hue.body, w: 0 }) +
        at(tx + cr, ty, 1, cog(b.cog, cr, 0, hue)) +
        sign(tx + cr * 2 + 12 + (line * wideOf(text)) / 2, ty, text, line, hue.dark)
      s += fade(1 - z * 2, begun(rest, ringsTo(b, b.start + 2 * b.cog.n), least, hue, hue.dark))
      if (z > 0.5) {
        const all = ringsTo(b, job.at)
        const size = biggest(all.length, rest.w, rest.h, least)
        const { rows } = rowsOf(all.length, rest.w, size)
        const mark = { at: job.at, fill: '#ffe98a', ink: TERM }
        s += fade(
          z * 2 - 1,
          list(
            rest,
            rest.y + Math.max(0, rest.h - rows * size * 1.45) / 2,
            all,
            size,
            hue.dark,
            show.why > 0 ? mark : null,
          ).svg,
        )
      }
      return s
    })
    .join('')
}
