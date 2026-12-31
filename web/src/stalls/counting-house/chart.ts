// CH-10: why it came out so. The number the ship wants and the number it got, place under place, the math with its total, and which
// ten smaller loads are one bigger one.
import { box, path } from '../../town-games/draw.ts'
import { arrow, GIVEN, MADE, move, plaque, sign, TERM } from '../shop/look.ts'
import { comma, load, SIZES, WORTH, type Size } from '../shop/tens.ts'
import type { Plan } from './plan.ts'
import { fine } from './piles.ts'
import { fewest, lifts, total, tradable, type Loads, type Order, type Verdict } from './rounds.ts'
import { tick } from './ship.ts'
import { LABEL, liftsOf, WHY } from './words.ts'

const n = (v: number): string => v.toFixed(1)
const GREEN = '#2f7d3a'
/** About how wide some text is. */
export const wideOf = (text: string, size: number): number =>
  [...text].reduce((w, c) => w + (/[ ,.1]/.test(c) ? 0.34 : /[mw×+=]/.test(c) ? 0.72 : 0.58), 0) *
  size
/** A size at which every one of some lines fits. */
const fit = (lines: readonly string[], w: number, most: number): number =>
  Math.min(most, ...lines.map((l) => w / wideOf(l, 1)))

/** What is aboard, as math, biggest first. */
export const terms = (l: Loads): string[] =>
  SIZES.filter((s) => l[s] > 0).map((s) => `${String(l[s])} × ${comma(WORTH[s] ?? 1)}`)

/** Drawn big and made small, so that its lines are fine ones. */
const put = (s: Size, x: number, y: number, u: number): string =>
  s > 1 ? move(x, y, load(s, 0, 0, 12), ` scale(${(u / 12).toFixed(3)})`) : fine(s, x, y, u)

/** How far apart the ten of a size are drawn, and how much room they or one of them take, in crates. */
const apart = (s: Size, ten: boolean): number => (ten ? (s === 1 ? 1.3 : 0.45) : 0)
function room(s: Size, ten: boolean): readonly [wide: number, high: number] {
  const all = 9 * (1 + apart(s, ten)) + 1
  const each: readonly (readonly [number, number])[] = [
    ten ? [all + 0.4, 1.3] : [1.34, 1.3],
    ten ? [10 + all * 0.34, 1 + all * 0.3] : [10.34, 1.3],
    ten ? [13.4, 3 + all] : [13.4, 4],
    [13.4, 13],
  ]
  return each[s] ?? [1, 1]
}
/** The most a crate's side is on the card. */
const CRATE = 13
/** Ten of a size a little apart, or one, with its middle at x, y in a box w by h. */
function group(s: Size, ten: boolean, x: number, y: number, w: number, h: number): string {
  const gap = apart(s, ten)
  const [wide, high] = room(s, ten)
  const u = Math.min(w / wide, h / high, CRATE)
  const [x0, y0] = [x - (wide * u) / 2, y + (high * u) / 2]
  if (!ten) return put(s, x0, y0, u)
  let html = ''
  for (let i = 0; i < 10; i++) {
    const at = i * (1 + gap)
    const back = 9 * (1 + gap) - at
    if (s === 0) html += put(0, x0 + at * u, y0, u)
    else if (s === 1) html += put(1, x0 + back * 0.34 * u, y0 - back * 0.3 * u, u)
    else html += put(2, x0, y0 - at * u, u)
  }
  return html
}
interface Why {
  readonly pic: readonly [from: Size, to: Size] | null
  /** How many of the lines stand over the picture. */
  readonly over: number
  readonly lines: readonly (readonly [text: string, ink: string])[]
}
/** What there is to say about it, besides the numbers. */
export function reason(o: Order, got: Loads, end: Verdict): Why {
  const best = fewest(o.target, o.broken)
  const lines: [string, string][] = []
  let pic: Why['pic'] = null
  if (end === 'tide') {
    const s = tradable(o, got).toSorted((a, b) => got[b] - got[a])[0] ?? 0
    return {
      // First what went amiss, then what to do about it.
      pic: [s, (s + 1) as Size],
      over: 1,
      lines: [
        [WHY.enough(lifts(got), lifts(best)), TERM],
        [WHY.trade(s), GIVEN],
      ],
    }
  }
  if (end === 'few') lines.push([WHY.short(o.target - total(got)), TERM])
  if (end === 'many') lines.push([WHY.over(total(got) - o.target), TERM])
  if (o.small !== undefined) lines.push([WHY.times(o.small), GIVEN])
  for (const [count, s] of o.list ?? [])
    if (count > 9 && s < 3) {
      lines.push([WHY.regroup(count, s), GIVEN])
      pic ??= [s, (s + 1) as Size]
    }
  if (end === 'right') {
    if (o.broken) {
      const digit = Math.floor(o.target / (WORTH[o.broken] ?? 1)) % 10
      lines.push([WHY.stand(digit, o.broken), GIVEN])
      pic = [o.broken, (o.broken - 1) as Size]
    }
    lines.push([
      `${SIZES.filter((s) => got[s] > 0)
        .map((s) => String(got[s]))
        .join(' + ')} = ${liftsOf(lifts(got))}`,
      GREEN,
    ])
  }
  return { pic, over: 0, lines }
}

