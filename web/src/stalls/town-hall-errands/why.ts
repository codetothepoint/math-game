// Why it came out so (specs/stalls/w04-town-hall-errands.md TE-10): every step of the errand as a picture with everybody in it,
// its math under it, and what the last few mean.
import { widthOf } from '../bakery/view/writing.js'
import { box, oval } from '../../town-games/draw.ts'
import type { Layout, Rect } from '../shop/kind.ts'
import { MADE, sign, TERM } from '../shop/look.ts'
import { comma } from '../shop/tens.ts'
import { at, face } from './folk.ts'
import { apple, pumpkin } from './goods.ts'
import { pack } from './pack.ts'
import {
  cameOf,
  fullOf,
  restOf,
  rightOf,
  stepsOf,
  unitOf,
  type Errand,
  type Line,
} from './rounds.ts'
import { wantedAt } from './pictures.ts'
import { big, said } from './tags.ts'
import { hadLine, reads, restLine, SIGN } from './words.ts'

/** How wide and high one of them is in a tray, and the tray's edge. */
const ONE = 27
const EDGE = 9
/** The colors of a tray, by what it stands for. */
const TRAY = {
  wagon: ['#cfe2fa', '#2a62a6'],
  boat: ['#ffd9d0', '#a8341f'],
  row: ['#e3c6a4', '#6e4a2a'],
  basket: ['#f1d9b0', '#8a5426'],
  plain: ['#eef3e6', '#8aa07a'],
  more: ['#fff0b3', '#b98a2c'],
  tables: ['#fff3f0', '#d0655a'],
  wagons: ['#fbeab0', '#a87c16'],
  crates: ['#e8c596', '#5d3312'],
  pies: ['#fbdca6', '#8a4a12'],
  plates: ['#fff', '#8a7a66'],
} as const
type Look = keyof typeof TRAY

interface Tray {
  readonly look: Look
  /** Which of them are in it, by their numbers. */
  readonly all: readonly number[]
  /** Places in it with nobody. */
  readonly empty?: number
  /** How many side by side at most. */
  readonly wide?: number
  /** On their way out, or left over. */
  readonly fade?: boolean
  readonly ring?: boolean
}
const range = (a: number, b: number): number[] =>
  Array.from({ length: Math.max(0, b - a) }, (_, i) => a + i)

function trays(e: Errand, all: readonly Tray[], r: Rect): string {
  const unit = unitOf(e.kind)
  const one = (i: number): string => {
    const second = e.come.way === 'two' && i >= e.come.a
    if (unit === 'pumpkins') return at(0, 10, pumpkin(second, 11))
    if (unit === 'apples') return at(0, 9, apple(second, 10))
    return at(0, 1, face(i, 'calm', e.come.way === 'two' ? second : i % 4 === 2), 0.84)
  }
  const sizes = all.map((t) => {
    const n = t.all.length + (t.empty ?? 0)
    const cols = Math.min(n, t.wide ?? n)
    const rows = Math.ceil(n / cols)
    return { w: cols * ONE + EDGE * 2, h: rows * ONE + EDGE * 1.4, cols }
  })
  const spots = pack(sizes, { ...r, most: 1.5, gap: 9 })
  return all
    .map((t, i) => {
      const [s, p] = [sizes[i], spots[i]]
      if (!s || !p) return ''
      const [fill, ink] = TRAY[t.look]
      const spot = (j: number): readonly [number, number] => [
        -s.w / 2 + EDGE + (0.5 + (j % s.cols)) * ONE,
        -s.h + EDGE * 0.7 + (0.5 + Math.floor(j / s.cols)) * ONE,
      ]
      const n = t.all.length
      return at(
        p.x,
        p.y,
        (t.ring
          ? box(-s.w / 2 - 6, -s.h - 6, s.w + 12, s.h + 12, 18, {
              ink: TERM,
              w: 5,
              more: 'stroke-dasharray="3 9"',
            })
          : '') +
          box(-s.w / 2, -s.h, s.w, s.h, 12, { fill, ink, w: 3.4 }) +
          (t.fade ? '<g opacity=".32">' : '') +
          t.all.map((k, j) => at(...spot(j), one(k))).join('') +
          (t.fade ? '</g>' : '') +
          range(n, n + (t.empty ?? 0))
            .map((j) => oval(...spot(j), 9, 9, { ink, w: 2.4, more: 'stroke-dasharray="3 5"' }))
            .join(''),
        p.k,
      )
    })
    .join('')
}

