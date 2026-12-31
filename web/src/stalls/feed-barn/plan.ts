// Where everything in Feed Barn goes in a window (specs/stalls/w04-feed-barn.md FE-01 to FE-03): one row for each animal, its half
// door, what hangs over its trough and the trough, all of them starting on one line; and the row of bundles in front.
import { lerp } from '../../town-games/stage.ts'
import type { Layout, Rect } from '../shop/kind.ts'
import { HIGH } from './animals.ts'
import { ASK, boardSize, mathWide, missWide, tagWide, type Lettering } from './barn.ts'
import { BOARD, LEGS } from './hay.ts'
import { bundlesOf, came, mathOf, shown, wanted, wayTo, type Dinner } from './rounds.ts'
import { NAME, signSays, type Says } from './words.ts'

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
/** One of the bundles to serve with (FE-03). */
export interface Bundle {
  /** How many bales it has. */
  readonly n: number
  /** As much of it as a finger may touch. */
  readonly at: Rect
  /** The middle of what it stands on. */
  readonly x: number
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
  /** The bundles, from the smallest; the size of a bale in them, and of the number on their tags. */
  readonly bundles: readonly Bundle[]
  readonly heap: number
  readonly label: number
  /** The middle of their row, or of the upper one: between two of them, so that whatever comes from it picks out neither. */
  readonly middle: { readonly x: number; readonly y: number }
  /** What each row of them stands on. */
  readonly shelves: readonly { readonly x: number; readonly y: number; readonly w: number }[]
  readonly play: Rect
}

/** How the bales of a bundle lie on each other, from the bottom: never higher than two, so that all are counted at a glance. */
export const stack = (n: number): readonly number[] =>
  n === 1 ? [1] : n === 2 ? [2] : [Math.ceil(n / 2), Math.floor(n / 2)]
const across = (n: number): number => stack(n)[0] ?? 1
/** Under a bundle its tag hangs over the shelf's front, as far down as this, by the size of its number. */
const TAG = 1.14
/** How wide a bundle is to a finger at least, the room between two, and beside a stack that is as wide as its touch. */
interface Room {
  readonly least: number
  readonly apart: number
  readonly beside: number
}
const ROOM: Room = { least: 52, apart: 8, beside: 8 }
/** All in one row on a short phone held upright, where two would leave the troughs no room. */
const TIGHT: Room = { least: 48, apart: 4, beside: 3 }
/** In a window that is low and narrow at once no way gives them all of that: there they lie closer (FE-03). */
const CLOSE: Room = { least: 34, apart: 3, beside: 2 }
/** Between two rows of them, for the straw that sticks out; and how far George's hat comes up in an upright window (FE-09). */
const [ROWS, HAT] = [12, 48]

