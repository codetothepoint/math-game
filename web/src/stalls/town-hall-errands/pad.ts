// The pad at the lawn's side (specs/stalls/w04-town-hall-errands.md TE-01, TE-04 to TE-08): the job with its empty number, and
// under it the tally, line by line, with the buttons of the one line that is open.
import { widthOf } from '../bakery/view/writing.js'
import { box, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, MADE, sign, words } from '../shop/look.ts'
import { comma } from '../shop/tens.ts'
import { big, said } from './letters.ts'
import { wantedAt, wantedPic } from './pictures.ts'
import { lineOf, type Pad } from './plan.ts'
import type { Errand, Op } from './rounds.ts'
import { KEEPS, picked, signsOf, type Keep, type Row } from './tally.ts'
import { cardWords, jobOf, READ, reads, SIGN, TALLY } from './words.ts'

const s1 = (v: number): string => v.toFixed(1)
const SOFT = '#75664a'
const PALE = '#d9c48c'
/** The line whose buttons are out, and which buttons. */
export interface Open {
  readonly i: number
  readonly show: 'signs' | 'three'
}
export type Press =
  | { readonly what: 'line'; readonly i: number; readonly at: Rect }
  | { readonly what: 'sign'; readonly op: Op; readonly at: Rect }
  | { readonly what: 'keep'; readonly keep: Keep; readonly at: Rect }

/** Where every line of so many is, with the buttons right under the one that is open. */
function lineAt(p: Pad, lines: number, open: Open | null, i: number): Rect {
  const h = lineOf(p, lines, open !== null)
  return {
    x: p.tally.x + 5,
    y: p.tally.y + i * h + (open && i > open.i ? p.panel : 0),
    w: p.tally.w - 10,
    h,
  }
}
/** What can be pressed on it. A line that is only the first card's number has nothing to change. */
export function pressesOf(p: Pad, rows: readonly Row[], open: Open | null, dp: number): Press[] {
  const out: Press[] = []
  const row = open ? rows[open.i] : undefined
  if (open && row) {
    const line = lineAt(p, rows.length, open, open.i)
    const [y, h] = [line.y + line.h + 3 * dp, 50 * dp]
    if (open.show === 'signs') {
      const all = signsOf(row)
      const gap = 5 * dp
      const w = Math.min(62 * dp, (line.w - 6 * dp - 3 * gap) / 4)
      const x = line.x + (line.w - w * all.length - gap * (all.length - 1)) / 2
      all.forEach((op, i) => out.push({ what: 'sign', op, at: { x: x + i * (w + gap), y, w, h } }))
    } else {
      const gap = 5 * dp
      const w = Math.min(104 * dp, (line.w - 6 * dp - 2 * gap) / 3)
      const x = line.x + (line.w - w * 3 - gap * 2) / 2
      KEEPS.forEach((keep, i) =>
        out.push({ what: 'keep', keep, at: { x: x + i * (w + gap), y, w, h } }),
      )
    }
  }
  rows.forEach((r, i) => {
    if (r.part !== 'only') out.push({ what: 'line', i, at: lineAt(p, rows.length, open, i) })
  })
  return out
}

