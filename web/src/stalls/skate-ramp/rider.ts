// Who rides at Skate Ramp (specs/stalls/w04-skate-ramp.md SK-01, §3): an animal with a helmet on a skateboard, the hen that lives in
// the hay, and the gull on the roof, as SVG text.
import type { Effect } from '../../sound/clips.ts'
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { at, critter, head, type Beast, type Mood } from '../festival-planner/critter.ts'
import { n } from '../rope-and-tailor/ink.ts'

export interface Who {
  readonly beast: Beast
  /** The sound of its own. */
  readonly voice: Effect
  readonly helmet: readonly [fill: string, edge: string]
  readonly shirt: string
  readonly board: string
  /** Its feet. */
  readonly shoe: string
}
export const RIDERS: readonly Who[] = [
  {
    beast: 'dog',
    voice: 'sneeze',
    helmet: ['#e4573d', '#8c2413'],
    shirt: '#4b8fdc',
    board: '#ffd23f',
    shoe: '#e2a65c',
  },
  {
    beast: 'cat',
    voice: 'meow',
    helmet: ['#8d63c9', '#4f2f88'],
    shirt: '#2f9c93',
    board: '#f27fa0',
    shoe: '#fff0d8',
  },
  {
    beast: 'frog',
    voice: 'ribbit',
    helmet: ['#fbc231', '#8f6204'],
    shirt: '#e4573d',
    board: '#4fa9d0',
    shoe: '#7cc458',
  },
  {
    beast: 'pig',
    voice: 'hiccup',
    helmet: ['#2f9c93', '#125e57'],
    shirt: '#fbc231',
    board: '#8d63c9',
    shoe: '#f0879b',
  },
  {
    beast: 'goat',
    voice: 'bleat',
    helmet: ['#4b8fdc', '#1d4f91'],
    shirt: '#e8628f',
    board: '#5da05a',
    shoe: '#7d6a62',
  },
  {
    beast: 'mouse',
    voice: 'squeak',
    helmet: ['#f27fa0', '#99304f'],
    shirt: '#5da05a',
    board: '#f5943a',
    shoe: '#f2a3ae',
  },
  {
    beast: 'sheep',
    voice: 'baa',
    helmet: ['#5da05a', '#2b5c29'],
    shirt: '#8d63c9',
    board: '#e4573d',
    shoe: '#6b5a62',
  },
  {
    beast: 'tortoise',
    voice: 'yawn',
    helmet: ['#f5943a', '#8f4a08'],
    shirt: '#4fa9d0',
    board: '#fbc231',
    shoe: '#a9c76a',
  },
]
/** How high one is on its board, in its own units. */
export const HIGH = 132
/** How far the feet are over the ground there. */
const UP = 17

/** A skateboard, its wheels on 0, 0. */
export function board(fill: string, turn = 0): string {
  const wheel = (x: number): string =>
    oval(x, -6, 6, 6, { fill: '#fffdf4', w: 3 }) +
    path(`M${n(x)} -6l${n(4 * Math.cos(turn))} ${n(4 * Math.sin(turn))}`, { w: 2.2 })
  return (
    wheel(-20) +
    wheel(20) +
    path('M-44 -22Q-36 -12 -26 -11H26Q36 -12 44 -22L47 -18Q40 -6 27 -5H-27Q-40 -6 -47 -18Z', {
      fill,
      w: 3.4,
    })
  )
}
/** Round the top of a head whose middle is 0, 0. */
function helmet(b: Beast, [fill, edge]: Who['helmet']): string {
  const y = b === 'frog' ? -16 : b === 'sheep' ? -9 : -6
  return (
    (b === 'frog' ? '' : path('M-25 2Q-20 24 0 27Q20 24 25 2', { ink: INK, w: 2.4 })) +
    path(
      `M-30 ${n(y - 5)}Q-31 ${n(y - 36)} 0 ${n(y - 36)}T30 ${n(y - 5)}Q0 ${n(y - 17)} -30 ${n(y - 5)}Z`,
      { fill, ink: edge, w: 3.6 },
    ) +
    path(
      `M-11 ${n(y - 30)}Q-15 ${n(y - 22)} -14 ${n(y - 15)}M0 ${n(y - 32)}V${n(y - 16)}M11 ${n(y - 30)}Q15 ${n(y - 22)} 14 ${n(y - 15)}`,
      { ink: edge, w: 3.4 },
    )
  )
}
export interface Ride {
  readonly mood?: Mood
  readonly arms?: readonly [number, number]
  /** The feet off the board. */
  readonly feet?: readonly [number, number]
  readonly open?: number
  /** How far the wheels have turned. */
  readonly roll?: number
  /** Sitting on the ground, and the board somewhere else. */
  readonly sit?: boolean
  readonly tilt?: number
}
/** A rider, the wheels on 0, 0, going to the right. */
export function rider(who: Who, r: Ride = {}): string {
  const body = critter(who.beast, {
    mood: r.mood ?? 'calm',
    arms: r.arms ?? [66, 58],
    feet: r.sit ? [15, 15] : (r.feet ?? [0, 0]),
    open: r.open ?? 0,
    tilt: r.tilt ?? 0,
    shirt: who.shirt,
    hat: helmet(who.beast, who.helmet),
  })
  // Its feet are out in front of it.
  if (r.sit)
    return (
      at(0, 13, body) +
      [-1, 1]
        .map(
          (s) =>
            oval(s * 17, -6, 11, 9.5, { fill: who.shoe, w: 3.4 }) +
            path(`M${n(s * 17 - 4)} -10v4M${n(s * 17 + 4)} -10v4`, { w: 2.2 }),
        )
        .join('')
    )
  return board(who.board, r.roll) + at(0, -UP, body)
}
/** Two feet that stick out of the hay, and the board on them, to the left of 0, 0. `t` kicks them. */
export function stuck(who: Who, t: number): string {
  const kick = Math.sin(t * 20) * 9 * (1 - t)
  return at(-76, -4, rider(who, { arms: [150, 150], feet: [6, 0] }), 1, 92 + kick)
}
/** A hen that looks out of the hay, her neck at 0, 0. `up` from 0 to 1. */
export const hen = (up: number): string =>
  up <= 0
    ? ''
    : at(
        0,
        -8 - up * 20,
        path('M-15 12Q-20 46 -18 60H18Q20 46 15 12Z', { fill: '#fff4df', w: 3.6 }) +
          head('hen', 'wide'),
        0.82,
      )

