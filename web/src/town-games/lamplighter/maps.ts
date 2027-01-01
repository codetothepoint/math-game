// Lamplighter's maps (specs/games/w04-compass-point.md CO-104): where the corners are, on a field of 100 by 60, and the lanes between
// them, each bent toward a point.
import { LANES, SIX } from '../../places/compass-point/land.js'

export type P2 = readonly [x: number, y: number]
export interface Lane {
  readonly from: number
  readonly to: number
  /** Its middle line from one corner to the other. */
  readonly line: readonly P2[]
  /** Where its lamp stands, as a share of its length. */
  readonly lamp: number
}
export interface Map {
  readonly corners: readonly P2[]
  readonly lanes: readonly Lane[]
  /** The corner that Lewis starts from, or null where the player picks one. */
  readonly home: number | null
  /** What stands at the corners: in the town's own map, its six shops. */
  readonly shops?: readonly string[]
  /** The arms of a river through it, for the lanes that are bridges. */
  readonly water?: readonly (readonly P2[])[]
}
type Bent = readonly [from: number, to: number, x: number, y: number, lamp?: number]

const PARTS = 24
function bent(corners: readonly P2[], [from, to, x, y, lamp = 0.5]: Bent): Lane {
  const [a, b] = [corners[from] as P2, corners[to] as P2]
  const line = Array.from({ length: PARTS + 1 }, (_, i): P2 => {
    const [t, s] = [i / PARTS, 1 - i / PARTS]
    return [0, 1].map((k) => s * s * (a[k] ?? 0) + 2 * s * t * ((k ? y : x) ?? 0) + t * t * (b[k] ?? 0)) as unknown as P2 // prettier-ignore
  })
  return { from, to, line, lamp }
}
const map = (home: number | null, corners: readonly P2[], lanes: readonly Bent[], more: Partial<Map> = {}): Map => ({ corners, lanes: lanes.map((l) => bent(corners, l)), home, ...more }) // prettier-ignore

/** Eulerwick itself, as the town's usual view shows it: the same six doors and the same twelve lanes. */
function town(): Map {
  const view = (x: number, z: number): P2 => [(x + z) * Math.SQRT1_2, (z - x) * Math.SQRT1_2]
  const lines = LANES.map(({ line }) => line.map(({ p }) => view(p[0], p[1])))
  const all = lines.flat()
  const [x0, x1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))]
  const [y0, y1] = [Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))]
  // its lowest lanes, which the view from so low leaves no grass between, a little further apart
  const low = (t: number): number => (t < 0.8 ? t * 0.86 : 0.688 + (t - 0.8) * 1.56)
  const fit = ([x, y]: P2): P2 => [
    4 + ((x - x0) / (x1 - x0)) * 92,
    9.5 + low((y - y0) / (y1 - y0)) * 47.5,
  ]
  const corners = SIX.map((id): P2 => {
    const ends = LANES.flatMap((l, i) => [...(l.from === id ? [lines[i]?.[0]] : []), ...(l.to === id ? [lines[i]?.at(-1)] : [])]) as P2[] // prettier-ignore
    const mean = (k: 0 | 1): number => ends.reduce((s, p) => s + p[k], 0) / ends.length
    return fit([mean(0), mean(1)])
  })
  return {
    corners,
    lanes: LANES.map(({ from, to }, i): Lane => {
      const [a, b] = [SIX.indexOf(from), SIX.indexOf(to)]
      const some = (lines[i] ?? []).filter((_, j, l) => j % 6 === 0 || j === l.length - 1).map(fit)
      return { from: a, to: b, line: [corners[a] as P2, ...some, corners[b] as P2], lamp: 0.5 } // prettier-ignore
    }),
    home: SIX.indexOf('kites'),
    shops: SIX.map((id) => id),
  }
}

const CIRCLE = Math.PI * 2
/** Places round an oval, the first at the top. */
const round = (n: number, rx: number, ry: number, turn = 0): P2[] =>
  Array.from({ length: n }, (_, i) => [50 + Math.sin(turn + (i / n) * CIRCLE) * rx, 31 + 0.5 - Math.cos(turn + (i / n) * CIRCLE) * ry] as const) // prettier-ignore
/** A lane that bulges to its left by so much, as a share of its length; straight where that is nothing. */
function bow(corners: readonly P2[], from: number, to: number, by = 0, lamp = 0.5): Bent {
  const [[ax, ay], [bx, by2]] = [corners[from] as P2, corners[to] as P2]
  return [from, to, (ax + bx) / 2 + (by2 - ay) * by, (ay + by2) / 2 - (bx - ax) * by, lamp]
}
const bows = (
  home: number | null,
  corners: readonly P2[],
  lanes: readonly (readonly [number, number, number?, number?])[],
  more: Partial<Map> = {},
): Map =>
  // prettier-ignore
  map(home, corners, lanes.map(([a, b, by, lamp]) => bow(corners, a, b, by, lamp)), more)