/** "46 ÷ 4 = 11 R 2", its middle at x, y, no wider than w. */
function math(l: Line, x: number, y: number, w: number, most: number): string {
  const [a, z] = [`${comma(l.a)} ${SIGN[l.op]} ${comma(l.b)} =`, reads(l.to)]
  const wide = (s: number): number => widthOf(a, s, 700) + widthOf(z, s, 700) + s * 0.3
  const size = Math.min(most, (most * w) / wide(most))
  const from = x - wide(size) / 2
  return (
    sign(from + widthOf(a, size, 700) / 2, y, a, size) +
    sign(from + wide(size) - widthOf(z, size, 700) / 2, y, z, size, '#17703a')
  )
}

/** What each step looks like. */
function pictureOf(e: Errand, l: Line): Tray[] {
  const came = cameOf(e)
  if (l.op === 'x' && e.come.way === 'groups') {
    const { each, many, by } = e.come
    return range(0, many).map((g) => ({ look: by, all: range(g * each, (g + 1) * each) }))
  }
  const wide = (n: number): number => Math.max(5, Math.ceil(Math.sqrt(n * 1.7)))
  if (l.op === '+') {
    const two = e.come.way === 'two'
    return [
      { look: 'plain', all: range(0, l.a), wide: wide(l.a) },
      {
        look: 'more',
        all: range(two ? l.a : came, (two ? l.a : came) + l.b),
        wide: two ? wide(l.b) : 3,
      },
    ]
  }
  if (l.op === '-')
    return [
      { look: 'plain', all: range(0, l.a - l.b), wide: wide(l.a) },
      { look: 'more', all: range(l.a - l.b, l.a), wide: 3, fade: true },
    ]
  // Shared out: who stays, as they were filled in.
  const gone = e.then?.op === '-' ? e.then.n : 0
  const stay = [
    ...range(0, came - gone),
    ...range(came, came + (e.then?.op === '+' ? e.then.n : 0)),
  ]
  const [full, rest] = [fullOf(e), restOf(e)]
  const cols =
    e.kind === 'crates' || e.kind === 'pies' ? Math.min(e.size, e.size === 4 ? 2 : 3) : e.size
  const out: Tray[] = range(0, full).map((g) => ({
    look: e.kind,
    all: stay.slice(g * e.size, (g + 1) * e.size),
    wide: cols,
  }))
  if (rest)
    out.push(
      e.ask === 'all'
        ? {
            look: e.kind,
            all: stay.slice(full * e.size),
            empty: e.size - rest,
            wide: cols,
            ring: true,
          }
        : { look: 'plain', all: stay.slice(full * e.size), wide: cols, ring: true },
    )
  return out
}

