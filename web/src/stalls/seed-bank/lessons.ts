// The Seed Bank's lessons (specs/stalls/w09-seed-bank.md SB-30, SB-31): paper cranes folded every day, never plants, by rules that no
// round has (TS-35).
import type { LessonArt } from '../bakery/view/lesson.js'
import { chipOf, MEANS } from '../shop/hollow.ts'
import type { Rect } from '../shop/kind.ts'
import { stepper } from '../shop/lesson.ts'
import { TERM } from '../shop/look.ts'
import { box, dot, f, oval, path, put, see, text } from '../shop/pen.ts'
import { fitScript, script, scriptSize, type Script } from '../shop/script.ts'
import { INK, LESSON_LOOK } from '../shop/world-09.ts'

const HALO = LESSON_LOOK.art ?? '#fff'
const [WHITE, NEW] = ['#fffaf0', '#f0b8a6'] as const
/** A folded crane, its foot at x, y; it is about 44 wide and 34 high. */
const crane = (x: number, y: number, k: number, fill: string = WHITE): string =>
  put(
    x,
    y,
    k,
    path('M-6 -6L-22 -21L-9 -13z', { fill, ink: INK, w: 1.8 }) +
      path('M6 -6L16 -27L23 -21L18 -22L9 -5z', { fill, ink: INK, w: 1.8 }) +
      path('M-9 -8L-3 -34L7 -9z', { fill, ink: INK, w: 1.8 }) +
      path('M-10 -8L0 0L11 -8L1 -12z', { fill, ink: INK, w: 1.8 }) +
      path('M-3 -34L1 -12L0 0', { ink: 'rgba(51,41,74,.4)', w: 1.2 }),
  )
const shelf = (x: number, y: number, w: number): string =>
  box(x, y, w, 11, 4, { fill: '#d9a566', ink: '#7a4a18', w: 2.4 }) +
  path(`M${f(x + 8)} ${f(y + 4)}h${f(w - 16)}`, { ink: '#f3cf97', w: 2.4 })
const arrow = (x0: number, y0: number, x1: number, y1: number, ink: string, bend = 0): string => {
  const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2 - bend]
  const turn = Math.atan2(y1 - cy, x1 - cx)
  const tip = (d: number): string =>
    `${f(x1 - Math.cos(turn + d) * 11)} ${f(y1 - Math.sin(turn + d) * 11)}`
  return path(
    `M${f(x0)} ${f(y0)}Q${f(cx)} ${f(cy)} ${f(x1)} ${f(y1)}M${tip(0.5)}L${f(x1)} ${f(y1)}L${tip(-0.5)}`,
    { ink, w: 3.4 },
  )
}
const LINE: Script = [
  chipOf('6', 'much'),
  ' + ',
  chipOf('7', 'every'),
  ' × ',
  chipOf('days', 'times'),
]
const POWER: Script = [
  chipOf('1', 'much'),
  ' × ',
  chipOf('10', 'every'),
  { up: [chipOf('days', 'times')] },
]
/** A rule in the middle of so much room. */
function rule(line: Script, x: number, y: number, w: number, most: number): string {
  const size = fitScript([line], { w }, most, 14)
  return script(line, x - scriptSize(line, size).w / 2, y, size)
}

/** Three days side by side, each with its cranes in a room of its own, all of it `high`. */
function days(a: Rect, size: number, high: number) {
  const col = a.w / 3
  const foot = a.y + (a.h + high) / 2 - size * 2.2
  return {
    col,
    foot,
    x: (day: number): number => a.x + col * (day + 0.5),
    names: [0, 1, 2]
      .map((d) => text(a.x + col * (d + 0.5), foot + size * 1.75, size * 0.88, `day ${String(d)}`))
      .join(''),
  }
}

