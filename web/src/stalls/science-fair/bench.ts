// The stand with the plants to judge, and the ruler with the ring that takes a pot by its rim (specs/stalls/w04-science-fair.md SN-01,
// SN-02).
import { box, oval, path, word } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { at, card, DARK, fade, GLOW, n, RED, rows, SOFT } from './pen.ts'
import { BASE, POT, right, type Bench, type Plan, type Stand } from './plan.ts'
import { SIGN } from './words.ts'

const WOOD = { fill: '#ffd983', ink: '#7a4a12' }

export function standArt({ sign, steps }: Stand): string {
  const mid = sign.x + sign.w / 2
  return (
    steps
      .map(
        (s) =>
          // What each stands on: a block, and the board that all of a row share.
          (s.h > 4
            ? box(s.x + 5, s.y, s.w - 10, s.h + 4, 4, { fill: '#e6b87a', ink: '#7a4a22', w: 3 }) +
              path(`M${n(s.x + 12)} ${n(s.y + 7)}h${n(s.w - 24)}`, { ink: '#f6d3a0', w: 3 })
            : '') +
          box(s.x - 3, s.y + s.h, s.w + 6, 10, 3, { fill: '#c98546', ink: '#6e3c17', w: 3 }),
      )
      .join('') +
    box(sign.x + 2, sign.y + 3, sign.w, sign.h, 8, { fill: 'rgba(70,40,30,.22)', w: 0 }) +
    box(sign.x, sign.y, sign.w, sign.h, 8, { fill: '#fff6dd', ink: '#8a5426', w: 3 }) +
    word(mid, sign.y + sign.h / 2 + 5, 14, SIGN.stand, '#5a3413')
  )
}

/** How long each mark is, as a part of the longest: the more of an inch, the longer. */
const MARK = [1, 0.36, 0.56, 0.36, 0.78, 0.36, 0.56, 0.36] as const
/** The marks of a ruler from one eighth to another, `up` units each, 0 at y. */
function marks(
  x: number,
  y: number,
  up: number,
  from: number,
  to: number,
  long: number,
  w: number,
): string {
  let [thick, thin] = ['', '']
  for (let h = from; h <= to; h++) {
    const d = `M${n(x)} ${n(y - h * up)}h${n(long * (MARK[((h % 8) + 8) % 8] ?? 1))}`
    if (h % 8 === 0) thick += d
    else thin += d
  }
  return path(thin, { ink: '#4a2c0c', w, more: '' }) + path(thick, { ink: '#4a2c0c', w: w * 1.5 })
}
export function rulerArt(b: Bench): string {
  const { ruler: r, rim, inch } = b
  const mid = r.x + r.w / 2
  const size = Math.max(14, Math.min(24, inch * 0.24))
  const numbers = [0, 1, 2, 3]
    .map((i) =>
      word(
        right(r) - 11,
        Math.max(r.y + size * 0.86, rim.y - i * inch + size * 0.35),
        size,
        String(i),
        '#4a2c0c',
      ),
    )
    .join('')
  return (
    box(r.x + 3, r.y + 5, r.w, r.h, 6, { fill: 'rgba(70,40,30,.2)', w: 0 }) +
    box(r.x, r.y, r.w, r.h, 6, { ...WOOD, w: 3.4 }) +
    path(`M${n(right(r) - 4)} ${n(r.y + 8)}V${n(r.y + r.h - 8)}`, { ink: '#f0bd55', w: 3 }) +
    marks(r.x + 2, rim.y, inch / 8, 0, 24, r.w * 0.54, 2.1) +
    numbers +
    word(mid, r.y + r.h - 6.5, 14, SIGN.inches, '#4a2c0c')
  )
}
/** The ring closes round the pot it holds, so that its letter stays in sight: `pot` is how wide that is, for an inch of 96. */
function ringOf({ rim, inch, bay }: Bench, pot: number | null) {
  const k = inch / BASE
  const q = Math.max(0.55, Math.min(1, k))
  const w = pot === null ? bay.w * 0.94 : Math.min(bay.w * 0.94, (pot + 10) * k)
  return { w, q, y: rim.y + 5 * q, high: 9 * q }
}
/** The stand that holds the ring, behind the pot. */
export function ringBack(b: Bench, glows: number, pot: number | null): string {
  const { rim, ruler, bay } = b
  const { w, y, high, q } = ringOf(b, pot)
  return (
    (glows
      ? box(bay.x + 2, bay.y + 2, bay.w - 6, bay.h - 6, 16, {
          fill: GLOW,
          w: 0,
          more: `opacity="${(0.22 + glows * 0.22).toFixed(2)}"`,
        }) +
        box(bay.x + 2, bay.y + 2, bay.w - 6, bay.h - 6, 16, {
          ink: '#d58a00',
          w: 3,
          more: 'stroke-dasharray="9 8"',
        })
      : '') +
    path(`M${n(rim.x)} ${n(y)}H${n(ruler.x + 6)}`, { ink: '#3d3947', w: 11 * q }) +
    path(`M${n(rim.x)} ${n(y)}H${n(ruler.x + 6)}`, { ink: '#a9b0c0', w: 5 * q }) +
    oval(rim.x, y, w / 2, high, { fill: '#4a4556', ink: '#3d3947', w: 7 * q }) +
    oval(rim.x, y, w / 2, high, { ink: '#a9b0c0', w: 3 * q })
  )
}
/** The near half of the ring, over the pot. */
export function ringFront(b: Bench, pot: number | null): string {
  const { w, y, high, q } = ringOf(b, pot)
  const [x, r] = [b.rim.x, w / 2]
  const d = `M${n(x - r)} ${n(y)}A${n(r)} ${n(high)} 0 0 0 ${n(x + r)} ${n(y)}`
  return path(d, { ink: '#3d3947', w: 8 * q }) + path(d, { ink: '#b9c0ce', w: 3.6 * q })
}
/** While nobody is at the ruler: where a pot goes, and which way. */
export function emptyBay({ rim, inch, bay }: Bench, bob: number): string {
  const k = inch / BASE
  const [w, h] = [78 * k, 60 * k]
  const dash = { ink: '#7a6a72', w: 3, more: 'stroke-dasharray="7 7"' }
  // Smaller where there is little room over the ring.
  const a = inch < 52 ? 0.62 : 1
  const y = rim.y - 24 - bob * 8 * a
  return (
    path(
      `M${n(rim.x - w / 2)} ${n(rim.y + 12)}L${n(rim.x - w * 0.35)} ${n(rim.y + h)}H${n(rim.x + w * 0.35)}L${n(rim.x + w / 2)} ${n(rim.y + 12)}`,
      { ...dash, fill: 'rgba(255,255,255,.4)' },
    ) +
    at(
      rim.x,
      y + 6,
      path('M-8 -36h16v16h12L0 0l-20 -20h12Z', { fill: '#ffcf33', ink: '#7a4a08', w: 3 / a }),
      a,
    ) +
    rows(rim.x, rim.y - 26 - 36 * a - 36, bay.w - 8, 15, SIGN.here, DARK).svg
  )
}
export function ruleSign({ sign }: Bench): string {
  const set = rows(sign.x + sign.w / 2, 0, sign.w - 12, 14, SIGN.rule)
  const h = Math.min(set.high + 9, sign.h)
  const r: Rect = { ...sign, h }
  return (
    card(r, '#fff6dd', '#8a5426', 8) +
    rows(r.x + r.w / 2, r.y + h / 2, r.w - 12, 14, SIGN.rule, '#5a3413').svg
  )
}

