// The things in the Savings Office where one rate works more than once (specs/stalls/w09-savings-office.md §2, §3), as SVG text:
// stacks of money, the arrows with the rate on them, the slider, and the math on its paper.
import { chipWide, rowAt, rowsOf, type Bit, type Chip } from '../shop/board.ts'
import { needs, outcome as goalRow } from '../shop/goal.ts'
import { card, chipOf, MEANS, pill, pillWide, tick } from '../shop/hollow.ts'
import type { Rect } from '../shop/kind.ts'
import { box, dot, f, fitted, path, put, see, text, wide } from '../shop/pen.ts'
import { fitScript, script, scriptSize, type Script } from '../shop/script.ts'
import type { Split } from '../shop/split.ts'
import { GOAL, GOLD, INK, MISS, PAPER } from '../shop/world-09.ts'
import { onPaper, outcome, paperOf } from './compound.ts'
import { KNOB, LEAST, notchX, ROW, type Stacks, type Track } from './plan.ts'
import { rateAt, type RateRound, type Thing } from './rounds.ts'
import { SIGN } from './words.ts'

const DARK = '#2c5061'
const PALE = '#e7eee9'
/** Gold letters on the dark panel. */
export const BRIGHT = '#f4bd4e'
const DASH = 'stroke-dasharray="7 6"'

// ── the panel ──
/** SO-22: at level 3 the year is one bar, and what the stacks stand on is its parts. */
export function panel(s: Stacks, r: RateRound): string {
  const { x, w } = s.panel
  const [first = 0] = s.xs
  const last = s.xs.at(-1) ?? 0
  let out = card(s.panel, { fill: DARK })
  if (r.level === 3) {
    const [l, all] = [first + s.w / 2, last - first]
    const part = all / r.times
    out += path(`M${f(x + 14)} ${f(s.base)}H${f(x + w - 14)}`, { ink: '#efe6d4', w: 2.6 })
    for (let k = 0; k < r.times; k++)
      out += box(l + k * part, s.year - 4.5, part, 9, 4, {
        fill: k % 2 ? '#6d9ad1' : MEANS.times,
        ink: INK,
        w: 1.8,
      })
  } else out += path(`M${f(x + 14)} ${f(s.base)}H${f(x + w - 14)}`, { ink: '#efe6d4', w: 2.6 })
  s.names.forEach((rows, k) => {
    rows.forEach((t, i) => {
      const lone = ((Math.max(...s.names.map((n) => n.length)) - rows.length) * ROW) / 2
      out += text((s.xs[k] ?? 0) + s.w / 2, s.namesAt + i * ROW + lone, s.small, t, { fill: PALE })
    })
  })
  return out
}
/** Sameera's own: a china pig on the shelf, where there is room beside the stacks. */
export const pig = (x: number, y: number, k: number): string =>
  put(
    x,
    y,
    k,
    oval0(0, 0, 27, 3.4, 'rgba(0,0,0,.25)') +
      path('M-13 -8V0M12 -8V0', { ink: '#b56a72', w: 7 }) +
      path('M-27 -24q-6 -1 -6 -7', { ink: '#b56a72', w: 2.4 }) +
      `<ellipse cx="0" cy="-21" rx="26" ry="17" fill="#e3a0a2" stroke="${INK}" stroke-width="2.4"/>` +
      path('M10 -35l9 -8l3 12z', { fill: '#d88b90', ink: INK, w: 2.2 }) +
      `<ellipse cx="26" cy="-19" rx="5" ry="7" fill="#f0bdbb" stroke="${INK}" stroke-width="2.2"/>` +
      path('M25 -21v3M28 -21v3M-7 -34h12', { ink: INK, w: 2.4 }) +
      dot(14, -25, 1.8, { fill: INK }) +
      path('M-17 -28q5 -5 11 -5', { ink: 'rgba(255,255,255,.6)', w: 2.6 }),
  )
