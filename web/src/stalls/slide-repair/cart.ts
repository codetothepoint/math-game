// Caroline's cart (specs/stalls/w04-slide-repair.md SR-05, SR-06, SR-11, SR-18, SR-20): the note, the pieces, the plan, what is ordered
// for the bench, and the reasons beside a result.
import { box, INK, path, word } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { go } from './ground.ts'
import { at, BLUE, fade, GIVEN, MADE, n, note, OWN, SLICE, tick, TINTS, wide } from './pen.ts'
import type { Cart } from './plan.ts'
import type { Slide, Work } from './rounds.ts'
import { slice } from './tool.ts'
import {
  cornerName,
  degrees,
  LESS,
  MORE,
  ORDER,
  PIECES,
  PLAN,
  pieceTag,
  steepOf,
  STEEP,
  TAB_JOBS,
  TABS,
} from './words.ts'
import { pipe, shown, WHOLE } from './yard.ts'

const WOOD = { fill: '#c98546', dark: '#8a5426', light: '#dea565' } as const
/** The cart itself: a board with a stripe of its awning along the top, on two wheels. */
export function board(r: Rect): string {
  return (
    box(r.x + 3, r.y + 6, r.w, r.h, 14, { fill: 'rgba(90,50,20,.25)', w: 0 }) +
    box(r.x, r.y, r.w, r.h, 14, { fill: WOOD.fill, ink: '#5e3413', w: 3.4 }) +
    path(`M${n(r.x + 14)} ${n(r.y + 5)}h${n(r.w - 28)}`, { ink: WOOD.light, w: 3.4 })
  )
}
const paper = (r: Rect, fill = '#fffaf0', edge = WOOD.dark): string =>
  box(r.x, r.y, r.w, r.h, 9, { fill, ink: edge, w: 2.8 })
