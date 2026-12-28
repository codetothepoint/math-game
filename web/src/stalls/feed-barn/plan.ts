// Where everything in Feed Barn goes in a window (specs/stalls/w04-feed-barn.md FE-01 to FE-03): one row for each animal, its half
// door, what hangs over its trough and the trough, all of them starting on one line; and the piles in front.
import { lerp } from '../../town-games/stage.ts'
import type { Layout, Rect } from '../shop/kind.ts'
import { HIGH } from './animals.ts'
import { ASK, boardSize, mathWide, slipWide, tagWide, type Lettering } from './barn.ts'
import { BOARD, LEGS } from './hay.ts'
import { mathOf, shown, wanted, wayTo, type Dinner } from './rounds.ts'
import { signSays, type Says } from './words.ts'

export interface Hung {
  /** By its place among the round's signs. */
  readonly sign: number
  readonly says: Says
  readonly at: Rect
}
export interface Row {
  readonly top: number
  readonly h: number
  readonly door: Rect
  /** How high the half door is. */
  readonly half: number
  /** Where the animal stands, and how big. */
  readonly head: { readonly x: number; readonly y: number; readonly k: number }
  readonly signs: readonly Hung[]
  /** The number that was given, what the player made, or the reason's math. */
  readonly tag: Rect
  /** The hay lies on this. */
  readonly y: number
}
export interface Plan {
  readonly dp: number
  readonly shape: Layout['shape']
  readonly rows: readonly Row[]
  readonly how: Lettering
  /** The size of a number on a tag. */
  readonly num: number
  readonly bale: { readonly w: number; readonly h: number }
  /** Where every trough starts, and how long it is. */
  readonly x: number
  readonly long: number
  /** Room under the row of the one that is explained, for what the player put there. */
  readonly extra: number
  /** The two piles, and the size of a bale there. */
  readonly piles: readonly [big: Rect, one: Rect]
  readonly heap: { readonly w: number; readonly h: number }
  readonly play: Rect
}

/** `after`: it stands beside its trough's tag, and makes room as that gets wider. */
type Hanging = Hung & Rect & { readonly after: boolean }
/** What stands on a trough's tag, on its way from one thing to the next (`t` from 0 to 1). '' is nothing yet. */
export interface Tag {
  readonly from: string
  readonly to: string
  readonly t: number
}
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
/** Between what hangs over a trough and the hay in it, and under its legs. */
const [GAP, LOW] = [7, 6]
/** What hangs over a trough, in as many lines as it needs. */
interface Head {
  readonly h: number
  readonly signs: readonly Hanging[]
  readonly tag: Rect
}
const says = (d: Dinner, i: number): Says => {
  const s = d.signs[i]
  if (!s) throw new Error('no such sign')
  return signSays(d, s)
}
/** The longest thing that may stand on the tag: a sum of the player's, or the reason. */
const LONGEST = ['24 + 16 =', '40'] as const
const numSize = (how: Lettering): number => how.size * 1.36
function hang(d: Dinner, i: number, wide: number, how: Lettering): Head {
  const num = numSize(how)
  const given = d.eaters[i]?.given === true
  const text = String(d.eaters[i]?.n ?? 0)
  const things: { w: number; h: number; sign: number }[] = d.signs
    .map((s, k) => ({ ...boardSize(says(d, k), how), sign: k, on: s.on }))
    .filter((s) => s.on === i)
  const tag = {
    w: given ? tagWide(text, num) : mathWide(LONGEST, num),
    h: num * 1.3 + 4,
    sign: -1,
  }
  // It comes first, so that it and the sign read as one: how many there are, and what that is.
  things.unshift(tag)
  const gap = how.size * 0.8
  const lines: { h: number; of: { x: number; it: (typeof things)[number] }[] }[] = []
  let x = Infinity
  for (const it of things) {
    if (x + it.w > wide) {
      lines.push({ h: 0, of: [] })
      x = 0
    }
    const line = lines.at(-1)
    if (!line) continue
    line.of.push({ x, it })
    line.h = Math.max(line.h, it.h)
    x += it.w + gap
  }
  let y = 0
  const signs: Hanging[] = []
  let at: Rect = { x: 0, y: 0, w: 0, h: 0 }
  for (const line of lines) {
    const after = line.of.some(({ it }) => it.sign < 0)
    for (const { x, it } of line.of) {
      const r = { x, y: y + (line.h - it.h) / 2, w: it.w, h: it.h }
      if (it.sign < 0) at = r
      else signs.push({ ...r, sign: it.sign, says: says(d, it.sign), at: r, after })
    }
    y += line.h + 9
  }
  return { h: y - 9, signs, tag: at }
}

