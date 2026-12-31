// What came of a round of Science Fair, and why (specs/stalls/w04-science-fair.md §3, SN-10, SN-16 to SN-18): one picture for each way
// it can go.
import { box, oval, path, word } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { confetti, sign } from '../shop/look.ts'
import { flag, flagBeside, lettersArt, paperArt, seats } from './plot.ts'
import {
  at,
  CUT,
  card,
  DARK,
  fade,
  GIVEN,
  inEighths,
  inches,
  inchesWide,
  MADE,
  n,
  RED,
  SOFT,
  TEAMS,
  words,
} from './pen.ts'
import { BASE, foot, markX, plotIn, POINT, POT, rect, right, type Plot } from './plan.ts'
import { contestant, POTS, type Look, type Pose } from './plants.ts'
import { hueOf, rosette } from './ribbon.ts'
import { INCH, LETTERS, order, teamsOf, winners, type Eighths, type Fair } from './rounds.ts'
import { SIGN, unitOf } from './words.ts'
import { valueOf, type Verdict, type Work } from './work.ts'

export interface Told {
  readonly fair: Fair
  readonly work: Work
  readonly verdict: Verdict
  readonly looks: readonly Look[]
  readonly r: Rect
  /** How far each has come, from 0 to 1: the ribbon, what they do about it, and the numbers. */

  readonly ribbon: number
  readonly act: number
  readonly math: number
}
const name = (i: number): string => LETTERS[i] ?? ''
const sheet = (r: Rect): string =>
  box(r.x + 3, r.y + 5, r.w, r.h, 14, { fill: 'rgba(70,40,30,.22)', w: 0 }) +
  box(r.x, r.y, r.w, r.h, 14, { fill: '#fffdf6', ink: '#7a6a72', w: 3 })
/** One of them at a scale, its rim at x, y, turned about its pot's foot. */
function one(t: Told, i: number, x: number, y: number, inch: number, pose: Pose, turn = 0): string {
  const look = t.looks[i]
  if (!look) return ''
  const k = inch / BASE
  const low = POTS[look.size][1] * k
  return `<g transform="translate(${n(x)} ${n(y + low)}) rotate(${n(turn)}) translate(0 ${n(-low)})">${contestant(look, (t.fair.heights[i] ?? 0) / INCH, inch, pose)}</g>`
}
/** One path for many marks: there is less to draw again in every frame. */
const along = (many: number, d: (i: number) => string): string =>
  Array.from({ length: many }, (_, i) => d(i)).join('')
const wave = (a: number, times: number): number => Math.sin(a * Math.PI * times)