export interface Offers {
  readonly slide: Slide
  readonly work: Work
  readonly note: string
  /** The piece in hand, which has left its card. */
  readonly held: number | null
  /** Level 5: the bench is what comes next. */
  readonly next: number
  readonly pressed: 'less' | 'more' | null
}
export function cartArt(c: Cart, o: Offers): string {
  const { slide: s, work: w } = o
  let out = board(c.all)
  if (c.note) {
    const r = c.note
    out +=
      box(r.x, r.y, r.w, r.h, 9, { fill: '#e3f2fc', ink: '#2f7ec4', w: 2.6 }) +
      note({ x: r.x + 7, y: r.y + 2, w: r.w - 14, h: r.h - 4 }, o.note, 18, 12.5, '#124a7c')
  }
  const first = s.rack[w.picks[0] ?? -1]
  if (c.tabs)
    c.tabs.forEach((r, i) => {
      const on = w.bench === (i === 1)
      const glow = !on && i === 1 ? o.next : 0
      out +=
        box(r.x, r.y, r.w, r.h, 11, {
          fill: on ? '#fffaf0' : glow > 0 ? '#ffd765' : '#e2b881',
          ink: on ? '#2f7ec4' : WOOD.dark,
          w: on ? 4 : 2.8,
        }) +
        word(
          r.x + r.w / 2,
          r.y + r.h / 2 - 2.4,
          Math.min(17, (r.w - 14) / 4.4),
          TABS[i] ?? '',
          INK,
        ) +
        word(
          r.x + r.w / 2,
          r.y + r.h / 2 + 15,
          Math.min(14, (r.w - 14) / 6),
          i === 0 && first !== undefined ? pieceTag(first) : (TAB_JOBS[i] ?? ''),
          i === 0 && first !== undefined ? tintOf(s, w, 0)[2] : '#54371d',
        )
    })
  if (s.job === 'build') return out + plan(c.order, s.plan)
  if (w.bench) return out + order(c, s, o)
  if (c.head.size > 0)
    out += word(c.head.x, c.head.y + c.head.size * 0.36, c.head.size, PIECES, '#351a06')
  c.cards.forEach((r, i) => {
    const deg = s.rack[i] ?? 0
    const given = w.picks.indexOf(i)
    const on = given >= 0
    const tint = TINTS[i % TINTS.length] ?? TINTS[0]
    const named = on && s.job === 'two'
    const size = Math.max(14, Math.min(24, r.h * 0.27, r.w * 0.24))
    const low = named ? 17 : 0
    out += box(r.x, r.y, r.w, r.h, 10, {
      fill: on ? '#fff0bd' : '#fffaf0',
      ink: on ? '#e09a00' : WOOD.dark,
      w: on ? 4.6 : 2.8,
    })
    // Its number is beside it where its card is low.
    const flat = r.h < 62
    const top = flat ? r.y + r.h / 2 : r.y + 5 + size * 0.5
    const bare = flat && r.w - 18 - wide(degrees(deg), size) <= 26
    const nx = flat && !bare ? r.x + 8 + wide(degrees(deg), size) / 2 : r.x + r.w / 2
    out += word(nx, top + size * 0.36, size, degrees(deg), GIVEN)
    const art = flat
      ? {
          x: r.x + 12 + wide(degrees(deg), size),
          w: r.w - 18 - wide(degrees(deg), size),
          h: r.h - 10,
        }
      : { x: r.x + 5, w: r.w - 10, h: r.h - size - 13 - low }
    if (o.held !== i && art.w > 26)
      out += at(
        art.x + art.w / 2,
        r.y + r.h - 5 - low,
        shown(deg, art.w, Math.max(16, art.h), tint),
      )
    if (named)
      out +=
        box(r.x + 4, r.y + r.h - 20, r.w - 8, 17, 6, { fill: '#e09a00', w: 0 }) +
        word(
          r.x + r.w / 2,
          r.y + r.h - 6.6,
          Math.min(14, (r.w - 12) / 4.1),
          cornerName(given),
          '#fff',
        )
  })
  return out
}
/** SR-18. */
function plan(r: Rect, deg: number): string {
  // Beside its words where its card is broad.
  const broad = r.w > r.h * 1.7
  const size = Math.max(15, Math.min(24, r.h * 0.13, r.w * 0.085))
  const art: Rect = broad
    ? { x: r.x + 10, y: r.y + 8, w: r.w * 0.46, h: r.h - 16 }
    : { x: r.x + 10, y: r.y + size * 1.7, w: r.w - 20, h: r.h - size * 4.1 - 6 }
  const a = (deg * Math.PI) / 180
  const long = Math.min((art.w - 30) / Math.max(Math.cos(a), 0.62), (art.h - 24) / Math.sin(a), 190)
  const foot = {
    x: art.x + (art.w - Math.max(Math.cos(a), 0.62) * long) / 2,
    y: art.y + art.h - 10,
  }
  const top = go(foot, deg, long)
  const rr = long * 0.42
  let out =
    box(r.x, r.y, r.w, r.h, 9, { fill: '#eaf4fd', ink: WOOD.dark, w: 2.8 }) +
    slice(foot, rr, 0, deg, 'rgba(255,201,60,.6)', '#c98706') +
    path(`M${n(foot.x - 12)} ${n(foot.y)}H${n(foot.x + Math.max(Math.cos(a), 0.62) * long + 8)}`, {
      ink: '#a9782c',
      w: 4,
    }) +
    path(`M${n(top.x)} ${n(top.y)}V${n(foot.y)}`, { ink: '#e4573d', w: 5 }) +
    pipe([top, foot], 13, WHOLE)
  // In the corner, or where that is narrow, past the post.
  const mid =
    deg > 42
      ? { x: top.x + size * 1.35, y: foot.y - size * 0.9 }
      : { x: (foot.x + rr + top.x) / 2, y: foot.y - size * 0.85 }
  out += word(mid.x + 1, mid.y + size * 0.36, size, degrees(deg), '#8a5a00')
  const words = { x: broad ? r.x + r.w * 0.5 : r.x + 8, w: broad ? r.w * 0.48 : r.w - 16 }
  const cx = words.x + words.w / 2
  if (broad)
    out +=
      word(cx, r.y + r.h * 0.5 - size * 1.3, size * 0.84, PLAN, '#5b6b7c') +
      word(cx, r.y + r.h * 0.5 + size * 0.1, size * 1.3, steepOf(deg), GIVEN) +
      note(
        { x: words.x, y: r.y + r.h * 0.5 + size * 0.4, w: words.w, h: size * 2.1 },
        STEEP,
        16,
        12.5,
        '#4a5867',
      )
  else
    out +=
      word(cx, r.y + size * 1.15, size, `${PLAN}: ${steepOf(deg)}`, GIVEN) +
      note(
        { x: words.x, y: r.y + r.h - size * 2.5, w: words.w, h: size * 2.3 },
        STEEP,
        17,
        12.5,
        '#4a5867',
      )
  return out
}
/** SR-20: what the bench is for, and the two buttons for the last degrees. */
function order(c: Cart, s: Slide, o: Offers): string {
  const r = c.order
  const deg = s.corners[1]?.deg ?? 0
  const big = Math.max(24, Math.min(64, r.h * 0.42, r.w * 0.24))
  let out = paper(r)
  // On a tall sheet the words and their number stay together in the middle.
  const spare = Math.max(0, r.h - big * 1.25 - 84) / 2
  const text = {
    x: r.x + 8,
    y: r.y + 4 + spare,
    w: r.w - 16,
    h: r.h - big * 1.25 - 6 - spare * 2,
  }
  const tight = r.h < 84
  if (tight)
    out +=
      note({ x: r.x + 8, y: r.y + 3, w: r.w * 0.58 - 8, h: r.h - 6 }, ORDER, 17, 12) +
      word(
        r.x + r.w * 0.79,
        r.y + r.h / 2 + big * 0.36,
        Math.min(big, r.w * 0.17),
        degrees(deg),
        MADE,
      )
  else
    out +=
      note(text, ORDER, 23, 12.5) +
      word(r.x + r.w / 2, r.y + r.h - 9 - big * 0.16 - spare, big, degrees(deg), MADE)
  for (const [q, name, which] of [
    [c.less, LESS, 'less'],
    [c.more, MORE, 'more'],
  ] as const) {
    const down = o.pressed === which ? 3 : 0
    out +=
      box(q.x, q.y + 4, q.w, q.h - 4, 12, { fill: '#2b62a0', w: 0 }) +
      box(q.x, q.y + down, q.w, q.h - 4, 12, { fill: BLUE, w: 0 }) +
      path(`M${n(q.x + 11)} ${n(q.y + 5 + down)}h${n(q.w - 22)}`, {
        ink: 'rgba(255,255,255,.45)',
        w: 3,
      }) +
      word(q.x + q.w / 2, q.y + q.h / 2 + 5 + down, Math.min(20, q.w * 0.2), name, '#fff')
  }
  return out
}

