// The landmarks of Radhanath's field (specs/stalls/w04-surveyors-tent.md SV-01, SV-20): each stands on a round plate with a rim in the
// color of its string. Drawn for a plate 30 in radius, its middle at 0, 0.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { at, name, n } from './pen.ts'
import type { Kind } from './rounds.ts'

export const TITLE: Readonly<Record<Kind, string>> = {
  oak: 'Oak',
  well: 'Well',
  mill: 'Mill',
  pine: 'Pine',
  tower: 'Tower',
  hive: 'Hive',
  rock: 'Rock',
  bell: 'Bell',
}
const W = 2.6
const ART: Readonly<Record<Kind, string>> = {
  oak:
    path('M-4.5 -2L-7 14H7L4.5 -2Z', { fill: '#a06a3c', ink: '#4c2a10', w: W }) +
    path(
      'M-13 2Q-23 1 -21 -8Q-22 -17 -12 -17Q-8 -27 1 -25Q11 -27 13 -18Q23 -17 21 -7Q23 2 12 2Q7 6 0 3Q-7 6 -13 2Z',
      { fill: '#5fb04f', ink: '#1f5220', w: W },
    ) +
    path('M-13 -11Q-10 -19 -2 -19', { ink: '#a5de86', w: 3 }) +
    oval(9, -8, 2.6, 3.2, { fill: '#c98a3c', ink: '#4c2a10', w: 1.6 }) +
    oval(-7, -3, 2.6, 3.2, { fill: '#c98a3c', ink: '#4c2a10', w: 1.6 }),
  well:
    path('M-12 2V-12M12 2V-12', { ink: '#4c2a10', w: 6 }) +
    path('M-12 2V-12M12 2V-12', { ink: '#b97a43', w: 2.6 }) +
    path('M0 -13V-5', { ink: INK, w: 2 }) +
    path('M-5 -6H5L3.6 2H-3.6Z', { fill: '#c98a4b', ink: '#4c2a10', w: 2.2 }) +
    path('M-21 -10L0 -26L21 -10Z', { fill: '#e4573d', ink: '#6b1c10', w: W }) +
    path('M-12 -12.5L0 -21.5', { ink: '#ff9c83', w: 2.6 }) +
    path('M-17 0H17L15 14H-15Z', { fill: '#cfd3da', ink: '#3f4450', w: W }) +
    path('M-16 7H16M-6 0V7M6 0V7M0 7V14M-10 7V14M10 7V14', { ink: '#868d9a', w: 1.7 }),
  mill:
    path('M-8 -12H8L13 14H-13Z', { fill: '#fffaf0', ink: '#5b4a3a', w: W }) +
    path('M-9 -11Q0 -22 9 -11Z', { fill: '#4fa9d0', ink: '#1d4d66', w: W }) +
    path('M-4 14V6Q0 2 4 6V14Z', { fill: '#a8672f', ink: '#4c2a10', w: 2 }) +
    [45, 135, 225, 315]
      .map((a) =>
        at(
          0,
          -11,
          path('M0 0V-19', { ink: INK, w: 2.6 }) +
            box(0, -19, 6.4, 13.5, 1.4, { fill: '#ffd766', ink: '#7a5206', w: 2 }) +
            path('M0 -12.4H6', { ink: '#7a5206', w: 1.4 }),
          1,
          a,
        ),
      )
      .join('') +
    oval(0, -11, 2.8, 2.8, { fill: '#e4573d', w: 2 }),
  pine:
    box(-3.6, 4, 7.2, 11, 1, { fill: '#a06a3c', ink: '#4c2a10', w: W }) +
    path('M0 -6L17 9Q0 13 -17 9Z', { fill: '#2f8f6b', ink: '#0f4634', w: W }) +
    path('M0 -16L14 -1Q0 3 -14 -1Z', { fill: '#3aa57c', ink: '#0f4634', w: W }) +
    path('M0 -27L11 -11Q0 -7 -11 -11Z', { fill: '#4dbb90', ink: '#0f4634', w: W }) +
    path('M-5 -14L-1 -20M-7 -4L-3 -8', { ink: '#a4e6c8', w: 2.2 }),
  tower:
    path('M-10 -10H10V14H-10Z', { fill: '#e7c48c', ink: '#5e3413', w: W }) +
    path('M-14 -10V-23H-8V-18H-3V-23H3V-18H8V-23H14V-10Z', {
      fill: '#f0d3a2',
      ink: '#5e3413',
      w: W,
    }) +
    path('M-4 14V5Q0 0 4 5V14Z', { fill: '#8a5426', ink: '#4c2a10', w: 2 }) +
    path('M-7 -4H-3M3 -5H7M4 1H8M-8 3H-5', { ink: '#b98d4e', w: 2 }) +
    oval(0, -6, 2.3, 3, { fill: '#5b4a3a', w: 0 }),
  hive:
    path('M-16 12Q-18 -24 0 -25Q18 -24 16 12Z', { fill: '#f6c445', ink: '#7a4b04', w: W }) +
    path('M-15.4 2Q0 7 15.4 2M-14.6 -8Q0 -3 14.6 -8M-10.6 -17Q0 -13 10.6 -17', {
      ink: '#c98a1a',
      w: 2.6,
    }) +
    path('M-4 12V7Q0 3 4 7V12Z', { fill: '#5b3a10', w: 0 }) +
    path('M-20 13H20', { ink: '#7a4b04', w: 4.4 }) +
    at(
      20,
      -17,
      oval(-1, -4, 3, 3.6, { fill: '#fff', w: 1.4 }) +
        oval(0, 0, 5, 3.6, { fill: '#ffd23f', w: 1.8 }) +
        path('M-1 -3V3M2 -3V3', { w: 1.6 }),
      1,
      -14,
    ),
  rock:
    path('M-21 13Q-24 0 -15 -6Q-13 -18 -2 -19Q9 -23 14 -11Q23 -6 21 13Z', {
      fill: '#b3b8c4',
      ink: '#3c4150',
      w: W,
    }) +
    path('M-13 -2Q-9 -13 0 -14', { ink: '#dfe3ea', w: 3.4 }) +
    path('M8 -9L4 -2L9 4M-8 5L-3 7', { ink: '#7b8294', w: 2.2 }) +
    path('M-21 13Q-20 6 -14 8Q-11 4 -6 9Q-2 7 0 13Z', { fill: '#6fbf4a', ink: '#2c5f1e', w: 1.8 }),
  bell:
    path('M-16 14V-20M16 14V-20', { ink: '#4c2a10', w: 6.4 }) +
    path('M-16 14V-20M16 14V-20', { ink: '#b97a43', w: 2.8 }) +
    path('M-21 -19Q0 -28 21 -19', { ink: '#4c2a10', w: 7 }) +
    path('M-21 -19Q0 -28 21 -19', { ink: '#b97a43', w: 3.2 }) +
    oval(0, 7, 3.4, 3.4, { fill: '#8a5a06', w: 2 }) +
    path('M-10 6Q-7 0 -7 -8Q-6 -17 0 -17Q6 -17 7 -8Q7 0 10 6Z', {
      fill: '#ffc93c',
      ink: '#7a4b04',
      w: W,
    }) +
    path('M-3.4 -3Q-3.4 -11 0 -13', { ink: '#fff0b8', w: 2.6 }),
}
/** Without its plate, as it stands on the card: about 40 wide, its middle at 0, 0. */
export const icon = (kind: Kind, x: number, y: number, k: number): string =>
  at(x, y + 6 * k, ART[kind], k)
/** On its plate, `r` in radius, with its name. `dial`: how big the compass round it is, or 0. In a small one the numbers need the room, and the card's row has its name (SV-30). */
export function landmark(
  kind: Kind,
  x: number,
  y: number,
  mark: number,
  rim: string,
  dial: number,
  size: number,
): string {
  const tight = dial > 0 && dial < 48 + TITLE[kind].length * 2.8
  // Just room for it: a little smaller, so that it keeps clear of 120 and 240.
  const close = dial > 0 && dial < 66
  const r = dial > 0 && dial < 76 ? Math.min(mark, dial * 0.38) : mark
  return (
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${dial ? '#fffdf0' : '#fbf6e6'}" stroke="${INK}" stroke-width="6.4"/>` +
    `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="none" stroke="${rim}" stroke-width="3.4"/>` +
    at(x, y - r * 0.06, ART[kind], (r / 30) * 0.86) +
    (tight ? '' : name(x, y + r * 0.78, close ? Math.min(13, size) : size, TITLE[kind]))
  )
}
