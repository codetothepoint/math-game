// Where everything of Lamplighter lies in a window (specs/games/w04-compass-point.md CO-101): the map, its lamps, and the cottages,
// trees and gorse that stand where no lane is.
import type { Sheet } from '../fair.ts'
import { type Map, MAPS, type P2 } from './maps.ts'
import { BAY, lanes, type Spot, WIDE } from './pieces.ts'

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
  /** The lamps that stand over the water, on a landing of a bridge. */
  readonly piers: readonly Spot[]
  /** The lanes as they are drawn, before any lamp is lit. */
  readonly shells: string
  /** How big Lewis is. */
  readonly man: number
  /** In the town's own map: its shops, each beside its circle, and how big they are. */
  readonly shops: readonly Shop[]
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
/** How big Lewis is in each kind of window. */
const MAN: Readonly<Record<Sheet['shape'], number>> = { wide: 0.76, roomy: 0.94, tall: 0.98 }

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
  let [least, t] = [Infinity, 0]
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1] as Spot
    const [bx, by] = line[i] as Spot
    const [ux, uy] = [bx - ax, by - ay]
    const s = Math.max(0, Math.min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy || 1)))
    const [ex, ey] = [ax + ux * s - x, ay + uy * s - y]
    const e = ex * ex + ey * ey
    if (e < least) [least, t] = [e, (i - 1 + s) / (line.length - 1)]
  }
  return { d: Math.sqrt(least), t }
}

/** How far a place is from a piece of ground. */
const off = (q: Room, x: number, y: number): number =>
  Math.hypot(Math.max(q.x - x, 0, x - q.x - q.w), Math.max(q.y - y, 0, y - q.y - q.h))
/**
 * CO-101: where each lamp stands: on the edge of its own lane, half way along or as near to that as keeps it clear, on the side where
 * every other lane is furthest off.
 */
function lampsOf(
  lines: readonly (readonly Spot[])[],
  rough: readonly (readonly Spot[])[],
  corners: readonly Spot[],
  men: readonly Room[],
  water: readonly (readonly Spot[])[],
  r: number,
  most: number,
  foot: number,
): Spot[] {
  const done: Spot[] = []
  lines.forEach((line, i) => {
    let [best, top]: [Spot, number] = [line[0] as Spot, -Infinity]
    for (const t of [0.5, 0.46, 0.54, 0.42, 0.58, 0.38, 0.62].filter(
      (t) => t <= most && t >= 1 - most,
    ))
      for (const s of [1, -1]) {
        const [p, q, [x, y]] = [along(line, t - 0.02), along(line, t + 0.02), along(line, t)]
        const long = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
        const a: Spot = [x + ((q[1] - p[1]) / long) * (WIDE + BAY) * s, y - ((q[0] - p[0]) / long) * (WIDE + BAY) * s] // prettier-ignore
        // the lamp itself is over its foot
        const body = [0, -18, -36, -52].map((up): Spot => [a[0], a[1] + up])
        const far = (x: number, y: number): number => Math.min(99, ...rough.map((l, j) => (j === i ? 99 : nearest(l, x, y).d)), ...corners.map(([u, v]) => Math.hypot(u - x, v - y) - r + WIDE)) // prettier-ignore
        const worth =
          Math.min(far(...a), 52) * 2 +
          Math.min(...body.map((b) => Math.min(far(...b), 34))) -
          Math.abs(t - 0.5) * 160 +
          // not over its own lane, if it can be helped
          Math.min(...body.slice(1).map((b) => Math.min(nearest(line, ...b).d, 26))) * 0.7 -
          body.filter((b) => men.some((m) => off(m, ...b) < 10)).length * 14 -
          body.filter((b) =>
            done.some(([u, v]) => Math.abs(u - b[0]) < 30 && b[1] < v + 8 && b[1] > v - 64),
          ).length *
            20 -
          // nor in front of another lamp
          (done.some(([u, v]) => Math.hypot(u - a[0], (v - a[1]) * 0.45) < 30) ? 45 : 0) - // prettier-ignore
          (a[1] > foot - 14 ? 80 : 0) -
          (water.some((l) => nearest(l, ...a).d < RIVER / 2 + 8) ? 60 : 0)
        if (worth > top) [best, top] = [a, worth]
      }
    done.push(best)
  })
  return done
}