/** One thing that was measured, and what the player gave it. */
export interface Line {
  /** What it is about: none where there is only one. */
  readonly head: string | null
  readonly rows: readonly (readonly [what: string, deg: number, ink: string])[]
  readonly ok: boolean
  readonly more: string | null
}
/** SR-11: beside a result. `k` brings it in. */
export function whyArt(r: Rect, lines: readonly Line[], k: number): string {
  const rows = lines.reduce((s, l) => s + (l.head ? 1 : 0) + l.rows.length + (l.more ? 1.3 : 0), 0)
  // Beside each other where the cart is broad, or too low for one under the other (SR-09).
  const low = r.h < 186
  const across = lines.length > 1 && (r.w > 420 || low)
  const cols = across ? lines.length : 1
  const most = across
    ? Math.max(...lines.map((l) => (l.head ? 1 : 0) + l.rows.length + (l.more ? 1.3 : 0)))
    : rows + (lines.length - 1) * 0.3
  const w = (r.w - 28) / cols
  const names = Math.max(...lines.flatMap((l) => l.rows.map(([what]) => wide(what, 1))))
  // A name, its number in a column of its own, and a tick after that.
  const size = Math.max(13, Math.min(25, (r.h - 28) / (most * 1.42), (w - 16) / (names + 4.5)))
  let out = board(r) + paper({ x: r.x + 8, y: r.y + 9, w: r.w - 16, h: r.h - 17 })
  let y0 = r.y + 1 + (r.h - most * size * 1.42) / 2
  const all = (names + 4.4) * size
  lines.forEach((l, i) => {
    const x = r.x + 14 + (across ? i * w : 0) + Math.max(4, (w - all) / 2)
    const column = x + (names + 0.5) * size
    let y = y0
    if (l.head) {
      out += `<text x="${n(x)}" y="${n(y + size * 1.02)}" font-size="${n(Math.max(13, size * 0.86))}" fill="#6a5a62">${l.head}</text>`
      y += size * 1.34
    }
    if (l.ok)
      out += fade(k, tick(x + all - size * 0.8, y + size * l.rows.length * 0.71, size * 0.74))
    for (const [what, deg, ink] of l.rows) {
      out +=
        `<text x="${n(x)}" y="${n(y + size * 1.04)}" font-size="${n(size)}" fill="${INK}">${what}</text>` +
        `<text x="${n(column)}" y="${n(y + size * 1.06)}" font-size="${n(size * 1.16)}" fill="${ink}">${degrees(deg)}</text>`
      y += size * 1.42
    }
    if (l.more) {
      const from = r.x + 14 + (across ? i * w : 0)
      out += fade(
        k,
        note(
          { x: from + 2, y, w: w - 4, h: size * (low ? 2.2 : 1.9) },
          l.more,
          Math.min(19, size * 0.86),
          low ? 10.5 : 12.5,
          '#a5281b',
        ),
      )
      y += size * 1.42 * 1.3
    }
    if (!across) y0 = y + size * 0.42
  })
  return out
}
/** What a piece is called by its color where it is seen twice. */
export const tintOf = (s: Slide, w: Work, i: number): readonly [string, string, string] =>
  s.job === 'bend' && i === 1 ? OWN : (TINTS[(w.picks[i] ?? 0) % TINTS.length] ?? TINTS[0])
export { SLICE }
