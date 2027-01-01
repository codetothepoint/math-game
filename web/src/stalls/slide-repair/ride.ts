// The way somebody rides in Slide Repair, and where they come down (specs/stalls/w04-slide-repair.md §3).
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { dirOf, gap, go, type Ground } from './ground.ts'
import { pieceAt, type End, type Slide, type Work } from './rounds.ts'
import { endOf } from './scene.ts'
import { post, spotOf } from './spots.ts'

/** How a ride ends: on both feet, in the air, stuck halfway or through the sand. */
export type Ending = 'right' | 'flies' | 'stops' | 'plows'
export const endingOf = (d: Slide, end: End): Ending =>
  end.right ? 'right' : d.job !== 'build' ? 'flies' : end.how === 'low' ? 'stops' : 'plows'
/** The places the rider goes by. */
export function route(d: Slide, w: Work, end: End, f: Ground): Point[] {
  const how = endingOf(d, end)
  const from = { x: f.seat.x, y: f.seat.y + f.thick * 0.5 }
  const [first, ...rest] = f.way
  const way = [from, first as Point, ...rest]
  if (d.job === 'build') {
    const foot = f.way[1] as Point
    if (how === 'stops') {
      const k = 0.5
      return [from, first as Point, mix(first as Point, foot, k)]
    }
    return how === 'plows' ? [from, first as Point, foot] : way.slice(0, 4)
  }
  if (how === 'right') return way
  const c = d.corners[end.at]
  const v = spotOf(f, end.at)
  if (!c) return way
  return [...way.slice(0, end.at + 2), v, go(v, endOf(c, pieceAt(d, w, end.at)), f.miss * 1.05)]
}
/** Where they come down. */
export function landing(d: Slide, end: End, f: Ground, last: Point, dir: number): Point {
  const how = endingOf(d, end)
  if (how === 'right') return f.land
  const s = f.scene
  const [l, r] = [s.x + 46 * f.k, s.x + s.w - 46 * f.k]
  if (how === 'plows') return { x: l, y: f.stand + 10 * f.k }
  const side = Math.cos((dir * Math.PI) / 180) >= 0 ? 1 : -1
  let x = last.x + side * 124 * f.k
  if (x < l || x > r) x = last.x - side * 124 * f.k
  const want = Math.max(l, Math.min(r, x))
  // Well in front of it all, where there is sand enough.
  const low = s.y + s.h - 14
  const y = Math.min(low, Math.max(f.stand + 26 * f.k, Math.min(f.stand + 66 * f.k, low - 8)))
  // Where neither the slide nor the gull is behind them, as near to there as that can be.
  const full = (at0: number): number => {
    let near = Math.abs(at0 - post(f).x) < 62 * f.k ? 300 : 0
    for (let i = 0; i + 1 < f.way.length; i++)
      for (let k = 0; k <= 1; k += 0.1) {
        const q = mix(f.way[i] as Point, f.way[i + 1] as Point, k)
        if (Math.abs(q.x - at0) < 46 * f.k + f.thick / 2 && q.y > y - 84 * f.k) near += 40
      }
    return near + Math.abs(at0 - want)
  }
  let [x0, least] = [want, full(want)]
  for (let i = 0; i <= 24; i++) {
    const at0 = l + ((r - l) * i) / 24
    const cost = full(at0)
    if (cost < least) [x0, least] = [at0, cost]
  }
  return { x: x0, y }
}
const mix = (a: Point, b: Point, k: number): Point => ({
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
})
export const norm180 = (d: number): number => ((((d + 180) % 360) + 360) % 360) - 180
/** So far along some places: where that is, which way it goes there, and which way is up from it. */
function along(
  way: readonly Point[],
  all: readonly number[],
  far: number,
): { readonly p: Point; readonly dir: number; readonly up: Point } {
  let s = far
  let i = 0
  while (i < all.length - 1 && s > (all[i] ?? 0)) s -= all[i++] ?? 0
  const [a, b] = [way[i], way[i + 1]] as [Point, Point]
  const long = all[i] ?? 1
  const dir = dirOf(a, b)
  const p = mix(a, b, long > 0 ? Math.min(1, s / long) : 1)
  const r = ((dir + (Math.cos((dir * Math.PI) / 180) >= 0 ? 90 : -90)) * Math.PI) / 180
  return { p, dir, up: { x: Math.cos(r), y: -Math.sin(r) } }
}
/** Where somebody is who has come `k` of the way along. */
export function onWay(way: readonly Point[], k: number): ReturnType<typeof along> {
  const all = way.slice(1).map((p, i) => gap(p, way[i] as Point))
  return along(way, all, k * all.reduce((a, b) => a + b, 0))
}
/** SR-11: what whoever came down takes: a head out of the sand with its arms up, or all of one who stands. None on the slide. */
export function rests(d: Slide, w: Work, end: End, f: Ground): Rect | null {
  const how = endingOf(d, end)
  if (how !== 'right' && how !== 'flies') return null
  const { p, dir, up } = onWay(route(d, w, end, f), 1)
  const off = { x: p.x + up.x * f.thick * 0.5, y: p.y + up.y * f.thick * 0.5 }
  const to = landing(d, end, f, off, dir)
  const [half, high, low] = how === 'right' ? [26, 104, 0] : [48, 72, 4]
  return { x: to.x - half * f.k, y: to.y - high * f.k, w: 2 * half * f.k, h: (high + low) * f.k }
}