/** SN-10: the ledger in order, the tallest first, with the plants over their numbers and their rims on one line. */
function lineUp(t: Told): string {
  const { fair, r, work, act, ribbon, math } = t
  const down = order(fair.heights)
  const many = down.length

  const w = Math.min((r.w - 20) / many, 150)
  const size = Math.min(24, w * 0.34)
  const named = w > 108

  const low = size * 2 + 24
  // As big as the tallest of them lets them be.
  const up = Math.max(...fair.heights) / INCH
  const inch = Math.min(
    (r.h - low - 26) / (up + POT.h / BASE),
    (w / (POT.w + (w < 100 ? 6 : 34))) * BASE,
    110,
  )
  const high = (up + POT.h / BASE) * inch + low + 26
  const y = r.y + (r.h - high) / 2 + 16 + up * inch
  const x0 = r.x + (r.w - w * many) / 2
  const best = winners(fair)
  const cells = down.map((i, k) => {
    const x = x0 + (k + 0.5) * w
    const first = k === 0
    const bow = first ? Math.max(0, wave(Math.min(1, act * 1.05), 1)) : 0
    const beat = act > 0 && act < 1 ? Math.round(Math.abs(wave(act + k * 0.03, 9)) * 2) / 2 : 0
    const pose: Pose = first
      ? { mood: 'glad', arms: ribbon * 0.55, bend: bow * 40 }
      : { mood: act > 0 ? 'glad' : 'calm', arms: act > 0 ? -0.55 - beat * 0.45 : 0 }
    const h = fair.heights[i] ?? 0
    const num = y + (POT.h * inch) / BASE + 16 + size
    const pinned = work.pins.findIndex((p) => p === i)
    const look = t.looks[i]
    const pw = look ? (POTS[look.size][0] * inch) / BASE / 2 : 20
    return (
      one(t, i, x, y - (first ? 0 : beat * 1.4), inch, pose, first ? bow * 10 : 0) +
      CUT +
      (pinned >= 0 && best.includes(i)
        ? at(
            x + pw + (w < 100 ? 0 : Math.max(-3, Math.min(15, w / 2 - pw - 14))),
            y + (w < 100 ? 4 : 10) - (1 - ribbon) * 60,
            fade(ribbon, rosette(hueOf(fair, pinned))),
            w < 100 ? 0.55 : 0.8,
          )
        : '') +
      fade(
        math,
        named
          ? inches(x - 26, num, h, size, first ? MADE : GIVEN) +
              words(x + 2, num, 15, unitOf(h), SOFT)
          : inches(x, num, h, size, first ? MADE : GIVEN),
      )
    )
  })
  const line = y - 0.5
  return (
    sheet(r) +
    path(`M${n(x0 - 4)} ${n(line)}H${n(x0 + w * many + 4)}`, {
      ink: '#c9b8a4',
      w: 2.4,
      more: 'stroke-dasharray="3 7"',
    }) +
    CUT +
    cells.join(CUT) +
    CUT +
    (named
      ? ''
      : fade(
          math,
          word(r.x + r.w / 2, y + (POT.h * inch) / BASE + 32 + size * 2, 14, SIGN.inches, SOFT),
        )) +
    CUT +
    (act > 0 && act < 1 ? at(r.x + r.w / 2, foot(r) - 10, confetti(act, r.w - 30, r.h - 20)) : '')
  )
}