/** The sheet and the job on it. `total`: the number it has so far. */
export function sheet(e: Errand, p: Pad, total: number | null, dp: number): string {
  const { all, head, box: b } = p
  const [verb, thing] = jobOf(e)
  const left = { x: all.x + 11 * dp, w: b.x - all.x - 18 * dp }
  const { w: pw, h: ph } = wantedPic(e)
  /** The words in their rows, as big as they go in so much width, and the picture beside them or over them. */
  const set = (rows: readonly string[], room: number, most: number, beside: boolean) => {
    const wide = Math.max(...rows.map((t) => widthOf(t, most, 700)))
    const size = Math.min(most, (most * room) / wide)
    const high = rows.length * size * 1.12
    const taken = Math.min(room, (wide * size) / most) + 9 * dp
    const pic: Rect = beside
      ? { x: left.x + taken, y: all.y + 8 * dp, w: left.w - taken, h: head.h - 15 * dp }
      : { ...left, y: all.y + 7 * dp, h: head.h - high - 14 * dp }
    const y = beside ? all.y + (head.h - high) / 2 : all.y + head.h - high - 6 * dp
    return { rows, size, y, pic, k: Math.min(pic.w / pw, pic.h / ph) }
  }
  const small = 14 * dp
  // Whichever shows the picture bigger.
  const { rows, size, y, pic } = [
    set([verb, thing], left.w * 0.66, Math.min(25 * dp, head.h * 0.31), true),
    set([verb, thing], left.w, Math.max(small, Math.min(24 * dp, head.h * 0.23)), false),
    set([`${verb} ${thing}`], left.w, Math.max(small, head.h * 0.3), false),
  ].reduce((a, b) => (b.k > a.k * 1.1 && b.size >= small * 0.95 ? b : a))
  return (
    box(all.x + 4, all.y + 7, all.w, all.h, 14 * dp, { fill: 'rgba(40,60,30,.28)', w: 0 }) +
    box(all.x, all.y, all.w, all.h, 14 * dp, { fill: '#fffdf4', ink: '#b8862b', w: 3.8 * dp }) +
    box(all.x + 3 * dp, all.y + 3 * dp, all.w - 6 * dp, head.h - 2 * dp, 11 * dp, {
      fill: '#ffefb0',
      w: 0,
    }) +
    wantedAt(e, pic.x + pic.w / 2, pic.y + pic.h / 2, pic.w, pic.h) +
    rows.map((t, i) => words(left.x, y + size * (0.86 + i * 1.12), size, t, GIVEN)).join('') +
    box(b.x, b.y, b.w, b.h, 11 * dp, {
      fill: '#fff',
      ink: total === null ? PALE : MADE,
      w: 3.8 * dp,
    }) +
    big(
      b.x + b.w / 2,
      b.y + b.h / 2,
      b.w - 12 * dp,
      total === null ? '?' : comma(total),
      b.h * 0.76,
      total === null ? '#bba767' : MADE,
    ) +
    (p.label
      ? words(all.x + 12 * dp, p.label.y + 17 * dp, 15 * dp, TALLY, '#80601f') +
        path(
          `M${s1(all.x + 12 * dp + widthOf(TALLY, 15 * dp, 700) + 8 * dp)} ${s1(p.label.y + 12 * dp)}H${s1(all.x + all.w - 12 * dp)}`,
          { ink: '#e4d5a8', w: 2.6 * dp },
        )
      : '')
  )
}

/** How big a tally of so many lines is written: every line as big as the others, and the longest that can be fits. */
export const lettersOf = (p: Pad, lines: number, open: boolean, dp: number): number =>
  Math.min(lineOf(p, lines, open) * 0.8, (p.tally.w - 22 * dp) / 9.2, 27 * dp)

/** What a line comes to, and which number goes on where one was picked and more comes after it (TE-08): 4 R 3 → 5. */
function result(x: number, y: number, room: number, most: number, r: Row, more: boolean): string {
  if (!r.out) return ''
  const goes = more && r.out.rest && r.goes !== null ? comma(r.goes) : ''
  const [w, arrow, next] = [
    widthOf(reads(r.out), most, 700),
    goes ? most * 1.3 : 0,
    goes ? widthOf(goes, most, 700) : 0,
  ]
  const size = (most * Math.min(room, w + arrow + next)) / (w + arrow + next)
  const k = size / most
  const [from, to] = [x + (w + most * 0.2) * k, x + (w + arrow - most * 0.34) * k]
  const head = size * 0.22
  return (
    words(x, y + size * 0.35, size, reads(r.out), MADE) +
    (goes
      ? path(
          `M${s1(from)} ${s1(y)}H${s1(to)}m${s1(-head)} ${s1(-head)}l${s1(head)} ${s1(head)}l${s1(-head)} ${s1(head)}`,
          { ink: SOFT, w: size * 0.13 },
        ) + words(x + (w + arrow) * k, y + size * 0.35, size, goes, MADE)
      : '')
  )
}

