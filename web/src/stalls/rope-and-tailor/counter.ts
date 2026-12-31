// The counter of Rope and Tailor (specs/stalls/w04-rope-and-tailor.md RO-02, RO-10, RO-15): the spool, the ruler that is marked in
// inches or centimeters, the rope along it with its grip, and after the cut the foot rulers beside it.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import {
  at,
  fade,
  fitted,
  GOOD,
  lying,
  MADE,
  n,
  PAPER,
  scissors,
  SHORT,
  text,
  wide,
} from './ink.ts'
import { foot, right, xAt, type Counter, type Plan } from './plan.ts'
import { laid, type Job, type Order } from './rounds.ts'
import { count, LABELS } from './words.ts'

const WOOD = {
  top: '#e8b06c',
  light: '#f6cf97',
  edge: '#6e3c17',
  front: '#c98546',
  line: '#a8672f',
}

/** The top of the counter and its front, which don't change while a round is played. */
export function bench({ counter: { all }, front }: Pick<Plan, 'counter' | 'front'>): string {
  let boards = ''
  for (let x = front.x + 64; x < right(front) - 20; x += 118)
    boards += `M${n(x)} ${n(front.y + 10)}V${n(foot(front) - 6)}`
  return (
    box(front.x + 6, front.y, front.w - 12, front.h, 10, {
      fill: WOOD.front,
      ink: WOOD.edge,
      w: 4,
    }) +
    path(boards, { ink: WOOD.line, w: 3.4 }) +
    box(front.x + 9, foot(all), front.w - 18, 7, 0, { fill: 'rgba(80,38,10,.28)', w: 0 }) +
    box(all.x, all.y, all.w, all.h, 12, { fill: WOOD.top, ink: WOOD.edge, w: 4 }) +
    path(`M${n(all.x + 14)} ${n(all.y + 4.6)}H${n(right(all) - 14)}`, { ink: WOOD.light, w: 3.4 })
  )
}

export interface Marks {
  /** What the ruler goes to, and where its short, longer and longest marks are. The longest have their numbers. */
  readonly to: number
  readonly marks: readonly [short: number, mid: number, long: number]
}
export const marksOf = ({ unit }: Pick<Job, 'unit'>): Marks =>
  unit === 'inch' ? { to: 84, marks: [1, 5, 10] } : { to: 250, marks: [10, 50, 50] }
/** RO-18: a ruler that is seen from further off, so that all of a long rope is on it. */
export const further = (to: number): Marks => ({ to, marks: [10, 50, 50] })

/** The ruler: its marks stand on the edge that the rope lies along. */
export function rule(
  { rule: r, x0, k, tab }: Counter,
  { to, marks }: Marks,
  unit: Job['unit'],
): string {
  const [short, mid, long] = marks
  const low = foot(r)
  const lines: [string, string, string] = ['', '', '']
  let names = ''
  const size = Math.max(14, Math.min(19, r.h * 0.48))
  for (let v = 0; v <= to; v += short) {
    const x = x0 + v * k
    const i = v % long === 0 ? 2 : v % mid === 0 ? 1 : 0
    lines[i] += `M${n(x)} ${n(low - 2)}V${n(low - r.h * (i === 2 ? 0.42 : i ? 0.32 : 0.2))}`
    if (i === 2) names += text(x, r.y + r.h * 0.3, size, String(v), '#4f3606')
  }
  const thin = Math.max(0.9, Math.min(1.9, k * short * 0.24))
  // What it is marked in is at its end, after the last number, so that it is nobody's name for a mark.
  const label = LABELS.unit[unit]
  const labelSize = Math.max(14, size * 0.9)
  const w = wide(label, labelSize) + 14
  const paper = { fill: '#fbe08c', ink: '#8a6114', w: 3 }
  return (
    (tab ? box(right(r) - w, r.y - tab, w, tab + 8, 5, paper) : '') +
    box(r.x, r.y, r.w, r.h, 5, paper) +
    (tab ? box(right(r) - w + 1.5, r.y - 3, w - 3, 8, 0, { fill: '#fbe08c', w: 0 }) : '') +
    path(lines[0], { ink: '#6d5010', w: thin }) +
    path(lines[1], { ink: '#5c420a', w: Math.max(1.5, thin * 1.25) }) +
    path(lines[2], { ink: '#4f3606', w: 3 }) +
    text(
      right(r) - (tab ? 7 : 9),
      tab ? r.y - tab * 0.38 : r.y + r.h * 0.5,
      labelSize,
      label,
      '#8a5208',
      'end',
    ) +
    names
  )
}

