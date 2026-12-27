// The trucks of specs/stalls/w04-weigh-station.md, the ducks in the puddles and what flies about when one goes in. A truck
// faces right with the middle of its wheels on 0, 0, and is 84 long and about 70 high.
import { INK, oval, path } from '../../town-games/draw.ts'

export interface Paint {
  /** What the screen reader and the mark on the door go by. */
  readonly body: string
  readonly dark: string
  readonly light: string
}
/** WS-02: the round's trucks, in order. Each has a mark on its door as well, for whoever doesn't see the colours. */
export const PAINT: readonly Paint[] = [
  { body: '#e4573d', dark: '#a8341f', light: '#ffa48c' },
  { body: '#fbc231', dark: '#c98706', light: '#ffe695' },
  { body: '#4b8fdc', dark: '#2a62a6', light: '#a9d0fb' },
]
const paint = (i: number): Paint => PAINT[i] ?? { body: '#fff', dark: '#888', light: '#fff' }
const n = (v: number): string => String(Math.round(v * 10) / 10)
const at = (x: number, y: number, inner: string, more = ''): string =>
  `<g transform="translate(${n(x)} ${n(y)})${more}">${inner}</g>`

const mark = (i: number, x: number, y: number, r: number): string =>
  at(
    x,
    y,
    [
      oval(0, 0, r, r, { fill: '#fff', w: 0 }),
      path(`M0 ${n(-r * 1.15)}L${n(r * 1.1)} ${n(r * 0.85)}H${n(-r * 1.1)}Z`, {
        fill: '#fff',
        w: 0,
      }),
      path(`M${n(-r * 0.9)} ${n(-r * 0.9)}h${n(r * 1.8)}v${n(r * 1.8)}h${n(-r * 1.8)}Z`, {
        fill: '#fff',
        w: 0,
      }),
    ][i] ?? '',
  )

const wheel = (x: number, turn: number, r = 10): string =>
  oval(x, -r, r, r, { fill: '#3a3644', w: 3.4 }) +
  oval(x, -r, r * 0.45, r * 0.45, { fill: '#cfd3dc', w: 0 }) +
  path(`M${n(x - r * 0.62)} ${n(-r)}h${n(r * 1.24)}`, {
    ink: '#8b8f9d',
    w: 2,
    more: `transform="rotate(${n(turn)} ${n(x)} ${n(-r)})"`,
  })

export type Mood = 'calm' | 'worried' | 'glad'
const eyes = (x: number, y: number, gap: number, mood: Mood): string =>
  [-1, 1]
    .map((s) =>
      mood === 'glad'
        ? path(`M${n(x + s * gap - 2.6)} ${n(y + 1)}q2.6 -4.4 5.2 0`, { w: 2 })
        : mood === 'worried'
          ? oval(x + s * gap, y, 3.2, 3.8, { fill: '#fff', w: 1.6 }) +
            oval(x + s * gap, y + 0.8, 1.4, 1.7, { fill: INK, w: 0 })
          : oval(x + s * gap, y, 1.9, 2.4, { fill: INK, w: 0 }),
    )
    .join('')
