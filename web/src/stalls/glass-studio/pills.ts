// The white pills that say how far each stretch of the plan drops, and in how long (specs/stalls/w09-glass-studio.md GL-04): each near
// the middle of its stretch, and on nothing else. A pill says what that comes to an hour only once the plan has been tried.
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { wide } from '../shop/pen.ts'
import { curveOf, hoursAlone, namedAt } from './curve.ts'
import {
  about,
  clamp,
  coolAt,
  crosses,
  meets,
  offAt,
  onPaper,
  round,
  shutAt,
  type Graph,
} from './graph.ts'
import { spotsOf, stretchesOf, type Plan, type Round } from './rules.ts'
import { dropOf, rateOf } from './words.ts'

export interface Pill {
  readonly rect: Rect
  /** The middle of its stretch. */
  readonly on: Point
  readonly lines: readonly string[]
}
export interface Around {
  /** The stretches that say what they come to an hour. */
  readonly rates?: readonly number[]
  /** What else to keep clear. */
  readonly more?: readonly Rect[]
  /** As far as which hour the curve is drawn: 0 for none of it. */
  readonly curve: number
}
const between = (a: Rect, p: Point): number =>
  Math.hypot(clamp(p.x, a.x, a.x + a.w) - p.x, clamp(p.y, a.y, a.y + a.h) - p.y)

