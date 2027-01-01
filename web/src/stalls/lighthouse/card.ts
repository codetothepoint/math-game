// The card of specs/stalls/w04-lighthouse.md LH-05: who is calling, and how far from the pier; and after a round how far each was (LH-13).
import { INK, oval, path, word } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { plaque, words } from '../shop/look.ts'
import { at, boat, unknown } from './boats.ts'
import { BLUE, bent, pieOf, RED } from './dial.ts'
import { out, type Plan } from './plan.ts'
import type { Job } from './rounds.ts'
import { callOf, comesTo, foundOf, ROUND, WHY } from './words.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)
const PALE = '#e8f3fb'
const LINE = '#2f7ec4'
/** As big as it can be in so much room. */
const fits = (text: string, size: number, room: number): number =>
  Math.min(size, (size * room) / widthOf(text, size, 700))
/** A green tick in a ring. */
export const tick = (x: number, y: number, r = 9): string =>
  oval(x, y, r, r, { fill: '#2f9c4a', ink: '#fff', w: 2.4 }) +
  path(`M${f(x - r * 0.48)} ${f(y)}l${f(r * 0.36)} ${f(r * 0.4)}l${f(r * 0.62)} ${f(-r * 0.78)}`, {
    ink: '#fff',
    w: r * 0.3,
  })
/** A bubble whose tail goes down to a boat. */
function frame(r: Rect, tail: { x: number; y: number }): string {
  const [x1, y1, c] = [r.x + r.w, r.y + r.h, 14]
  const tx = Math.max(r.x + 26, Math.min(x1 - 26, tail.x))
  return path(
    `M${f(r.x + c)} ${f(r.y)}H${f(x1 - c)}Q${f(x1)} ${f(r.y)} ${f(x1)} ${f(r.y + c)}V${f(y1 - c)}Q${f(x1)} ${f(y1)} ${f(x1 - c)} ${f(y1)}` +
      `H${f(tx + 10)}L${f(tail.x)} ${f(tail.y)}L${f(tx - 10)} ${f(y1)}H${f(r.x + c)}Q${f(r.x)} ${f(y1)} ${f(r.x)} ${f(y1 - c)}V${f(r.y + c)}Q${f(r.x)} ${f(r.y)} ${f(r.x + c)} ${f(r.y)}Z`,
    { fill: PALE, ink: LINE, w: 3.2 },
  )
}
/** What a boat calls, in three rows. */
function bubble(
  r: Rect,
  tail: { x: number; y: number },
  rows: readonly [string, string, string],
): string {
  const cx = r.x + r.w / 2
  const [room, k] = [r.w - 16, r.h / 104]
  const [a, b, e] = [
    fits(rows[0], 18 * k, room),
    fits(rows[1], 40 * k, room),
    fits(rows[2], 18 * k, room),
  ]
  return (
    frame(r, tail) +
    word(cx, r.y + 24 * k, a, rows[0]) +
    word(cx, r.y + 65 * k, b, rows[1], BLUE) +
    word(cx, r.y + 91 * k, e, rows[2], rows[2].includes('red') ? RED : INK)
  )
}
/** The same call in one row. */
function flat(
  r: Rect,
  tail: { x: number; y: number },
  rows: readonly [string, string, string],
): string {
  const k = Math.min(1.25, r.h / 46, (r.w - 24) / 340)
  const sizes = [15.5 * k, 29 * k, 15.5 * k]
  const wide = rows.map((t, i) => widthOf(t, sizes[i] ?? 15, 700))
  const gap = 8 * k
  const all = wide.reduce((a, b) => a + b, 2 * gap)
  const shrink = Math.min(1, (r.w - 20) / all)
  let x = r.x + (r.w - all * shrink) / 2
  const y = r.y + r.h / 2
  const text = rows
    .map((t, i) => {
      const size = (sizes[i] ?? 15) * shrink
      const here = words(
        x,
        y + size * 0.36,
        size,
        t,
        i === 1 ? BLUE : t.includes('red') ? RED : INK,
      )
      x += ((wide[i] ?? 0) + gap) * shrink
      return here
    })
    .join('')
  return frame(r, tail) + text
}
/** The call that has been answered. */
const done = (r: Rect, yes: boolean): string => (yes ? tick(r.x + r.w - 6, r.y + 6, 12) : '')
/** A small circle with an arrow all the way round it, and what that is. */
function roundLine(x: number, y: number, size: number, rows: readonly string[]): string {
  const r = size * 1.05
  const c = { x: x + r + 2, y }
  const high = size * 1.16
  return (
    oval(c.x, c.y, r, r, { fill: '#bfe0f5', w: 0 }) +
    bent(c, r, 6, 348, size * 0.2) +
    rows
      .map((t, i) =>
        words(x + r * 2 + 10, y + size * 0.36 + (i - (rows.length - 1) / 2) * high, size, t),
      )
      .join('')
  )
}
/** The three boats: those who are found, and the gray ones, the one that calls in a ring. */
function fleet(job: Job, found: number, x: number, y: number, gap: number, k: number): string {
  return job.calls
    .map((c, i) => {
      const cx = x + i * gap
      if (i < found) return at(cx, y, boat(c.who), k * 0.9) + tick(cx + 32 * k, y + 4 * k, 8)
      const calls = i === found
      return (
        (calls ? oval(cx, y - 19 * k, 46 * k, 42 * k, { fill: PALE, ink: LINE, w: 3 }) : '') +
        at(cx, y, `<g${calls ? '' : ' opacity=".55"'}>${unknown()}</g>`, k * (calls ? 0.88 : 0.8))
      )
    })
    .join('')
}
const rule = (x: number, y: number, w: number): string =>
  path(`M${f(x)} ${f(y)}h${f(w)}`, { ink: '#e3d3b4', w: 2.6 })

