// What the player works with, as SVG text (specs/stalls/w09-seed-bank.md §2, §6): the bed with its holes, the two bags, and the
// four cards with their pictures. Where they go is plan.ts.
import { evenRows } from '../shop/board.ts'
import type { Rect } from '../shop/kind.ts'
import { box, dot, f, oval, path, put, see, text, wide } from '../shop/pen.ts'
import { GOLD, INK, PAPER } from '../shop/world-09.ts'
import { middle, type Bench, type Head } from './plan.ts'
import { bean, mouse, plant, standOf, stub } from './plants.ts'
import type { Card } from './rounds.ts'
import type { Beans } from './work.ts'
import { cardText, SIGN } from './words.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
export const WOOD = '#8a5d43'
export const SOIL = '#6b4433'
export const DARK = '#4a2c22'
/** The numbers of the two steps, and the tick on what is picked. */
export const STEP = '#4f7388'
const FURROW = 'rgba(255,220,180,.1)'

/** The wooden frame that a bed is in. */
export const frame = ({ x, y, w, h }: Rect): string =>
  box(x + 3, y + 5, w, h, 11, { fill: 'rgba(40,25,50,.24)' }) +
  box(x, y, w, h, 11, { fill: WOOD, ink: INK, w: 2.6 }) +
  path(`M${f(x + 12)} ${f(y + 4.5)}H${f(x + w - 12)}`, { ink: 'rgba(255,225,190,.22)', w: 2.4 })
/** Turned earth. */
export function soil({ x, y, w, h }: Rect, edge = DARK, line = 2.2): string {
  const r = Math.min(9, h * 0.2)
  let rows = ''
  const many = Math.max(1, Math.round(h / 22))
  for (let i = 0; i < many; i++) {
    const ry = y + (h * (i + 0.5)) / many
    rows += `M${f(x + 7)} ${f(ry + 1.5)}Q${f(x + w * 0.27)} ${f(ry - 4)} ${f(x + w * 0.5)} ${f(ry)}T${f(x + w - 7)} ${f(ry - 1)}`
  }
  return (
    box(x, y, w, h, r, { fill: SOIL, ink: edge, w: line }) + path(rows, { ink: FURROW, w: 2.8 })
  )
}

/** The question over what answers it, as long as there is room for. */
export function head(
  { x, y, size, w }: Head,
  n: number,
  words: readonly string[],
  fill: string,
): string {
  const r = size * 0.7
  const said = words.find((t) => wide(t, size) <= w) ?? words.at(-1) ?? ''
  return (
    dot(x, y, r, { fill: STEP, ink: INK, w: 2 }) +
    text(x, y, size * 0.9, String(n), { fill: '#fff' }) +
    text(x + r + 7, y, size, said, { fill, at: 'start' })
  )
}

/** SB-02: the bed as it lies, without what is in it. */
export function bench(b: Bench): string {
  const bags = b.bags.length > 0
  return (
    frame(b.panel) +
    soil(b.soil) +
    head(b.head, 1, bags ? [SIGN.bags, SIGN.many, SIGN.start] : [SIGN.plant, SIGN.many], PAPER) +
    head(b.then, 2, [SIGN.then], INK) +
    // Where there is room for it, the trowel she left there.
    (!bags && b.panel.w > 560 && b.head.size > 15
      ? trowel(b.panel.x + b.panel.w - 92, b.head.y)
      : '') +
    b.holes.map((h) => hollow(h)).join('')
  )
}
const trowel = (x: number, y: number): string =>
  put(
    x,
    y,
    1,
    path('M24 -1.5L36 -2V3L24 2.5z', { fill: '#8fa3b5', ink: INK, w: 1.8 }) +
      path('M36 -7Q60 -9 76 0Q60 10 36 8Q32 0 36 -7z', { fill: '#aebfcc', ink: INK, w: 2 }) +
      path('M42 -2.5Q55 -4 66 -.5', { ink: '#fff', w: 2 }) +
      box(0, -4.5, 25, 9.5, 4.5, { fill: '#c5705a', ink: INK, w: 2 }),
    -4,
  )
const sizeOf = (h: Rect): number => Math.min(2.8, h.w / 36, h.h / 27)
function hollow(h: Rect): string {
  const { x, y } = middle(h)
  const k = sizeOf(h)
  return oval(x, y + 3 * k, 14 * k, 8.4 * k, { fill: DARK })
}
/** A hole with a bean in it, or the ring that says one can go there. `k`: how far the bean has come down. */
export function hole(h: Rect, k: number, glow: boolean): string {
  const { x, y } = middle(h)
  const s = sizeOf(h)
  const ring = see(
    1 - k,
    dot(x, y, 8.4 * s, {
      ink: glow ? GOLD : 'rgba(231,207,162,.7)',
      w: glow ? 3 : 2,
      more: 'stroke-dasharray="4 5"',
    }),
  )
  return ring + (k > 0 ? bean(x, y - (1 - k) * 26, s * (0.8 + 0.2 * k)) : '')
}

