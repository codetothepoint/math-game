// Where everything in the harbor goes, for each shape of window (specs/stalls/w04-harbor-board.md HB-01, HB-05; PT-01). In a wide or
// square one the ships are in a row, on a tall one each is under the one before it, like steps down from the way out.
import { widthOf } from '../bakery/view/writing.js'
import type { Layout, Rect } from '../shop/kind.ts'
import { comma } from '../shop/tens.ts'
import type { Scene } from './harbor.ts'
import { squares, type Line, type Ship } from './rounds.ts'
import { bannerWide, BOW, broken, STERN, type Build } from './ships.ts'
import { inWords, SIGN } from './words.ts'

export interface Slot extends Build {
  /** The middle of its waterline. */
  readonly x: number
  readonly y: number
}
/** One square on a new ship, from the middle of that ship's waterline. */
export interface Square {
  readonly ship: number
  readonly x: number
  readonly y: number
  /** What a digit in it is worth, by its zeros. */
  readonly zeros: number
}
export interface Plan {
  readonly scene: Scene
  readonly row: boolean
  readonly slots: readonly Slot[]
  readonly squares: readonly Square[]
  /** A square, and the letters in it. */
  readonly sq: { readonly w: number; readonly h: number; readonly font: number }
  /** The numbers the ships came with. */
  readonly font: number
  readonly flag: { readonly size: number; readonly foot: number }
  readonly cans: {
    readonly x: number
    readonly y: number
    readonly pitch: number
    readonly w: number
  }
  readonly aground: { readonly x: number; readonly y: number; readonly w: number }
  /** Where the reason goes (HB-11), and the ticks before it. */
  readonly board: Rect
  readonly ticks: Rect
  readonly sign: Rect & { readonly size: number }
  /** Grace's mouth, and the bubble for what she calls. */
  readonly voice: {
    readonly x: number
    readonly y: number
    readonly k: number
    readonly bubble: Rect
  }
  readonly dp: number
  readonly k: number
}

/** How wide digits and commas are, in letters' sizes. */
export const DIGIT = 0.6
export const COMMA = 0.3
export const wideOf = (text: string, size: number): number =>
  [...text].reduce((w, c) => w + (c === ',' ? COMMA : DIGIT) * size, 0)
/** A new ship's number, a sign for each thing on its side: digits, commas and empty squares. */
export const marks = (s: Extract<Ship, { kind: 'new' }>): string => {
  const all = s.start + '?'.repeat(s.blanks)
  return all.length > 3 ? `${all.slice(0, -3)},${all.slice(-3)}` : all
}
/** How wide each of those is, for squares and letters of a size. What is painted already is written as on any other ship. */
export const markWide = (c: string, sq: number, given: number): number =>
  c === '?' ? sq * 1.07 : given * (c === ',' ? 0.46 : 0.62)

/** The scene alone, which is the same in every round. */
export function sceneOf(at: Layout): Scene & { readonly canW: number; readonly foot: number } {
  const { play, view } = at
  const { dp } = view
  const row = at.shape !== 'tall'
  const canW = Math.min(
    Math.max(64 * dp, at.shape === 'square' ? 124 : 108),
    play.w / 7.2,
    play.h * (at.shape === 'square' ? 0.22 : 0.19),
  )
  // Under the cans the keeper's words come in the middle of what is left over the buttons, so there is room to stand lower.
  // Where the shop makes way for the notepad (SH-36) there is more under them, and they stand no lower for that.
  const under = Math.min(view.bottom - play.y - play.h, at.shape === 'square' ? 236 : 256)
  const lower = Math.max(0, under / 2 - 86 * dp)
  const foot = play.y + play.h - (at.shape === 'wide' ? 4 : 14) + lower
  const quay = foot - canW * (at.shape === 'square' ? 0.66 : 0.86)
  const deep = quay - play.y
  const horizon = play.y + deep * (row ? 0.42 : 0.17)
  const water = quay - Math.max(26 * dp, deep * 0.17)
  const h = Math.min(horizon - play.y - 6, 320)
  const light = { x: play.x + h * 0.3 + (row ? 0 : 4), y: horizon + h * 0.06, h }
  const wide = Math.min(
    row ? Math.max(210 * dp, 300) : play.w * 0.8,
    play.w * 0.36 + (row ? 0 : 900),
  )
  const top = row ? water + 4 : quay - 74
  const sand = row
    ? { x: play.x + 4, y: top, w: wide, h: quay - top + 2 }
    : { x: play.x + play.w * 0.1, y: top, w: wide, h: quay - top + 2 }
  // Beside the keeper's words, over the buttons.
  const post =
    at.shape === 'square' && play.w > 700 * dp
      ? { x: play.x + play.w - 116, y: view.bottom - (view.safe.bottom + 90) * dp }
      : null
  return { horizon, quay, light, sand, post, canW, foot }
}