const oval0 = (x: number, y: number, rx: number, ry: number, fill: string): string =>
  `<ellipse cx="${String(x)}" cy="${String(y)}" rx="${String(rx)}" ry="${String(ry)}" fill="${fill}"/>`

/** SO-24: what gets cheaper, about 60 wide, standing on y = 0. */
const WHEEL = (x: number, r = 7): string =>
  dot(x, -r, r, { fill: '#3b3550', ink: INK, w: 2 }) + dot(x, -r, r * 0.4, { fill: '#d9d3c4' })
const THINGS: Readonly<Record<Thing, string>> = {
  van:
    path('M-30 -9V-36q0 -4 4 -4H12q4 0 7 4l9 13q2 2 2 5V-9z', { fill: '#e8b04a', ink: INK }) +
    path('M8 -34h4q2 0 3 2l7 10H8z', { fill: '#cfe6ea', ink: INK, w: 2 }) +
    path('M-24 -33H2M-30 -18H30', { ink: 'rgba(255,255,255,.65)', w: 2.4 }) +
    WHEEL(-17) +
    WHEEL(17),
  bike:
    dot(-17, -12, 12, { ink: '#e7eee9', w: 3 }) +
    dot(18, -12, 12, { ink: '#e7eee9', w: 3 }) +
    path('M-17 -12L-6 -31H11L-1 -12zM-6 -31L-1 -12M11 -31L18 -12M9 -38l2 7M9 -38h7M-11 -34h10', {
      ink: '#e8b04a',
      w: 3.4,
    }),
  phone:
    box(-13, -46, 26, 46, 5, { fill: '#e8b04a', ink: INK }) +
    box(-9.5, -40, 19, 31, 2, { fill: '#cfe6ea', ink: INK, w: 1.6 }) +
    dot(0, -4.6, 1.8, { fill: INK }) +
    path('M-5 -34l8 -0M-5 -29h11', { ink: '#5c93b5', w: 2.2 }),
  boat:
    path('M-1 -14V-48l22 30H-1', { fill: PAPER, ink: INK }) +
    path('M-5 -42v24h-14z', { fill: '#f0bdbb', ink: INK, w: 2 }) +
    path('M-30 -14H30q-4 14 -13 14H-18q-9 0 -12 -14z', { fill: '#e8b04a', ink: INK }),
}
export const thing = (what: Thing, x: number, y: number, k: number): string =>
  put(x, y, k, THINGS[what])

