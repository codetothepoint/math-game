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
/**
 * PB-18: the barn, seen from the field: a roof of shingles over red boards with white trim, its big door shut and a window full of hay.
 * Its one notice is in the middle of what they leave.
 */
export function wall(r: Rect): string {
  const { x, y, w, h } = r
  const eave = y + h * 0.3
  const [foot, high] = [y + h, y + h - eave]
  const white = { fill: '#fffaf0', ink: '#5f2012', w: 2.2 }
  let boards = ''
  for (let i = 12; i < w - 4; i += 12) boards += `M${f(x + i)} ${f(eave)}V${f(foot)}`
  // The shingles, in rows, each half a one further than the row over it.
  const rows = h > 60 ? 3 : 2
  const row = (eave - y) / rows
  let tiles = ''
  for (let j = 0; j < rows; j++) {
    const top = y + j * row
    // The roof is wider at its foot.
    const [a, b] = [j, j + 0.5].map((q) => x + 6 - (q / rows) * 15)
    if (j) tiles += `M${f(a ?? x)} ${f(top)}H${f(2 * x + w - (a ?? x))}`
    for (let i = j % 2 ? 2 : 11; i < w + 8; i += 18) {
      const at = x - 6 + i
      if (at > (b ?? x) + 4 && at < 2 * x + w - (b ?? x) - 4)
        tiles += `M${f(at)} ${f(top)}v${f(row)}`
    }
  }
  const size = Math.max(14, Math.min(17, h * 0.22))
  const tw = widthOf(WALL, size, 700) + 18
  // The door has what it needs first, and then the window.
  const doorH = high - 4
  const doorW = Math.min(doorH * 1.7, 96, w - tw - 34)
  const paneH = high * 0.56
  const paneW = Math.min(paneH * 1.25, 52)
  const both = w - tw - doorW - paneW > 70
  const doorX = x + w - doorW - (both ? w * 0.06 : 11)
  const paneX = x + w * 0.06
  const cx = both ? (paneX + paneW + doorX) / 2 : doorW < 30 ? x + w / 2 : (x + doorX) / 2
  const cy = eave + high / 2 + 1
  const leaf = (lx: number, lw: number): string => {
    const [t, b] = [foot - doorH + 3, foot - 2]
    return (
      box(lx, t, lw, b - t, 1, { fill: '#a93522', ink: '#fffaf0', w: 3 }) +
      path(`M${f(lx)} ${f(t)}L${f(lx + lw)} ${f(b)}M${f(lx + lw)} ${f(t)}L${f(lx)} ${f(b)}`, {
        ink: '#fffaf0',
        w: 2.8,
      })
    )
  }
  const door =
    doorW < 30
      ? ''
      : box(doorX - 2.5, foot - doorH, doorW + 5, doorH + 1, 2, { fill: '#5f2012', w: 0 }) +
        leaf(doorX + 1, doorW / 2 - 2) +
        leaf(doorX + doorW / 2 + 1, doorW / 2 - 2)
  const pane = both
    ? box(paneX, cy - paneH / 2, paneW, paneH, 2, { fill: '#7a2c1c', ink: '#5f2012', w: 5.4 }) +
      path(
        `M${f(paneX + 1)} ${f(cy + paneH / 2)}v${f(-paneH * 0.5)}q${f(paneW * 0.22)} ${f(-paneH * 0.3)} ${f(paneW * 0.46)} ${f(-paneH * 0.12)}q${f(paneW * 0.3)} ${f(-paneH * 0.2)} ${f(paneW * 0.5)} ${f(paneH * 0.12)}V${f(cy + paneH / 2)}Z`,
        { fill: '#f4c64e', ink: '#a8761a', w: 1.6 },
      ) +
      box(paneX, cy - paneH / 2, paneW, paneH, 2, { ink: '#fffaf0', w: 3 })
    : ''
  return (
    box(x, eave - 2, w, foot - eave + 2, 1, { fill: '#cf4a34', w: 0 }) +
    path(boards, { ink: '#a93522', w: 1.8 }) +
    box(x, eave - 2, w, foot - eave + 2, 1, { ink: '#5f2012', w: 3 }) +
    path(`M${f(x + 4)} ${f(eave)}V${f(foot - 1.5)}M${f(x + w - 4)} ${f(eave)}V${f(foot - 1.5)}`, {
      ink: '#fffaf0',
      w: 4.4,
    }) +
    pane +
    door +
    path(`M${f(x + 6)} ${f(y)}H${f(x + w - 6)}L${f(x + w + 9)} ${f(eave)}H${f(x - 9)}Z`, {
      fill: '#76838f',
      w: 0,
    }) +
    path(tiles, { ink: '#56616c', w: 1.8 }) +
    path(`M${f(x + 6)} ${f(y)}H${f(x + w - 6)}L${f(x + w + 9)} ${f(eave)}H${f(x - 9)}Z`, {
      ink: '#333c46',
      w: 3,
    }) +
    path(`M${f(x - 8)} ${f(eave)}h${f(w + 16)}`, { w: 6.4, ink: '#5f2012' }) +
    path(`M${f(x - 7)} ${f(eave)}h${f(w + 14)}`, { w: 3, ink: '#fffaf0' }) +
    box(cx - tw / 2, cy - size * 0.76, tw, size * 1.52, 5, white) +
    sign(cx, cy, WALL, size, '#5f2012')
  )
}
