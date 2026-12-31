// What the festival of specs/stalls/w04-town-hall-errands.md is held at, and what its guests come in: tables, wagons and boats,
// each as long as what it holds, so that a place with nothing in it is seen. Everything stands on y = 0 with its middle at x = 0.
// `under` is behind what it holds, and `over` in front.
import { box, oval, path } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import { at } from '../shared/folk.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)

interface Holder {
  readonly w: number
  /** How high it is with something in it. */
  readonly h: number
  readonly under: string
  readonly over: string
  /** Where each thing it holds has its foot. */
  readonly seats: readonly Point[]
}
const many = <T>(k: number, f: (i: number) => T): T[] => Array.from({ length: k }, (_, i) => f(i))

/** Between two chairs of a table. */
const GAP = 35
/** Chairs behind it, one for each, and a cloth. */
export function table(k: number): Holder {
  const w = k * GAP + 14
  const x = -w / 2
  const seats = many(k, (i) => ({ x: (i - (k - 1) / 2) * GAP, y: -20 }))
  const chair = ({ x }: Point): string =>
    path(`M${n(x - 13)} -30V-58Q${n(x)} -66 ${n(x + 13)} -58V-30Z`, {
      fill: '#d08a48',
      ink: '#6e3c17',
      w: 3,
    }) + path(`M${n(x - 5)} -34V-56M${n(x + 5)} -34V-56`, { ink: '#8a5426', w: 3 })
  let scallop = `M${n(x)} -38H${n(x + w)}V-18`
  const waves = k * 2
  for (let i = 0; i < waves; i++) scallop += `q${n(-w / waves / 2)} 8 ${n(-w / waves)} 0`
  const stripes = many(
    k,
    (i) => `M${n(x + 15 + i * GAP)} -37V-20M${n(x + 37 + i * GAP)} -37V-20`,
  ).join('')
  return {
    w,
    h: 72,
    seats,
    under: seats.map(chair).join(''),
    over:
      path(`M${n(x + 10)} -20V-1M${n(x + w - 10)} -20V-1`, { w: 8 }) +
      path(`M${n(x + 10)} -20V-2.6M${n(x + w - 10)} -20V-2.6`, { ink: '#d08a48', w: 3.4 }) +
      path(`${scallop}Z`, { fill: '#fff7e2', w: 3 }) +
      path(stripes, { ink: '#f0a29a', w: 5 }),
  }
}
const wheel = (x: number, r: number): string =>
  at(
    x,
    -r,
    oval(0, 0, r, r, { fill: '#fff3da', w: 4.6 }) +
      path(
        `M${n(-r + 2)} 0H${n(r - 2)}M0 ${n(-r + 2)}V${n(r - 2)}M${n(-r * 0.66)} ${n(-r * 0.66)}L${n(r * 0.66)} ${n(r * 0.66)}M${n(-r * 0.66)} ${n(r * 0.66)}L${n(r * 0.66)} ${n(-r * 0.66)}`,
        { ink: '#a3673a', w: 2.4 },
      ) +
      oval(0, 0, r * 0.28, r * 0.28, { fill: '#a3673a', w: 2.2 }),
  )
export function wagon(k: number): Holder {
  const w = k * 34 + 18
  const x = -w / 2
  return {
    w,
    h: 92,
    seats: many(k, (i) => ({ x: x + 26 + i * 34, y: -28 })),
    under: box(x, -40, w, 14, 3, { fill: '#2a62a6', w: 3 }),
    over:
      box(x, -34, w, 19, 4, { fill: '#4b8fdc', w: 3.4 }) +
      path(`M${n(x + 6)} -29H${n(x + w - 6)}`, { ink: 'rgba(255,255,255,.45)', w: 3 }) +
      path(`M${n(x + 6)} -20H${n(x + w - 6)}`, { ink: '#fbc231', w: 3 }) +
      wheel(x + Math.min(24, w * 0.24), 13) +
      wheel(x + w - Math.min(24, w * 0.24), 13),
  }
}
export function boat(k: number): Holder {
  const w = k * 32 + 56
  const x = -w / 2
  let wave = `M${n(x - 6)} -3`
  const m = Math.round((w + 12) / 24)
  for (let i = 0; i < m; i++)
    wave += `q${n((w + 12) / m / 4)} -6 ${n((w + 12) / m / 2)} 0t${n((w + 12) / m / 2)} 0`
  return {
    w,
    h: 82,
    seats: many(k, (i) => ({ x: x + 44 + i * 32, y: -18 })),
    under: path(`M${n(x)} -36L${n(x + 22)} -28H${n(x + w - 22)}L${n(x + w)} -38V-20H${n(x)}Z`, {
      fill: '#a34a28',
      w: 3,
    }),
    over:
      path(
        `M${n(x)} -36Q${n(x + 14)} -27 ${n(x + 26)} -26H${n(x + w - 26)}Q${n(x + w - 12)} -28 ${n(x + w)} -40Q${n(x + w - 4)} -4 ${n(x + w - 34)} -1H${n(x + 30)}Q${n(x + 4)} -4 ${n(x)} -36Z`,
        { fill: '#e4573d', w: 3.4 },
      ) +
      path(`M${n(x + 9)} -20H${n(x + w - 9)}`, { ink: '#fff3da', w: 4 }) +
      path(`${wave}V7H${n(x - 6)}Z`, { fill: '#7cc9ee', w: 0 }) +
      path(wave, { ink: '#2f7ea6', w: 3 }),
  }
}
