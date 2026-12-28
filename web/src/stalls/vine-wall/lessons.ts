// The Vine Wall's lessons (specs/stalls/w09-vine-wall.md VW-30, VW-31): a snail on a path, never a vine, and never as far in as
// long as any two photos of a round (TS-35).
import type { LessonArt } from '../bakery/view/lesson.js'
import type { Point } from '../../town-games/stage.ts'
import { chip, chipWide } from '../shop/board.ts'
import { MEANS } from '../shop/hollow.ts'
import { stepper } from '../shop/lesson.ts'
import { TERM } from '../shop/look.ts'
import { box, dot, f, path, see, text } from '../shop/pen.ts'
import { GOLD, INK } from '../shop/world-09.ts'
import { snail } from './draw.ts'

interface Area {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
const HALO = '#e3edea'
const { much: FAR, times: LONG } = MEANS
/** The two strings of the lesson: the faster one, and the longer one. */
const [FAST, SLOW] = ['#b9472f', '#4c7186'] as const

/** A bit of path from x, `w` long, its top at y, with a mark at the end of every part. */
function lane(x: number, y: number, w: number, high: number, parts: number, fill: string): string {
  let s =
    box(x, y, w, high, high * 0.28, { fill: '#efe0c2', ink: '#8a6a3c', w: 2.6 }) +
    path(`M${f(x + 7)} ${f(y + high * 0.26)}h${f(w - 14)}`, { ink: '#f9f0dd', w: 3 })
  for (let i = 1; i < parts; i++)
    s += path(`M${f(x + (w * i) / parts)} ${f(y - high * 0.3)}v${f(high * 1.6)}`, {
      ink: fill,
      w: 3,
    })
  return s
}
/** From x0 to x1, with a foot at both ends and its name in the middle. `down`: it opens that way. */
function brace(
  [x0, x1]: readonly [number, number],
  y: number,
  size: number,
  words: string,
  ink: string,
  down: boolean,
): string {
  const k = down ? 1 : -1
  return (
    path(`M${f(x0)} ${f(y + k * size * 0.4)}V${f(y)}H${f(x1)}V${f(y + k * size * 0.4)}`, {
      ink,
      w: 3,
    }) + text((x0 + x1) / 2, y - k * size * 0.78, size, words, { fill: ink })
  )
}
/** A graph with its axes at the left and the bottom of what it is given. */
function axes(a: Area, size: number, along: string, up: string) {
  const [x0, y0] = [a.x + size * 1.6, a.y + a.h - size * 1.9]
  const [x1, y1] = [a.x + a.w - size * 0.6, a.y + size * 1.7]
  const at = (u: number, v: number): Point => ({ x: x0 + (x1 - x0) * u, y: y0 - (y0 - y1) * v })
  let lines = ''
  for (let i = 1; i <= 7; i++) {
    lines += `M${f(at(i / 7, 0).x)} ${f(y0)}V${f(y1)}M${f(x0)} ${f(at(0, i / 7).y)}H${f(x1)}`
  }
  const svg =
    path(lines, { ink: 'rgba(51,41,74,.12)', w: 1.5 }) +
    path(`M${f(x0)} ${f(y1 - 8)}V${f(y0)}H${f(x1 + 8)}`, { ink: INK, w: 3.4 }) +
    text(x1 + 4, y0 + size * 1.05, size * 0.86, along, { fill: LONG, at: 'end' }) +
    text(x0 - size * 0.3, y1 - size * 1.05, size * 0.86, up, { fill: FAR, at: 'start' })
  return { svg, at }
}
const line = (a: Point, b: Point, k: number, ink: string, w = 5): string =>
  k <= 0
    ? ''
    : path(`M${f(a.x)} ${f(a.y)}L${f(a.x + (b.x - a.x) * k)} ${f(a.y + (b.y - a.y) * k)}`, {
        ink: INK,
        w: w + 3,
      }) +
      path(`M${f(a.x)} ${f(a.y)}L${f(a.x + (b.x - a.x) * k)} ${f(a.y + (b.y - a.y) * k)}`, {
        ink,
        w,
      })
const curveOf = (pts: readonly Point[]): string =>
  pts.map((p, i) => `${i ? 'L' : 'M'}${f(p.x)} ${f(p.y)}`).join('')

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const size = Math.max(15, Math.min(25, a.w * 0.05, a.h * 0.085))
  const [cx, cy] = [a.x + a.w / 2, a.y + a.h / 2]
  if (book === 0 && page < 2) {
    const w = Math.min(a.w * 0.84, 620)
    const [x, high] = [cx - w / 2, Math.min(size * 1.5, a.h * 0.14)]
    const y = cy - high * (page === 0 ? 0 : 0.9)
    const k = page === 0 ? step(0, 0, 1300) : 1
    const small = (high / 26) * 1.5
    let s = lane(x, y, w, high, 3, page === 0 ? 'rgba(59,102,160,.45)' : LONG)
    if (page === 0) {
      s += snail(x + 20 * small + (w - 40 * small) * k, y + high * 0.3, small)
      s += see(
        step(1, 1100),
        brace([x, x + w], y - high * 1.35 - size * 0.7, size * 1.15, '12 cm', FAR, true),
      )
      s += see(
        step(2, 900),
        brace([x, x + w], y + high * 1.5 + size * 0.5, size * 1.15, '3 minutes', LONG, false),
      )
      return s
    }
    // The same path, a minute at a time.
    for (let i = 0; i < 3; i++) {
      const [l, r] = [x + (w * i) / 3, x + (w * (i + 1)) / 3]
      const seen = step(i)
      s += see(
        seen,
        box(l + 3, y + 3, r - l - 6, high - 6, high * 0.22, {
          fill: ['#cfe6d6', '#bcdcc8'][i % 2] ?? '',
        }) +
          text((l + r) / 2, y + high / 2, size * 1.1, '4 cm', { fill: FAR }) +
          text((l + r) / 2, y - size * 1.05, size * 0.92, `minute ${String(i + 1)}`, {
            fill: LONG,
          }),
      )
    }
    const big = size * 1.45
    const parts = [
      { chip: '12', fill: FAR, ink: '#fff' },
      { chip: '3', fill: LONG, ink: '#fff' },
      { chip: '4', fill: GOLD, ink: INK },
    ]
    const wides = parts.map((c) => chipWide(c.chip, big))
    let at = cx - (wides.reduce((n, v) => n + v, 0) + big * 2.8) / 2
    const ey = y + high + size * 2.6
    let sum = ''
    parts.forEach((c, i) => {
      if (i) {
        sum += text(at + big * 0.7, ey, big, i === 1 ? '÷' : '=')
        at += big * 1.4
      }
      sum += chip(at, ey, big, c, INK)
      at += wides[i] ?? 0
    })
    return s + see(step(3), sum)
  }
  if (book === 0 && page === 2) {
    // One centimeter is as long on both paths.
    const w = Math.min(a.w * 0.86, 640)
    const [x, cm] = [cx - w / 2, w / 14]
    const high = Math.min(size * 1.25, a.h * 0.11)
    const small = (high / 26) * 1.35
    const gap = Math.min(a.h * 0.5, high * 6.4)
    const one = (top: number, long: number, minutes: number, i: number): string => {
      const ink = i ? SLOW : FAST
      const each = long / minutes
      let s = lane(x, top, long * cm, high, minutes, ink)
      const k = step(i * 2, 700, 900)
      s += snail(x + 20 * small + (long * cm - 40 * small) * k, top + high * 0.3, small)
      const name = `${String(long)} cm in ${String(minutes)} minutes`
      s += text(x, top - high * 1.05 - size * 0.75, size, name, { fill: ink, at: 'start' })
      // How far in one minute.
      s += see(
        step(i * 2 + 1, 700),
        path(
          `M${f(x + 2)} ${f(top + high * 1.5)}v${f(size * 0.4)}H${f(x + each * cm)}v${f(-size * 0.4)}`,
          {
            ink,
            w: 3.4,
          },
        ) +
          text(x, top + high * 1.5 + size * 1.25, size * 0.95, `${String(each)} cm a minute`, {
            fill: ink,
            at: 'start',
          }),
      )
      return s
    }
    const top = cy - gap / 2 - high * 0.4
    return one(top, 12, 3, 0) + one(top + gap, 14, 7, 1)
  }
  const wide = Math.min(a.w * 0.94, a.h * 1.7)
  const g = { x: cx - wide / 2, y: a.y, w: wide, h: a.h }
  if (book === 0) {
    const { svg, at } = axes(g, size, 'minutes', 'cm')
    const o = at(0, 0)
    // 14 cm and 7 minutes are all of it.
    const [p, q] = [at(3 / 7, 12 / 14), at(1, 1)]
    const end = (b: Point, ink: string): string =>
      dot(b.x, b.y, size * 0.36, { fill: ink, ink: INK, w: 2.2 })
    // Over the steeper one's end, and under the other, in the corner it leaves free.
    const under = at(0.99, 0.5)
    return (
      svg +
      line(o, q, step(1, 900, 700), SLOW) +
      line(o, p, step(0, 900, 700), FAST, 6.5) +
      see(
        step(1),
        end(p, FAST) +
          text(p.x - size * 0.8, p.y, size, '4 a minute', { fill: FAST, halo: HALO, at: 'end' }),
      ) +
      see(
        step(2),
        end(q, SLOW) +
          text(under.x, under.y, size, '2 a minute', { fill: SLOW, halo: HALO, at: 'end' }),
      )
    )
  }
  if (page === 0) {
    const big = Math.min(size * 1.3, a.w * 0.052)
    const [top, low] = [cy - big * 1.35, cy + big * 1.35]
    const long = Math.min(a.w * 0.54, big * 10.4)
    const x = cx - Math.min(a.w * 0.2, big * 4)
    const say = (y: number, words: string, ink: string, k: number): string =>
      see(k, text(x, y, big, words, { fill: ink }))
    return (
      say(top, 'how much it changed', FAR, step(0)) +
      see(step(0), path(`M${f(x - long / 2)} ${f(cy)}h${f(long)}`, { ink: INK, w: 4 })) +
      say(low, 'how much time passed', LONG, step(1)) +
      see(
        step(2),
        text(x + long / 2 + big * 0.95, cy, big * 1.3, '=') +
          ['average', 'rate of', 'change']
            .map((words, i) =>
              text(x + long / 2 + big * 1.9, cy + (i - 1) * big * 1.35, big * 1.1, words, {
                fill: TERM,
                at: 'start',
              }),
            )
            .join(''),
      )
    )
  }
  const { svg, at } = axes(g, size, page === 1 ? 'minutes' : 'time', page === 1 ? 'cm' : 'how far')
  if (page === 1) {
    // Up slowly, and then faster and faster.
    const of = (u: number): Point => at(u, 0.08 + 0.86 * u ** 2)
    const pts = Array.from({ length: 41 }, (_, i) => of(i / 40))
    const [p, q] = [of(0.3), of(0.86)]
    const more = { x: (q.x - p.x) * 0.16, y: (q.y - p.y) * 0.16 }
    const [k, legs] = [step(1, 700, 600), step(2, 700)]
    return (
      svg +
      path(curveOf(pts), { ink: '#4f8272', w: 5.5 }) +
      line(
        { x: p.x - more.x, y: p.y - more.y },
        { x: q.x + more.x, y: q.y + more.y },
        k,
        TERM,
        3.6,
      ) +
      see(
        legs,
        path(`M${f(p.x)} ${f(p.y)}H${f(q.x)}`, {
          ink: LONG,
          w: 3.4,
          more: 'stroke-dasharray="3 7"',
        }) +
          path(`M${f(q.x)} ${f(p.y)}V${f(q.y)}`, {
            ink: FAR,
            w: 3.4,
            more: 'stroke-dasharray="3 7"',
          }),
      ) +
      [p, q].map((b) => dot(b.x, b.y, size * 0.4, { fill: GOLD, ink: INK, w: 2.4 })).join('') +
      see(
        k,
        text((p.x + q.x) / 2 - size * 1.1, (p.y + q.y) / 2 - size * 0.9, size * 1.2, 'slope', {
          fill: TERM,
          halo: HALO,
          at: 'end',
        }),
      )
    )
  }
  // It stops, races, and goes back, all over one string.
  const [p, q] = [at(0.06, 0.1), at(0.94, 0.86)]
  const way = [
    [0.06, 0.1],
    [0.16, 0.38],
    [0.24, 0.42],
    [0.44, 0.42],
    [0.5, 0.45],
    [0.6, 0.97],
    [0.66, 0.99],
    [0.78, 0.62],
    [0.83, 0.61],
    [0.94, 0.86],
  ] as const
  const pts = way.map(([u, v]) => at(u, v))
  let d = ''
  pts.forEach((b, i) => {
    const c = pts[i + 1]
    if (i === 0) d += `M${f(b.x)} ${f(b.y)}`
    else if (c) d += `Q${f(b.x)} ${f(b.y)} ${f((b.x + c.x) / 2)} ${f((b.y + c.y) / 2)}`
    else d += `L${f(b.x)} ${f(b.y)}`
  })
  const tag = (
    u: number,
    v: number,
    words: string,
    i: number,
    side: 'start' | 'end' | 'middle',
  ): string => {
    const b = at(u, v)
    return see(step(i, 500), text(b.x, b.y, size, words, { halo: HALO, at: side }))
  }
  return (
    svg +
    line(p, q, step(0, 0, 700), GOLD, 4.4) +
    see(step(1), path(d, { ink: '#4f8272', w: 5 })) +
    [p, q].map((b) => dot(b.x, b.y, size * 0.4, { fill: GOLD, ink: INK, w: 2.4 })).join('') +
    tag(0.29, 0.51, 'stops', 2, 'middle') +
    tag(0.525, 0.8, 'races', 3, 'end') +
    tag(0.72, 1.01, 'goes back', 4, 'start')
  )
}