/** Which row is where from the top. In the reason the one that is explained comes right under the one it is measured against. */
export function order(d: Dinner, why: boolean, got: readonly number[]): number[] {
  const all = d.eaters.map((_, i) => i)
  if (!why) return all
  const hero = shown(d, got)
  const { from } = wayTo(d, hero)
  const rest = all.filter((i) => i !== hero)
  rest.splice(rest.indexOf(from) + 1, 0, hero)
  return rest
}

/**
 * The biggest letters for which everything that hangs over the troughs fits, in so much room for all of them. `beside`: only with
 * every sign beside its trough's tag, so that no row looks different from the next.
 */
function fit(
  d: Dinner,
  wide: number,
  high: number,
  least: number,
  most: number,
  beside: boolean,
): Fit {
  const need = (all: readonly Head[]): number => all.reduce((sum, a) => sum + a.h, 0)
  let best: (Fit & { fits: boolean; narrow: boolean }) | null = null
  for (let step = Math.max(least, most); !best?.fits; step -= 0.5) {
    const size = Math.max(least, step)
    for (const two of [false, true]) {
      const how = { size, two }
      const heads = d.eaters.map((_, i) => hang(d, i, wide, how))
      const narrow = heads.every((a) => a.signs.every((s) => s.x + s.w <= wide))
      const inRow = !beside || heads.every((a) => a.signs.every((s) => s.after))
      const fits = narrow && inRow && need(heads) <= high
      if (
        !best ||
        (fits && !best.fits) ||
        (narrow && (!best.narrow || need(heads) < need(best.heads) - 1))
      )
        best = { how, heads, fits, narrow }
    }
    if (size === least) break
  }
  if (beside && !best?.fits) return fit(d, wide, high, least, most, false)
  return best ?? { how: { size: least, two: true }, heads: [] }
}
interface Fit {
  readonly how: Lettering
  readonly heads: readonly Head[]
}
/** Worked out once for a window and a round: a result asks for it in every frame. */
const known = new WeakMap<Layout, { d: Dinner; fit: Fit }>()
function fitted(at: Layout, d: Dinner, wide: number, high: number): Fit {
  const had = known.get(at)
  if (had?.d === d) return had.fit
  const most = at.shape === 'wide' ? 28 : 32
  const it = fit(d, wide, high, 13.2 * at.view.dp, most, at.shape !== 'tall')
  known.set(at, { d, fit: it })
  return it
}

