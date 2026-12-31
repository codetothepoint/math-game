// The fairground round Festival Planner's boards (SH-32): Hedy plans on the grass, among the tents.
import { box, oval, path } from '../../town-games/draw.ts'
import type { Layout } from '../shop/kind.ts'
import { bunting } from '../town-hall-errands/hall.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
/** A striped tent, its foot in the middle at 0, 0, 200 wide and about 190 high. */
function tent(a: string, b: string): string {
  let roof = ''
  let wall = ''
  for (let i = 0; i < 8; i++) {
    const [x0, x1] = [-104 + i * 26, -78 + i * 26]
    const fill = i % 2 ? b : a
    roof += path(`M0 -172L${n(x0)} -84L${n(x1)} -84Z`, { fill, w: 0 })
    wall += path(`M${n(x0 * 0.9)} -84H${n(x1 * 0.9)}V0H${n(x0 * 0.9)}Z`, { fill, w: 0 })
  }
  const ink = '#7d8f86'
  return (
    wall +
    path('M-93.6 -84V0H93.6V-84', { ink, w: 4 }) +
    path('M-20 0L0 -64L20 0Z', { fill: '#6c8a8e', ink, w: 4 }) +
    roof +
    path(
      'M0 -172L-104 -84q13 14 26 0q13 14 26 0q13 14 26 0q13 14 26 0q13 14 26 0q13 14 26 0q13 14 26 0q13 14 26 0Z',
      { ink, w: 4 },
    ) +
    path('M0 -172V-196', { ink, w: 4 }) +
    path('M2 -196L26 -188L2 -180Z', { fill: a, ink, w: 3.4 })
  )
}
export const skyline = ({ view: v, play, shape }: Layout): number =>
  shape === 'wide' && play.h / v.dp < 480
    ? play.y + play.h * 0.2
    : play.y + play.h * (shape === 'wide' ? 0.12 : 0.1)

export function room(l: Layout): string {
  const { view: v, shape } = l
  const [x0, x1] = [v.left - 10, v.right + 10]
  const w = x1 - x0
  const y = skyline(l)
  const { dp } = v
  const cloud = (x: number, cy: number, k: number): string =>
    `<g transform="translate(${n(x)} ${n(cy)}) scale(${n(k)})">${path('M-46 12Q-60 -8 -34 -12Q-30 -34 -6 -28Q12 -42 28 -22Q56 -22 50 12Z', { fill: '#f7fcff', w: 0 })}</g>`
  const at = (k: number, size: number, a: string, b: string): string =>
    `<g transform="translate(${n(x0 + w * k)} ${n(y + 10 * dp)}) scale(${n(size)})">${tent(a, b)}</g>`
  const size = Math.max(0.42, ((y - v.top) / 196) * 0.98)
  let tufts = ''
  for (let i = 0; i < 26; i++) {
    const x = x0 + ((i * 137) % 100) * (w / 100)
    const ty = y + 24 * dp + ((i * 61) % 100) * ((v.bottom - y - 30 * dp) / 100)
    tufts += `M${n(x - 6 * dp)} ${n(ty - 7 * dp)}l${n(4 * dp)} ${n(7 * dp)}M${n(x)} ${n(ty - 10 * dp)}v${n(10 * dp)}M${n(x + 6 * dp)} ${n(ty - 7 * dp)}l${n(-4 * dp)} ${n(7 * dp)}`
  }
  return (
    box(x0, v.top - 10, w, y - v.top + 30, 0, { fill: '#bde5f8', w: 0 }) +
    cloud(x0 + w * 0.33, v.top + 34 * dp, 0.8 * dp) +
    cloud(x0 + w * 0.93, v.top + 30 * dp, 0.7 * dp) +
    path(
      `M${n(x0)} ${n(y + 10)}V${n(y - 26 * dp)}Q${n(x0 + w * 0.14)} ${n(y - 52 * dp)} ${n(x0 + w * 0.3)} ${n(y - 22 * dp)}T${n(x0 + w * 0.62)} ${n(y - 20 * dp)}T${n(x1)} ${n(y - 24 * dp)}V${n(y + 10)}Z`,
      { fill: '#aedcaa', w: 0 },
    ) +
    (shape === 'tall'
      ? at(0.14, size, '#f7d982', '#fff8e6') + at(0.88, size * 0.9, '#f0a497', '#fff8e6')
      : at(0.05, size, '#f0a497', '#fff8e6') +
        at(0.26, size * 0.72, '#a9cdee', '#fff8e6') +
        at(0.9, size * 1.05, '#f7d982', '#fff8e6') +
        at(0.74, size * 0.66, '#bfe0b0', '#fff8e6')) +
    box(x0, y, w, v.bottom - y + 20, 0, { fill: '#9ad67c', w: 0 }) +
    path(`M${n(x0)} ${n(y)}H${n(x1)}`, { ink: '#6fb056', w: 3 * dp }) +
    oval(x0 + w * 0.6, v.bottom - 60 * dp, w * 0.42, 60 * dp, { fill: '#a6de88', w: 0 }) +
    path(tufts, { ink: '#7fc262', w: 2.6 * dp }) +
    bunting(x0, v.top + 6 * dp, x0 + w * 0.5, v.top + 6 * dp, 16 * dp, 10 * dp) +
    bunting(x0 + w * 0.5, v.top + 6 * dp, x1, v.top + 6 * dp, 16 * dp, 10 * dp)
  )
}
