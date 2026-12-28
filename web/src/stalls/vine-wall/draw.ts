// The things on the Vine Wall (specs/stalls/w09-vine-wall.md VW-01, VW-02, VW-23, VW-24), as SVG text: the vine, its photos on a
// board of planks, pins with a string between them, a snail, and the squared paper with its curve.
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { MEANS } from '../shop/hollow.ts'
import { box, dot, f, oval, path, put, text, wide } from '../shop/pen.ts'
import { GOLD, INK } from '../shop/world-09.ts'
import { arcsOf } from './curve.ts'
import { lettersOf, paneOf, type Squares } from './plan.ts'
import type { Dot, Photo } from './rounds.ts'
import { SIGN } from './words.ts'

export const STEM = { edge: '#2f5a3a', fill: '#5f9455', leaves: ['#6aa35c', '#7fb56c'] } as const
/** The dark of the graph, its lines and its letters. */
export const NIGHT = { fill: '#2c5061', line: 'rgba(220,235,235,.17)', words: '#cfdcda' } as const
export const PALE = '#fffaf0'
const WOOD = { fill: '#b98a5e', groove: 'rgba(110,70,40,.26)' } as const

/** How far to the side the stem is, so many centimeters up. */
const sway = (cm: number): number => Math.sin((cm * 3.5) / 11) * 5
/**
 * A vine from its foot, `cm` high at `u` to a centimeter. `s`: how thick it is, 1 in a photo of the picture. It is the same vine
 * however high it is, so its leaves stay where they are as it grows.
 */
export function vine(x: number, base: number, cm: number, u: number, s: number): string {
  const at = (c: number): Point => ({ x: x + sway(c) * s, y: base - c * u })
  const many = Math.max(2, Math.ceil(cm / 1.3))
  const pts = Array.from({ length: many + 1 }, (_, i) => at((cm * i) / many))
  const stem = `M${pts.map((p) => `${f(p.x)} ${f(p.y)}`).join('L')}`
  let leaves = ''
  // As close together as they are big.
  const every = Math.max(3.2, (12 * s) / u)
  for (let c = 2.4, i = 0; c < cm - 1; c += every, i++) {
    const { x: X, y: Y } = at(c)
    const t = i % 2 ? 1 : -1
    leaves += path(
      `M${f(X)} ${f(Y)}Q${f(X + t * 4 * s)} ${f(Y - 10 * s)} ${f(X + t * 14 * s)} ${f(Y - 6 * s)}Q${f(X + t * 11 * s)} ${f(Y + 5 * s)} ${f(X)} ${f(Y)}z`,
      { fill: STEM.leaves[i % 3 ? 1 : 0], ink: STEM.edge, w: Math.max(0.9, 1.4 * s) },
    )
  }
  const tip = at(cm)
  return (
    path(stem, { ink: STEM.edge, w: 5.5 * s }) +
    path(stem, { ink: STEM.fill, w: 3 * s }) +
    leaves +
    path(
      `M${f(tip.x)} ${f(tip.y + 1)}q${f(3 * s)} ${f(-8 * s)} ${f(9 * s)} ${f(-5 * s)}q${f(3 * s)} ${f(5 * s)} ${f(-2 * s)} ${f(6 * s)}`,
      { ink: STEM.edge, w: Math.max(1.3, 2 * s) },
    )
  )
}
/** Its foot is at x, y, and it looks to the right. */
export const snail = (x: number, y: number, k: number): string =>
  put(
    x,
    y,
    k,
    path('M-15 0q3 -5 10 -5h13q3 -7 7 -8q5 1 3 7q-1 6 -7 6z', {
      fill: '#e6cfa3',
      ink: '#6b4a3a',
      w: 2,
    }) +
      path('M14 -12l1 -7M18 -11l5 -6', { ink: '#6b4a3a', w: 1.8 }) +
      dot(-2, -10, 9.5, { fill: '#c98363', ink: '#6b4a3a', w: 2 }) +
      path('M-2 -10q3 -4 5 0q0 6 -6 5q-6 -3 -3 -9', { ink: '#6b4a3a', w: 1.7 }),
  )

