// The garden itself (specs/stalls/w04-garden-plots.md §2), seen from above: grass, the fence and the strip of soil along it, the
// plots, and a bed with its holes, its strings and the spade at its corner.
import { INK, oval, path, word } from '../../town-games/draw.ts'
import type { View } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { MADE } from '../shop/look.ts'
import type { Bed } from './rounds.ts'

const f = (v: number): string => String(Math.round(v * 10) / 10)
/** The soil of a plot: its corner, how big its squares are and how many it has. */
export interface Grid extends Bed {
  readonly x: number
  readonly y: number
  readonly c: number
}
/** The middle of a hole, counted from 0. */
export const holeAt = (g: Grid, row: number, col: number): readonly [number, number] => [
  g.x + (col + 0.5) * g.c,
  g.y + (row + 0.5) * g.c,
]
const WOOD = { fill: '#e8b368', hi: '#f8d79a', ink: '#6e3c17', post: '#d1924a' }
const SOIL = {
  fill: '#a46a3e',
  edge: '#5d3417',
  line: '#7d4b28',
  dent: '#965e35',
  crumb: '#bb8252',
  dark: '#7c4a28',
}

const round = (x: number, y: number, w: number, h: number, r: number): string =>
  `M${f(x + r)} ${f(y)}H${f(x + w - r)}Q${f(x + w)} ${f(y)} ${f(x + w)} ${f(y + r)}V${f(y + h - r)}Q${f(x + w)} ${f(y + h)} ${f(x + w - r)} ${f(y + h)}H${f(x + r)}Q${f(x)} ${f(y + h)} ${f(x)} ${f(y + h - r)}V${f(y + r)}Q${f(x)} ${f(y)} ${f(x + r)} ${f(y)}Z`

/** Grass, mown in stripes, with the fence along the top of it. `foot` is where the fence stands. */
export function lawn(v: View, foot: number): string {
  const [l, r, b] = [v.left - 10, v.right + 10, v.bottom + 10]
  const w = r - l
  let stripes = ''
  for (let x = Math.floor(l / 180) * 180; x < r; x += 180)
    stripes += `M${f(x)} ${f(foot)}h90L${f(x + 40)} ${f(b)}h-90Z`
  let tufts = ''
  let buds = ''
  for (let i = 0; i < 46; i++) {
    const x = l + ((i * 0.6180339) % 1) * w
    const y = foot + 20 + ((i * 0.7548777) % 1) * (b - foot - 30)
    if (i % 6 === 0)
      buds +=
        path(`M${f(x)} ${f(y)}v7`, { ink: '#5da048', w: 2.6 }) +
        [0, 1, 2, 3, 4]
          .map((k) =>
            oval(x + Math.cos(k * 1.257) * 3.6, y - 3 + Math.sin(k * 1.257) * 3.6, 2.6, 2.6, {
              fill: i % 12 ? '#fff' : '#ffd9e6',
              w: 0,
            }),
          )
          .join('') +
        oval(x, y - 3, 2.2, 2.2, { fill: '#f4b63f', w: 0 })
    else tufts += `M${f(x)} ${f(y)}q-4 -4 -5 -10m5 10v-13m0 13q4 -4 5 -10`
  }
  return (
    path(`M${f(l)} ${f(v.top - 10)}H${f(r)}V${f(b)}H${f(l)}Z`, { fill: '#8bcb66', w: 0 }) +
    path(stripes, { fill: '#97d572', w: 0 }) +
    path(tufts, { ink: '#6fb24f', w: 2.8 }) +
    buds +
    fence(l, r, v.top - 10, foot)
  )
}
/** Pickets from `l` to `r`, over a hedge, standing at `foot`. */
function fence(l: number, r: number, top: number, foot: number): string {
  let hedge = `M${f(l)} ${f(top)}V${f(foot - 6)}H${f(r)}V${f(top)}Z`
  let bumps = ''
  for (let x = l; x < r; x += 46) bumps += `M${f(x)} ${f(foot - 52)}q11 -15 23 0`
  hedge = path(hedge, { fill: '#5fae52', w: 0 }) + path(bumps, { ink: '#4a9440', w: 4 })
  let pickets = ''
  for (let x = Math.floor(l / 34) * 34; x < r; x += 34)
    pickets += `M${f(x + 4)} ${f(foot)}V${f(foot - 42)}L${f(x + 15)} ${f(foot - 54)}L${f(x + 26)} ${f(foot - 42)}V${f(foot)}Z`
  const rail = (y: number): string =>
    path(`M${f(l)} ${f(y)}H${f(r)}`, { ink: '#8f7a5a', w: 13 }) +
    path(`M${f(l)} ${f(y)}H${f(r)}`, { ink: '#e9dcc0', w: 7 })
  return (
    hedge +
    rail(foot - 14) +
    rail(foot - 34) +
    path(pickets, { fill: '#fffaf0', ink: '#8f7a5a', w: 3.4 }) +
    path(`M${f(l)} ${f(foot + 3)}H${f(r)}`, { ink: 'rgba(50,90,30,.35)', w: 6 })
  )
}

