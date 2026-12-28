// What stands over the clock's face (specs/stalls/w04-clock-tower.md §3): a little house with the bell in the middle and a door on
// each side of it, and the ledge that the goose and the bear come out on. It is 250 wide and 138 high, the middle of the
// ledge on 0, 0.
import { INK, box, oval, path } from '../../town-games/draw.ts'
import type { Hue } from './face.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
export const LOFT = { w: 262, h: 140, door: 80, ledge: 12 } as const
const GOLD: Hue = { body: '#f7c948', dark: '#b97a14', light: '#ffeaa0' }

/** A bell that hangs from 0, 0 and is about 58 high. `swing` in degrees. */
export function bell(swing: number, c: Hue = GOLD): string {
  return (
    `<g transform="rotate(${n(swing)})">` +
    `<g transform="rotate(${n(-swing * 0.7)} 0 34)">${path('M0 34V50', { w: 4 })}${oval(0, 53, 6.4, 6.4, { fill: c.dark, w: 3 })}</g>` +
    path('M-5 0V8H5V0', { fill: c.dark, w: 3 }) +
    path('M0 6C-17 6 -17 22 -18 33Q-19 42 -27 46H27Q19 42 18 33C17 22 17 6 0 6Z', {
      fill: c.body,
      w: 3.6,
    }) +
    path('M-10 15Q-13 24 -13 36', { ink: c.light, w: 4.4 }) +
    path('M-21 41H21', { ink: c.dark, w: 3 }) +
    '</g>'
  )
}
/** The sound of it, on both sides. */
export const ringing = (t: number): string =>
  t <= 0 || t >= 1
    ? ''
    : path(
        [0, 1]
          .map((i) => {
            const q = 36 + i * 11 + t * 9
            return `M${n(-q)} ${n(18 - i * 5)}q-7 13 0 ${n(26 + i * 10)}M${n(q)} ${n(18 - i * 5)}q7 13 0 ${n(26 + i * 10)}`
          })
          .join(''),
        { ink: '#e79a12', w: 4, more: `opacity="${n(1 - t)}"` },
      )

/** One door at 0, 0 (the middle of its foot), as far open as `open`: it swings away from the bell. */
function door(open: number, side: 1 | -1, on: string): string {
  const w = 60
  const leaf = w * Math.cos(open * 2)
  const x0 = side * (w / 2)
  const x1 = x0 - side * leaf
  const skew = Math.sin(open * 2) * 9
  return (
    path(`M${n(-w / 2)} 0V-54Q${n(-w / 2)} -84 0 -84T${n(w / 2)} -54V0Z`, {
      fill: '#4b3142',
      w: 4,
    }) +
    (open < 0.02
      ? path(`M${n(-w / 2)} 0V-54Q${n(-w / 2)} -84 0 -84T${n(w / 2)} -54V0Z`, {
          fill: '#e4573d',
          w: 4,
        }) +
        path('M-19 -6V-52Q-19 -73 0 -73T19 -52V-6Z', { fill: '#f0775c', ink: '#a8341f', w: 3 }) +
        on +
        oval(-side * 21, -30, 3.2, 3.2, { fill: '#ffd766', w: 2 })
      : path(
          `M${n(x0)} 0V-54Q${n((x0 + x1) / 2)} ${n(-86 - skew)} ${n(x1)} ${n(-56 - skew)}V${n(skew)}Z`,
          { fill: '#e4573d', w: 4 },
        ))
  )
}
/** What is painted on each door, so that it is no secret who lives there. */
const PAW =
  oval(0, -36, 8, 7, { fill: '#fff3d6', w: 0 }) +
  [-9.5, -3.4, 3.4, 9.5]
    .map((x, i) => oval(x, i % 3 ? -48 : -44, 3, 4, { fill: '#fff3d6', w: 0 }))
    .join('')
const FOOT = path('M0 -24V-34L-15 -53Q-8 -51 -7 -57Q-2 -54 0 -60Q2 -54 7 -57Q8 -51 15 -53L0 -34', {
  fill: '#fff3d6',
  ink: '#fff3d6',
  w: 3,
})

/** All of it that is behind whoever comes out. `bells` hang in the middle, one or two. */
export function house(
  open: number,
  bells: readonly { readonly swing: number; readonly hue?: Hue; readonly t?: number }[],
  night = false,
): string {
  const each = bells
    .map(({ swing, hue, t = 0 }, i) => {
      const x = bells.length > 1 ? (i ? 19 : -19) : 0
      const k = bells.length > 1 ? 0.74 : 1
      return `<g transform="translate(${n(x)} -92) scale(${n(k)})">${bell(swing, hue)}${ringing(t)}</g>`
    })
    .join('')
  let tiles = ''
  for (let i = -4; i <= 4; i++) tiles += `M${n(i * 27)} -104L${n(i * 16)} -128`
  return (
    // The walls.
    box(-116, -108, 232, 108, 6, { fill: '#f7dba0', w: 4.4 }) +
    path('M-116 -14H116', { ink: '#d9a566', w: 6 }) +
    // The arch for the bell.
    path('M-37 -10V-64Q-37 -100 0 -100T37 -64V-10Z', {
      fill: night ? '#2f3a78' : '#bfe6f7',
      w: 4,
    }) +
    path('M-37 -10V-28Q-20 -36 -4 -26T37 -30V-10Z', { fill: night ? '#3f6a6a' : '#a5d4a6', w: 0 }) +
    path('M-37 -10V-64Q-37 -100 0 -100T37 -64V-10Z', { w: 4 }) +
    // The roof: copper that has gone green.
    path('M-131 -98L-84 -132H84L131 -98Q0 -110 -131 -98Z', { fill: '#4fae93', w: 4.6 }) +
    path(tiles, { ink: '#2f7f68', w: 3 }) +
    path('M-78 -127H40', { ink: '#a6e3cf', w: 4 }) +
    each +
    `<g transform="translate(${n(-LOFT.door)} -4)">${door(open, -1, FOOT)}</g>` +
    `<g transform="translate(${n(LOFT.door)} -4)">${door(open, 1, PAW)}</g>`
  )
}
/** The ledge they dance on, in front of the house. */
export const ledge = (): string =>
  box(-LOFT.w / 2, -5, LOFT.w, LOFT.ledge + 5, 6, { fill: '#c98546', ink: INK, w: 4.4 }) +
  path(`M${n(-LOFT.w / 2 + 9)} 0H${n(LOFT.w / 2 - 30)}`, { ink: '#f0b67a', w: 4 })