/** A shop, the middle of its doorstep, and the ground it takes. */
export interface Shop {
  readonly at: Spot
  readonly k: number
  readonly box: Room
}
/** How far each shop goes to the left, to the right and up from its doorstep; and on which side of its circle it is. */
const TAKES: Readonly<Record<string, readonly [number, number, number, number, number]>> = {
  light: [22, 58, 122, 0.8, -1],
  glass: [36, 36, 88, -0.9, -1],
  roads: [52, 52, 56, 1, -0.7],
  kites: [30, 50, 122, -0.35, -1],
  tent: [44, 44, 93, -0.8, 1],
  ramp: [62, 72, 52, 1, 0.9],
}
/** Each shop beside its circle, where it covers neither a lane nor a lamp nor Lewis, nor him at any other circle. */
function shopsOf(
  ids: readonly string[],
  lines: readonly (readonly Spot[])[],
  lamps: readonly Spot[],
  corners: readonly Spot[],
  men: readonly Room[],
  all: Room,
  keep: readonly Room[],
  k: number,
): Shop[] {
  // how far every place near a lane is from it, once for all of them
  const CELL = 7
  const FAR = 30
  const cells = Math.ceil(all.w / CELL) + 1
  const field = new Float32Array(cells * (Math.ceil(all.h / CELL) + 1)).fill(FAR)
  for (const line of lines)
    for (let i = 0; i <= 4 * (line.length - 1); i++) {
      const [x, y] = along(line, i / (4 * (line.length - 1)))
      const [u, v] = [Math.round((x - all.x) / CELL), Math.round((y - all.y) / CELL)]
      for (let p = Math.max(0, u - 4); p <= Math.min(cells - 1, u + 4); p++)
        for (let q = Math.max(0, v - 4); q <= v + 4; q++) {
          const j = q * cells + p
          const d = Math.hypot(all.x + p * CELL - x, all.y + q * CELL - y)
          if (d < (field[j] ?? 0)) field[j] = d
        }
    }
  const lane = (x: number, y: number): number => field[Math.round((y - all.y) / CELL) * cells + Math.round((x - all.x) / CELL)] ?? FAR // prettier-ignore
  const taken: Room[] = [
    ...men,
    ...lamps.map(([x, y]): Room => ({ x: x - 13, y: y - 58, w: 26, h: 62 })),
    ...keep,
  ]
  return ids.map((id, i) => {
    const [cx, cy] = corners[i] as Spot
    const [l, r, up, wx, wy] = (TAKES[id] ?? [40, 40, 90, 0, -1]).map((v) => v * k) as [number, number, number, number, number] // prettier-ignore
    let [best, least]: [Room, number] = [{ x: cx, y: cy, w: 1, h: 1 }, Infinity]
    for (let dx = -210; dx <= 140; dx += 7)
      for (let dy = -230; dy <= 120; dy += 7) {
        const q: Room = { x: cx + dx, y: cy + dy, w: l + r, h: up }
        const far = off(q, cx, cy)
        if (far > 130 || q.x < all.x || q.x + q.w > all.x + all.w || q.y < all.y - 24 || q.y + q.h > all.y + all.h) continue // prettier-ignore
        let cost = far * 1.1
        // on its own side of the circle, and nearer to it than to any other
        const [mx, my] = [q.x + q.w / 2 - cx, q.y + q.h / 2 - cy]
        const aside = (mx * wx + my * wy) / (Math.hypot(mx, my) * Math.hypot(wx, wy) || 1)
        cost += Math.max(0, 0.86 - aside) * 400
        for (const [j, c] of corners.entries()) if (j !== i && off(q, ...c) < far + 12) cost += 90
        const [ex, ey] = [q.x + l - cx, q.y + q.h - cy]
        const way = Math.hypot(ex, ey)
        for (let u = 48; u < way - 20; u += 7)
          if (lane(cx + (ex * u) / way, cy + (ey * u) / way) < WIDE - 3) cost += 40
        if (cost >= least) continue
        for (let u = 0; u <= 5; u++)
          for (let v = 0; v <= 4; v++) {
            const [x, y] = [q.x + (q.w * u) / 5, q.y + (q.h * v) / 4]
            const d = lane(x, y)
            cost += d < WIDE + 8 ? 9 + (WIDE + 8 - d) * 0.9 : 0
            cost += taken.some((t) => off(t, x, y) < 3) ? 90 : 0
          }
        if (cost < least) [best, least] = [q, cost]
      }
    taken.push(best)
    return { at: [best.x + l, best.y + best.h], k, box: best }
  })
}