/** The spool that it all comes from. `full` from 0 to 1: how much is still on it. */
export function spool({ spool: r }: Counter, unit: Job['unit'], full = 1): string {
  const [x, y] = [r.x + r.w / 2, r.y + r.h / 2]
  const flange = Math.max(9, r.h * 0.12)
  const core = r.w * 0.36
  const w = full <= 0 ? 0 : core + (r.w * 0.9 - core) * (0.35 + 0.65 * Math.min(1, full))
  const [top, h] = [r.y + flange, r.h - 2 * flange]
  const turns = Math.max(4, Math.round(h / 9))
  const [fill, line, edge] =
    unit === 'inch' ? ['#ecc184', '#b67c3c', '#6b4019'] : ['#ec5f92', '#c23c70', '#7d1f45']
  let wound = ''
  for (let i = 1; i < turns; i++)
    wound += `M${n(x - w / 2 + 2)} ${n(top + (h * i) / turns + 1.5)}Q${n(x)} ${n(top + (h * i) / turns + 3.4)} ${n(x + w / 2 - 2)} ${n(top + (h * i) / turns - 1.5)}`
  const board = (at: number): string =>
    box(r.x, at, r.w, flange, 5, { fill: '#b9713a', ink: WOOD.edge, w: 3 }) +
    path(`M${n(r.x + 7)} ${n(at + 3.4)}H${n(right(r) - 7)}`, { ink: '#dd9a5e', w: 2.4 })
  const label = LABELS.roll[unit]
  const size = fitted(label, 17, r.w - 18)
  const lw = wide(label, size) + 12
  return (
    box(x - core / 2, top - 2, core, h + 4, 0, { fill: '#8a5426', ink: WOOD.edge, w: 3 }) +
    (w
      ? box(x - w / 2, top, w, h, 6, { fill, ink: edge, w: 3 }) + path(wound, { ink: line, w: 2 })
      : '') +
    board(r.y) +
    board(foot(r) - flange) +
    box(x - lw / 2, y - size * 0.72, lw, size * 1.44, 5, { fill: PAPER, ink: WOOD.edge, w: 2.4 }) +
    text(x, y, size, label)
  )
}

/** The rope as the player pulls it, with its grip, and a line up to where it ends on the ruler. */
export function pulled(
  c: Counter,
  out: number,
  unit: Job['unit'],
  held: boolean,
  grip = true,
): string {
  const y = c.lane.y + c.lane.h / 2
  const [x, r] = [xAt(c, out), c.grip]
  const thick = Math.max(13, Math.min(18, c.lane.h * 0.26))
  const rope = lying(right(c.spool) - 8, x, y, thick, unit)
  if (!grip) return rope
  // RO-05: where it will be cut. At the end of the counter the scissors slip in behind the grip.
  const cut = Math.min(1, r / 25)
  return (
    rope +
    at(
      Math.min(x + r + 18 * cut, right(c.all) - 7 - 29 * cut * 0.84),
      y,
      scissors(1),
      -0.84 * cut,
    ) +
    path(`M${n(x)} ${n(foot(c.rule) + 1)}V${n(y - r)}`, { ink: MADE, w: 3.4 }) +
    path(`M${n(x)} ${n(foot(c.rule) - 3)}l-5.4 8h10.8Z`, { fill: MADE, ink: MADE, w: 1.6 }) +
    oval(x, y + 2.6, r, r, { fill: 'rgba(80,38,10,.35)', w: 0 }) +
    oval(x, y, r - 1.5, r - 1.5, { fill: held ? '#fff0b8' : '#fbc231', w: 3.4 }) +
    path(
      `M${n(x - r * 0.5)} ${n(y)}H${n(x + r * 0.5)}M${n(x - r * 0.28)} ${n(y - r * 0.28)}l${n(-r * 0.3)} ${n(r * 0.28)}l${n(r * 0.3)} ${n(r * 0.28)}M${n(x + r * 0.28)} ${n(y - r * 0.28)}l${n(r * 0.3)} ${n(r * 0.28)}l${n(-r * 0.3)} ${n(r * 0.28)}`,
      { w: 3.6 },
    )
  )
}

/** The lane lit from its one end to its other while the rope is held. */
export const lit = (c: Counter): string =>
  box(c.lane.x, c.lane.y + 3, c.lane.w, c.lane.h - 6, 10, { fill: 'rgba(255,246,205,.55)', w: 0 })

