// Skate Ramp's lessons: slices of pizza, side by side with their points together (specs/stalls/w04-skate-ramp.md SK-32, SK-33), in
// angles that no round has (SK-25).
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { stepper } from '../shop/lesson.ts'
import { TERM } from '../shop/look.ts'
import { fade, fitted, n, text, wide } from '../rope-and-tailor/ink.ts'
import { clamp } from './plan.ts'
import { BLUE, out, slice, type Pose } from './wedge.ts'

const CHEESE = ['#ffd766', '#ffe59b'] as const
/** A slice of pizza from one angle to the other, its point at the pose's. */
function pizza(p: Pose, a: number, b: number, tone: 0 | 1 = 0): string {
  const w = b - a
  let bits = ''
  // Salami where there is room for it, clear of the middle, where its number is.
  const spots: readonly (readonly [number, number])[] =
    w > 75
      ? [
          [0.34, 0.5],
          [0.8, 0.16],
          [0.8, 0.84],
          [0.84, 0.5],
        ]
      : w > 35
        ? [
            [0.82, 0.24],
            [0.82, 0.76],
            [0.32, 0.5],
          ]
        : [
            [0.84, 0.5],
            [0.34, 0.5],
          ]
  for (const [r, k] of spots) {
    const [x, y] = out(p, p.r * r, a + w * k)
    const s = p.r * (r < 0.5 ? 0.045 : 0.068)
    bits +=
      oval(x, y, s, s, { fill: '#d9502f', ink: '#8c2413', w: Math.max(1.6, p.r * 0.012) }) +
      oval(x - s * 0.3, y - s * 0.3, s * 0.24, s * 0.24, { fill: '#f08a63', w: 0 })
  }
  const line = Math.max(2.6, p.r * 0.022)
  return (
    path(slice(p, p.r, a, b), { fill: '#e0a04a', ink: '#7a430d', w: line }) +
    path(slice(p, p.r * 0.91, a + 0.5, b - 0.5), {
      fill: CHEESE[tone],
      ink: '#c77f22',
      w: line * 0.6,
    }) +
    bits +
    path(slice(p, p.r, a, b), { ink: '#7a430d', w: line })
  )
}
const ghost = (p: Pose, a: number, b: number): string =>
  path(slice(p, p.r, a, b), {
    fill: 'rgba(255,255,255,.7)',
    ink: '#5d7382',
    w: 3.4,
    more: 'stroke-dasharray="9 8"',
  })
/** The turn across some slices, outside their edge, with its name at its middle. */
function across(p: Pose, a: number, b: number, k: number, words: string, size: number): string {
  if (k <= 0) return ''
  const r = p.r * 1.08
  const to = a + (b - a) * k
  const [[x0, y0], [x1, y1]] = [out(p, r, a), out(p, r, to)]
  const t = (to * Math.PI) / 180
  const [dx, dy, s] = [-Math.sin(t), -Math.cos(t), 11]
  const [mx, my] = out(p, r + size * 0.55 + wide(words, size) * 0.42, (a + b) / 2)
  return (
    path(`M${n(x0)} ${n(y0)}A${n(r)} ${n(r)} 0 ${to - a > 180 ? '1' : '0'} 0 ${n(x1)} ${n(y1)}`, {
      ink: BLUE,
      w: 5,
    }) +
    path(
      `M${n(x1 - dx * s - dy * s * 0.8)} ${n(y1 - dy * s + dx * s * 0.8)}L${n(x1)} ${n(y1)}L${n(x1 - dx * s + dy * s * 0.8)} ${n(y1 - dy * s - dx * s * 0.8)}`,
      { ink: BLUE, w: 5 },
    ) +
    fade(k, text(mx, my, size, words, BLUE))
  )
}
const named = (p: Pose, a: number, b: number, words: string, size: number, fill = INK): string => {
  const [x, y] = out(p, p.r * 0.6, (a + b) / 2)
  return text(x, y, size, words, fill)
}
/** The little square in a square corner. */
const square = (p: Pose, r: number): string =>
  path(`M${n(p.x + r)} ${n(p.y)}v${n(-r)}h${n(-r)}`, { ink: BLUE, w: 3.6 })