/** The inch that the glass shows: the whole one the tip is in, and a little more at each end. */
export function lensSpan(h: number): readonly [from: number, to: number] {
  const from = h % 8 === 0 ? h - 5 : Math.floor(h / 8) * 8 - 1.4
  return [Math.max(-1.4, from), Math.max(-1.4, from) + (h % 8 === 0 ? 10 : 10.8)]
}
/**
 * SN-02: the level string from a tip to the ruler, and the glass that shows that part of the ruler larger. `h` is where the string
 * is, in eighths, and `k` how far all this has come.
 */
export function glass(b: Bench, h: number, k: number, span = lensSpan(h)): string {
  const { rim, inch, ruler } = b
  const y = rim.y - (h * inch) / 8
  const [from, to] = span
  const up = b.lens.h / (to - from)
  // It is held so that the string goes straight on in it, as far as there is room for that.
  const [top, low] = [ruler.y + 2, ruler.y + ruler.h - b.lens.h]
  const r = { ...b.lens, y: Math.max(top, Math.min(low, y - (to - h) * up)) }
  const yOf = (e: number): number => r.y + r.h - (e - from) * up
  const [y0, y1] = [rim.y - (from * inch) / 8, rim.y - (to * inch) / 8]
  const face = 'lens'
  const long = r.w * 0.44
  const size = Math.min(34, up * 1.3)
  const names = Array.from({ length: 6 }, (_, i) => i)
    .filter((i) => i * 8 >= from && i * 8 <= to)
    .map((i) => word(right(r) - size * 0.62, yOf(i * 8) + size * 0.35, size, String(i), '#4a2c0c'))
    .join('')
  const tip = yOf(h)
  const own = MARK[h % 8] ?? 1
  const end = rim.x + (ruler.x + 1 - rim.x) * k
  const from0 = r.x + 17
  return (
    // The string ends at the ruler's edge, and the mark it meets is lit, as long as it is.
    path(`M${n(rim.x)} ${n(y)}H${n(end)}`, { ink: '#fff', w: 6 }) +
    path(`M${n(rim.x)} ${n(y)}H${n(end)}`, { ink: RED, w: 3 }) +
    (k > 0.9
      ? path(`M${n(ruler.x + 2)} ${n(y)}h${n(ruler.w * 0.54 * own)}`, { ink: RED, w: 3.4 })
      : '') +
    fade(
      k,
      // What it shows, on the ruler itself, and the way from there to the glass.
      path(
        `M${n(right(ruler))} ${n(y1)}L${n(r.x + 3)} ${n(r.y + 5)}V${n(r.y + r.h - 5)}L${n(right(ruler))} ${n(y0)}Z`,
        { fill: 'rgba(120,190,235,.4)', w: 0 },
      ) +
        path(`M${n(ruler.x + 1)} ${n(y1)}H${n(right(ruler) - 1)}V${n(y0)}H${n(ruler.x + 1)}`, {
          ink: '#2f7fb8',
          w: 2.4,
        }) +
        path(`M${n(r.x + r.w * 0.6)} ${n(r.y + r.h)}l10 24`, { ink: '#3d3947', w: 15 }) +
        path(`M${n(r.x + r.w * 0.6 + 2)} ${n(r.y + r.h + 7)}l7 16`, { ink: '#e2794a', w: 7 }) +
        `<clipPath id="${face}"><rect x="${n(r.x)}" y="${n(r.y)}" width="${n(r.w)}" height="${n(r.h)}" rx="20"/></clipPath>` +
        `<g clip-path="url(#${face})">` +
        box(r.x, r.y, r.w, r.h, 0, { fill: '#ffe6a6', w: 0 }) +
        marks(from0, r.y + r.h + from * up, up, Math.ceil(from), Math.floor(to), long, 3.4) +
        names +
        path(`M${n(from0)} ${n(tip)}h${n(long * own)}`, { ink: RED, w: 5 }) +
        path(`M${n(r.x)} ${n(tip - 8)}L${n(from0 - 3)} ${n(tip)}L${n(r.x)} ${n(tip + 8)}Z`, {
          fill: RED,
          ink: '#fff',
          w: 1.6,
        }) +
        '</g>' +
        box(r.x, r.y, r.w, r.h, 20, { ink: '#3d3947', w: 9 }) +
        box(r.x, r.y, r.w, r.h, 20, { ink: '#8fc8ea', w: 3.4 }),
    )
  )
}
/** The two tabs over the plants at levels 3 and 4 (SN-16). */
export function tabsArt({ tabs, frame }: Plan, open: 'stand' | 'plot', glows: number): string {
  if (!tabs) return ''
  void frame
  return tabs
    .map((r, i) => {
      const on = (i === 0) === (open === 'stand')
      const name = i === 0 ? SIGN.measure : SIGN.plot
      const glow = !on && i === 1 && glows > 0
      const size = r.w < 90 ? 14.5 : 17
      const [ix, iy] = [r.x + (r.w - size * 4.4 - 22) / 2, r.y + r.h / 2]
      const icon =
        i === 0
          ? box(ix - 1, iy - 12, 11, 24, 2, { ...WOOD, w: 2.2 }) +
            path(
              `M${n(ix)} ${n(iy - 7)}h4M${n(ix)} ${n(iy - 2)}h6M${n(ix)} ${n(iy + 3)}h4M${n(ix)} ${n(iy + 8)}h6`,
              { ink: '#4a2c0c', w: 1.6 },
            )
          : path(
              `M${n(ix - 3)} ${n(iy + 9)}h19M${n(ix)} ${n(iy + 6)}v6M${n(ix + 6.5)} ${n(iy + 6)}v6M${n(ix + 13)} ${n(iy + 6)}v6`,
              { ink: '#4a2c0c', w: 2 },
            ) +
            [
              [0, 1],
              [6.5, 1],
              [6.5, -7],
              [13, 1],
            ]
              .map(([x = 0, y = 0]) =>
                box(ix + x - 2.7, iy + y - 4, 5.6, 6.4, 1.4, { fill: '#3d86d6', w: 0 }),
              )
              .join('')
      const small = r.w < 82
      return (
        (glow
          ? box(r.x - 4, r.y - 4, r.w + 8, r.h + 8, 15, {
              fill: GLOW,
              w: 0,
              more: `opacity="${(0.4 + glows * 0.6).toFixed(2)}"`,
            })
          : '') +
        box(r.x, r.y + 5, r.w, r.h - 3, 12, { fill: on ? '#8a5426' : '#9a8877', w: 0 }) +
        box(r.x, r.y, r.w, r.h - 3, 12, {
          fill: on ? '#fffdf4' : '#eadcc4',
          ink: on ? '#8a5426' : '#a08a72',
          w: 3,
        }) +
        (small ? '' : icon) +
        word(
          small ? r.x + r.w / 2 : ix + 20 + (size * 4.4) / 2,
          iy + size * 0.33,
          size,
          name,
          on ? DARK : SOFT,
        )
      )
    })
    .join('')
}
export const potTop = (inch: number): number => (POT.h * inch) / BASE
export { at }