/** Whoever drives it, as a head with its middle at x, y: a pig, a bear and a frog. */
export function driver(i: number, x: number, y: number, mood: Mood): string {
  const mouth = (d: number): string =>
    path(mood === 'worried' ? `M-2.4 ${n(d + 1.6)}q2.4 -3 4.8 0` : `M-2.8 ${n(d)}q2.8 3 5.6 0`, {
      w: 1.8,
    })
  const head = [
    path('M-9 -5L-8 -13L-2 -8ZM9 -5L8 -13L2 -8Z', { fill: '#f08fa0', w: 2.2 }) +
      oval(0, 0, 10.5, 9.6, { fill: '#fbb4bf', w: 2.4 }) +
      eyes(0, -2.4, 4.6, mood) +
      oval(0, 2.6, 4, 2.8, { fill: '#f08fa0', w: 1.8 }) +
      oval(-1.4, 2.6, 0.7, 1, { fill: INK, w: 0 }) +
      oval(1.4, 2.6, 0.7, 1, { fill: INK, w: 0 }),
    oval(-8, -7.6, 4, 4, { fill: '#a06a3c', w: 2.2 }) +
      oval(8, -7.6, 4, 4, { fill: '#a06a3c', w: 2.2 }) +
      oval(0, 0, 10.5, 9.8, { fill: '#b57c49', w: 2.4 }) +
      oval(0, 3.6, 5, 4, { fill: '#efd3aa', w: 0 }) +
      eyes(0, -2.4, 4.4, mood) +
      oval(0, 1.6, 1.9, 1.4, { fill: INK, w: 0 }) +
      mouth(4.4),
    oval(-5.6, -8, 4.4, 4.4, { fill: '#7cc46a', w: 2.2 }) +
      oval(5.6, -8, 4.4, 4.4, { fill: '#7cc46a', w: 2.2 }) +
      oval(0, 0, 11, 8.8, { fill: '#8fd37b', w: 2.4 }) +
      oval(-5.6, -8, 2.8, 3, { fill: '#fff', w: 0 }) +
      oval(5.6, -8, 2.8, 3, { fill: '#fff', w: 0 }) +
      eyes(0, -8, 5.6, mood === 'worried' ? 'calm' : mood) +
      mouth(1.4),
  ][i]
  return at(x, y, head ?? '')
}
/** Who drives every tow truck: a dog, with a cap of the truck's colour. */
const dog = (i: number, x: number, y: number, mood: Mood): string =>
  at(
    x,
    y,
    oval(-9.4, 0.6, 3.4, 6.4, { fill: '#8a5a34', w: 2.2 }) +
      oval(9.4, 0.6, 3.4, 6.4, { fill: '#8a5a34', w: 2.2 }) +
      oval(0, 0, 9.4, 9, { fill: '#f0d2a4', w: 2.4 }) +
      eyes(0, -1, 4, mood) +
      oval(0, 2.6, 2.1, 1.6, { fill: INK, w: 0 }) +
      path(mood === 'glad' ? 'M-3.4 4.6q3.4 4 6.8 0' : 'M-2.4 5.4q2.4 1.4 4.8 0', { w: 1.8 }) +
      path('M-9 -4.4Q-8 -12 0 -12T9 -4.4Q14 -4 14.6 -2.2Q4 -6.4 -9 -4.4Z', {
        fill: paint(i).body,
        w: 2.2,
      }),
  )

/** What turns, on its own: it is most of what changes while a truck is on its way. `turn` is in degrees. */
export const axles = (turn = 0): string => wheel(-26, turn) + wheel(26, turn)
/** A loaded truck: too many crates, and somebody at the wheel. */
export function truckBody(i: number, mood: Mood = 'worried', empty = false): string {
  const c = paint(i)
  const crate = (x: number, y: number, s: number): string =>
    path(`M${n(x)} ${n(y)}h${n(s)}v${n(-s)}h${n(-s)}Z`, {
      fill: '#e2ac6c',
      ink: '#7a4522',
      w: 2.6,
    }) +
    path(`M${n(x + 3)} ${n(y - s * 0.36)}h${n(s - 6)}M${n(x + 3)} ${n(y - s * 0.66)}h${n(s - 6)}`, {
      ink: '#b27a42',
      w: 1.8,
    })
  return (
    crate(-37, -23, 16) +
    crate(-20.5, -23, 16) +
    crate(-4, -23, 13) +
    crate(-32, -39, 15) +
    crate(-16.5, -39, 14) +
    crate(-26, -54, 12) +
    path('M-42 -31V-12H44', { w: 3.4 }) +
    path('M-42 -31V-14H8V-24H-37V-31Z', { fill: c.dark, w: 3 }) +
    // The cab.
    path('M6 -12V-50Q6 -55 11 -55H26Q31 -55 33 -50L38 -33Q43 -32 43 -26V-12Z', {
      fill: c.body,
      w: 3.4,
    }) +
    path('M11 -33V-46Q11 -50 15 -50H25Q28 -50 29 -47L33 -33Z', { fill: '#d5f0fb', w: 2.6 }) +
    (empty ? '' : driver(i, 21, -37, mood)) +
    path('M6 -33H38V-30H6Z', { fill: c.body, w: 0 }) +
    path('M8 -28H36', { ink: c.light, w: 2.6 }) +
    mark(i, 14, -21.6, 4) +
    oval(41, -23, 2.6, 3.4, { fill: '#fff6c8', w: 2 }) +
    path('M-42 -11H45', { w: 4.4, ink: '#4a4656' })
  )
}
export const truck = (i: number, mood?: Mood): string => truckBody(i, mood) + axles()
/** Where a tow truck's rope hangs from, on its own drawing. */
export const BOOM = [-39, -62] as const
/** A tow truck's rope, with its hook at hx, hy on the truck's own drawing. It hangs behind the rest. */
export const rope = (hx = -39, hy = -34): string =>
  path(`M${n(BOOM[0])} ${n(BOOM[1])}L${n(hx)} ${n(hy - 7)}`, { ink: '#4a4656', w: 2.6 }) +
  path(`M${n(hx)} ${n(hy - 7)}v3.4q5.4 .6 4.8 5.2q-1.4 4.6 -5.6 3.6q-3.6 -1.2 -3.4 -4.6`, {
    ink: INK,
    w: 5,
  }) +
  path(`M${n(hx)} ${n(hy - 7)}v3.4q5.4 .6 4.8 5.2q-1.4 4.6 -5.6 3.6q-3.6 -1.2 -3.4 -4.6`, {
    ink: '#dfe3ea',
    w: 2,
  })
