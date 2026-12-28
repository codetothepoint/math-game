// What the festival of specs/stalls/w04-town-hall-errands.md needs, and what it is brought in: tables, wagons, boats, crates and
// pies, each as long as what it holds, so that a place with nothing in it is seen. Everything stands on y = 0 with its middle
// at x = 0. `under` is behind what it holds, and `over` in front.
import { box, oval, path } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import { at, pony } from './folk.ts'
import type { By, Kind } from './rounds.ts'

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

export function pumpkin(white = false, r = 12): string {
  const [body, rib, ink] = white
    ? ['#fff8e6', '#d8c9a4', '#7a6a48']
    : ['#f58a2c', '#c75f12', '#6e3208']
  const k = r / 12
  return (
    path(`M${n(-1 * k)} ${n(-19 * k)}q${n(0.4 * k)} ${n(-6 * k)} ${n(5 * k)} ${n(-6 * k)}`, {
      w: 6.4 * k + 1,
    }) +
    path(`M${n(-1 * k)} ${n(-19 * k)}q${n(0.4 * k)} ${n(-6 * k)} ${n(5 * k)} ${n(-6 * k)}`, {
      ink: '#5c9a3c',
      w: 3 * k,
    }) +
    oval(0, -10 * k, 13.4 * k, 10 * k, { fill: body, ink, w: 2.6 }) +
    path(
      `M0 ${n(-19 * k)}V${n(-1.4 * k)}M${n(-6 * k)} ${n(-18 * k)}Q${n(-9.4 * k)} ${n(-10 * k)} ${n(-6 * k)} ${n(-2 * k)}M${n(6 * k)} ${n(-18 * k)}Q${n(9.4 * k)} ${n(-10 * k)} ${n(6 * k)} ${n(-2 * k)}`,
      { ink: rib, w: 1.8 },
    )
  )
}
export function apple(green = false, r = 11): string {
  const [body, ink, hi] = green
    ? ['#9bcf4a', '#456d16', '#dcf2a8']
    : ['#e8423a', '#7d1712', '#ff9b8c']
  const k = r / 11
  return (
    path(`M0 ${n(-17 * k)}q0 ${n(-5 * k)} ${n(3 * k)} ${n(-7 * k)}`, { ink: '#5a3a1c', w: 2.6 }) +
    path(
      `M${n(2 * k)} ${n(-19 * k)}q${n(3 * k)} ${n(-5 * k)} ${n(9 * k)} ${n(-3 * k)}q${n(-3 * k)} ${n(5 * k)} ${n(-9 * k)} ${n(3 * k)}Z`,
      { fill: '#5da05a', ink: '#2c5a2a', w: 1.8 },
    ) +
    path(
      `M0 ${n(-17 * k)}C${n(-6 * k)} ${n(-21 * k)} ${n(-12 * k)} ${n(-17 * k)} ${n(-11.4 * k)} ${n(-10 * k)}S${n(-5 * k)} 0 0 ${n(-1.4 * k)}S${n(11 * k)} ${n(-3 * k)} ${n(11.4 * k)} ${n(-10 * k)}S${n(6 * k)} ${n(-21 * k)} 0 ${n(-17 * k)}Z`,
      { fill: body, ink, w: 2.5 },
    ) +
    path(`M${n(-7 * k)} ${n(-9 * k)}q0 ${n(-4 * k)} ${n(3 * k)} ${n(-5 * k)}`, { ink: hi, w: 2.4 })
  )
}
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
const crateGrid = (k: number): readonly [cols: number, rows: number] =>
  k <= 3 ? [k, 1] : k === 4 ? [2, 2] : [3, Math.ceil(k / 3)]
