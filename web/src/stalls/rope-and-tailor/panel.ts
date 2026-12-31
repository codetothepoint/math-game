// What stands on the front of the counter (specs/stalls/w04-rope-and-tailor.md RO-03, RO-04, RO-17, RO-18): how long the rope is and the
// buttons beside that, the slate, what is left on the roll, and the card with the pulls that make a long rope.
import { box, INK, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { at, button, fade, fitted, GIVEN, MADE, n, plate, scissors, text, wide } from './ink.ts'
import { undo } from './pictures.ts'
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
  const alone =
    whole.length === 1 &&
    r.h > 40 &&
    fitted(whole[0] ?? '', r.h * 0.4, r.w - 26, 1) < Math.min(26, (r.h - 12) / 2.48)
  const lines = alone ? (whole[0] ?? '').split(/(?<==) /) : whole
  const inner = r.w - 26
  const gap = 28
  const beside = r.h < 46 && lines.length > 1 && wide(lines.join(''), 14) + gap <= inner + 8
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

/** So many less or more: "−1", "+10". */
const step = (r: Rect, by: number, on: boolean): string =>
  button(
    r,
    text(
      r.x + r.w / 2,
      r.y + (r.h - 5) / 2,
      Math.abs(by) < 10 ? 25 : 21,
      `${by < 0 ? '−' : '+'}${String(Math.abs(by))}`,
    ),
    on,
  )
/** RO-18: the card with the pulls that make the rope, each a button, and the place for the one that is on the ruler. */
export interface Loops {
  readonly loops: readonly Rect[]
  readonly now: Rect
  /** The middle of its heading's height. */
  readonly head: number
}
const FINGER = 48
export function loopsIn(r: Rect, held: number): Loops {
  const inset = 9
  const plus = Math.min(24, (r.w - 2 * inset - (HOLDS + 1) * FINGER) / HOLDS)
  const w = Math.min(60, (r.w - 2 * inset - HOLDS * plus) / (HOLDS + 1))
  const y = foot(r) - FINGER - Math.max(3, (r.h - 75) * 0.4 + 3)
  const at = (i: number): Rect => rect(r.x + inset + i * (w + plus), y, w, FINGER)
  return {
    loops: Array.from({ length: held }, (_, i) => at(i)),
    now: at(held),
    head: r.y + 7 + Math.max(7, (y - r.y - 6) * 0.42),
  }
}
function pulls(r: Rect, w: Work): string {
  const { loops, now, head } = loopsIn(r, w.held.length)
  const title = LABELS.soFar
  const size = fitted(title, r.h > 80 ? 17 : 15, r.w - 24)
  const [low, y] = [now.h - 4, now.y + 2]
  const next = loops[1] ?? now
  const between = loops[0] ? next.x - right(loops[0]) : 0
  const plus = (b: Rect): string => text(b.x - between / 2, y + (low - 5) / 2, 20, '+', INK)
  return (
    plate(r, MADE) +
    text(r.x + 12, head, size, title, INK, 'start') +
    loops
      .map((b, i) => {
        const x = b.x + b.w / 2
        return (
          (i ? plus(b) : '') +
          button(rect(b.x + 2, y, b.w - 4, low), '', true, '#ffe39b') +
          text(x, y + low * 0.31, 19, String(w.held[i] ?? 0), MADE) +
          at(x, y + low * 0.67, undo, 0.62)
        )
      })
      .join('') +
    // With nothing on the ruler there is nothing more to add, and the rope is what the pulls make it.
    (w.out && loops.length ? plus(now) : '') +
    fade(
      w.out ? 1 : 0.5,
      box(now.x + 3, y + 1.5, now.w - 6, low - 3, 10, {
        ink: MADE,
        w: 3,
        more: 'stroke-dasharray="7 6"',
      }),
    ) +
    (w.out ? text(now.x + now.w / 2, y + low / 2, 21, String(w.out), MADE) : '')
  )
}

function snipSvg({ x, y, w, h }: Rect): string {
  const mid = y + (h - 5) / 2
  return (
    at(x + 29, mid, scissors(0.7), 0.68) +
    text(x + w - 12, mid, fitted(LABELS.snip, 20, w - 66), LABELS.snip, INK, 'end')
  )
}
/** A plus in a ring, and what the button does: in one row or in two. */
function addSvg({ x, y, w, h }: Rect): string {
  const mid = y + (h - 5) / 2
  const sign = (cx: number, cy: number, r: number): string =>
    path(`M${n(cx - r)} ${n(cy)}H${n(cx + r)}M${n(cx)} ${n(cy - r)}V${n(cy + r)}`, { w: r * 0.62 })
  const size = fitted(LABELS.add, 18, w - 44, 1)
  if (size >= 14.5) {
    const from = x + (w - 24 - wide(LABELS.add, size)) / 2
    return sign(from + 8, mid, 7.5) + text(from + 24, mid, size, LABELS.add, INK, 'start')
  }
  const [first, rest] = [LABELS.add.split(' ')[0] ?? '', LABELS.add.split(' ').slice(1).join(' ')]
  const two = Math.max(14, Math.min(18, fitted(rest, 18, w - 14)))
  const from = x + (w - 18 - wide(first, two)) / 2
  return (
    sign(from + 6, mid - two * 0.58, 5.6) +
    text(from + 18, mid - two * 0.58, two, first, INK, 'start') +
    text(x + w / 2, mid + two * 0.58, two, rest)
  )
}

/** Everything on the front while the player works. */
export function controls(p: Plan, job: Job, w: Work): string {
  const { unit } = job
  const most = mostOut(job, w)
  const name = job.kind === 'long' ? LABELS.pull : LABELS.yours[unit]
  const can = w.out > 0 && (job.kind !== 'long' || w.held.length < HOLDS)
  let s =
    named(p.yours, name, count(w.out, unit), MADE, 30 * Math.max(1, p.u)) +
    step(p.less, -1, w.out > 0) +
    step(p.more, 1, w.out < most)
  if (p.tens) s += step(p.tens[0], -10, w.out > 0) + step(p.tens[1], 10, w.out < most)
  if (p.act) {
    const [inner, fill, edge] =
      job.kind === 'roll'
        ? ([snipSvg(p.act), '#ff9c7a', '#b2441f'] as const)
        : ([addSvg(p.act), '#8fd0f5', '#2f6f9c'] as const)
    s += button(p.act, inner, can, fill, edge)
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