/** A plot of soil marked out in squares, a pale dent in each for the hole that can be dug there. `grass`: it has gone back to grass, for its tray is by the fence. */
export function plot(g: Grid, seed = 0): string {
  const [w, h] = [g.cols * g.c, g.rows * g.c]
  const e = Math.min(12, g.c * 0.24)
  let lines = ''
  for (let i = 1; i < g.cols; i++) lines += `M${f(g.x + i * g.c)} ${f(g.y + 3)}V${f(g.y + h - 3)}`
  for (let i = 1; i < g.rows; i++) lines += `M${f(g.x + 3)} ${f(g.y + i * g.c)}H${f(g.x + w - 3)}`
  let dents = ''
  for (let r = 0; r < g.rows; r++)
    for (let i = 0; i < g.cols; i++) {
      const [x, y] = holeAt(g, r, i)
      const [rx, ry] = [g.c * 0.27, g.c * 0.17]
      dents += `M${f(x - rx)} ${f(y + 2)}a${f(rx)} ${f(ry)} 0 1 0 ${f(rx * 2)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-rx * 2)} 0Z`
    }
  let crumbs = ''
  let clods = ''
  const many = Math.round((g.cols * g.rows) / 1.6)
  for (let i = 0; i < many; i++) {
    const x = g.x + (((i + 1) * 0.6180339 + seed * 0.37) % 1) * (w - 12) + 6
    const y = g.y + (((i + 1) * 0.7548777 + seed * 0.61) % 1) * (h - 12) + 6
    if (i % 3) crumbs += `M${f(x)} ${f(y)}h.1`
    else clods += `M${f(x - 4)} ${f(y)}q4 -5 8 0`
  }
  return (
    path(round(g.x - e, g.y - e + 5, w + e * 2, h + e * 2, 16), {
      fill: '#6d3f1f',
      ink: SOIL.edge,
      w: 4,
    }) +
    path(round(g.x - e, g.y - e, w + e * 2, h + e * 2, 16), {
      fill: SOIL.fill,
      ink: SOIL.edge,
      w: 4,
    }) +
    path(crumbs, { ink: SOIL.crumb, w: 5 }) +
    path(clods, { ink: SOIL.dark, w: 3 }) +
    path(dents, { fill: SOIL.dent, w: 0 }) +
    path(lines, { ink: SOIL.line, w: Math.max(3, Math.min(4.4, g.c * 0.06)) })
  )
}
/** Grass that has grown over a plot. */
export function grown(g: Grid): string {
  const [w, h] = [g.cols * g.c, g.rows * g.c]
  let tufts = ''
  for (let i = 0; i < 12; i++) {
    const x = g.x + 14 + ((i * 0.6180339) % 1) * (w - 28)
    const y = g.y + 18 + ((i * 0.7548777) % 1) * (h - 26)
    tufts += `M${f(x)} ${f(y)}q-4 -4 -5 -10m5 10v-13m0 13q4 -4 5 -10`
  }
  return (
    path(round(g.x - 6, g.y - 6, w + 12, h + 12, 16), {
      fill: '#a3dd7d',
      ink: '#6fb24f',
      w: 3.4,
      more: 'stroke-dasharray="2 11"',
    }) + path(tufts, { ink: '#6fb24f', w: 2.8 })
  )
}

/** One hole, its middle at 0, 0, for squares about 44 wide. */
export const hole =
  path('M-19 5Q-20 -7 0 -8Q20 -7 19 5Q14 15 0 15Q-14 15 -19 5Z', {
    fill: '#c48a58',
    ink: '#5d3417',
    w: 2.6,
  }) +
  oval(0, 2.6, 14, 8.6, { fill: '#38200f', ink: '#23130a', w: 2.4 }) +
  path('M-9 6.4q9 5 18 0', { ink: '#6b4023', w: 2.4 })
/**
 * A bed `rows` by `cols`, which may be on their way to being whole numbers: boards round it, darker soil in it, and a hole in
 * every square that is all inside.
 */
export function bedBox(g: Grid, rows: number, cols: number, tone = WOOD): string {
  const [w, h] = [cols * g.c, rows * g.c]
  const t = Math.max(7, Math.min(13, g.c * 0.19))
  const [x, y] = [g.x, g.y]
  return (
    path(round(x - t / 2 + 4, y - t / 2 + 7, w + t, h + t, 6), {
      fill: 'rgba(40,20,8,.34)',
      w: 0,
    }) +
    path(round(x, y, w, h, 3), { fill: SOIL.dark, w: 0 }) +
    path(round(x, y, w, h, 5), { ink: tone.ink, w: t + 5.4 }) +
    path(round(x, y, w, h, 5), { ink: tone.fill, w: t }) +
    path(round(x, y - t * 0.22, w, h, 5), { ink: tone.hi, w: t * 0.24 }) +
    [
      [x, y],
      [x + w, y],
      [x, y + h],
      [x + w, y + h],
    ]
      .map(([px = 0, py = 0]) =>
        oval(px, py, t * 0.72, t * 0.72, { fill: tone.post, ink: tone.ink, w: 2.8 }),
      )
      .join('')
  )
}
export function holesIn(
  g: Grid,
  rows: number,
  cols: number,
  skip?: (i: number) => boolean,
): string {
  let s = ''
  const k = g.c / 46
  for (let r = 0; r < Math.floor(rows + 0.12); r++)
    for (let c = 0; c < Math.floor(cols + 0.12); c++) {
      if (skip?.(r * cols + c)) continue
      const [x, y] = holeAt(g, r, c)
      s += `<g transform="translate(${f(x)} ${f(y)}) scale(${k.toFixed(3)})">${hole}</g>`
    }
  return s
}

