// Where things go that must keep off the slide and off the protractor (specs/stalls/w04-slide-repair.md SR-03, SR-08, SR-20): the
// protractor before it is used, the names at the corners, and the lens.
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { go, type Ground } from './ground.ts'
import { offLine, tagSize } from './pen.ts'
import { footOfPulled, type Corner, type Slide } from './rounds.ts'
import { boxOf, keep, offBody, offBox, offTool, type Laid } from './tool.ts'

/** How much START is turned before anybody has touched it. */
export const AT_FIRST = 20
/** FR-03: what is kept clear round what a finger drags. */
export const CLEAR = 8

/** What was worked out for a slide as it stands is worked out once: these are asked for in every drawing. */
const known = new WeakMap<Ground, Map<string, unknown>>()
function once<T>(g: Ground, key: string, work: () => T): T {
  const all = known.get(g) ?? new Map<string, unknown>()
  known.set(g, all)
  if (!all.has(key)) all.set(key, work())
  return all.get(key) as T
}

export const cornersOf = (s: Slide, steep: number): readonly Corner[] =>
  s.job === 'build' ? [footOfPulled(steep)] : s.corners
/** Where the corners are: each but the ends of the way. */
export const spotOf = (g: Ground, i: number): Point => g.way[i + 1] ?? { x: 0, y: 0 }

/** Where the gull's post stands: in the corner that nobody lands in. */
export const post = (g: Ground): Point => {
  const left = g.land.x > g.scene.x + g.scene.w / 2
  return {
    x: left ? g.scene.x + 20 * g.k : g.scene.x + g.scene.w - 20 * g.k,
    y: g.scene.y + g.scene.h - 5,
  }
}

/** How far a point is from the slide, its tower and whoever sits there. */
function offSlide(g: Ground, p: Point): number {
  let least = Infinity
  // One that is pulled ends at its foot: past that there is only the ground.
  for (let i = 0; i + 1 < (g.run ? 2 : g.way.length); i++) {
    const [a, b] = [g.way[i], g.way[i + 1]] as [Point, Point]
    least = Math.min(least, offLine(p, a, b) - g.thick / 2)
  }
  const { tower: t } = g
  const dx = Math.max(t.x - p.x, 0, p.x - t.x - t.w)
  return Math.min(least, Math.hypot(dx, Math.max(t.y - 62 * g.k - p.y, 0, p.y - g.stand)))
}
/** The places in a box, near enough to each other to know whether it lies on something. */
function dots(b: Rect, step: number): Point[] {
  const out: Point[] = []
  const [nx, ny] = [Math.max(2, Math.ceil(b.w / step)), Math.max(1, Math.ceil(b.h / step))]
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= ny; j++) out.push({ x: b.x + (b.w * i) / nx, y: b.y + (b.h * j) / ny })
  return out
}

/** SR-03: in the sky beside the slide, off all there is to see. */
export function homeOf(g: Ground, labels: readonly Rect[]): Laid {
  const { scene: c, r } = g
  let best: Laid = { x: c.x + c.w / 2, y: c.y + c.h / 3, turn: AT_FIRST }
  let least = Infinity
  for (let i = 0; i <= 15; i++)
    for (let j = 0; j <= 11; j++) {
      const at = keep({ x: c.x + (c.w * i) / 15, y: c.y + (c.h * j) / 11, turn: AT_FIRST }, r, c)
      const b = boxOf(at, r)
      let cost = 0
      if (offTool(at, r, { x: post(g).x, y: post(g).y - 34 * g.k }) < 20 * g.k) cost += 12
      const first = g.way[1] as Point
      for (const l of labels) {
        if (offBox(at, r, l) < CLEAR) cost += 40
        // The arrow to the first corner lies over no name either.
        if (offLine({ x: l.x + l.w / 2, y: l.y + l.h / 2 }, at, first) < l.h / 2 + 20) cost += 30
      }
      for (let k = 1; k + 1 < g.way.length; k++) {
        const v = g.way[k] as Point
        const d = offTool(at, r, v)
        if (d < 34) cost += 60 - d
        cost += Math.hypot(at.x - v.x, at.y - v.y) * 0.004
      }
      for (const p of dots(b, r / 6)) {
        if (cost >= least) break
        if (offTool(at, r, p) > 0) continue
        const d = offSlide(g, p)
        if (d < 8) cost += 2
        // Least of all over whoever sits there.
        if (Math.hypot(p.x - g.seat.x, p.y - g.seat.y + 30 * g.k) < 40 * g.k) cost += 12
        if (p.y > g.stand + 20) cost += 0.1
      }
      if (cost < least - 1e-9) [best, least] = [at, cost]
    }
  return best
}

