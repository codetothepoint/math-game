// Slide Repair's lessons: a crocodile opens its mouth (specs/stalls/w04-slide-repair.md SR-24, SR-25), as wide as no corner of a slide.
import { INK, oval, path } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { LIT, sign, TERM } from '../shop/look.ts'
import { go, reach } from './ground.ts'
import { at, BLUE, fade, n, pt, RED, tag } from './pen.ts'
import { lens, protractor, slice } from './tool.ts'

const SKIN = { fill: '#7cc05a', dark: '#4c8f35', belly: '#d8eeb0' } as const
/** A jaw along START, its teeth on the side that is up. `s`: -1 for the upper one, which is the other way round. */
function jaw(long: number, s: 1 | -1): string {
  const t = long * 0.15
  let teeth = ''
  for (let x = long * 0.26; x < long * 0.92; x += long * 0.125)
    teeth += `M${n(x)} 0L${n(x + long * 0.045)} ${n(-s * long * 0.07)}L${n(x + long * 0.09)} 0Z`
  return (
    path(
      `M0 0H${n(long * 0.98)}Q${n(long * 1.05)} ${n(s * t * 0.5)} ${n(long * 0.94)} ${n(s * t)}L${n(long * 0.2)} ${n(s * t * 1.35)}Q${n(-long * 0.06)} ${n(s * t * 1.4)} 0 0Z`,
      { fill: s === 1 ? SKIN.belly : SKIN.fill, ink: INK, w: 3.4 },
    ) +
    path(teeth, { fill: '#fff', w: 2.2 }) +
    (s === -1
      ? oval(long * 0.9, -t * 0.72, long * 0.018, long * 0.018, { fill: INK, w: 0 }) +
        oval(long * 0.1, -t * 1.5, long * 0.085, long * 0.085, { fill: SKIN.fill, w: 3.2 }) +
        oval(long * 0.11, -t * 1.56, long * 0.052, long * 0.056, { fill: '#fff', w: 2.2 }) +
        oval(long * 0.13, -t * 1.5, long * 0.022, long * 0.028, { fill: INK, w: 0 })
      : '')
  )
}
/** Its jaws meet at `v`: the lower one lies flat, and the upper one is `deg` up from it. */
function croc(v: Point, deg: number, long: number): string {
  const b = long * 0.2
  const back =
    path(
      `M${n(b * 0.3)} ${n(-b * 0.5)}Q${n(-long * 0.3)} ${n(-b * 1.3)} ${n(-long * 0.62)} ${n(-b * 0.3)}L${n(-long * 0.98)} ${n(b * 0.5)}L${n(-long * 0.58)} ${n(b * 1.02)}Q${n(-long * 0.2)} ${n(b * 1.2)} ${n(b * 0.6)} ${n(b * 1)}Z`,
      { fill: SKIN.fill, w: 3.4 },
    ) +
    path(
      [0.16, 0.3, 0.44, 0.58]
        .map((q) => `M${n(-long * q - 7)} ${n(-b * (0.98 - q * 0.9))}l7 -9l7 9`)
        .join(''),
      { fill: SKIN.dark, w: 2.6 },
    ) +
    path(
      `M${n(-long * 0.16)} ${n(b * 1)}v${n(b * 0.5)}h${n(b * 0.5)}M${n(-long * 0.46)} ${n(b * 0.95)}v${n(b * 0.55)}h${n(b * 0.5)}`,
      { w: 9 },
    ) +
    path(
      `M${n(-long * 0.16)} ${n(b * 1)}v${n(b * 0.5)}h${n(b * 0.5)}M${n(-long * 0.46)} ${n(b * 0.95)}v${n(b * 0.55)}h${n(b * 0.5)}`,
      { ink: SKIN.dark, w: 4.4 },
    )
  const inside = long * 0.42
  return (
    // Thrown right back, its upper jaw lies over its shoulders.
    at(v.x - (deg > 120 ? long * 0.04 : 0), v.y + (deg > 120 ? b * 1.05 : 0), back) +
    path(
      `M${pt(v)}L${pt(go(v, 0, inside))}A${n(inside)} ${n(inside)} 0 0 0 ${pt(go(v, deg, inside))}Z`,
      { fill: '#c9433c', w: 0 },
    ) +
    at(v.x, v.y, jaw(long, 1)) +
    at(v.x, v.y, jaw(long, -1), 1, -deg)
  )
}
const line = (v: Point, d: number, far: number): string =>
  path(`M${pt(go(v, d, far * 0.86))}L${pt(go(v, d, far))}`, { ink: '#fff', w: 7 }) +
  path(`M${pt(go(v, d, far * 0.86))}L${pt(go(v, d, far))}`, { ink: RED, w: 4.2 })
