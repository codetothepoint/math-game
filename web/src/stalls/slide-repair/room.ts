// The playground by the sea (specs/design/world-04/compass-point/eulerwick.md §3): sky, the sea with the lighthouse on its bluff, sea
// grass, and a great pit of sand. Caroline's cart stands at its edge.
import { box, oval, path } from '../../town-games/draw.ts'
import type { Layout } from '../shop/kind.ts'
import { at, n } from './pen.ts'
import { frameOf } from './plan.ts'

const cloud = (x: number, y: number, k: number): string =>
  at(
    x,
    y,
    path('M-46 14Q-58 -2 -38 -8Q-30 -28 -8 -20Q8 -36 26 -18Q48 -20 48 0Q56 12 42 14Z', {
      fill: '#fff',
      w: 0,
      more: 'opacity=".85"',
    }),
    k,
  )
/** What the sea has left in the sand. */
const star = path('M0 -12Q3 -4 12 -4Q5 2 8 11Q1 6 -6 11Q-4 2 -12 -3Q-3 -4 0 -12Z', {
  fill: '#f0936e',
  ink: '#b5532e',
  w: 2.4,
})
const shell =
  path('M-11 3Q-12 -9 0 -10T11 3Q5 7 0 7T-11 3Z', { fill: '#fbe3dc', ink: '#b98a86', w: 2.4 }) +
  path('M0 6V-8M-5 5L-7 -6M5 5L7 -6', { ink: '#d9aca6', w: 2 })
const light = (x: number, y: number, k: number): string =>
  at(
    x,
    y,
    path('M-60 2Q-40 -16 -12 -18H16Q34 -16 48 2Z', { fill: '#fdf9ec', ink: '#8b9aa8', w: 2.4 }) +
      path('M-50 -4Q-30 -18 -10 -20H14Q30 -18 40 -6Q20 -12 2 -12T-50 -4Z', {
        fill: '#8fcc6e',
        w: 0,
      }) +
      path('M-9 -18L-6 -58H6L9 -18Z', { fill: '#fffdf6', ink: '#5b6b7c', w: 2.4 }) +
      path('M-8 -28h16l-.8 -9H-7.3ZM-6.9 -45h13.8l-.7 -8H-6.3Z', { fill: '#f0785a', w: 0 }) +
      box(-5, -67, 10, 9, 2, { fill: '#ffd95e', ink: '#5b6b7c', w: 2.2 }) +
      path('M-7 -67L0 -74L7 -67Z', { fill: '#5b7796', ink: '#3f5266', w: 2.2 }),
    k,
  )
export function room(at0: Layout): string {
  const { view: v } = at0
  const f = frameOf(v, at0.shape)
  const [l, r, t, b] = [v.left - 8, v.right + 8, v.top - 8, v.bottom + 8]
  const [w, y] = [r - l, f.shore]
  const k = Math.max(0.7, Math.min(1.5, Math.min(f.scene.w, f.scene.h) / 400))
  const sea = y - 38 * k
  let tufts = ''
  for (let i = 0, x = l + 6; x < r; i++, x += 21 * k)
    tufts += `M${n(x)} ${n(y - 1)}q${n(-4 * k)} ${n(-9 * k)} ${n(-7 * k)} ${n(-(12 + (i % 3) * 4) * k)}M${n(x)} ${n(y - 1)}q${n(k)} ${n(-12 * k)} ${n((i % 2) * 2)} ${n(-(17 + (i % 4) * 3) * k)}M${n(x)} ${n(y - 1)}q${n(5 * k)} ${n(-8 * k)} ${n(9 * k)} ${n(-(10 + (i % 3) * 3) * k)}`
  let grains = ''
  for (let i = 0; i < 90; i++)
    grains += `M${n(l + ((i * 173) % 997) * (w / 997))} ${n(y + 14 + (((i * 61) % 101) / 101) * (b - y - 14))}h.1`
  const ripple = (x: number, yy: number, a: number): string =>
    `M${n(x)} ${n(yy)}q${n(a / 4)} ${n(-4 * k)} ${n(a / 2)} 0t${n(a / 2)} 0`
  const c = f.scene
  return (
    box(l, t, w, b - t, 0, { fill: '#c4e8f7', w: 0 }) +
    box(l, sea - 46 * k, w, 48 * k, 0, { fill: '#daf1f8', w: 0 }) +
    cloud(c.x + c.w * 0.3, c.y + Math.min(60 * k, c.h * 0.12), k * 0.9) +
    cloud(c.x + c.w * 0.86, c.y + Math.min(96 * k, c.h * 0.2), k * 0.7) +
    (f.way === 'side' ? cloud(c.x * 0.5, 84, 0.8 * k) : '') +
    box(l, sea, w, y - sea + 4, 0, { fill: '#5fb4dc', w: 0 }) +
    path(`M${n(l)} ${n(sea)}H${n(r)}`, { ink: '#3f93bd', w: 2.4 }) +
    path(
      [0.12, 0.34, 0.58, 0.74, 0.93]
        .map((q, i) => ripple(l + w * q, sea + (9 + (i % 2) * 8) * k, 26 * k))
        .join(''),
      { ink: '#a8daf0', w: 2.6 },
    ) +
    light(c.x + c.w - 34 * k, sea + 3, k * 0.8) +
    path(
      `M${n(l)} ${n(y + 2)}V${n(y - 7 * k)}Q${n(l + w * 0.2)} ${n(y - 15 * k)} ${n(l + w * 0.42)} ${n(y - 8 * k)}T${n(l + w * 0.8)} ${n(y - 9 * k)}T${n(r)} ${n(y - 7 * k)}V${n(y + 2)}Z`,
      { fill: '#9bd277', w: 0 },
    ) +
    path(tufts, { ink: '#6db24c', w: 2.8 * k }) +
    box(l, y, w, b - y, 0, { fill: '#f4d99a', w: 0 }) +
    path(`M${n(l)} ${n(y)}H${n(r)}`, { ink: '#c9974a', w: 3 }) +
    path(grains, { ink: '#dfba70', w: 4 }) +
    [0.2, 0.52, 0.83]
      .map((q, i) =>
        oval(l + w * q, y + (b - y) * (0.34 + (i % 2) * 0.3), 60 * k, 6 * k, {
          fill: '#edcb84',
          w: 0,
        }),
      )
      .join('') +
    at(c.x + c.w * 0.8, c.y + c.h - 26 * k, star, k) +
    at(c.x + c.w * 0.44, c.y + c.h - 18 * k, shell, k * 0.9)
  )
}
