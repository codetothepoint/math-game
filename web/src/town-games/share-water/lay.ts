// Where everything is on the hillside of Share the water, for any window (specs/games/w09-growth.md GG-901, GG-903; specs/town-games.md
// TG-24, GF-30). One unit is one dp, or as much more as the window has room for.
import type { Edges, Fit } from '../stage.ts'
import type { Hill, To } from './hills.ts'

export type At = readonly [x: number, y: number]
export interface Room {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
export interface Plot {
  /** The glass tank. Its glass is as high as all of the water would stand in it. */
  readonly tank: Room
  /** The middle of the foot of its plants, and how wide and high the bed has room for. */
  readonly bed: Room
  readonly card: Room
  /** What the card says is in two lines. */
  readonly two: boolean
}
export interface Lie {
  readonly w: number
  readonly h: number
  /** The middle of each gate, and how wide it is from there. */
  readonly gates: readonly At[]
  readonly r: number
  readonly plots: readonly Plot[]
  /** Where the sign for the next hillside goes. */
  readonly next: Room
  /** How high each terrace ends, from the top one down. */
  readonly steps: readonly number[]
  /** How big the plants and the letters are. */
  readonly k: number
}
/** The most room one garden takes. */
const WIDEST = 250
const EDGE = 8
/** Over the drawing: the corner buttons, and the opening line between them. */
const TOP = 58

/** The drawing's size for a window: a dp to a unit, and in a large window everything larger. */
export function sheetFor(w: number, h: number, safe: Edges): { w: number; h: number; fit: Fit } {
  const [iw, ih] = [w - safe.left - safe.right, h - safe.top - safe.bottom]
  const k = Math.max(1, Math.min(2.2, iw > ih ? Math.min(iw / 780, ih / 430) : Math.min(iw / 430, ih / 780))) // prettier-ignore
  const [sw, sh] = [iw / k, ih / k]
  return { w: sw, h: sh, fit: [sw, sh, 0, 0, 0] }
}

export function lieOf(hill: Hill, w: number, h: number): Lie {
  const n = hill.needs.length
  const rows = 1 + Math.max(...hill.forks.map((f) => f.row))
  const low = w > h
  const each = Math.min(WIDEST, (w - 2 * EDGE) / n)
  const from = (w - each * n) / 2
  const beside = each >= 128 // room for the plants beside the tank
  const two = each < 142
  const k = Math.max(1, Math.min(1.35, low ? h / 360 : Math.min(h / 780, each / 92)))
  // from the bottom up
  const foot = h - EDGE - (low ? 0 : 62)
  const card = (two ? 41 : 25) * k
  const free = foot - card - TOP
  const bedHigh = beside ? 0 : Math.max(62, Math.min(120, free * 0.2))
  const tankHigh = Math.max(62, Math.min(170, free * (low ? 0.3 : 0.27)))
  const cardTop = foot - card
  const bedFoot = cardTop - 9
  const tankTop = bedFoot - bedHigh - tankHigh - (beside ? 0 : 6)
  const wide = Math.min(46, each * (beside ? 0.24 : 0.4))
  const plots = hill.needs.map((_, i): Plot => {
    const x = from + each * i
    const mid = x + each / 2
    // the tank with its flag, and the plants: together in the middle of their strip
    const tx = beside ? mid - each * 0.24 - wide / 2 - 6 : mid - wide / 2 - 18 * k
    return {
      tank: { x: tx, y: tankTop, w: wide, h: tankHigh },
      bed: beside
        ? { x: tx + wide + 30 * k, y: tankTop - 10, w: Math.min(x + each - 6, mid + each * 0.46) - tx - wide - 30 * k, h: tankHigh + 10 } // prettier-ignore
        : { x: x + 5, y: bedFoot - bedHigh, w: each - 10, h: bedHigh },
      card: { x: x + 4, y: cardTop, w: each - 8, h: card },
      two,
    }
  })
  // the gates: each in the middle between where its two runnels go
  const r = Math.min(25, Math.max(21, h / 20))
  // in a low window the channel comes from behind the opening line
  const over = TOP + (low ? -4 : 28) + r
  const under = tankTop - r - (low ? 10 : 24)
  const gap = Math.min(112, rows > 1 ? (under - over) / (rows - 1) : 0)
  const top = rows > 1 ? Math.max(over, (over + under - gap * (rows - 1)) / 2) : (over + under) / 2 // prettier-ignore
  const middle = (t: To): number => {
    if (typeof t !== 'number') {
      const { tank } = plots['ABCD'.indexOf(t)] as Plot
      return tank.x + tank.w / 2
    }
    const [a, b] = (hill.forks[t] as Hill['forks'][number]).to
    return (middle(a) + middle(b)) / 2
  }
  const gates = hill.forks.map(({ row }, i): At => [middle(i), top + gap * row])
  const steps = Array.from({ length: rows }, (_, i) => top + gap * i + Math.min(gap || 99, tankTop - top - gap * (rows - 1)) * 0.52) // prettier-ignore
  const wideSign = Math.min(196, w - 2 * EDGE)
  const next = low
    ? { x: w - EDGE - Math.min(wideSign, w * 0.27), y: TOP + 6, w: Math.min(wideSign, w * 0.27), h: 52 } // prettier-ignore
    : { x: (w - wideSign) / 2, y: h - EDGE - 52, w: wideSign, h: 52 }
  return { w, h, gates, r, plots, next, steps, k }
}

/** The line down the middle of a runnel, from under a gate into the top of the next one or of a tank. */
export const runnel = (lie: Lie, gate: number, side: 0 | 1, to: To): string => {
  const [x, y] = lie.gates[gate] as At
  const d = side ? 1 : -1
  const t = typeof to === 'number' ? null : (lie.plots['ABCD'.indexOf(to)] as Plot).tank
  const [u, v] = t ? [t.x + t.w / 2, t.y + 4] : (lie.gates[to as number] as At)
  const end = t ? v : v - lie.r * 0.6
  const [a, b] = [x + d * lie.r * 0.62, y + lie.r * 0.5]
  const f = (q: number): string => q.toFixed(1)
  const drop = end - b
  // a near one falls steeply, and a far one runs along its terrace first
  return `M${f(a)} ${f(b)}C${f(a + (u - a) * 0.5)} ${f(b + drop * 0.22)} ${f(u)} ${f(b + drop * 0.2)} ${f(u)} ${f(b + drop * 0.72)}L${f(u)} ${f(end)}`
}