/** `pop`: how far the next call has come up. Before that the last one is there, with its tick (PT-04). */
export function callCard(q: Plan, job: Job, found: number, pop = 1): string {
  const { card: r, shape, small } = q
  const was = pop <= 0 && found > 0
  const caller = was ? found - 1 : found
  const call = job.calls[caller]
  const rows = call ? callOf(job, call) : null
  const grow = (x: number, y: number, inner: string): string =>
    pop >= 1 || was
      ? inner
      : `<g transform="translate(${f(x)} ${f(y)}) scale(${f(0.6 + 0.4 * pop)}) translate(${f(-x)} ${f(-y)})" opacity="${f(pop)}">${inner}</g>`
  const heading = foundOf(found)
  let s = plaque(r.x, r.y, r.w, r.h)
  if (shape === 'wide') {
    // From the top: the call, the boats, how many are found, and what a full turn is.
    const low = r.h < 230
    const k = Math.min(1.3, r.w / 246)
    const bare = low && r.h < 200
    const foot = bare ? 0 : 40 * k
    const head = low ? 0 : 22 * k
    const b = {
      x: r.x + 11,
      y: r.y + 11,
      w: r.w - 22,
      h: Math.min(104 * k, r.h - 22 - 74 * Math.min(1, k) - head - foot),
    }
    const gap = (r.w - 24) / 3
    const bk = Math.min(0.86 * k, gap / 92)
    const by = b.y + b.h + 16 + 62 * bk
    const x = r.x + 12 + gap / 2
    const cx = x + caller * gap
    s += fleet(job, found, x, by, gap, bk)
    if (rows) s += grow(cx, by, bubble(b, { x: cx, y: by - 51 * bk }, rows) + done(b, was))
    if (head) s += word(r.x + r.w / 2, by + 36 * bk + 4, 16 * k, heading)
    if (foot) {
      const size = fits(ROUND, 15.5 * k, r.w - 66)
      const y = r.y + r.h - foot / 2 - 2
      s += rule(r.x + 14, y - 18 * k, r.w - 28) + roundLine(r.x + 14, y, size, [ROUND])
    }
    return s
  }
  // The call in one row along the top, its tail down to the boat, and what there is to know beside the boats.
  const wide = r.w > 560
  const b = { x: r.x + 10, y: r.y + 10, w: r.w - 20, h: small ? 34 : 48 }
  const low = r.y + r.h - 8 - b.y - b.h
  const k = Math.min(1.1, low / 82, (r.w * (wide ? 0.56 : 0.5)) / 3 / 84)
  const gap = Math.min(r.w * (wide ? 0.19 : 0.165), 96 * k)
  const x = r.x + 14 + gap / 2 + (wide ? r.w * 0.05 : 0)
  const y = r.y + r.h - 8 - 16 * k
  const cx = x + caller * gap
  s += fleet(job, found, x, y, gap, k)
  if (rows) s += grow(cx, y, flat(b, { x: cx, y: y - 51 * k }, rows) + done(b, was))
  const x1 = x + gap * 2.5 + (wide ? 50 : 10)
  const room = r.x + r.w - 10 - x1
  const mid = b.y + b.h + low / 2 + 1
  if (small) {
    const size = fits(heading, 14, room)
    s += words(x1, mid + size * 0.36, size, heading)
    return s
  }
  const size = fits(heading, wide ? 19 : 16, room)
  s += words(x1, mid - 13, size, heading) + rule(x1, mid - 2, Math.min(room, 260))
  const two = wide ? [ROUND] : ['All the way', 'round is 360°']
  const letters = Math.min(wide ? 17 : 14.5, fits(two.at(-1) ?? '', 20, room - 44))
  s += roundLine(x1, mid + (wide ? 18 : 21), letters, two)
  return s
}
/** LH-13: for each boat its own small dial. `on`: how far along each is. */
export function whyCard(q: Plan, job: Job, on: readonly number[]): string {
  const { card: r, shape, small } = q
  let s = plaque(r.x, r.y, r.w, r.h)
  const wide = shape === 'wide'
  const head = small ? 20 : 27
  s += word(r.x + r.w / 2, r.y + head - 4, fits(WHY, small ? 14 : 18, r.w - 20), WHY)
  job.calls.forEach((c, i) => {
    const t = on[i] ?? 0
    if (t <= 0) return
    const by = (c.back ? -1 : 1) * c.turn * t
    const [said, math] = [callOf(job, c)[1] + (c.back ? ' back' : ''), comesTo(job, c)]
    const small1 = (d: { x: number; y: number }, rr: number): string => {
      const a = out(d, rr, job.from)
      return (
        oval(d.x, d.y, rr, rr, { fill: '#fffdf6', w: 0 }) +
        path(pieOf(d, rr, job.from, by), { fill: '#bfe0f5', w: 0 }) +
        oval(d.x, d.y, rr, rr, { w: 2.8 }) +
        bent(d, rr * 0.66, job.from, by, rr * 0.13) +
        path(`M${f(d.x)} ${f(d.y)}L${f(a.x)} ${f(a.y)}`, { ink: job.from ? RED : LINE, w: 2.6 })
      )
    }
    const fade = (inner: string): string => `<g opacity="${f(Math.min(1, t * 2))}">${inner}</g>`
    if (wide) {
      const high = (r.h - head - 6) / 3
      const y = r.y + head + high * (i + 0.5)
      const rr = Math.min(high * 0.42, r.w * (small ? 0.105 : 0.13))
      const x = r.x + 12 + rr
      const bk = Math.min(0.56, high / 110, r.w / 460)
      const room = r.w - 24 - rr * 2 - 10 - 84 * bk - 4
      const big = Math.min(20, high * 0.3)
      s += fade(
        small1({ x, y }, rr) +
          words(x + rr + 10, y - big * 0.16, fits(said, big, room), said, BLUE) +
          words(x + rr + 10, y + big * 0.98, fits(math, big * 0.86, room), math) +
          at(r.x + r.w - 10 - 42 * bk, y + 16 * bk, boat(c.who), bk),
      )
      if (i) s += rule(r.x + 12, r.y + head + high * i, r.w - 24)
    } else {
      const each = (r.w - 12) / 3
      const cx = r.x + 6 + each * (i + 0.5)
      const room = r.h - head - 48
      const rr = Math.min(room * 0.5, each * 0.22, 46)
      const y = r.y + head + 2 + room / 2
      const bk = Math.min(0.7, room / 84, (each * 0.46) / 96)
      const size = Math.min(17, each * 0.13)
      s += fade(
        small1({ x: cx - each * 0.23, y }, rr) +
          at(cx + each * 0.25, y + 20 * bk, boat(c.who), bk) +
          word(cx, r.y + r.h - 27, fits(said, size + 1, each - 8), said, BLUE) +
          word(cx, r.y + r.h - 9, fits(math, size, each - 6), math),
      )
      if (i)
        s += path(`M${f(r.x + 6 + each * i)} ${f(r.y + head + 4)}V${f(r.y + r.h - 12)}`, {
          ink: '#e3d3b4',
          w: 2.4,
        })
    }
  })
  return s
}
