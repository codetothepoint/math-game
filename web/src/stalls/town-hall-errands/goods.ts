// What the festival of specs/stalls/w04-town-hall-errands.md needs, and what it is brought in: tables, wagons, boats, crates and
// pies, each as long as what it holds, so that a place with nothing in it is seen. Everything stands on y = 0 with its middle
// at x = 0. `under` is behind what it holds, and `over` in front.
import { box, oval, path } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import { at, pony } from './folk.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)

export interface Holder {
  readonly w: number
  /** How high it is with something in it. */
  readonly h: number
  readonly under: string
  readonly over: string
  /** Where each thing it holds has its foot. */
  readonly seats: readonly Point[]
}
const many = <T>(k: number, f: (i: number) => T): T[] => Array.from({ length: k }, (_, i) => f(i))
/** So many in a row, `gap` apart, round the middle. */
const inRow = (k: number, gap: number, y: number): Point[] =>
  many(k, (i) => ({ x: (i - (k - 1) / 2) * gap, y }))

/** A plate, seen a little from above, with a slice of pie on it or without. */
export const plate = (full = true, r = 15): string =>
  oval(0, 0, r, r * 0.42, { fill: '#fff', w: 2.6 }) +
  oval(0, -0.6, r * 0.62, r * 0.22, { fill: '#e6eef4', ink: '#b8c8d6', w: 1.4 }) +
  (full
    ? path(
        `M${n(-r * 0.52)} -1L${n(r * 0.1)} ${n(-r * 0.62)}L${n(r * 0.6)} -2V${n(r * 0.12)}H${n(-r * 0.5)}Z`,
        {
          fill: '#e2a04a',
          ink: '#6d340f',
          w: 2.2,
        },
      ) +
      path(`M${n(-r * 0.4)} ${n(-r * 0.02)}L${n(r * 0.52)} ${n(-r * 0.06)}`, {
        ink: '#e8423a',
        w: 2.2,
      })
    : '')
const napkin = (x: number, y: number): string =>
  path(`M${n(x)} ${n(y)}l7 -2l1.6 6l-7 2Z`, { fill: '#e4573d', w: 1.6 })

/** Chairs behind it, one for each, and a cloth with a plate for each. */
export function table(k: number, plates = true, served = 0, gap = 44): Holder {
  const w = k * gap + 14
  const x = -w / 2
  const seats = inRow(k, gap, -20)
  const chair = ({ x }: Point): string =>
    path(`M${n(x - 13)} -30V-58Q${n(x)} -66 ${n(x + 13)} -58V-30Z`, {
      fill: '#d08a48',
      ink: '#6e3c17',
      w: 3,
    }) + path(`M${n(x - 5)} -34V-56M${n(x + 5)} -34V-56`, { ink: '#8a5426', w: 3 })
  let scallop = `M${n(x)} -38H${n(x + w)}V-18`
  const waves = k * 2
  for (let i = 0; i < waves; i++) scallop += `q${n(-w / waves / 2)} 8 ${n(-w / waves)} 0`
  return {
    w,
    h: 88,
    seats,
    under: seats.map(chair).join(''),
    over:
      path(`M${n(x + 10)} -20V-1M${n(x + w - 10)} -20V-1`, { w: 8 }) +
      path(`M${n(x + 10)} -20V-2.6M${n(x + w - 10)} -20V-2.6`, { ink: '#d08a48', w: 3.4 }) +
      path(`${scallop}Z`, { fill: '#fff7e2', w: 3 }) +
      path(
        many(
          k,
          (i) => `M${n(x + 7 + i * gap + 8)} -37V-20M${n(x + 7 + i * gap + 30)} -37V-20`,
        ).join(''),
        {
          ink: '#f0a29a',
          w: 5,
        },
      ) +
      (plates
        ? seats
            .map(
              (s, i) =>
                at(s.x, -37, plate(i < served, i < served ? 13 : 11)) + napkin(s.x + 14, -39),
            )
            .join('')
        : ''),
  }
}
const wheel = (x: number, r: number, turn = 0): string =>
  at(
    x,
    -r,
    oval(0, 0, r, r, { fill: '#fff3da', w: 4.6 }) +
      `<g transform="rotate(${n(turn)})">` +
      path(
        `M${n(-r + 2)} 0H${n(r - 2)}M0 ${n(-r + 2)}V${n(r - 2)}M${n(-r * 0.66)} ${n(-r * 0.66)}L${n(r * 0.66)} ${n(r * 0.66)}M${n(-r * 0.66)} ${n(r * 0.66)}L${n(r * 0.66)} ${n(-r * 0.66)}`,
        { ink: '#a3673a', w: 2.4 },
      ) +
      '</g>' +
      oval(0, 0, r * 0.28, r * 0.28, { fill: '#a3673a', w: 2.2 }),
  )