/** SN-10: the plant whose height is off at the ruler, large, its marks counted from the last whole inch. */
function closeUp(t: Told, i: number): string {
  const { r, act, math } = t
  const h = t.fair.heights[i] ?? 0
  const wrote = valueOf(t.work.lines[i]) ?? 0
  const base = Math.floor(h / INCH) * INCH
  const whole = h === base
  const from = whole ? h - 5.6 : base - 1.6
  const to = from + 11.2
  const up = r.h / (to - from)
  const w = Math.min(r.w, 780)
  const box1 = rect(r.x + (r.w - w) / 2, r.y, w, r.h)
  const yOf = (e: number): number => foot(box1) - (e - from) * up
  const inch = Math.min(up * INCH, 210)
  const plantX = box1.x + Math.min(w * 0.24, 190)
  const fs = 19
  const fw = Math.max(inchesWide(wrote, fs) + 18, 96)
  // The ruler, what is counted beside it and what was written, each clear of the next.
  const rw = w < 480 ? w * 0.19 : Math.min(110, w * 0.24)
  const rx = Math.min(box1.x + w * 0.43, right(box1) - fw - 8 - 35 - rw)
  const tip = yOf(h)
  const long = rw * 0.54
  const PART = [1, 0.36, 0.56, 0.36, 0.78, 0.36, 0.56, 0.36]
  let marks = ''
  for (let e = Math.ceil(from); e <= Math.floor(to); e++)
    if (e >= 0)
      marks += path(`M${n(rx + 2)} ${n(yOf(e))}h${n(long * (PART[e % 8] ?? 1))}`, {
        ink: '#4a2c0c',
        w: e % 8 ? 3 : 4.6,
      })
  const size = Math.min(34, up * 1.35, rw * 0.42)
  const names = [0, 1, 2, 3, 4]
    .filter((v) => v * 8 > from && v * 8 < to)
    .map((v) => word(rx + rw - size * 0.5, yOf(v * 8) + size * 0.35, size, String(v), '#4a2c0c'))
    .join('')
  // The small marks past the whole inch, one after another.
  const count = Array.from({ length: h - base }, (_, k) => {
    const seen = Math.min(1, Math.max(0, math * (h - base + 1) - k))
    const rr = Math.min(11, up * 0.44)
    return fade(
      seen,
      oval(rx + rw + 15, yOf(base + k + 0.5), rr, rr, { fill: '#2f9e8f', ink: '#0f5f55', w: 2 }) +
        word(rx + rw + 15, yOf(base + k + 0.5) + rr * 0.5, rr * 1.4, String(k + 1), '#fff'),
    )
  }).join('')
  const spot = Math.max(from + 1.3, Math.min(to - 1.3, wrote))
  const off = spot === wrote ? 0 : wrote > spot ? -1 : 1
  const fx = Math.min(right(box1) - fw - 8, rx + rw + 44)
  const fy = Math.max(box1.y + 34, Math.min(foot(box1) - 36, yOf(spot)))
  const shake = act > 0 && act < 1 ? wave(act, 8) * 12 : 0
  // Who it is, since its pot is far below.
  const tc = rect(box1.x + 12, box1.y + 12, 84, 34)
  const tag =
    card(tc, '#fffaea', '#8a5426', 8) +
    word(tc.x + tc.w / 2, tc.y + 22.5, 16, `${SIGN.plant} ${name(i)}`, DARK)
  const clip = `<clipPath id="near"><rect x="${n(box1.x)}" y="${n(box1.y)}" width="${n(box1.w)}" height="${n(box1.h)}" rx="14"/></clipPath>`
  return (
    clip +
    sheet(box1) +
    '<g clip-path="url(#near)">' +
    box(rx, box1.y - 10, rw, box1.h + 20, 4, { fill: '#ffd983', ink: '#7a4a12', w: 3.4 }) +
    (whole
      ? ''
      : box(rx, tip, rw, yOf(base) - tip, 0, { fill: '#bfe9e2', w: 0, more: 'opacity=".75"' })) +
    marks +
    names +
    one(t, i, plantX, tip + (h * inch) / INCH, inch, { mood: 'look', shake }) +
    path(`M${n(plantX)} ${n(tip)}H${n(rx + long + 6)}`, { ink: '#fff', w: 7 }) +
    path(`M${n(plantX)} ${n(tip)}H${n(rx + long + 6)}`, { ink: RED, w: 3.6 }) +
    '</g>' +
    box(box1.x, box1.y, box1.w, box1.h, 14, { ink: '#7a6a72', w: 3 }) +
    count +
    tag +
    fade(
      Math.min(1, math * 1.6),
      (off
        ? path(
            `M${n(fx + fw / 2)} ${n(fy + off * 34)}v${n(off * 12)}m-7 ${n(-off * 7)}l7 ${n(off * 8)}l7 ${n(-off * 8)}`,
            { ink: MADE, w: 4 },
          )
        : path(`M${n(rx + long)} ${n(yOf(wrote))}H${n(fx)}`, {
            ink: MADE,
            w: 3.4,
            more: 'stroke-dasharray="6 6"',
          })) +
        box(fx, fy - 31, fw, 62, 9, { fill: '#e3f0fc', ink: MADE, w: 3 }) +
        word(fx + fw / 2, fy - 14, 14.5, SIGN.wrote, MADE) +
        inches(fx + fw / 2, fy + 10, wrote, fs, MADE),
    )
  )
}

