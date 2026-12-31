// What both kinds of results of Paddock Builder are put on with (specs/stalls/w04-paddock-builder.md §3): steps in time, layers that are only
// drawn again when they are different, a troupe that only says where it is, and the card with the math.
import { box, INK, path } from '../../town-games/draw.ts'
import type { Step } from '../../town-games/stage.ts'
import { widthOf, wrap } from '../bakery/view/writing.js'
import type { Rect, Shop } from '../shop/kind.ts'
import { MADE, words } from '../shop/look.ts'
import { card } from './fence.ts'
import type { Plan } from './plan.ts'
import type { End, Pen, Work } from './rounds.ts'

export interface Showing {
  readonly steps: readonly Step[]
  draw(): void
}
export interface Given {
  readonly shop: Shop
  readonly layer: SVGGElement
  /** In front of Wangari, in the window's pixels. */
  readonly near: SVGGElement
  readonly pen: Pen
  readonly work: Work
  readonly end: End
  readonly plan: () => Plan
  /** Something has moved: it is drawn in the next frame. */
  changed(): void
}
export type Sound = readonly [effect: Parameters<Shop['play']>[0], step?: number]
export function score({ shop, changed }: Given) {
  const steps: Step[] = []
  return {
    steps,
    /** From `at` on, for so long, `set` goes from 0 to 1. */
    step(at: number, lasts: number, set: (t: number) => void, ...sounds: readonly Sound[]): void {
      steps.push({
        at,
        for: lasts,
        show: (t) => {
          set(t)
          changed()
        },
        ...(sounds.length
          ? {
              sound: () => {
                for (const [effect, step] of sounds) shop.play(effect, step)
              },
            }
          : {}),
      })
    },
  }
}
export function layers({ shop }: Given, parent: SVGGElement, n: number) {
  parent.replaceChildren()
  const made = new Map<number, string>()
  const all = Array.from({ length: n }, () => shop.stage.group(parent))
  return {
    all,
    put(i: number, from: readonly unknown[], svg: () => string): void {
      const g = all[i]
      const key = `${from.join()}|`
      if (!g || made.get(i) === key) return
      made.set(i, key)
      g.innerHTML = svg()
    },
  }
}
export interface Sprite {
  readonly id: string
  /** What it looks like: only when this is different is it drawn again. */
  readonly look: string
  readonly svg: () => string
  readonly x: number
  readonly y: number
  readonly k: number
  /** It faces left. */
  readonly back?: boolean
}
/** Many who move in one layer, each in a group of its own; those further down are in front. */
export function troupe(shop: Shop, layer: SVGGElement | undefined) {
  const here = new Map<string, { g: SVGGElement; look: string; drawn: Map<string, SVGGElement> }>()
  let order = ''
  return (all: readonly Sprite[]): void => {
    const now = new Set(all.map((o) => o.id))
    for (const [id, { g }] of here)
      if (!now.has(id)) {
        g.remove()
        here.delete(id)
      }
    const sorted = all.toSorted((a, b) => a.y - b.y)
    for (const { id, look, svg, x, y, k, back } of sorted) {
      let it = here.get(id)
      if (!it) here.set(id, (it = { g: shop.stage.group(layer), look: '', drawn: new Map() }))
      if (it.look !== look) {
        it.look = look
        // Each of its looks is drawn once, and changed for another.
        const own = it.drawn.get(look) ?? shop.stage.group(it.g, svg())
        it.drawn.set(look, own)
        it.g.replaceChildren(own)
      }
      it.g.setAttribute(
        'transform',
        `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${((back ? -1 : 1) * k).toFixed(3)} ${k.toFixed(3)})`,
      )
    }
    const next = sorted.map((o) => o.id).join()
    if (next !== order) {
      order = next
      for (const { id } of sorted) {
        const g = here.get(id)?.g
        if (g) layer?.append(g)
      }
    }
  }
}

