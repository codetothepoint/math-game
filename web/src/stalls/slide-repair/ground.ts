// How a round's slide stands in the playground (specs/stalls/w04-slide-repair.md SR-01, SR-08, SR-21): its corners are as wide as the
// round says, and far enough from every edge for the protractor to be turned all the way round on each.
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { footOfPulled, tilts, type Corner, type Slide } from './rounds.ts'

const rad = Math.PI / 180
/** `far` from a place in a direction, as a protractor counts. */
export const go = (p: Point, d: number, far: number): Point => ({
  x: p.x + Math.cos(d * rad) * far,
  y: p.y - Math.sin(d * rad) * far,
})
export const dirOf = (from: Point, to: Point): number =>
  ((Math.atan2(from.y - to.y, to.x - from.x) * 180) / Math.PI + 360) % 360
export const gap = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y)

/** The knob: how far over the rim its middle is, and how big it is. A little less on the smallest phones (SR-09). */
export interface Knob {
  readonly out: number
  readonly r: number
}
const KNOB: Knob = { out: 12, r: 24 }
const LESS: Knob = { out: 6, r: 22.5 }
export const knobOf = (r: number): Knob => (r < 74 ? LESS : KNOB)
/** Under the START edge is a band as broad as this. */
export const BAND = 23
/** All the protractor takes, turned any way. */
export const reach = (r: number): number => r + knobOf(r).out + knobOf(r).r + 3

export interface Ground {
  readonly scene: Rect
  readonly shore: number
  /** The protractor's radius. */
  readonly r: number
  /** How thick the slide is, and how much is missing at each side of a corner. */
  readonly thick: number
  readonly miss: number
  /** How big a rider is, to one of `riders.ts`. */
  readonly k: number
  /** The slide from the top down: where it starts, its corners, and its end. */
  readonly way: readonly Point[]
  /** Where the deck's tower is: its edges, and the top of the deck. */
  readonly tower: { readonly x: number; readonly w: number; readonly y: number }
  /** Who sits at the top sits here, and goes off this way: 1 to the right. */
  readonly seat: Point
  readonly face: 1 | -1
  /** Where feet are in the sand, and where whoever comes off the end lands. */
  readonly stand: number
  readonly land: Point
  /** Level 3: between which places its grip goes. */
  readonly run: { readonly from: Point; readonly to: Point } | null
  /** Level 5: the bench's corner, and its protractor's radius. */
  readonly bench: { readonly at: Point; readonly r: number }
}
const clamp = (v: number, a: number, b: number): number =>
  a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v))
/** How high a rider is over the seat, at `k` 1. */
const TALL = 64
const DECK = 62