/** Where the pictures go: the last is the biggest, and leaves the corner free. */
function frames({ play, corner, view, shape }: Layout, n: number): Rect[] {
  const gap = 12
  const low = play.y + play.h
  const { x, w } = play
  const y = play.y + (shape === 'wide' ? 2 : 0)
  if (shape === 'tall') {
    const each = (low - y - gap * (n - 1)) / (n + 0.25)
    return range(0, n).map((i) => ({
      x,
      y: y + i * (each + gap),
      w,
      h: i === n - 1 ? each * 1.25 : each,
    }))
  }
  if (play.h > w * 0.6) {
    const last = (shape === 'wide' ? corner.y - 12 : low - 6) - y
    if (n === 2)
      return [
        { x, y, w: w * 0.44 - gap / 2, h: last },
        { x: x + w * 0.44 + gap / 2, y, w: w * 0.56 - gap / 2, h: last },
      ]
    const top = last * 0.44
    const half = (w - gap) / 2
    return [
      { x, y, w: half, h: top },
      { x: x + half + gap, y, w: half, h: top },
      { x, y: y + top + gap, w, h: last - top - gap },
    ]
  }
  // The two buttons in the corner reach further to the left than Submit did.
  const free = view.right - view.safe.right * view.dp - 306 * view.dp - x
  const side = Math.max(150, (free - gap * (n - 1)) / (n - 1))
  const first = n === 2 ? Math.min(side, w * 0.44) : side
  const from = x + (first + gap) * (n - 1)
  return [
    ...range(0, n - 1).map((i) => ({ x: x + i * (first + gap), y, w: first, h: low - y })),
    { x: from, y, w: x + w - from, h: corner.y - 10 - y },
  ]
}

export function why(e: Errand, n: number, l: Layout): string {
  const steps = stepsOf(e)
  const rs = frames(l, steps.length)
  const { dp } = l.view
  const right = rightOf(e)
  return steps
    .map((s, i) => {
      const r = rs[i]
      if (!r) return ''
      const last = i === steps.length - 1
      const size = Math.max(21 * dp, Math.min(40, r.h * 0.12))
      const foot = r.y + r.h
      const card =
        box(r.x + 4, r.y + 6, r.w, r.h, 18, { fill: 'rgba(60,40,30,.25)', w: 0 }) +
        box(r.x, r.y, r.w, r.h, 18, { fill: '#fffdf6', ink: last ? '#c98706' : '#8a7a66', w: 5 })
      if (!last)
        return (
          card +
          trays(e, pictureOf(e, s), {
            x: r.x + 12,
            y: r.y + 12,
            w: r.w - 24,
            h: r.h - size * 1.5 - 20,
          }) +
          math(s, r.x + r.w / 2, foot - size * 0.86, r.w - 28, size)
        )
      // The last one: what is left over, the order's number, and the player's where it was another.
      const rest = restLine(e)
      const had = n !== right
      const words = Math.max(16 * dp, Math.min(27, r.h * 0.07))
      const tail = Math.max(58, Math.min(92, r.h * 0.22))
      const mathY = foot - tail - (rest ? words * 1.5 : 0) - size * 0.8 - 8
      const ansW = Math.min(230, r.w * 0.52)
      const hadW = had ? Math.min(210, r.w - ansW - 34) : 0
      const ax = r.x + (r.w - ansW - (had ? hadW + 12 : 0)) / 2
      const ay = foot - tail - 4
      const h = tail - 8
      return (
        card +
        trays(e, pictureOf(e, s), {
          x: r.x + 14,
          y: r.y + 14,
          w: r.w - 28,
          h: mathY - size * 0.75 - r.y - 22,
        }) +
        math(s, r.x + r.w / 2, mathY, r.w - 30, size) +
        (rest ? said(r.x + r.w / 2, ay - words * 0.75, r.w - 24, rest, words, TERM, 1) : '') +
        box(ax, ay, ansW, h, 13, { fill: '#e3f7dc', ink: '#17703a', w: 4.5 }) +
        wantedAt(e, ax + ansW * 0.33, ay + h / 2, ansW * 0.5, h - 14) +
        big(ax + ansW * 0.78, ay + h / 2, ansW * 0.36, comma(right), h * 0.74, '#17703a') +
        (had
          ? said(
              ax + ansW + 12 + hadW / 2,
              ay + h / 2,
              hadW,
              hadLine(n),
              Math.max(17 * dp, 26),
              MADE,
              2,
            )
          : '')
      )
    })
    .join('')
}