/** SR-01: a name beside a corner, on its outside, off the slide and off the protractor as it should lie. */
const findName = (
  g: Ground,
  corners: readonly Corner[],
  i: number,
  text: string,
  size: number,
  taken: readonly Rect[] = [],
  idle: Laid | null = null,
): Rect => {
  const c = corners[i] as Corner
  const v = spotOf(g, i)
  const [w, h] = tagSize(text, size)
  const out = c.a + c.deg / 2 + 180
  const right: Laid = { ...v, turn: c.a }
  let best: Rect = { x: v.x - w / 2, y: v.y + 30, w, h }
  let least = Infinity
  for (let d = 0; d < 360; d += g.run ? 4 : 15)
    for (let far = 26; far < 150; far += 9) {
      const p = go(v, out + d, far)
      const b = {
        x: Math.max(g.scene.x + 5, Math.min(g.scene.x + g.scene.w - 5 - w, p.x - w / 2)),
        y: p.y - h / 2,
        w,
        h,
      }
      if (b.y < g.scene.y + 5 || b.y + h > g.scene.y + g.scene.h - 5) continue
      let cost = far * 0.12 + Math.abs(((d + 180) % 360) - 180) * 0.05
      if (cost >= least) continue
      const near = dots(b, 12)
      const ring = Math.min(...near.map((q) => Math.hypot(q.x - v.x, q.y - v.y)))
      if (ring < 21) continue
      // At the foot of a slide that is pulled, it goes as soon as the protractor comes.
      if (!g.run && offBox(right, g.r, b) < CLEAR) cost += 30
      for (const q of near) {
        const off = offSlide(g, q)
        if (off < 4) cost += 4
      }
      // Nobody has touched the protractor yet: off that as well, and off its arrow.
      if (idle && offBox(idle, g.r, b) < CLEAR) cost += 100
      if (idle)
        for (let k = 0.25; k < 1; k += 0.15)
          if (
            offTool(idle, g.r, { x: v.x + (b.x + w / 2 - v.x) * k, y: v.y + (p.y - v.y) * k }) < 5
          )
            cost += 15
      if (idle && offLine({ x: b.x + w / 2, y: b.y + h / 2 }, idle, spotOf(g, 0)) < h / 2 + 22)
        cost += 60
      for (const t of taken)
        if (b.x < t.x + t.w + 6 && t.x < b.x + w + 6 && b.y < t.y + t.h + 5 && t.y < b.y + h + 5)
          cost += 80
      if (g.run) {
        const { from, to } = g.run
        // Not under the grip, whose name it would seem to be.
        if (b.y > v.y + 40) cost += 20
        for (const q of near) if (offLine(q, from, to) < 17) cost += 30
        // Under the line of the ground, where no arrow comes.
        if (b.y < v.y + 5) cost += 40
      }
      if (cost < least - 1e-9) [best, least] = [b, cost]
    }
  return best
}

/** SR-20: as near to the rim as it goes without touching the protractor, off the rest where that can be. */
const offRect = (b: Rect, p: Point): number =>
  Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - b.w), Math.max(b.y - p.y, 0, p.y - b.y - b.h))
