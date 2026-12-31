// The Glass Studio's lessons (specs/stalls/w09-glass-studio.md GL-30, GL-31): bits of the graph with one thing to see on each. Their
// numbers are ones that no round has (TS-35).
import type { LessonArt } from '../bakery/view/lesson.js'
import { MEANS } from '../shop/hollow.ts'
import type { Rect } from '../shop/kind.ts'
import { stepper } from '../shop/lesson.ts'
import { TERM } from '../shop/look.ts'
import { box, dot, f, path, see, text, wide } from '../shop/pen.ts'
import { INK } from '../shop/world-09.ts'

type P = readonly [x: number, y: number]
const RED = '#c0392b'
const HOT = '#d8602a'
const COOL = '#3f86a8'
const COOLER = '#2c6a88'
const SHEET = '#fffdf6'
interface Net {
  readonly x: (h: number) => number
  readonly y: (t: number) => number
  readonly svg: string
}
/** A bit of squared paper with hours and degrees. */
function net(r: Rect, hours: number, from: number, to: number, size: number, each = 100): Net {
  const left = r.x + Math.max(wide('900°', size), wide('hour', size)) + 15
  const bottom = r.y + r.h - size * 1.5
  const x = (h: number): number => left + ((r.x + r.w - 10 - left) * h) / hours
  const y = (t: number): number => bottom - ((bottom - r.y - 8) * (t - from)) / (to - from)
  let d = ''
  let s = box(left, y(to), x(hours) - left, bottom - y(to), 4, { fill: SHEET })
  for (let t = from; t <= to; t += each) {
    d += `M${f(left)} ${f(y(t))}H${f(x(hours))}`
    s += text(left - 5, y(t), size, `${String(t)}°`, { at: 'end', fill: '#6a3b2c' })
  }
  for (let h = 0; h <= hours; h++) {
    d += `M${f(x(h))} ${f(y(to))}V${f(bottom)}`
    s += text(x(h), bottom + size * 0.85, size, String(h), { fill: '#3b4f86' })
  }
  s += text(left - 10, bottom + size * 0.85, size, 'hour', { at: 'end', fill: '#3b4f86' })
  const lines = path(d, { ink: '#7b5f6a', w: 1.1, more: 'stroke-opacity=".35"' })
  const axes = path(`M${f(left)} ${f(y(to))}V${f(bottom)}H${f(x(hours))}`, { ink: INK, w: 2.2 })
  return { x, y, svg: s + lines + axes }
}
const M = (pts: readonly P[]): string => `M${pts.map(([x, y]) => `${f(x)} ${f(y)}`).join('L')}`
const cord = (pts: readonly P[], ink: string): string =>
  path(M(pts), { ink: INK, w: 8.6 }) + path(M(pts), { ink, w: 4.8 })
const ends = (pts: readonly P[]): string =>
  pts.map(([x, y]) => dot(x, y, 5.5, { fill: '#fff', ink: INK, w: 2.4 })).join('')
const tag = (x: number, y: number, words: string, size: number, ink = INK): string => {
  const w = wide(words, size) + size
  return (
    box(x - w / 2, y - size * 0.8, w, size * 1.6, 7, { fill: '#fff', ink, w: 2.2 }) +
    text(x, y, size, words, { fill: ink })
  )
}
/** Something over something, with its middle at x, y, and how wide its line is. */
const over = (x: number, y: number, z: number, a: string, b: string, inks: P2): string => {
  const w = Math.max(wide(a, z), wide(b, z)) + 12
  return (
    text(x + w / 2, y - z * 0.85, z, a, { fill: inks[0] }) +
    path(`M${f(x)} ${f(y)}H${f(x + w)}`, { ink: INK, w: 3 }) +
    text(x + w / 2, y + z * 0.9, z, b, { fill: inks[1] })
  )
}
type P2 = readonly [string, string]
type Step = (i: number, gap?: number, ms?: number) => number