/** SB-24: a bag of beans, or the little hoe that takes some out. */
export function bag(at: Rect, by: Beans, on: boolean, big: number, part?: 'plate' | 'bag'): string {
  const { x, y } = middle(at)
  const k = Math.min(1.5, at.w / 46, at.h / 44) * (1 + 0.06 * big)
  const words = `${by > 0 ? '+' : '−'}${String(Math.abs(by))}`
  const plate = box(at.x, at.y, at.w, at.h, 9, {
    fill: on ? 'rgba(255,240,214,.16)' : 'rgba(255,240,214,.06)',
    ink: 'rgba(255,236,205,.4)',
    w: 1.6,
  })
  const inner =
    by > 0
      ? path('M-15 -11Q-21 5 -17 15Q0 20 17 15Q21 5 15 -11z', {
          fill: '#e4cf9f',
          ink: '#6d4a16',
          w: 2,
        }) +
        path('M-16 -11Q0 -6 16 -11L12 -18Q0 -14 -12 -18z', {
          fill: '#d3b77c',
          ink: '#6d4a16',
          w: 2,
        }) +
        (by === 10
          ? bean(-7, -16.5, 0.72, 10) + bean(1, -18.5, 0.72, 50) + bean(8, -16, 0.72, -20)
          : bean(0, -17, 0.8, 20))
      : box(-18, -12, 36, 27, 8, { fill: '#6b4433', ink: '#e4cf9f', w: 2 })
  if (part === 'plate') return plate
  return (
    (part ? '' : plate) +
    see(
      on ? 1 : 0.42,
      put(x, y + (by > 0 ? 1.5 * k : -1.5 * k), k, inner) +
        text(x, y + (by > 0 ? 5 * k : 0), Math.max(14, 15 * k), words, {
          fill: by > 0 ? INK : PAPER,
        }),
    )
  )
}

// ── the cards ──
const arrow = (x: number, y: number): string =>
  path(`M${f(x)} ${f(y)}h17m-7 -6l7 6l-7 6`, { ink: INK, w: 3 })
const sign = (x: number, y: number): string =>
  path(`M${f(x - 6)} ${f(y)}h12m-6 -6v12`, { ink: INK, w: 3.6 })
/** A few plants close together: n of them in so much room, the foot of the lowest at the bottom. */
function lot(n: number, at: Rect, young = false): string {
  const { s, at: all } = standOf(n, n, at)
  // With their feet on the same ground as the others.
  const down = n < 4 ? 49 - (all[0]?.[1] ?? 49) : 0
  return all.map(([x, y]) => plant(x, y + down, Math.min(s, 1.05), young)).join('')
}
const area = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h })
/** A bed with a patch in it. */
const patch = (x: number, w: number): string =>
  box(x, 33, w, 19, 5, { fill: SOIL, ink: DARK, w: 1.8 }) +
  Array.from({ length: 4 }, (_, i) => plant(x + (w * (i + 0.5)) / 4, 43, 0.62)).join('')
/** What a card does, drawn in a room of 136 by 56. */
function picture(card: Card): string {
  switch (card.what) {
    case 'turns':
      return plant(21, 49, 1.05) + arrow(42, 31) + lot(card.n, area(66, 8, 68, 46))
    case 'stays':
      return (
        plant(18, 49, 1.05) +
        arrow(37, 31) +
        plant(76, 49, 1.05) +
        lot(card.n, area(92, 8, card.n > 1 ? 44 : 34, 46), true)
      )
    case 'patch':
      return patch(3, 54) + sign(71, 33) + lot(card.n, area(84, 8, 50, 46), true)
    case 'come':
      return patch(8, 62) + sign(86, 33) + lot(2, area(98, 14, 34, 40), true)
    case 'eat':
      return patch(8, 74) + mouse(103, 51, 0.92)
    case 'moreShare':
      return share(card.of, card.of, 84) + sign(98, 33) + plant(119, 49, 1, true)
    case 'eatShare':
      return share(card.of, card.of - 1, 134)
    case 'leaveShare':
      return share(card.of, 1, 134)
  }
}
/** So many plants in one row or two, of which the mice have left some, and a mouse at the last. */
function share(of: number, left: number, w: number): string {
  const all = standOf(of, of, area(1, 4, w, 50))
  const k = Math.min(all.s, 1)
  const row = all.at.map(([x, y], i) => (i < left ? plant(x, y, k) : stub(x, y, k * 1.35))).join('')
  const [x, y] = all.at[of - 1] ?? [0, 0]
  return left < of ? row + mouse(Math.min(x + 9, 116), Math.max(y, 46) + 5, 0.74) : row
}
/** How a card is laid out: its picture over its words, or in a low card beside them. */
interface CardPlan {
  readonly k: number
  readonly words: { readonly w: number; readonly h: number }
  readonly art: readonly [x: number, y: number]
  readonly text: readonly [x: number, y: number]
}
function cardPlan({ w, h }: Rect, rows: number, size: number): CardPlan {
  const side = h < 92
  // In the smallest there are the words alone.
  const k = side
    ? w < 132
      ? 0
      : Math.min((w * 0.36) / 136, (h - 12) / 56)
    : Math.min((w - 14) / 136, (h - 16 - 2.44 * size) / 56, 1.75)
  const words = side
    ? { w: w - 136 * k - (k ? 17 : 10), h: h - 6 }
    : { w: w - 12, h: h - 56 * k - 12 }
  const high = rows * size * 1.22
  const free = h - 56 * k - Math.max(high, 2.44 * size)
  return {
    k,
    words,
    art: side ? [7, (h - 56 * k) / 2] : [(w - 136 * k) / 2, free * 0.42],
    text: side
      ? [w - 6 - words.w / 2, h / 2]
      : [w / 2, h - free * 0.3 - Math.max(high, 2.44 * size) / 2],
  }
}
const rowsIn = (card: Card, w: number, size: number): string[] =>
  evenRows([cardText(card)], w, size).map((r) =>
    r.tokens.map(({ it }) => (typeof it === 'string' ? it : it.chip)).join(' '),
  )
