// The window in its stone, and the fold line across it, as SVG text (specs/stalls/w04-stained-glass.md SW-01, SW-02, SW-05).
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { at, n, text, wide } from '../rope-and-tailor/ink.ts'
import { LEAD, panesOf } from './glass.ts'
import { N, type Fold, type Pane } from './panes.ts'
import { endAt, foldAt, knobAt, OFF, polar, rect, STOPS, type Glazing } from './plan.ts'
import { LABELS } from './words.ts'

/** The stone and the lead, without the glass. */
export function stone(g: Glazing): string {
  const { x, y, size, stone: e } = g
  const o = size + 2 * e
  const r = e * 0.9
  let cuts = ''
  for (const t of [0.25, 0.75]) {
    const d = -e + o * t
    cuts += `M${n(x + d)} ${n(y - e + 2)}v${n(e - 5)}M${n(x + d)} ${n(y + size + 3)}v${n(e - 5)}M${n(x - e + 2)} ${n(y + d)}h${n(e - 5)}M${n(x + size + 3)} ${n(y + d)}h${n(e - 5)}`
  }
  return (
    box(x - e, y - e, o, o, r, { fill: '#e9dfcf', ink: '#6d5b4a', w: 3.4 }) +
    path(`M${n(x - e + 6)} ${n(y - e + 4)}h${n(o - 12)}`, { ink: '#fffaf0', w: 2.6 }) +
    path(cuts, { ink: '#bfae97', w: 2.6 }) +
    box(x - 2.5, y - 2.5, size + 5, size + 5, 5, { fill: LEAD, w: 0 })
  )
}
/** What it stands on. */
export function easel(g: Glazing): string {
  const { x, y, size, stone: e } = g
  const base = y + size + e
  const leg = (at: number): string =>
    path(`M${n(at)} ${n(base - 4)}v9`, { ink: '#5d3615', w: 15 }) +
    path(`M${n(at)} ${n(base - 4)}v9`, { ink: '#b97a40', w: 9 }) +
    path(`M${n(at - 24)} ${n(base + 8)}h48`, { ink: '#5d3615', w: 13 }) +
    path(`M${n(at - 24)} ${n(base + 7.4)}h48`, { ink: '#c98b4e', w: 7 })
  return (
    oval(g.cx, base + 11, size * 0.56, 7, { fill: 'rgba(60,35,30,.24)', w: 0 }) +
    leg(x + size * 0.16) +
    leg(x + size * 0.84)
  )
}
export const windowSvg = (g: Glazing, w: readonly Pane[], lit = 0): string =>
  stone(g) + panesOf(w, g.x, g.y, g.k, N, lit, g.gap)

/** The fold line itself, from end to end. */
export function bar(g: Glazing, deg: number, knob: boolean): string {
  const a = knob ? knobAt(g, deg) : endAt(g, deg)
  const b = endAt(g, deg + 180)
  const d = `M${n(b.x)} ${n(b.y)}L${n(a.x)} ${n(a.y)}`
  // SW-02: with its white edge it is no wider than the lead that it lies on between two panes.
  const w = Math.max(4, Math.min(10, g.k * 0.135))
  return (
    path(d, { ink: '#fffdf6', w: w * 1.5 }) +
    path(d, { ink: INK, w }) +
    path(d, {
      ink: '#fff',
      w: w * 0.32,
      more: `stroke-dasharray="${n(w * 1.1)} ${n(w * 1.4)}"`,
    })
  )
}
/** SW-05: the way that the knob can go, and the places on it where it comes to rest. */
export function track(g: Glazing): string {
  let d = ''
  for (let deg = -90; deg <= 90; deg += 2.5) {
    const p = knobAt(g, deg)
    d += `${d ? 'L' : 'M'}${n(p.x)} ${n(p.y)}`
  }
  const stop = STOP * (g.knob ?? 28)
  return (
    path(d, { ink: '#a8691c', w: 7 }) +
    path(d, { ink: '#ffe7a6', w: 3 }) +
    STOPS.map((deg) => {
      const p = knobAt(g, deg)
      return oval(p.x, p.y, stop, stop, { fill: '#ffe7a6', ink: '#a8691c', w: 2.8 })
    }).join('')
  )
}
/** How big a place to rest is, by the knob. */
const STOP = 0.28
/** SW-05. */
export function knob(g: Glazing, deg: number, held: boolean): string {
  const r = g.knob ?? 28
  // On a phone the word is as big as elsewhere, and a little higher in its circle, where that is wider.
  const word = r < 22 ? 14 : Math.max(13.4, (13 * 28) / r)
  const p = knobAt(g, deg)
  const arrow = '#8a4b06'
  return at(
    p.x,
    p.y,
    oval(0, 2.6, 27, 27, { fill: '#a8691c', w: 0 }) +
      oval(0, 0, 26.2, 26.2, { fill: held ? '#ffe9a0' : '#fbc231', w: 3.4 }) +
      // An arrow to each side, along the way that it goes.
      path('M-12 -8Q0 -16.5 12 -8', { ink: arrow, w: 3 }) +
      path('M-8.4 -14L-13 -7.4L-5.4 -6M8.4 -14L13 -7.4L5.4 -6', { ink: arrow, w: 3 }) +
      text(0, r < 28 ? 4.6 : 6.4, word, LABELS.turn),
    r / 28,
  )
}
export interface Tag {
  readonly rows: readonly string[]
  readonly r: Rect
}
/** The room on the knob's track between its top and a corner (`side`: -1 is left): where that begins and ends. */
function bay(g: Glazing, deg: number, side: -1 | 1): readonly [number, number] {
  const k = g.knob ?? 0
  const near = (stop: number): number => (foldAt(deg) === foldAt(stop) ? k : k * STOP) + 4
  const [top, far] = [knobAt(g, 0).x, knobAt(g, side * 45).x]
  return side < 0 ? [far + near(-45), top - near(0)] : [top + near(0), far - near(45)]
}
const tagged = (rows: readonly string[], size: number, x: number, y: number, room = 999): Tag => {
  const w = Math.min(room, Math.max(...rows.map((t) => wide(t, size))) + 14)
  const h = rows.length * size * 1.16 + size * 0.5
  return { rows, r: rect(x - w / 2, y - h / 2, w, h) }
}
/** The line's name, by the end that has room for it. */
export function tagAt(g: Glazing, deg: number): Tag {
  const fold: Fold = foldAt(deg)
  const s = g.tag
  const { x, y, size, stone: e, cx, cy } = g
  const turns = g.knob !== null
  const k = g.knob ?? 0
  if (fold === 90) {
    const rows = LABELS.line.split(' ')
    const { r } = tagged(rows, s, 0, 0)
    const mid = turns ? knobAt(g, deg < 0 ? -90 : 90).x : x + size + e + OFF + r.w / 2
    return tagged(rows, s, mid, cy - (turns ? k + 5 : 12) - r.h / 2)
  }
  const top = y - e - s * 0.8 - 5
  const { r } = tagged([LABELS.line], s, 0, 0)
  if (turns) {
    const [a, b] = bay(g, deg, fold === 135 ? -1 : 1)
    return tagged([LABELS.line], s, (a + b) / 2, knobAt(g, 0).y)
  }
  const left = fold === 0 ? cx + 11 : fold === 45 ? x + size - 4 - r.w : x + 4
  return tagged([LABELS.line], s, left + r.w / 2, top)
}
/** SW-22: that one way works, on the track by the knob and its name. */
export function clueAt(g: Glazing, deg: number): Tag & { readonly size: number } {
  const fold = foldAt(deg)
  const side = fold === 135 ? 1 : fold === 90 && deg > 0 ? 1 : -1
  const [a, b] = bay(g, deg, side)
  const rows = LABELS.one.split(/ (?=to fold)/)
  const size = Math.min(g.tag, 15, (b - a - 14) / Math.max(...rows.map((t) => wide(t, 1))))
  return { ...tagged(rows, size, (a + b) / 2, knobAt(g, 0).y), size }
}
const label = ({ rows, r }: Tag, size: number, fill: string): string =>
  box(r.x, r.y, r.w, r.h, 7, { fill, ink: INK, w: 2.4 }) +
  rows
    .map((t, i) =>
      text(r.x + r.w / 2, r.y + r.h / 2 + (i - (rows.length - 1) / 2) * size * 1.16, size, t),
    )
    .join('')
