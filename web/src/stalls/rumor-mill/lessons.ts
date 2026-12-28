// The Rumor Mill's lessons (specs/stalls/w09-rumor-mill.md RM-30, RM-31): two jars of beads, one that gets the same more each time
// and one that doubles, and then the line and the curve they make. In numbers that no round has (TS-35).
import type { LessonArt } from '../bakery/view/lesson.js'
import { chipOf, MEANS } from '../shop/hollow.ts'
import { stepper } from '../shop/lesson.ts'
import { TERM } from '../shop/look.ts'
import { box, dot, f, path, see, text, wide } from '../shop/pen.ts'
import { script, scriptSize, type Script } from '../shop/script.ts'
import { GOLD, INK, PAPER } from '../shop/world-09.ts'
import { CHALK } from './draw.ts'

type P = readonly [x: number, y: number]
interface Area {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
const HALO = '#e3edea'
/** The two lines, as the round's graph has them, but dark enough for paper. */
const ADDS = CHALK.adds.dark
const TIMES = CHALK.multiplies.dark
const DASHED = `stroke-dasharray="${CHALK.adds.dash ?? ''}"`
/** Beads: what was there, and what has just come. */
const BEADS = {
  adds: ['#f6ecd9', '#bda583'],
  multiplies: ['#c9e795', '#79ad35'],
} as const

const arc = (from: P, by: P, to: P, ink: string, w = 3.2): string => {
  const turn = Math.atan2(to[1] - by[1], to[0] - by[0])
  const tip = (d: number): string =>
    `${f(to[0] - Math.cos(turn + d) * 10)} ${f(to[1] - Math.sin(turn + d) * 10)}`
  return path(
    `M${f(from[0])} ${f(from[1])}Q${f(by[0])} ${f(by[1])} ${f(to[0])} ${f(to[1])}M${tip(0.5)}L${f(to[0])} ${f(to[1])}L${tip(-0.5)}`,
    { ink, w },
  )
}
/** The same jar four times, with so many beads across it. `was`: how many of them were there the time before. */
function jars(
  a: Area,
  size: number,
  all: readonly number[],
  across: number,
  how: keyof typeof BEADS,
  sign: string,
  step: (i: number) => number,
): string {
  const n = all.length
  const most = Math.max(...all) / across
  const over = size * 2.9
  const col = Math.min(a.w / n, 150)
  const b = Math.min((col * 0.74) / (across + 0.8), (a.h - over - size * 1.6) / (most + 1.4))
  const [w, h] = [b * (across + 0.8), b * (most + 1)]
  const foot = a.y + (a.h + h + over - size * 0.4) / 2
  const x = (i: number): number => a.x + a.w / 2 + (i - (n - 1) / 2) * col
  const top = foot - h
  let s = path(`M${f(x(0) - col * 0.46)} ${f(foot + 3)}H${f(x(n - 1) + col * 0.46)}`, {
    ink: '#a9886a',
    w: 7,
  })
  all.forEach((many, i) => {
    const k = step(i)
    if (k <= 0) return
    const l = x(i) - w / 2
    let one = box(l, top, w, h, b * 1.1, { fill: '#f7fbfa', ink: INK, w: 2.4 })
    const was = all[i - 1] ?? 0
    for (let j = 0; j < many; j++) {
      const [cx, cy] = [l + b * (0.9 + (j % across)), foot - b * (0.75 + Math.floor(j / across))]
      one += dot(cx, cy, b * 0.44, {
        fill: BEADS[how][i > 0 && j >= was ? 1 : 0],
        ink: INK,
        w: Math.min(1.4, b * 0.12),
      })
    }
    one +=
      box(l - 3, top - b * 0.35 - 4, w + 6, 8, 3, { fill: '#cfd6df', ink: INK, w: 2 }) +
      text(x(i), top - size * 1.05, size * 1.2, String(many))
    s += see(k, one)
    if (!i) return
    const y = top - size * 1.7
    const [p, q]: readonly [P, P] = [
      [x(i - 1) + size * 0.6, y],
      [x(i) - size * 0.6, y],
    ]
    s += see(
      k,
      arc(p, [(p[0] + q[0]) / 2, y - size * 1.1], q, MEANS.every) +
        text((p[0] + q[0]) / 2, y - size * 1.15, size, sign, { fill: MEANS.every, halo: HALO }),
    )
  })
  return s
}

/** Numbers in a row, with what takes each to the next under them. */
function row(
  a: Area,
  y: number,
  size: number,
  numbers: readonly string[],
  signs: readonly string[],
  ink: string,
  {
    on,
    signed,
    last = false,
  }: {
    readonly on: (i: number) => number
    readonly signed: (i: number) => number
    readonly last?: boolean
  },
): string {
  const n = numbers.length
  const col = Math.min(a.w / (n + 0.1), 122)
  const x = (i: number): number => a.x + a.w / 2 + (i - (n - 1) / 2) * col
  const [w, h] = [Math.min(col * 0.62, size * 3.4), size * 1.9]
  let s = ''
  numbers.forEach((t, i) => {
    const gold = last && i === n - 1
    s += see(
      on(i),
      box(x(i) - w / 2, y - h / 2, w, h, 9, { fill: gold ? GOLD : PAPER, ink: INK, w: 2.4 }) +
        text(x(i), y, size * 1.2, t),
    )
    if (!i) return
    const under = y + h / 2 + 4
    const [p, q]: readonly [P, P] = [
      [x(i - 1) + 4, under],
      [x(i) - 4, under],
    ]
    const mid = (p[0] + q[0]) / 2
    s += see(
      signed(i - 1),
      arc(p, [mid, under + size * 1.25], q, ink) +
        text(mid, under + size * 1.42, size, signs[i - 1] ?? '', { fill: ink, halo: HALO }),
    )
  })
  return s
}

type Rule = (t: number) => number
/** A small graph, from day 0 on. */
function plot(a: Area, size: number, to: number, most: number) {
  const w = Math.min(a.w, a.h * 2)
  const [x0, x1] = [a.x + (a.w - w) / 2 + size * 1.2, a.x + (a.w + w) / 2 - size * 1.2]
  const [y0, y1] = [a.y + a.h - size * 1.1, a.y + size * 0.9]
  const x = (t: number): number => x0 + ((x1 - x0) * t) / to
  const y = (v: number): number => y0 - ((y0 - y1) * v) / most
  const line = (of: Rule, k = 1): string => {
    const points: string[] = []
    for (let i = 0; i <= 60 * k; i++) {
      const t = (to * i) / 60
      if (of(t) > most * 1.04) break
      points.push(`${f(x(t))} ${f(y(of(t)))}`)
    }
    return points.length > 1 ? `M${points.join('L')}` : ''
  }
  const axes =
    box(x0, y1 - 4, x1 - x0, y0 - y1 + 4, 0, { fill: 'rgba(255,255,255,.45)' }) +
    path(`M${f(x0)} ${f(y1 - 8)}V${f(y0)}H${f(x1 + 8)}`, { ink: INK, w: 3.4 })
  return { axes, x, y, line, x0, x1, y0, y1 }
}
/** Where two of them meet, between two moments. */
function meet(p: Rule, q: Rule, from: number, to: number): number {
  let [a, b] = [from, to]
  for (let i = 0; i < 40; i++) {
    const m = (a + b) / 2
    if (q(m) > p(m)) b = m
    else a = m
  }
  return a
}
const ring = (x: number, y: number, r: number): string =>
  dot(x, y, r, { ink: INK, w: 6 }) + dot(x, y, r, { ink: GOLD, w: 3.4 })

export const art: LessonArt = (book, page, all, t, calm) => {
  const step = stepper(t, calm)
  // In a high window the jars are slim, and everything else is as high as it is wide.
  const slim = all.h > all.w * 1.2
  const jarred = book === 0 && page < 2
  const high = jarred ? all.h : Math.min(all.h, all.w * 1.1)
  const a: Area = { x: all.x, y: all.y + (all.h - high) / 2, w: all.w, h: high }
  const size = Math.max(14, Math.min(25, a.w * 0.05, a.h * 0.082))
  const says = (x: number, y: number, words: string, fill: string, k = 1, big = 1.15): string =>
    see(k, text(x, y, size * big, words, { fill, halo: HALO }))
  if (book === 0 && page === 0)
    return jars(a, size, [30, 60, 90, 120], slim ? 6 : 10, 'adds', '+30', step)
  if (book === 0 && page === 1)
    return jars(a, size, [4, 8, 16, 32], slim ? 2 : 4, 'multiplies', '×2', step)
  if (book === 0 && page === 2) {
    // The first two are there from the start, and they are the same.
    const on = (i: number): number => (i < 2 ? 1 : step(1))
    const signed = (i: number): number => step(i === 0 ? 0 : 1)
    const [y0, y1] = [a.y + a.h * 0.25, a.y + a.h * 0.67]
    return (
      row(a, y0, size, ['30', '60', '90'], ['+30', '+30'], MEANS.every, {
        on,
        signed,
        last: true,
      }) +
      row(a, y1, size, ['30', '60', '120'], ['×2', '×2'], MEANS.every, { on, signed, last: true })
    )
  }
  const adds: Rule = (d) => 300 + 90 * d
  const times: Rule = (d) => 12 * 2 ** d
  if (book === 0 || page === 0) {
    const q = plot(a, size, 7.6, 1240)
    const k = page === 0 ? 1 : 0.05 + 0.95 * step(0, 0, 1500)
    const at = meet(adds, times, 4, 7)
    const named = book === 1
    /** Each over its own line, clear of it. */
    const names = (a1: string, m1: string, fill: string | null, big: number): string => {
      const w = wide(m1, size * big)
      return (
        says(q.x(2), q.y(adds(2.6)) - size * 1.5, a1, fill ?? ADDS, step(named ? 0 : 1), big) +
        says(q.x(4.6) - w / 2 - size * 0.8, q.y(times(4.7)), m1, fill ?? TIMES, step(1), big)
      )
    }
    return (
      q.axes +
      path(q.line(adds, k), { ink: ADDS, w: 5, more: DASHED }) +
      path(q.line(times, k), { ink: TIMES, w: 5 }) +
      (named
        ? names('linear', 'exponential', TERM, 1.3)
        : names('adding', 'doubling', null, 1.15) +
          see(step(2, 700), ring(q.x(at), q.y(adds(at)), size * 0.75)))
    )
  }
  if (page === 1) {
    const on = (): number => 1
    const [y0, y1] = [a.y + a.h * 0.15, a.y + a.h * 0.63]
    const z = Math.max(13, size * 0.86)
    const under = z * 4
    return (
      row(a, y0, z, ['30', '60', '90', '120'], ['+30', '+30', '+30'], MEANS.every, {
        on,
        signed: (i) => step(i, 200),
      }) +
      says(a.x + a.w / 2, y0 + under, 'equal differences', TERM, step(1, 700), 1.05) +
      row(a, y1, z, ['4', '8', '16', '32'], ['×2', '×2', '×2'], MEANS.every, {
        on,
        signed: (i) => step(i + 5, 200),
      }) +
      says(a.x + a.w / 2, y1 + under, 'equal ratios', TERM, step(1, 1700), 1.05)
    )
  }
  const plain: Rule = (d) => 30 * d
  const head: Rule = (d) => 500 + 30 * d
  const post: Rule = (d) => 4 * 2 ** d
  const q = plot(a, size, 8.6, 1100)
  const [early, late] = [meet(plain, post, 3, 7), meet(head, post, 5, 8)]
  const label = (line: Script, x: number, y: number, k: number): string => {
    const it = scriptSize(line, size)
    return see(
      k,
      box(x - it.w / 2 - 7, y - it.up - 5, it.w + 14, it.up + it.down + 10, 8, {
        fill: PAPER,
        ink: INK,
        w: 1.8,
      }) + script(line, x - it.w / 2, y, size),
    )
  }
  const [ex, ey, lx, ly] = [q.x(early), q.y(plain(early)), q.x(late), q.y(head(late))]
  return (
    q.axes +
    path(q.line(post), { ink: TIMES, w: 5 }) +
    path(q.line(plain), { ink: ADDS, w: 3.4, more: 'stroke-dasharray="3 9"' }) +
    see(step(0), path(q.line(head), { ink: ADDS, w: 5, more: DASHED })) +
    ring(ex, ey, size * 0.62) +
    see(step(1), ring(lx, ly, size * 0.62)) +
    see(
      step(2),
      arc(
        [ex + 3, ey - size],
        [ex + (lx - ex) * 0.25, ly + size * 1.6],
        [lx - size * 0.95, ly + size * 0.55],
        INK,
      ),
    ) +
    label(
      [chipOf('500', 'much'), ' + ', chipOf('30', 'every'), chipOf('t', 'times')],
      q.x(2.3),
      q.y(head(2.3)) - size * 1.7,
      step(0),
    ) +
    label(
      [chipOf('4', 'much'), ' × ', chipOf('2', 'every'), { up: [chipOf('t', 'times')] }],
      q.x(7.2),
      q.y(88),
      1,
    )
  )
}