interface Sizes {
  readonly sw: number
  readonly sh: number
  readonly font: number
  readonly given: number
  readonly flag: number
  readonly hull: number
  readonly wide: readonly number[]
}
/** Every ship's width for squares `s` wide, with a hull no higher than `most`. */
function sizes(l: Line, s: number, most: number, dp: number, row: boolean): Sizes {
  const sh = Math.min(s * 1.46, most / 1.3)
  const font = Math.min(sh * 0.88, s * 1.3)
  // Side by side the numbers that are only read give way to the squares that are painted.
  const given = Math.max(font * (row && s < 50 * dp ? 0.76 : 0.94), 14 * dp)
  const flag = Math.max(13.4 * dp, Math.min(31, s * 0.5))
  const hull = Math.min(most, Math.max(sh * 1.3, given * 1.5))
  const wide = l.ships.map((ship) => {
    const ends = (BOW + STERN) * hull
    if (ship.kind === 'new')
      return [...marks(ship)].reduce((w, c) => w + markWide(c, s, given), 0) + s * 0.16 + ends
    if (ship.inWords) return Math.max(bannerWide(broken(inWords(ship.n)), flag) + 6, hull * 2)
    return Math.max(wideOf(comma(ship.n), given) + given * 0.42 + ends, hull * 1.6)
  })
  return { sw: s, sh, font, given, flag, hull, wide }
}