/** The letters at which the words of all four fit, so that no card is louder than another. */
export function cardSize(at: Rect, all: readonly Card[]): number {
  let size = clamp(at.w * 0.098, 13.5, 21)
  const fits = (): boolean =>
    all.every((it) => {
      const { words } = cardPlan(at, 2, size)
      const rows = rowsIn(it, words.w, size)
      return (
        rows.length * size * 1.22 <= words.h && rows.every((r) => wide(r, size) <= words.w + 0.5)
      )
    })
  while (size > 12 && !fits()) size -= 0.5
  return size
}
/** The mark of what is picked: a tick in the blue of the steps' numbers. */
const chosen = (x: number, y: number, r: number): string =>
  dot(x, y, r, { fill: STEP, ink: INK, w: 2 }) +
  path(
    `M${f(x - r * 0.45)} ${f(y)}L${f(x - r * 0.1)} ${f(y + r * 0.38)}L${f(x + r * 0.5)} ${f(y - r * 0.38)}`,
    { ink: '#fff', w: r * 0.28 },
  )
/** A card, `lift` of the way off the table. */
export function card(at: Rect, it: Card, picked: number, size: number, lift = 0): string {
  const { x, y, w, h } = at
  const rows = rowsIn(it, cardPlan(at, 2, size).words.w, size)
  const { k, art, text: to } = cardPlan(at, rows.length, size)
  return (
    box(x + 3, y + 5 + 8 * lift, w, h, 11, { fill: `rgba(40,25,50,${lift ? '.2' : '.24'})` }) +
    box(x, y, w, h, 11, { fill: PAPER, ink: INK, w: 2.4 }) +
    see(
      picked,
      box(x, y, w, h, 11, { fill: '#ffeec4', ink: GOLD, w: 5 }) +
        box(x - 2.6, y - 2.6, w + 5.2, h + 5.2, 13, { ink: INK, w: 1.7 }),
    ) +
    (k ? put(x + art[0], y + art[1], k, picture(it)) : '') +
    rows
      .map((r, i) =>
        text(x + to[0], y + to[1] + (i - (rows.length - 1) / 2) * size * 1.22, size, r),
      )
      .join('') +
    // Not told by color alone; and not in green, which says that something is right.
    see(picked, chosen(x + w - 4, y + h - 4, Math.min(12, h * 0.17)))
  )
}

/** SB-25: what hides the first bed. */
export function straw({ x, y, w, h }: Rect, k: number): string {
  if (k <= 0) return ''
  let light = ''
  let deep = ''
  const many = Math.round((w * h) / 190)
  for (let i = 0; i < many; i++) {
    const sx = x + 4 + ((i * 0.7549) % 1) * (w - 36)
    const sy = y + 9 + ((i * 0.5698) % 1) * (h - 18)
    const d = `M${f(sx)} ${f(sy)}l${f(20 + ((i * 13) % 9))} ${f(((i * 29) % 13) - 6)}`
    if (i % 3) light += d
    else deep += d
  }
  return see(
    k,
    box(x + 1.5, y + 1.5, w - 3, h - 3, Math.min(8, h * 0.2), { fill: '#d9b565' }) +
      path(deep, { ink: '#a97f35', w: 2.6 }) +
      path(light, { ink: '#f3dc98', w: 2.6 }),
  )
}