/** SN-10: the two heights one over the other, and the taller plant leaning over to say so. */
function taller(t: Told, has: number, tall: number): string {
  const { r, act, math } = t
  const beside = r.w > 480
  const area = beside ? rect(r.x, r.y, r.w * 0.5, r.h) : rect(r.x, r.y, r.w, r.h * 0.62)
  const text = beside
    ? rect(right(area), r.y, r.w - area.w, r.h)
    : rect(r.x, foot(area), r.w, r.h - area.h)
  const up = (t.fair.heights[tall] ?? 0) / INCH
  const inch = Math.min((area.h - 46) / (up + POT.h / BASE), 116)
  const y = area.y + (area.h - (up + POT.h / BASE) * inch) / 2 + up * inch + 4
  const gap = Math.min(area.w * 0.23, (POT.w * inch) / BASE / 2 + 26)
  const mid = area.x + area.w / 2
  const [ax, bx] = [mid - gap, mid + gap]
  const lean = act > 0 && act < 1 ? Math.min(1, act * 5, (1 - act) * 5) : 0
  const tap = lean * (0.75 + 0.25 * wave(act, 12))
  const line = (i: number, x: number, side: -1 | 1): string => {
    const h = t.fair.heights[i] ?? 0
    const ty = y - (h * inch) / INCH
    return path(`M${n(x)} ${n(ty)}H${n(mid + side * (gap + (POT.w * inch) / BASE / 2 + 12))}`, {
      ink: RED,
      w: 3,
      more: 'stroke-dasharray="7 6"',
    })
  }
  const pinned = t.work.pins.findIndex((p) => p === has)
  const look = t.looks[has]
  const pw = look ? (POTS[look.size][0] * inch) / BASE / 2 : 20
  // Both from one place, so that the wholes and the parts are over each other.
  const terms = (i: number, s: number): Term[] => {
    const h = t.fair.heights[i] ?? 0
    const same = h % INCH !== 0 && h % 2 === 0
    return [
      say(`${SIGN.plant} ${name(i)}`, s),
      number(h, s),
      ...(same ? [mark('=', s), number(h, s, '#0f7a6c', true)] : []),
      say(unitOf(h), s),
    ]
  }
  const wide = (s: number): number =>
    Math.max(...[tall, has].map((i) => terms(i, s).reduce((all, q) => all + q.wide, 0)))
  let size = Math.min(26, text.h * 0.12)
  while (wide(size) > text.w - 20 && size > 13) size -= 0.5
  const from = text.x + (text.w - wide(size)) / 2
  const says = (i: number, ly: number): string => {
    let x = from
    return terms(i, size)
      .map((q) => {
        const svg = q.draw(x + q.wide / 2, ly)
        x += q.wide
        return svg
      })
      .join('')
  }
  return (
    sheet(r) +
    line(tall, ax, 1) +
    line(has, bx, 1) +
    CUT +
    one(t, tall, ax, y, inch, { mood: 'look', bend: tap * 74, arms: lean * 0.4 }, lean * 5) +
    CUT +
    one(t, has, bx, y, inch, {
      mood: act > 0.4 ? 'sad' : 'glad',
      shake: lean * wave(act, 12) * 5,
    }) +
    CUT +
    (pinned >= 0 ? at(bx + pw + 13, y + 14, rosette(hueOf(t.fair, pinned)), 0.9) : '') +
    fade(
      math,
      says(tall, text.y + text.h / 2 - size * 1.5) + says(has, text.y + text.h / 2 + size * 1.5),
    )
  )
}

