// The dial of specs/stalls/w04-lighthouse.md LH-02 to LH-04: marks, the four numbers, the turn so far, the lamp in the middle and the knob.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Point } from '../../town-games/stage.ts'
import { CORAL } from './boats.ts'
import { DIAL, KNOB, out, type Plan } from './plan.ts'
import { deg, TURN } from './words.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)
export const BLUE = '#1463a8'
const DEEP = '#2f7ec4'
export const RED = '#c8322b'
const PAPER = '#fffdf6'
/** The marks that are counted (LH-02), on the dial and on the card. */
export const MARK = '#6f6272'
const thickOf = (u: number): number => Math.min(1.5, Math.max(0.8, u))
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
export function face(q: Plan, marks: number): string {
  const { x, y, u } = q
  let [small, mids, long] = ['', '', '']
  for (let d = 0; d < 360; d += marks) {
    const big = d % 90 === 0
    const mid = marks < 30 && d % 30 === 0
    const r = (big ? DIAL.long : mid || marks >= 30 ? DIAL.mid : DIAL.short) * u
    const [a, b] = [out(q, r, d), out(q, DIAL.marks * u, d)]
    const m = `M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`
    if (big) long += m
    else if (mid) mids += m
    else small += m
  }
  const thick = thickOf(u)
  return (
    oval(x + 1, y + 5, (DIAL.rim + 2) * u, (DIAL.rim + 2) * u, {
      fill: 'rgba(40,70,90,.25)',
      w: 0,
    }) +
    oval(x, y, DIAL.rim * u, DIAL.rim * u, { fill: PAPER, w: 4 }) +
    path(small, { ink: MARK, w: (marks < 30 ? 2.6 : 3.6) * thick }) +
    path(mids, { ink: INK, w: 3.4 * thick }) +
    path(long, { ink: INK, w: 5.4 * thick })
  )
}
/** The four numbers, and the buoy's: the arm goes under them, so that they can always be read. */
export function numbers(q: Plan, from: number): string {
  const size = lettersOf(q.u)
  const end = DIAL.end * q.u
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
/** How far out the buoy's number is. */
const TAG = DIAL.numbers - 2
/** LH-19: the buoy's own number, on red. */
function tag(q: Plan, from: number): string {
  const size = lettersOf(q.u)
  const p = out(q, TAG * q.u, from)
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
  const w = Math.max(3.2, 5 * Math.min(1.5, u))
  return (
    (Math.abs(by) > 0.5
      ? path(pieOf(q, DIAL.slice * u, from, by), { fill: '#bfe0f5', w: 0 }) +
        bent(q, DIAL.arrow * u, from, by, w)
      : bent(q, DIAL.arrow * u, from + (back ? -8 : 8), back ? -72 : 72, w, true)) +
    (from
      ? ''
      : startLine(q, out(q, DIAL.slice * u, from), DEEP, Math.max(2.4, 3.4 * Math.min(1.4, u))))
  )
}
const startLine = (q: Plan, to: Point, ink: string, w: number): string =>
  path(`M${f(q.x)} ${f(q.y)}L${f(to.x)} ${f(to.y)}`, { ink, w })
/** LH-19: where turns start, one red line from the lighthouse over the dial and the water to the buoy. */
export function fromBuoy(q: Plan, from: number): string {
  const { buoy } = q
  if (!buoy) return ''
  const far = Math.hypot(buoy.at.x - q.x, buoy.at.y - q.y) - 13 * buoy.k
  return startLine(q, out(q, far, from), RED, 4.6 * thickOf(q.u))
}
/** LH-07: how far the lamp had been turned, on the slice, where no number of the dial is, if there is such a place. */
export function turnTag(q: Plan, from: number, by: number): string {
  const text = deg(Math.abs(by))
  const size = Math.max(13, 14 * q.u)
  const [w, h] = [widthOf(text, size, 700) + size * 0.7, size * 1.3]
  const big = lettersOf(q.u)
  const end = DIAL.end * q.u
  const numbers = [0, 90, 180, 270, ...(from ? [from] : [])].map((d) => {
    const wide = widthOf(deg(d), big, 700) + (d === from ? big * 0.5 : 2)
    const p = d === from ? out(q, TAG * q.u, d) : out(q, end - (d % 180 ? wide / 2 : big * 0.4), d)
    return { x: p.x, y: p.y, w: wide, h: big * 1.3 }
  })
  const apart = (p: Point, o: { x: number; y: number; w: number; h: number }): boolean =>
    Math.abs(p.x - o.x) > (w + o.w) / 2 || Math.abs(p.y - o.y) > (h + o.h) / 2
  const room = (p: Point): boolean =>
    numbers.every((o) => apart(p, o)) &&
    Math.hypot(
      Math.max(0, Math.abs(p.x - q.x) - w / 2),
      Math.max(0, Math.abs(p.y - q.y - 5 * q.u) - h / 2),
    ) >
      31 * q.u
  // Not on the line it starts from, nor on the arm.
  const keep = (Math.atan2(w * 0.5, DIAL.arrow * q.u) * 180) / Math.PI + 4
  const half = Math.abs(by) / 2
  for (let d = 0; d <= half - keep; d += 3)
    for (const way of [1, -1])
      for (const r of [DIAL.arrow + 4, DIAL.arrow + 9]) {
        const p = out(q, r * q.u, from + Math.sign(by) * (half + way * d))
        if (room(p))
          return (
            box(p.x - w / 2, p.y - h / 2, w, h, h * 0.4, { fill: '#fff', ink: DEEP, w: 2.2 }) +
            word(p.x, p.y + size * 0.36, size, text, BLUE)
          )
      }
  return ''
}
/**
 * The lighthouse from above, and a little from the front: the white tower with its coral bands, narrower as it goes up, the gallery
 * with its brass rail, and the lamp, lit, in the middle of the dial.
 */
export function lighthouse(q: Plan, place: number): string {
  const r = DIAL.lamp * q.u
  const { x, y } = q
  const ring = (k: number, down: number, fill: string, w = 0): string =>
    oval(x, y + r * down, r * k, r * k, { fill, ...(w ? { ink: INK } : {}), w })
  const thin = Math.max(1.5, Math.min(3, 2.1 * q.u))
  const posts = Array.from({ length: 10 }, (_, i) => {
    const p = out(q, r * 0.63, i * 36 + 18)
    return oval(p.x, p.y + r * 0.03, r * 0.06, r * 0.06, { fill: '#5a3a06', w: 0 })
  }).join('')
  // The glass looks the way the beam goes.
  const [n0, n1] = [out(q, r * 0.38, place - 62), out(q, r * 0.38, place + 62)]
  const tip = out(q, r * 0.7, place)
  return (
    oval(x + r * 0.08, y + r * 0.56, r * 1.02, r * 0.98, { fill: 'rgba(40,30,50,.25)', w: 0 }) +
    ring(0.98, 0.46, '#fffdf8', thin * 2) +
    ring(0.98, 0.46, '#fffdf8') +
    ring(0.94, 0.37, CORAL) +
    ring(0.9, 0.27, '#fffdf8') +
    ring(0.86, 0.17, CORAL) +
    ring(0.82, 0.07, '#fffdf8') +
    ring(0.75, 0.03, '#e9dcc4', thin) +
    oval(x, y + r * 0.03, r * 0.63, r * 0.63, { ink: '#e8ae2c', w: Math.max(1.6, r * 0.08) }) +
    posts +
    path(`M${f(n0.x)} ${f(n0.y)}L${f(tip.x)} ${f(tip.y)}L${f(n1.x)} ${f(n1.y)}Z`, {
      fill: '#ffe27a',
      w: thin,
    }) +
    ring(0.43, 0, '#ffe27a', thin) +
    ring(0.24, 0, '#fffef0')
  )
}
/** LH-02: as wide as the beam, from the lamp to the rim, so that the light can be seen wherever it points. */
export function light(q: Plan, place: number, beam: number): string {
  const [r0, r1] = [DIAL.lamp * q.u * 0.9, (DIAL.rim - 1.5) * q.u]
  const [a, b, c, d] = [
    out(q, r0, place - beam / 2),
    out(q, r1, place - beam / 2),
    out(q, r1, place + beam / 2),
    out(q, r0, place + beam / 2),
  ] as const
  return path(
    `M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}A${f(r1)} ${f(r1)} 0 0 1 ${f(c.x)} ${f(c.y)}L${f(d.x)} ${f(d.y)}Z`,
    { fill: 'rgba(255,214,70,.5)', w: 0 },
  )
}
/** LH-02: the brass arm, and the knob at its end. */
export function arm(q: Plan, place: number): string {
  const [a, b] = [out(q, DIAL.lamp * q.u, place), out(q, q.ring - KNOB + 2, place)]
  const d = `M${f(a.x)} ${f(a.y)}L${f(b.x)} ${f(b.y)}`
  return path(d, { ink: '#5a3a06', w: 7.4 }) + path(d, { ink: '#f2bd35', w: 3.6 })
}
/** LH-02: it says what it is for, the right way up wherever it is. */
export function knob(q: Plan, place: number, held: boolean, wave = 0): string {
  const k = out(q, q.ring, place)
  return `<g id="knob" transform="translate(${f(k.x)} ${f(k.y)}) scale(${(1 + (held ? 0.08 : 0) + wave * 0.1).toFixed(3)})">${
    oval(0, 4, KNOB - 1, KNOB - 1, { fill: 'rgba(40,30,20,.3)', w: 0 }) +
    oval(0, 0, KNOB - 1.5, KNOB - 1.5, { fill: held ? '#ffe88f' : '#fbc231', w: 3.4 }) +
    path('M-12.5 -4.5Q0 -15.5 12.5 -4.5M-13.4 -11V-4H-6.6M13.4 -11V-4H6.6', {
      ink: '#7a4d00',
      w: 2.8,
    }) +
    word(0, 11.4, 14, TURN)
  }</g>`
}