/** The planks, over all of the scene. `dark`: how far they have turned into the graph's night. */
export function board(b: Rect, dark: number): string {
  let s = `<clipPath id="planks"><rect x="${f(b.x)}" y="${f(b.y)}" width="${f(b.w)}" height="${f(b.h)}" rx="12"/></clipPath>`
  s += box(b.x + 3, b.y + 5, b.w, b.h, 12, { fill: 'rgba(40,25,50,.24)' })
  s += box(b.x, b.y, b.w, b.h, 12, { fill: WOOD.fill })
  if (dark < 1) {
    let lines = ''
    for (let y = b.y + 30, i = 0; y < b.y + b.h; y += 34, i++) {
      lines += `M${f(b.x)} ${f(y)}h${f(b.w)}`
      const seam = b.x + b.w * ([0.31, 0.72, 0.52, 0.18, 0.86][i % 5] ?? 0.5)
      lines += `M${f(seam)} ${f(y)}V${f(Math.min(b.y + b.h, y + 34))}`
    }
    s += `<g clip-path="url(#planks)">${path(lines, { ink: WOOD.groove, w: 2 })}</g>`
  }
  if (dark > 0)
    s += box(b.x, b.y, b.w, b.h, 12, { fill: NIGHT.fill, more: `fill-opacity="${f(dark)}"` })
  return s + box(b.x, b.y, b.w, b.h, 12, { ink: INK, w: 2.8 })
}

/** ≈, which the game's letters don't have, as ../shop/goal.ts draws it. */
export function about(x: number, y: number, size: number, ink: string = INK): string {
  const wave = (dy: number): string =>
    `M${f(x - size * 0.19)} ${f(y + dy)}q${f(size * 0.095)} ${f(-size * 0.12)} ${f(size * 0.19)} 0t${f(size * 0.19)} 0`
  return path(wave(-size * 0.08) + wave(size * 0.12), { ink, w: Math.max(2, size * 0.085) })
}
/** What a photo is printed on. `on`: how gold its frame is. */
function print(c: Rect, on: number): string {
  const r = 4
  return (
    box(c.x + 4, c.y + 6, c.w, c.h, r, { fill: 'rgba(50,30,20,.35)' }) +
    box(c.x, c.y, c.w, c.h, r, { fill: '#fffdf6', ink: INK, w: 2.2 }) +
    (on > 0
      ? box(c.x - 3, c.y - 3, c.w + 6, c.h + 6, 7, {
          ink: GOLD,
          w: 6,
          more: `stroke-opacity="${f(on)}"`,
        }) +
        box(c.x - 6.4, c.y - 6.4, c.w + 12.8, c.h + 12.8, 9, {
          ink: INK,
          w: 1.2,
          more: `stroke-opacity="${f(on * 0.45)}"`,
        })
      : '')
  )
}
export interface Look {
  readonly on: number
  /** 0 to 1: it would catch what is held. */
  readonly glow: number
  /** 1 while a finger is on it. */
  readonly down: number
}
/** A card as a finger finds it: pressed a little, or lifted to catch a pin. */
const held = (c: Rect, { glow, down }: Look, inner: string): string => {
  const k = 1 + 0.035 * glow - 0.022 * down
  if (k === 1) return inner
  const [x, y] = [c.x + c.w / 2, c.y + c.h / 2]
  return `<g transform="translate(${f(x)} ${f(y)}) scale(${String(Math.round(k * 1000) / 1000)}) translate(${f(-x)} ${f(-y)})">${inner}</g>`
}
const shine = (c: Rect, k: number): string =>
  k > 0
    ? box(c.x - 7, c.y - 7, c.w + 14, c.h + 14, 10, {
        ink: '#fff3cf',
        w: 5,
        more: `stroke-opacity="${f(k)}" stroke-dasharray="9 9"`,
      })
    : ''
