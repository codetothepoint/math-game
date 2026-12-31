// The things on the desk at level 4 (specs/stalls/w09-savings-office.md SO-23), as SVG text: an offer's card with its dial or its
// calendar, the ribbon, and the paper that puts the three on one clock.
import type { Rect } from '../shop/kind.ts'
import { card, chipOf, MEANS, pill, pillWide, tick } from '../shop/hollow.ts'
import { box, dot, f, path, put, see, text, wide } from '../shop/pen.ts'
import { script, scriptSize, type Script } from '../shop/script.ts'
import type { Split } from '../shop/split.ts'
import { GOAL, GOLD, GOLDEN, INK, PAPER } from '../shop/world-09.ts'
import { dialed } from './compound.ts'
import { angleOf, dialWords, digitOf, type Card, type Desk } from './plan.ts'
import { TIMES, type Offer, type OffersRound, type Times } from './rounds.ts'
import { SIGN } from './words.ts'

const EMPTY = 'rgba(59,102,160,.08)'
/** The desk itself: a board of wood, with the ribbon's place on it. */
export function desk(d: Desk): string {
  const { x, y, w, h } = d.panel
  let grain = ''
  for (let i = 1; i < 6; i++) {
    const gy = y + (h * i) / 6
    grain += `M${f(x + 8 + ((i * 37) % 50))} ${f(gy)}q${f(w * 0.25)} ${f(i % 2 ? 7 : -7)} ${f(w * 0.5)} 0t${f(w * 0.36)} 0`
  }
  return card(d.panel, { fill: '#a8795a' }) + path(grain, { ink: 'rgba(80,45,30,.22)', w: 2.4 })
}
const letter = (x: number, y: number, i: number, r: number): string =>
  dot(x, y, r, { fill: INK }) + text(x, y + 0.3, r * 1.25, SIGN.letter[i] ?? '', { fill: PAPER })

