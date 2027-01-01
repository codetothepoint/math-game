// Where everything of Bouncing light is in a window of each shape (specs/games/w04-compass-point.md CO-206).
import type { Sheet } from '../fair.ts'
import { type Board, DEEP, WIDE } from './light.ts'
import type { Spot } from './pieces.ts'

export interface Room {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
export interface Lay {
  /** The hollow's corner, and the size of a place in it. */
  readonly at: { readonly x: number; readonly y: number; readonly k: number }
  /** The tray, its word, the places in it and their size. */
  readonly box: readonly [number, number, number, number]
  readonly label: readonly [number, number, number]
  readonly places: readonly Spot[]
  readonly size: number
  readonly count: Room
  readonly sign: Room
  readonly hasan: readonly [number, number, number, number]
  /** Where the knoll of chalk ends. */
  readonly foot: number
}
const room = (x: number, y: number, w: number, h: number): Room => ({ x, y, w, h })

export function layOf({ shape, w, h }: Sheet, b: Board): Lay {
  const [across, down] = shape === 'tall' ? [DEEP, WIDE] : [WIDE, DEEP]
  const edge = 21
  // the lamp has a place of its own, on one side of the hollow
  const on = shape === 'tall' ? { L: 'T', T: 'L', R: 'B', B: 'R' }[b.side] : b.side
  const lamp = 0.74
  const fit = (x0: number, x1: number, y0: number, y1: number): void => {
    const beside = on === 'L' || on === 'R' ? lamp : 0
    const over = on === 'T' || on === 'B' ? lamp : 0
    const k = Math.min((x1 - x0 - 2 * edge) / (across + beside), (y1 - y0 - 2 * edge) / (down + over)) // prettier-ignore
    const [bw, bh] = [(across + beside) * k, (down + over) * k]
    at = {
      k,
      x: (x0 + x1 - bw) / 2 + (on === 'L' ? lamp * k : 0),
      y: (y0 + y1 - bh) / 2 + (on === 'T' ? lamp * k : 0),
    }
  }
  const many = b.mirrors
  let at = { x: 0, y: 0, k: 60 }
  let size: number
  let places: Spot[]
  let count: Room
  let sign: Room
  let hasan: readonly [number, number, number, number]
  let box: readonly [number, number, number, number]
  let label: readonly [number, number, number]
  let foot: number
  if (shape === 'wide') {
    size = 64
    fit(158, w - 156, 56, h - 8)
    const rows = Math.ceil(many / 2)
    box = [0, 64, 152, 44 + rows * (size + 8)]
    label = [76, 94, 22]
    places = Array.from({ length: many }, (_, i) => [i === many - 1 && many % 2 ? 76 : 40 + (i % 2) * 72, 64 + 38 + size / 2 + Math.floor(i / 2) * (size + 8)]) // prettier-ignore
    // a little over the drawing's edge: the corner's button is over it, and nothing is beside it
    count = { x: w - 150, y: 64, w: 162, h: 156 }
    sign = room(w - 150, h - 78, 162, 70)
    hasan = [w - 74, h - 95, 1.08, -0.5]
    foot = h - 40
  } else if (shape === 'roomy') {
    size = many > 4 ? 78 : 88
    const low = Math.max(238, h - ((w - 2 * edge) / (across + (on === 'L' || on === 'R' ? lamp : 0))) * (down + (on === 'T' || on === 'B' ? lamp : 0)) - 2 * edge - 12) // prettier-ignore
    fit(4, w - 4, 2, h - low)
    const y = h - low + (low - 226) / 2
    const wide = 26 + many * (size + 8)
    box = [12, y + 50, wide, 134]
    label = [12 + wide / 2, y + 81, 26]
    places = Array.from({ length: many }, (_, i) => [12 + 17 + size / 2 + i * (size + 8), y + 134])
    const x = Math.max(w - 250, 12 + wide + 120)
    count = { x, y: y + 6, w: w - 10 - x, h: 122 }
    sign = room(x, y + 140, w - 10 - x, 74)
    hasan = [(12 + wide + x) / 2, y + 204, Math.min(1.46, (x - wide) / 96), 0.3]
    foot = h - low + 20
  } else {
    size = 92
    fit(4, w - 4, 2, h - 264)
    const y = h - 250
    const wide = 26 + many * (size + 8)
    box = [10, y, Math.max(wide, 226), 128]
    label = [10 + Math.max(wide, 226) / 2, y + 30, 25]
    places = Array.from({ length: many }, (_, i) => [10 + Math.max(0, (226 - wide) / 2) + 17 + size / 2 + i * (size + 8), y + 80]) // prettier-ignore
    count = { x: 10, y: y + 143, w: 490, h: 104 }
    sign = room(312, y + 148, 200, 92)
    // clear of the longest tray, turban and all
    hasan = [590, h - 8, 1.4, -0.4]
    foot = h - 300
  }
  return { at, box, label, places, size, count, sign, hasan, foot }
}