export const art: LessonArt = (book, page, a, t, calm) => {
  const step = stepper(t, calm)
  const cx = a.x + a.w / 2
  const size = clamp(Math.min(a.w / 15, a.h / 9), 15, 34)
  const sum = (words: string, y: number, k: number): string =>
    fade(k, text(cx, y, fitted(words, size * 1.25, a.w * 0.96), words, TERM))

  if (!book && page < 2) {
    const R = Math.min((a.h - size * 3) / 1.04, a.w * 0.56)
    const p: Pose = { x: cx - R * 0.62, y: a.y + (a.h + R - size * 1.5) / 2, r: R, from: 0, way: 1 }
    const low = p.y + size * 1.25
    if (page === 0)
      return (
        pizza(p, 0, 40) +
        named(p, 0, 40, '40°', size) +
        fade(step(0), pizza(p, 40, 70, 1) + named(p, 40, 70, '30°', size)) +
        across(p, 0, 70, step(1, 700, 700), '70°', size * 1.2) +
        sum('40° + 30° = 70°', low, step(2, 800))
      )
    const k = step(2, 700)
    return (
      pizza(p, 0, 40) +
      named(p, 0, 40, '40°', size) +
      fade(1 - k, ghost(p, 40, 70) + named(p, 40, 70, '?', size * 1.2)) +
      fade(k, pizza(p, 40, 70, 1) + named(p, 40, 70, '30°', size)) +
      across(p, 0, 70, step(0, 620, 600), '70°', size * 1.2) +
      sum('70 − 40 = 30', low, step(1, 800))
    )
  }
  const corner = (p: Pose): string => {
    const r = p.r * 1.12
    // The corner of the box that it came in.
    return (
      box(p.x - 9, p.y - r, r + 9, r + 9, 6, { fill: '#e9c48f', ink: '#8a5426', w: 4 }) +
      box(p.x, p.y - r + 9, r - 9, r - 9, 2, { fill: '#f8e2bd', w: 0 })
    )
  }
  if (!book && page === 2) {
    const R = Math.min((a.h - size * 2.8) / 1.16, a.w * 0.62)
    const p: Pose = {
      x: cx - R * 0.55,
      y: a.y + (a.h + R * 1.1 - size * 1.7) / 2,
      r: R,
      from: 0,
      way: 1,
    }
    return (
      corner(p) +
      pizza(p, 0, 50) +
      named(p, 0, 50, '50°', size) +
      fade(1 - step(1, 900), ghost(p, 50, 90) + named(p, 50, 90, '?', size * 1.2)) +
      fade(step(1, 900), pizza(p, 50, 90, 1) + named(p, 50, 90, '40°', size)) +
      square(p, R * 0.13) +
      sum('90 − 50 = 40', p.y + size * 1.5, step(1, 900))
    )
  }
  if (!book) {
    const R = Math.min(a.h - size * 3.6, a.w * 0.42)
    const p: Pose = { x: cx, y: a.y + (a.h + R - size * 1.6) / 2, r: R, from: 0, way: 1 }
    return (
      pizza(p, 0, 130) +
      named(p, 0, 130, '130°', size) +
      fade(1 - step(1, 900), ghost(p, 130, 180) + named(p, 130, 180, '?', size * 1.2)) +
      fade(step(1, 900), pizza(p, 130, 180, 1) + named(p, 130, 180, '50°', size)) +
      box(p.x - R * 1.12, p.y + 2, R * 2.24, 13, 5, { fill: '#c98546', ink: '#6e3c17', w: 3.6 }) +
      sum('180 − 130 = 50', p.y + 14 + size * 1.2, step(1, 900))
    )
  }
  if (page === 0) {
    const R = Math.min(a.h * 0.33, a.w * 0.3)
    const k = step(0, 500, 600)
    const at = { x: cx - R * 0.15, y: a.y + a.h / 2 + R * 0.24 }
    const p: Pose = { ...at, r: R, from: 0, way: 1 }
    const off = R * 0.22 * k
    const q: Pose = { ...p, x: p.x + off, y: p.y - off }
    return (
      pizza(p, 90, 180) +
      pizza(p, 180, 270, 1) +
      pizza(p, 270, 360) +
      pizza(q, 0, 90, 1) +
      fade(k, square(q, R * 0.16)) +
      named(q, 0, 90, '90°', size) +
      fade(step(1, 600), text(q.x + R * 0.5, q.y - R - size * 0.75, size, 'right angle', TERM))
    )
  }
  if (page === 1) {
    // One over the other in a narrow place, and else side by side.
    const beside = a.w > a.h * 1.15
    const R = beside ? Math.min(a.w * 0.19, a.h * 0.55) : Math.min(a.h * 0.29, a.w * 0.34)
    const s = size * 0.86
    const [x1, y1] = beside
      ? [a.x + a.w * 0.245 - R / 2, a.y + a.h / 2 + R * 0.4]
      : [cx - R / 2, a.y + R + 10]
    const [x2, y2] = beside ? [a.x + a.w * 0.735, y1] : [cx, a.y + a.h / 2 + R + 10]
    const p: Pose = { x: x1, y: y1, r: R, from: 0, way: 1 }
    const q: Pose = { x: x2, y: y2, r: R, from: 0, way: 1 }
    const label = (x: number, y: number, words: string, k: number): string =>
      fade(
        k,
        text(x, y + s * 1.3, fitted(words, s, beside ? a.w * 0.45 : a.w * 0.9, 13), words, TERM),
      )
    return (
      pizza(p, 0, 60) +
      pizza(p, 60, 90, 1) +
      named(p, 0, 60, '60°', s * 0.8) +
      named(p, 60, 90, '30°', s * 0.72) +
      square(p, R * 0.15) +
      label(beside ? x1 + R / 2 : cx, y1, 'complementary: 90°', step(0)) +
      fade(
        step(1),
        pizza(q, 0, 60) +
          pizza(q, 60, 180, 1) +
          named(q, 0, 60, '60°', s * 0.8) +
          named(q, 60, 180, '120°', s * 0.8),
      ) +
      fade(step(1), path(`M${n(x2 - R - 8)} ${n(y2)}h${n(2 * R + 16)}`, { ink: BLUE, w: 5 })) +
      label(x2, y2, 'supplementary: 180°', step(2))
    )
  }
  const R = Math.min((a.h - size * 2.8) / 1.16, a.w * 0.6)
  const p: Pose = {
    x: cx - R * 0.55,
    y: a.y + (a.h + R * 1.1 - size * 1.7) / 2,
    r: R,
    from: 0,
    way: 1,
  }
  return (
    corner(p) +
    pizza(p, 0, 50) +
    named(p, 0, 50, '50°', size) +
    ghost(p, 50, 90) +
    named(p, 50, 90, 'n', size * 1.3, TERM) +
    square(p, R * 0.13) +
    sum('50 + n = 90', p.y + size * 1.5, step(1))
  )
}