export function chart(p: Plan, o: Order, got: Loads, end: Verdict): string {
  const { card: c, note } = p
  const sum = total(got)
  const right = sum === o.target
  const pad = Math.max(14, note * 0.8)
  const side = c.w > c.h * 1.9
  const why = reason(o, got, end)
  const inner = c.w - pad * 2
  const w1 = side ? (inner - pad) * 0.52 : inner
  const w2 = side ? inner - pad - w1 : inner
  const all = c.h - pad * 1.2
  // In the smallest windows there is only room for the numbers.
  const pic = all > note * (side ? 11 : 17) ? why.pic : null

  // ── how big everything can be ──
  const rows: (readonly [name: string, value: number])[] = [
    ...(o.small === undefined ? [] : [[LABEL.small, o.small] as const]),
    [LABEL.wants, o.target],
    [LABEL.got, sum],
  ]
  const heads: (Size | null)[] = [...(sum >= 10_000 ? [null] : []), ...SIZES]
  const label = Math.max(note, Math.min(note * 1.05, 24))
  const names = Math.max(...[LABEL.small, LABEL.got].map((t) => wideOf(t, label * 0.95))) + 8
  /** Room for the tick: in a narrow card only as much as it takes, and none where there is no tick. */
  const mark = label * (w1 > note * 20 ? 2 : right ? 1.3 : 0.3)
  const col = (w1 - names - mark) / heads.length
  const parts = terms(got)
  const whole = `${parts.join(' + ')} = ${comma(sum)}`
  const cut = Math.ceil(parts.length / 2)
  const lines =
    fit([whole], w2 - 6, 40) >= note * 1.02 || parts.length < 3
      ? [whole]
      : [`${parts.slice(0, cut).join(' + ')} +`, `${parts.slice(cut).join(' + ')} = ${comma(sum)}`]
  const texts = why.lines.map(([t]) => t)
  /** What the words need where they are as small as they may be (SH-31). */
  const least = note * 1.02 * (1.45 * lines.length + 1.42 * texts.length)
  function sizes(drawn: boolean) {
    const share = side ? all : all * (pic ? 0.53 : o.small === undefined ? 0.63 : 0.57)
    const headH = drawn ? Math.min(share * 0.44, col * 0.95 + note * 1.3, 150) : note * 1.35
    const rowH = drawn
      ? Math.min((share - headH) / rows.length, 74)
      : Math.min((all - least - headH - 6) / rows.length, note * 1.6)
    const tableH = headH + rowH * rows.length
    const left = side ? all : all - tableH
    const mathCap = Math.min(42, (left * (pic ? 0.2 : 0.3)) / (lines.length > 1 ? 1.2 : 1))
    const wordsCap = Math.min(
      pic ? 34 : 40,
      (left * (pic ? 0.34 : 0.5)) / Math.max(1.7, texts.length),
    )
    const [m, w] = [
      fit(lines, w2 - 6, Math.max(note * 1.02, mathCap)),
      fit(texts, w2 - 6, Math.max(note * 1.02, wordsCap)),
    ]
    const squeeze = Math.min(1, (left - 6) / (m * 1.45 * lines.length + w * 1.42 * texts.length))
    return { drawn, headH, rowH, tableH, left, math: m * squeeze, words: w * squeeze }
  }
  // Where the words would be too small to read, the loads over the columns make room for them.
  const full = sizes(true)
  const { drawn, headH, rowH, tableH, left, math, words } =
    Math.min(full.math, full.words) >= note * 0.99 && full.rowH >= note * 1.1 ? full : sizes(false)
  const size = Math.min(rowH * 0.76, col * 0.66)
  const mathH = math * 1.45 * lines.length
  const wordsH = words * 1.42 * texts.length
  const tallest = pic
    ? Math.max(room(pic[0], pic[0] < pic[1])[1], room(pic[1], pic[1] < pic[0])[1])
    : 0
  const picH = pic ? Math.min(left - wordsH - mathH - 12, 190, tallest * CRATE + 40) : 0
  const restH = mathH + wordsH + picH
  /** What is left over goes evenly over, between and under them. */
  const air = side ? 0 : Math.max(0, (all - tableH - restH) / 3)
  const one = {
    x: c.x + pad,
    y: side ? c.y + pad * 0.6 + (all - tableH) / 2 : c.y + pad * 0.6 + air * 0.8,
  }
  const two = {
    x: side ? one.x + w1 + pad : one.x,
    y: side ? c.y + pad * 0.6 + (all - restH) / 2 : one.y + tableH + air,
    w: w2,
  }
  const top = one.y
  const colX = (i: number): number => one.x + names + col * (i + 0.5)
  let html = plaque(c.x, c.y, c.w - 4, c.h - 6)
  heads.forEach((s, i) => {
    const x = colX(i)
    if (i % 2 === heads.length % 2)
      html += box(x - col / 2 + 2, top, col - 4, headH + rowH * rows.length, 10, {
        fill: '#f6ead0',
        w: 0,
      })
    if (s !== null && drawn)
      html += group(
        s,
        false,
        x,
        top + (headH - note * 1.25) / 2 + 3,
        col * 0.76,
        headH - note * 1.25 - 6,
      )
    html += sign(
      x,
      top + headH - note * 0.55,
      comma(s === null ? 10_000 : (WORTH[s] ?? 1)),
      Math.min(note, (col - 2) / wideOf(comma(s === null ? 10_000 : 1000), 1)),
      '#8a5426',
    )
  })
  rows.forEach(([name, value], r) => {
    const y = top + headH + rowH * (r + 0.5)
    const last = r === rows.length - 1
    html += path(`M${n(one.x)} ${n(y - rowH / 2)}h${n(w1 - mark)}`, { ink: '#e0c896', w: 3 })
    html += `<text x="${n(one.x)}" y="${n(y + label * 0.35)}" font-size="${n(label)}" fill="${last ? MADE : GIVEN}">${name}</text>`
    const digits = String(value).padStart(heads.length, ' ')
    const wants = String(o.target).padStart(heads.length, ' ')
    ;[...digits].forEach((d, i) => {
      const off = last && d !== wants[i]
      if (off)
        html += box(colX(i) - size * 0.52, y - rowH * 0.42, size * 1.04, rowH * 0.84, 10, {
          fill: '#ffd9cc',
          ink: TERM,
          w: 4,
        })
      if (d !== ' ') html += sign(colX(i), y, d, size, off ? TERM : last ? MADE : GIVEN)
    })
    if (last && right) html += tick(one.x + w1 - mark / 2, y, 1, mark * 0.42)
  })

  // ── the math ──
  const mid = two.x + two.w / 2
  let y = two.y
  if (!side)
    html += path(`M${n(two.x)} ${n(y - air * 0.4 - 1)}h${n(two.w)}`, { ink: '#e0c896', w: 3 })
  for (const l of lines) {
    html += sign(mid, y + math * 0.78, l, math, MADE)
    y += math * 1.45
  }
  function drawPic(): void {
    if (!pic || picH <= 24) return
    const [a, b] = pic
    const h = picH - 18
    const [tenA, tenB] = [a < b, b < a]
    const g = Math.min(110, two.w * 0.2)
    // Crates as big on one side of the arrow as on the other.
    const [ra, rb] = [room(a, tenA), room(b, tenB)]
    const u = Math.min(CRATE, h / Math.max(ra[1], rb[1]), (two.w - 20 - g) / (ra[0] + rb[0]))
    const [wa, wb] = [ra[0] * u, rb[0] * u]
    const x0 = mid - (wa + wb + g) / 2
    const cy = y + picH / 2
    html += group(a, tenA, x0 + wa / 2, cy, wa, h) + group(b, tenB, x0 + wa + g + wb / 2, cy, wb, h)
    html += arrow(x0 + wa + 18, cy, x0 + wa + g - 16, cy, TERM, 6)
    y += picH
  }
  why.lines.forEach(([t, ink], i) => {
    if (i === why.over) drawPic()
    html += sign(mid, y + words * 0.72, t, words, ink)
    y += words * 1.42
  })
  return html
}
