// The window in its stone, and the fold line across it, as SVG text (specs/stalls/w04-stained-glass.md SW-01, SW-02, SW-05).
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { at, n, text, wide } from '../rope-and-tailor/ink.ts'
import { LEAD, panesOf } from './glass.ts'
import { N, type Fold, type Pane } from './panes.ts'
import { endAt, foldAt, knobAt, polar, rect, type Glazing } from './plan.ts'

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
  stone(g) + panesOf(w, g.x, g.y, g.k, N, lit)

/** The fold line itself, from end to end. */
export function bar(g: Glazing, deg: number, knob: boolean): string {
  const a = knob ? knobAt(g, deg) : endAt(g, deg)
  const b = endAt(g, deg + 180)
  const d = `M${n(b.x)} ${n(b.y)}L${n(a.x)} ${n(a.y)}`
  const w = Math.max(6, Math.min(10, g.k * 0.15))
  return (
    path(d, { ink: '#fffdf6', w: w + 5 }) +
    path(d, { ink: INK, w }) +
    path(d, {
      ink: '#fff',
      w: w * 0.32,
      more: `stroke-dasharray="${n(w * 1.1)} ${n(w * 1.4)}"`,
    })
  )
}
/** SW-05. */
export function knob(g: Glazing, deg: number, held: boolean): string {
  const r = g.knob ?? 24
  const p = knobAt(g, deg)
  const s = r / 24
  return at(
    p.x,
    p.y,
    oval(0, 2.4, 23, 23, { fill: '#a8691c', w: 0 }) +
      oval(0, 0, 22, 22, { fill: held ? '#ffe9a0' : '#fbc231', w: 3.4 }) +
      // An arrow to each side, along the way that it goes.
      at(
        0,
        0,
        path('M-12 -7Q0 -16 12 -7', { ink: '#8a4b06', w: 3 }) +
          path('M-8 -13L-13 -6.4L-5 -5M8 -13L13 -6.4L5 -5', { ink: '#8a4b06', w: 3 }),
      ) +
      text(0, 6, 14, 'Turn'),
    s,
  )
}
/** Its name, by the end that has room for it. `many`: there are two. */
export function tagAt(
  g: Glazing,
  deg: number,
): { readonly rows: readonly string[]; readonly r: Rect } {
  const fold: Fold = foldAt(deg)
  const s = g.tag
  const { x, y, size, stone: e, cx, cy } = g
  const wideTag = wide('Fold lines', s) + 14
  const top = y - e - s * 0.8 - 5
  const turns = g.knob !== null
  const k = g.knob ?? 0
  if (fold === 90) {
    const w = wide('Fold', s) + 11
    const at = knobAt(g, deg)
    const side = deg < 0 ? -1 : 1
    const mid = turns ? at.x : Math.min(x + size + e + w / 2 - 4, g.edge - w / 2)
    const low = turns ? cy - k - 6 : cy - 12
    return {
      rows: ['Fold', 'line'],
      r: rect(
        turns ? mid - w / 2 + side * Math.min(0, k - w / 2) : mid - w / 2,
        low - s * 2.3 - 4,
        w,
        s * 2.3 + 4,
      ),
    }
  }
  const mid = turns ? top - Math.max(0, k - s * 0.5) * 0.6 : top
  const left =
    fold === 0
      ? cx + (turns ? k + 7 : 11)
      : fold === 45
        ? x + size - (turns ? k + 2 : 4) - wideTag
        : x + (turns ? k + 2 : 4)
  return { rows: ['Fold line'], r: rect(left, mid - s * 0.75, wideTag, s * 1.5) }
}
export function tag(g: Glazing, deg: number, two: boolean): string {
  const { rows, r } = tagAt(g, deg)
  const words = two ? ['Fold lines'] : rows
  return (
    box(r.x, r.y, r.w, r.h, 7, { fill: '#fffdf6', ink: INK, w: 2.4 }) +
    words
      .map((t, i) =>
        text(r.x + r.w / 2, r.y + r.h / 2 + (i - (words.length - 1) / 2) * g.tag * 1.12, g.tag, t),
      )
      .join('')
  )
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
/** A thing in two halves along a line. The one that moves is a group with the line's own number on it, to be folded by. */
export function hinged(g: Middle, deg: number, inner: string, line: number, t = 0): string {
  const { cx, cy } = g
  const id = `fold${String(line)}`
  const side = (x: number): string =>
    `<rect x="${n(x)}" y="${n(cy - 2000)}" width="2000" height="4000" transform="rotate(${n(deg)} ${n(cx)} ${n(cy)})"/>`
  return (
    `<clipPath id="${id}a">${side(cx)}</clipPath><clipPath id="${id}b">${side(cx - 2000)}</clipPath>` +
    `<g clip-path="url(#${id}a)">${inner}</g>` +
    `<g data-fold="${String(line)}" transform="${foldBy(g, deg, t)}"><g clip-path="url(#${id}b)">${inner}</g></g>`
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
