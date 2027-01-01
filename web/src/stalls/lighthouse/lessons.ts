// Lighthouse's lessons: a snail that rides on a record (specs/stalls/w04-lighthouse.md LH-28, LH-29), by a fifth of a turn, which no round has.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import { ease, type Point } from '../../town-games/stage.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { widthOf } from '../bakery/view/writing.js'
import { stepper } from '../shop/lesson.ts'
import { TERM } from '../shop/look.ts'
import { at, CORAL, eye } from './boats.ts'
import { bent, BLUE, pieOf } from './dial.ts'
import { out } from './plan.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)
const FIFTH = 72
const fade = (k: number, inner: string): string =>
  k <= 0 ? '' : `<g opacity="${Math.min(1, k).toFixed(2)}">${inner}</g>`
/** She looks to the right, about 60 high, and stands on 0, 0. */
const snail = (): string =>
  path('M-34 0Q-30 -10 -14 -10H12Q16 -12 18 -24Q20 -38 30 -38Q42 -37 40 -24Q38 0 18 0Z', {
    fill: '#f3c98b',
    w: 3,
  }) +
  path('M27 -36L24 -50M36 -37L40 -50', { w: 3 }) +
  oval(24, -52, 3.4, 3.4, { fill: '#f3c98b', w: 2.2 }) +
  oval(40, -52, 3.4, 3.4, { fill: '#f3c98b', w: 2.2 }) +
  oval(-6, -25, 22, 21, { fill: CORAL, w: 3.2 }) +
  path('M-6 -25q1 -6 7 -4q7 4 2 12q-8 8 -17 1q-9 -10 0 -20q11 -9 21 -1', {
    ink: '#a83a18',
    w: 3.2,
  }) +
  eye(28, -28, 2.2) +
  eye(36, -28, 2.2) +
  path('M28 -20q4 3.4 8 0', { w: 2.2 }) +
  oval(25, -22, 2.6, 1.8, { fill: '#f08a6a', w: 0 })
/** A record from above, with the place where the snail got on. */
function record(c: Point, r: number, parts = 0): string {
  let cuts = ''
  for (let i = 0; i < parts; i++) {
    const p = out(c, r, (i * 360) / parts)
    cuts += `M${f(c.x)} ${f(c.y)}L${f(p.x)} ${f(p.y)}`
  }
  const top = out(c, r, 0)
  return (
    oval(c.x + 2, c.y + 6, r, r, { fill: 'rgba(40,50,60,.22)', w: 0 }) +
    oval(c.x, c.y, r, r, { fill: '#564a66', w: 4 }) +
    [0.88, 0.76, 0.64, 0.52]
      .map((k) => oval(c.x, c.y, r * k, r * k, { ink: '#6d6080', w: 1.8 }))
      .join('') +
    (cuts ? path(cuts, { ink: '#cfc4dc', w: 2.6, more: 'stroke-dasharray="7 7"' }) : '') +
    path(`M${f(top.x)} ${f(top.y)}v-13`, { ink: '#2f9c4a', w: 5 })
  )
}
const middle = (c: Point, r: number): string =>
  oval(c.x, c.y, r * 0.24, r * 0.24, { fill: '#fbc231', w: 3 }) +
  oval(c.x, c.y, r * 0.05, r * 0.05, { fill: INK, w: 0 })
const slice = (c: Point, r: number, by: number): string =>
  by <= 0
    ? ''
    : path(pieOf(c, r * 0.94, 0, by), { fill: '#a9dbf5', w: 0, more: 'fill-opacity=".92"' }) +
      bent(c, r * 0.5, 0, by, Math.max(4, r * 0.06))
