// How an answer is seen to go to the order (specs/stalls/w04-town-hall-errands.md TE-09): a small arrow that leaves the tag for
// the order's empty number, and a soft light round that. It says that it can, and never whether it is time to.
import { box, line, path } from '../../town-games/draw.ts'
import { ease, type Point } from '../../town-games/stage.ts'
import { MADE } from '../shop/look.ts'
import type { Plan } from './plan.ts'

/** How long it takes from one arrow to the next, and how long one is on its way, in seconds. */
export const WAY = 3
const GOES = 1.7
const clamp = (v: number): number => Math.max(0, Math.min(1, v))
const s1 = (v: number): string => v.toFixed(1)

/** `t`: seconds since the arrow left, or null where nothing moves: then it stands where it starts. */
export function wayTo({ left, number: r, at: { shape } }: Plan, t: number | null): string {
  const a: Point = { x: left.x + left.w * 0.5, y: left.y - 14 }
  // From the left where the order stands beside the machine, and from above where it hangs under it.
  const under = shape === 'tall'
  const b: Point = under ? { x: r.x + r.w / 2, y: r.y - 26 } : { x: r.x - 22, y: r.y + r.h / 2 }
  const over: Point = under
    ? { x: b.x + 10, y: a.y - 190 }
    : { x: a.x + (b.x - a.x) * 0.55, y: Math.min(a.y, b.y) - 130 }
  const go = t === null ? 0.07 : 0.05 + 0.95 * ease(clamp(t / GOES))
  const on = (u: number): Point => ({
    x: (1 - u) ** 2 * a.x + 2 * u * (1 - u) * over.x + u * u * b.x,
    y: (1 - u) ** 2 * a.y + 2 * u * (1 - u) * over.y + u * u * b.y,
  })
  const p = on(go)
  const next = on(Math.min(1.001, go + 0.02))
  const turn = (Math.atan2(next.y - p.y, next.x - p.x) * 180) / Math.PI
  const seen = t === null ? 1 : Math.min(clamp(t * 4), clamp((GOES + 0.25 - t) * 4))
  // The light is brightest as the arrow comes.
  const light = t === null ? 0.7 : 0.25 + 0.6 * Math.sin(clamp((t - GOES * 0.6) / 1.6) * Math.PI)
  // What it leaves behind it, so that it is seen to come from the tag.
  const back = Math.max(0, go - 0.34)
  const trail = line(
    Array.from({ length: 9 }, (_, i): readonly [number, number] => {
      const { x, y } = on(back + ((go - back) * i) / 8)
      return [x, y]
    }),
    false,
  )
  const arrow = 'M-17 0H12M0 -12L13 0L0 12'
  return (
    `<g opacity="${light.toFixed(2)}">${box(r.x - 6, r.y - 6, r.w + 12, r.h + 12, 21, { ink: '#6fb3f2', w: 7 })}</g>` +
    (seen > 0
      ? `<g opacity="${seen.toFixed(2)}">` +
        path(trail, { ink: 'rgba(255,255,255,.5)', w: 9 }) +
        path(trail, { ink: '#6fb3f2', w: 4.6, more: 'stroke-dasharray="1 11"' }) +
        `<g transform="translate(${s1(p.x)} ${s1(p.y)}) rotate(${s1(turn)})">` +
        path(arrow, { ink: '#fff', w: 17 }) +
        path(arrow, { ink: MADE, w: 8.5 }) +
        '</g></g>'
      : '')
  )
}
