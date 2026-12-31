// The fairground of specs/stalls/w04-paddock-builder.md: the lawn behind everything, the field marked out in squares, and the barn's wall.
import { INK, oval, path } from '../../town-games/draw.ts'
import type { View } from '../../town-games/stage.ts'
import { box } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { sign, words } from '../shop/look.ts'
import type { Cell } from './patches.ts'
import type { Field } from './plan.ts'
import { SQUARE, WALL } from './words.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)

/** The lawn, mown in stripes, under the edge of the big tent. */
export function lawn(v: View): string {
  const [l, r, t, b] = [v.left - 10, v.right + 10, v.top - 10, v.bottom + 10]
  let stripes = ''
  for (let x = Math.floor(l / 120) * 120 - 120; x < r; x += 120)
    stripes += `M${f(x)} ${f(t)}h60L${f(x + 90)} ${f(b)}h-60Z`
  let tufts = ''
  let buds = ''
  for (let i = 0; i < 40; i++) {
    const x = l + ((i * 0.6180339) % 1) * (r - l)
    const y = v.top + 70 + ((i * 0.7548777) % 1) * (b - v.top - 70)
    if (i % 7 === 0)
      buds +=
        [0, 1, 2, 3, 4]
          .map((k) =>
            oval(x + Math.cos(k * 1.257) * 2.6, y + Math.sin(k * 1.257) * 2.6, 1.9, 1.9, {
              fill: i % 2 ? '#fff' : '#ffe2ec',
              w: 0,
            }),
          )
          .join('') + oval(x, y, 1.6, 1.6, { fill: '#f4b63f', w: 0 })
    else tufts += `M${f(x)} ${f(y)}q-3 -3 -3.4 -7m3.4 7v-9m0 9q3 -3 3.4 -7`
  }
  // The scallops of the tent's edge, red and cream.
  let red = ''
  let cream = ''
  const step = 46
  const foot = v.top + v.safe.top + 26
  for (let i = 0, x = Math.floor(l / step) * step; x < r; i++, x += step) {
    const d = `M${f(x)} ${f(t)}V${f(foot)}a${f(step / 2)} 15 0 0 0 ${f(step)} 0V${f(t)}Z`
    if (i % 2) cream += d
    else red += d
  }
  return (
    path(`M${f(l)} ${f(t)}H${f(r)}V${f(b)}H${f(l)}Z`, { fill: '#8fcf68', w: 0 }) +
    path(stripes, { fill: '#9ad874', w: 0 }) +
    path(tufts, { ink: '#74b752', w: 2 }) +
    buds +
    path(`M${f(l)} ${f(foot + 19)}H${f(r)}`, { ink: 'rgba(50,90,30,.22)', w: 12 }) +
    path(red, { fill: '#e4573d', ink: '#8a2c1a', w: 2.6 }) +
    path(cream, { fill: '#fff6e6', ink: '#8a2c1a', w: 2.6 })
  )
}