export interface Line {
  readonly head: string
  readonly math: string
  /** PT-04: this part went well. */
  readonly ok: boolean
  /** It is of what the player made. */
  readonly mine?: boolean
}
export const tick = (x: number, y: number, r: number, t = 1): string => {
  const k = r * (0.4 + 0.6 * Math.min(1, t))
  return (
    `<g opacity="${Math.min(1, t * 2).toFixed(2)}">` +
    `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${k.toFixed(1)}" fill="#2f9e44" stroke="#165a25" stroke-width="2.2"/>` +
    path(
      `M${(x - k * 0.46).toFixed(1)} ${(y + k * 0.04).toFixed(1)}l${(k * 0.34).toFixed(1)} ${(k * 0.36).toFixed(1)}l${(k * 0.6).toFixed(1)} ${(-k * 0.74).toFixed(1)}`,
      { ink: '#fff', w: k * 0.3 },
    ) +
    '</g>'
  )
}
/** PB-10: the math of a result, line by line as `shown` says, in as many columns as there is room for. */
export function whyCard(
  r: Rect,
  lines: readonly Line[],
  note: string,
  shown: readonly number[],
): string {
  const pad = 12
  const most = Math.max(...lines.map((l) => widthOf(l.math, 14, 700)))
  // Where there is room beside each other, what a kind has and what it needs stand in one column.
  const across = lines.length > 1 && r.w > (most + 24) * 2 && r.h < 230 && r.w > r.h * 1.6
  const pairs = lines.length > 3
  const cols = !across
    ? 1
    : pairs
      ? Math.ceil(lines.length / 2)
      : Math.min(lines.length, Math.floor((r.w - pad) / (most + 24)))
  const rows = pairs && across ? 2 : Math.ceil(lines.length / cols)
  const placeOf = (i: number): readonly [number, number] =>
    pairs && across ? [Math.floor(i / 2), i % 2] : [i % cols, Math.floor(i / cols)]
  const cw = (r.w - pad * 2) / cols
  const noted = note ? wrap(note, r.w - pad * 2, 15) : []
  const free = r.h - 14 - noted.length * 19
  // PB-07: where two rows for each are too much, what it is and its math are in one.
  const wide = Math.max(
    ...lines.map((l) => widthOf(l.head, 13, 700) + widthOf(l.math, 14, 700) + 10 + (l.ok ? 24 : 0)),
  )
  const one = free / rows < 32.5 && wide <= r.w - pad * 2
  const size = Math.min((14 * (cw - (cols > 1 ? 18 : 2))) / most, (free / rows - 24) / 1.25, 24)
  const [head, math] = [14, Math.max(14, size)]
  const each = Math.min(free / rows, one ? 26 : head * 1.3 + math * 1.6)
  const high = each * rows + noted.length * 19
  const top = r.y + 7 + Math.max(0, (r.h - 14 - high) / 2)
  let s = card(r)
  lines.forEach((l, i) => {
    const t = shown[i] ?? 0
    if (t <= 0) return
    const [col, row] = placeOf(i)
    const [x, y] = [r.x + pad + col * cw, top + row * each]
    if (one) {
      const at = x + widthOf(l.head, 13, 700) + 8
      s +=
        `<g opacity="${t.toFixed(2)}">` +
        words(x, y + each / 2 + 5, 13, l.head, '#6a5a4a') +
        words(at, y + each / 2 + 5, 14, l.math, l.mine ? MADE : INK) +
        '</g>' +
        (l.ok ? tick(at + widthOf(l.math, 14, 700) + 14, y + each / 2, 8.5, t) : '')
      return
    }
    s +=
      `<g opacity="${t.toFixed(2)}">` +
      words(x, y + head, head, l.head, '#6a5a4a') +
      words(x, y + head * 1.25 + math, math, l.math, l.mine ? MADE : INK) +
      '</g>' +
      (l.ok ? tick(x + widthOf(l.head, head, 700) + 17, y + head * 0.66, 9.5, t) : '')
  })
  const t = shown[lines.length] ?? 0
  if (t > 0)
    s +=
      `<g opacity="${t.toFixed(2)}">` +
      noted
        .map((q, i) => words(r.x + pad, top + each * rows + 15 + i * 19, 15, q, '#b3341c'))
        .join('') +
      '</g>'
  return s
}
export const plate = (r: Rect, fill: string): string => box(r.x, r.y, r.w, r.h, 8, { fill, w: 0 })