/** From one hour and heat to another. */
type Leg = readonly [h: number, t: number, to: number, down: number]
/** Every stretch that a page draws: what a round's plan is made of, but none that any round has. */
export const LEGS = {
  quick: [0.5, 700, 1.5, 520],
  slow: [2.5, 700, 5.5, 520],
  one: [0, 900, 3, 720],
  plan: [
    [0, 900, 3, 810],
    [3, 810, 4, 350],
    [4, 350, 8, 180],
  ],
} as const satisfies Readonly<Record<string, Leg | readonly Leg[]>>
const drawn = (n: Net, [h, t, to, down]: Leg): readonly [P, P] => [
  [n.x(h), n.y(t)],
  [n.x(to), n.y(down)],
]
const said = ([h, t, to, down]: Leg): readonly [drop: string, hours: string] => [
  `${String(t - down)}°`,
  to - h === 1 ? '1 hour' : `${String(to - h)} hours`,
]
/** GL-30, step 1: the same drop, in one hour and in three. */
function slow(r: Rect, size: number, step: Step): string {
  const n = net(r, 6, 500, 700, size)
  const [a, b] = [drawn(n, LEGS.quick), drawn(n, LEGS.slow)]
  const [one, three] = [said(LEGS.quick).join(' in '), said(LEGS.slow).join(' in ')]
  const w = wide(three, size) / 2
  return (
    n.svg +
    see(step(0), cord(a, RED) + ends(a)) +
    see(step(1), tag(n.x(1.2) + wide(one, size) / 2 + 20, n.y(560), one, size, RED)) +
    see(step(2), cord(b, COOL) + ends(b)) +
    see(step(3), tag(Math.min(n.x(3.4) + w + 24, n.x(6) - w - 10), n.y(662), three, size, COOLER))
  )
}
/** The stretch at the left, and what it comes to beside it, or under it where the page is narrow. */
const halves = (inner: Rect): { readonly g: Rect; readonly mid: P; readonly z: number } =>
  inner.w > 430
    ? {
        g: { ...inner, w: inner.w * 0.5 },
        mid: [inner.x + inner.w * 0.77, inner.y + inner.h / 2],
        z: Math.min(24, inner.w / 26, inner.h / 6),
      }
    : {
        g: { ...inner, h: inner.h * 0.6 },
        mid: [inner.x + inner.w / 2, inner.y + inner.h * 0.81],
        z: Math.min(21, inner.w / 15, inner.h / 11),
      }
/** Step 2: how far it fell over how long it took. */
function divide(inner: Rect, size: number, step: Step): string {
  const { g, mid, z } = halves(inner)
  const n = net(g, 4, 500, 900, size, 200)
  const [p, q] = drawn(n, LEGS.one)
  const [fall, under] = said(LEGS.one)
  const rate = '= 60° an hour'
  const w = wide(under, z) + 12
  const x0 = mid[0] - (w + 8 + wide(rate, z)) / 2
  const fell = path(`M${f(p[0])} ${f(p[1])}V${f(q[1])}`, { ink: MEANS.much, w: 4 })
  const took = path(`M${f(p[0])} ${f(q[1])}H${f(q[0])}`, { ink: MEANS.times, w: 4 })
  const big = size * 1.1
  return (
    n.svg +
    see(step(1), fell + took) +
    cord([p, q], HOT) +
    ends([p, q]) +
    see(
      step(1),
      text(n.x(0) + 9, (p[1] + q[1]) / 2 + 9, big, fall, {
        ...{ at: 'start', fill: MEANS.much, halo: SHEET },
      }) +
        text((p[0] + q[0]) / 2, q[1] + size * 1.05, big, under, { fill: MEANS.times, halo: SHEET }),
    ) +
    see(step(2), over(x0, mid[1], z, fall, under, [MEANS.much, MEANS.times])) +
    see(step(3), text(x0 + w + 8, mid[1], z, rate, { at: 'start' }))
  )
}
/** Step 3: slow overall, and yet with one steep stretch in it. */
function stretch(r: Rect, size: number, step: Step): string {
  const n = net(r, 8, 100, 900, size, 200)
  const at = (h: number, t: number): P => [n.x(h), n.y(t)]
  const [, steep] = LEGS.plan
  const plan = [at(0, 900), ...LEGS.plan.map(([, , to, down]) => at(to, down))]
  const words = said(steep).join(' in ')
  return (
    n.svg +
    see(
      step(1),
      path(M([at(0, 900), at(8, 180)]), {
        ...{ ink: '#4a5f96', w: 3.2, more: 'stroke-dasharray="3 8"' },
      }) +
        text(n.x(5.5) + 12, n.y(400), size, 'overall', {
          fill: '#33477c',
          halo: SHEET,
          at: 'start',
        }),
    ) +
    cord(plan, COOL) +
    see(step(2), cord(plan.slice(1, 3), '#f0412f')) +
    ends(plan) +
    see(step(2), tag(n.x(4) + wide(words, size) * 0.5 + 16, n.y(640), words, size, RED))
  )
}