export interface Shown {
  readonly set: Times | null
  /** Where its pointer is drawn, in degrees from straight up. */
  readonly turn: number
  /** The finger is on it. */
  readonly held: boolean
  /** The ribbon would land here. */
  readonly glow: number
  /** How much of the year has gone by on its calendar, or null while it is a dial. */
  readonly year: number | null
  /** Once the year is over: whether the dial had it right. */
  readonly right: boolean | null
  readonly seen: number
  readonly best: number
}
/** An offer: its rate, how often it pays, and the dial the player sets. */
export function offerCard(c: Card, o: Offer, i: number, it: Shown): string {
  const { box: b, dial, rate, clock } = c
  const small = b.w < 130
  let out =
    it.glow > 0
      ? see(
          it.glow,
          box(b.x - 6, b.y - 6, b.w + 12, b.h + 12, 17, { fill: 'rgba(255,224,140,.55)' }),
        )
      : ''
  out += card(b, it.best > 0 ? { ink: GOLD, line: 2.8 + 2.4 * it.best } : {})
  if (it.best > 0) out += box(b.x, b.y, b.w, b.h, 12, { ink: INK, w: 1.4 })
  const [words] = SIGN.offer(o)
  out +=
    letter(...c.letter, i, small ? 10 : 12) +
    text(rate.x, rate.y, rate.size, words, { fill: MEANS.every }) +
    clock.rows
      .map((t, k) =>
        text(rate.x, clock.y + k * clock.size * 1.15, clock.size, t, { fill: MEANS.times }),
      )
      .join('')
  if (it.year === null) out += face(dial, it)
  else out += calendar(dial, o.times, it.year)
  // What the dial says stays under the calendar. A right one has a tick, and one that isn't is written as a miss is, in red on
  // white with a ring round it (SH-05): the coins over it are what to count.
  const size = small ? 14 : 15
  if (it.year === null) out += text(dial.x, c.label, 14, dialWords(b.w), { fill: INK })
  else {
    const chip = pillWide(String(it.set ?? ''), size)
    // The tick belongs to that number and not to the offer, so it is right beside it. Its room is kept on every card.
    const mark = small ? 9 : 10
    const room = 2 * mark + 5
    const own = [it.set === 1 ? SIGN.once : SIGN.dial, SIGN.each].find(
      (t) => room + chip + 6 + wide(t, 14) <= b.w - 14,
    )
    const all = chip + (own ? 6 + wide(own, 14) : 0)
    const x = Math.min(Math.max(dial.x - all / 2, b.x + 7 + room), b.x + b.w - 7 - all)
    const [px, py, its] = [x + chip / 2, c.label - 3, String(it.set ?? '')]
    const off = it.right === false ? it.seen : 0
    out +=
      see(1 - off, pill(px, py, its, size, { fill: MEANS.times, ink: '#fff' })) +
      see(
        off,
        box(px - chip / 2 - 2.5, py - size * 0.72 - 2.5, chip + 5, size * 1.44 + 5, size * 0.7, {
          fill: '#fff',
          ink: GOAL.miss,
          w: 2.4,
        }) + pill(px, py, its, size, { fill: '#fff', ink: GOAL.miss, edge: '#fff' }),
      )
    if (own) out += text(x + chip + 6, c.label - 3, 14, own, { at: 'start' })
    if (it.right === true) out += see(it.seen, tick(x - 5 - mark, py, mark))
  }
  return out
}
/** Six numbers round it, like the knob of a radio. */
function face({ x, y, r }: Card['dial'], it: Shown): string {
  const size = digitOf(r)
  const ring = r * 0.68
  const end = (a: number, d: number): string => {
    const t = (a * Math.PI) / 180
    return `${f(x + Math.sin(t) * d)} ${f(y - Math.cos(t) * d)}`
  }
  let out =
    dot(x, y, r * 1.26, { fill: EMPTY }) +
    dot(x + 1, y + 3, ring, { fill: 'rgba(40,25,50,.25)' }) +
    dot(x, y, ring, { fill: it.held ? '#5b87c2' : MEANS.times, ink: INK, w: 2.4 }) +
    dot(x, y, ring * 0.72, { ink: 'rgba(255,255,255,.28)', w: 2 })
  TIMES.forEach((t, k) => {
    const a = angleOf(k)
    const on = it.set === t
    out += path(`M${end(a, ring + 1)}L${end(a, ring + 5)}`, { ink: INK, w: 2 })
    const [nx = 0, ny = 0] = end(a, r * 1.02)
      .split(' ')
      .map(Number)
    const big = on ? size * 1.22 : size
    if (on) out += dot(nx, ny, big * 0.78, { fill: MEANS.times, ink: INK, w: 1.8 })
    out += text(nx, ny, big, String(t), { fill: on ? '#fff' : INK })
  })
  if (it.set === null && !it.held)
    return out + text(x, y, ring * 0.95, SIGN.question, { fill: '#fff' })
  return (
    out +
    path(`M${f(x)} ${f(y)}L${end(it.turn, ring * 0.8)}`, { ink: '#fff', w: Math.max(4, r * 0.1) }) +
    dot(x, y, Math.max(4, r * 0.12), { fill: '#fff' })
  )
}
/** SO-23: the year in months, with a coin in each that it pays in. */
function calendar({ x, y, r }: Card['dial'], times: Times, year: number): string {
  const [w, h] = [r * 2.24, r * 1.9]
  const [x0, y0] = [x - w / 2, y - h / 2 - r * 0.12]
  const top = h * 0.17
  const [cw, ch] = [(w - 8) / 4, (h - top - 8) / 3]
  let out =
    box(x0 + 2, y0 + 3, w, h, 7, { fill: 'rgba(40,25,50,.25)' }) +
    box(x0, y0, w, h, 7, { fill: '#fff', ink: INK, w: 2.2 }) +
    path(
      `M${f(x0 + 1)} ${f(y0 + top)}V${f(y0 + 7)}q0 -6 6 -6H${f(x0 + w - 7)}q6 0 6 6V${f(y0 + top)}z`,
      {
        fill: MEANS.times,
      },
    ) +
    path(`M${f(x0 + w * 0.25)} ${f(y0 - 3)}v7M${f(x0 + w * 0.75)} ${f(y0 - 3)}v7`, {
      ink: INK,
      w: 3.4,
    })
  for (let m = 1; m <= 12; m++) {
    const [cx, cy] = [
      x0 + 4 + cw * (((m - 1) % 4) + 0.5),
      y0 + top + 4 + ch * (Math.floor((m - 1) / 4) + 0.5),
    ]
    const gone = year * 12 >= m - 0.001
    out += box(cx - cw / 2 + 1.5, cy - ch / 2 + 1.5, cw - 3, ch - 3, 3, {
      fill: gone ? '#e9f0f7' : '#fbfaf6',
      ink: 'rgba(51,41,74,.3)',
      w: 1.2,
    })
    if (gone && m % (12 / times) === 0) {
      const age = Math.min(1, (year * 12 - m) * 1.2 + 0.25)
      const size = Math.min(cw, ch) * 0.36 * (1 + 0.35 * (1 - age))
      out +=
        dot(cx, cy, size, { fill: GOLD, ink: INK, w: 1.8 }) +
        path(
          `M${f(cx - size * 0.35)} ${f(cy + size * 0.3)}q${f(-size * 0.1)} ${f(-size * 0.6)} ${f(size * 0.4)} ${f(-size * 0.7)}`,
          {
            ink: 'rgba(255,255,255,.85)',
            w: 1.8,
          },
        )
    }
  }
  return out
}
/** A gold ribbon, its middle at 0, 0. */
export function ribbon(r: number): string {
  let edge = ''
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * Math.PI
    edge += dot(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, r * 0.27, {
      fill: GOLD,
      ink: INK,
      w: 1.8,
    })
  }
  return (
    path(
      `M${f(-r * 0.55)} ${f(r * 0.4)}L${f(-r * 0.75)} ${f(r * 1.75)}L${f(-r * 0.28)} ${f(r * 1.45)}L${f(0)} ${f(r * 1.8)}L${f(r * 0.28)} ${f(r * 1.45)}L${f(r * 0.75)} ${f(r * 1.75)}L${f(r * 0.55)} ${f(r * 0.4)}z`,
      { fill: '#d18f22', ink: INK, w: 2 },
    ) +
    edge +
    dot(0, 0, r * 0.82, { fill: GOLD }) +
    dot(0, 0, r * 0.58, { fill: '#fff3d6', ink: '#a8741a', w: 1.8 }) +
    path(star(r * 0.36), { fill: '#c4861d' })
  )
}
const star = (r: number): string =>
  `M${Array.from({ length: 10 }, (_, i) => {
    const [a, d] = [(i / 10) * 2 * Math.PI, i % 2 ? r * 0.45 : r]
    return `${f(Math.sin(a) * d)} ${f(-Math.cos(a) * d)}`
  }).join('L')}z`
