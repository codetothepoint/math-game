// Who else comes to Garden Plots (specs/stalls/w04-garden-plots.md §3): moles in small hats, and bees.
import { INK, oval, path } from '../../town-games/draw.ts'

const n1 = (v: number): string => String(Math.round(v * 10) / 10)

const HATS: readonly string[] = [
  // A top hat.
  path('M-9 -12V-27H9V-12Z', { fill: '#3b3350', ink: '#17121f', w: 2.6 }) +
    path('M-9 -17H9', { ink: '#e4573d', w: 4 }) +
    path('M-15 -12H15', { ink: '#17121f', w: 5 }),
  // A lamp for the dark.
  path('M-13 -11Q-13 -25 0 -25Q13 -25 13 -11Z', { fill: '#ffc93c', ink: '#7a4d00', w: 2.6 }) +
    path('M-15 -11H15', { ink: '#7a4d00', w: 4.4 }) +
    oval(0, -17, 5, 5, { fill: '#fffbe0', ink: '#7a4d00', w: 2.4 }),
  // A bowler.
  path('M-11 -12Q-12 -25 0 -25Q12 -25 11 -12Z', { fill: '#4f8fd6', ink: '#173c6b', w: 2.6 }) +
    path('M-15 -11Q0 -7 15 -11', { ink: '#173c6b', w: 4.4 }),
  // For a party.
  path('M-9 -11L1 -33L10 -11Z', { fill: '#ff7fa6', ink: '#8c1f43', w: 2.6 }) +
    path('M-5 -17L6 -20', { ink: '#fff3da', w: 3 }) +
    oval(1, -33, 3.6, 3.6, { fill: '#ffd23f', ink: '#8c1f43', w: 2 }),
  // For the sun.
  path('M-9 -13Q-8 -24 0 -24Q8 -24 9 -13Z', { fill: '#f7d98a', ink: '#80540a', w: 2.6 }) +
    path('M-18 -10Q0 -16 18 -10Q0 -5 -18 -10Z', { fill: '#f7d98a', ink: '#80540a', w: 2.6 }) +
    path('M-9 -14Q0 -17 9 -14', { ink: '#c8452f', w: 3 }),
]
/**
 * A mole in a hole whose middle is 0, 0 and which is about 40 wide. `up` is how far out it is; `tip` lifts its hat.
 */
export function mole(i: number, up: number, tip = 0): string {
  const hole = oval(0, 6, 18, 11, { fill: '#38200f', ink: '#23130a', w: 2.6 })
  if (up <= 0) return hole
  const y = (1 - up) * 24
  const top = y - 14
  // What is under the rim of its hole isn't seen, so it isn't drawn.
  const face =
    up < 0.55
      ? ''
      : (i % 3 === 1
          ? path('M-8.4 -1.6q2 -2 4 0M4.4 -1.6q2 -2 4 0', { w: 2.2 })
          : oval(-6.2, -2, 1.9, 2.3, { fill: INK, w: 0 }) +
            oval(6.2, -2, 1.9, 2.3, { fill: INK, w: 0 })) +
        (up < 0.8
          ? ''
          : oval(0, 4.4, 7.4, 5.6, { fill: '#cbb8cf', ink: '#2f2338', w: 2 }) +
            path('M-2.4 7q2.4 1.8 4.8 0', { w: 1.6 })) +
        oval(0, 1.6, 3.7, 2.9, { fill: '#ff8fa6', ink: '#7a2a40', w: 1.8 })
  const body = Math.min(12, top + 14)
  const paw = (x: number): string =>
    path(`M${String(x - 5)} 10q0 -5 5 -5t5 5v2.4h-10Z`, { fill: '#f3b9a8', ink: '#5e2f2a', w: 2 })
  return (
    hole +
    (top < 10
      ? path(
          `M-14 12V${n1(body)}Q-14 ${n1(top)} 0 ${n1(top)}Q14 ${n1(top)} 14 ${n1(body)}V12Q0 17 -14 12Z`,
          { fill: '#7d6b86', ink: '#2f2338', w: 2.8 },
        ) +
        `<g transform="translate(0 ${n1(y)})">${face}</g>` +
        (up > 0.8 ? path('M-9 -4Q-8 -9 -3 -10.5', { ink: '#a594b0', w: 2.6 }) : '')
      : '') +
    `<g transform="translate(${n1(tip * 6)} ${n1(y - tip * 9)}) rotate(${n1(tip * 22 + ((i * 37) % 13) - 6)})">${HATS[i % 5] ?? ''}</g>` +
    path('M-18 7.4Q-17 17 0 17Q17 17 18 7.4Q10 12.6 0 12.6Q-10 12.6 -18 7.4Z', {
      fill: '#9a6238',
      ink: '#4a2812',
      w: 2.6,
    }) +
    (up > 0.6 ? paw(-11) + paw(11) : '')
  )
}
/** A bee, facing right. `flap` is any number that goes on. */
export const bee = (flap: number): string =>
  `<g opacity=".85">${oval(-2, -10 + Math.sin(flap) * 1.6, 5, 7.4, { fill: '#e8f7ff', ink: '#5b88a3', w: 2 })}${oval(5, -10 - Math.sin(flap) * 1.6, 4.6, 7, { fill: '#e8f7ff', ink: '#5b88a3', w: 2 })}</g>` +
  oval(0, 0, 11, 7.6, { fill: '#ffcf33', w: 2.6 }) +
  path('M-3.4 -7V7M2.2 -7V7', { w: 3.2 }) +
  oval(7.4, -1.4, 1.5, 1.9, { fill: INK, w: 0 }) +
  path('M9 -6q1 -5 5 -5M-11 0h-4', { w: 2 })