export function solve(scene: Rect, shore: number, s: Slide, steep: number | null = null): Ground {
  const least = Math.min(scene.w, scene.h)
  // A little slimmer where it is broken twice, so that what is left between the gaps can be seen for what it is.
  const thick = clamp(least * 0.066, 15, 38) * (s.corners.length > 1 ? 0.84 : 1)
  const miss = thick * 1.8
  const k = clamp(least / 400, 0.62, 1.5)
  const benchR = clamp(Math.min(scene.w * 0.27, scene.h * 0.3), 60, 180)
  const bench = {
    r: benchR,
    at: {
      x: scene.x + scene.w / 2 - benchR * 0.05,
      y: scene.y + scene.h - Math.max(BAND + thick / 2 + 16, scene.h * 0.24),
    },
  }
  const base = { scene, shore, thick, miss, k, bench }
  const edge = {
    l: scene.x + 4,
    r: scene.x + scene.w - 4,
    t: scene.y + 4,
    b: scene.y + scene.h - 4,
  }
  if (s.job === 'build') return pulled(base, edge, least, s, steep ?? s.start)
  const two = s.corners.length > 1
  // As big as it can be with room for what is between the two corners.
  let r = clamp(least * (two ? 0.27 : 0.315), 62, two ? 150 : 180)
  const between = two ? (s.corners[0]?.to ?? 0) : 0
  const [cx, cy] = [Math.abs(Math.cos(between * rad)), Math.abs(Math.sin(between * rad))]
  const room = (): { readonly x: number; readonly y: number } => ({
    x: scene.w - 8 - 2 * reach(r),
    y: scene.h - 8 - 2 * reach(r),
  })
  let long = 0
  if (two) {
    const want = miss * 2 + thick * 2.2
    const has = (): number => Math.min(room().x / Math.max(cx, 0.01), room().y / Math.max(cy, 0.01))
    while (has() < want && r > 48) r -= 1
    long = Math.min(has(), 250 * k)
  }
  const c = reach(r)
  const inner = { l: edge.l + c, r: edge.r - c, t: edge.t + c, b: edge.b - c }
  const [a, z] = [s.corners[0], s.corners.at(-1)] as [Corner, Corner]
  const head = TALL * k + 6
  const deck = DECK * k
  // How far the slide goes up from its first corner, and on from its last, at the most.
  const upMost = a.spot === 'top' ? miss + deck * 0.5 : r * 1.5
  const onMost = two ? r * 1.1 : a.spot === 'top' ? r * 1.7 : r * 1.25
  const landing = 62 * k
  const u = { x: Math.cos(a.from * rad), y: -Math.sin(a.from * rad) }
  const d = { x: Math.cos(z.to * rad), y: -Math.sin(z.to * rad) }
  const m = { x: Math.cos(between * rad) * long, y: -Math.sin(between * rad) * long }
  const side = Math.sign(u.x) || 1
  const off = Math.sign(d.x) || 1
  // All of it in the middle of the scene, as far as its corners may go.
  const xs = [u.x * upMost + side * deck, 0, m.x, m.x + d.x * onMost + off * landing]
  const mid = { x: (Math.min(...xs) + Math.max(...xs)) / 2 }
  const x1 = clamp(
    scene.x + scene.w / 2 - mid.x,
    inner.l - Math.min(0, m.x),
    inner.r - Math.max(0, m.x),
  )
  const low = (edge.b + shore) / 2 - 8
  const y1 = clamp(
    two ? (inner.t + inner.b - m.y) / 2 : low - Math.max(0, d.y * onMost) - thick,
    Math.max(inner.t, two || a.spot === 'top' ? edge.t + head : 0) - Math.min(0, m.y),
    inner.b - Math.max(0, m.y),
  )
  const v1 = { x: x1, y: y1 }
  const v2 = { x: x1 + m.x, y: y1 + m.y }
  const fits = (p: Point, way: Point, most: number, l: number, rr: number, t: number, b: number) =>
    Math.max(
      miss + thick * 0.8,
      Math.min(
        most,
        way.x < -0.01 ? (p.x - l) / -way.x : Infinity,
        way.x > 0.01 ? (rr - p.x) / way.x : Infinity,
        way.y < -0.01 ? (p.y - t) / -way.y : Infinity,
        way.y > 0.01 ? (b - p.y) / way.y : Infinity,
      ),
    )
  const up = fits(v1, u, upMost, edge.l + deck, edge.r - deck, edge.t + head, Infinity)
  const on = fits(
    v2,
    d,
    onMost,
    edge.l + landing,
    edge.r - landing,
    -Infinity,
    edge.b - 26 * k - thick * 0.5,
  )
  const start = go(v1, a.from, up)
  const end = go(v2, z.to, on)
  const way = two ? [start, v1, v2, end] : [start, v1, end]
  const lowest = Math.max(...way.map((p) => p.y))
  const stand = Math.max(shore + 14 * k, lowest + thick * 0.5 + 9 * k)
  const face: 1 | -1 = u.x < 0 ? 1 : -1
  return {
    ...base,
    r,
    way,
    tower: {
      x: face === 1 ? start.x - deck : start.x,
      w: a.spot === 'top' ? deck + Math.abs(u.x) * (up - miss) * 0.35 : deck,
      y: start.y + thick * (a.spot === 'top' ? 0.5 : -0.34),
    },
    seat: {
      x: start.x - face * deck * (a.spot === 'top' ? 0.16 : 0.36),
      y: start.y - thick * (a.spot === 'top' ? 0.5 : 0.34),
    },
    face,
    stand,
    land: { x: end.x + off * landing * 0.62, y: stand + 6 * k },
    run: null,
  }
}

/** Level 3 (SR-18): a whole slide, whose foot or top is pulled. */
function pulled(
  base: Pick<Ground, 'scene' | 'shore' | 'thick' | 'miss' | 'k' | 'bench'>,
  edge: { readonly l: number; readonly r: number; readonly t: number; readonly b: number },
  least: number,
  s: Slide,
  steep: number,
): Ground {
  const { k, thick, shore } = base
  const r = clamp(least * 0.265, 62, 150)
  const c = reach(r)
  const deck = DECK * k
  const [flat, sharp] = tilts(s).map((t) => Math.tan(t * rad)) as [number, number]
  // The grip and its groove are under it, in the sand.
  const y = clamp(shore + 30 * k, edge.t + c, Math.min(edge.b - c, edge.b - 74))
  const most = y - edge.t - TALL * k - 8
  const [l, rr] = [edge.l + c, edge.r - c]
  let foot: Point
  let top: Point
  let run: Ground['run']
  const at = footOfPulled(steep)
  const tan = Math.tan(at.deg * rad)
  const out = edge.r - deck - 4 - (s.pull === 'top' ? 62 : 0)
  if (s.pull === 'foot') {
    let high = most
    let x = out
    for (let i = 0; i < 12; i++) {
      x = Math.min(out, rr + high / sharp)
      high = Math.min(most, (x - l) * flat)
    }
    // In the middle of what room there is.
    const spare = Math.max(0, x - high / flat - l)
    x -= spare / 2
    foot = { x: x - high / tan, y }
    top = { x, y: y - high }
    const g = y + thick * 0.5 + 42
    run = { from: { x: x - high / flat, y: g }, to: { x: x - high / sharp, y: g } }
  } else {
    const wide = Math.min(most / sharp, out - l)
    const x = clamp((l + Math.min(rr, out - wide)) / 2, l, Math.min(rr, out - wide))
    foot = { x, y }
    top = { x: x + wide, y: y - wide * tan }
    const g = top.x + deck + 32
    run = { from: { x: g, y: y - wide * flat }, to: { x: g, y: y - wide * sharp } }
  }
  // Its foot and its tower stand on one line, and the angle is counted up from that.
  const stand = y
  return {
    ...base,
    r,
    way: [top, foot, { x: foot.x - 46 * k, y }],
    tower: { x: top.x, w: deck, y: top.y - thick * 0.34 },
    seat: { x: top.x + deck * 0.36, y: top.y - thick * 0.34 },
    face: -1,
    stand,
    land: { x: Math.max(edge.l + 34 * k, foot.x - 66 * k), y: stand + 6 * k },
    run,
  }
}