// ── a stack ──
export interface Piece {
  /** How much of the start it is, and from where up. */
  readonly from: number
  readonly to: number
  /** `new`: what a year brought. `lost`: what a year took. `extra`: what growing the growth added (SO-10). */
  readonly kind: 'much' | 'new' | 'extra' | 'lost' | 'over'
  readonly words: string
}
const FILL = { much: MEANS.much, new: MEANS.every, extra: '#e58a6d', over: '#ffd9cf' } as const
/** The pieces of one stack, standing on `base`, with `u` to the start. Lines in it are a tenth of the start apart. `beside`: what is free to the next stack. */
export function stack(
  x: number,
  w: number,
  base: number,
  u: number,
  pieces: readonly Piece[],
  { lift = 0, beside = 0 }: { readonly lift?: number; readonly beside?: number } = {},
): string {
  let out = ''
  for (const p of pieces) {
    const [y1, y0] = [base - p.from * u, base - p.to * u]
    const h = y1 - y0
    if (h < 0.4) continue
    const up = p.kind === 'over' ? lift : 0
    const over = p.kind === 'over'
    if (p.kind === 'lost')
      out += box(x + 1, y0, w - 2, h - 1, 3, {
        fill: 'rgba(214,106,78,.22)',
        ink: '#ee9a80',
        w: 2.4,
        more: DASH,
      })
    else {
      out += box(x, y0 - up, w, h, 3, {
        fill: FILL[p.kind],
        ink: over ? '#d23b2f' : INK,
        w: over ? 2.6 : 2,
      })
      // Bills, but not through the words.
      const lines: string[] = []
      for (let k = Math.floor(p.from * 10 + 0.05) + 1; k / 10 < p.to - 0.012; k++) {
        const y = base - (k / 10) * u - up
        if (p.words && Math.abs(y - (y0 + y1) / 2 + up) < 11) continue
        lines.push(`M${f(x + 4)} ${f(y)}H${f(x + w - 4)}`)
      }
      if (lines.length && u > 34 && !over)
        out += path(lines.join(''), { ink: 'rgba(255,255,255,.26)', w: 1.4 })
    }
    if (!p.words) continue
    const inside = Math.min(
      20,
      h * 0.82,
      Math.max(
        ...[
          [LEAST, 5],
          [20, 9],
        ].map(([most = 0, by = 0]) => fitted([p.words], most, 1, w - by)),
      ),
    )
    // Where the narrowest stacks have no room for an amount it goes a little over both edges (SO-02).
    const size =
      inside >= LEAST ? inside : Math.min(LEAST, h * 0.82, fitted([p.words], 20, 1, w + beside - 3))
    if (size < LEAST - 0.05) continue
    out += text(x + w / 2, (y0 + y1) / 2 - up, size, p.words, {
      fill: over ? '#a92c22' : p.kind === 'lost' ? '#ffd3c4' : '#fff',
      ...(inside < LEAST ? { halo: p.kind === 'lost' ? DARK : FILL[p.kind] } : {}),
    })
  }
  return out
}
/** The goal, as high as it is: a dashed frame until it is played out, then only its line. */
export function frame(s: Stacks, y: number, k: number, label: string, beside: boolean): string {
  const x = s.xs.at(-1) ?? 0
  const h = s.base - y
  const inside = !beside && h > 50
  // With the amount over it there is less room for the question mark.
  const size = Math.min(40, inside ? (h - 24) * 0.8 : h * 0.6)
  return see(
    k,
    box(x, y, s.w, h, 3, { fill: 'rgba(240,178,60,.14)' }) +
      box(x, y, s.w, h, 3, { ink: BRIGHT, w: 3, more: DASH }) +
      (size > 15
        ? text(x + s.w / 2, y + (inside ? 23 + (h - 23) / 2 : h * 0.5), size, SIGN.question, {
            fill: BRIGHT,
          })
        : '') +
      (inside
        ? text(x + s.w / 2, y + 14, fitted([label], 17, 12, s.w - 6), label, { fill: BRIGHT })
        : ''),
  )
}
/** What nobody has worked out yet: open at the top, for nobody knows how high it goes. */
export function unknown(s: Stacks, k: number, high: number, seen: number): string {
  const [x, y] = [s.xs[k] ?? 0, s.base - high]
  return see(
    seen,
    path(`M${f(x)} ${f(y)}V${f(s.base)}M${f(x + s.w)} ${f(y)}V${f(s.base)}`, {
      ink: 'rgba(231,238,233,.55)',
      w: 2.4,
      more: 'stroke-dasharray="3 7"',
    }) +
      text(
        x + s.w / 2,
        s.base - high * 0.5,
        Math.max(14, Math.min(34, s.w * 0.6, high * 0.6)),
        SIGN.question,
        {
          fill: PALE,
        },
      ),
  )
}
/** An arrow from each stack to the next with the rate on it. `lit`: the one that works just now, from 0. */
export function arrows(s: Stacks, words: string, y: number, lit: number, bar: boolean): string {
  let out = ''
  for (let k = 0; k + 1 < s.xs.length; k++) {
    const on = lit - k
    const pop = on > 0 && on < 1 ? 1 + 0.16 * Math.sin(on * Math.PI) : 1
    const its = (x: number, py: number): string =>
      put(x, py, pop, pill(0, 0, words, s.rate, { fill: MEANS.every, ink: '#fff', edge: INK }))
    if (s.under !== null) {
      const [a, b] = [(s.xs[k] ?? 0) + s.w / 2 + 5, (s.xs[k + 1] ?? 0) + s.w / 2 - 5]
      out +=
        // On the year's own bar they need no arrow.
        (bar && s.year === s.under
          ? ''
          : path(`M${f(a)} ${f(s.under)}H${f(b)}M${f(b - 6)} ${f(s.under - 6)}l6 6l-6 6`, {
              ink: '#fff',
              w: 3,
            })) + its((a + b) / 2 - (bar && s.year === s.under ? 0 : 3), s.under)
      continue
    }
    const [a, b] = [(s.xs[k] ?? 0) + s.w + 9, (s.xs[k + 1] ?? 0) - 9]
    const tip = Math.min(9, (b - a) * 0.2)
    out +=
      path(
        `M${f(a)} ${f(y)}H${f(b)}M${f(b - tip)} ${f(y - tip)}L${f(b)} ${f(y)}L${f(b - tip)} ${f(y + tip)}`,
        {
          ink: '#fff',
          w: 3.8,
        },
      ) + its((a + b) / 2, y - s.rate * 0.72 - tip - 3)
  }
  return out
}
export const caption = (x: number, y: number, words: string, size: number): string =>
  text(x, y, size, words, { fill: '#fff', halo: DARK })
