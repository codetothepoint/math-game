// The clock's face (specs/stalls/w04-clock-tower.md CL-01, CL-02): sixty marks, a number at every fifth, its hands, and what is
// marked on it. Its middle is on 0, 0 and `r` is the outside of its rim.
import { INK, oval, path } from '../../town-games/draw.ts'
import { sign } from '../shop/look.ts'
import { FACE } from './rounds.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
/** The way to a minute, from the middle: 0 is straight up. */
export const angle = (at: number): number => (at / FACE) * Math.PI * 2
export const spot = (at: number, q: number): readonly [number, number] => [
  Math.sin(angle(at)) * q,
  -Math.cos(angle(at)) * q,
]
/** How far out things are, in parts of the rim's radius. The hand's grip has a ring of its own, between the marks and the numbers. */
export const OUT = {
  dial: 0.91,
  tick: 0.885,
  grip: 0.705,
  number: 0.54,
  hub: 0.29,
  dot: 0.955,
} as const
const p = (at: number, q: number): string => spot(at, q).map(n).join(' ')

/** The dial, without anything that moves. `least`: the smallest letters there may be. */
export function dial(r: number, least: number): string {
  const d = r * OUT.dial
  const tick = r * OUT.tick
  let small = ''
  let big = ''
  let numbers = ''
  const size = Math.max(least, r * 0.125)
  for (let i = 1; i <= FACE; i++) {
    if (i % 5) small += `M${p(i, tick)}L${p(i, r * 0.825)}`
    else {
      big += `M${p(i, tick)}L${p(i, r * 0.79)}`
      const [x, y] = spot(i, r * OUT.number)
      numbers += sign(x, y, String(i), size, '#4a3a4f')
    }
  }
  return (
    oval(0, r * 0.03, r, r, { fill: '#1d4f43', w: 0 }) +
    oval(0, 0, r - 2, r - 2, { fill: '#3e8e7a', w: 5 }) +
    path(`M${p(47, r * 0.955)}A${n(r * 0.955)} ${n(r * 0.955)} 0 0 1 ${p(8, r * 0.955)}`, {
      ink: '#8fd0bb',
      w: r * 0.028,
    }) +
    oval(0, 0, d, d, { fill: '#fffaf0', w: 4.5 }) +
    oval(0, 0, r * 0.445, r * 0.445, { fill: '#fdeecb', w: 0 }) +
    path(small, { ink: '#6b5b68', w: Math.max(2.4, r * 0.0125) }) +
    path(big, { ink: INK, w: Math.max(4, r * 0.024) }) +
    numbers
  )
}

export interface Hue {
  readonly body: string
  readonly dark: string
  readonly light: string
}
/** A hand at `at`, which may be between two marks. Its tip is on the marks. `grip`: it has something to take it by (CL-02). */
export function hand(at: number, r: number, c: Hue, fat = 1, grip = false): string {
  const [w, tip, neck] = [r * 0.052 * fat, r * 0.875, r * 0.755]
  const near = Math.round(at / 5) * 5
  const [x, y] = spot(near, r * OUT.number)
  return (
    // The number it would cross out: it is in the middle, much bigger.
    (Math.abs(at - near) < 0.6 ? oval(x, y, r * 0.1, r * 0.08, { fill: '#fffaf0', w: 0 }) : '') +
    `<g transform="rotate(${n((at / FACE) * 360)})">` +
    path(
      `M${n(-w * 0.62)} 0L${n(-w * 0.42)} ${n(-neck)}H${n(-w * 1.1)}L0 ${n(-tip)}L${n(w * 1.1)} ${n(-neck)}H${n(w * 0.42)}L${n(w * 0.62)} 0Z`,
      { fill: c.body, w: Math.max(3, r * 0.017) },
    ) +
    (grip ? knob(r, c) : '') +
    '</g>'
  )
}
/** The round grip near the hand's tip, for a hand that points straight up. */
function knob(r: number, c: Hue): string {
  const [y, q] = [-r * OUT.grip, r * 0.083]
  return (
    oval(0, y, q, q, { fill: c.body, w: Math.max(3, r * 0.017) }) +
    oval(0, y, q * 0.62, q * 0.62, { fill: c.light, ink: c.dark, w: q * 0.16 }) +
    path(
      `M${n(-q * 0.24)} ${n(y - q * 0.26)}v${n(q * 0.52)}M${n(q * 0.24)} ${n(y - q * 0.26)}v${n(q * 0.52)}`,
      { ink: c.dark, w: q * 0.17 },
    )
  )
}
/** An arrow along a curve, in white all round so that it is seen on anything. */
export const bent = (d: string, head: string, ink: string, w: number): string =>
  path(d + head, { ink: '#fff', w: w * 2.1 }) + path(d + head, { ink, w })
