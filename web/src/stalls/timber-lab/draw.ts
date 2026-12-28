// What the Timber Lab is drawn with, as SVG text (specs/design/world-09/growth/reference/timber-lab-*.png): boards with their mold,
// the shelf, the cards the counts come up on, and the signs between them.
import { comma } from '../shop/tens.ts'
import { MEANS } from '../shop/hollow.ts'
import type { Rect } from '../shop/kind.ts'
import { box, dot, f, f2, fitted, path, put, see, text, wide } from '../shop/pen.ts'
import { GOLD, GOLDEN, INK, MISS, PAPER } from '../shop/world-09.ts'
import { evenly } from './label.ts'
import { ENDS, RIM, SEAM, type Plan } from './plan.ts'
import type { Spot } from './spots.ts'

const WOOD = { face: '#d9ae7a', edge: '#6a4326', grain: 'rgba(140,88,46,.36)' }
const OLD = { face: '#a98a6c', edge: '#4a3428', grain: 'rgba(66,42,28,.42)' }
const SHADE = 'rgba(40,25,50,.27)'
const SHELF = { fill: '#8a6a58', slot: 'rgba(50,30,40,.28)', slotI: '#5e4438', line: '#e7cfa2' }

const MOLD = { tones: ['#557a5a', '#6b9169', '#456450'], ink: '#22372c' } as const
/** An old beam has dots of rare carbon in place of mold. */
const CARBON = { tones: ['#40384a', '#584d60', '#2f2838'], ink: '#1c1526' } as const

// ── a board ──
const TAG = 13
export const tagOf = (w: number, words: string): Rect => {
  const tw = wide(words, TAG) + 14
  return { x: w - tw - 4, y: 4, w: tw, h: 19 }
}
/** And at the other corner, where it stands on the shelf. */
export const placeTag = (words: string): Rect => ({ x: 4, y: 4, w: wide(words, TAG) + 14, h: 19 })
/** The wood with its label under it, from its corner. `label`: what is written there. */
export function plank(w: number, wood: number, h: number, old: boolean, label: string): string {
  const { face, edge, grain } = old ? OLD : WOOD
  // TL-44: all label, with its wood round it.
  if (wood <= 0)
    return (
      box(0, 0, w, h, 8, { fill: face, ink: edge, w: 2.2 }) +
      box(RIM, RIM, w - 2 * RIM, h - 2 * RIM, 5, { fill: PAPER, ink: edge, w: 1.2 }) +
      label
    )
  let lines = ''
  const rows = Math.max(3, Math.round(wood / 13))
  for (let i = 0; i < rows; i++) {
    const y = ((i + 0.55) * wood) / rows
    const bend = (i % 2 ? 1 : -1) * Math.min(5, wood / rows / 2.6)
    lines += `M2 ${f(y)}Q${f(w * 0.28)} ${f(y + bend)} ${f(w * 0.54)} ${f(y)}T${f(w - 2)} ${f(y - bend * 0.4)}`
  }
  // A beam that has stood for thousands of years has split at its ends.
  const cracks = old
    ? path(
        `M1 ${f(wood * 0.36)}l${f(w * 0.1)} ${f(wood * 0.05)}l${f(w * 0.07)} ${f(-wood * 0.05)}M${f(w - 1)} ${f(wood * 0.7)}l${f(-w * 0.09)} ${f(-wood * 0.04)}l${f(-w * 0.08)} ${f(wood * 0.06)}`,
        { ink: OLD.edge, w: 2.4 },
      )
    : ''
  return (
    box(0, 0, w, wood, 5, { fill: face, ink: edge, w: 2.4 }) +
    path(lines, { ink: grain, w: 1.6 }) +
    cracks +
    path(`M6 ${f(wood - 3.4)}H${f(w - 6)}`, { ink: 'rgba(90,50,20,.22)', w: 3 }) +
    box(0, wood + SEAM, w, h - wood - SEAM, 7, { fill: PAPER, ink: INK, w: 2.2 }) +
    label
  )
}
/** So many spots, the first ones of all there are. Rounds as thick lines without length, so that hundreds are three paths. */
export function molds(spots: readonly Spot[], n: number, old: boolean): string {
  const { tones, ink } = old ? CARBON : MOLD
  const ds = ['', '', '']
  let r = 0
  for (const s of spots.slice(0, n)) {
    ds[s.tone] += `M${f(s.x)} ${f(s.y)}h.01`
    r = Math.max(r, s.r)
  }
  const line = (d: string, color: string, width: number): string =>
    `<path d="${d}" fill="none" stroke="${color}" stroke-width="${f2(width)}" stroke-linecap="round"/>`
  const edge = Math.min(1.5, r * 0.42)
  return (
    ds.map((d, i) => (d ? line(d, ink, 2 * r * (SIZES[i] ?? 1) + edge) : '')).join('') +
    ds.map((d, i) => (d ? line(d, tones[i] ?? '', 2 * r * (SIZES[i] ?? 1) - edge) : '')).join('')
  )
}
const SIZES = [0.94, 0.84, 1] as const
export const tagSvg = (at: Rect, words: string): string =>
  box(at.x, at.y, at.w, at.h, 6, { fill: PAPER, ink: INK, w: 1.6 }) +
  text(at.x + at.w / 2, at.y + at.h / 2, TAG, words)