/** The lines, or who the job is for while there are none. */
export function lines(
  e: Errand,
  p: Pad,
  rows: readonly Row[],
  open: Open | null,
  firstCard: number,
  dp: number,
): string {
  const { tally: t } = p
  if (!rows.length) {
    return said(
      t.x + t.w / 2,
      t.y + Math.min(t.h / 2, 48 * dp),
      t.w - 30 * dp,
      jobOf(e)[2],
      18 * dp,
      SOFT,
    )
  }
  const size = lettersOf(p, rows.length, open !== null, dp)
  const x = t.x + (t.w - size * 9.2) / 2
  // The middles of the first number, the sign, the second number and "=", and where what it comes to begins.
  const [a, op, b, same, to] = [0.9, 2.25, 3.6, 4.85, 5.4].map((v) => x + v * size) as [
    number,
    number,
    number,
    number,
    number,
  ]
  return rows
    .map((r, i) => {
      const l = lineAt(p, rows.length, open, i)
      const y = l.y + l.h / 2
      const lit =
        open?.i === i
          ? box(l.x + 1, l.y, l.w - 2, l.h + p.panel - 1 * dp, 10 * dp, { fill: '#e1effb', w: 0 })
          : ''
      if (r.part === 'only') {
        const card = e.cards[firstCard]
        const beside = card ? (cardWords(e, card)[0] ?? '').split(' ').slice(1).join(' ') : ''
        const small = Math.max(13.2 * dp, size * 0.72)
        const room = t.x + t.w - 10 * dp - a - size * 0.85
        const s = Math.max(
          13 * dp,
          Math.min(small, (small * room) / Math.max(1, widthOf(beside, small, 700))),
        )
        return (
          lit + sign(a, y, comma(r.a), size) + words(a + size * 0.85, y + s * 0.35, s, beside, SOFT)
        )
      }
      const hole = Math.min(size * 1.05, l.h - 4 * dp)
      return (
        lit +
        sign(a, y, comma(r.a), size) +
        (r.op
          ? sign(op, y, SIGN[r.op], size * 1.05, '#c23b14')
          : box(op - hole / 2, y - hole / 2, hole, hole, 5 * dp, {
              fill: '#fff',
              ink: MADE,
              w: 2.8 * dp,
              more: `stroke-dasharray="${s1(5 * dp)} ${s1(4 * dp)}"`,
            })) +
        sign(b, y, comma(r.b), size) +
        (r.out
          ? sign(same, y, '=', size) +
            result(to, y, t.x + t.w - 10 * dp - to, size, r, i < rows.length - 1)
          : '')
      )
    })
    .join('')
}

/** The signs or the three numbers under the open line. */
export function buttons(presses: readonly Press[], row: Row | undefined, dp: number): string {
  return presses
    .map((q) => {
      if (q.what === 'line' || !row) return ''
      const { x, y, w, h } = q.at
      const on = q.what === 'sign' ? row.op === q.op : row.keep === q.keep
      const down = on ? 3 * dp : 0
      const cap =
        box(x, y + 4 * dp, w, h - 4 * dp, 11 * dp, { fill: '#0d4475', w: 0 }) +
        box(x, y + down, w, h - 4 * dp, 11 * dp, { fill: on ? '#0d4475' : '#2f7ec4', w: 0 }) +
        (on
          ? box(x + 2.5 * dp, y + down + 2.5 * dp, w - 5 * dp, h - 9 * dp, 9 * dp, {
              ink: '#ffd23f',
              w: 2.6 * dp,
            })
          : '')
      const mid = y + down + (h - 4 * dp) / 2
      if (q.what === 'sign') return cap + sign(x + w / 2, mid, SIGN[q.op], 32 * dp, '#fff')
      const n = row.out ? picked(row.out, q.keep) : 0
      return (
        cap +
        big(x + w / 2, mid - 8 * dp, w - 10 * dp, comma(n), 23 * dp, '#fff') +
        big(x + w / 2, mid + 12 * dp, w - 6 * dp, READ[q.keep], 13.6 * dp, '#e9f4ff')
      )
    })
    .join('')
}