/** The plot as it was left, with one letter that isn't over what its line says. */
function offPlot(t: Told, i: number): string {
  const { fair, work, act, math } = t
  const r = low(t.r)
  const h = work.plot[i] ?? 0
  // Its line of the ledger is over the plot, or in a wide one at its far end, where no letter of that mark comes near it.
  const long = r.w > 600
  const p = plotIn(r, true, long ? 10 : 60)
  const spots = seats(p, work.plot, work.order)
  const s = spots[i]
  const top =
    Math.min(...work.plot.map((v, k) => (v === h ? (spots[k]?.y ?? Infinity) : Infinity))) -
    (s?.h ?? 0) / 2
  const shake = act > 0 && act < 1 ? wave(act, 9) * 4 : 0
  const w = 196
  const c = rect(
    long ? (h > 16 ? r.x + 10 : right(r) - w - 10) : r.x + (r.w - w) / 2,
    p.paper.y + 8,
    w,
    44,
  )
  const mid = c.y + c.h / 2
  return (
    paperArt(p, false) +
    CUT +
    lettersArt(fair, p, spots, (k) =>
      k === i && s
        ? {
            by: { x: shake, y: 0 },
            under: box(s.x - p.w / 2 - 6, s.y - s.h / 2 - 6, p.w + 12, s.h + 12, 11, {
              fill: '#ffb9ab',
              ink: RED,
              w: 3,
            }),
          }
        : {},
    ) +
    fade(
      math,
      (top - 57 < p.top - 4
        ? flagBeside(h, markX(p, h), top + (s?.h ?? 0) / 2, p, RED)
        : flag({ h, y: top - 7 }, p, RED)) +
        card(c, '#fffaea', '#8a5426', 8) +
        words(c.x + 14, mid, 16, `${SIGN.plant} ${name(i)}`) +
        inches(c.x + 106, mid, fair.heights[i] ?? 0, 17, GIVEN) +
        words(right(c) - 12, mid, 15, unitOf(fair.heights[i] ?? 0), DARK, 'end'),
    )
  )
}
/** `2 1/2 − 2 1/8 = 2 4/8 − 2 1/8 = 3/8`, as far as it is said. */
interface Term {
  readonly wide: number
  draw(x: number, y: number): string
}
function equation(
  x: number,
  y: number,
  most: number,
  size0: number,
  terms: (size: number) => readonly Term[],
): string {
  let size = size0
  const wide = (s: number): number => terms(s).reduce((sum, q) => sum + q.wide, 0)
  while (wide(size) > most && size > 13) size -= 0.5
  let from = x - wide(size) / 2
  return terms(size)
    .map((q) => {
      const svg = q.draw(from + q.wide / 2, y)
      from += q.wide
      return svg
    })
    .join('')
}
const number = (h: Eighths, s: number, ink = GIVEN, eighths = false): Term => ({
  wide: (eighths && h % INCH ? (h < INCH ? 1.16 : 2.24) * s : inchesWide(h, s)) + s * 0.2,
  draw: (x, y) => (eighths ? inEighths(x, y, h, s, ink) : inches(x, y, h, s, ink)),
})
const mark = (m: string, s: number): Term => ({
  wide: s * 1.0,
  draw: (x, y) => sign(x, y, m, s * 1.1, SOFT),
})
const say = (text: string, s: number): Term => ({
  wide: text.length * s * 0.5 + s * 0.4,
  draw: (x, y) => word(x, y + s * 0.3, s * 0.86, text, DARK),
})

