// CH-10: why it came out so. The number the ship wants and the number it got, place under place, the math with its total, and which
// ten smaller loads are one bigger one.
import { box, path } from '../../town-games/draw.ts'
import { arrow, GIVEN, MADE, move, plaque, sign, TERM } from '../shop/look.ts'
import { comma, load, SIZES, WORTH, type Size } from '../shop/tens.ts'
import type { Plan } from './plan.ts'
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
  move(x, y, load(s, 0, 0, 12), ` scale(${(u / 12).toFixed(3)})`)

/** Ten of a size a little apart, or one, with its middle at x, y in a box w by h. */
function group(s: Size, ten: boolean, x: number, y: number, w: number, h: number): string {
  const gap = ten ? (s === 1 ? 1.3 : 0.45) : 0
  const [wide, high] = (
    [
      ten ? [10 + 9 * gap + 0.4, 1.3] : [1.34, 1.3],
      ten ? [10 + (1 + 9 * (1 + gap)) * 0.34, 1 + (1 + 9 * (1 + gap)) * 0.3] : [10.34, 1.3],
      ten ? [13.4, 4 + 9 * (1 + gap)] : [13.4, 4],
      [13.4, 13],
    ] as const
  )[s]
  const u = Math.min(w / wide, h / high, 13)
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
const sizeOf = (s: Size, ten: boolean, h: number): number =>
  [ten ? h * 5 : h * 0.6, ten ? h * 2.1 : h * 3.4, ten ? h * 0.8 : h * 1.9, h][s] ?? h

interface Why {
  readonly pic: readonly [from: Size, to: Size] | null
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
      pic: [s, (s + 1) as Size],
      lines: [
        [WHY.trade(s), TERM],
        [WHY.enough(lifts(got), lifts(best)), GIVEN],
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
  return { pic, lines }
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
  const label = Math.min(note * 1.05, 24)
  const names = wideOf(LABEL.small, label) + 8
  const mark = label * 2
  const col = (w1 - names - mark) / heads.length
  const share = side ? all : all * (pic ? 0.53 : o.small === undefined ? 0.63 : 0.57)
  const headH = Math.min(share * 0.44, col * 0.95 + note * 1.3, 150)
  const rowH = Math.min((share - headH) / rows.length, 74)
  const size = Math.min(rowH * 0.76, col * 0.66)
  const tableH = headH + rowH * rows.length

  const parts = terms(got)
  const whole = `${parts.join(' + ')} = ${comma(sum)}`
  const cut = Math.ceil(parts.length / 2)
  const lines =
    fit([whole], w2 - 6, 40) >= note * 1.02 || parts.length < 3
      ? [whole]
      : [`${parts.slice(0, cut).join(' + ')} +`, `${parts.slice(cut).join(' + ')} = ${comma(sum)}`]
  const left = side ? all : all - tableH
  const texts = why.lines.map(([t]) => t)
  const mathCap = Math.min(42, (left * (pic ? 0.2 : 0.3)) / (lines.length > 1 ? 1.2 : 1))
  const wordsCap = Math.min(
    pic ? 34 : 40,
    (left * (pic ? 0.34 : 0.5)) / Math.max(1.7, texts.length),
  )
  const tight = (m: number, w: number): number => m * 1.45 * lines.length + w * 1.42 * texts.length
  let [math, words] = [fit(lines, w2 - 6, mathCap), fit(texts, w2 - 6, wordsCap)]
  const squeeze = Math.min(1, (left - 6) / tight(math, words))
  ;[math, words] = [math * squeeze, words * squeeze]
  const mathH = math * 1.45 * lines.length
  const wordsH = words * 1.42 * texts.length
  const picH = pic ? Math.min(left - wordsH - mathH - 12, 190) : 0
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
    if (s !== null)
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
      Math.min(note, col * 0.36),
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
  if (pic && picH > 24) {
    const [a, b] = pic
    const h = picH - 18
    const [tenA, tenB] = [a < b, b < a]
    const reach = h * 0.9 + 34
    const k = Math.min(1, (two.w - 20) / (sizeOf(a, tenA, h) + sizeOf(b, tenB, h) + reach))
    const [wa, wb, g] = [sizeOf(a, tenA, h) * k, sizeOf(b, tenB, h) * k, Math.max(54, reach * k)]
    const x0 = mid - (wa + wb + g) / 2
    const cy = y + picH / 2
    html += group(a, tenA, x0 + wa / 2, cy, wa, h) + group(b, tenB, x0 + wa + g + wb / 2, cy, wb, h)
    html += arrow(x0 + wa + 18, cy, x0 + wa + g - 16, cy, TERM, 6)
    y += picH
  }
  for (const [t, ink] of why.lines) {
    html += sign(mid, y + words * 0.72, t, words, ink)
    y += words * 1.42
  }
  return html
}
