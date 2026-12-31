// Science Fair's ribbons (specs/stalls/w04-science-fair.md SN-04): a rosette with two tails, on its cushion under a card that says who
// it is for.
import { box, oval, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { at, card, DARK, GLOW, n, rows, sizeIn, slotBox, slotSays, TEAMS, words } from './pen.ts'
import { right, type Prize, type Sum } from './plan.ts'
import type { Fair } from './rounds.ts'
import { SIGN } from './words.ts'
import type { Slot } from './work.ts'

const HUE = {
  blue: ['#3d86d6', '#74b0ee', '#123f76'],
  red: ['#e2513f', '#f5897b', '#7c170c'],
  gold: ['#f2b52a', '#ffd970', '#7a4a00'],
} as const
export type Hue = keyof typeof HUE
export const hueOf = (f: Fair, r: number): Hue =>
  f.level === 5 ? 'gold' : r === 0 ? 'blue' : 'red'
const NUMBER: Readonly<Record<Hue, string>> = { blue: '1', red: '2', gold: '1' }

/** About 40 wide and 62 high, the middle of its rosette at 0, 0. */
export function rosette(hue: Hue, tails = true): string {
  const [fill, light, ink] = HUE[hue]
  const petals = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2
    return oval(Math.cos(a) * 15, Math.sin(a) * 15, 5.6, 5.6, { fill, ink, w: 2.4 })
  }).join('')
  return (
    (tails
      ? path('M-3 8L-13 40L-6 36L-1 43L6 12Z', { fill: light, ink, w: 2.8 }) +
        path('M3 8L13 40L6 36L1 43L-6 12Z', { fill, ink, w: 2.8 })
      : '') +
    petals +
    oval(0, 0, 15.5, 15.5, { fill, w: 0 }) +
    oval(0, 0, 11, 11, { fill: '#fffdf4', ink, w: 2.6 }) +
    `<text x="0" y="5.4" font-size="15" text-anchor="middle" fill="${ink}">${NUMBER[hue]}</text>`
  )
}
/** A small one, where a line of the ledger or a letter has it. */
export const badge = (x: number, y: number, hue: Hue, k = 0.5): string => at(x, y, rosette(hue), k)
/** Its rosette alone, where there is no room for the tails: at the end of a line of the ledger. */
export const button = (x: number, y: number, hue: Hue, k = 0.46): string =>
  at(x, y, rosette(hue, false), k)
/** Where that is: at the corner of its line or of its slot, or in a low one at its end. */
export const buttonAt = (line: Rect): { readonly x: number; readonly y: number } =>
  line.h < 38
    ? { x: line.x + line.w - 9, y: line.y + line.h / 2 }
    : { x: line.x + line.w - (line.w < 120 ? 7 : 1), y: line.y + line.h * 0.16 }
const cushion = (x: number, y: number, k: number): string =>
  at(
    x,
    y,
    path('M-27 26Q-31 16 -26 7Q0 13 26 7Q31 16 27 26Q31 34 27 42Q0 37 -27 42Q-31 34 -27 26Z', {
      fill: '#b45a9c',
      ink: '#5a1f4b',
      w: 3,
    }) + path('M-18 15Q0 19 18 15', { ink: '#d98cc6', w: 3 }),
    k,
  )

/** While a ribbon can't be given yet it is under a glass cover, as big as its cushion. */
const COVER =
  path('M-29 41V-4A29 23 0 0 1 29 -4V41Z', {
    fill: 'rgba(190,224,246,.08)',
    ink: '#5b7f98',
    w: 3,
  }) +
  path('M-21 28V-3Q-20 -14 -10 -19', { ink: '#fff', w: 4.6 }) +
  box(-33, 39, 66, 7, 3.5, { fill: '#8a5426', ink: '#4a2810', w: 2.6 })