export function pillsOf(
  g: Graph,
  r: Round,
  plan: Plan,
  { rates = [], more = [], curve }: Around,
): readonly Pill[] {
  const spots = spotsOf(plan).map((s) => ({ x: g.x(s.h), y: g.y(s.t) }))
  const { size } = g
  const shut = shutAt(g, r)
  const facts = [...g.words.map((w) => w.rect), ...(g.rule ? [g.rule] : [])]
  const keep: Rect[] = [...more, ...facts.map((q) => about(q, 5))]
  /** Round, so that a pill may be at the corner of what is about them. */
  const dots = spots.map((p) => round(p, g.r + 2))
  const line: Point[] = []
  const along = (a: Point, b: Point): void => {
    const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 9))
    for (let i = 0; i <= n; i++)
      line.push({ x: a.x + ((b.x - a.x) * i) / n, y: a.y + ((b.y - a.y) * i) / n })
  }
  const joined = (ps: readonly Point[]): void => {
    ps.slice(1).forEach((p, i) => {
      const from = ps[i]
      if (from) along(from, p)
    })
  }
  joined(spots)
  /** What a line from a pill to its stretch may not run through. */
  const words = [...facts]
  if (r.gas) {
    keep.push(offAt(g, plan))
    words.push(offAt(g, plan))
  }
  if (curve) {
    joined(curveOf(g, r, plan, 1, Math.min(curve, r.end)))
    for (const d of hoursAlone(g, r, plan)) {
      if (d.at.x > g.x(curve) + 1) break
      keep.push(round(d.at, 6))
      if (d.word) words.push(d.word)
      if (d.word) keep.push(d.word)
    }
    const named = curve >= r.end ? namedAt(g, r, plan) : null
    if (named) {
      keep.push(named.rect)
      words.push(named.rect)
    }
  }
  const cool = coolAt(g, plan)
  if (cool) keep.push(cool.rect)

  let out = new Map<number, Pill>()
  function spotFor(
    lines: readonly string[],
    m: Point,
  ): { readonly rect: Rect; readonly cost: number } {
    const w = Math.max(...lines.map((t, n) => wide(t, n ? size * 1.12 : size))) + size * 1.05
    const h = lines.length > 1 ? size * 2.75 : size * 1.6
    let best: Rect = { x: m.x, y: m.y, w, h }
    let least = Infinity
    // The nearest places first: once a place is found that beats all that are further off, it is the one.
    const ways: { q: Rect; far: number }[] = []
    for (let dy = -170; dy <= 170; dy += 6)
      for (let dx = -210; dx <= 210; dx += 8) {
        const q = { x: m.x + dx - w / 2, y: m.y + dy - h / 2, w, h }
        if (!onPaper(g, q)) continue
        // Over the line rather than under it.
        const off = between(q, m)
        // A long tie is worse than two short ones.
        const far = off + Math.max(0, off - 50) * 2 + Math.hypot(dx, dy) * 0.12 + (dy > 0 ? 9 : 0)
        ways.push({ q, far })
      }
    ways.sort((a, b) => a.far - b.far)
    for (const { q, far } of ways) {
      if (far >= least) break
      let cost = far
      if (shut && meets(q, shut, 2)) cost += 16
      // To come too near to something is bad, and to lie on it a lot worse.
      for (const o of keep) if (meets(q, o, 3)) cost += meets(q, o, -3) ? 900 : 350
      for (const o of dots) if (meets(q, o, 3)) cost += meets(q, o, -8) ? 900 : 350
      for (const o of out.values()) if (meets(q, o.rect, 5)) cost += 1500
      for (const o of facts) if (meets(q, o, 2)) cost += 2000
      if (cost >= least) continue
      for (const p of line)
        if (p.x > q.x - 5 && p.x < q.x + w + 5 && p.y > q.y - 5 && p.y < q.y + h + 5) cost += 26
      if (cost >= least) continue
      const near = { x: clamp(m.x, q.x, q.x + w), y: clamp(m.y, q.y, q.y + h) }
      for (const o of words) if (crosses(near, m, o)) cost += 250
      // Nor may it run through another pill, or one through that.
      for (const o of out.values()) {
        const on = { x: clamp(o.on.x, o.rect.x, o.rect.x + o.rect.w), y: 0 }
        on.y = clamp(o.on.y, o.rect.y, o.rect.y + o.rect.h)
        if (crosses(near, m, o.rect) || crosses(on, o.on, q)) cost += 500
      }
      if (cost < least) [least, best] = [cost, q]
    }
    return { rect: best, cost: least }
  }
  /** Places them all, one after the other, and says how badly they stand. */
  function placed(order: readonly number[]): number {
    out = new Map()
    let sum = 0
    for (const i of order) {
      const [a, b, s] = [spots[i], spots[i + 1], stretches[i]]
      if (!a || !b || !s) continue
      const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
      const rate = `= ${rateOf(s)} an hour`
      // With its rate it is two lines high. Where that has no room by its stretch, the rate stands alone.
      const said = [[dropOf(s), rate], [rate.slice(2)]]
      const ways = !rates.includes(i) ? [[dropOf(s)]] : g.cramped ? said.slice(1) : said
      let pick: { rect: Rect; cost: number; lines: readonly string[] } | null = null
      for (const lines of ways) {
        const it = spotFor(lines, m)
        if (!pick || (pick.cost > 60 && it.cost < pick.cost)) pick = { ...it, lines }
      }
      if (!pick) continue
      out.set(i, { rect: pick.rect, on: m, lines: pick.lines })
      sum += pick.cost
    }
    return sum
  }
  const stretches = stretchesOf(plan)
  // The shortest have the least room, and choose first; where that leaves one of the others badly off, the longest do.
  const order = [...stretches.keys()].toSorted(
    (a, b) => (stretches[a]?.hours ?? 0) - (stretches[b]?.hours ?? 0),
  )
  const cost = placed(order)
  if (cost > 90 * order.length && order.length > 1) {
    const was = out
    if (placed(order.toReversed()) >= cost) out = was
  }
  return [...out.entries()].toSorted(([a], [b]) => a - b).map(([, p]) => p)
}
/** How far the pills stand from their stretches, all together, and a lot more where one lies on a limit or on what is in `off`. */
export const strayOf = (g: Graph, pills: readonly Pill[], off: readonly Rect[]): number =>
  pills.reduce((sum, { rect: q, on }) => {
    const others = [
      ...g.words.map((w) => w.rect),
      ...off,
      ...pills.flatMap((o) => (o.rect === q ? [] : [o.rect])),
    ]
    return sum + 1000 * others.filter((o) => meets(q, o)).length + between(q, on)
  }, 0)
