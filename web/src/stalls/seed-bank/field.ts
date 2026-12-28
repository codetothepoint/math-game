// The seasons going by (specs/stalls/w09-seed-bank.md §3): bed under bed, the player's patch, and beside it what the rule asks for or
// what really grew.
import { chip, chipWide } from '../shop/board.ts'
import { MEANS, tick } from '../shop/hollow.ts'
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { box, dot, f as n, fitted, path, see, text } from '../shop/pen.ts'
import { GOLD, INK, PAPER } from '../shop/world-09.ts'
import { frame, soil, straw } from './draw.ts'
import { writtenSeason, type Bed, type Season } from './grow.ts'
import { blend, type Field, type Row } from './plan.ts'
import { mouse, plants, standOf, type Plant } from './plants.ts'
import { SIGN } from './words.ts'

const clamp = (v: number): number => Math.max(0, Math.min(1, v))
const out = (k: number): number => 1 - (1 - clamp(k)) ** 3

/**
 * A bed's plants while a season goes by, `q` from 0 to 1: those of the bed before come up again, and then what the season does
 * to them. What is new is a lighter green.
 */
export function season(
  was: number,
  now: number,
  does: Season,
  q: number,
  most: number,
  r: Rect,
): { plants: Plant[]; s: number; tiny: number } {
  const to = standOf(now, most, r)
  const from = standOf(was, most, r)
  const move = out((q - 0.32) / 0.5)
  const up = clamp(q / 0.22)
  const each = does.by === 'times' && does.d === 1 ? does.n : 1
  const all: Plant[] = []
  const go = (a: number, b: number): number => a + (b - a) * move
  for (let i = 0; i < Math.max(now, was); i++) {
    const old = each > 1 ? Math.floor(i / each) : i
    const young = each > 1 ? i % each > 0 : i >= was
    const a = from.at[Math.min(old, was - 1)]
    const b = to.at[i]
    if (!b) {
      // The mice get to them one after another.
      if (!a || i < now) continue
      const late = (i - now) / Math.max(1, was - now)
      const k = 1 - clamp((q - 0.3 - 0.42 * late) / 0.16)
      all.push({ x: a[0], y: a[1], k: k * up, young: false })
      continue
    }
    const start = a ?? b
    if (each > 1)
      all.push({ x: go(start[0], b[0]), y: go(start[1], b[1]), k: young ? move : up, young })
    else if (young) all.push({ x: b[0], y: b[1], k: out((q - 0.45) / 0.45), young })
    else all.push({ x: go(start[0], b[0]), y: go(start[1], b[1]), k: up, young })
  }
  return { plants: all, s: to.s, tiny: to.tiny }
}

export interface Shown {
  /** What the player's numbers grow, and how far that has come: 0 is nothing, 1 the start, 2 the first season. */
  readonly mine: readonly Bed[]
  readonly grown: number
  readonly does: Season
  /** What the rule asks for, or, where it is `real`, what really grew, which is there from the start. */
  readonly asked: readonly Bed[]
  readonly askedDoes: Season
  readonly real: boolean
  /** From one of them over the whole width to both beside each other. */
  readonly split: number
  /** SB-25: the first real bed is under straw. */
  readonly straw: number
  /** How far the end has come: what is alike and what isn't, and gold where it is right. */
  readonly met: number
  readonly right: boolean
  readonly calm: boolean
  /** SB-25: after a miss the first season that isn't alike is lit, and no number on the label. */
  readonly look: boolean
  readonly heads: readonly [mine: string, asked: string]
}
/** Where the plants stand: clear of the tag that says what the season does, under and over it or beside it. */
function plantsIn(r: Rect, tag: number, most: number): Rect {
  const beside = { x: r.x + tag, y: r.y + 3, w: r.w - tag - 7, h: r.h - 6 }
  const between = { x: r.x + 7, y: r.y + 9, w: r.w - 14, h: r.h - 18 }
  return standOf(most, most, beside).s > standOf(most, most, between).s ? beside : between
}
/** The letters of that tag. */
export const TAG = 13.5