/** A number on a paper tag. */
export const tag = (x: number, y: number, text: string, size: number, ink = MADE): string => {
  const w = text.length * size * 0.6 + size * 0.7
  return (
    path(round(x - w / 2, y - size * 0.66, w, size * 1.32, size * 0.42), {
      fill: '#fffdf4',
      ink,
      w: 3.2,
    }) + word(x, y + size * 0.36, size, text, ink)
  )
}
/** GP-02: two strings along a bed's sides, with a peg at each end and how many holes that is. `off` is how far from it they lie. */
export function strings(g: Grid, bed: Bed, size: number, off: number, grown: Bed = bed): string {
  const [w, h] = [grown.cols * g.c, grown.rows * g.c]
  const [x, y] = [g.x, g.y]
  const cord = `M${f(x)} ${f(y - off)}H${f(x + w)}M${f(x - off)} ${f(y)}V${f(y + h)}`
  const peg = (px: number, py: number): string =>
    path(`M${f(px)} ${f(py - 7)}V${f(py + 7)}`, { ink: '#6e3c17', w: 7 }) +
    path(`M${f(px)} ${f(py - 6)}V${f(py + 5)}`, { ink: '#f0c98a', w: 3 })
  return (
    path(cord, { ink: '#fff', w: 6.4 }) +
    path(cord, { ink: MADE, w: 3.2 }) +
    peg(x, y - off) +
    peg(x + w, y - off) +
    peg(x - off, y) +
    peg(x - off, y + h) +
    tag(x + w / 2, y - off, String(bed.cols), size) +
    tag(x - off, y + h / 2, String(bed.rows), size)
  )
}

/**
 * The spade at a bed's corner, its blade at 0, 0, and a round grip with an arrow each way where it hasn't been pulled yet.
 * `call` runs from 0 to 1 and makes the arrows go out. The handle leans back over the grip, so that it reaches no further to the
 * right than that does (plan.ts `spadeBox`).
 */
export function spade(call: number | null, lit: boolean, held = lit): string {
  const out = 7 * (call ?? 0)
  const chevron = (a: number): string =>
    `<g transform="rotate(${String(a)}) translate(${f(33 + out)} 0)">` +
    path('M-5 -9L6 0L-5 9', { ink: MADE, w: 11 }) +
    path('M-5 -9L6 0L-5 9', { ink: '#fff', w: 5.5 }) +
    '</g>'
  const tool =
    // The handle, up to the right, then the blade in the ground.
    path('M2 -8L20 -46', { ink: '#5d3417', w: 11 }) +
    path('M2 -8L20 -46', { ink: '#d99a55', w: 5.6 }) +
    path('M11 -48L28 -40L25 -54Q19 -62 13 -57Z', { ink: '#7c2417', w: 9 }) +
    path('M11 -48L28 -40L25 -54Q19 -62 13 -57Z', { ink: '#ff6b4a', w: 4 }) +
    path('M-10 -12L9 -3Q12 10 -2 20Q-15 8 -10 -12Z', { fill: '#dfe8ef', ink: INK, w: 3.4 }) +
    path('M-5.4 -5Q-7 5 -2 13', { ink: '#fff', w: 3 })
  return (
    oval(0, 0, 25, 25, { fill: lit ? '#ffd23f' : '#fff', ink: MADE, w: 4.6 }) +
    (held || call === null ? '' : chevron(0) + chevron(90)) +
    `<g transform="translate(-3 2) rotate(${held ? '-16' : '-8'})">${tool}</g>`
  )
}

/** GP-17, GP-19: the strip of soil by the fence. */
export const strip = (r: Rect): string => {
  let clods = ''
  for (let i = 0; i < r.w / 26; i++) {
    const x = r.x + 12 + ((i * 0.6180339) % 1) * (r.w - 24)
    clods += `M${f(x - 4)} ${f(r.y + 10 + ((i * 0.7548777) % 1) * (r.h - 18))}q4 -5 8 0`
  }
  return (
    path(round(r.x, r.y + 5, r.w, r.h, 14), { fill: '#6d3f1f', ink: SOIL.edge, w: 4 }) +
    path(round(r.x, r.y, r.w, r.h, 14), { fill: SOIL.fill, ink: SOIL.edge, w: 4 }) +
    path(clods, { ink: SOIL.dark, w: 3 })
  )
}
