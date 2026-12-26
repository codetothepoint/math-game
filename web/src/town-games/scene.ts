// What is behind a town game up close: the part of town where it stands (specs/town-games.md TG-28), so that leaning in stays in
// the same place. Paler than the pieces, so that those stand out. Everything is in the drawing's own units and fills the window.
import { box as rect, oval, path } from './draw.ts'
import type { View } from './stage.ts'

const N = (v: number): string => v.toFixed(0)
const across = (v: View): [x: number, w: number] => [v.left - 10, v.right - v.left + 20]
const times = (n: number, f: (i: number) => string): string =>
  Array.from({ length: Math.max(0, Math.ceil(n)) }, (_, i) => f(i)).join('')
/** The same scatter every time: how far along its range the ith thing is. */
const spread = (i: number, by = 0.618): number => (i * by) % 1
const mixed = (i: number, j: number): number =>
  Math.abs(Math.sin(i * 12.9898 + j * 78.233) * 437.58) % 1

export const fill = (v: View, colour: string, from = v.top - 10, to = v.bottom + 10): string => {
  const [x, w] = across(v)
  return to > from ? rect(x, from, w, to - from, 0, { fill: colour, w: 0 }) : ''
}

/** Sky down to `y`, with a cloud or two. */
export function sky(v: View, y: number): string {
  const [x, w] = across(v)
  return (
    fill(v, '#c6e9f6', v.top - 10, y) +
    [0.16, 0.66, 0.95]
      .map((f, i) => {
        const [cx, cy] = [x + f * w, v.top + 100 + (i % 2) * 80]
        return cy > y - 90
          ? ''
          : path(`M${N(cx - 60)} ${N(cy)}q-6 -30 26 -32q12 -28 44 -16q32 -6 32 24q22 4 10 24Z`, {
              fill: '#ffffff',
              w: 0,
            })
      })
      .join('')
  )
}

/** The town's trees along the skyline, standing on `y`. */
export function trees(v: View, y: number, size = 1): string {
  const [x, w] = across(v)
  const step = 128 * size
  return times(w / step + 1, (i) => {
    const [cx, r] = [x + i * step + spread(i) * 50 * size, (62 + spread(i, 0.37) * 34) * size]
    return (
      rect(cx - 8 * size, y - 50 * size, 16 * size, 56 * size, 0, { fill: '#c79a72', w: 0 }) +
      oval(cx, y - 40 * size - r, r, r * 1.05, {
        fill: ['#a4d794', '#93cb8b', '#b3e09c'][i % 3] ?? '',
        w: 0,
      }) +
      oval(cx - r * 0.2, y - 52 * size - r * 1.1, r * 0.6, r * 0.55, { fill: '#c0e8aa', w: 0 })
    )
  })
}

/** Roofs over the trees, and the clock tower. */
export function roofs(v: View, y: number): string {
  const [x, w] = across(v)
  const house = (cx: number, wall: string, roof: string): string =>
    rect(cx - 62, y - 84, 124, 90, 0, { fill: wall, w: 0 }) +
    path(`M${N(cx - 80)} ${N(y - 80)}L${N(cx)} ${N(y - 150)}L${N(cx + 80)} ${N(y - 80)}Z`, {
      fill: roof,
      w: 0,
    }) +
    rect(cx - 16, y - 66, 32, 34, 3, { fill: '#e6f5fb', w: 0 })
  const tower = x + w * 0.8
  return (
    rect(tower - 34, y - 230, 68, 236, 0, { fill: '#f3cdb8', w: 0 }) +
    path(
      `M${N(tower - 48)} ${N(y - 226)}L${N(tower)} ${N(y - 300)}L${N(tower + 48)} ${N(y - 226)}Z`,
      { fill: '#e39a86', w: 0 },
    ) +
    oval(tower, y - 190, 22, 22, { fill: '#fffaf0', ink: '#c98c78', w: 4 }) +
    path(`M${N(tower)} ${N(y - 204)}v14h10`, { ink: '#8a6a5c', w: 4 }) +
    house(x + w * 0.16, '#fbe6c8', '#a9c6e0') +
    house(x + w * 0.45, '#f6dfe6', '#9fd3cb')
  )
}

/** Grass from `y` down, with tufts. */
export function grass(v: View, y: number, colour = '#b4e09c'): string {
  const [x, w] = across(v)
  return (
    fill(v, colour, y) +
    times(v.bottom > y ? 22 : 0, (i) => {
      const [tx, ty] = [x + spread(i) * w, y + 26 + spread(i, 0.7548) * (v.bottom - y - 26)]
      return path(`M${N(tx)} ${N(ty)}l-5 -12M${N(tx)} ${N(ty)}v-15M${N(tx)} ${N(ty)}l6 -11`, {
        ink: '#8fcb78',
        w: 4,
      })
    })
  )
}