/** CO-104: in this order, and then the first again. */
export const MAPS: readonly Map[] = [
  // two rounds that meet
  map(0, [[20, 50], [20, 14], [50, 32], [80, 14], [80, 50]], [[0, 1, 8, 32], [1, 2, 38, 17], [2, 0, 38, 47], [2, 3, 62, 17], [3, 4, 92, 32], [4, 2, 62, 47]]), // prettier-ignore
  town(),
  // a house with a roof: it comes out only from the two corners of its floor
  map(null, [[22, 52], [78, 52], [78, 27], [22, 27], [50, 10], [50, 40]], [[0, 1, 50, 60], [1, 2, 90, 39], [2, 3, 50, 21], [3, 0, 10, 39], [5, 0, 36, 43], [5, 1, 64, 43], [5, 2, 66, 36], [5, 3, 34, 36], [2, 4, 70, 10], [3, 4, 30, 10]]), // prettier-ignore
  // two rounds, and one lane between them
  map(2, [[12, 14], [12, 50], [36, 32], [64, 32], [88, 14], [88, 50]], [[0, 1, 2, 32], [1, 2, 28, 50], [2, 0, 28, 14], [2, 3, 50, 25], [3, 4, 72, 14], [4, 5, 98, 32], [5, 3, 72, 50]]), // prettier-ignore
  // the three in a triangle in a triangle
  bows(0, [[50, 10], [14, 52], [86, 52], [50, 53], [70, 32], [30, 32]], [[0, 5, -0.06], [5, 1, -0.1], [1, 3, 0], [3, 2, 0], [2, 4, -0.1], [4, 0, -0.06], [5, 4, 0], [4, 3, 0.08], [3, 5, 0.08]]), // prettier-ignore
  // an island in a river, with one bridge more than Königsberg had
  map(null, [[36, 32], [84, 32], [38, 9], [38, 55]], [[0, 2, 20, 20], [0, 2, 54, 21], [0, 3, 20, 44], [0, 3, 54, 43], [0, 1, 60, 32], [1, 2, 82, 9], [1, 3, 82, 55], [2, 3, -18, 32]], { water: [[[-80, 24], [10, 21], [37, 20.5], [62, 22], [84, 20], [220, 24]], [[-80, 40], [10, 43], [37, 43.5], [62, 42], [84, 44], [220, 42]]] }), // prettier-ignore
  // four squares, and a lane outside at two of their corners
  map(4, [[24, 15], [50, 15], [76, 15], [24, 31], [50, 31], [76, 31], [24, 47], [50, 47], [76, 47]], [[0, 1, 37, 15], [1, 2, 63, 15], [3, 4, 37, 31], [4, 5, 63, 31], [6, 7, 37, 47], [7, 8, 63, 47], [0, 3, 24, 23], [3, 6, 24, 39], [1, 4, 50, 23], [4, 7, 50, 39], [2, 5, 76, 23], [5, 8, 76, 39], [1, 5, 110, -10], [3, 7, -10, 72]]), // prettier-ignore
  // a kite and its tail
  bows(null, [[28, 10], [10, 32], [28, 34], [46, 24], [52, 52], [72, 46], [90, 22]], [[0, 1, -0.1], [1, 4, -0.1], [4, 3, -0.1], [3, 0, -0.1], [0, 2], [2, 4], [4, 5, 0.3], [5, 6, -0.3]]), // prettier-ignore
  // a star
  (() => {
    const c = [...round(5, 44, 24), ...round(5, 20, 10.5, CIRCLE / 10)]
    return bows(5, c, [0, 1, 2, 3, 4].flatMap((i) => [[i, 5 + i], [5 + i, (i + 1) % 5], [5 + i, 5 + ((i + 1) % 5)]] as const)) // prettier-ignore
  })(),
  // a ladder
  bows(null, [[14, 25], [38, 25], [62, 25], [86, 25], [14, 51], [38, 51], [62, 51], [86, 51]], [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [0, 4, 0.2], [1, 5], [2, 6], [3, 7, -0.2], [1, 2, 1]]), // prettier-ignore
  // a web
  (() => {
    const c = [[50, 31.5] as const, ...round(4, 24, 16), ...round(4, 55, 30, CIRCLE / 8)]
    return bows(5, c, [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2, 0.1], [2, 3, 0.1], [3, 4, 0.1], [4, 1, 0.1], [1, 5], [2, 6], [3, 7], [4, 8], [5, 6, 0.2], [7, 8, 0.2]]) // prettier-ignore
  })(),
  // a wheel, with a lane round every other side of it
  (() => {
    const c = [...round(6, 32, 19), [50, 31.5] as const]
    return bows(0, c, [...[0, 1, 2, 3, 4, 5].map((i) => [i, (i + 1) % 6, 0.06] as const), ...[0, 1, 2, 3, 4, 5].map((i) => [6, i] as const), [0, 1, 0.56], [2, 3, 0.56], [4, 5, 0.9]]) // prettier-ignore
  })(),
]