/** CL-02: an arrow each way from the grip of a hand at `at`: it can be turned. */
export function turns(at: number, r: number, ink: string): string {
  const q = r * OUT.grip
  const to = (a: number, out: number): string =>
    [Math.sin(a) * out, -Math.cos(a) * out].map(n).join(' ')
  return [-1, 1]
    .map((side) => {
      const [from, tip] = [angle(at) + side * 0.19, angle(at) + side * 0.47]
      const back = tip - side * 0.095
      return bent(
        `M${to(from, q)}A${n(q)} ${n(q)} 0 0 ${side > 0 ? '1' : '0'} ${to(tip, q)}`,
        `M${to(back, q + r * 0.055)}L${to(tip, q)}L${to(back, q - r * 0.055)}`,
        ink,
        r * 0.03,
      )
    })
    .join('')
}
/** CL-02: the number it is at, big in the middle; and while there is none, a soft dash. */
export function hub(r: number, text: string, ink: string, edge = '#b97a14'): string {
  const q = r * OUT.hub
  return (
    oval(0, 0, q, q, { fill: '#f0b93c', w: Math.max(3.4, r * 0.018) }) +
    oval(0, 0, q * 0.84, q * 0.84, { fill: '#fffaf0', ink: edge, w: Math.max(2.4, r * 0.011) }) +
    (text
      ? sign(0, 0, text, q * (text.length > 2 ? 0.72 : 1), ink)
      : path(`M${n(-q * 0.24)} 0H${n(q * 0.24)}`, { ink: '#d8c8a8', w: q * 0.15 }))
  )
}
/** A minute it rang at, on the rim. */
export const rung = (at: number, r: number, c: Hue, k = 1, off = 0): string => {
  const [x, y] = spot(at, r * (OUT.dot + off))
  const q = r * 0.043 * k
  return (
    oval(x, y, q, q, { fill: c.body, ink: '#fff', w: q * 0.34 }) +
    oval(x, y, q * 1.2, q * 1.2, { w: q * 0.2 })
  )
}
/** The way from one minute to a later one, as a band among the marks. `t`: how much of it has been gone. */
export function sweep(from: number, by: number, r: number, fill: string, t = 1): string {
  const to = from + Math.min(by, FACE - 0.01) * t
  if (to - from < 0.05) return ''
  const [out, inn] = [r * 0.885, r * 0.79]
  const big = to - from > FACE / 2 ? 1 : 0
  return path(
    `M${p(from, out)}A${n(out)} ${n(out)} 0 ${String(big)} 1 ${p(to, out)}L${p(to, inn)}A${n(inn)} ${n(inn)} 0 ${String(big)} 0 ${p(from, inn)}Z`,
    { fill, w: 0 },
  )
}
/** The flag of CL-19: its foot on 0, 0, about 60 high. `wave` moves its cloth. */
export function flag(wave = 0): string {
  const a = Math.sin(wave) * 3
  return (
    oval(0, 0, 9, 9, { fill: '#ffd23f', w: 3 }) +
    path('M0 0V-62', { ink: INK, w: 8 }) +
    path('M0 0V-62', { ink: '#fffaf0', w: 3 }) +
    path(
      `M2 -61Q14 ${n(-68 + a)} 26 ${n(-60 - a)}T48 ${n(-58 + a)}L40 ${n(-46 + a)}L47 ${n(-33 + a)}Q36 ${n(-28 + a)} 25 ${n(-34 - a)}T2 -33Z`,
      {
        fill: '#ffd23f',
        w: 3.2,
      },
    ) +
    path(`M14 -56v20M27 ${n(-59 - a * 0.7)}v22`, { ink: '#e79a12', w: 3.4 }) +
    oval(0, -65, 4.4, 4.4, { fill: '#e4573d', w: 2.8 })
  )
}
