// Where everything of Lamplighter lies in a window (specs/games/w04-compass-point.md CO-101): the map, its lamps, and the cottages,
// trees and gorse that stand where no lane is.
import type { Sheet } from '../fair.ts'
import type { Map, P2 } from './maps.ts'
import { type Spot, WIDE } from './pieces.ts'

export interface Room {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
export interface Lie {
  readonly corners: readonly Spot[]
  readonly lines: readonly (readonly Spot[])[]
  readonly lamps: readonly Spot[]
  /** How big a round a corner is. */
  readonly r: number
  readonly cottages: readonly Lived[]
  readonly plants: readonly (Spot & { readonly 2: number })[]
  /** The river's arms, and the parts of lanes that are bridges. */
  readonly water: readonly (readonly Spot[])[]
  readonly bridges: readonly (readonly Spot[])[]
}
/** A cottage, and the two lamps nearest to it. */
interface Lived {
  readonly at: Spot
  readonly by: readonly number[]
  readonly turned: boolean
}
export const RIVER = 46

/** A line as so many places, each as far from the next. */
function even(line: readonly Spot[], n = 40): Spot[] {
  const far = [0]
  line.slice(1).forEach((p, i) => far.push((far[i] ?? 0) + Math.hypot(p[0] - (line[i]?.[0] ?? 0), p[1] - (line[i]?.[1] ?? 0)))) // prettier-ignore
  const all = far.at(-1) ?? 1
  let j = 1
  return Array.from({ length: n + 1 }, (_, i): Spot => {
    const d = (i / n) * all
    while (j < line.length - 1 && (far[j] ?? 0) < d) j++
    const [a, b] = [line[j - 1] as Spot, line[j] as Spot]
    const t = (d - (far[j - 1] ?? 0)) / ((far[j] ?? 1) - (far[j - 1] ?? 0) || 1)
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  })
}
/** The place at a share of a line of even places. */
export function along(line: readonly Spot[], t: number): Spot {
  const u = Math.max(0, Math.min(1, t)) * (line.length - 1)
  const i = Math.min(line.length - 2, Math.floor(u))
  const [a, b] = [line[i] as Spot, line[i + 1] as Spot]
  return [a[0] + (b[0] - a[0]) * (u - i), a[1] + (b[1] - a[1]) * (u - i)]
}
/** How near a place is to a line, and at what share of it. */
export function nearest(line: readonly Spot[], x: number, y: number): { d: number; t: number } {
  let [d, t] = [Infinity, 0]
  line.slice(1).forEach((b, i) => {
    const a = line[i] as Spot
    const [ux, uy] = [b[0] - a[0], b[1] - a[1]]
    const s = Math.max(0, Math.min(1, ((x - a[0]) * ux + (y - a[1]) * uy) / (ux * ux + uy * uy || 1))) // prettier-ignore
    const e = Math.hypot(a[0] + ux * s - x, a[1] + uy * s - y)
    if (e < d) [d, t] = [e, (i + s) / (line.length - 1)]
  })
  return { d, t }
}

/** `all`: the ground that the map may take; `view`: how far the grass goes, where cottages may stand too, but for `keep`. */
export function lieOf(map: Map, shape: Sheet['shape'], all: Room, keep: readonly Room[]): Lie {
  // in a tall window the map lies on its side, but for the town's own, whose shops have to stand upright: that is drawn out instead
  const turned = shape === 'tall' && !map.shops
  const [w, h] = turned ? [60, 100] : [100, 60]
  const k = Math.min(all.w / w, all.h / h)
  const [kx, ky] = [
    Math.min(all.w / w, k * 1.25),
    Math.min(all.h / h, k * (map.shops ? 1.9 : 1.25)),
  ]
  const [x0, y0] = [all.x + (all.w - w * kx) / 2, all.y + (all.h - h * ky) / 2]
  const spot = ([x, y]: P2): Spot =>
    turned ? [x0 + (60 - y) * kx, y0 + x * ky] : [x0 + x * kx, y0 + y * ky]
  const corners = map.corners.map(spot)
  const lines = map.lanes.map((l) => even(l.line.map(spot)))
  const lamps = map.lanes.map(({ lamp }, i): Spot => {
    const line = lines[i] ?? []
    const [p, q] = [along(line, lamp - 0.02), along(line, lamp + 0.02)]
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
    // it stands on the side that is further off, or to the right of a lane that runs up and down
    const s = q[0] - p[0] > -0.35 * long ? 1 : -1
    const [x, y] = along(line, lamp)
    return [
      x + ((q[1] - p[1]) / long) * (WIDE + 5) * s,
      y - ((q[0] - p[0]) / long) * (WIDE + 5) * s,
    ]
  })
  const r = map.shops ? 25 : 24
  const water = (map.water ?? []).map((l) => even(smooth(l.map(spot)), 60))
  const bridges = lines.flatMap((line) =>
    water.flatMap((arm) => {
      const over = line.filter(([x, y]) => nearest(arm, x, y).d < RIVER / 2 + 10)
      // a lane that only runs along the water is no bridge
      return over.length > 2 && over.length < line.length / 1.4 ? [over] : []
    }),
  )
  // what stands on the grass: first where there is most room
  const taken: [number, number, number][] = []
  const room = (x: number, y: number): number =>
    Math.min(
      ...lines.map((l) => nearest(l, x, y).d - WIDE - 8),
      ...water.map((l) => nearest(l, x, y).d - RIVER / 2 - 4),
      ...corners.map(([a, b], i) => (map.shops?.[i] ? Math.hypot(a - x, Math.max(0, Math.abs(b - 50 - y) - 50)) - 52 : Math.hypot(a - x, b - y) - r - 8)), // prettier-ignore
      ...lamps.map(([a, b]) => Math.hypot(Math.max(0, Math.abs(a - x) - 10), Math.max(0, Math.abs(b - 30 - y) - 30)) - 6), // prettier-ignore
      ...keep.map((q) => Math.hypot(Math.max(q.x - x, 0, x - q.x - q.w), Math.max(q.y - y, 0, y - q.y - q.h)) - 4), // prettier-ignore
      x - all.x + 6,
      all.x + all.w + 6 - x,
      y - all.y + 6,
      all.y + all.h + 6 - y,
    )
  const spots: [x: number, y: number, room: number][] = []
  for (let i = 0; i * 18 < all.w; i++)
    for (let j = 0; j * 18 < all.h; j++) {
      const [x, y] = [all.x + 8 + i * 18, all.y + 8 + j * 18]
      spots.push([x, y, Math.min(70, room(x, y)) + ((x * 7 + y * 13) % 11) * 0.6])
    }
  const best = (least: number): [number, number] | null => {
    let [p, most]: [[number, number] | null, number] = [null, least]
    for (const [x, y, free] of spots) {
      const d = free > most ? Math.min(free, ...taken.map(([a, b, q]) => Math.hypot(a - x, b - y) - q)) : 0 // prettier-ignore
      if (d > most) [p, most] = [[x, y], d]
    }
    return p
  }
  const cottages: Lived[] = []
  for (let i = 0; i < 5; i++) {
    const p = best(47)
    if (!p) break
    taken.push([p[0], p[1], 52])
    const by = lamps.map(([a, b], j) => ({ j, d: Math.hypot(a - p[0], b - p[1]) })).sort((a, b) => a.d - b.d) // prettier-ignore
    cottages.push({ at: [p[0], p[1] + 30], by: by.slice(0, 2).map(({ j }) => j), turned: i % 2 === 1 }) // prettier-ignore
  }
  const plants: (Spot & { readonly 2: number })[] = []
  for (let i = 0; i < 9; i++) {
    const tall = i % 3 === 1
    const p = best(tall ? 38 : 24)
    if (!p) continue
    taken.push([p[0], p[1], tall ? 40 : 30])
    plants.push([p[0], p[1] + (tall ? 32 : 10), Number(tall)] as unknown as Spot & { readonly 2: number }) // prettier-ignore
  }
  return { corners, lines, lamps, r, cottages, plants, water, bridges }
}

/** A smooth line through some places. */
function smooth(p: readonly Spot[]): Spot[] {
  const at = (i: number): Spot => p[Math.max(0, Math.min(p.length - 1, i))] as Spot
  return p.slice(1).flatMap((_, i) =>
    Array.from({ length: 12 }, (_, j): Spot => {
      const t = j / 12
      const mix = (k: 0 | 1): number => {
        const [a, b, c, e] = [at(i - 1)[k], at(i)[k], at(i + 1)[k], at(i + 2)[k]]
        return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3) // prettier-ignore
      }
      return [mix(0), mix(1)]
    }),
  )
}