/** How far in front of a wagon's bed its pony reaches. */
const PONY = 76
/** Pulled by a pony. `hay`: the wagon home, heaped with it; or else a painted one. */
export function wagon(k: number, hay: boolean, roll = 0, pulled = true): Holder {
  const bed = k * 34 + 18
  const w = bed + (pulled ? PONY : 0)
  const x = -w / 2
  const seats = many(k, (i) => ({ x: x + 9 + 17 + i * 34, y: -28 }))
  const [side, dark] = hay ? ['#d08a48', '#8a5426'] : ['#4b8fdc', '#2a62a6']
  let tufts = `M${n(x - 3)} -36`
  const m = k * 3
  for (let i = 0; i <= m; i++)
    tufts += `L${n(x + (bed * i) / m)} ${n(-46 - ((i * 7) % 3) * 4)}L${n(x + (bed * (i + 0.5)) / m)} ${n(-42 - ((i * 5) % 2) * 3)}`
  tufts += `L${n(x + bed + 3)} -36Z`
  return {
    w,
    h: 92,
    seats,
    under:
      (pulled
        ? path(`M${n(x + bed - 2)} -24H${n(x + bed + 44)}`, { w: 6 }) +
          at(x + bed + 34, 0, pony(roll), 0.82)
        : '') +
      (hay ? path(tufts, { fill: '#f6d768', ink: '#a87c16', w: 2.6 }) : '') +
      box(x, -40, bed, 14, 3, { fill: dark, w: 3 }),
    over:
      box(x, -34, bed, 19, 4, { fill: side, w: 3.4 }) +
      path(`M${n(x + 6)} -29H${n(x + bed - 6)}`, { ink: 'rgba(255,255,255,.45)', w: 3 }) +
      (hay
        ? path(
            many(k * 2, (i) => `M${n(x + 8 + i * 17)} -34l3 7M${n(x + 14 + i * 17)} -35l-1 6`).join(
              '',
            ),
            { ink: '#f6d768', w: 3 },
          )
        : path(`M${n(x + 6)} -20H${n(x + bed - 6)}`, { ink: '#fbc231', w: 3 })) +
      wheel(x + Math.min(24, bed * 0.24), 13, roll * 360) +
      wheel(x + bed - Math.min(24, bed * 0.24), 13, roll * 360),
  }
}
export function boat(k: number, roll = 0): Holder {
  const w = k * 32 + 56
  const x = -w / 2
  const seats = many(k, (i) => ({ x: x + 28 + 16 + i * 32, y: -18 }))
  let wave = `M${n(x - 6)} -3`
  const m = Math.round((w + 12) / 24)
  for (let i = 0; i < m; i++)
    wave += `q${n((w + 12) / m / 4)} -6 ${n((w + 12) / m / 2)} 0t${n((w + 12) / m / 2)} 0`
  const bob = Math.sin(roll * Math.PI * 4) * 2
  return {
    w,
    h: 82,
    seats,
    under: path(`M${n(x)} -36L${n(x + 22)} -28H${n(x + w - 22)}L${n(x + w)} -38V-20H${n(x)}Z`, {
      fill: '#a34a28',
      w: 3,
    }),
    over:
      path(
        `M${n(x)} -36Q${n(x + 14)} -27 ${n(x + 26)} -26H${n(x + w - 26)}Q${n(x + w - 12)} -28 ${n(x + w)} -40Q${n(x + w - 4)} -4 ${n(x + w - 34)} -1H${n(x + 30)}Q${n(x + 4)} -4 ${n(x)} -36Z`,
        {
          fill: '#e4573d',
          w: 3.4,
        },
      ) +
      path(`M${n(x + 9)} -20H${n(x + w - 9)}`, { ink: '#fff3da', w: 4 }) +
      at(
        0,
        bob,
        path(`${wave}V7H${n(x - 6)}Z`, { fill: '#7cc9ee', w: 0 }) +
          path(wave, { ink: '#2f7ea6', w: 3 }),
      ),
  }
}