/** What a result says over the stacks, on a pill. */
export const note = (
  x: number,
  y: number,
  words: string,
  size: number,
  kind: 'over' | 'short' | 'right' | 'why',
): string => {
  const look = {
    over: { fill: '#ffd9cf', ink: '#a92c22', edge: '#d23b2f' },
    short: { fill: '#fff3d6', ink: '#7a4d0b', edge: '#c4861d' },
    right: { fill: GOLD, ink: INK, edge: INK },
    why: { fill: PAPER, ink: INK, edge: INK },
  }[kind]
  return pill(x, y, words, size, look)
}

// ── the slider ──
export interface Knob {
  /** Where it is drawn, in notches, and the notch it is on. */
  readonly at: number
  readonly on: number
  readonly held: boolean
  /** It still can be moved. */
  readonly live: boolean
  readonly label: boolean
}
export function slider(t: Track, r: RateRound, k: Knob): string {
  const { left, right, y, label } = t
  const x = notchX(t, r, k.at)
  const last = r.slider.notches - 1
  let out = ''
  if (k.label)
    label.rows.forEach((row, i) => {
      out += text(label.x, label.y + i * 18, 15.5, row, { at: 'start' })
    })
  out +=
    box(left - 14, y - 8, right - left + 28, 16, 8, { fill: '#e0a53a', ink: '#6d4a16', w: 2.2 }) +
    path(
      Array.from({ length: last + 1 }, (_, i) => `M${f(notchX(t, r, i))} ${f(y - 4)}v8`).join(''),
      { ink: '#6d4a16', w: 1.8 },
    ) +
    box(left - 14, y - 8, x - left + 14, 16, 8, { fill: MEANS.every, ink: INK, w: 2.2 })
  // The number it is on is always there, and those beside it that have room.
  const its = SIGN.notch(r.slider.from + k.on * r.slider.gap)
  const big = k.held && !t.tight ? 18 : t.tight ? 14.5 : 16
  const half = pillWide(its, big) / 2
  const own = Math.max(left - 14 + half, Math.min(right + 14 - half, notchX(t, r, k.on)))
  for (let i = 0; i <= last; i += t.every) {
    const words = SIGN.notch(r.slider.from + i * r.slider.gap)
    if (Math.abs(notchX(t, r, i) - own) < half + 5 + wide(words, 14) / 2) continue
    out += text(notchX(t, r, i), t.numbers, 14, words)
  }
  out += pill(own, t.numbers, its, big, { fill: MEANS.every, ink: '#fff' })
  const size = KNOB * (k.held ? 1.18 : 1)
  out +=
    dot(x + 1, y + 3, size, { fill: 'rgba(40,25,50,.3)' }) +
    dot(x, y, size, { fill: k.live ? '#fff' : '#efe9dc', ink: INK, w: 2.6 }) +
    path(`M${f(x - 4)} ${f(y - 5)}v10M${f(x + 4)} ${f(y - 5)}v10`, { ink: INK, w: 2.2 })
  return out
}