/** Open at the front, so that what is in it is seen: a place for each. */
export function crate(k: number): Holder {
  const [cols, rows] = crateGrid(k)
  const [w, h] = [cols * 29 + 14, rows * 24 + 12]
  const x = -w / 2
  const seats = many(k, (i) => ({
    x: x + 7 + 14.5 + (i % cols) * 29,
    y: -7 - Math.floor(i / cols) * 24,
  }))
  return {
    w: w + 6,
    h: h + 12,
    seats,
    under:
      box(x, -h, w, h, 4, { fill: '#8a5426', w: 3.4 }) +
      path(many(rows, (r) => `M${n(x + 4)} ${n(-14 - r * 24)}H${n(x + w - 4)}`).join(''), {
        ink: '#a3673a',
        w: 11,
      }) +
      seats
        .map((s) =>
          oval(s.x, s.y - 9, 10, 8, {
            ink: 'rgba(255,225,180,.55)',
            w: 2,
            more: 'stroke-dasharray="3 5"',
          }),
        )
        .join(''),
    over:
      box(x - 3, -9, w + 6, 9, 3, { fill: '#e2ac6c', ink: '#5d3312', w: 3 }) +
      box(x - 3, -h - 2, 9, h + 2, 3, { fill: '#e2ac6c', ink: '#5d3312', w: 3 }) +
      box(x + w - 6, -h - 2, 9, h + 2, 3, { fill: '#e2ac6c', ink: '#5d3312', w: 3 }),
  }
}
/** So many apples heaped in rows, each lying between two of the row under it. */
function heap(k: number, gap: number, y: number): { seats: Point[]; w: number; rows: number } {
  const seats: Point[] = []
  let [left, row, wide] = [k, 0, k <= 3 ? k : Math.ceil((k + 1) / 2)]
  const w = wide * gap
  while (left > 0) {
    const here = Math.min(left, wide)
    seats.push(...inRow(here, gap, y - row * 17))
    left -= here
    wide = Math.max(1, wide - 1)
    row++
  }
  return { seats, w, rows: row }
}
/** A pie in its dish: the apples, and a lattice on them once it is full. */
export function pie(k: number, baked = false): Holder {
  const { seats, w: wide, rows } = heap(k, 23, -21)
  const w = wide + 34
  const x = -w / 2
  const top = 28 + rows * 17
  let edge = `M${n(x - 4)} -23`
  const m = Math.round((w + 8) / 15)
  for (let i = 0; i < m; i++) edge += `q${n((w + 8) / m / 2)} -13 ${n((w + 8) / m)} 0`
  // Two ways across, each strip from rim to rim of the dome.
  const [rx, ry] = [w / 2 - 6, top - 18]
  let lattice = ''
  for (const way of [-1, 1])
    for (let c = -rx * 1.6; c <= rx * 1.6; c += 30) {
      const on = many(41, (i) => ({ x: -rx + (i * rx) / 20, y: 0 }))
        .map((p) => ({ x: p.x, y: -26 - (p.x * way - c) * 0.9 }))
        .filter((p) => p.y <= -26 && (p.x / rx) ** 2 + ((p.y + 26) / ry) ** 2 < 1)
      const [a, b] = [on[0], on.at(-1)]
      if (a && b && Math.abs(b.x - a.x) > 8) lattice += `M${n(a.x)} ${n(a.y)}L${n(b.x)} ${n(b.y)}`
    }
  const dome = `M${n(-rx)} -26A${n(rx)} ${n(ry)} 0 0 1 ${n(rx)} -26`
  return {
    w: w + 14,
    h: top + 12,
    seats,
    under: path(`M${n(x)} -26H${n(x + w)}V-14H${n(x)}Z`, { fill: '#b5661f', w: 3 }),
    over:
      (baked
        ? path(dome, { ink: '#6d340f', w: 9.6 }) +
          path(lattice, { ink: '#6d340f', w: 7.4 }) +
          path(dome, { ink: '#f0b85c', w: 5 }) +
          path(lattice, { ink: '#f0b85c', w: 3.4 })
        : '') +
      path(`M${n(x)} -20H${n(x + w)}L${n(x + w - 13)} -1H${n(x + 13)}Z`, {
        fill: '#8fb8d8',
        w: 3.2,
      }) +
      path(`M${n(x + 14)} -11H${n(x + w - 14)}`, { ink: '#e4f1fa', w: 3 }) +
      path(`${edge}V-16H${n(x - 4)}Z`, { fill: '#f0b85c', ink: '#6d340f', w: 3 }),
  }
}
export function basket(k: number): Holder {
  const { seats, w: wide, rows } = heap(k, 23, -20)
  const w = wide + 26
  const x = -w / 2
  return {
    w: w + 8,
    h: 28 + rows * 17,
    seats,
    under: path(`M${n(x + 2)} -30H${n(x + w - 2)}V-14H${n(x + 2)}Z`, { fill: '#7f4c27', w: 3 }),
    over:
      path(`M${n(x)} -27H${n(x + w)}L${n(x + w - 9)} -1H${n(x + 9)}Z`, {
        fill: '#d9a566',
        w: 3.2,
      }) +
      path(
        many(
          Math.floor((w - 22) / 15),
          (i) => `M${n(x + 14 + i * 15)} -19v5M${n(x + 21 + i * 15)} -10v5`,
        ).join(''),
        { ink: '#8a5426', w: 3.4 },
      ) +
      box(x - 4, -31, w + 8, 9, 4, { fill: '#c98546', w: 3 }),
  }
}
/** A row of the pumpkin patch. */
export function furrow(k: number): Holder {
  const w = k * 31 + 16
  const x = -w / 2
  const seats = inRow(k, 31, -7)
  return {
    w,
    h: 38,
    seats,
    under:
      path(
        `M${n(x)} 0Q${n(x + 4)} -14 ${n(x + 20)} -13H${n(x + w - 20)}Q${n(x + w - 4)} -14 ${n(x + w)} 0Z`,
        {
          fill: '#a9714a',
          ink: '#6e4a2a',
          w: 3,
        },
      ) +
      path(
        seats
          .map((s) => `M${n(s.x - 15)} -12q-6 -9 1 -13q6 5 -1 13M${n(s.x - 15)} -12q8 -4 6 -10`)
          .join(''),
        {
          fill: '#6cab55',
          ink: '#2f6b2a',
          w: 2.2,
        },
      ),
    over: path(`M${n(x + 14)} -4H${n(x + w - 14)}`, { ink: '#c98f63', w: 3 }),
  }
}
export const bring = (by: By, k: number, roll = 0): Holder =>
  by === 'wagon'
    ? wagon(k, false, roll)
    : by === 'boat'
      ? boat(k, roll)
      : by === 'row'
        ? furrow(k)
        : basket(k)