/** A small graph of days: its corner, its scale and its axes. */
function graph(a: Rect, size: number, to: number, most: number) {
  const [x0, x1] = [a.x + size * 3.1, a.x + a.w - size * 3]
  const [y0, y1] = [a.y + a.h - size * 2.6, a.y + size * 1.5]
  const x = (d: number): number => x0 + ((x1 - x0) * d) / to
  const y = (v: number): number => y0 - ((y0 - y1) * v) / most
  let grid = ''
  let names = ''
  for (let d = 0; d <= to; d++) {
    grid += `M${f(x(d))} ${f(y0)}V${f(y1)}`
    names += text(x(d), y0 + size * 1.3, size * 0.86, String(d))
  }
  return {
    ...{ x, y, x0, x1, y0, y1 },
    axes:
      path(grid, { ink: 'rgba(51,41,74,.14)', w: 1.8 }) +
      path(`M${f(x0)} ${f(y1 - 10)}V${f(y0)}H${f(x1 + 12)}`, { ink: INK, w: 3.4 }) +
      names +
      text(x1 + size * 1.5, y0 + size * 1.3, size * 0.86, 'days'),
    point: (d: number, v: number, k = 1): string =>
      see(k, dot(x(d), y(v), size * 0.36, { fill: '#e9ae3c', ink: INK, w: 2.4 })),
  }
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const size = Math.max(14, Math.min(25, a.w * 0.052, a.h * 0.085))
  const word = (x: number, y: number, words: string, k: number, fill: string, big = 1): string =>
    see(k, text(x, y, size * big, words, { fill, halo: HALO }))
  const cx = a.x + a.w / 2

  if (book === 0 && page === 0) {
    const w = Math.min(a.w * 0.92, 620)
    const k = Math.min((w - 30) / 6 / 48, (a.h * 0.36) / 34, 2.2)
    // The shelf over the rule, no further apart than they have to be.
    const mid = a.y + a.h / 2
    const y = mid - Math.min(a.h * 0.03, size)
    let s = shelf(cx - w / 2, y, w)
    for (let i = 0; i < 6; i++)
      s += see(step(i, 130), crane(cx + (i - 2.5) * ((w - 24) / 6), y - 1, k))
    const by = mid + Math.min(a.h * 0.27, size * 5.4)
    const most = Math.min(size * 1.9, a.h * 0.16)
    const own = fitScript([LINE], { w: a.w * 0.9 }, most, 14)
    const x = cx - scriptSize(LINE, own).w / 2
    const six = x + scriptSize(LINE.slice(0, 1), own).w / 2
    return (
      s +
      rule(LINE, cx, by, a.w * 0.9, most) +
      see(
        step(2),
        oval(six, by, own * 0.98, own * 0.98, { ink: TERM, w: 4 }) +
          arrow(six - own * 0.5, by - own * 1.05, cx - w * 0.36, y + 18, TERM, -4),
      )
    )
  }
  if (book === 0) {
    const plus = page === 1
    const all = plus ? [6, 13, 20] : [1, 10, 100]
    // Page 1 has the rule under its shelf, and so have these.
    const line = plus ? LINE : POWER
    const under = size * 2.9
    const free = a.h - size * 5.6 - under
    const cell = plus
      ? Math.min((a.w * 0.29) / 5, free / 4.1)
      : Math.min((a.w * 0.29) / 10, free / 10)
    const tall = plus ? 0.82 : 1
    const q = days({ ...a, h: a.h - under }, size, size * 5 + cell * tall * (plus ? 4 : 10))
    let s =
      shelf(a.x + 4, q.foot, a.w - 8) +
      q.names +
      rule(line, cx, q.foot + size * (plus ? 4 : 4.3), a.w * 0.9, size * 1.35)
    const top = (d: number): number =>
      q.foot - Math.ceil((all[d] ?? 0) / (plus ? 5 : 10)) * cell * tall
    all.forEach((n, d) => {
      const seen = d === 0 ? 1 : step(d * 2 - 1)
      const wide = plus ? 5 : 10
      let cranes = ''
      for (let i = 0; i < n; i++) {
        const fresh = plus && d > 0 && i >= n - 7
        const x = q.x(d) + ((i % wide) - (Math.min(n, wide) - 1) / 2) * cell
        const y = q.foot - Math.floor(i / wide) * cell * tall - 1
        cranes += plus
          ? crane(x, y, cell / 47, fresh ? NEW : WHITE)
          : dot(x, y - cell / 2, cell * 0.37, {
              fill: i % 10 && d > 0 ? NEW : WHITE,
              ink: INK,
              w: Math.min(1.6, cell * 0.12),
            })
      }
      s += see(seen, cranes)
      s += word(q.x(d), top(d) - size * 0.95, String(n), seen, INK, 1.25)
      if (d === 0) return
      // From one day's number up to the next one's.
      const k = step(d * 2 - 2)
      const [x0, y0] = [q.x(d - 1) + size * 1.1, top(d - 1) - size * 1.3]
      const [x1, y1] = [q.x(d) - size * (n > 99 ? 1.6 : 1.2), top(d) - size * 0.95]
      s +=
        see(k, arrow(x0, y0, x1, y1, MEANS.every, size * 0.8)) +
        word(
          (x0 + x1) / 2 - size * 0.7,
          (y0 + y1) / 2 - size * 1.35,
          plus ? '+7' : '×10',
          k,
          MEANS.every,
          1.05,
        )
    })
    return s
  }
  if (page === 0) {
    const most = Math.min(size * 2, a.h * 0.17)
    const both = fitScript([LINE, POWER], { w: a.w * 0.84 }, most, 14)
    const apart = Math.min(a.h * 0.3, size * 6.6)
    const [y0, y1] = [a.y + a.h / 2 - apart, a.y + a.h / 2 + apart]
    const mid = (y0 + y1) / 2 - both * 0.1
    let s = ''
    for (const [line, y, i] of [
      [LINE, y0, 0],
      [POWER, y1, 1],
    ] as const) {
      const x = cx - scriptSize(line, both).w / 2
      s += script(line, x, y, both)
      for (const j of [0, 2]) {
        const [l, r] = [
          scriptSize(line.slice(0, j), both).w,
          scriptSize(line.slice(0, j + 1), both).w,
        ]
        const m = x + (l + r) / 2
        const k = step(1 + i)
        const from = mid + (i ? size * 0.9 : -size * 0.9)
        const end = y + (i ? -both * 1.05 : both * 1.05)
        s += see(
          k,
          oval(m, y, (r - l) / 2 + 7, both * 0.95, { ink: TERM, w: 3.6 }) +
            arrow(cx + (m - cx) * 0.55, from, m, end, TERM),
        )
      }
    }
    return s + word(cx, mid, 'parameters', step(0), TERM, 1.35)
  }
  if (page === 1) {
    const q = graph(a, size, 3, 30)
    const at = (d: number): number => 6 + 7 * d
    let s =
      q.axes +
      path(`M${f(q.x(0))} ${f(q.y(6))}L${f(q.x(3))} ${f(q.y(27))}`, { ink: '#4f8272', w: 5 })
    for (let d = 0; d <= 3; d++) s += q.point(d, at(d))
    const k = step(0)
    s +=
      see(k, dot(q.x(0), q.y(6), size * 0.85, { ink: TERM, w: 4 })) +
      word(q.x(0) - size * 1.6, q.y(6), '6', k, INK, 1.2) +
      see(
        k,
        text(q.x(0) + size * 1.15, q.y(6) + size * 0.95, size * 1.1, 'start', {
          fill: TERM,
          at: 'start',
          halo: HALO,
        }),
      )
    // One day on, and seven up.
    for (let d = 1; d < 3; d++) {
      const j = step(d)
      s += see(
        j,
        path(
          `M${f(q.x(d) + 6)} ${f(q.y(at(d)))}H${f(q.x(d + 1))}V${f(q.y(at(d + 1)) + size * 0.5)}`,
          {
            ink: MEANS.every,
            w: 3,
            more: 'stroke-dasharray="8 6"',
          },
        ),
      )
      s += see(
        j,
        text(
          q.x(d + 1) + size * 0.4,
          (q.y(at(d)) + q.y(at(d + 1))) / 2 + size * 0.3,
          size * 1.05,
          '+7',
          { fill: MEANS.every, at: 'start', halo: HALO },
        ),
      )
    }
    return s + word(q.x(1.45), q.y(at(2)) - size * 1.3, 'slope', step(2), TERM, 1.1)
  }
  const q = graph(a, size, 2, 108)
  const at = (d: number): number => 10 ** d
  const line: string[] = []
  for (let i = 0; i <= 60; i++) line.push(`${f(q.x(i / 30))} ${f(q.y(at(i / 30)))}`)
  let s = q.axes + path(`M${line.join('L')}`, { ink: '#4f8272', w: 5 })
  for (let d = 0; d <= 2; d++) s += q.point(d, at(d))
  const k = step(0)
  s +=
    see(k, dot(q.x(0), q.y(1), size * 0.72, { ink: TERM, w: 4 })) +
    word(q.x(0) - size * 1.6, q.y(1) - size * 0.2, '1', k, INK, 1.2) +
    see(
      k,
      text(q.x(0) + size * 0.7, q.y(1) - size * 1.5, size * 1.1, 'start', {
        fill: TERM,
        at: 'start',
        halo: HALO,
      }),
    ) +
    word(q.x(1), q.y(10) - size * 1.15, '10', step(1), INK, 1.2) +
    word(q.x(2) - size * 1.5, q.y(100), '100', step(2), INK, 1.2)
  const [x0, y0] = [q.x(1) - size * 0.2, q.y(10) - size * 2]
  const [x1, y1] = [q.x(2) - size * 1.9, q.y(100) + size * 1.1]
  return (
    s +
    see(step(2), arrow(x0, y0, x1, y1, MEANS.every, size * 1.2)) +
    word((x0 + x1) / 2 - size * 1.7, (y0 + y1) / 2 - size * 1.2, '×10', step(2), MEANS.every, 1.1) +
    word(
      (x0 + x1) / 2 - size * 4.1,
      (y0 + y1) / 2 - size * 2.7,
      'growth factor',
      step(3),
      TERM,
      1.1,
    )
  )
}