export function plan(
  at: Layout,
  d: Dinner,
  got: readonly number[],
  why = 0,
  tags: readonly Tag[] = [],
): Plan {
  const { play, corner, shape, view } = at
  const { dp } = view
  const count = d.eaters.length
  const wideOne = shape === 'wide'
  const band = wideOne ? corner.h - 12 : shape === 'tall' ? 142 : 124
  const area: Rect = { x: play.x, y: play.y + 4, w: play.w, h: play.h - band - 8 }
  const upright = shape === 'tall'
  const doorW = upright ? 138 : wideOne ? 142 : 144
  // In an upright window a trough runs under its door, all the way across.
  const x = area.x + (upright ? 18 : doorW + 30)
  const width = area.x + area.w - 16 - x
  const headX = area.x + doorW + (upright ? 26 : 30)
  const headW = area.x + area.w - 6 - headX

  const biggest = clamp((area.h / count) * 0.27, 30, 56)
  const w = Math.min(width / d.room, biggest)
  const h = Math.min(w > 22 ? w : upright ? Math.min(28, w * 2.6) : Math.min(24, w * 1.9), biggest)
  const under = h + BOARD + LEGS
  // The one that is explained has the player's own hay under what it should have been.
  const hero = shown(d, got)
  const short = got.length > 0 && !wanted(d).every((i, k) => got[k] === d.eaters[i]?.n)
  const extra = short ? Math.max(h + 5, 13.2 * dp * 1.2) : 0

  const { how, heads } = fitted(at, d, headW, area.h - (GAP + under + LOW) * count)

  const base = (i: number): number => (heads[i]?.h ?? 0) + GAP + under + LOW
  /** Tops and heights, for the rows as they stand and as they stand in the reason. */
  const lay = (over: boolean): { top: number; h: number; extra: number }[] => {
    const e = (i: number): number => (over && i === hero ? extra : 0)
    // The piles have gone by then: there is a little more room, down to the buttons.
    const room = area.h + (over ? (wideOne ? 14 : 80) : 0)
    const spare = room - d.eaters.reduce((sum, _, i) => sum + base(i) + e(i), 0)
    const each = clamp(spare / count, -6, upright ? 170 : 130)
    let y = area.y + Math.max(0, spare - each * count) / 2
    const out: { top: number; h: number; extra: number }[] = []
    for (const i of order(d, over, got)) {
      const high = base(i) + e(i) + each
      out[i] = { top: y, h: high, extra: e(i) }
      y += high
    }
    return out
  }
  const [from, to] = [lay(false), why > 0 ? lay(true) : null]
  const num = numSize(how)
  /** How wide what stands on a trough's tag is just now. */
  const tagNow = (i: number): number => {
    const e = d.eaters[i]
    if (e?.given) return tagWide(String(e.n), num)
    const { from, to, t } = tags[wanted(d).indexOf(i)] ?? { from: '', to: '', t: 1 }
    const wide = (text: string): number => (text ? slipWide(text, num) : tagWide(ASK, num))
    const own = lerp(wide(from), wide(to), t)
    return i === hero && why > 0 ? lerp(own, mathWide(mathOf(d, i), num), why) : own
  }
  const rows = d.eaters.map((e, i): Row => {
    const [a, b] = [from[i], to?.[i]]
    if (!a) throw new Error('no such row')
    const mix = (k: 'top' | 'h' | 'extra'): number => lerp(a[k], b?.[k] ?? a[k], why)
    const [top, high] = [mix('top'), mix('h')]
    const y = top + high - LEGS - BOARD - 4
    const head = heads[i]
    const hang = y - mix('extra') - h - GAP - (head?.h ?? 0)
    // It stands at the foot of its row, and is no taller than a door is.
    const space = upright ? high - under - 14 - mix('extra') : high - 8
    const doorH = Math.min(space, doorW * 1.42)
    const half = clamp(doorH * 0.27, Math.min(40, doorH * 0.36), 52)
    const door = { x: area.x + 8, y: top + 4 + space - doorH, w: doorW, h: doorH }
    const move = (r: Rect): Rect => ({ x: headX + r.x, y: hang + r.y, w: r.w, h: r.h })
    const slack = (head?.tag.w ?? 0) - tagNow(i)
    const k = Math.min(1.16, (doorH - half + 10) / HIGH[e.who], (doorW - 6) / 140)
    return {
      top,
      h: high,
      door,
      half,
      head: { x: door.x + doorW / 2 - 4 * k, y: door.y + doorH - half + 3, k },
      signs: (head?.signs ?? []).map((s) => ({
        sign: s.sign,
        says: s.says,
        at: move(s.after ? { ...s.at, x: s.at.x - slack } : s.at),
      })),
      tag: move(head?.tag ?? { x: 0, y: 0, w: 0, h: 0 }),
      y,
    }
  })

  // ── the piles ──
  const floor = play.y + play.h - (wideOne ? 6 : 10)
  const across = (wideOne ? corner.x - 20 : play.x + play.w) - play.x
  const many = d.many
  const tall = band - 24
  const layers = many === 10 ? 3 : 2
  const size = Math.min(tall / layers, (across - 150) / (many + 3), 46)
  const heap = { w: size, h: many === 10 ? Math.min(tall / 3, size * 1.5) : size }
  const [bigW, oneW] = [Math.max(48 * dp, heap.w * many), Math.max(52 * dp, heap.w * 2.4)]
  const gap = Math.min(110, Math.max(46, (across - bigW - oneW) * 0.24))
  const start = play.x + (across - bigW - oneW - gap) / 2
  const pileY = floor - tall - 10
  return {
    dp,
    shape,
    rows,
    how,
    num,
    bale: { w, h },
    x,
    long: w * d.room,
    extra,
    piles: [
      { x: start, y: pileY, w: bigW, h: tall + 10 },
      { x: start + bigW + gap, y: pileY, w: oneW, h: tall + 10 },
    ],
    heap,
    play,
  }
}