/** Words on paper of their own, their middle at x, y. */
function label(x: number, y: number, size: number, text: string, ink = BLUE): string {
  const w = widthOf(text, size, 700) + size * 0.9
  return (
    box(x - w / 2, y - size * 0.8, w, size * 1.6, size * 0.4, { fill: '#fffef8', ink, w: 2.6 }) +
    word(x, y + size * 0.36, size, text, ink)
  )
}
/** Two lines that meet, and the opening between them. */
function angle(c: Point, r: number, long: number, lit: number): string {
  const [a, b] = [out(c, long, 0), out(c, long, FIFTH)]
  return (
    path(pieOf(c, r, 0, FIFTH), { fill: lit > 0 ? '#a9dbf5' : '#e6ddcf', w: 0 }) +
    bent(c, r * 0.72, 0, FIFTH * Math.max(0.1, lit), Math.max(4, r * 0.09)) +
    path(`M${f(a.x)} ${f(a.y)}L${f(c.x)} ${f(c.y)}L${f(b.x)} ${f(b.y)}`, { w: 7 }) +
    oval(c.x, c.y, 7, 7, { fill: '#fbc231', w: 3 })
  )
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const run = (from: number, ms: number): number =>
    calm ? 1 : ease(Math.max(0, Math.min(1, (t - from) / ms)))
  const size = Math.max(17, Math.min(30, a.w * 0.06, a.h * 0.11))
  const cx = a.x + a.w / 2
  if (book === 0) {
    // The record with its rider, and under it what there is to say.
    const foot = size * 2.4
    const r = Math.min((a.h - foot) / 2.7, a.w / 2.9)
    const c = {
      x: cx - (page ? r * 0.16 : 0),
      y: a.y + r * 1.52 + Math.max(0, (a.h - foot - r * 2.7) / 2),
    }
    const under = Math.min(a.y + a.h - size * 1.2, c.y + r + size * 1.7)
    const by = (page === 0 ? 360 : FIFTH) * (page === 2 ? 1 : run(350, page === 0 ? 1900 : 1100))
    const p = out(c, r * 0.94, by)
    const [says, when] = [
      ['1 full turn', 2000],
      ['1/5 turn', 1400],
      ['360° ÷ 5 = 72°', 500],
    ][page] ?? ['', 0]
    return (
      record(c, r, page ? 5 : 0) +
      slice(c, r, by) +
      middle(c, r) +
      at(p.x, p.y + 4, snail(), r / 105) +
      fade(run(Number(when), 300), label(c.x, under, size, String(says)))
    )
  }
  if (page === 0) {
    const long = Math.min(a.h * 0.72, a.w * 0.5)
    const c = { x: cx - long * 0.42, y: a.y + a.h / 2 + long * 0.46 }
    const k = run(700, 900)
    const q = out(c, long * 0.84, FIFTH / 2)
    return (
      angle(c, long * 0.55, long, k) + fade(k, label(q.x + size * 0.6, q.y, size, 'angle', TERM))
    )
  }
  if (page === 1) {
    const long = Math.min(a.h * 0.7, a.w * 0.36)
    const y = a.y + a.h / 2 + long * 0.44
    return [
      [0.14, 0.5],
      [0.54, 1],
    ]
      .map(([x = 0, k = 1], i) => {
        const c = { x: a.x + a.w * x, y }
        const r = long * 0.36
        const q = out(c, r * 1.02, FIFTH / 2)
        return fade(
          step(i * 1.3),
          angle(c, r, long * k, 1) +
            label(q.x + size * 1.15, q.y - size * 0.5, size * 0.84, `${String(FIFTH)}°`),
        )
      })
      .join('')
  }
  // A ring of 360 marks, one of them lit, with a small piece of it big beside it.
  const r = Math.min(a.h / 2.3, a.w / 3.6)
  const c = { x: a.x + a.w * 0.33, y: a.y + a.h / 2 }
  let marks = ''
  for (let d = 0; d < 360; d++) {
    const [p, q] = [out(c, r * (d % 10 ? 0.9 : 0.84), d), out(c, r * 0.98, d)]
    marks += `M${f(p.x)} ${f(p.y)}L${f(q.x)} ${f(q.y)}`
  }
  const one = [out(c, r * 0.1, 36), out(c, r, 36), out(c, r, 37)]
  const g = { x: a.x + a.w * 0.79, y: a.y + a.h / 2 }
  const s = r * 0.62
  const edge = out(c, r, 36.5)
  const wedge = `M${f(g.x - s * 0.62)} ${f(g.y + s * 0.5)}L${f(g.x + s * 0.62)} ${f(g.y - s * 0.52)}L${f(g.x + s * 0.7)} ${f(g.y - s * 0.32)}Z`
  const k = step(1.2)
  return (
    oval(c.x, c.y, r, r, { fill: '#fffdf6', w: 4 }) +
    path(marks, { ink: '#6d6080', w: Math.max(0.8, r * 0.007) }) +
    path(pieOf(c, r * 0.8, 0, FIFTH), { fill: '#d6ecf8', w: 0 }) +
    fade(
      k,
      path(one.map((p, i) => `${i ? 'L' : 'M'}${f(p.x)} ${f(p.y)}`).join('') + 'Z', {
        fill: TERM,
        ink: TERM,
        w: 2.4,
      }) +
        path(`M${f(edge.x)} ${f(edge.y)}L${f(g.x - s * 0.8)} ${f(g.y - s * 0.62)}`, {
          ink: TERM,
          w: 3,
          more: 'stroke-dasharray="6 7"',
        }) +
        oval(g.x, g.y, s, s, { fill: '#fffdf6', ink: TERM, w: 4 }) +
        path(wedge, { fill: '#f0a08a', ink: TERM, w: 3 }) +
        label(g.x, g.y + s * 0.62, size * 0.8, '1°', TERM),
    ) +
    oval(c.x, c.y, 5, 5, { fill: INK, w: 0 }) +
    fade(
      step(2.4),
      label(
        ...((p: Point): [number, number] => [p.x, p.y])(out(c, r * 0.48, FIFTH * 0.5)),
        size * 0.8,
        `${String(FIFTH)}°`,
      ),
    )
  )
}