/** What lies under a board that isn't on the shelf, or is in the hand. */
export const shade = (w: number, h: number, up: number): string =>
  box(4 + up * 5, 7 + up * 9, w, h, 8, { fill: SHADE })
/** Round a board that is taken up. */
export const lifted = (w: number, h: number): string =>
  box(-3.5, -3.5, w + 7, h + 7, 9, { ink: INK, w: 6.5 }) +
  box(-3.5, -3.5, w + 7, h + 7, 9, { ink: GOLD, w: 3.6 })

// ── the shelf ──
export interface ShelfLook {
  readonly names: readonly string[]
  readonly ends: readonly [string, string]
  /** Which places have a board, or are about to. */
  readonly full: readonly boolean[]
  /** How far it has grown for the counts. */
  readonly open: number
}
export function shelf(p: Plan, { names, ends, full, open }: ShelfLook): string {
  const at = p.shelf
  const h = at.h + (p.grown.h - at.h) * open
  let s =
    box(at.x + 3, at.y + 5, at.w, h, 13, { fill: SHADE }) +
    box(at.x, at.y, at.w, h, 13, { fill: SHELF.fill, ink: INK, w: 2.6 }) +
    path(`M${f(at.x + 14)} ${f(at.y + 4)}H${f(at.x + at.w - 14)}`, {
      ink: 'rgba(255,235,205,.2)',
      w: 3,
    })
  const narrow = p.w < 130
  p.places.forEach((r, k) => {
    s += box(r.x, r.y, r.w, r.h, 9, { fill: SHELF.slot, ink: SHELF.slotI, w: 2 })
    if (full[k]) return
    const [cx, cy] = [r.x + r.w / 2, r.y + r.h / 2]
    s += box(r.x + 7, r.y + 7, r.w - 14, r.h - 14, 7, {
      ink: SHELF.line,
      w: 2.2,
      more: 'stroke-dasharray="6 6"',
    })
    const end = p.ends.how !== 'in' ? null : k === 0 ? ends[0] : k === 3 ? ends[1] : null
    const size = Math.min(30, r.h * 0.3)
    s += text(cx, cy - (end ? 10 : 0), narrow ? Math.min(24, size) : size, names[k] ?? '', {
      fill: 'rgba(238,216,174,.92)',
    })
    if (end) s += text(cx, cy + 13, fitted([end], 14, 12, r.w - 18), end, { fill: PAPER })
  })
  const { ends: e } = p
  if (e.how === 'over')
    e.at.forEach((q, i) => {
      s += text(q.x, q.y, ENDS, ends[i] ?? '', { fill: PAPER })
    })
  if (e.how === 'beside')
    e.at.forEach((q, i) => {
      const [a = '', b = ''] = (ends[i] ?? '').split(' ')
      s += text(q.x, q.y - 10, 17, a, { fill: PAPER }) + text(q.x, q.y + 11, 17, b, { fill: PAPER })
    })
  return s
}
/** The place that would catch what is held. */
export const catches = (r: Rect, k: number): string =>
  see(
    k,
    box(r.x - 1, r.y - 1, r.w + 2, r.h + 2, 10, { fill: 'rgba(244,199,94,.34)', ink: INK, w: 6 }) +
      box(r.x - 1, r.y - 1, r.w + 2, r.h + 2, 10, { ink: GOLD, w: 3.4 }),
  )