/** The field, square by square. */
export function squares(g: Field): string {
  const [w, h] = [g.cols * g.s, g.rows * g.s]
  let dark = ''
  for (let i = 0; i < g.cols; i++)
    for (let j = 0; j < g.rows; j++)
      if ((i + j) % 2)
        dark += `M${f(g.x + i * g.s)} ${f(g.y + j * g.s)}h${f(g.s)}v${f(g.s)}h${f(-g.s)}Z`
  let lines = ''
  for (let i = 1; i < g.cols; i++) lines += `M${f(g.x + i * g.s)} ${f(g.y)}v${f(h)}`
  for (let j = 1; j < g.rows; j++) lines += `M${f(g.x)} ${f(g.y + j * g.s)}h${f(w)}`
  return (
    box(g.x, g.y, w, h, 0, { fill: '#c3eb9f', w: 0 }) +
    path(dark, { fill: '#b5e38f', w: 0 }) +
    path(lines, { ink: '#8cc46a', w: 1.8 }) +
    box(g.x, g.y, w, h, 2, { ink: '#6ba44b', w: 3 })
  )
}
/** The grass inside the fence: long and green, so that a square of it is plainly something to eat. */
export function meadow(g: Field, cols: number, rows: number): string {
  let dark = ''
  let tufts = ''
  const u = g.s
  for (let i = 0; i < Math.ceil(cols); i++)
    for (let j = 0; j < Math.ceil(rows); j++) {
      const [x, y] = [g.x + i * u, g.y + j * u]
      const [w, h] = [Math.min(1, cols - i) * u, Math.min(1, rows - j) * u]
      if ((i + j) % 2) dark += `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`
      if (w > u * 0.8 && h > u * 0.8)
        for (const [a, b] of [
          [0.3, 0.44],
          [0.68, 0.8],
        ] as const) {
          const k = u * 0.17
          tufts += `M${f(x + a * u)} ${f(y + b * u)}q${f(-k * 0.6)} ${f(-k * 0.5)} ${f(-k * 0.8)} ${f(-k)}m${f(k * 0.8)} ${f(k)}v${f(-k * 1.35)}m0 ${f(k * 1.35)}q${f(k * 0.6)} ${f(-k * 0.5)} ${f(k * 0.8)} ${f(-k)}`
        }
    }
  let lines = ''
  for (let i = 1; i < cols; i++) lines += `M${f(g.x + i * u)} ${f(g.y)}v${f(rows * u)}`
  for (let j = 1; j < rows; j++) lines += `M${f(g.x)} ${f(g.y + j * u)}h${f(cols * u)}`
  return (
    box(g.x, g.y, cols * u, rows * u, 0, { fill: '#62bd49', w: 0 }) +
    path(dark, { fill: '#57b13f', w: 0 }) +
    path(tufts, { ink: '#3c8f2c', w: Math.max(1.5, u * 0.045) }) +
    path(lines, { ink: '#d9f7b8', w: 2 })
  )
}
/** Some squares in a color of their own, joined where they meet. */
export function patch(g: Field, cells: readonly Cell[], fill: string, t = 1): string {
  const has = new Set(cells.map(String))
  let area = ''
  let edge = ''
  for (const [c, r] of cells) {
    const [x, y, u] = [g.x + c * g.s, g.y + r * g.s, g.s]
    area += `M${f(x)} ${f(y)}h${f(u)}v${f(u)}h${f(-u)}Z`
    const on = (a: number, b: number): boolean => has.has(String([c + a, r + b]))
    if (!on(0, -1)) edge += `M${f(x)} ${f(y)}h${f(u)}`
    if (!on(0, 1)) edge += `M${f(x)} ${f(y + u)}h${f(u)}`
    if (!on(-1, 0)) edge += `M${f(x)} ${f(y)}v${f(u)}`
    if (!on(1, 0)) edge += `M${f(x + u)} ${f(y)}v${f(u)}`
  }
  let inner = ''
  for (const [c, r] of cells) {
    const [x, y, u] = [g.x + c * g.s, g.y + r * g.s, g.s]
    if (has.has(String([c + 1, r]))) inner += `M${f(x + u)} ${f(y + 3)}v${f(u - 6)}`
    if (has.has(String([c, r + 1]))) inner += `M${f(x + 3)} ${f(y + u)}h${f(u - 6)}`
  }
  return (
    `<g opacity="${t.toFixed(2)}">` +
    path(area, { fill, w: 0 }) +
    path(inner, { ink: 'rgba(255,255,255,.6)', w: 2 }) +
    path(edge, { ink: INK, w: 2.6 }) +
    '</g>'
  )
}
const PETALS = ['#ff8fb3', '#ffffff', '#ffd23f', '#b58be8', '#ff9a62'] as const
/** PB §3: a square that nobody needs grows a flower or three. */
export function flowers(x: number, y: number, u: number, i: number, t: number): string {
  let s = ''
  for (const [k, [a, b]] of (
    [
      [0.3, 0.42],
      [0.7, 0.36],
      [0.52, 0.76],
    ] as const
  ).entries()) {
    const grow = Math.max(0, Math.min(1, t * 1.6 - k * 0.3))
    if (grow <= 0) continue
    const r = u * 0.085 * grow
    const [cx, cy] = [x + a * u, y + b * u]
    s +=
      path(`M${f(cx)} ${f(cy)}v${f(u * 0.2 * grow)}`, {
        ink: '#2f7d23',
        w: Math.max(1.6, u * 0.05),
      }) +
      [0, 1, 2, 3, 4]
        .map((q) =>
          oval(
            cx + Math.cos(q * 1.257 - 1.57) * r * 1.25,
            cy + Math.sin(q * 1.257 - 1.57) * r * 1.25,
            r,
            r,
            {
              fill: PETALS[(i * 2 + k) % PETALS.length] ?? '#fff',
              ink: INK,
              w: 1.1,
            },
          ),
        )
        .join('') +
      oval(cx, cy, r * 0.8, r * 0.8, { fill: k === 2 ? '#fff3b0' : '#ffb62e', w: 1.1 })
  }
  return s
}
/** What a square is, ending at x; a little square before it. */
export function edgeLabel(x: number, y: number): string {
  const size = 14
  const from = x - widthOf(SQUARE, size, 700)
  return (
    box(from - 19, y - 12, 13, 13, 1, { fill: '#c3eb9f', ink: '#3f7a27', w: 2.4 }) +
    words(from, y, size, SQUARE, '#25480f')
  )
}
/** PB-18: the barn, seen from the field: red brick under the edge of its roof. */
export function wall(r: Rect): string {
  const { x, y, w, h } = r
  const row = Math.max(8, h / 4)
  let joints = ''
  for (let j = 0; y + 7 + j * row < y + h; j++) {
    const top = y + 7 + j * row
    joints += `M${f(x)} ${f(top)}h${f(w)}`
    for (let i = j % 2 ? 11 : 24; i < w; i += 26)
      joints += `M${f(x + i)} ${f(top)}v${f(Math.min(row, y + h - top))}`
  }
  // Beside its own notice it has the one on the squares, where there is room for both.
  const both = holdsBoth(r)
  const size = Math.max(14, Math.min(19, h * 0.44, both ? (14 * (w - 90)) / noticesWide : 19))
  const notice = (cx: number, text: string, mark = 0): string => {
    const tw = widthOf(text, size, 700) + 20 + mark
    const [top, high] = [y + h / 2 + 2 - size * 0.76, size * 1.52]
    return (
      box(cx - tw / 2, top, tw, high, 6, { fill: '#fffaf0', ink: '#5f2012', w: 2.6 }) +
      (mark
        ? box(cx - tw / 2 + 8, top + high / 2 - 6, 12, 12, 1, {
            fill: '#c3eb9f',
            ink: '#3f7a27',
            w: 2.2,
          })
        : '') +
      sign(cx + mark / 2, y + h / 2 + 2, text, size, '#5f2012')
    )
  }
  const [a, b] = [widthOf(WALL, size, 700) + 20, widthOf(SQUARE, size, 700) + 38]
  const gap = (w - a - b) / 3
  return (
    box(x, y, w, h, 2, { fill: '#cf5f45', w: 0 }) +
    path(joints, { ink: '#a8412c', w: 1.8 }) +
    box(x, y, w, h, 2, { ink: '#5f2012', w: 3 }) +
    box(x - 7, y - 5, w + 14, 10, 4, { fill: '#6f7c8a', ink: '#333c46', w: 2.8 }) +
    (both
      ? notice(x + gap + a / 2, WALL) + notice(x + gap * 2 + a + b / 2, SQUARE, 18)
      : notice(x + w / 2, WALL))
  )
}
const noticesWide = widthOf(WALL, 14, 700) + widthOf(SQUARE, 14, 700)
/** Whether a wall is wide enough for the notice on the squares as well as its own. */
export const holdsBoth = (r: Rect): boolean => r.w > noticesWide + 76
