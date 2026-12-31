// What the glass does on its own, on the graph (specs/stalls/w09-glass-studio.md GL-22, GL-23): the curve, how hot it is after each
// hour, and what the curve is called. Each keeps clear of what is there.
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { wide } from '../shop/pen.ts'
import {
  about,
  clamp,
  crosses,
  heatNameAt,
  meets,
  offAt,
  round,
  shutAt,
  signAt,
  type Graph,
} from './graph.ts'
import { alone, COOL, lastOf, NOTCH, spotsOf, type Plan, type Round } from './rules.ts'
import { SIGN } from './words.ts'

/** The curve from where the gas goes off, in steps of so many hours, as far as the graph goes or to an hour of it. */
export function curveOf(
  g: Graph,
  r: Round,
  plan: Plan,
  step: number,
  to = r.end,
): readonly Point[] {
  const { gas } = r
  const off = lastOf(plan)
  const out: Point[] = []
  if (gas)
    for (let h = 0; off.h + h <= to + 1e-9; h += step)
      out.push({ x: g.x(off.h + h), y: g.y(alone(gas, off.t, h)) })
  return out
}
export interface Hour {
  readonly at: Point
  readonly t: number
  /** Where its heat is written. */
  readonly word: Rect | null
}
/** A dot to each hour, and what each says. */
export function hoursAlone(g: Graph, r: Round, plan: Plan): readonly Hour[] {
  const { gas } = r
  if (!gas) return []
  const off = lastOf(plan)
  const h = g.size * 1.1
  const dots = curveOf(g, r, plan, 1)
  const [knob, ...rest] = dots
  if (!knob) return []
  const sign = signAt(g, r)
  const taken: Rect[] = [
    offAt(g, plan),
    round(knob, g.r),
    ...rest.map((p) => round(p, 5)),
    heatNameAt(g, r),
    ...(sign ? [sign] : []),
  ]
  const right = Math.min(g.edge, g.side) - 1
  let full = false
  return dots.map((at, k): Hour => {
    const t = alone(gas, off.t, k)
    const w = wide(`${String(Math.round(t))}°`, g.size)
    // Over its dot to the right, and at the end of the graph a little to the left and higher, off the curve. Only where the next one
    // is in the way of all that, under it to the left. From the third hour on it is over its dot or not there, nor any after it.
    const ways: readonly Point[] =
      k === 0
        ? [
            { x: at.x - w / 2 + 12, y: at.y - g.r - g.size * 1.25 },
            // Too near the top for that: beside it, where the curve has gone down.
            { x: at.x + g.r + 4, y: at.y - h * 0.8 },
          ]
        : [
            { x: at.x - w / 2 + 5, y: at.y - h - 7 },
            { x: at.x + 6, y: at.y - h - 3 },
            { x: Math.min(at.x, right - w - 1), y: at.y - h - 9 },
            { x: at.x - w - 3, y: at.y + 5 },
            { x: at.x - w / 2 - 4, y: at.y + 8 },
          ].slice(0, k > 2 ? 3 : 5)
    const spots = k > 4 || full || (g.cramped && k === 0) ? [] : ways.map((p) => ({ ...p, w, h }))
    const word =
      spots.find(
        (q) => q.x + w < right && q.y + h < g.y(COOL) + 2 && !taken.some((o) => meets(q, o)),
      ) ?? null
    if (word) taken.push(word)
    else if (k > 2) full = true
    return { at, t, word }
  })
}
export interface Named {
  readonly rect: Rect
  readonly lines: readonly string[]
}
/** Kept, because a plan is drawn many times over. */
const kept = new WeakMap<Plan, { readonly g: Graph; readonly it: Named | null }>()
/** What the curve is, near it and on nothing. */
export function namedAt(g: Graph, r: Round, plan: Plan): Named | null {
  const was = kept.get(plan)
  if (was?.g === g) return was.it
  const it = find(g, r, plan)
  kept.set(plan, { g, it })
  return it
}
function find(g: Graph, r: Round, plan: Plan): Named | null {
  if (!r.gas || g.cramped || lastOf(plan).t <= COOL + NOTCH) return null
  const { plot, size } = g
  const curve = curveOf(g, r, plan, 0.25)
  const line = spotsOf(plan).map((q) => ({ x: g.x(q.h), y: g.y(q.t) }))
  const keep = [
    offAt(g, plan),
    ...line.map((p) => round(p, g.r + 2)),
    ...hoursAlone(g, r, plan).flatMap((d) => [round(d.at, 5), ...(d.word ? [d.word] : [])]),
    ...g.words.map((w) => about(w.rect, 5)),
    ...(g.rule ? [about(g.rule, 3)] : []),
  ]
  const [under, right] = [g.y(COOL) - 2, Math.min(g.edge, g.side) - 2]
  const shut = shutAt(g, r)
  let best: Named | null = null
  let least = Infinity
  for (const lines of SIGN.alone) {
    const [w, h] = [Math.max(...lines.map((l) => wide(l, size))), size * 1.12 * lines.length]
    for (let x = plot.x + 4; x + w < right; x += 9)
      for (let y = plot.y + 4; y + h < under; y += 7) {
        const q = { x, y, w, h }
        const off = Math.min(
          ...curve
            .slice(2)
            .map((p) => Math.hypot(clamp(p.x, x, x + w) - p.x, clamp(p.y, y, y + h) - p.y)),
        )
        let cost = off + (lines.length - 1) * 14 + (off < 7 ? 300 : 0)
        if (cost >= least) continue
        for (const o of keep) if (meets(q, o, 3)) cost += 300
        for (const [i, p] of line.slice(1).entries()) {
          const from = line[i]
          if (from && crosses(from, p, about(q, 6))) cost += 200
        }
        if (shut && meets(q, shut, 2)) cost += 12
        if (cost < least) [least, best] = [cost, { rect: q, lines }]
      }
  }
  // Where it would lie on something it isn't there: what it is stands on the dot at its start too.
  return least < 280 ? best : null
}