/** 640° over 100°, and half of that is left after every hour. */
const LEFT = { from: 640, keeps: 0.5 } as const
const alone = (h: number): number => 100 + LEFT.from * LEFT.keeps ** h
const curve = (n: Net, to: number): readonly P[] =>
  Array.from({ length: to * 10 + 1 }, (_, i): P => [n.x(i / 10), n.y(alone(i / 10))])
/** Step 4: what each hour takes, on its own. */
function own(inner: Rect, size: number, step: Step): string {
  const { g, mid, z } = halves(inner)
  const n = net(g, 4, 100, 900, size, 200)
  let s = n.svg
  for (const i of [0, 1, 2]) {
    const [a, b] = [alone(i), alone(i + 1)]
    const drop = `${String(a - b)}°`
    const x = n.x(i + 1)
    s += see(
      step(i),
      path(`M${f(n.x(i))} ${f(n.y(a))}H${f(x)}`, {
        ...{ ink: MEANS.every, w: 2, more: 'stroke-dasharray="3 5"' },
      }) +
        path(`M${f(x)} ${f(n.y(a))}V${f(n.y(b))}`, { ink: MEANS.every, w: 4 }) +
        text(x + 7, Math.min((n.y(a) + n.y(b)) / 2, n.y(b) - size * 0.72), size, drop, {
          ...{ at: 'start', fill: MEANS.every, halo: SHEET },
        }),
    )
  }
  const line = curve(n, 4)
  s += path(M(line), { ink: '#fff', w: 7 }) + path(M(line), { ink: '#4a5f96', w: 4 })
  s += ends([0, 1, 2, 3].map((h): P => [n.x(h), n.y(alone(h))]))
  // How its rule is read, for one hour.
  const parts: readonly (readonly [string, string?])[] = [
    ['100 + ('],
    [String(alone(0)), MEANS.much],
    [' − 100) × '],
    ['1/2', MEANS.every],
    [` = ${String(alone(1))}°`],
  ]
  const all = parts.reduce((a, [t]) => a + wide(t, z), 0)
  let x = mid[0] - all / 2
  let rule = text(mid[0], mid[1] - z * 1.5, z * 0.86, 'After 1 hour with no gas:', {
    fill: '#5d4d6b',
  })
  for (const [t, fill] of parts) {
    const lead = wide(t, z) - wide(t.trimStart(), z)
    rule += text(x + lead, mid[1], z, t.trim(), { at: 'start', ...(fill ? { fill } : {}) })
    x += wide(t, z)
  }
  return s + see(step(3), rule)
}