/** The town's paving, from `y` down. */
export function paving(v: View, y = v.top - 10): string {
  const slabs: string[] = []
  for (let j = Math.floor(y / 96); j * 96 < v.bottom + 10; j++)
    for (let i = Math.floor(v.left / 150) - 1; i * 150 < v.right + 10; i++) {
      const top = Math.max(y, j * 96)
      const high = j * 96 + 90 - top
      if (high > 12)
        slabs.push(
          rect(i * 150 + (j % 2 ? 75 : 0), top, 144, high, Math.min(12, high / 2), {
            fill: ['#f9e3b6', '#fcebc6', '#f6dba8'][Math.abs(i * 5 + j * 3) % 3] ?? '',
            w: 0,
          }),
        )
    }
  return fill(v, '#ecd09a', y) + slabs.join('')
}

/** A brick wall down to `y`, right across or from `left` on. */
export function bricks(v: View, y: number, left = v.left - 10): string {
  if (y <= v.top) return '' // it is above the window
  const [x, w] = [left, v.right + 10 - left]
  const [long, high] = [96, 44]
  const some: string[] = []
  for (let j = 1; y - j * high > v.top - high; j++)
    for (let i = 0; i * long < w + long; i++)
      if (mixed(i, j) < 0.3 && (i > 0 || j % 2 === 0))
        some.push(
          rect(x + i * long - (j % 2 ? long / 2 : 0), y - j * high, long - 10, high - 10, 6, {
            fill: mixed(j, i) < 0.5 ? '#eeb19d' : '#dd937d',
            w: 0,
          }),
        )
  return rect(x, v.top - 10, w, y - v.top + 10, 0, { fill: '#e6a28d', w: 0 }) + some.join('')
}

/** Painted boards down to `y`. */
export function boards(v: View, y: number, colour: string, line: string): string {
  const [x, w] = across(v)
  return (
    fill(v, colour, v.top - 10, y) +
    times((y - v.top) / 70, (i) =>
      path(`M${N(x)} ${N(y - 70 * (i + 1))}h${N(w)}`, { ink: line, w: 5 }),
    )
  )
}

/** A striped awning across the top of the window, or from `left` on, its scallops hanging to about `y`. */
export function awning(v: View, y: number, a: string, left = v.left - 10): string {
  const [x, w] = [left, v.right + 10 - left]
  const b = '#fff6e6'
  const step = 92
  return times(w / step, (i) =>
    path(
      `M${N(x + i * step)} ${N(v.top - 12)}V${N(y)}a${N(step / 2)} 30 0 0 0 ${N(step)} 0V${N(v.top - 12)}Z`,
      { fill: i % 2 ? b : a, ink: '#8a6a5c', w: 4 },
    ),
  )
}

/** A white garden fence standing on `y`. */
export function fence(v: View, y: number): string {
  const [x, w] = across(v)
  const rail = { fill: '#fffdf6', ink: '#cdbfa6', w: 4 }
  return (
    rect(x, y - 92, w, 16, 0, rail) +
    rect(x, y - 46, w, 16, 0, rail) +
    times(w / 86, (i) => path(`M${N(x + 20 + i * 86)} ${N(y)}v-112l14 -16l14 16v112Z`, rail))
  )
}

/** Rows of star tiles, as on the wall in the square. */
export function tiles(v: View): string {
  const step = 118
  const star = (x: number, y: number, r: number): string =>
    path(
      `M${Array.from({ length: 16 }, (_, i) => {
        const [a, d] = [(i * Math.PI) / 8, i % 2 ? r * 0.72 : r]
        return `${N(x + Math.sin(a) * d)} ${N(y - Math.cos(a) * d)}`
      }).join('L')}Z`,
      { fill: '#fdf0cf', w: 0 },
    )
  const all: string[] = []
  for (let j = Math.floor(v.top / step) - 1; j * step < v.bottom; j++)
    for (let i = Math.floor(v.left / step) - 1; i * step < v.right; i++) {
      const [x, y] = [i * step, j * step]
      all.push(
        rect(x + 4, y + 4, step - 8, step - 8, 8, {
          fill: (i + j) % 2 ? '#6fb4cf' : '#8fd0c4',
          w: 0,
        }) + star(x + step / 2, y + step / 2, 36),
      )
    }
  return fill(v, '#4f93b8') + all.join('')
}