/** The gull on the roof, asleep, its feet on 0, 0. */
export const asleep = (): string =>
  path('M-5 -5V0M7 -5V0', { ink: '#e08a2e', w: 4 }) +
  path('M-34 -16L-48 -12L-36 -6Z', { fill: '#8f9db1', w: 3.4 }) +
  path('M-38 -14Q-28 -38 2 -36Q28 -36 26 -18Q22 -3 -8 -4Q-30 -4 -38 -14Z', {
    fill: '#fffdf8',
    w: 3.8,
  }) +
  path('M-36 -15Q-16 -32 10 -25Q6 -8 -14 -9Q-28 -9 -36 -15Z', { fill: '#aebbcc', w: 3.4 }) +
  oval(20, -36, 15, 14, { fill: '#fffdf8', w: 3.8 }) +
  path('M15 -37q5 4 10 0', { w: 2.8 }) +
  path('M32 -37L46 -31L31 -29Z', { fill: '#ffb23d', w: 3 })
/** The same one in the air. */
export const flying = (flap: number): string =>
  path(`M-8 -24Q-24 ${n(-40 - flap * 24)} -46 ${n(-34 - flap * 34)}Q-34 -14 -12 -12Z`, {
    fill: '#aebbcc',
    w: 3.6,
  }) +
  path('M-36 -14L-50 -12L-36 -5Z', { fill: '#8f9db1', w: 3.4 }) +
  path('M-38 -12Q-26 -32 2 -32Q26 -32 24 -18Q18 -4 -10 -4Q-30 -4 -38 -12Z', {
    fill: '#fffdf8',
    w: 3.8,
  }) +
  oval(24, -32, 14, 13, { fill: '#fffdf8', w: 3.8 }) +
  oval(28, -34, 3, 4, { fill: INK, w: 0 }) +
  path('M36 -36L54 -38L37 -29Z', { fill: '#ffb23d', w: 3 }) +
  path('M36 -28L48 -24L35 -24Z', { fill: '#f0952f', w: 2.6 }) +
  path(`M4 -26Q0 ${n(-48 - flap * 24)} -18 ${n(-54 - flap * 34)}Q-22 -28 -8 -16Z`, {
    fill: '#cbd5e0',
    w: 3.6,
  })
/** Three small stars round a helmet. */
export const dizzy = (t: number): string =>
  [0, 1, 2]
    .map((i) => {
      const a = t * 7 + (i * Math.PI * 2) / 3
      return at(
        Math.cos(a) * 36,
        -126 + Math.sin(a) * 9,
        path('M0 -8L2.4 -2.6L8 -2L3.8 1.8L5 7.6L0 4.6L-5 7.6L-3.8 1.8L-8 -2L-2.4 -2.6Z', {
          fill: '#ffd23f',
          ink: '#8f6204',
          w: 2.2,
        }),
      )
    })
    .join('')
/** A puff of straw. */
export const straw = (t: number, k: number): string =>
  t <= 0 || t >= 1
    ? ''
    : Array.from({ length: 14 }, (_, i) => {
        const a = Math.PI * (0.55 + ((i * 29) % 90) / 90)
        const d = (18 + ((i * 17) % 40)) * k * Math.sqrt(t) * 1.6
        const [x, y] = [Math.cos(a) * d, -Math.sin(a) * d + t * t * 20 * k]
        return `<g opacity="${(1 - t).toFixed(2)}">${at(x, y, box(-7 * k, -1.6 * k, 14 * k, 3.2 * k, 1, { fill: '#f6d667', ink: '#a87a1c', w: 1.4 }), 1, i * 47 + t * 200)}</g>`
      }).join('')