/** GL-31, step 1: its name, in words and in numbers. */
function named(inner: Rect, z: number, step: Step): string {
  const [a, b] = ['change in heat', 'change in hours']
  const w = Math.max(wide(a, z), wide(b, z)) + 12
  const [cx, cy] = [inner.x + inner.w / 2, inner.y + inner.h / 2]
  const name = 'average rate of change'
  return (
    text(cx, cy - z * 2.7, z * 1.05, name, { fill: TERM }) +
    see(step(0), over(cx - w / 2, cy - z * 0.2, z, a, b, [MEANS.much, MEANS.times])) +
    see(
      step(1),
      over(cx - z * 4.6, cy + z * 3.1, z, ...said(LEGS.one), [MEANS.much, MEANS.times]) +
        text(cx + z * 0.1, cy + z * 3.1, z, '= 60° an hour', { at: 'start' }),
    )
  )
}
/** Step 2: a line through two points, down and across. */
function slope(r: Rect, size: number, step: Step): string {
  const n = net(r, 4, 100, 900, size, 200)
  const [p, q]: readonly [P, P] = [
    [n.x(1), n.y(alone(1))],
    [n.x(3), n.y(alone(3))],
  ]
  const line = curve(n, 4)
  const past = (k: number): P => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]
  return (
    n.svg +
    path(M(line), { ink: '#4a5f96', w: 4 }) +
    see(
      step(1),
      path(`M${f(p[0])} ${f(p[1])}V${f(q[1])}`, { ink: MEANS.much, w: 4 }) +
        path(`M${f(p[0])} ${f(q[1])}H${f(q[0])}`, { ink: MEANS.times, w: 4 }) +
        ['down', `${String(alone(1) - alone(3))}°`]
          .map((t, i) =>
            text(p[0] - 7, (p[1] + q[1]) / 2 + size * 1.15 * (i - 0.5), size, t, {
              ...{ at: 'end', fill: MEANS.much, halo: SHEET },
            }),
          )
          .join('') +
        text((p[0] + q[0]) / 2, q[1] + size * 0.95, size, 'across 2 hours', {
          fill: MEANS.times,
          halo: SHEET,
        }),
    ) +
    see(step(0), cord([past(-0.35), past(1.4)], HOT)) +
    ends([p, q])
  )
}
/** Step 3: one average, over a curve that isn't as steep all the way. */
function hides(r: Rect, size: number, step: Step): string {
  const n = net(r, 4, 100, 900, size, 200)
  const line = curve(n, 4)
  const [first, last] = [line[0], line.at(-1)]
  if (!first || !last) return n.svg
  return (
    n.svg +
    path(M(line), { ink: INK, w: 7.6 }) +
    path(M(line), { ink: '#8fb0d6', w: 4 }) +
    see(step(0), path(M([first, last]), { ink: HOT, w: 4, more: 'stroke-dasharray="4 8"' })) +
    see(
      step(0),
      text(n.x(2.05), n.y(500), size, 'average', { at: 'start', fill: '#a8431a', halo: SHEET }),
    ) +
    see(step(1), path(M(line.slice(0, 8)), { ink: '#f0412f', w: 6 })) +
    see(
      step(1),
      text(n.x(0.1), n.y(250), size, 'steeper here', { at: 'start', fill: RED, halo: SHEET }),
    ) +
    see(
      step(2),
      text(n.x(1.35), n.y(140), size, 'less steep here', {
        at: 'start',
        fill: COOLER,
        halo: SHEET,
      }),
    ) +
    ends([first, last])
  )
}
export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const size = a.w < 330 || a.h < 170 ? 13 : 15
  const inner = { x: a.x + 10, y: a.y + 8, w: a.w - 20, h: a.h - 14 }
  // A page that is much higher than wide would make everything look steep.
  const high = Math.min(inner.h, inner.w * 0.86)
  const sheet = { ...inner, y: inner.y + (inner.h - high) / 2, h: high }
  if (book === 0)
    return page === 0
      ? slow(sheet, size, step)
      : page === 1
        ? divide(inner, size, step)
        : page === 2
          ? stretch(sheet, size, step)
          : own(inner, size, step)
  return page === 0
    ? named(inner, Math.max(13, Math.min(24, inner.w / 16, inner.h / 8.4)), step)
    : page === 1
      ? slope(sheet, size, step)
      : hides(sheet, size, step)
}