export const footOf = (c: Rect): Point => {
  const p = paneOf(c)
  return { x: p.x + p.w * 0.58, y: p.soil }
}
/** How thick the vine is in a photo. */
export const stout = (c: Rect): number =>
  Math.max(0.5, Math.min(1.15, Math.min(paneOf(c).u / 3.5, c.w / 98)))

/** VW-01. `bare`: without its vine, which is on its way to the graph. */
export function photo(
  c: Rect,
  { day, cm }: Photo,
  look: Look,
  eaten: boolean,
  bare = false,
): string {
  const p = paneOf(c)
  const { big, small } = lettersOf(c)
  const id = `pane${String(day)}`
  const rule = { x: p.x + p.w * 0.055, w: Math.max(9, Math.min(24, p.w * 0.2)) }
  const top = p.soil - 41.5 * p.u
  let ticks = ''
  for (let v = 0; v <= 40; v += 5)
    ticks += `M${f(rule.x)} ${f(p.soil - v * p.u)}h${f(rule.w * (v % 10 ? 0.34 : 0.62))}`
  const tip = p.soil - cm * p.u
  const { x } = footOf(c)
  let s = print(c, look.on)
  s += `<clipPath id="${id}"><rect x="${f(p.x)}" y="${f(p.y)}" width="${f(p.w)}" height="${f(p.h)}" rx="2"/></clipPath>`
  let inside =
    box(p.x, p.y, p.w, p.h, 2, { fill: '#cfe3ea' }) +
    box(p.x, p.soil, p.w, p.h, 0, { fill: '#a77b58' }) +
    box(rule.x, top, rule.w, p.soil + 1 - top, 1, { fill: '#fff', ink: '#8a7a64', w: 1.4 }) +
    path(ticks, { ink: '#6b5a48', w: 1.3 })
  if (!bare) inside += vine(x, p.soil + 1, cm, p.u, stout(c))
  if (eaten && c.w > 84) inside += snail(p.x + p.w - 19, p.soil + (p.y + p.h - p.soil) * 0.5, 0.62)
  inside += path(`M${f(rule.x + rule.w)} ${f(tip)}H${f(p.x + p.w - 5)}`, {
    ink: MEANS.much,
    w: 1.8,
    more: 'stroke-dasharray="3 4"',
  })
  s += `<g clip-path="url(#${id})">${inside}</g>`
  // "36 cm", the number bigger than what it counts.
  const unit = Math.max(12.5, big * 0.72)
  const [a, b] = [wide(String(cm), big), wide('cm', unit)]
  const gap = big * 0.22
  const y1 = p.y + p.h + big * 0.78
  const x0 = c.x + (c.w - a - b - gap) / 2
  s +=
    text(x0, y1, big, String(cm), { fill: MEANS.much, at: 'start' }) +
    text(x0 + a + gap, y1 + (big - unit) * 0.3, unit, 'cm', { fill: MEANS.much, at: 'start' }) +
    text(c.x + c.w / 2, y1 + (big + small) * 0.6, small, SIGN.day(day), { fill: MEANS.times })
  return held(c, look, s) + shine(c, look.glow)
}
/** VW-24: a photo nobody took: an empty place on the paper, with where a vine would be. */
export function blank(c: Rect, day: number, look: Look): string {
  const words = SIGN.days(day)
  const small = Math.max(13.5, Math.min(21, (c.w - 10) / 5.4))
  // On a narrow one "day" is over its numbers.
  const rows = wide(words, small) > c.w - 6 ? ['day', words.slice(4)] : [words]
  const m = Math.max(4, Math.min(9, c.w * 0.055))
  const p = {
    x: c.x + m,
    y: c.y + m,
    w: c.w - 2 * m,
    h: c.h - m - small * (0.6 + 1.12 * rows.length),
  }
  const [cx, cy] = [p.x + p.w / 2, p.y + p.h / 2]
  const k = Math.min(p.h / 62, p.w / 90, 1.5)
  const camera =
    path('M-22 -11h9l4 -7h18l4 7h9q4 0 4 4v20q0 4 -4 4h-44q-4 0 -4 -4v-20q0 -4 4 -4z', {
      fill: '#dfe7e8',
      ink: '#9db0b6',
      w: 2.6,
    }) +
    dot(0, 2, 9, { ink: '#9db0b6', w: 2.6 }) +
    path('M-27 19L27 -19', { ink: '#edf2f2', w: 8 }) +
    path('M-27 19L27 -19', { ink: '#9db0b6', w: 3 })
  const s =
    print(c, look.on) +
    box(p.x, p.y, p.w, p.h, 3, {
      fill: '#edf2f2',
      ink: '#b9c7cb',
      w: 1.8,
      more: 'stroke-dasharray="5 5"',
    }) +
    put(cx, cy, k, camera) +
    rows
      .map((t, i) =>
        text(c.x + c.w / 2, p.y + p.h + small * (0.86 + 1.12 * i), small, t, { fill: MEANS.times }),
      )
      .join('')
  return held(c, look, s) + shine(c, look.glow)
}

