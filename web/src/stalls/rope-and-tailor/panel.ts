// What stands on the front of the counter (specs/stalls/w04-rope-and-tailor.md RO-03, RO-04, RO-17, RO-18): how long the rope is and the
// buttons beside that, the slate, what is left on the roll, and the pulls that are held.
import { box, INK, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import {
  at,
  button,
  fade,
  fitted,
  GIVEN,
  MADE,
  n,
  PAPER,
  plate,
  scissors,
  strand,
  text,
  wide,
} from './ink.ts'
import { foot, rect, right, type Plan } from './plan.ts'

import { HOLDS, leftOn, mostOut, type Job, type Order, type Work } from './rounds.ts'
import { count, LABELS, SLATE, sumOf } from './words.ts'

/** A name, and under it what it comes to. */
function named(r: Rect, name: string, value: string, ink: string, most: number): string {
  const [x, room] = [r.x + r.w / 2, r.w - 16]
  // In a low place both are in one row.
  if (r.h < 40) {
    const size = fitted(`${name}: ${value}`, r.h * 0.66, room - 8)
    const [w, gap] = [wide(`${name}:`, size) + wide(value, size), size * 0.4]
    const from = x - (w + gap) / 2
    return (
      plate(r, ink) +
      text(from, r.y + r.h / 2, size, `${name}:`, INK, 'start') +
      text(from + w + gap, r.y + r.h / 2, size, value, ink, 'end')
    )
  }
  const small = fitted(name, Math.max(14, r.h * 0.29), room)
  const size = fitted(value, Math.min(most, r.h * 0.5), room)
  return (
    plate(r, ink) +
    text(x, r.y + r.h * 0.26, small, name, INK) +
    text(x, r.y + r.h * 0.67, size, value, ink)
  )
}
/** RO-04. */
export function slate(r: Rect, unit: Job['unit']): string {
  const whole: readonly string[] = SLATE[unit]
  // A long one goes in two rows where that makes it bigger.
  const alone = whole.length === 1 && r.h > 40 && fitted(whole[0] ?? '', 20, r.w - 26, 1) < 17
  const lines = alone ? (whole[0] ?? '').split(/(?<==) /) : whole
  const beside = r.h < 46 && lines.length > 1
  const inner = r.w - 26
  const gap = 28
  const size = beside
    ? fitted(lines.join(''), r.h * 0.56, inner - gap)
    : Math.min(...lines.map((s) => fitted(s, (r.h - 12) / (lines.length * 1.24), inner)))
  const wideAll = beside
    ? lines.reduce((w, s) => w + wide(s, size), gap)
    : Math.max(...lines.map((s) => wide(s, size)))
  // No wider than what is on it.
  const w = Math.min(r.w, wideAll + 34)
  const b = r.w - w > 60 || beside ? rect(r.x + (r.w - w) / 2, r.y, w, r.h) : r
  const chalk = '#fdf9ea'
  let from = b.x + (b.w - wideAll) / 2
  const inside = beside
    ? lines
        .map((s) => {
          const out = text(from, b.y + b.h / 2, size, s, chalk, 'start')
          from += wide(s, size) + gap
          return out
        })
        .join('')
    : lines
        .map((s, i) =>
          text(
            b.x + b.w / 2,
            b.y + b.h / 2 + (i - (lines.length - 1) / 2) * size * 1.24,
            size,
            s,
            chalk,
          ),
        )
        .join('')
  return (
    box(b.x + 2, b.y + 2, b.w - 4, b.h - 4, 8, { fill: '#2f4a44', ink: '#6e3c17', w: 7 }) +
    box(b.x + 2, b.y + 2, b.w - 4, b.h - 4, 8, { ink: '#c98546', w: 3 }) +
    inside
  )
}

/** A number of steps one way: "−", or "−10" where there are two sizes. */
const step = (r: Rect, by: number, on: boolean, alone: boolean): string => {
  const sign = by < 0 ? '−' : '+'
  const words = alone ? sign : `${sign}${String(Math.abs(by))}`
  return button(r, text(r.x + r.w / 2, r.y + (r.h - 5) / 2, alone ? 32 : 21, words), on)
}
/** The pulls so far, each on a loop of its own, and the one that is on the counter. */
export interface Loops {
  readonly loops: readonly Rect[]
  readonly now: Rect
  readonly head: number
}
export function loopsIn(r: Rect, held: number): Loops {
  const head = Math.max(16, Math.min(20, r.h * 0.26))
  const gap = 15
  const most = (r.w - HOLDS * gap) / (HOLDS + 1)
  const w = Math.max(41, Math.min(64, most))
  const h = Math.max(48, Math.min(62, r.h - head - 2))
  const each = Math.max(48, w)
  const y = foot(r) - h
  const x = (i: number): number =>
    r.x + i * (Math.min(each, 48 + (w - 41)) + gap - Math.max(0, 48 - w) * 0.4)
  return {
    head,
    loops: Array.from({ length: held }, (_, i) => rect(x(i), y, each, h)),
    now: rect(x(held), y, Math.max(40, w), h),
  }
}
function pulls(r: Rect, w: Work): string {
  const { loops, now, head } = loopsIn(r, w.held.length)
  const title = LABELS.soFar
  const size = fitted(title, head * 0.95, r.w)
  const plus = (b: Rect): string => text(right(b) + 7.5, b.y + b.h / 2 - 2, 20, '+', PAPER)
  return (
    text(r.x + 2, r.y + head * 0.42, size, title, PAPER, 'start') +
    loops
      .map((b, i) => {
        const [x, y] = [b.x + b.w / 2, b.y + (b.h - 5) / 2]
        return (
          button(b, '', true, '#ffe39b') +
          strand(
            `M${n(x - 5)} ${n(y + 14)}C${n(x - 24)} ${n(y + 12)} ${n(x - 24)} ${n(y - 15)} ${n(x)} ${n(y - 15)}S${n(x + 24)} ${n(y + 12)} ${n(x + 5)} ${n(y + 14)}`,
            4.6,
            'inch',
          ) +
          text(x, y, 17, String(w.held[i] ?? 0), MADE) +
          plus(b)
        )
      })
      .join('') +
    box(now.x + 1.5, now.y + 1.5, now.w - 3, now.h - 8, 9, {
      fill: PAPER,
      ink: MADE,
      w: 3,
      ...(w.out ? {} : { more: 'stroke-dasharray="7 6"' }),
    }) +
    (w.out ? text(now.x + now.w / 2, now.y + (now.h - 5) / 2, 19, String(w.out), MADE) : '')
  )
}

/** A clothes peg on a bit of rope. */
const peg =
  path('M-15 -2H15', { ink: '#6b4019', w: 7.4 }) +
  path('M-15 -2H15', { ink: '#ecc184', w: 3.4 }) +
  path('M-1 -17L-8 -17L-6.4 0L-8 15L-1 15ZM1 -17L8 -17L6.4 0L8 15L1 15Z', {
    fill: '#fff3d6',
    w: 2.4,
  }) +
  path('M-7 4H7', { ink: '#5b6470', w: 4 })

/** Everything on the front while the player works. */
export function controls(p: Plan, job: Job, w: Work): string {
  const { unit } = job
  const most = mostOut(job, w)
  const alone = p.tens === null
  const name = job.kind === 'long' ? LABELS.pull : LABELS.yours[unit]
  const can = w.out > 0 && (job.kind !== 'long' || w.held.length < HOLDS)
  let s =
    named(p.yours, name, count(w.out, unit), MADE, 30 * Math.max(1, p.u)) +
    step(p.less, -1, w.out > 0, alone) +
    step(p.more, 1, w.out < most, alone)
  if (p.tens) s += step(p.tens[0], -10, w.out > 0, false) + step(p.tens[1], 10, w.out < most, false)
  if (p.act) {
    const { x, y, h } = p.act
    const word = job.kind === 'roll' ? LABELS.snip : LABELS.hold
    const size = fitted(word, 20, p.act.w - 60)
    s += button(
      p.act,
      at(
        x + (job.kind === 'roll' ? 28 : 22),
        y + (h - 5) / 2,
        job.kind === 'roll' ? scissors(0.7) : peg,
        job.kind === 'roll' ? 0.68 : 0.94,
      ) + text(right(p.act) - 9, y + (h - 5) / 2, size, word, INK, 'end'),
      can,
      '#ff9c7a',
      '#b2441f',
    )
  }
  if (p.note)
    s +=
      job.kind === 'roll'
        ? named(leftRect(p.note), LABELS.left, count(leftOn(job, w), unit), GIVEN, 24)
        : pulls(p.note, w)
  return s
}
const leftRect = (r: Rect): Rect => (r.w > 250 ? { ...r, w: 250 } : r)

/** RO-10: once it is cut, what the player made, and what the order comes to. */
export function sums(
  p: Plan,
  job: Job,
  w: Work,
  { order, rope }: { readonly order: Order; readonly rope: number },
  k: number,
): string {
  const { unit } = job
  const [mine, its] = p.after
  const all = [...w.held, ...(w.out ? [w.out] : [])]
  const made =
    job.kind === 'long' && all.length > 1
      ? `${all.join(' + ')} = ${count(rope, unit)}`
      : count(rope, unit)
  const most = 26 * Math.max(1, p.u)
  return (
    named(mine, LABELS.yours[unit], made, MADE, most) +
    fade(k, named(its, LABELS.order, `${sumOf(order)} ${LABELS.unit[unit]}`, GIVEN, most))
  )
}