/** `all`: the ground that the map may take; `view`: how far the grass goes, where cottages may stand too, but for `keep`. */
export function lieOf(map: Map, shape: Sheet['shape'], all: Room, keep: readonly Room[]): Lie {
  const key = JSON.stringify([MAPS.indexOf(map), shape, all, keep])
  const was = laid.get(key)
  if (was) return was
  const lie = layOut(map, shape, all, keep)
  if (laid.size > 11) laid.clear()
  laid.set(key, lie)
  return lie
}
/** What has been laid out lately: a window opened again is there at once. */
const laid = new globalThis.Map<string, Lie>()
function layOut(map: Map, shape: Sheet['shape'], all: Room, keep: readonly Room[]): Lie {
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
  const r = map.shops ? 25 : 24
  const water = (map.water ?? []).map((l) => even(smooth(l.map(spot)), 60))
  const tall = MAN[shape] * (shape === 'wide' && map.shops ? 0.84 : 1)
  /** Where he stands at each circle: nothing else may. */
  const men = corners.map(([x, y]): Room => ({ x: x - tall * 26, y: y - tall * 104, w: tall * 47, h: tall * 110 })) // prettier-ignore
  // a coarser line is near enough to look for room by
  const rough = lines.map((l) => l.filter((_, i) => i % 4 === 0))
  const lamps = lampsOf(lines, rough, corners, men, water, r, map.water ? 0.5 : 0.62, all.y + all.h)
  const piers = lamps.filter((p) => water.some((l) => nearest(l, ...p).d < RIVER / 2 + 4))
  const shells = lanes(lines, corners, r, lamps.filter((p) => !piers.includes(p))) // prettier-ignore
  const bridges = lines.flatMap((line) =>
    water.flatMap((arm) => {
      const over = line.filter(([x, y]) => nearest(arm, x, y).d < RIVER / 2 + 10)
      // a lane that only runs along the water is no bridge
      return over.length > 2 && over.length < line.length / 1.4 ? [over] : []
    }),
  )
  const shops = map.shops ? shopsOf(map.shops, lines, lamps, corners, men, all, keep, shape === 'wide' ? 0.58 : shape === 'roomy' ? 0.86 : 0.74) : [] // prettier-ignore
  // what stands on the grass: first where there is most room
  const taken: [number, number, number][] = []
  const room = (x: number, y: number): number =>
    Math.min(
      ...rough.map((l) => nearest(l, x, y).d - WIDE - 8),
      ...water.map((l) => nearest(l, x, y).d - RIVER / 2 - 4),
      ...corners.map(([a, b]) => Math.hypot(a - x, b - y) - r - 8),
      ...[...men, ...shops.map((q) => q.box)].map((q) => off(q, x, y) - 2),
      ...lamps.map(([a, b]) => Math.hypot(Math.max(0, Math.abs(a - x) - 10), Math.max(0, Math.abs(b - 30 - y) - 30)) - 6), // prettier-ignore
      ...keep.map((q) => off(q, x, y) - 4),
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
    const p = best(tall ? 43 : 24)
    if (!p) continue
    taken.push([p[0], p[1], tall ? 40 : 30])
    plants.push([p[0], p[1] + (tall ? 32 : 10), Number(tall)] as unknown as Spot & { readonly 2: number }) // prettier-ignore
  }
  return {
    corners,
    lines,
    lamps,
    r,
    piers,
    shells,
    man: tall,
    shops,
    cottages,
    plants,
    water,
    bridges,
  }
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