/** What is wanted, by its kind. */
export function wanted(kind: Kind, k: number, done = false, roll = 0): Holder {
  switch (kind) {
    case 'plates':
      return { w: 40, h: 66, seats: [{ x: 0, y: 0 }], under: '', over: at(0, -14, plate(true, 16)) }
    case 'tables':
      return table(k)
    case 'wagons':
      return wagon(k, true, roll)
    case 'crates':
      return crate(k)
    case 'pies':
      return pie(k, done)
  }
}
/** The pig's trough. */
export const trough = (w: number): Holder => ({
  w,
  h: 30,
  seats: [],
  under: box(-w / 2, -26, w, 14, 3, { fill: '#6e4a2a', w: 3 }),
  over:
    path(`M${n(-w / 2 - 4)} -22H${n(w / 2 + 4)}L${n(w / 2 - 6)} -2H${n(-w / 2 + 6)}Z`, {
      fill: '#b98552',
      w: 3.2,
    }) + path(`M${n(-w / 2 + 6)} -13H${n(w / 2 - 6)}`, { ink: '#8a5426', w: 2.6 }),
})
/** Steps, notes, bunting and other small things. */
export const note = (x: number, y: number, fill: string, two = false): string =>
  at(
    x,
    y,
    two
      ? path('M-6 6V-10L8 -13V3', { w: 3 }) +
          oval(-9, 7, 4.4, 3.4, { fill, w: 2.2 }) +
          oval(5, 4, 4.4, 3.4, { fill, w: 2.2 })
      : path('M3 7V-10q7 2 6 9', { w: 3 }) + oval(-1, 8, 4.8, 3.6, { fill, w: 2.2 }),
  )
export const flag = (x: number, y: number, fill: string): string =>
  at(
    x,
    y,
    path('M0 0V-40', { w: 5 }) +
      path('M0 0V-39', { ink: '#d9a566', w: 2 }) +
      path('M1 -40L26 -31L1 -22Z', { fill, w: 2.8 }),
  )
export const kite = (x: number, y: number, fill: string, turn = 14): string =>
  at(
    x,
    y,
    path('M0 -20L14 -2L0 20L-14 -2Z', { fill, w: 2.8 }) +
      path('M0 -20V20M-14 -2H14', { w: 1.8 }) +
      path('M0 20q-6 8 0 13t-2 11', { w: 2 }) +
      path('M-4 30l8 3M-5 40l7 3', { ink: '#e4573d', w: 4 }),
    1,
    turn,
  )