export interface PrizeLook {
  readonly hue: Hue
  /** What it is, and who it is for. */
  readonly words: readonly [string, string]
  /** Every line is written, so it can be given. */
  readonly lit: boolean
  /** It has gone to somebody, or is in hand. */
  readonly gone: boolean
  /** Tapped, and waiting for who gets it. */
  readonly picked: boolean
  /** 0 to 1, over and over, while it waits to be given. */
  readonly pulse: number
}
export function prizeCard({ all, card: whole, at: p, k }: Prize, look: PrizeLook): string {
  const { hue, words: said, lit, gone, picked, pulse } = look
  const [, , ink] = HUE[hue]
  const [name, who] = said
  const glows = lit && !gone
  const upright = Math.abs(p.x - all.x - all.w / 2) < 1
  const size = Math.max(14, Math.min(all.w > 200 ? 19 : upright ? 15.5 : 17, all.h * 0.2))
  // The words are at the right of the ribbon, or under it.
  const x = upright ? all.x + all.w / 2 : (p.x + 33 * k + right(all)) / 2
  const w = upright ? all.w - 12 : 2 * Math.abs(x - p.x) - 66 * k - 12
  const top = p.y + 46 * k
  // The name of the ribbon has a row of its own.
  const set = (size: number): { readonly svg: string; readonly high: number } => {
    const lead = 1.12 * size
    const under = rows(x, 0, w, size, who, ink, 1.12)
    const high = under.high + lead
    const mid = upright ? (top + all.y + all.h - 4) / 2 : all.y + all.h / 2
    const from = mid - high / 2
    return {
      high,
      svg:
        rows(x, from + lead / 2, w + 12, size, name, ink).svg +
        rows(x, from + lead + under.high / 2, w, size, who, ink, 1.12).svg,
    }
  }
  const room = upright ? all.y + all.h - top : all.h - 4
  const least = set(14)
  // Bigger where that takes no more rows.
  const text =
    [size, size - 1]
      .map((s) => ({ s, ...set(s) }))
      .find((q) => q.high <= room && q.high / q.s < least.high / 14 + 0.01) ?? least
  const [fill, edge] = picked ? ['#fff0b0', '#d58a00'] : ['#fffdf4', '#8a5426']
  // Two on one card: the first one brings it, and a line parts them.
  const first = all.x === whole.x && all.y === whole.y
  const paper =
    whole === all
      ? card(all, fill, edge)
      : (first
          ? card(whole)
          : path(
              all.y > whole.y
                ? `M${n(all.x + 8)} ${n(all.y)}h${n(all.w - 16)}`
                : `M${n(all.x - 4)} ${n(all.y + 8)}v${n(all.h - 16)}`,
              { ink: '#d9c3a2', w: 2.4 },
            )) + (picked ? box(all.x + 3, all.y + 3, all.w - 6, all.h - 6, 9, { fill, w: 0 }) : '')
  return (
    (glows
      ? box(
          all.x - 4,
          all.y - 4 + (first ? 0 : 6),
          all.w + 8,
          all.h + (whole === all ? 8 : 2),
          15,
          {
            fill: GLOW,
            w: 0,
            more: `opacity="${(0.45 + pulse * 0.5).toFixed(2)}"`,
          },
        )
      : '') +
    paper +
    cushion(p.x, p.y, k * 0.96) +
    (gone
      ? `<g opacity=".2">${at(p.x, p.y, rosette(hue), k)}</g>`
      : at(p.x, p.y, rosette(hue), k * (glows ? 1 + pulse * 0.06 : lit ? 1 : 0.94)) +
        (lit ? '' : at(p.x, p.y, COVER, k))) +
    text.svg
  )
}

/** SN-17: by how much it was won. */
export function wonCard({ all, slot }: Sum, s: Slot | null, lit: boolean): string {
  const [won, inch, over] = SIGN.won
  const mid = slot.y + slot.h / 2
  // The words go round the slot as they would be said.
  const size = 18
  const low = slot.y + slot.h
  return (
    card(all, lit ? '#fff6d4' : '#fffdf4', lit ? '#d58a00' : '#8a5426') +
    words(slot.x - 12, mid, size, won, DARK, 'end') +
    slotBox(slot, lit) +
    slotSays(slot.x + slot.w / 2, mid, s, sizeIn(slot.h, 26)) +
    words(slot.x + slot.w + 12, mid, size, inch) +
    words(all.x + all.w / 2, (low + all.y + all.h) / 2 - 3, size, over, DARK, 'middle')
  )
}
/** SN-18: how tall a team is in all, and who is in it. */
export function teamCard(
  { all, slot }: Sum,
  team: 0 | 1,
  who: string,
  s: Slot | null,
  lit: boolean,
  hot: boolean,
): string {
  const { fill, ink, deep } = TEAMS[team]
  // All in one row where there is room for that.
  const row = all.w > 300
  const mid = all.y + all.h / 2
  return (
    (hot ? box(all.x - 5, all.y - 5, all.w + 10, all.h + 10, 16, { fill: GLOW, w: 0 }) : '') +
    card(all, fill, lit ? '#d58a00' : deep) +
    (row
      ? words(all.x + 11, mid, 15, `${SIGN.team[team]} ${who}`, ink)
      : words(all.x + 10, mid - 9.4, 15, SIGN.team[team], ink) +
        words(all.x + 10, mid + 9.4, 15, who, ink)) +
    slotBox(slot, lit) +
    slotSays(slot.x + slot.w / 2, mid, s, sizeIn(slot.h, 22)) +
    (row
      ? words(slot.x + slot.w + 9, mid, 15, SIGN.all, ink)
      : words(slot.x + slot.w + 8, mid - 8.8, 14.5, 'inches', ink) +
        words(slot.x + slot.w + 8, mid + 8.8, 14.5, 'in all', ink))
  )
}