/** Where a place, or the floor under the shelf, would take a board that has been taken up. */
export const invites = (r: Rect): string =>
  box(r.x + 1, r.y + 1, r.w - 2, r.h - 2, 9, { ink: GOLD, w: 3, more: 'stroke-dasharray="9 7"' })
/** Where a board lay. */
export const home = (r: Rect): string =>
  box(r.x + 1, r.y + 1, r.w - 2, r.h - 2, 8, {
    fill: 'rgba(90,60,40,.07)',
    ink: 'rgba(90,60,40,.3)',
    w: 1.8,
    more: 'stroke-dasharray="5 6"',
  })

// ── the counts ──
export interface Counted {
  readonly count: number
  /** "spots on day 3". */
  readonly when: string
  readonly why: string
  /** How much of the reason is seen, and how far it is settled: gold, or red for one that is out of order. */
  readonly known: number
  readonly good: number
  readonly bad: number
  /** What part of the most there is on any board, for a bar where there is room for one. */
  readonly part: number
}
/** A card's letters, and where each row is. The same all through a result, so that nothing moves over. */
export interface CardType {
  readonly count: number
  readonly small: number
  readonly when: boolean
  readonly why: readonly string[]
  /** An upright bar over the words, or one that lies under the count; or none. */
  readonly bar: 'up' | 'along' | null
}
export function cardType(
  { w, h }: Rect,
  whys: readonly string[],
  when: string,
  counts: readonly string[],
): (why: string) => CardType {
  const inner = w - (w < 130 ? 9 : 14)
  const ways: CardType[] = []
  const up = h > 200
  const along = !up && h > 116
  for (const small of up ? [18, 17, 16, 15, 14] : [16, 15, 14])
    for (const says of [true, false])
      ways.push({
        count: up ? 38 : 36,
        small,
        when: says,
        why: [],
        bar: up ? 'up' : along ? 'along' : null,
      })
  const rows = (t: CardType): number =>
    Math.max(...whys.map((y) => evenly(y, inner, t.small).length))
  const high = (t: CardType, count: number): number =>
    count * 0.95 +
    (t.when ? t.small * 1.3 : 0) +
    rows(t) * t.small * 1.2 +
    (t.bar === 'along' ? 20 : t.bar === 'up' ? 90 : 0) +
    12
  let best: CardType | null = null
  for (const says of [true, false]) {
    for (let count = 38; count >= 24 && !best; count -= 2)
      for (const t of ways)
        if (
          t.when === says &&
          high(t, count) <= h &&
          (!says || wide(when, t.small) <= inner) &&
          whys.every((y) => evenly(y, inner, t.small).every((r) => wide(r, t.small) <= inner))
        ) {
          best = { ...t, count: fitted(counts, count, 20, inner) }
          break
        }
    if (best) break
  }
  const type = best ?? { count: 22, small: 14, when: false, why: [], bar: null }
  return (why) => ({ ...type, why: evenly(why, inner, type.small) })
}
export function countCard(r: Rect, t: CardType, it: Counted): string {
  const { x, y, w, h } = r
  const cx = x + w / 2
  const edge = it.bad > 0 ? MISS : INK
  let s =
    box(x + 3, y + 5, w, h, 10, { fill: SHADE }) +
    box(x, y, w, h, 10, { fill: PAPER, ink: edge, w: 2.4 + it.bad * 1.4 })
  if (it.good > 0)
    s += see(
      it.good,
      box(x + 0.6, y + 0.6, w - 1.2, h - 1.2, 9.4, { fill: '#ffeebd', ink: GOLD, w: 4 }) +
        box(x - 1.6, y - 1.6, w + 3.2, h + 3.2, 11.6, { ink: INK, w: 1.8 }),
    )
  const words = (t.when ? t.small * 1.3 : 0) + t.why.length * t.small * 1.2
  const number = (at: number): string =>
    text(cx, at, t.count, comma(it.count), { fill: MEANS.much })
  let at: number
  if (t.bar === 'up') {
    // From the ground up, as high as its count, with the count on top of it.
    const ground = y + h - words - 14
    const room = ground - y - t.count - 16
    const high = Math.max(3, room * it.part)
    const bw = Math.min(74, w * 0.46)
    s +=
      box(cx - bw / 2, ground - high, bw, high, 5, { fill: '#7fa183', ink: '#2f4a3c', w: 2.2 }) +
      path(`M${f(x + 12)} ${f(ground)}H${f(x + w - 12)}`, { ink: INK, w: 2.6 }) +
      number(ground - high - t.count * 0.55)
    at = ground + 8
  } else {
    const all = t.count * 0.95 + words + (t.bar ? 20 : 0)
    at = y + (h - all) / 2 + t.count * 0.95
    s += number(at - t.count * 0.5)
    if (t.bar) {
      const long = w - 36
      s +=
        box(x + 18, at + 2, long, 11, 5.5, { fill: '#e6dccb', ink: '#8b7a72', w: 1.4 }) +
        box(x + 18, at + 2, Math.max(11, long * it.part), 11, 5.5, {
          fill: '#7fa183',
          ink: '#2f4a3c',
          w: 2,
        })
      at += 20
    }
  }
  if (t.when) {
    s += text(cx, at + t.small * 0.62, t.small, it.when, { fill: '#5d4d6b' })
    at += t.small * 1.3
  }
  s += see(
    it.known,
    t.why
      .map((row, i) =>
        text(cx, at + t.small * (0.6 + i * 1.2), t.small, row, { fill: MEANS.every }),
      )
      .join(''),
  )
  return s
}
/** The sign between one count and the next: open to the bigger one, so against the order where that comes first. */
export type Sign = 'less' | 'more' | 'trade'
export function between(
  x: number,
  y: number,
  r: number,
  sign: Sign,
  down: boolean,
  k: number,
  won: number,
): string {
  if (k <= 0) return ''
  const bad = sign !== 'less'
  const fill = bad ? '#fff' : won > 0 ? GOLD : PAPER
  const ink = bad ? MISS : won > 0 ? INK : GOLDEN
  const a = r * 0.42
  const mark =
    sign === 'trade'
      ? path(
          `M${f(-a * 1.2)} ${f(-a * 0.62)}H${f(a)}m${f(-a * 0.7)} ${f(-a * 0.7)}l${f(a * 0.7)} ${f(a * 0.7)}l${f(-a * 0.7)} ${f(a * 0.7)}M${f(a * 1.2)} ${f(a * 0.72)}H${f(-a)}m${f(a * 0.7)} ${f(-a * 0.7)}l${f(-a * 0.7)} ${f(a * 0.7)}l${f(a * 0.7)} ${f(a * 0.7)}`,
          { ink, w: r * 0.17 },
        )
      : path(
          sign === 'less'
            ? `M${f(a)} ${f(-a)}L${f(-a)} 0L${f(a)} ${f(a)}`
            : `M${f(-a)} ${f(-a)}L${f(a)} 0L${f(-a)} ${f(a)}`,
          { ink, w: r * 0.27 },
        )
  const size = k < 1 ? k * (1 + 0.6 * Math.sin(k * Math.PI)) : 1
  return put(
    x,
    y,
    size,
    dot(0, 0, r, { fill, ink: bad ? MISS : INK, w: 2.2 }) +
      (down ? `<g transform="rotate(90)">${mark}</g>` : mark),
  )
}
/** What a card hangs on, under its board. */
export const string = (x: number, y0: number, y1: number): string =>
  path(`M${f(x)} ${f(y0)}V${f(y1)}`, { ink: SHELF.line, w: 3 })