/** A plot needs no more height than its letters do. */
function low(r: Rect): Rect {
  const h = Math.min(r.h, 400)
  return rect(r.x, r.y + (r.h - h) / 2, r.w, h)
}
/** SN-17: how far apart the two tallest are, counted on the plot. */
function apart(t: Told, good: boolean): string {
  const { fair, work, r, act, math, ribbon } = t
  const [a, b] = order(fair.heights) as [number, number]
  const [ha, hb] = [fair.heights[a] ?? 0, fair.heights[b] ?? 0]
  const by = ha - hb
  const beside = good && r.w > 620
  const side = beside ? 128 : 0
  const all = low(r)
  // In an upright window the winner has a place under the plot.
  const under = good && !beside && r.h > 480
  const paper = rect(r.x + side, under ? r.y : all.y, r.w - side, under ? r.h - 220 : all.h)
  const booth = beside ? rect(r.x, all.y, side - 10, all.h) : rect(r.x, foot(paper) + 10, r.w, 210)
  const p: Plot = plotIn(paper)
  const spots = seats(p, work.plot, work.order)
  const wrote = valueOf(work.sums[0]) ?? 0
  const y = p.y - POINT - p.h - 24
  const jumps = Array.from({ length: by }, (_, k) => {
    const x0 = markX(p, hb + k)
    const seen = Math.min(1, Math.max(0, math * (by + 1) - k))
    const mid = x0 + p.step / 2
    return fade(
      seen,
      path(`M${n(x0)} ${n(y)}Q${n(mid)} ${n(y - 17)} ${n(x0 + p.step)} ${n(y)}`, {
        ink: '#0f7a6c',
        w: 3.2,
      }) + word(mid, y - 13, Math.min(16, p.step * 0.62 + 3), String(k + 1), '#0f7a6c'),
    )
  }).join('')
  const eq = p.paper.y + 30
  const same =
    hb % 2 !== ha % 2 && ((ha % 2 === 0 && ha % 8 !== 0) || (hb % 2 === 0 && hb % 8 !== 0))
  const terms = (s: number): Term[] => [
    number(ha, s),
    mark('−', s),
    number(hb, s),
    ...(same
      ? [mark('=', s), number(ha, s, '#0f7a6c', true), mark('−', s), number(hb, s, '#0f7a6c', true)]
      : []),
    mark('=', s),
    number(by, s, MADE),
    say(unitOf(by), s),
  ]
  const hop = act > 0 && act < 1 ? Math.abs(wave(act, 5)) * 9 : 0
  const x = booth.x + booth.w / 2 - (beside ? 2 : 0)
  const inch = Math.min((booth.h - 40) / (ha / INCH + POT.h / BASE), 84)
  const rim = booth.y + (booth.h - (ha / INCH + POT.h / BASE) * inch) / 2 + (ha * inch) / INCH
  const bow = Math.max(0, wave(Math.min(1, act * 1.05), 1))
  return (
    paperArt(p, false) +
    CUT +
    fade(
      math,
      box(markX(p, hb), p.y - 5, by * p.step, 10, 0, { fill: '#5cc7b6', w: 0 }) +
        path(
          `M${n(markX(p, hb))} ${n(y)}V${n(p.y - POINT - p.h - 2)}M${n(markX(p, ha))} ${n(y)}V${n(p.y - POINT - p.h - 2)}`,
          { ink: '#0f7a6c', w: 2.6, more: 'stroke-dasharray="4 5"' },
        ),
    ) +
    lettersArt(fair, p, spots, (k) => (k === a && good ? { by: { x: 0, y: -hop } } : {})) +
    CUT +
    jumps +
    CUT +
    (beside || under
      ? sheet(booth) +
        one(t, a, x, rim, inch, { mood: 'glad', arms: ribbon * 0.55, bend: bow * 34 }, bow * 9) +
        at(x + 36, rim + 14 - (1 - ribbon) * 50, fade(ribbon, rosette('blue')), 0.8)
      : (() => {
          const q = spots[a]
          return q && good
            ? at(q.x + p.w * 0.9, q.y - hop, fade(ribbon, rosette('blue')), 0.55)
            : ''
        })()) +
    CUT +
    fade(
      math,
      good
        ? equation(paper.x + paper.w / 2, eq, paper.w - 30, Math.min(24, r.h * 0.085), terms)
        : equation(paper.x + paper.w / 2, eq, paper.w - 24, 19, (s) => [
            say(SIGN.wrote, s),
            number(wrote, s, MADE),
            say(unitOf(wrote), s),
          ]),
    )
  )
}

