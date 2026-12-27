// The Culture Room's lessons (specs/stalls/w09-culture-room.md CR-48, CR-49): mold on a slice of bread, in amounts that no flask
// has and with hours between them, which no rail's notches have (TS-35).
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { TERM } from '../shop/look.ts'
import { box, dot, path, see, text, wide } from './draw.ts'
import { GIVEN, INK, MADE, PAPER } from './skin.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)
type P = readonly [x: number, y: number]
interface Area {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
const MOLD = { fill: '#8fb08a', ink: '#23453f' }
const CURVE = '#4f8272'

const arrow = (from: P, by: P, to: P, ink: string, w = 3.4): string => {
  const turn = Math.atan2(to[1] - by[1], to[0] - by[0])
  const tip = (d: number): string =>
    `${f(to[0] - Math.cos(turn + d) * 11)} ${f(to[1] - Math.sin(turn + d) * 11)}`
  return path(
    `M${f(from[0])} ${f(from[1])}Q${f(by[0])} ${f(by[1])} ${f(to[0])} ${f(to[1])}M${tip(0.5)}L${f(to[0])} ${f(to[1])}L${tip(-0.5)}`,
    { ink, w },
  )
}
/** Where words over an arc go: over its top. */
const crown = (a: P, by: P, b: P): P => [
  (a[0] + 2 * by[0] + b[0]) / 4,
  (a[1] + 2 * by[1] + b[1]) / 4,
]

/** The bread, with a spot of so many squares for every hour, three to a row: twice as many are twice as high. */
function spots(a: Area, size: number, seen: (hour: number) => number) {
  const all = [3, 6, 12, 24]
  const col = Math.min(a.w / 4.2, 150)
  const s = Math.min((a.h - size * 5.4) / 8.3, (col * 0.72) / 3, 34)
  // In the middle of what height there is.
  const foot = a.y + (a.h + s * 8 + size * 2.4 - size * 2.8) / 2
  const x = (hour: number): number => a.x + a.w / 2 + (hour - 1.5) * col
  const top = (hour: number): number => foot - ((all[hour] ?? 0) / 3) * s
  const [l, w] = [x(0) - col * 0.52, col * 4.04]
  let svg =
    box(l, foot, w, size * 1.02, 9, { fill: '#e8c48c', ink: '#7a4a18', w: 3 }) +
    path(`M${f(l + 12)} ${f(foot + 6)}h${f(w - 24)}`, { ink: '#f7e0b6', w: 4 })
  all.forEach((n, hour) => {
    const k = seen(hour)
    if (k <= 0) return
    let squares = ''
    for (let i = 0; i < n; i++)
      squares += box(
        x(hour) + ((i % 3) - 1.5) * s,
        foot - (Math.floor(i / 3) + 1) * s,
        s,
        s,
        s * 0.22,
        { ...MOLD, w: 1.8 },
      )
    svg += see(k, squares + text(x(hour), top(hour) - size * 0.8, size * 1.15, String(n)))
  })
  for (let hour = 0; hour < 4; hour++)
    svg += text(x(hour), foot + size * 1.85, size * 0.86, String(hour), { fill: GIVEN })
  svg += text(l + w - 4, foot + size * 2.75, size * 0.8, 'hours', { fill: GIVEN, at: 'end' })
  return { svg, x, top, col }
}

/** A small graph from one hour to another, with the curve `start × 2^(hour / double)`. */
function graph(
  a: Area,
  size: number,
  {
    from,
    to,
    most,
    start,
    double,
    left = 2.2,
  }: {
    readonly from: number
    readonly to: number
    readonly most: number
    readonly start: number
    readonly double: number
    readonly left?: number
  },
) {
  const [x0, x1] = [a.x + size * left, a.x + a.w - size * 1.4]
  const [y0, y1] = [a.y + a.h - size * 2.2, a.y + size * 1.7]
  const x = (hour: number): number => x0 + ((x1 - x0) * (hour - from)) / (to - from)
  const y = (v: number): number => y0 - ((y0 - y1) * v) / most
  const at = (hour: number): number => start * 2 ** (hour / double)
  const curve = (h0: number, h1: number): string => {
    const points: string[] = []
    for (let i = 0; i <= 50; i++) {
      const h = h0 + ((h1 - h0) * i) / 50
      points.push(`${f(x(h))} ${f(y(at(h)))}`)
    }
    return `M${points.join('L')}`
  }
  let lines = ''
  let hours = ''
  for (let h = Math.ceil(from); h <= to; h++) {
    lines += `M${f(x(h))} ${f(y0)}V${f(y1 - 8)}`
    hours += text(x(h), y0 + size * 1.05, size * 0.86, String(h).replace('-', '−'), { fill: GIVEN })
  }
  const upright = from < 0 ? x(0) : x0
  const axes =
    path(lines, { ink: 'rgba(51,41,74,.13)', w: 1.6 }) +
    path(
      `M${f(upright)} ${f(y1 - 12)}V${f(y0)}M${f(x0 - (from < 0 ? 8 : 0))} ${f(y0)}H${f(x1 + 14)}`,
      {
        ink: INK,
        w: 3.4,
      },
    ) +
    hours +
    text(x1 + 12, y0 + size * 1.9, size * 0.8, 'hours', { fill: GIVEN, at: 'end' })
  const point = (h: number, k = 1): string =>
    see(k, dot(x(h), y(at(h)), size * 0.36, { fill: '#e9ae3c', ink: INK, w: 2.4 }))
  return { axes, x, y, at, curve, point, y0, y1, x0, x1 }
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const size = Math.max(15, Math.min(25, a.w * 0.052, a.h * 0.08))
  const name = (x: number, y: number, words: string, k = 1, fill = INK, big = 1): string =>
    see(k, text(x, y, size * big, words, { fill, halo: '#e3edea' }))

  if (book === 0 && page < 3) {
    // Forward the spots come up from the left, and backward from the right.
    const back = page === 1
    const s = spots(a, size, (h) => (page === 2 ? 1 : step(back ? 3 - h : h)))
    let arcs = ''
    for (let i = 0; i < 3; i++) {
      // Between the numbers, over the lower one.
      const [hi, lo] = page === 0 ? [i + 1, i] : [3 - i, 2 - i]
      const over = size * 1.75
      const [high, low]: [P, P] = [
        [s.x(hi) - Math.min(s.col * 0.4, size * 1.4), s.top(hi) - size * 0.75],
        [s.x(lo) + 2, s.top(lo) - over],
      ]
      const by: P = [low[0] + 2, Math.min(high[1], low[1] - size * 0.3) - size * 0.5]
      const k = page === 2 ? step(i) : step(i + 1)
      const [mx, my] = crown(low, by, high)
      if (page === 0)
        arcs +=
          see(k, arrow(low, by, high, CURVE)) +
          name(mx - size * 0.9, my - size * 0.55, '×2', k, '#2f6153')
      else if (page === 1)
        arcs +=
          see(k, arrow(high, by, low, MADE)) +
          name(mx - size * 0.9, my - size * 0.6, 'half', k, MADE)
      else
        arcs +=
          see(k, arrow(high, by, low, MADE)) +
          see(
            k,
            dot(mx - size * 0.5, my - size * 0.5, size * 0.72, { fill: MADE, ink: INK, w: 2.4 }) +
              text(mx - size * 0.5, my - size * 0.48, size, String(i + 1), { fill: PAPER }),
          )
    }
    return s.svg + arcs
  }
  if (book === 0) {
    const q = graph(a, size, { from: 0, to: 3, most: 44, start: 14.14, double: 2 })
    const values = [14, 20, 28, 40]
    const line = path(q.curve(0, 3), { ink: CURVE, w: 5 })
    let s = q.axes + line
    values.forEach((v, h) => {
      const pair = h % 2 === 1
      s +=
        q.point(h) +
        (pair
          ? see(step(h === 1 ? 0 : 1), dot(q.x(h), q.y(q.at(h)), size * 0.8, { ink: MADE, w: 4 }))
          : '') +
        name(
          q.x(h) + (h === 0 ? size * 0.9 : -size * 0.7),
          q.y(q.at(h)) - size * 1.3,
          String(v),
          1,
          pair ? MADE : INK,
          pair ? 1.25 : 1,
        )
    })
    // How long that took, along the bottom.
    const k = step(2)
    const y = q.y0 - size * 1.1
    const [l, r] = [q.x(1), q.x(3)]
    return (
      s +
      see(
        step(1),
        path(`M${f(l)} ${f(q.y(20) + size)}V${f(q.y0)}M${f(r)} ${f(q.y(40) + size)}V${f(q.y0)}`, {
          ink: MADE,
          w: 2.6,
          more: 'stroke-dasharray="3 8"',
        }),
      ) +
      see(
        k,
        arrow([(l + r) / 2, y], [l + 20, y], [l + 5, y], MADE) +
          arrow([(l + r) / 2, y], [r - 20, y], [r - 5, y], MADE),
      ) +
      name((l + r) / 2, y - size * 0.95, '2 hours', k, MADE, 1.1)
    )
  }
  if (page === 0) {
    const q = graph(a, size, { from: 0, to: 3, most: 26, start: 3, double: 1, left: 1.6 })
    let s = q.axes + path(q.curve(0, 3), { ink: CURVE, w: 5 })
    for (let h = 0; h < 4; h++) {
      s += q.point(h)
      if (h === 3) continue
      const [p, r]: [P, P] = [
        [q.x(h) + 4, q.y(q.at(h)) - size * 0.8],
        [q.x(h + 1) - size * 0.7, q.y(q.at(h + 1)) - size * 0.35],
      ]
      const by: P = [p[0] + (r[0] - p[0]) * 0.25, r[1] - size * 0.7]
      const [mx, my] = crown(p, by, r)
      s +=
        see(step(h), arrow(p, by, r, MADE)) +
        name(mx - size * 0.5, my - size * 0.8, '×2', step(h), MADE)
    }
    // The rule itself, in the corner that the curve leaves free.
    const big = size * 1.9
    const [x, y] = [q.x0 + size * 1.2, q.y1 + size * 1.6]
    const w = wide('3 × 2', big, true)
    return (
      s +
      see(
        step(3),
        text(x, y, big, '3 × 2', { fill: GIVEN, hand: true, at: 'start' }) +
          text(x + w + 3, y - big * 0.42, big * 0.62, 't', { fill: MADE, hand: true, at: 'start' }),
      )
    )
  }
  if (page === 1) {
    const q = graph(a, size, { from: 0, to: 3, most: 26, start: 3, double: 1, left: 2.6 })
    const [x, y] = [q.x(0), q.y(3)]
    const k = step(0)
    const tag: P = [x + size * 1.3, Math.min(y - size * 4.2, q.y(8.6) - size)]
    return (
      q.axes +
      path(q.curve(0, 3), { ink: CURVE, w: 5 }) +
      [1, 2, 3].map((h) => q.point(h)).join('') +
      see(k, dot(x, y, size * 0.95, { ink: TERM, w: 4.4 })) +
      q.point(0) +
      name(x - size * 1.7, y, '3', k, TERM, 1.35) +
      see(
        step(1),
        arrow(
          [tag[0] + size * 1.6, tag[1] + size * 0.8],
          [x + size * 2.4, y - size * 1.6],
          [x + size * 0.95, y - size * 0.95],
          TERM,
        ),
      ) +
      see(
        step(1),
        text(tag[0] - size * 0.2, tag[1], size * 1.15, 'y-intercept', {
          fill: TERM,
          at: 'start',
          halo: '#e3edea',
        }),
      )
    )
  }
  const q = graph(a, size, { from: -4, to: 2, most: 13.4, start: 3, double: 1, left: 0.9 })
  const back = (i: number): number => step(i, 420)
  const show = (h: number, words: string, i: number): string =>
    q.point(h, back(i)) + name(q.x(h) - 2, q.y(q.at(h)) - size * 1.05, words, back(i))
  const k = step(4, 500)
  const mid = q.x(-2.6)
  const high = q.y0 - size * 5.2
  return (
    q.axes +
    path(q.curve(-4, 2), { ink: CURVE, w: 5 }) +
    q.point(2) +
    name(q.x(2) - size * 1.1, q.y(12) - size * 0.4, '12') +
    q.point(1) +
    name(q.x(1) - size * 0.8, q.y(6) - size * 0.9, '6') +
    q.point(0) +
    name(q.x(0) - size * 0.7, q.y(3) - size * 0.95, '3') +
    show(-1, '1.5', 0) +
    show(-2, '0.75', 1) +
    q.point(-3, back(2)) +
    q.point(-4, back(3)) +
    see(
      k,
      path(`M${f(q.x0 - 8)} ${f(q.y0)}H${f(q.x1 + 14)}`, {
        ink: TERM,
        w: 5,
        more: 'stroke-dasharray="12 9"',
      }),
    ) +
    see(
      k,
      arrow(
        [mid, high + size * 0.9],
        [mid - size * 0.6, q.y0 - size * 2.4],
        [mid - size * 0.5, q.y0 - size * 0.45],
        TERM,
      ),
    ) +
    name(mid, high, 'asymptote', k, TERM, 1.15)
  )
}