export function field(f: Field, it: Shown): string {
  const most = Math.max(...[...(it.mine ?? []), ...it.asked].map((b) => b.drawn))
  const last = f.rows.length - 1
  const { sign, by } = writtenSeason(it.does)
  const words = `${sign}${by}`
  const tag = chipWide(words, TAG) - 6
  const count = (at: Point, bed: Bed, w: number, gold: number, k: number): string => {
    const t = SIGN.about(bed)
    const size = fitted([t], f.big, 14, w)
    const cw = chipWide(bed.text, size * 0.94)
    const won = { chip: bed.text, fill: GOLD, ink: INK }
    return see(
      k,
      see(1 - gold, text(at.x, at.y, size, t, { fill: PAPER })) +
        see(gold, chip(at.x - cw / 2, at.y, size * 0.94, won, INK)),
    )
  }
  const [a] = f.rows
  if (!a) return ''
  const two = it.split
  /** What comes second is seen once there is room for it. */
  const second = clamp(two * 4 - 3)
  const headAt = (r: Rect, t: string, k: number): string =>
    see(
      k,
      text(r.x + r.w / 2, f.heads.y, fitted([t], f.heads.size, 12.5, r.w + 12), t, {
        fill: '#f3e2c4',
      }),
    )
  // The one that was there first makes room for the other.
  const place = (row: Row, first: boolean, side: Rect): Rect =>
    first ? blend(row.full, side, two) : side
  let s =
    frame(f.panel) +
    headAt(place(a, !it.real, a.left), it.heads[0], it.real ? second : two) +
    headAt(place(a, it.real, a.right), it.heads[1], it.real ? 1 : second)
  let over = ''
  let lit = false
  f.rows.forEach((row, i) => {
    const [mine, asked] = [it.mine[i], it.asked[i]]
    if (!mine || !asked) return
    const came = clamp(it.grown - i)
    const gold = i === last && it.right ? it.met : 0
    const bed = (r: Rect, inner: string): string =>
      soil(r) + inner + see(gold, box(r.x, r.y, r.w, r.h, 8, { ink: GOLD, w: 4.5 }))
    const start = { by: 'times', n: 1, d: 1 } as const
    s += text(row.name.x, row.name.y, f.size, i ? SIGN.season(i) : SIGN.start, { fill: PAPER })

    // What the player's numbers grow.
    const own = place(row, !it.real, row.left)
    const was = i ? (it.mine[i - 1]?.drawn ?? 0) : mine.drawn
    let inner = ''
    if (came > 0) {
      const grown = season(
        was,
        mine.drawn,
        i ? it.does : start,
        came,
        most,
        plantsIn(own, tag, most),
      )
      inner = plants(grown.plants, grown.s, grown.tiny)
      if (was > mine.drawn && !it.calm && came > 0.2 && came < 0.94) {
        // In from the right and out again.
        const t = 1 - Math.abs(2 * clamp((came - 0.2) / 0.74) - 1)
        const k = Math.min(0.95, own.h / 46)
        inner += mouse(
          own.x + own.w - 26 - (own.w - 70) * 0.8 * t,
          own.y + own.h - 5,
          k,
          came > 0.57,
        )
      }
      if (i)
        over += see(
          clamp(came * 5),
          chip(
            own.x - 6,
            row.left.y - f.gap / 2,
            TAG,
            { chip: words, fill: MEANS.every, ink: '#fff' },
            INK,
          ),
        )
    }
    s += see(it.real ? second : 1, bed(own, inner))
    s += count(row.count, mine, f.w, gold, clamp((came - 0.55) * 4))

    // And beside it what the rule asks for, or what really grew.
    const k = it.real ? 1 : second
    if (k > 0) {
      const at = place(row, it.real, row.right)
      const { s: size, tiny, at: all } = standOf(asked.drawn, most, plantsIn(at, tag, most))
      const before = i ? (it.asked[i - 1]?.drawn ?? 0) : asked.drawn
      const each = it.askedDoes.by === 'times' && it.askedDoes.d === 1 && i > 0 ? it.askedDoes.n : 1
      const hidden = i ? 0 : it.straw
      const crop = all.map(([x, y], j): Plant => ({
        x,
        y,
        k: 1,
        // SB-25: while the first bed is under straw nothing says which of the next one's are from it.
        young: it.straw > 0.5 ? false : each > 1 ? j % each > 0 : j >= before,
      }))
      s += see(k, bed(at, (hidden < 1 ? plants(crop, size, tiny) : '') + straw(at, hidden)))
      const said = (p: Point, w: number, seen: number): string =>
        hidden > 0.5
          ? see(seen, text(p.x, p.y, f.big, '?', { fill: PAPER }))
          : count(p, asked, w, gold, seen)
      if (it.real) s += said(row.count, f.w, clamp(1 - two * 2.5))
      s += said(row.other, f.otherW, second)
    }
    if (two > 0.5 && it.met > 0) {
      const x = (row.left.x + row.left.w + row.right.x) / 2
      const y = row.left.y + row.left.h / 2
      const pop = 0.6 + 0.4 * out(it.met)
      const same = mine.exact === asked.exact && mine.count === asked.count
      over += see(it.met, same ? tick(x, y, 11 * pop) : unlike(x, y, 12.5 * pop))
      if (!same && it.look && !lit) {
        lit = true
        const wide = row.right.x + row.right.w - row.left.x
        over += see(
          it.met,
          box(row.left.x - 2, row.left.y - 2, wide + 4, row.left.h + 4, 10, {
            ink: GOLD,
            w: 4,
            more: 'stroke-dasharray="9 7"',
          }),
        )
      }
    }
  })
  return s + over
}
/** ≠, as big as the tick beside it. */
const unlike = (x: number, y: number, r: number): string =>
  dot(x, y, r, { fill: '#fff', ink: '#c0392b', w: 2 }) +
  path(
    `M${n(x - r * 0.5)} ${n(y - r * 0.2)}h${n(r)}m0 ${n(r * 0.42)}h${n(-r)}M${n(x - r * 0.3)} ${n(y + r * 0.56)}l${n(r * 0.6)} ${n(-r * 1.1)}`,
    { ink: '#c0392b', w: r * 0.21 },
  )
