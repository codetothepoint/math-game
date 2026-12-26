// The shapes the town games share, as SVG text: flat colours with one dark line round everything, like the stalls.
export const INK = '#2b2230'
const n = (v: number): string => String(Math.round(v * 10) / 10)

export interface Look {
  readonly fill?: string
  readonly ink?: string
  readonly w?: number
  readonly more?: string
}
const look = ({ fill = 'none', ink = INK, w = 5, more = '' }: Look): string =>
  `fill="${fill}" ${w ? `stroke="${ink}" stroke-width="${n(w)}" stroke-linejoin="round" stroke-linecap="round"` : ''} ${more}`

export const path = (d: string, l: Look = {}): string => `<path d="${d}" ${look(l)}/>`
export const line = (points: readonly (readonly [number, number])[], close = true): string =>
  `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}${close ? 'Z' : ''}`
export const oval = (x: number, y: number, rx: number, ry: number, l: Look = {}): string =>
  `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" ${look(l)}/>`
export const box = (x: number, y: number, w: number, h: number, r: number, l: Look = {}): string =>
  `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}" ${look(l)}/>`
export const word = (x: number, y: number, size: number, text: string, fill = INK): string =>
  `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" text-anchor="middle" fill="${fill}">${text}</text>`

export type Mood = 'ok' | 'wow' | 'full' | 'glad'
/** The town's pigeon, facing right, its feet at y = 82. `fat` is 1 for a hungry one. */
export function pigeon(mood: Mood = 'ok', fat = 1): string {
  const low = 46 * (1 + (fat - 1) * 0.75) + 18
  const legs = `M-10 ${n(low - 6)}V82m-9 0h16M18 ${n(low - 6)}V82m-9 0h16`
  return (
    (low < 80
      ? path(legs, { w: 6, ink: '#d9705a' })
      : path('M-19 82h16M9 82h16', { w: 6, ink: '#d9705a' })) +
    path(`M${n(-58 * fat)} 26L${n(-108 * fat)} 6L${n(-100 * fat)} 36Z`, { fill: '#8fa0c0' }) +
    oval(0, 18, 66 * fat, low - 18, { fill: '#b9c3d6' }) +
    path(`M${n(-44 * fat)} 6Q-14 ${n(44 * fat)} 26 14Q-6 -10 ${n(-44 * fat)} 6Z`, {
      fill: '#9dabc6',
    }) +
    path('M34 0Q26 -40 30 -52Q56 -80 80 -54Q88 -20 58 6Z', { fill: '#8fa0c0' }) +
    path('M36 -6Q52 8 66 -4', { w: 7, ink: '#63b59b' }) +
    oval(58, -50, 27, 25, { fill: '#8fa0c0' }) +
    path('M83 -52L106 -44L83 -38Z', { fill: '#f4b63f' }) +
    {
      ok:
        oval(65, -55, 8, 9, { fill: '#fff', w: 3 }) + oval(67, -54, 3.5, 4.5, { fill: INK, w: 0 }),
      wow: oval(65, -56, 11, 12, { fill: '#fff', w: 3 }) + oval(68, -55, 5, 6, { fill: INK, w: 0 }),
      full: path('M56 -54q8 8 16 0', { w: 4 }) + oval(50, -42, 6, 4, { fill: '#f08d8d', w: 0 }),
      glad: path('M56 -50q8 -10 16 0', { w: 4 }) + oval(50, -42, 6, 4, { fill: '#f08d8d', w: 0 }),
    }[mood]
  )
}