/** SN-18: each team's plants end to end along a line in eighths. */
function ends(t: Told, only: number | null): string {
  const { fair, work, r, math, act, ribbon } = t
  const teams = teamsOf(fair)
  const shown = only === null ? [0, 1] : [only]
  const pad = 26
  const most = 7 * INCH
  const step = (r.w - 2 * pad) / most
  const each = (r.h - 20) / shown.length
  const best = winners(fair)[0]
  return (
    sheet(r) +
    CUT +
    shown
      .map((team, k) => {
        const { fill, ink, deep } = TEAMS[team as 0 | 1]
        const hs = teams[team as 0 | 1]
        const total = fair.sums[team] ?? 0
        const top = r.y + 10 + k * each
        const bar = Math.min(38, each * 0.24)
        const y = top + each * 0.5
        const x0 = r.x + pad
        let from = 0
        const pieces = hs
          .map((h, j) => {
            const seen = Math.min(1, Math.max(0, math * (hs.length + 1) - j))
            const x = x0 + from * step
            from += h
            const i = team ? fair.red + j : j
            const tag = Math.min(11, bar * 0.36)
            return at(
              (1 - seen) * 30,
              0,
              fade(
                seen,
                box(x, y, h * step, bar, 4, { fill: j % 2 ? fill : '#fff', w: 0 }) +
                  box(x, y, h * step, bar, 4, { fill: j % 2 ? 'none' : fill, ink: deep, w: 3 }) +
                  path(
                    along(h - 1, (e) => `M${n(x + (e + 1) * step)} ${n(y + bar)}v-6`),
                    { ink: deep, w: 1.6 },
                  ) +
                  oval(x + (h * step) / 2, y + bar / 2 - 2, tag, tag, { fill: deep, ink, w: 2 }) +
                  word(
                    x + (h * step) / 2,
                    y + bar / 2 - 2 + tag * 0.42,
                    tag * 1.25,
                    name(i),
                    '#fff',
                  ),
              ),
            )
          })
          .join('')
        const under = y + bar + 4
        const line =
          path(`M${n(x0)} ${n(under)}H${n(x0 + most * step)}`, { w: 3 }) +
          path(
            along(most + 1, (e) =>
              e % 8 ? `M${n(x0 + e * step)} ${n(under)}v${e % 4 ? 4 : 6}` : '',
            ),
            { w: 1.4 },
          ) +
          path(
            along(8, (v) => `M${n(x0 + v * 8 * step)} ${n(under)}v9`),
            { w: 2.8 },
          ) +
          Array.from({ length: 8 }, (_, v) =>
            word(x0 + v * 8 * step, under + 24, 15, String(v), DARK),
          ).join('')
        const wrote = valueOf(work.sums[team]) ?? 0
        const wx = x0 + wrote * step
        const s0 = Math.min(23, r.h * 0.08, each * 0.17)
        const eqY = top + each * (only === null ? 0.24 : 0.17)
        const title = SIGN.team[team] ?? ''
        const terms = (s: number): Term[] => {
          const out: Term[] = [say(title, s)]
          hs.forEach((h, j) => {
            if (j) out.push(mark('+', s))
            out.push(number(h, s))
          })
          if (only !== null) return out
          const odd = total % 2 === 0 && total % 8 !== 0
          return [
            ...out,
            ...(odd ? [mark('=', s), number(total, s, '#0f7a6c', true)] : []),
            mark('=', s),
            number(total, s, ink),
            say(unitOf(total), s),
          ]
        }
        const wins = only === null && team === best
        const jump = wins && act > 0 && act < 1 ? Math.abs(wave(act, 5)) * 6 : 0
        const has = work.pins[0] === team
        return (
          line +
          CUT +
          at(0, -jump, pieces) +
          CUT +
          fade(math, equation(r.x + r.w / 2, eqY, r.w - 24, s0, terms)) +
          (has && only === null
            ? at(
                Math.min(right(r) - 20, x0 + total * step + 26),
                y + bar / 2 - 9 - jump,
                fade(ribbon, rosette('gold')),
                0.6,
              )
            : '') +
          (only !== null
            ? fade(
                math,
                path(`M${n(wx)} ${n(y - 6)}V${n(under)}`, { ink: MADE, w: 4 }) +
                  box(Math.min(right(r) - 136, Math.max(r.x + 8, wx - 64)), y - 46, 128, 40, 8, {
                    fill: '#e3f0fc',
                    ink: MADE,
                    w: 3,
                  }) +
                  (() => {
                    const c = Math.min(right(r) - 136, Math.max(r.x + 8, wx - 64)) + 64
                    return (
                      word(c - 22, y - 21, 14, SIGN.wrote, MADE) +
                      inches(c + 37, y - 26, wrote, 15, MADE)
                    )
                  })(),
              )
            : '')
        )
      })
      .join(CUT)
  )
}

/** In pieces, for `patch`. */
export function whyArt(t: Told): string {
  const { fair, verdict: v } = t
  switch (v.how) {
    case 'height':
      return closeUp(t, v.i)
    case 'plot':
      return offPlot(t, v.i)
    case 'ribbon':
      return taller(t, v.has, v.taller)
    case 'amount':
      return apart(t, false)
    case 'total':
      return ends(t, v.i)
    case 'team':
      return ends(t, null)
    case 'right':
      return fair.level === 5 ? ends(t, null) : fair.level === 4 ? apart(t, true) : lineUp(t)
  }
}
