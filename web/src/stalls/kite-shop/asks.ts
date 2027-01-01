// The questions of the Kite Shop (specs/stalls/w04-kite-shop.md KS-02, KS-03): each is a button that stands up from its board, with a
// small drawing and an empty place where its answer comes. As SVG text.
import { box, INK, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { at, block, clamp, fade, n, right, rowsIn, text, wide } from './pen.ts'
import type { Plan } from './plan.ts'
import { answer, canAsk, type Job } from './rounds.ts'
import { glyph } from './sail.ts'
import type { Scene } from './scene.ts'
import type { Ask } from './shapes.ts'
import { LABELS, meansOf, SAID, threes } from './words.ts'

/** How far a button stands up from the board. */
const UP = 4
/** Where the drawing is: beside both rows, beside one of them, over the answer's place, or in it until the answer comes: at the right, or under
 * the question. */
type Way = 'beside' | 'row' | 'over' | 'in' | 'under'
interface Set {
  readonly way: Way
  /** How big the question is, and its plain words, or none. */
  readonly size: number
  readonly note: number
  readonly pad: number
  /** The answer's place, and how wide a drawing is. */
  readonly slot: { readonly w: number; readonly h: number }
  readonly pic: number
  /** For 'row': whether a drawing of this board has to be beside the question, so that all are that can. */
  readonly up: boolean
}
interface Lines {
  readonly asks: readonly string[]
  readonly means: readonly string[]
  readonly high: number
  /** For 'row': beside which the drawing is, where it has no room beside both. */
  readonly by: 'both' | 'asks' | 'means'
}
const ROW = 1.16
const GAP = 6
/** How wide words are at the size of 1, each measured once. */
const known = new Map<string, number>()
function long(words: string, size: number): number {
  let w = known.get(words)
  if (w === undefined) {
    w = wide(words, 100) / 100
    known.set(words, w)
  }
  return w * size
}
/** As few rows as it takes, or nothing where a word is too long. */
function broken(words: string, w: number, size: number): readonly string[] | null {
  const rows: string[] = []
  for (const word of words.split(' ')) {
    const more = rows.length ? `${rows.at(-1) ?? ''} ${word}` : word
    if (rows.length && long(more, size) <= w) rows[rows.length - 1] = more
    else if (long(word, size) > w) return null
    else rows.push(word)
  }
  return rows
}
/** How a question is written so, or nothing where it has no room. `even`: with its rows as even as they can be. */
function lines(job: Job, a: Ask, r: Rect, s: Set, even = false): Lines | null {
  const own = r.w - 2 * s.pad - (s.way === 'under' ? 0 : s.slot.w + GAP)
  const less = own - s.pic - GAP
  const face = r.h - UP
  const set = (words: string, w: number, size: number): readonly string[] | null => {
    const rows = broken(words, w, size)
    const same = even && rows && rows.length > 1 ? rowsIn(words, w, 999, size, size).rows : rows
    return same && same.length === rows?.length ? same : rows
  }
  const [asked, meant] = [SAID[a].asks, meansOf(job, a)]
  const highOf = (q: number, m: number): number => q * s.size * ROW + m * s.note * ROW
  if (s.way === 'row') {
    if (long(asked, s.size) > own || long(meant, s.note) > own) return null
    const [one, two] = [long(asked, s.size) <= less, long(meant, s.note) <= less]
    const by = one && two ? 'both' : one ? 'asks' : two ? 'means' : null
    const high = highOf(1, 1)
    return by && high <= face - 4 ? { asks: [asked], means: [meant], high, by } : null
  }
  const room = s.way === 'beside' ? less : own
  const asks = set(asked, room, s.size)
  let means = s.note ? set(meant, room, s.note) : []
  // What it is called has a row of its own, where there are two.
  const [plain = '', name] = meant.split(': ')
  if (means?.length === 2 && name && long(`${plain}:`, s.note) <= room) means = [`${plain}:`, name]
  if (!asks || !means) return null
  const high = highOf(asks.length, means.length) + (s.way === 'under' ? s.slot.h + 2 : 0)
  return high <= face - (s.note ? 3.5 : 3) ? { asks, means, high, by: 'both' } : null
}
const kept = new WeakMap<Plan['chips'], Set>()
/** All on a board are written alike, as big as the longest of them can be. */
function setOf(job: Job, { chips, small }: Plan): Set {
  const was = kept.get(chips)
  if (was) return was
  const r = chips[0] ?? { x: 0, y: 0, w: 200, h: 50 }
  const face = r.h - UP
  const pad = r.w < 175 ? 7 : r.w < 190 ? 8 : 10
  const all = (s: Set): boolean => job.asks.every((a) => lines(job, a, r, s) !== null)
  const made = (way: Way, size: number, note: number): Set => {
    const stacked = way === 'over'
    const w = clamp(Math.min(face * 0.84, r.w * 0.19), stacked ? 30 : 34, 58)
    return {
      ...{ way, size, note, pad },
      slot: {
        w,
        h:
          way === 'under'
            ? 25
            : stacked
              ? Math.min(w * 0.8, face * 0.46)
              : Math.min(w * 0.86, face - 10),
      },
      up: false,
      pic:
        way === 'row' ? 26 : stacked ? Math.min(w, face * 0.42 * 1.2) : clamp(face * 0.74, 27, 54),
    }
  }
  const up = (s: Set): boolean => job.asks.some((a) => lines(job, a, r, s)?.by === 'asks')
  const ways: readonly Way[] = r.h < 60 ? ['beside', 'row'] : ['beside', 'over']
  const fits: Set[] = []
  if (!small)
    for (let size = clamp(r.h * 0.32, 15.5, 22); size >= 13; size -= 0.5) {
      // One whose drawings can all be in the middle comes before one a little bigger.
      if (fits.some((q) => !up(q) || q.size > size + 1)) break
      for (const note of [clamp(size - 1, 13, 18), 14, 13])
        if (note <= size) fits.push(...ways.map((w) => made(w, size, note)).filter(all))
    }
  for (let size = 16; size >= 9 && !fits.length; size -= 0.5)
    for (const way of size >= 10 ? (['in', 'under'] as const) : (['in'] as const))
      fits.push(...[{ ...made(way, size, 0), pad: 7 }].filter(all))
  const one = fits.find((q) => !up(q)) ?? fits[0] ?? made('in', 9, 0)
  const set = { ...one, up: up(one) }
  kept.set(chips, set)
  return set
}

function chip(s: Scene, r: Rect, a: Ask, i: number): string {
  const { job, work } = s
  const set = setOf(job, s.plan)
  const asked = work.asked.includes(a)
  const yes = answer(job, a)
  const live = !s.ended && canAsk(job, work, a)
  const down = s.press?.kind === 'ask' && s.press.i === i
  // One that has been pressed stays down.
  const face = { ...r, h: r.h - UP, y: r.y + (live ? (down ? 2.5 : 0) : UP) }
  const [fill, edge] = asked
    ? yes
      ? ['#dff5d3', '#2f8f43']
      : ['#ffe6d4', '#c9602a']
    : live
      ? ['#d3e9fa', '#1f6fb5']
      : ['#e2cfae', '#b0905f']
  const ink = asked || live ? INK : '#7d6747'
  const soft = asked || live ? '#454a66' : '#8a7350'
  const t = lines(job, a, r, set, true) ?? {
    asks: [SAID[a].asks],
    means: [],
    high: set.size,
    by: 'both',
  }
  const x = face.x + set.pad
  const y = face.y + face.h / 2
  const top = y - t.high / 2
  const q = t.asks.length * set.size * ROW
  const words =
    block(x, top + q / 2, set.size, t.asks, ink, 'start') +
    (t.means.length
      ? block(x, top + q + (t.means.length * set.note * ROW) / 2, set.note, t.means, soft, 'start')
      : '')
  const { slot, way, pic } = set
  const inside = way === 'in' || way === 'under'
  const sx = right(face) - set.pad * 0.8 - slot.w
  const both = pic * 0.78 + 4 + slot.h
  const sy =
    way === 'over'
      ? y + both / 2 - slot.h
      : way === 'under'
        ? top + t.high - slot.h
        : y - slot.h / 2
  const gx = way === 'over' || inside ? sx + slot.w / 2 : sx - GAP - pic / 2
  const gy =
    way === 'over'
      ? y - both / 2 + pic * 0.39
      : way === 'row'
        ? t.by === 'means'
          ? y + 7
          : set.up
            ? y - 6
            : y
        : way === 'under'
          ? sy + slot.h / 2
          : y
  const k = s.told[a] ?? 0
  const size = slot.w * (inside ? 0.42 : 0.46)
  const place =
    box(sx, sy, slot.w, slot.h, 7, {
      fill: asked ? (yes ? '#1f7a33' : '#b84a10') : live ? '#fff' : '#eee1c8',
      ink: asked ? (yes ? '#155f27' : '#8c360a') : edge,
      w: asked ? 2 : 1.8,
      more: asked ? '' : 'stroke-dasharray="4 4"',
    }) +
    (asked
      ? at(
          sx + slot.w / 2,
          sy + slot.h / 2,
          text(0, 0, size, yes ? LABELS.yes : LABELS.no, '#fff'),
          0.6 + 0.4 * Math.min(1, k * 1.2),
        )
      : '')
  const small = inside ? Math.min(slot.w - 8, (slot.h - 6) * 1.2) : pic
  const drawing =
    asked && inside
      ? ''
      : fade(asked || live ? 1 : 0.45, at(gx, gy, glyph(a, threes(job)), small / 36))
  return (
    (live
      ? box(r.x, r.y + UP, r.w, r.h - UP, 12, { fill: edge, w: 0 }) +
        box(face.x, face.y, face.w, face.h, 12, { fill, w: 0 }) +
        path(`M${n(face.x + 12)} ${n(face.y + 3)}h${n(face.w - 24)}`, {
          ink: '#fff',
          w: 2.2,
          more: 'stroke-opacity=".8"',
        })
      : box(face.x + 1, face.y, face.w - 2, face.h - 1, 12, { fill, ink: edge, w: 2 })) +
    words +
    place +
    drawing
  )
}
export const questions = (s: Scene): string =>
  s.job.asks.map((a, i) => (s.plan.chips[i] ? chip(s, s.plan.chips[i], a, i) : '')).join('')