// ── the paper (SO-03) ──
export interface Sum {
  readonly percent: number
  /** How much of what it came to is seen, and how far the goal has turned to gold. */
  readonly came: number
  readonly got: number
}
interface Line {
  readonly line: Script
  /** Which of its marks have a name, and that name with its color. Those over it, and those under. */
  readonly over: readonly (readonly [mark: number, words: string, color: string])[]
  readonly under: readonly (readonly [mark: number, words: string, color: string])[]
}
function lineOf(r: RateRound, percent: number): Line {
  const it = paperOf(r, percent)
  const up = { up: [chipOf(it.exponent, 'times')] }
  const base: Chip = chipOf(it.base, 'every')
  const times = SIGN.exponent(r)
  if (it.start === null)
    return {
      line: ['(', { gap: 0.12 }, base, { gap: 0.12 }, ')', up],
      over: [[5, times, MEANS.times]],
      under: [],
    }
  return {
    line: [chipOf(it.start, 'much'), ' × ', base, up],
    over: [[3, times, MEANS.times]],
    under: [
      [0, SIGN.start, MEANS.much],
      [2, SIGN.base(r, percent) ?? '', MEANS.every],
    ],
  }
}
const NAME = 14
/** The line with its names, from x, with the middle of its letters at y. `to`: how far right a name may go. */
function named(
  l: Line,
  x: number,
  y: number,
  size: number,
  [from, to]: readonly [number, number],
): string {
  let out = script(l.line, x, y, size)
  const spot = (mark: number): readonly [x: number, up: number, down: number] => {
    const before = scriptSize(l.line.slice(0, mark), size).w
    const its = scriptSize(l.line.slice(mark, mark + 1), size)
    return [x + before + its.w / 2, its.up, its.down]
  }
  const place = (at: number, words: string): number => {
    const half = wide(words, NAME) / 2
    return Math.max(from + half, Math.min(to - half, at))
  }
  for (const [mark, words, fill] of l.over) {
    const [at, up] = spot(mark)
    out += text(place(at, words), y - up - 11, NAME, words, { fill })
  }
  for (const [mark, words, fill] of l.under) {
    const [at, , down] = spot(mark)
    out += text(place(at, words), y + down + 12, NAME, words, { fill })
  }
  return out
}
/** The longest there can be on a round's paper, wherever its knob is. */
interface Longest {
  readonly line: Script
  /** What a miss comes to, and how much room what stands beside that takes. */
  readonly came: string
  readonly unit: number
}
const known = new WeakMap<RateRound, Longest>()
/**
 * The paper is set for the longest of them all, so it keeps its size while the knob moves: one that was biggest where the number is
 * shortest would show which rate comes out even (HS-15).
 */
