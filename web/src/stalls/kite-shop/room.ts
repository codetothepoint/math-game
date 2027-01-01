// The room of the Kite Shop (specs/stalls/w04-kite-shop.md §2, SH-32): a wooden floor, a teal wall, and a window on a windy day.
import { box, oval, path } from '../../town-games/draw.ts'
import type { Layout, Rect } from '../shop/kind.ts'
import { wall } from '../shop/look.ts'
import { n, rect, right } from './pen.ts'
import { base } from './plan.ts'

const TEAL = {
  wall: '#bfe6df',
  stripe: '#b0ded6',
  panel: '#5db3a7',
  groove: '#469a8f',
  floor: '#dba468',
}
/** A window with the bluff and the wind in it. */
function pane(r: Rect): string {
  const id = `sky${n(r.w)}`
  const cloud = (x: number, y: number, k: number): string =>
    path(
      `M${n(x)} ${n(y)}q${n(2 * k)} ${n(-12 * k)} ${n(14 * k)} ${n(-9 * k)}q${n(8 * k)} ${n(-12 * k)} ${n(20 * k)} ${n(-2 * k)}q${n(13 * k)} 0 ${n(12 * k)} ${n(11 * k)}Z`,
      { fill: '#fff', w: 0 },
    )
  const gust = (x: number, y: number, k: number): string =>
    path(
      `M${n(x)} ${n(y)}h${n(30 * k)}q${n(12 * k)} 0 ${n(11 * k)} ${n(-8 * k)}t${n(-9 * k)} ${n(-2 * k)}`,
      { ink: '#fff', w: 3 },
    )
  return (
    `<clipPath id="${id}"><rect x="${n(r.x)}" y="${n(r.y)}" width="${n(r.w)}" height="${n(r.h)}" rx="8"/></clipPath>` +
    `<g clip-path="url(#${id})">` +
    box(r.x, r.y, r.w, r.h, 0, { fill: '#9fdcf7', w: 0 }) +
    cloud(r.x + r.w * 0.08, r.y + r.h * 0.34, r.w / 130) +
    cloud(r.x + r.w * 0.56, r.y + r.h * 0.24, r.w / 170) +
    gust(r.x + r.w * 0.46, r.y + r.h * 0.5, r.w / 120) +
    path(
      `M${n(r.x)} ${n(r.y + r.h * 0.72)}q${n(r.w * 0.3)} ${n(-r.h * 0.2)} ${n(r.w * 0.6)} 0t${n(r.w * 0.5)} ${n(-r.h * 0.04)}V${n(r.y + r.h)}H${n(r.x)}Z`,
      { fill: '#8fcf6c', w: 0 },
    ) +
    '</g>' +
    box(r.x, r.y, r.w, r.h, 8, { ink: '#fff6e0', w: 9 }) +
    (r.w < 90
      ? ''
      : path(`M${n(r.x + r.w / 2)} ${n(r.y)}V${n(r.y + r.h)}`, { ink: '#fff6e0', w: 6 })) +
    box(r.x - 4.5, r.y - 4.5, r.w + 9, r.h + 9, 11, { ink: '#2b6b62', w: 2.6 }) +
    box(r.x - 12, r.y + r.h + 3, r.w + 24, 9, 4, { fill: '#fff6e0', ink: '#2b6b62', w: 2.6 })
  )
}
export function room({ shape, view }: Layout): string {
  const q = base(view, shape)
  const { left, bottom } = view
  const line = shape === 'wide' ? q.floor : q.place.keeper.y - 26 * q.place.keeper.k
  const s = q.says
  const shop = wall(view, Math.min(line, bottom - 14), TEAL, shape === 'wide' ? 70 * q.u : 64)
  // KS-07: a window that nothing lies over: over what the child says, or a small one beside it and over Gertrude.
  const [x, y] = [left + view.safe.left + 22, q.place.say.y + q.place.say.h + 21]
  const size = { w: s.x - 12 - x - 12, h: q.place.keeper.y - 112 * q.place.keeper.k - y - 8 }
  const window =
    shape === 'wide' && !q.small && size.w > 40
      ? pane(
          s.h > 290
            ? rect(x, y, right(s) - x - 12, Math.min((right(s) - x) * 0.8, s.h - 190))
            : rect(x, y, size.w, Math.max(44, Math.min(size.h, size.w * 1.1))),
        )
      : ''
  // A rag rug under them.
  const rug =
    shape === 'wide' && !q.small
      ? oval((q.wall.x + left) / 2, q.place.keeper.y - 3, (q.wall.x - left) * 0.46, 11 * q.u, {
          fill: '#f2a24a',
          ink: '#9c5a14',
          w: 3,
        }) +
        oval((q.wall.x + left) / 2, q.place.keeper.y - 3, (q.wall.x - left) * 0.36, 7 * q.u, {
          ink: '#ffe0a8',
          w: 3,
        })
      : ''
  return shop + window + rug
}