interface Lying {
  readonly lines: readonly (readonly number[])[]
  /** The size of a bale. */
  readonly s: number
  readonly room: Room
}
/** The biggest bales with which all bundles lie in one row, or in two where one would be too tight (FE-03). */
function lying(
  d: Dinner,
  wide: number,
  high: number,
  dp: number,
  label: number,
  little: boolean,
): Lying {
  const all = bundlesOf(d)
  const half = Math.ceil(all.length / 2)
  const way = (room: Room, ...lines: (readonly number[])[]): Lying => {
    const each = (high - ROWS * dp * (lines.length - 1)) / lines.length
    let s = Math.min(30 * dp, 50, (each - label * TAG - 8) / 2)
    while (s > 0 && lines.some((line) => widths(line, s, dp, room).all > wide)) s -= 0.5
    return { lines, s, room }
  }
  if (little) return way(TIGHT, all)
  const one = way(ROOM, all)
  const two = way(ROOM, all.slice(0, half), all.slice(half))
  const best = two.s > one.s * 1.15 ? two : one
  return best.s < 10 * dp ? way(CLOSE, all) : best
}
/** How wide each bundle's touch is, and all of them with the least room between them. */
function widths(
  line: readonly number[],
  s: number,
  dp: number,
  { least, apart, beside }: Room,
): { each: number[]; all: number } {
  const each = line.map((n) => Math.max(least * dp, across(n) * s + beside * dp))
  return { each, all: each.reduce((a, b) => a + b, 0) + apart * dp * (line.length - 1) }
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
/** FE-11: what is said beside the count of one that didn't come out and isn't the one explained; '' if it did. */
export const missOf = (d: Dinner, i: number, got: number): string =>
  ({ just: '', short: NAME.few, over: NAME.many })[came(got, d.eaters[i]?.n ?? 0)]
export const missSize = (how: Lettering, dp: number): number => Math.max(13.2 * dp, how.size * 0.86)
export const missGap = (how: Lettering): number => how.size * 0.4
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
 * every sign beside its trough's tag, so that no row looks different from the next. `face`: every row is at least so high there,
 * if there is room.
 */
function fit(
  d: Dinner,
  wide: number,
  high: number,
  least: number,
  most: number,
  beside: boolean,
  face: number,
): Fit {
  const need = (all: readonly Head[]): number =>
    all.reduce((sum, a) => sum + Math.max(a.h, face), 0)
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
        best = { how, heads, face, fits, narrow }
    }
    if (size === least) break
  }
  if (face > 0 && !best?.fits)
    return fit(d, wide, high, least, most, beside, face > 40 ? face * 0.85 : 0)
  if (beside && !best?.fits) return fit(d, wide, high, least, most, false, face)
  return best ?? { how: { size: least, two: true }, heads: [], face }
}
interface Fit {
  readonly how: Lettering
  readonly heads: readonly Head[]
  readonly face: number
}
/** Worked out once for a window and a round: a result asks for it in every frame. */
const known = new WeakMap<Layout, { d: Dinner; fit: Fit }>()
function fitted(at: Layout, d: Dinner, wide: number, high: number, face: number): Fit {
  const had = known.get(at)
  if (had?.d === d) return had.fit
  const most = at.shape === 'wide' ? 28 : 32
  const it = fit(d, wide, high, 13.2 * at.view.dp, most, at.shape !== 'tall', face)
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
  const label = (wideOne ? 21 : 22) * dp
  const little = shape === 'tall' && d.tens && play.h < 840
  // Six bundles don't fit side by side on a phone held upright: two rows of them get more room, and the troughs less.
  const band = wideOne
    ? Math.max(corner.h - 12, Math.min(132, play.h * 0.2))
    : shape === 'tall'
      ? Math.min(d.tens && !little ? 330 : 214, play.h * 0.4)
      : 150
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

  // Upright, a door stands over its trough, and needs room for a face also where only a number hangs there.
  const least = upright ? Math.min(104, play.h * 0.11) : 0
  const { how, heads, face } = fitted(at, d, headW, area.h - (GAP + under + LOW) * count, least)

  const base = (i: number): number => Math.max(heads[i]?.h ?? 0, face) + GAP + under + LOW
  /** Tops and heights, for the rows as they stand and as they stand in the reason. */
  const lay = (over: boolean): { top: number; h: number; extra: number }[] => {
    const e = (i: number): number => (over && i === hero ? extra : 0)
    // The bundles have gone by then: there is a little more room, down to the buttons.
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
    const wide = (text: string): number => tagWide(text || ASK, num)
    const own = lerp(wide(from), wide(to), t)
    if (why <= 0) return own
    if (i === hero) return lerp(own, mathWide(mathOf(d, i), num), why)
    const said = missOf(d, i, got[wanted(d).indexOf(i)] ?? 0)
    return said ? own + why * (missGap(how) + missWide(said, missSize(how, dp))) : own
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

  // ── the bundles ──
  const floor = play.y + play.h + (wideOne ? 6 * dp : shape === 'tall' ? -HAT : -10)
  const width2 = (wideOne ? corner.x - 14 * dp : play.x + play.w) - play.x
  const ground = floor - (area.y + area.h + (wideOne ? 2 : 10))
  const { lines, s, room } = lying(d, width2, ground, dp, label, little)
  const between = (ground + ROWS * dp) / lines.length
  const shelves: { x: number; y: number; w: number }[] = []
  const bundles = lines.flatMap((line, j): Bundle[] => {
    const { each: wides, all } = widths(line, s, dp, room)
    const more = Math.min(26 * dp, (width2 - all) / (line.length + 1))
    const gap = room.apart * dp + more
    const full = all + more * (line.length - 1)
    const bottom = floor - (lines.length - 1 - j) * between
    const y = bottom - label * TAG
    const h = Math.max(48 * dp, bottom - y + 2 * s + 4)
    let x = play.x + (width2 - full) / 2
    shelves.push({ x: x - 6, y, w: full + 12 })
    return line.map((n, i) => {
      const w = wides[i] ?? 0
      const at = { x, y: bottom - h, w, h }
      x += w + gap
      return { n, at, x: at.x + w / 2, y }
    })
  })
  const upper = bundles.slice(0, lines[0]?.length)
  const mid = (shelves[0]?.x ?? 0) + (shelves[0]?.w ?? 0) / 2
  const gaps = upper.slice(1).map((b, i) => {
    const before = upper[i]?.at ?? b.at
    return (before.x + before.w + b.at.x) / 2
  })
  const middle = {
    x: gaps.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a), Infinity),
    y: (shelves[0]?.y ?? 0) - 6,
  }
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
    bundles,
    middle,
    heap: s,
    label,
    shelves,
    play,
  }
}
