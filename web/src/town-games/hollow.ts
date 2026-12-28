// What Halflife Hollow's games are drawn with up close: its rock, its glass and its green behind them (specs/town-games.md TG-28).
import { box as rect, INK, oval, path } from './draw.ts'
import { fill, grass } from './scene.ts'
import type { View } from './stage.ts'

const N = (v: number): string => v.toFixed(0)
const wide = (v: View): [x: number, w: number] => [v.left - 10, v.right - v.left + 20]

/** The layered rock under the rim, down to `y`, each layer a little uneven. */
export function rock(v: View, y: number, high = 170): string {
  const [x, w] = wide(v)
  const layers = ['#f0d9b4', '#e8b9a0', '#e2a48b', '#f3e4cb', '#dc9a84']
  const step = high / layers.length
  return (
    fill(v, '#e8b9a0', v.top - 10, y) +
    fill(v, '#f4dcae', v.top - 10, y - high + 4) +
    layers
      .map((c, i) => {
        const top = y - high + i * step
        return path(
          `M${N(x)} ${N(top + (i % 2 ? 6 : -4))}Q${N(x + w * 0.3)} ${N(top - 9)} ${N(x + w * 0.55)} ${N(top + 3)}T${N(x + w)} ${N(top - 5)}V${N(y)}H${N(x)}Z`,
          { fill: c, w: 0 },
        )
      })
      .join('')
  )
}
/** Tall dark trees and round ones, standing on `y`. */
export function cypresses(v: View, y: number): string {
  const [x, w] = wide(v)
  return Array.from({ length: Math.ceil(w / 210) + 1 }, (_, i) => {
    const cx = x + 60 + i * 210 + ((i * 67) % 50)
    return i % 3 === 1
      ? rect(cx - 7, y - 40, 14, 44, 0, { fill: '#b79a86', w: 0 }) +
          oval(cx, y - 84, 50, 50, { fill: '#b9cfa6', w: 0 }) +
          oval(cx - 10, y - 98, 30, 28, { fill: '#cadbb7', w: 0 })
      : rect(cx - 5, y - 20, 10, 24, 0, { fill: '#b79a86', w: 0 }) +
          path(
            `M${N(cx)} ${N(y - 190)}Q${N(cx + 34)} ${N(y - 70)} ${N(cx + 20)} ${N(y - 14)}H${N(cx - 20)}Q${N(cx - 34)} ${N(y - 70)} ${N(cx)} ${N(y - 190)}Z`,
            { fill: '#93b9a8', w: 0 },
          )
  }).join('')
}
/** The Culture Room's arcade beyond its terrace, whose pale stone begins at `y`. */
export function terrace(v: View, y: number): string {
  const [x, w] = wide(v)
  const first = x + w * 0.52
  const arches = Array.from({ length: 4 }, (_, i) => {
    const a = first + 30 + i * 190
    return (
      path(`M${N(a)} ${N(y - 12)}V${N(y - 120)}a70 74 0 0 1 140 0V${N(y - 12)}Z`, {
        fill: '#d7ebe9',
        ink: '#cbb9a8',
        w: 7,
      }) +
      rect(a + 3, y - 62, 134, 50, 0, { fill: '#efe6da', w: 0 }) +
      ['#efd9a0', '#bcdccf', '#eec3ad']
        .map((c, n) =>
          path(`M${N(a + 22 + n * 38)} ${N(y - 62)}h26l-9 -30v-12h-8v12Z`, { fill: c, w: 0 }),
        )
        .join('')
    )
  }).join('')
  return (
    rock(v, y - 60) +
    grass(v, y - 70, '#c5d3a9') +
    cypresses({ ...v, right: first }, y - 40) +
    rect(first, y - 240, x + w - first, 240, 0, { fill: '#f1e4d3', w: 0 }) +
    rect(first - 14, y - 262, x + w - first + 14, 30, 0, { fill: '#a9c0cb', w: 0 }) +
    arches +
    // a low wall at the end of the terrace, and its paving
    rect(x, y - 44, first - x, 46, 0, { fill: '#ebdfcf', w: 0 }) +
    rect(x, y - 52, first - x, 14, 0, { fill: '#f8f0e3', w: 0 }) +
    fill(v, '#f6ecdc', y) +
    path(
      Array.from({ length: 9 }, (_, i) => {
        const a = x + (w * i) / 8
        return `M${N(a)} ${N(y)}L${N(x + w / 2 + (a - x - w / 2) * 1.7)} ${N(v.bottom + 10)}`
      }).join(''),
      { ink: '#e6d8c4', w: 4 },
    )
  )
}
/** The Timber Lab's front across its yard: boards, a door and a stack of beams. The grass begins at `y`. */
export function timberYard(v: View, y: number): string {
  const [x, w] = wide(v)
  const left = x + w * 0.34
  const long = Math.min(620, x + w - left)
  const top = Math.max(v.top - 10, y - 300)
  return (
    rock(v, y, 190) +
    cypresses({ ...v, right: left }, y) +
    rect(left, top, long, y - top, 0, { fill: '#d8bda9', w: 0 }) +
    path(
      Array.from(
        { length: Math.ceil(long / 44) },
        (_, i) => `M${N(left + i * 44)} ${N(top)}V${N(y - 14)}`,
      ).join(''),
      { ink: '#c9aa95', w: 4 },
    ) +
    rect(left - 6, y - 20, long + 12, 22, 0, { fill: '#e4d9cd', w: 0 }) +
    path(`M${N(left + 70)} ${N(y - 4)}V${N(y - 150)}a56 60 0 0 1 112 0V${N(y - 4)}Z`, {
      fill: '#b08a7a',
      ink: '#e9ddd0',
      w: 12,
    }) +
    oval(left + 126, y - 156, 17, 17, { fill: '#f1d9a0', w: 0 }) +
    rect(left + 250, y - 180, 130, 100, 4, { fill: '#d5e7ea', ink: '#eee3d6', w: 10 }) +
    [0, 1, 2]
      .map((i) =>
        oval(left + 460 + (i % 2) * 52 + (i > 1 ? 26 : 0), y - 34 - (i > 1 ? 44 : 0), 26, 26, {
          fill: '#e5c9a6',
          ink: '#cfa985',
          w: 6,
        }),
      )
      .join('') +
    grass(v, y, '#c3d3a4')
  )
}