/** RO-10: where its pieces end, when it was pulled in more than one. */
export interface Why {
  readonly order: Order
  readonly rope: number
  readonly pulls: readonly number[]
  readonly unit: Job['unit']
  /** How many of the rulers are down, and whether the mark is. */
  readonly down: number
  readonly mark: number
}
/** The foot rulers end to end under the rope, and where the order ends. */
export function why(c: Counter, w: Why): string {
  const { lane } = c
  const o = laid(w.order)
  const thick = Math.max(12, lane.h * 0.24)
  const y = lane.y + 4 + thick / 2
  const at = (v: number): number => xAt(c, v)
  const top = y + thick / 2 + 4
  const h = Math.max(17, lane.h * 0.36)
  const size = Math.max(14, h * 0.72)
  const under = top + h
  let s = lying(at(0), at(w.rope), y, thick, w.unit)
  // Where one pull ended and the next began.
  let from = 0
  if (w.pulls.length > 1)
    for (const p of w.pulls) {
      from += p
      if (from < w.rope)
        s += path(`M${n(at(from))} ${n(y - thick / 2 - 2)}V${n(y + thick / 2 + 2)}`, {
          ink: INK,
          w: 3,
        })
    }
  const each = `1 ${o.big}`
  const room = o.each * c.k - 5
  const named = wide(each, 14) <= room
  const step = 1 / Math.max(1, o.many + (o.rest ? 1 : 0))
  const comes = (i: number): number => Math.max(0, Math.min(1, w.down / step - i))
  for (let i = 0; i < o.many; i++) {
    const k = comes(i)
    s += fade(
      k,
      box(at(i * o.each), top - (1 - k) * 10, o.each * c.k, h, 3, {
        fill: i % 2 ? '#a9d4f2' : '#e6f3fc',
        ink: '#1f5583',
        w: 2.4,
      }) +
        (named
          ? text(at((i + 0.5) * o.each), top + h / 2, fitted(each, size, room), each, '#0d4475')
          : ''),
    )
  }
  if (o.rest) {
    const k = comes(o.many)
    const w0 = o.rest * c.k
    const full = count(o.rest, w.unit)
    const says = [full, String(o.rest)].find((t) => wide(t, 14) <= w0 - (t === full ? 12 : 4))
    s += fade(
      k,
      box(at(o.many * o.each), top - (1 - k) * 10, w0, h, 3, {
        fill: '#ffd98a',
        ink: '#8a5208',
        w: 2.4,
      }) +
        (says
          ? text(
              at(o.many * o.each) + w0 / 2,
              top + h / 2,
              fitted(says, size, w0 - 12),
              says,
              '#5c3a05',
            )
          : ''),
    )
  }
  // Three of them are a yard, and where they are too short for their own name, all of them have one.
  const brace = (a: number, b: number, name: string): string => {
    const [x0, x1, y0] = [at(a) + 3, at(b) - 3, under + 3]
    const mid = (x0 + x1) / 2
    const nw = wide(name, 14) / 2 + 4
    const arms =
      x1 - x0 > 2 * nw + 10
        ? path(
            `M${n(x0)} ${n(y0)}v5H${n(Math.max(x0, mid - nw))}M${n(Math.min(x1, mid + nw))} ${n(y0 + 5)}H${n(x1)}v-5`,
            { ink: '#4a2508', w: 2.6 },
          )
        : ''
    return arms + text(mid, y0 + 6, 14, name, '#4a2508')
  }
  const all = Math.max(0, Math.min(1, (w.down - 0.85) / 0.15))
  let names = ''
  // Where a yard is too short even for its name, one brace has them all.
  if (o.yards > 1 && 36 * c.k < wide('1 yard', 14) + 6)
    names += brace(0, o.yards * 36, `${String(o.yards)} yards`)
  else for (let i = 0; i < o.yards; i++) names += brace(i * 36, (i + 1) * 36, '1 yard')
  const loose = o.many - o.yards * 3
  if (!named && loose > 0)
    names += brace(
      o.yards * 36,
      o.many * o.each,
      `${String(loose)} ${loose === 1 ? 'foot' : 'feet'}`,
    )
  s += fade(all, names)
  const end = at(w.order.long)
  const ink = w.rope === w.order.long ? GOOD : SHORT
  return (
    s +
    fade(
      w.mark,
      path(`M${n(end)} ${n(foot(c.rule) - 5)}V${n(under + 5)}`, { ink: PAPER, w: 8 }) +
        path(`M${n(end)} ${n(foot(c.rule) - 5)}V${n(under + 5)}`, { ink, w: 4.4 }),
    )
  )
}
