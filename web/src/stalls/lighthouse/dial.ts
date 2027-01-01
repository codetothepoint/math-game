// The dial of specs/stalls/w04-lighthouse.md LH-02 to LH-04: marks, the four numbers, the turn so far, the lamp in the middle and the knob.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Point } from '../../town-games/stage.ts'
import { CORAL } from './boats.ts'
import { DIAL, KNOB, out, type Plan } from './plan.ts'
import { deg, LAMP } from './words.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)
export const BLUE = '#1463a8'
const DEEP = '#2f7ec4'
export const RED = '#c8322b'
const PAPER = '#fffdf6'
/** How big the numbers on a dial are. */
export const lettersOf = (u: number): number => Math.max(11.5, 17.5 * u)
/** A piece of pie from one place on a dial to another, `by` degrees on, or back. */
export function pieOf(c: Point, r: number, from: number, by: number): string {
  if (Math.abs(by) >= 359.9)
    return `M${f(c.x)} ${f(c.y - r)}A${f(r)} ${f(r)} 0 1 1 ${f(c.x - 0.1)} ${f(c.y - r)}Z`
  const [a, b] = [out(c, r, from), out(c, r, from + by)]
  return `M${f(c.x)} ${f(c.y)}L${f(a.x)} ${f(a.y)}A${f(r)} ${f(r)} 0 ${Math.abs(by) > 180 ? 1 : 0} ${by > 0 ? 1 : 0} ${f(b.x)} ${f(b.y)}Z`
}
/** An arrow bent round a dial. */
export function bent(
  c: Point,
  r: number,
  from: number,
  by: number,
  w: number,
  dashed = false,
): string {
  const way = Math.sign(by)
  // The head needs room of its own.
  const head = ((w * 1.7) / r) * (180 / Math.PI)
  const full = Math.abs(by)
  if (full < 4) return ''
  const body = Math.max(1, full - head * 0.8)
  const end = Math.min(body, 359)
  const [a, b] = [out(c, r, from), out(c, r, from + way * end)]
  const tip = out(c, r, from + way * Math.min(full, 359.5))
  const back = from + way * Math.max(0, full - head * 1.25)
  const [p, q] = [out(c, r - w * 1.35, back), out(c, r + w * 1.35, back)]
  return (
    path(
      `M${f(a.x)} ${f(a.y)}A${f(r)} ${f(r)} 0 ${end > 180 ? 1 : 0} ${way > 0 ? 1 : 0} ${f(b.x)} ${f(b.y)}`,
      { ink: DEEP, w, more: dashed ? `stroke-dasharray="${f(w * 0.9)} ${f(w * 1.9)}"` : '' },
    ) +
    (full > head * 0.7
      ? path(`M${f(p.x)} ${f(p.y)}L${f(tip.x)} ${f(tip.y)}L${f(q.x)} ${f(q.y)}Z`, {
          fill: DEEP,
          ink: DEEP,
          w: w * 0.4,
        })
      : '')
  )
}
/** All of it that stays as it is through a round. */
export function face(q: Plan, marks: number, from: number): string {
  const { x, y, u } = q
  let [small, long] = ['', '']
  for (let d = 0; d < 360; d += marks) {
    const big = d % 90 === 0
    const mid = marks < 30 && d % 30 === 0
    const r = (big ? DIAL.long - 2 : mid ? DIAL.long + 2 : DIAL.short) * u
    const [a, b] = [out(q, r, d), out(q, DIAL.marks * u, d)]
    const m = `M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`
    if (big) long += m
    else small += m
  }
  const thick = Math.min(1.5, Math.max(0.8, u))
  let s =
    oval(x + 1, y + 5, (DIAL.rim + 2) * u, (DIAL.rim + 2) * u, {
      fill: 'rgba(40,70,90,.25)',
      w: 0,
    }) +
    oval(x, y, DIAL.rim * u, DIAL.rim * u, { fill: PAPER, w: 4 }) +
    path(small, { ink: '#7d7080', w: 3 * thick }) +
    path(long, { ink: INK, w: 5 * thick })
  if (from) {
    const [a, b] = [out(q, (DIAL.long - 3) * u, from), out(q, (DIAL.rim - 2) * u, from)]
    s += path(`M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`, { ink: RED, w: 7 * thick })
  }
  return s
}
/** The four numbers, and the buoy's: the arm goes under them, so that they can always be read. */
export function numbers(q: Plan, from: number): string {
  const size = lettersOf(q.u)
  const end = (DIAL.long - 6) * q.u
  let s = ''
  for (const d of [0, 90, 180, 270]) {
    const w = widthOf(deg(d), size, 700)
    // As near to their marks at the sides as over and under the middle.
    const p = out(q, end - (d % 180 ? w / 2 : size * 0.4), d)
    s +=
      box(p.x - w / 2 - 3, p.y - size * 0.5, w + 6, size, size * 0.3, { fill: PAPER, w: 0 }) +
      word(p.x, p.y + size * 0.36, size, deg(d), BLUE)
  }
  return s + (from ? tag(q, from) : '')
}
/** LH-19: the buoy's own number, on red. */
function tag(q: Plan, from: number): string {
  const size = lettersOf(q.u)
  const p = out(q, (DIAL.numbers - 2) * q.u, from)
  const w = widthOf(deg(from), size, 700) + size * 0.5
  return (
    box(p.x - w / 2, p.y - size * 0.66, w, size * 1.32, size * 0.34, {
      fill: RED,
      ink: '#fff',
      w: 2,
    }) + word(p.x, p.y + size * 0.36, size, deg(from), '#fff')
  )
}
/** LH-04: under the numbers, from where the turn starts. `back`: the way a turn goes, before there is one. */
export function slice(q: Plan, from: number, by: number, back: boolean): string {
  const { u } = q
  const start = out(q, DIAL.slice * u, from)
  const w = Math.max(3.2, 5 * Math.min(1.5, u))
  return (
    (Math.abs(by) > 0.5
      ? path(pieOf(q, DIAL.slice * u, from, by), { fill: '#bfe0f5', w: 0 }) +
        bent(q, DIAL.arrow * u, from, by, w)
      : bent(q, DIAL.arrow * u, from + (back ? -8 : 8), back ? -72 : 72, w, true)) +
    path(`M${f(q.x)} ${f(q.y)}L${f(start.x)} ${f(start.y)}`, {
      ink: from ? RED : DEEP,
      w: Math.max(2.4, 3.4 * Math.min(1.4, u)),
    })
  )
}
/** The lighthouse from above: a ring of white and coral, and the lamp, which looks the way the beam goes. */
export function lamp(q: Plan, place: number, lit: boolean): string {
  const r = DIAL.lamp * q.u
  const { x, y } = q
  let bands = ''
  for (const d of [0, 90, 180, 270]) {
    const p = [
      out(q, r, d - 22),
      out(q, r, d + 22),
      out(q, r * 0.6, d + 22),
      out(q, r * 0.6, d - 22),
    ]
    const [a, b, c, e] = p
    if (a && b && c && e)
      bands += `M${f(a.x)} ${f(a.y)}A${f(r)} ${f(r)} 0 0 1 ${f(b.x)} ${f(b.y)}L${f(c.x)} ${f(c.y)}L${f(e.x)} ${f(e.y)}Z`
  }
  const [n0, n1, n2] = [
    out(q, r * 1.02, place),
    out(q, r * 0.55, place - 52),
    out(q, r * 0.55, place + 52),
  ]
  return (
    oval(x, y, r, r, { fill: '#fffaf0', w: 3.4 }) +
    path(bands, { fill: CORAL, w: 0 }) +
    oval(x, y, r, r, { w: 3.4 }) +
    path(`M${f(n0.x)} ${f(n0.y)}L${f(n1.x)} ${f(n1.y)}L${f(n2.x)} ${f(n2.y)}Z`, {
      fill: lit ? '#ffe27a' : '#cfd6da',
      w: 2.6,
    }) +
    oval(x, y, r * 0.56, r * 0.56, { fill: lit ? '#fff3b0' : '#dfe5ea', w: 3 }) +
    oval(x - r * 0.14, y - r * 0.16, r * 0.16, r * 0.12, { fill: '#fff', w: 0 })
  )
}
/** LH-02: what it is, in the empty half of the dial, across from where turns start. */
export function lampName(q: Plan, from: number): string {
  const size = Math.max(11.5, Math.min(20, 13.4 * q.u))
  const [w, h] = [widthOf(LAMP, size, 700) + size * 0.5, size * 1.2]
  const a = ((from + 180) * Math.PI) / 180
  const r = DIAL.lamp * q.u + 5 + (Math.abs(Math.sin(a)) * w) / 2 + (Math.abs(Math.cos(a)) * h) / 2
  const p = out(q, r, from + 180)
  return (
    box(p.x - w / 2, p.y - h / 2, w, h, size * 0.3, { fill: PAPER, w: 0 }) +
    word(p.x, p.y + size * 0.36, size, LAMP)
  )
}
/** LH-02: the brass arm, and the knob at its end. */
export function arm(q: Plan, place: number): string {
  const [a, b] = [out(q, DIAL.lamp * q.u, place), out(q, q.ring - KNOB + 2, place)]
  const d = `M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`
  return path(d, { ink: '#5a3a06', w: 7.4 }) + path(d, { ink: '#f2bd35', w: 3.6 })
}
export function knob(q: Plan, place: number, held: boolean, wave = 0): string {
  const k = out(q, q.ring, place)
  const arrows = 'M-14 0H14M-7 -7L-14.5 0L-7 7M7 -7L14.5 0L7 7'
  return `<g id="knob" transform="translate(${f(k.x)} ${f(k.y)}) rotate(${f(place)}) scale(${(1 + (held ? 0.08 : 0) + wave * 0.1).toFixed(3)})">${
    oval(0, 4, KNOB - 1, KNOB - 1, { fill: 'rgba(40,30,20,.3)', w: 0 }) +
    oval(0, 0, KNOB - 1.5, KNOB - 1.5, { fill: held ? '#ffe88f' : '#fbc231', w: 3.4 }) +
    path(arrows, { w: 4 })
  }</g>`
}