/** An amoeba about 28 across, its middle at 0. How it bulges goes by which one it is. */
export function amoeba(i: number, mood: 'ok' | 'glad' = 'ok'): string {
  const bulge = (n: number): number => 13 + 2.6 * Math.sin(i * 2.3 + n * 1.9)
  const points = Array.from({ length: 7 }, (_, n) => {
    const [a, r] = [(n / 7) * Math.PI * 2, bulge(n)]
    return [Math.cos(a) * r, Math.sin(a) * r] as const
  })
  const mid = (n: number): string => {
    const [a, b] = [points[n % 7] ?? [0, 0], points[(n + 1) % 7] ?? [0, 0]]
    return `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`
  }
  const body = points
    .map((_, n) => {
      const p = points[(n + 1) % 7] ?? [0, 0]
      return `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(n + 1)}`
    })
    .join('')
  return (
    path(`M${mid(0)}${body}Z`, { fill: '#7cc7a6', ink: '#256350', w: 2.2 }) +
    oval(2, 5, 3.6, 3, { fill: '#4fa283', w: 0 }) +
    (mood === 'glad'
      ? path('M-6.500 -2q2 -3.400 4 0M2.500 -2q2 -3.400 4 0', { ink: INK, w: 1.6 })
      : oval(-4.4, -2.6, 1.5, 1.9, { fill: INK, w: 0 }) +
        oval(4.4, -2.6, 1.5, 1.9, { fill: INK, w: 0 }))
  )
}
/** A dropper pointing down, its tip at 0. */
export const dropper = (): string =>
  path('M-3 0L-10 -34V-150H10V-34L3 0Z', { fill: '#e9f4f4', w: 4 }) +
  rect(-15, -162, 30, 18, 5, { fill: '#8c97a8', w: 4 }) +
  path('M-15 -162Q-26 -212 0 -226Q26 -212 15 -162Z', { fill: '#d9705a', w: 4 }) +
  path('M-5 -48V-130', { ink: '#ffffff', w: 4 })