const dot = (v: Point): string => oval(v.x, v.y, 15, 15, { ink: RED, w: 4.6 })
const mix = (a: number, b: number, k: number): number => a + (b - a) * k

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const run = (from: number, ms: number): number => {
    const k = calm ? 1 : Math.max(0, Math.min(1, (t - from) / ms))
    return k * k * (3 - 2 * k)
  }
  const cx = a.x + a.w / 2
  const size = Math.max(16, Math.min(28, a.w * 0.06, a.h * 0.08))
  if (book === 0 || page === 1) {
    // The biggest that goes round its mouth, knob and all.
    const r = Math.min((a.w - 20) / 2 - 42, a.h * (book ? 0.64 : 0.56), 190)
    const v = { x: cx, y: a.y + a.h * 0.5 + r * 0.24 }
    const long = r * 1.08
    if (book === 1) {
      // One degree at a time: the lens beside it, or over it.
      const tall = a.h > a.w * 1.1
      const rl = tall ? Math.min(a.w * 0.38, a.h * 0.22) : Math.min(a.w * 0.24, a.h * 0.42, 120)
      const r1 = tall ? r : Math.min(r * 0.9, (a.w - 2 * rl - 50) / 2)
      const u = tall
        ? { x: cx - 6, y: a.y + a.h * 0.56 + r1 * 1.02 }
        : { x: a.x + r1 + 12, y: a.y + a.h * 0.5 + r1 * 0.42 }
      const o = tall
        ? { x: cx, y: u.y - r1 - rl - 22 }
        : { x: a.x + a.w - rl - 12, y: a.y + a.h / 2 }
      const f = go(u, 25, r1 + 2)
      const [p0, p1] = tall ? [go(o, 205, rl), go(o, 335, rl)] : [go(o, 135, rl), go(o, 225, rl)]
      const [f0, f1] = tall ? [go(u, 30, r1 + 2), go(u, 20, r1 + 2)] : [f, f]
      return (
        croc(u, 24, r1 * 1.06) +
        protractor({ ...u, turn: 0 }, r1, {
          marks: 1,
          deg: 24,
          still: true,
          looked: [20, 30],
          brief: r1 < 70,
        }) +
        line(u, 24, r1 + 8) +
        fade(
          step(1),
          path(`M${pt(f0)}L${pt(p0)}M${pt(f1)}L${pt(p1)}`, { ink: BLUE, w: 3 }) +
            lens(o, rl, { ...u, turn: 0 }, 24, 'sr-lesson'),
        )
      )
    }
    const deg = page === 3 ? mix(20, 90, run(300, 1100)) : 20
    const on = page === 0 ? run(500, 1100) : 1
    const turn = page === 0 ? 34 : page === 1 ? mix(34, 0, run(500, 1000)) : 0
    const c = { x: mix(v.x + r * 0.2, v.x, on), y: mix(a.y + r * 0.7, v.y, on), turn }
    const count = page === 2 ? run(500, 1100) : 1
    const read = page >= 2
    return (
      croc(v, deg, long) +
      (page === 0 ? dot(v) : '') +
      protractor(c, r, {
        marks: 5,
        still: read,
        ...(read ? { deg, part: count } : {}),
      }) +
      (page > 0 ? line(v, deg, r + 8) : '') +
      (page === 3
        ? fade(
            step(3),
            path(`M${n(v.x + r * 0.2)} ${n(v.y)}v${n(-r * 0.2)}h${n(-r * 0.2)}`, {
              ink: TERM,
              w: 5,
            }),
          )
        : '')
    )
  }
  if (page === 0) {
    const across = a.w > a.h * 1.25
    return (
      [
        [20, 'acute', LIT],
        [90, 'right', TERM],
        [170, 'obtuse', '#7553b8'],
      ] as const
    )
      .map(([deg, name, ink], i) => {
        const [x, y, w, h] = across
          ? [a.x + (i * a.w) / 3, a.y, a.w / 3, a.h]
          : [a.x, a.y + (i * a.h) / 3, a.w, a.h / 3]
        const r = across ? Math.min(w * 0.49, h * 0.42) : Math.min(w * 0.24, h * 0.56)
        const v = across
          ? { x: x + w / 2 + (i - 1) * r * -0.04, y: y + h * 0.3 + r * 0.72 }
          : { x: x + w * 0.34, y: y + h * 0.28 + r * 0.72 }
        const under = across
          ? { x: x + w / 2, y: v.y + r * 0.62 + size * 0.7 }
          : { x: x + w * 0.79, y: v.y - r * 0.4 }
        return fade(
          step(i, 480),
          croc(v, deg, r * 0.94) +
            slice(v, r * 0.56, 0, deg) +
            sign(under.x, under.y, name, size, ink) +
            sign(under.x, under.y + size * 1.2, `${String(deg)}°`, size, INK),
        )
      })
      .join('')
  }
  // From the other end.
  const r = Math.min(a.w * 0.4, a.h * 0.56, reach(160))
  const v = { x: cx, y: a.y + a.h * 0.47 + r * 0.42 }
  const ten = go(v, 5, r * 0.9)
  const rest = go(v, 95, r * 0.62)
  return (
    croc(v, 10, r * 1.02) +
    fade(step(0), slice(v, r * 0.7, 0, 10, 'rgba(95,178,240,.7)')) +
    fade(step(1), slice(v, r * 0.5, 10, 170, 'rgba(245,154,60,.4)', '#c96d12')) +
    path(`M${pt(go(v, 180, r))}L${pt(go(v, 0, r))}`, { ink: '#12521f', w: 5 }) +
    fade(step(0), tag(ten.x, ten.y - size * 2.2, '10°', size, { edge: BLUE, ink: '#1463a8' })) +
    fade(step(1), tag(rest.x, rest.y, '170°', size, { edge: '#c96d12', ink: '#8a4300' })) +
    fade(
      step(2),
      sign(cx, Math.min(a.y + a.h - size * 0.8, v.y + r * 0.62), '10° + 170° = 180°', size, INK),
    )
  )
}
