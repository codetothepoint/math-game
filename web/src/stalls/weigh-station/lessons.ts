// Weigh Station's lessons: a ball on a wavy slide (specs/stalls/w04-weigh-station.md WS-21, WS-22), at a number no truck has.
import { INK, line, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { arrow, LIT, sign, TERM } from '../shop/look.ts'
import { widthOf } from '../bakery/view/writing.js'
import { about, dipSign, rise, signWide } from './road.ts'

const f = (v: number): string => v.toFixed(1)
const fade = (k: number, inner: string): string => `<g opacity="${k.toFixed(2)}">${inner}</g>`
const GOOD = '#17703a'

/** A slide in the sand: `first` is its first dip's number, with one more every `step`. */
interface Slide {
  readonly x: number
  readonly u: number
  readonly y: number
  readonly high: number
  readonly first: number
  readonly step: number
  readonly dips: number
}
const on = (s: Slide, at: number): number => (at - s.first) / s.step
const xOf = (s: Slide, at: number): number => s.x + on(s, at) * s.u
const yOf = (s: Slide, at: number): number => s.y - s.high * rise(on(s, at), s.dips)

function slide(s: Slide, size: number): string {
  const ends = [-0.36, s.dips - 1 + 0.36] as const
  const pts: [number, number][] = []
  for (let i = 0; i <= 60; i++) {
    const at = s.first + (ends[0] + ((ends[1] - ends[0]) * i) / 60) * s.step
    pts.push([xOf(s, at), yOf(s, at)])
  }
  const curve = line(pts, false)
  const foot = s.y + 12
  let legs = ''
  for (let k = 0; k < s.dips - 1; k++)
    for (const off of [0.41, 0.59]) {
      const at = s.first + (k + off) * s.step
      legs += `M${f(xOf(s, at))} ${f(yOf(s, at))}V${f(foot + 4)}`
    }
  const [l, r] = [pts[0]?.[0] ?? 0, pts.at(-1)?.[0] ?? 0]
  let signs = ''
  for (let k = 0; k < s.dips; k++)
    signs += dipSign(s.x + k * s.u, s.y + 18, s.first + k * s.step, size, '#8a5426')
  return (
    path(
      `M${f(l - 16)} ${f(foot)}Q${f((l + r) / 2)} ${f(foot - 10)} ${f(r + 16)} ${f(foot)}V${f(foot + size * 2.5)}H${f(l - 16)}Z`,
      { fill: '#f6e2b0', ink: '#d2b46e', w: 3 },
    ) +
    path(legs, { ink: INK, w: 9 }) +
    path(legs, { ink: '#f0b23a', w: 4 }) +
    path(curve, { ink: INK, w: 17 }) +
    path(curve, { ink: '#8d63c9', w: 10.5 }) +
    path(
      line(
        pts.map(([x, y]) => [x, y - 2.5]),
        false,
      ),
      { ink: '#b592ea', w: 3 },
    ) +
    signs
  )
}
/** The ball, on the slide with its middle over a number: as low as it goes there. */
function ball(s: Slide, at: number, r: number, turn = 0): string {
  const x = xOf(s, at)
  const round = r + 7
  let y = Infinity
  for (let i = -12; i <= 12; i++) {
    const dx = (round * i) / 12
    y = Math.min(
      y,
      yOf(s, at + (dx / s.u) * s.step) - Math.sqrt(Math.max(0, round * round - dx * dx)),
    )
  }
  return (
    `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(turn)})">` +
    oval(0, 0, r, r, { fill: '#e8628f', w: 4 }) +
    path(`M${f(-r * 0.92)} ${f(-r * 0.2)}Q0 ${f(r * 0.4)} ${f(r * 0.92)} ${f(-r * 0.2)}`, {
      ink: '#fff',
      w: r * 0.28,
    }) +
    oval(-r * 0.3, -r * 0.5, r * 0.18, r * 0.12, { fill: '#fff', w: 0 }) +
    '</g>'
  )
}
/** Down from `a` to `b`, and rocking there: `t` runs from 0 to 1. */
function rolled(a: number, b: number, t: number): number {
  if (t < 0.5) return a + (b - a) * (t / 0.5) ** 2.2
  const p = (t - 0.5) / 0.5
  return b + (b - a) * 0.22 * Math.sin(p * Math.PI * 3) * (1 - p) ** 1.4
}

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const run = (from: number, ms: number): number =>
    calm ? 1 : Math.max(0, Math.min(1, (t - from) / ms))
  const size = Math.max(16, Math.min(26, a.w * 0.05, a.h * 0.085))
  const tens = book === 1 && page === 2
  const dips = tens ? 3 : 2
  const u = (a.w * 0.96) / (dips - 1 + 0.74)
  const math = book === 0 && page < 2 ? 0 : size * 2.3
  // As big as fits, and in the middle of what room there is.
  const high = Math.max(40, Math.min(u * 0.44, a.h - size * 7.4 - math - 10))
  const spare = Math.max(0, a.h - high - size * 7.4 - math - 10) / 2
  const y = a.y + a.h - size * 3 - math - 10 - spare
  const s: Slide = {
    x: a.x + a.w / 2 - (u * (dips - 1)) / 2,
    u,
    y,
    high,
    first: tens ? 350 : 300,
    step: tens ? 10 : 100,
    dips,
  }
  const r = Math.min(21, u * 0.085)
  const tag = (at: number, text: string, colour: string, k = 1): string => {
    const ty = yOf(s, at) - r * 2 - 28 - size * 0.7
    const w = signWide(text, size)
    return fade(
      k,
      path(`M${f(xOf(s, at))} ${f(ty)}V${f(yOf(s, at) - 6)}`, { ink: colour, w: 3 }) +
        `<rect x="${f(xOf(s, at) - w / 2)}" y="${f(ty - size * 0.7)}" width="${f(w)}" height="${f(size * 1.4)}" rx="${f(size * 0.7)}" fill="#fffaf0" stroke="${colour}" stroke-width="3.5"/>` +
        sign(xOf(s, at), ty, text, size),
    )
  }
  /** The top's number under it, and a line up to it. */
  const top = (k: number): string =>
    fade(
      k,
      path(`M${f(xOf(s, 350))} ${f(yOf(s, 350) + 12)}V${f(s.y + 4)}`, {
        ink: TERM,
        w: 4,
        more: 'stroke-dasharray="3 9"',
      }) +
        `<rect x="${f(xOf(s, 350) - signWide('350', size) / 2)}" y="${f(yOf(s, 350) + 18)}" width="${f(signWide('350', size))}" height="${f(size * 1.4)}" rx="7" fill="#ffd23f" stroke="${TERM}" stroke-width="3.5"/>` +
        sign(xOf(s, 350), yOf(s, 350) + 18 + size * 0.7, '350', size),
    )
  /** How far it is from the top to each dip. */
  const halves = (k: number): string => {
    const my = s.y + 18 + size * 0.72
    const pad = signWide('300', size) / 2 + 8
    return fade(
      k,
      [300, 400]
        .map((dip) => {
          const way = dip < 350 ? 1 : -1
          const [from, to] = [xOf(s, dip) + way * pad, xOf(s, 350) - way * 5]
          const mid = (from + to) / 2
          return (
            arrow(mid, my, from, my, LIT, 4) +
            arrow(mid, my, to, my, LIT, 4) +
            sign(mid, my + size * 0.95, '50', size, '#0f6d61')
          )
        })
        .join(''),
    )
  }
  const [cx, ey] = [a.x + a.w / 2, a.y + a.h - math / 2 - 2 - spare]
  const big = size * 1.45
  const isAbout = (to: string, k: number): string => {
    const [l, w] = [widthOf('362', big, 700), widthOf(to, big, 700)]
    const x = cx - (l + w + big * 1.3) / 2
    return fade(
      k,
      sign(x + l / 2, ey, '362', big) +
        about(x + l + big * 0.65, ey, big, TERM) +
        sign(x + l + big * 1.3 + w / 2, ey, to, big, GOOD),
    )
  }
  const which = (at: number, dir: -1 | 1, ink = '#6b5b7a', far = 0.17, near = 0.1): string => {
    const [p, q] = [at + dir * near * s.step, at + dir * far * s.step]
    const up = (v: number): number => yOf(s, v) - 32
    return arrow(xOf(s, p), up(p), xOf(s, q), up(q), ink, 6)
  }

  if (book === 0 && page === 0)
    return (
      slide(s, size) +
      tag(362, '362', '#a8325e', step(0)) +
      ball(s, 362, r, calm ? 0 : Math.sin(t / 160) * 10) +
      fade(
        step(1),
        which(362, -1, undefined, 0.34, 0.2) +
          sign(xOf(s, 322), yOf(s, 326) - 32 - size * 0.7, '?', size * 1.3),
      ) +
      fade(
        step(2),
        which(362, 1, undefined, 0.24) +
          sign(xOf(s, 396), yOf(s, 382) - 26 - size * 0.4, '?', size * 1.3),
      )
    )
  if (book === 0 && page === 1)
    return (
      slide(s, size) + top(step(0)) + halves(step(1)) + tag(362, '362', '#a8325e') + ball(s, 362, r)
    )
  if (book === 0) {
    const go = run(1300, 1200)
    const at = rolled(362, 400, go)
    return (
      slide(s, size) +
      top(1) +
      tag(362, '362', '#a8325e') +
      ball(s, at, r, (at - 362) * 9) +
      fade(
        step(1, 400),
        sign(cx - big * 1.35, ey, '362', big) +
          sign(cx, ey, '>', big, TERM) +
          sign(cx + big * 1.35, ey, '350', big),
      )
    )
  }
  if (page === 0)
    return (
      slide(s, size) +
      ball(s, 400, r) +
      tag(362, '362', '#a8325e') +
      fade(step(0), which(368, 1, GOOD, 0.22)) +
      isAbout('400', step(1))
    )
  if (page === 1) {
    const go = run(1500, 1500)
    const at = go === 0 || calm ? 350 : rolled(350, 400, go)
    return (
      slide(s, size) +
      top(1) +
      halves(step(0)) +
      ball(s, at, r, (at - 350) * 9) +
      fade(step(1), which(352, 1, GOOD, 0.24)) +
      fade(
        step(2),
        sign(cx - big * 1.5, ey, '350', big) +
          about(cx, ey, big, TERM) +
          sign(cx + big * 1.5, ey, '400', big, GOOD),
      )
    )
  }
  const at = rolled(362, 360, run(900, 1100))
  return (
    slide(s, size) +
    tag(362, '362', '#a8325e') +
    ball(s, at, r, (at - 362) * 60) +
    isAbout('360', step(3))
  )
}
