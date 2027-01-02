// Where everything of Right turns only lies in a window (specs/games/w04-compass-point.md CO-901): the lanes, what stands between
// them, and where the child waits.
import type { Sheet } from '../fair.ts'
import { WIDE } from '../lamplighter/pieces.ts'
import { lane, type Spot } from './cart.ts'
import type { Order } from './orders.ts'

export type At = readonly [x: number, y: number]
export interface Room {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
export interface Lie {
  /** Where a crossing is. */
  at(x: number, y: number): At
  /** In which row and column it lies on the drawing, counted from 0. */
  cell(x: number, y: number): At
  /** Which way something looks on the drawing that looks that way in the order: 0 is up. */
  way(w: number): number
  /** How far it is from one crossing to the next, across and down. */
  readonly gap: At
  /** How big the cart is, and the lanes: half as wide as `half`. */
  readonly size: number
  readonly lanes: number
  readonly half: number
  readonly lines: readonly (readonly At[])[]
  readonly rounds: readonly At[]
  /** What stands between the lanes: its middle, its foot, and the room it has. */
  readonly blocks: readonly { readonly at: At; readonly w: number; readonly h: number; readonly i: number }[] // prettier-ignore
  /** The child's feet, and on which side the cone is: 1 is to the right. */
  readonly child: At
  readonly side: 1 | -1
}
/** How far the map keeps from the sides of its room, against how far its crossings are apart: half a cart. */
const EDGE = 0.4

export function lieOf(o: Order, shape: Sheet['shape'], all: Room): Lie {
  // in a tall window the town lies on its side: a quarter of a turn, so that right is still right
  const turned = shape === 'tall' && o.w > o.h
  const [cols, rows] = turned ? [o.h, o.w] : [o.w, o.h]
  // the rows and columns as far apart as leaves half a cart's length all round
  const most = Math.min(all.w / (cols - 1 + 2 * EDGE), all.h / (rows - 1 + 2 * EDGE), 190)
  const u = Math.min((all.w - 2 * EDGE * most) / (cols - 1), most * 1.45)
  const v = Math.min((all.h - 2 * EDGE * most) / (rows - 1), most * 1.2)
  const [x0, y0] = [all.x + (all.w - u * (cols - 1)) / 2, all.y + (all.h - v * (rows - 1)) / 2]
  const grid = (i: number, j: number): At => [x0 + i * u, y0 + j * v]
  const cell = (x: number, y: number): At => (turned ? [o.h - 1 - y, x] : [x, y])
  const at = (x: number, y: number): At => grid(...cell(x, y))
  const size = most / 110
  const lanes = Math.max(1.12, Math.min(1.75, most / 92))
  const half = WIDE * lanes
  const lines: At[][] = []
  const rounds: At[] = []
  for (let y = 0; y < o.h; y++)
    for (let x = 0; x < o.w; x++) {
      rounds.push(at(x, y))
      if (lane(o, x, y, 1)) lines.push([at(x, y), at(x + 1, y)])
      if (lane(o, x, y, 2)) lines.push([at(x, y), at(x, y + 1)])
    }
  // the child stands in the corner of a block beside its crossing, with room there for a tall cone
  const [tx, ty] = cell(...o.to)
  const side = tx === cols - 1 ? -1 : 1
  const up = ty > 0
  const [cx, cy] = grid(tx, ty)
  const child: At = [cx + side * (half + 21 * size), up ? cy - half - 7 : cy + half + 64 * size]
  const own = `${String(side > 0 ? tx : tx - 1)},${String(up ? ty - 1 : ty)}`
  const blocks = Array.from({ length: (cols - 1) * (rows - 1) }, (_, n) => {
    const [i, j] = [n % (cols - 1), Math.floor(n / (cols - 1))]
    const [x, y] = grid(i, j)
    return { key: `${String(i)},${String(j)}`, at: [x + u / 2, y + v - half - 9] as const, w: u - 2 * half, h: v - 2 * half, i: n } // prettier-ignore
  }).filter((b) => b.key !== own)
  return { at, cell, way: (w) => (turned ? (w + 1) % 4 : w), gap: [u, v], size, lanes, half, lines, rounds, blocks, child, side } // prettier-ignore
}
/** Where the cart is between two crossings, and how far round it has turned, in quarters: first round, then on. */
export function between(lie: Lie, a: Spot, b: Spot, t: number): { at: At; turn: number } {
  const [[x, y], [u, v]] = [lie.at(a[0], a[1]), lie.at(b[0], b[1])]
  const from = lie.way(a[2])
  const turns = (b[2] - a[2] + 4) % 4
  const ease = (k: number): number => {
    const c = Math.max(0, Math.min(1, k))
    return c * c * (3 - 2 * c)
  }
  const on = ease(turns ? (t - 0.26) / 0.74 : t)
  return { at: [x + (u - x) * on, y + (v - y) * on], turn: from + turns * ease(t / 0.42) }
}