export const tag = (g: Glazing, deg: number): string => label(tagAt(g, deg), g.tag, '#fffdf6')
export function clue(g: Glazing, deg: number): string {
  const c = clueAt(g, deg)
  return label(c, c.size, '#ffedb8')
}

// ── folding it shut (§3) ──
/** What something is folded about. */
export interface Middle {
  readonly cx: number
  readonly cy: number
}
/** How the half that moves lies, `t` from 0, open, to 1, flat on the other. */
export function foldBy({ cx, cy }: Middle, deg: number, t: number): string {
  const c = Math.cos(t * Math.PI)
  const flat = Math.abs(c) < 0.02 ? 0.02 : c
  const lift = 1 + Math.sin(t * Math.PI) * 0.07
  return `translate(${n(cx)} ${n(cy)}) rotate(${n(deg)}) scale(${flat.toFixed(3)} ${lift.toFixed(3)}) rotate(${n(-deg)}) translate(${n(-cx)} ${n(-cy)})`
}
/**
 * A thing in two halves along a line. The one that moves is a group with the line's own number on it, to be folded by. `back`: what is
 * seen of that one once it lies over the other.
 */
export function hinged(
  g: Middle,
  deg: number,
  inner: string,
  line: number,
  t = 0,
  back = inner,
): string {
  const { cx, cy } = g
  const id = `fold${String(line)}`
  const side = (x: number): string =>
    `<rect x="${n(x)}" y="${n(cy - 2000)}" width="2000" height="4000" transform="rotate(${n(deg)} ${n(cx)} ${n(cy)})"/>`
  return (
    `<clipPath id="${id}a">${side(cx)}</clipPath><clipPath id="${id}b">${side(cx - 2000)}</clipPath>` +
    `<g clip-path="url(#${id}a)">${inner}</g>` +
    `<g data-fold="${String(line)}" transform="${foldBy(g, deg, t)}"><g clip-path="url(#${id}b)">${t > 0.5 ? back : inner}</g></g>`
  )
}
/** A line from the middle out both ways, with its own ends: for the lines of symmetry of a finished window. */
export const across = (g: Glazing, deg: number, k: number): string => {
  const far = (g.size / 2) * (deg % 90 ? Math.SQRT2 : 1) * k
  const [a, b] = [polar(g, far, deg), polar(g, far, deg + 180)]
  return (
    path(`M${n(a.x)} ${n(a.y)}L${n(b.x)} ${n(b.y)}`, { ink: '#fff', w: 7 }) +
    path(`M${n(a.x)} ${n(a.y)}L${n(b.x)} ${n(b.y)}`, { w: 3.6, more: 'stroke-dasharray="8 7"' })
  )
}