/** A tow truck, but for its rope and its wheels. */
export function towBody(i: number, mood: Mood = 'calm'): string {
  const c = paint(i)
  return (
    path(`M-2 -20L${n(BOOM[0])} ${n(BOOM[1])}M-20 -20L-12 -34`, { ink: INK, w: 8.6 }) +
    path(`M-2 -20L${n(BOOM[0])} ${n(BOOM[1])}M-20 -20L-12 -34`, { ink: '#f3f0e6', w: 3.8 }) +
    oval(BOOM[0], BOOM[1], 4.4, 4.4, { fill: '#f3f0e6', w: 2.8 }) +
    path('M-42 -24H8V-12H-42Z', { fill: c.dark, w: 3.2 }) +
    path('M-38 -21L-32 -15M-28 -21L-22 -15M-18 -21L-12 -15M-8 -21L-2 -15', {
      ink: c.light,
      w: 3,
    }) +
    path('M16 -56h10v-5q0 -4 -5 -4t-5 4Z', { fill: '#ff9a3d', w: 2.6 }) +
    path('M4 -12V-51Q4 -56 9 -56H27Q32 -56 34 -51L38 -34Q43 -33 43 -26V-12Z', {
      fill: c.body,
      w: 3.4,
    }) +
    path('M9 -33V-47Q9 -51 13 -51H26Q29 -51 30 -48L34 -33Z', { fill: '#d5f0fb', w: 2.6 }) +
    dog(i, 21, -37, mood) +
    path('M4 -33H38V-30H4Z', { fill: c.body, w: 0 }) +
    path('M7 -28H36', { ink: c.light, w: 2.6 }) +
    mark(i, 14, -21.6, 4) +
    oval(41, -23, 2.6, 3.4, { fill: '#fff6c8', w: 2 }) +
    path('M-42 -11H45', { w: 4.4, ink: '#4a4656' })
  )
}
export const tow = (i: number): string => rope() + towBody(i) + axles()
/** A map for a driver who waits in the wrong place, held out over the door. */
export const map =
  path('M4 -34L14 -30L24 -34L34 -30V-13L24 -17L14 -13L4 -17Z', { fill: '#fff6dc', w: 2.8 }) +
  path('M14 -30V-13M24 -34V-17', { ink: '#c9b48a', w: 1.8 }) +
  path('M8 -22q5 -6 10 0t12 -4', { ink: '#d8432c', w: 2.4 })