/** A round red pin with its middle at x, y. `k`: how big. `up`: how far it is lifted, which shows its needle. */
export function pin(x: number, y: number, k = 1, up = 0): string {
  return (
    (up > 0
      ? path(`M${f(x)} ${f(y)}v${f(22 * up * k)}`, { ink: '#5b6170', w: 2.6 * k })
      : oval(x + 2, y + 4, 7 * k, 5.4 * k, { fill: 'rgba(50,30,20,.3)' })) +
    dot(x, y, 7.4 * k, { fill: '#d23b2f', ink: '#5a1f1a', w: 2 }) +
    dot(x - 2.2 * k, y - 2.6 * k, 2.1 * k, { fill: '#fff' })
  )
}
/** The gold string. `slack`: how far it hangs down in the middle. */
export function string(a: Point, b: Point, slack: number, w = 3.4): string {
  const d = `M${f(a.x)} ${f(a.y)}Q${f((a.x + b.x) / 2)} ${f((a.y + b.y) / 2 + slack * 2)} ${f(b.x)} ${f(b.y)}`
  return path(d, { ink: '#5b3d14', w: w + 2.8 }) + path(d, { ink: GOLD, w })
}

/** VW-23: squared paper, its lines where the squares of the curve are, and the curve itself as a stem. */
export function squared({ sheet: b, cell, at }: Squares, dots: readonly Dot[]): string {
  const o = at({ along: 0, up: 0 })
  let thin = ''
  const first = (v: number, from: number): number => v - Math.floor((v - from) / cell) * cell
  for (let x = first(o.x, b.x); x < b.x + b.w; x += cell) thin += `M${f(x)} ${f(b.y)}v${f(b.h)}`
  for (let y = first(o.y, b.y); y < b.y + b.h; y += cell) thin += `M${f(b.x)} ${f(y)}h${f(b.w)}`
  const p = (d: Dot): string => {
    const { x, y } = at(d)
    return `${f(x)} ${f(y)}`
  }
  const arcs = arcsOf(dots)
  const [head] = arcs
  const curve = head ? `M${p(head.from)}${arcs.map((a) => `Q${p(a.by)} ${p(a.to)}`).join('')}` : ''
  return (
    box(b.x + 3, b.y + 5, b.w, b.h, 4, { fill: 'rgba(50,30,20,.32)' }) +
    box(b.x, b.y, b.w, b.h, 4, { fill: '#fffdf6' }) +
    `<clipPath id="sheet"><rect x="${f(b.x)}" y="${f(b.y)}" width="${f(b.w)}" height="${f(b.h)}" rx="4"/></clipPath>` +
    `<g clip-path="url(#sheet)">${path(thin, { ink: '#bcd3dc', w: 1.5 })}</g>` +
    box(b.x, b.y, b.w, b.h, 4, { ink: INK, w: 2.2 }) +
    path(curve, { ink: STEM.edge, w: 7.5 }) +
    path(curve, { ink: STEM.fill, w: 4.2 })
  )
}