const findLens = (
  g: Ground,
  t: Laid,
  rl: number,
  deg: number,
  shown: readonly Rect[],
): { readonly at: Point; readonly r: number } => {
  const c = g.scene
  const rim = go(t, t.turn + deg, g.r)
  let best = { at: { x: c.x + 46, y: c.y + c.h - 46 }, r: 40 }
  let least = Infinity
  // Rather a little smaller than where nothing could join it to the rim.
  for (let r = rl; r >= 40; r -= 4)
    for (let i = 0; i <= 24; i++)
      for (let j = 0; j <= 20; j++) {
        const p = {
          x: c.x + r + 6 + ((c.w - 2 * r - 12) * i) / 24,
          y: c.y + r + 6 + ((c.h - 2 * r - 14) * j) / 20,
        }
        let cost = Math.hypot(p.x - rim.x, p.y - rim.y) * 0.35 + (rl - r) * 1.5
        if (cost >= least) continue
        if (offTool(t, g.r, p) < r + CLEAR) continue
        if (shown.some((b) => offRect(b, p) < r + CLEAR)) continue
        if (!joins(t, g.r, deg, p)) cost += 150
        for (const v of g.way.slice(1, -1))
          if (Math.hypot(p.x - v.x, p.y - v.y) < r + 20) cost += 90
        if (offSlide(g, p) < r * 0.9) cost += 55
        if (cost < least) [best, least] = [{ at: p, r }, cost]
      }
  return best
}
/** Whether a line from the rim, where the side points, comes to a place without crossing the protractor. */
export function joins(t: Laid, r: number, deg: number, to: Point): boolean {
  const f = go(t, t.turn + deg, r + 3)
  for (let k = 0.15; k < 1; k += 0.1)
    if (offBody(t, r, { x: f.x + (to.x - f.x) * k, y: f.y + (to.y - f.y) * k }) <= 0) return false
  return true
}
export const nameSpot: typeof findName = (g, corners, i, text, size, taken = [], idle = null) =>
  once(
    g,
    [
      'name',
      i,
      text,
      size,
      idle?.x,
      idle?.y,
      corners.map((c) => c.a + c.deg / 1000).join(),
      taken.map((t) => `${String(t.x)} ${String(t.y)}`).join(),
    ].join('|'),
    () => findName(g, corners, i, text, size, taken, idle),
  )
/** Where the lens hangs: off the protractor and off the names that are `shown`. */
export const lensSpot: typeof findLens = (g, t, rl, deg, shown) =>
  once(
    g,
    [
      'lens',
      t.x,
      t.y,
      t.turn,
      rl,
      deg,
      shown.map((b) => `${String(b.x)} ${String(b.y)} ${String(b.w)}`).join(),
    ].join('|'),
    () => findLens(g, t, rl, deg, shown),
  )
/** SR-20: on the bench it goes along with the arm, over the protractor, as near to it as the grip lets it. */
export function benchLens(
  g: Ground,
  rl: number,
  bend: number,
): { readonly at: Point; readonly r: number } {
  const { at, r } = g.bench
  const c = g.scene
  const grip = gripOn(g, bend)
  const up = bend >= 84 ? -1 : 1
  for (let size = Math.min(rl, (at.y - r - c.y - 18) / 2); size >= 26; size -= 2)
    for (let by = 16; by < 84; by += 2) {
      const p = go(at, bend + up * by, r + 9 + size)
      const beyond =
        p.x - size < c.x + 6 || p.x + size > c.x + c.w - 6 || p.y - size < c.y + 6 || p.y > at.y
      if (!beyond && Math.hypot(p.x - grip.x, p.y - grip.y) > size + GRIP + 20)
        return { at: p, r: size }
    }
  return { at: go(at, 90, r + 35), r: 26 }
}
/** How far along the free arm its grip is. */
export const ARM = 38
export const gripOn = (g: Ground, bend: number): Point => go(g.bench.at, bend, g.bench.r + ARM)
export const GRIP = 25
