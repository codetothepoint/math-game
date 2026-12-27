// The mice who did it (specs/stalls/w04-price-tags.md PT-06): one asleep on the shelf with a crumb of tag, and one who looks out from
// behind what a thing is worth, and goes in again.
import { INK, oval, path } from '../../town-games/draw.ts'
import { move } from '../shop/look.ts'

const FUR = '#b9aca8'
const FACE = '#c9bdb8'
const EAR = '#e8b8b4'
const NOSE = '#e8628f'
const s1 = (v: number): string => v.toFixed(1)

/** A bit of a tag, about 16 across. */
export const crumb = (x: number, y: number, turn = 0): string =>
  move(
    x,
    y,
    path('M-9 -7l5 -2l5 3l6 -3l2 8l-3 7l-6 -2l-5 3l-5 -4Z', {
      fill: '#ffe9b8',
      ink: '#7a4d1c',
      w: 3,
    }),
    ` rotate(${String(turn)})`,
  )

/**
 * Asleep on y = 0, curled up, about 70 wide. `breath` is how full it is, from 0 to 1; `stir`: something woke one ear and one eye.
 */
export function asleep(breath: number, stir: boolean): string {
  const h = 27 + breath * 3.5
  return (
    crumb(46, -8, 14) +
    crumb(35, -4, -30) +
    path('M20 -3Q40 2 30 -12Q22 -22 10 -8', { ink: INK, w: 9 }) +
    path('M20 -3Q40 2 30 -12Q22 -22 10 -8', { ink: EAR, w: 4 }) +
    path(`M-30 0Q-34 ${s1(-h)} 0 ${s1(-h)}T27 0Z`, { fill: FUR, w: 4 }) +
    path(`M-2 ${s1(-h + 7)}Q14 ${s1(-h + 8)} 18 -6`, { ink: '#8f827e', w: 3 }) +
    oval(-9, stir ? -26 : -21, 8, stir ? 10 : 8, { fill: EAR, w: 3.5 }) +
    oval(-23, -11, 15, 11, { fill: FACE, w: 4 }) +
    oval(-29, -21, 8, 7.5, { fill: EAR, w: 3.5 }) +
    (stir ? oval(-24, -13, 3.2, 4, { fill: INK, w: 0 }) : path('M-28 -13q4 4 8 0', { w: 2.6 })) +
    oval(-37, -9, 3.2, 2.6, { fill: NOSE, w: 0 }) +
    path('M-33 -5l-9 3M-31 -4l-4 6', { w: 1.8 }) +
    // It breathes out in small round puffs, since a letter in the air would want reading.
    (breath > 0.45
      ? oval(-48, -20 - breath * 8, 2 + breath * 2.5, 2 + breath * 2.5, {
          ink: '#8f7f92',
          w: 2.4,
        }) +
        oval(-55, -31 - breath * 11, 1.5 + breath * 3.5, 1.5 + breath * 3.5, {
          ink: '#8f7f92',
          w: 2.4,
        })
      : '')
  )
}
/** Off at a run, to the right, with a crumb in its mouth. `t` goes on as it does. */
export function running(t: number): string {
  const a = Math.sin(t * 40)
  return move(
    0,
    -Math.abs(a) * 5,
    path(`M-24 -10Q-44 ${s1(-14 + a * 6)} -54 ${s1(-24 - a * 6)}`, { ink: INK, w: 8 }) +
      path(`M-24 -10Q-44 ${s1(-14 + a * 6)} -54 ${s1(-24 - a * 6)}`, { ink: EAR, w: 3.6 }) +
      path(
        `M-16 -5L${s1(-16 + a * 12)} 2M-8 -5L${s1(-8 - a * 12)} 2M10 -5L${s1(10 + a * 12)} 2M17 -5L${s1(17 - a * 12)} 2`,
        { w: 5 },
      ) +
      path('M-28 -6Q-30 -30 -2 -29T27 -5Z', { fill: FUR, w: 4 }) +
      oval(8, -33, 9, 9, { fill: EAR, w: 3.5 }) +
      oval(24, -20, 16, 12, { fill: FACE, w: 4 }) +
      oval(16, -33, 9, 9, { fill: EAR, w: 3.5 }) +
      oval(28, -23, 3, 4, { fill: INK, w: 0 }) +
      crumb(41, -11, a * 14) +
      oval(39, -20, 3, 2.6, { fill: NOSE, w: 0 }),
  )
}
/** Sitting up to us with a crumb in its paws, on y = 0, about 56 tall. `t` has it hop. */
export function sitting(t: number, glad: boolean): string {
  const hop = glad ? Math.abs(Math.sin(t * Math.PI * 4)) * 12 : 0
  return move(
    0,
    -hop,
    path('M14 -6Q36 2 34 -14', { ink: INK, w: 8 }) +
      path('M14 -6Q36 2 34 -14', { ink: EAR, w: 3.6 }) +
      path('M-18 0Q-22 -30 0 -32T18 0Z', { fill: FUR, w: 4 }) +
      path('M-10 -1Q-9 -17 0 -18T10 -1Z', { fill: '#ded4d0', w: 0 }) +
      head(0, -38, 0, 0, glad) +
      crumb(0, -15, 8) +
      path('M-13 -20Q-13 -11 -7 -13M13 -20Q13 -11 7 -13', { w: 5 }),
  )
}
/** A mouse's head to us, looking (`lx`, `ly`) of the way to one side. */
function head(x: number, y: number, lx: number, ly: number, glad = false): string {
  return move(
    x,
    y,
    oval(-15, -11, 10, 10, { fill: EAR, w: 3.5 }) +
      oval(15, -11, 10, 10, { fill: EAR, w: 3.5 }) +
      oval(0, 0, 18, 15, { fill: FACE, w: 4 }) +
      (glad
        ? path('M-11 -2q4 -7 8 0M3 -2q4 -7 8 0', { w: 3 })
        : [-7, 7]
            .map(
              (e) =>
                oval(e, -2, 4.6, 5.4, { fill: '#fff', w: 2 }) +
                oval(e + lx * 1.8, -1.5 + ly * 2, 2.5, 3.2, { fill: INK, w: 0 }),
            )
            .join('')) +
      oval(0, 6, 3.4, 2.6, { fill: NOSE, w: 0 }) +
      path('M-12 5l-11 -2M-12 8l-10 3M12 5l11 -2M12 8l10 3', { w: 1.8 }),
  )
}
/** Looking out over an edge at y = 0, `out` of the way up. The edge is drawn over it, and then its paws (`paws`). */
export const looksOut = (out: number, lx: number, ly: number): string =>
  move(0, 26 - out * 38, head(0, 0, lx, ly))
export const paws = (out: number): string =>
  out > 0.6
    ? oval(-11, 0, 5, 4.5, { fill: EAR, w: 3 }) + oval(11, 0, 5, 4.5, { fill: EAR, w: 3 })
    : ''