/** The driver up on the crates, under an umbrella; its feet on 0, 0. `up` runs from 0 to 1. */
export function castaway(i: number, up: number): string {
  const c = paint(i)
  const open = Math.max(0, Math.min(1, up * 2 - 1))
  const w = 30 * open + 3
  return (
    path('M12 -14V-52', { w: 4.6 }) +
    path('M12 -14V-52', { ink: '#d9a566', w: 1.8 }) +
    path(
      `M${n(12 - w)} -45Q${n(12 - w)} ${n(-54 - 17 * open)} 12 ${n(-56 - 17 * open)}Q${n(12 + w)} ${n(-54 - 17 * open)} ${n(12 + w)} -45Q${n(12 + w * 0.66)} -50 ${n(12 + w * 0.34)} -45Q12 -50 ${n(12 - w * 0.34)} -45Q${n(12 - w * 0.66)} -50 ${n(12 - w)} -45Z`,
      { fill: c.body, w: 3 },
    ) +
    path('M-7 0V-9Q-7 -16 0 -16T7 -9V0Z', { fill: c.dark, w: 2.8 }) +
    path('M6 -11L12 -17', { w: 6 }) +
    driver(i, 0, -23, 'worried')
  )
}
/** A duck, sitting on 0, 0 or flapping there. */
export const duck = (flap: number | null = null): string =>
  path(
    'M-11 -4Q-16 -8 -15 -12Q-9 -10 -5 -9Q4 -12 6 -15Q3 -24 11 -25Q19 -25 18 -17Q17 -12 13 -9Q13 0 0 0Q-9 0 -11 -4Z',
    {
      fill: '#fffaf0',
      w: 2.8,
    },
  ) +
  path('M17 -19l8 2l-7 3Z', { fill: '#f4a63a', w: 2.2 }) +
  oval(12, -19, 1.7, 2.1, { fill: INK, w: 0 }) +
  (flap === null
    ? path('M-8 -6q6 5 13 -1', { ink: '#c9bda6', w: 2.4 })
    : path(`M-2 -8Q-10 ${n(-8 - 20 * flap)} -16 ${n(-8 - 24 * flap)}Q-14 -10 4 -6Z`, {
        fill: '#efe6d2',
        w: 2.6,
      }))
/** Water thrown up from 0, 0, a truck wide: t runs from 0 to 1. */
export function splash(t: number): string {
  if (t <= 0 || t >= 1) return ''
  let s = ''
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI * (0.1 + (0.8 * i) / 13)
    const fast = 74 + ((i * 37) % 40)
    const [x, y] = [Math.cos(a) * fast * t * 1.05, Math.sin(a) * fast * 1.5 * t + 150 * t * t]
    const r = (4 + ((i * 13) % 5)) * (1 - t * 0.6)
    if (y > 6) continue
    s += oval(x, y, r, r * 1.25, { fill: i % 3 ? '#8fd3f2' : '#d8f2fc', ink: '#2f7ea6', w: 2 })
  }
  return s
}
/** The green tick of PT-04, its middle at 0, 0. */
export const tick = (r: number): string =>
  oval(0, 0, r, r, { fill: '#2f9e44', ink: '#fff', w: r * 0.18 }) +
  path(
    `M${n(-r * 0.45)} ${n(r * 0.05)}L${n(-r * 0.1)} ${n(r * 0.4)}L${n(r * 0.5)} ${n(-r * 0.35)}`,
    {
      ink: '#fff',
      w: r * 0.26,
    },
  )
/** Beside a card whose truck got away: its umbrella. */
export const brolly = (r: number): string =>
  oval(0, 0, r, r, { fill: '#d9effa', ink: '#5b93b0', w: r * 0.14 }) +
  path(
    `M${n(-r * 0.62)} 0Q${n(-r * 0.6)} ${n(-r * 0.62)} 0 ${n(-r * 0.62)}T${n(r * 0.62)} 0ZM0 0V${n(r * 0.44)}q0 ${n(r * 0.2)} ${n(r * 0.22)} ${n(r * 0.14)}`,
    { fill: '#7fb7d6', ink: '#2f5f7a', w: r * 0.13 },
  )