export function plan(at: Layout, l: Line): Plan {
  const { play, view, shape, corner } = at
  const { dp } = view
  const { canW, foot, ...scene } = sceneOf(at)
  const { quay, horizon, light, sand } = scene
  const row = shape !== 'tall'
  const n = l.ships.length
  const right = play.x + play.w
  const water = quay - Math.max(26 * dp, (quay - play.y) * 0.17)

  const size = Math.max(14 * dp, Math.min(22, light.h * 0.13))
  const signH = size * 1.9
  const sign = {
    x: light.x + light.h * 0.12,
    y: play.y + Math.max(signH * 0.75, horizon - play.y - light.h * 0.82),
    w: widthOf(SIGN, size, 700) + signH * 1.15,
    h: signH,
    size,
  }

  // ── the line ──
  // Beside the keeper, whose cap comes no further than this.
  const from = play.x + (shape === 'wide' ? -28 : row ? 4 : 6)
  const end = right - (row ? 20 : 6)
  const gapOf = (s: number): number => s * 0.14
  const deep = quay - 46 - horizon
  const pitch = deep / (n - 1 + 1.02)
  const above = row ? water - (sign.y + signH * 0.8) : pitch * 1.2
  const most = above / 2.08
  // On the steps, what stands on a deck ends under the number of the ship before it.
  const tops = row ? above : pitch * 1.04
  const fits = (z: Sizes): boolean =>
    row
      ? z.wide.reduce((a, b) => a + b, 0) + gapOf(z.sw) * (n - 1) <= end - from
      : Math.max(...z.wide) <= (end - from) * 0.84
  let s = Math.max(84, 54 * dp)
  let z = sizes(l, s, most, dp, row)
  while (!fits(z) && s > 12) z = sizes(l, (s -= 0.5), most, dp, row)
  const { hull } = z
  const spare = end - from - z.wide.reduce((a, b) => a + b, 0)
  const gap = Math.min(spare / Math.max(1, n - 1), z.sw * 0.8)
  let x = from + Math.min(40, (spare - gap * (n - 1)) * 0.4)
  const slots = l.ships.map((ship, i): Slot => {
    const w = z.wide[i] ?? 0
    const at = row ? x : from + ((end - w - from) * i) / Math.max(1, n - 1)
    x += w + gap
    const k = Math.min(hull / 92, (tops - hull) / 108, (w - 0.5 * hull) / 156)
    return {
      x: at + w / 2,
      y: row ? water : horizon + pitch * (1.02 + i),
      w,
      hull,
      k: ship.kind === 'given' && ship.inWords ? Math.min(1, hull / 92) : k,
    }
  })
  const list: Square[] = []
  l.ships.forEach((ship, i) => {
    if (ship.kind !== 'new') return
    const all = [...marks(ship)]
    const wide = all.reduce((w, c) => w + markWide(c, z.sw, z.given), 0)
    let sx = ((BOW - STERN) * hull) / 2 - wide / 2
    all.forEach((c, j) => {
      const w = markWide(c, z.sw, z.given)
      const zeros = all.slice(j + 1).filter((d) => d !== ',').length
      if (c === '?') list.push({ ship: i, x: sx + w / 2, y: -hull * 0.42, zeros })
      sx += w
    })
  })

  // ── the paint ──
  const room = shape === 'wide' ? corner.x - 6 - play.x : play.w
  const each = Math.min(room / squares(l), canW * 1.6)
  const cans = {
    x: play.x + (room - each * squares(l)) / 2 + each / 2,
    y: foot,
    pitch: each,
    // Bigger where there is room for it under the ships.
    w: Math.min(
      each * 0.86,
      row ? Math.max(canW, Math.min(canW * 1.25, (foot - water) * 0.72)) : canW,
    ),
  }

  // ── what comes after ──
  const low = shape === 'wide' ? Math.min(corner.y - 8, foot) : foot
  const lift = shape === 'tall' ? Math.min(hull, 140) * 2.4 : 0
  const board = row
    ? {
        x: sand.x + sand.w + 10,
        y: play.y + 4,
        w: right - 4 - sand.x - sand.w - 10,
        h: low - play.y - 4,
      }
    : { x: play.x + 4, y: light.y + 12, w: play.w - 8, h: sand.y - lift - light.y - 12 }
  const over = sign.x + sign.w + 18
  const wide = right - 2 - over
  // Over the ships, beside the sign where there is room.
  const ticks: Rect = { x: over, y: play.y + 2, w: wide, h: sign.y + signH - play.y }
  const kk = shape === 'wide' ? 3.05 : shape === 'tall' ? 2.55 : 2.9
  const l0 = view.left + view.safe.left * dp
  const feet = shape === 'wide' ? view.bottom - view.safe.bottom * dp - 8 : view.bottom + 38 * kk
  const gx = l0 + (shape === 'wide' ? 122 : shape === 'tall' ? 84 : 112)
  const bubble: Rect =
    shape === 'wide'
      ? { x: l0 + 10, y: play.y + 6, w: 246, h: 150 }
      : {
          x: gx + 60 * kk * 0.9 + 26,
          y: play.y + play.h + 6,
          w: right - (gx + 60 * kk * 0.9 + 26),
          h: view.bottom - view.safe.bottom * dp - 84 * dp - (play.y + play.h) - 6,
        }
  return {
    scene,
    row,
    slots,
    squares: list,
    sq: { w: z.sw, h: z.sh, font: z.font },
    font: z.given,
    // Under one another they leave each other's sides free.
    flag: { size: z.flag, foot: row ? 0.74 : 0.34 },
    cans,
    aground: {
      x: sand.x + sand.w * 0.5,
      y: sand.y + sand.h * 0.3,
      w: sand.w * (row ? 0.86 : 0.8),
    },
    board,
    ticks,
    sign,
    voice: { x: gx + 17 * kk, y: feet - 64 * kk, k: kk / 3.05, bubble },
    dp,
    k: Math.max(0.8, Math.min(1.3, dp / 1.2)),
  }
}