/** Where the ribbon lies, or lay. */
export const nest = (d: Desk, empty: boolean): string => {
  const [x, y] = d.home
  return (
    (empty
      ? dot(x, y, d.r, { ink: 'rgba(255,250,240,.75)', w: 2.2, more: 'stroke-dasharray="4 5"' })
      : '') + text(x + d.r + 10, y, 16, SIGN.ribbon, { at: 'start', fill: '#fff', halo: '#7d5339' })
  )
}
/** `k`: how far it is off the desk. `glow`: it was picked up by a tap, and waits for a card. */
export const held = (x: number, y: number, r: number, k: number, glow: number): string =>
  see(glow, dot(x, y + r * 0.2, r * 1.45, { fill: 'rgba(255,224,140,.75)' })) +
  put(x, y + 9 * k, 1, dot(2, 4, r * 1.05, { fill: `rgba(40,25,50,${f(0.12 + 0.2 * k)})` })) +
  put(x, y, 1 + 0.22 * k, ribbon(r))

// ── the paper ──
export interface Row {
  readonly set: Times | null
  /** Whether it can be believed: null before the result. */
  readonly right: boolean | null
  readonly best: boolean
}
/** SO-23: what each comes to in a year, one under another, so that they can be compared. `look`: the numbers to look at. */
export function sheet(
  p: Split['paper'],
  r: OffersRound,
  rows: readonly Row[],
  { seen, look }: { readonly seen: number; readonly look: number },
): string {
  const pad = p.w < 260 ? 10 : 18
  const inner: Rect = { x: p.x + pad, y: p.y + 5, w: Math.min(p.w - 2 * pad, 420), h: p.h - 10 }
  const x0 = p.x + (p.w - inner.w) / 2
  // On a low sheet "a year" stands after each number in place of over them all.
  const low = p.h < 130
  const head = low ? 0 : 24
  const after = low ? wide(SIGN.each, 14) + 6 : 0
  const each = Math.min((inner.h - head) / 3, 54)
  const top = p.y + (p.h - head - 3 * each) / 2
  const line = (o: Offer, t: Times | null, off = false): Script => {
    const { base } = dialed(o, t ?? 1)
    const up =
      t === null
        ? { chip: '?', fill: '#fff', ink: MEANS.times, open: true }
        : off
          ? { chip: String(t), fill: '#fff', ink: GOAL.miss }
          : chipOf(String(t), 'times')
    return [chipOf(base, 'every'), { up: [up] }]
  }
  // All of a size, whatever the dials say.
  const lines = r.offers.map((o) => line(o, 12))
  const year = (o: Offer, t: Times): string => dialed(o, t).year.text
  let size = Math.min(26, each * 0.5)
  const need = (s: number): number =>
    28 +
    Math.max(...lines.map((l) => scriptSize(l, s).w)) +
    12 +
    wide('≈ 888.8%', s) +
    s * 0.8 +
    4 +
    after
  while (size > 14 && need(size) > inner.w) size -= 0.5
  const end = x0 + inner.w
  const right = end - after
  const col = wide('≈ 88.8%', size) + size * 0.8
  let out =
    card(p) +
    (low
      ? ''
      : text(Math.min(right - col / 2, end - wide(SIGN.year, 15) / 2), top + 10, 15, SIGN.year, {
          fill: GOLDEN,
        }))
  if (look > 0)
    out += see(
      look,
      box(right - col - 5, top + head - 1, col + 10, 3 * each + 1, 11, {
        fill: 'rgba(240,178,60,.16)',
        ink: '#c4861d',
        w: 2.4,
        more: 'stroke-dasharray="7 5"',
      }),
    )
  r.offers.forEach((o, i) => {
    const row = rows[i]
    const y = top + head + each * (i + 0.5)
    const t = row?.set ?? null
    if (i > 0)
      out += path(`M${f(x0)} ${f(top + head + each * i)}H${f(end)}`, {
        ink: 'rgba(51,41,74,.14)',
        w: 1.6,
      })
    if (low && t !== null) out += text(end, y, 14, SIGN.each, { at: 'end', fill: GOLDEN })
    // With a dial that isn't right its year isn't either: its exponent is as a miss is written, and what it makes goes pale.
    const off = row?.right === false ? seen : 0
    const doubt = 1 - 0.45 * off
    out += letter(x0 + 11, y, i, 11)
    out +=
      see(1 - off, script(line(o, t), x0 + 30, y + size * 0.22, size)) +
      see(off, script(line(o, t, true), x0 + 30, y + size * 0.22, size))
    if (t === null) {
      out += text(right - col / 2, y, size, SIGN.question, { fill: '#8d8398' })
      return
    }
    const words = year(o, t)
    const mid = right - col / 2
    if (row?.best && seen > 0)
      out +=
        see(seen, pill(mid, y, words, size, { fill: GOLD, ink: INK })) +
        see(1 - seen, text(mid, y, size, words))
    else out += see(doubt, text(mid, y, size, words))
  })
  return out
}