function longestOf(r: RateRound): Longest {
  const its = known.get(r)
  if (its) return its
  const all = Array.from({ length: r.slider.notches }, (_, i) => rateAt(r.slider, i))
  const most = <T>(of: readonly T[], w: (t: T) => number): T =>
    of.reduce((a, b) => (w(b) > w(a) ? b : a))
  const longest: Longest = {
    line: most(
      all.map((percent) => lineOf(r, percent).line),
      (line) => scriptSize(line, 20).w,
    ),
    came: most(
      all.map((percent) => onPaper(r, percent).text),
      (t) => wide(t, 20),
    ),
    unit: Math.max(...all.flatMap((percent) => SIGN.unit(r, percent)).map((t) => wide(t, UNIT))),
  }
  known.set(r, longest)
  return longest
}
/** The letters beside what a line comes to, and those under it. */
const UNIT = 15
export function paper(p: Split['paper'], r: RateRound, sum: Sum): string {
  const pad = p.w < 260 ? 9 : 16
  const inner: Rect = { x: p.x + pad, y: p.y, w: p.w - 2 * pad, h: p.h }
  const all = lineOf(r, sum.percent)
  const { goal } = paperOf(r, sum.percent)
  const came = onPaper(r, sum.percent)
  const longest = longestOf(r)
  const tail = (size: number): number => size * 1.1 + chipWide(longest.came, size)
  // In one row where that leaves it big enough, else in two.
  let size = 0
  // SO-22: at level 3 the percent of what a miss came to always has its room, so the numbers are a little smaller there.
  const third = r.level === 3
  const least = p.h < 135 ? 13 : third ? 19 : 21
  const beside = Math.max(wide('goal', UNIT) + 12, third ? longest.unit + 9 : 0)
  if (!p.tall)
    for (let s = Math.min(40, p.h * 0.23); s >= least && !size; s -= 0.5)
      if (scriptSize(longest.line, s).w + s * 0.3 + tail(s) + beside <= inner.w && p.h >= 100)
        size = s
  const one = size > 0
  const under = all.under.length > 0 ? 20 : 0
  /** From the top of the highest name to the foot of the lowest, and then the goal with the row under it. */
  const rows = (s: number) => {
    const { up, down } = scriptSize(all.line, s)
    let big = one ? s : Math.min(s + 2, 31)
    while (third && !one && big > 14 && tail(big) + beside > inner.w + 4) big -= 0.5
    return {
      head: up + 19,
      foot: one ? Math.max(down + under, s * 0.7 + 27) : down + under,
      big,
      second: one ? 0 : big * 1.34 + 26,
    }
  }
  const spare = (s: number): number => {
    const { head, foot, second } = rows(s)
    return p.h - head - foot - second
  }
  if (!one) {
    size = fitScript([longest.line], { w: inner.w }, Math.min(31, p.h * (p.tall ? 0.15 : 0.19)), 15)
    // All of it stays on its card, so on a low one it is smaller (HS-06).
    while (size > 13 && spare(size) < 15) size -= 0.5
  }
  const w = scriptSize(all.line, size).w
  const { head, foot, big, second } = rows(size)
  const gap = one ? 0 : Math.max(4, Math.min(18, spare(size) / 3))
  const y = p.y + (p.h - head - foot - second - gap) / 2 + head
  const most = scriptSize(longest.line, size).w
  const x = inner.x + (inner.w - (one ? most + size * 0.3 + tail(size) + beside : w)) / 2
  let out = card(p) + named(all, x, y, size, [inner.x, inner.x + inner.w])
  const row = one ? y : y + foot + gap + big * 0.67
  const sign = { room: big * 1.1, size: big * 1.2 }
  const from = one
    ? x + w + size * 0.3
    : inner.x + Math.max(0, (inner.w - tail(big) - longest.unit - 10) / 2)
  out += goalRow({
    x: from,
    y: row,
    right: inner.x + inner.w + 4,
    size: big,
    small: UNIT,
    sign,
    need: goal,
    got: sum.got,
    comes: sum.came > 0 ? { text: came.text, about: !came.exact, seen: sum.came } : null,
    not: false,
    says: third && sum.came <= 0 ? [] : SIGN.unit(r, sum.percent),
    look: { ...GOAL, miss: MISS },
  })
  // SO-22: at level 3 the goal's percent is under it from the start, and after a miss it goes on beside "you need".
  const whole = third ? [` = ${outcome(r, sum.percent).goal}`] : []
  const low = row + big * 0.67 + 15
  const line2 = (bits: readonly Bit[]): string =>
    rowsOf(bits, Infinity, UNIT)
      .map((it) =>
        rowAt(it, Math.min(from + sign.room, inner.x + inner.w - it.w), low, UNIT, {
          ink: GOAL.words,
          edge: INK,
        }),
      )
      .join('')
  if (whole.length > 0) out += see(1 - sum.came, line2([`${goal}${whole.join('')}`]))
  if (sum.came > 0) out += see(sum.came, line2([...needs(goal, GOAL), ...whole]))
  return out
}
export const won = (x: number, y: number): string => tick(x, y, 12)
