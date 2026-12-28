// The cogs of specs/stalls/w04-clock-tower.md CL-03: as many teeth as it moves the hand, each big enough to count, and the arms
// of CL-17. A cog has its middle on 0, 0 and is `r` to the tips of its teeth.
import { INK, oval, path } from '../../town-games/draw.ts'
import { sign } from '../shop/look.ts'
import type { Cog } from './rounds.ts'
import { label } from './words.ts'

const n = (v: number): string => String(Math.round(v * 100) / 100)
export interface Metal {
  readonly body: string
  readonly dark: string
  readonly light: string
}
export const BRASS: Metal = { body: '#f0b93c', dark: '#b97a14', light: '#ffe08a' }
export const COPPER: Metal = { body: '#e8875a', dark: '#a84c26', light: '#ffbe9a' }
export const STEEL: Metal = { body: '#9fb4c8', dark: '#5d748b', light: '#d8e5f0' }
export const GREEN: Metal = { body: '#4fae93', dark: '#256b57', light: '#9fe0cb' }
export const VIOLET: Metal = { body: '#a184dd', dark: '#64479f', light: '#d5c4fa' }
export const RED: Metal = { body: '#e4573d', dark: '#a8341f', light: '#ffa48c' }
export const BLUE: Metal = { body: '#4b8fdc', dark: '#2a62a6', light: '#a9d0fb' }
const METALS = [BRASS, COPPER, GREEN, STEEL] as const
/** What runs by itself while the player looks for something else (CL-18): it isn't theirs to touch. */
export const DULL: Metal = { body: '#aab2c0', dark: '#747e8e', light: '#d6dbe4' }
/** The same number of teeth is always the same metal. */
export const metalOf = (c: Cog): Metal =>
  c.by === 'times' ? VIOLET : (METALS[c.n % METALS.length] ?? BRASS)

/** The outline of a cog with `teeth` teeth. One tooth is straight up when it hasn't turned. */
export function teethPath(teeth: number, r: number, tall: number): string {
  const root = r - tall
  // A tooth is about as wide as it is tall, and never more than half of its share of the way round.
  const half = Math.min((Math.PI / teeth) * 0.5, (tall * 0.62) / root)
  let d = ''
  const at = (a: number, q: number): string => `${n(Math.sin(a) * q)} ${n(-Math.cos(a) * q)}`
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2
    d += `${i ? `A${n(root)} ${n(root)} 0 0 1 ` : 'M'}${at(a - half * 1.12, root)}`
    d += `L${at(a - half * 0.78, r)}A${n(r)} ${n(r)} 0 0 1 ${at(a + half * 0.78, r)}L${at(a + half * 1.12, root)}`
  }
  return `${d}A${n(root)} ${n(root)} 0 ${teeth === 1 ? '1' : '0'} 1 ${at(-half * 1.12, root)}Z`
}
/** Where a cog's teeth start, for one that is `r` over all. */
const tallOf = (r: number): number => r * 0.25

/** What turns of a cog on its own: `turn` in whole turns. */
export function wheel(teeth: number, r: number, m: Metal, turn = 0, w = 4): string {
  const tall = tallOf(r)
  const face = r - tall
  return (
    `<g transform="rotate(${n(turn * 360)})">` +
    path(teethPath(teeth, r, tall), { fill: m.body, w: w * 1.1 }) +
    '</g>' +
    oval(0, 0, face * 0.86, face * 0.86, { fill: m.dark, w: 0 }) +
    oval(0, 0, face * 0.78, face * 0.78, { fill: '#fffaf0', ink: m.dark, w: w * 0.6 }) +
    path(
      `M${n(-face * 0.56)} ${n(-face * 0.36)}A${n(face * 0.66)} ${n(face * 0.66)} 0 0 1 ${n(-face * 0.1)} ${n(-face * 0.65)}`,
      {
        ink: '#fff',
        w,
      },
    )
  )
}
/** CL-17: a round plate with as many arms as it multiplies by. The first stays at the top, and the others open from it. */
export function arms(many: number, r: number, open = 1, w = 4): string {
  const m = VIOLET
  const disc = r * 0.68
  let s = ''
  for (let i = many - 1; i >= 0; i--) {
    const a = i * 58 * open
    s +=
      `<g transform="rotate(${n(a)})">` +
      path(`M${n(-r * 0.15)} 0V${n(-r * 0.78)}L0 ${n(-r)}L${n(r * 0.15)} ${n(-r * 0.78)}V0Z`, {
        fill: i ? m.light : m.body,
        w: w * 0.9,
      }) +
      '</g>'
  }
  return (
    s +
    oval(0, 0, disc, disc, { fill: m.body, w: w * 1.1 }) +
    oval(0, 0, disc * 0.82, disc * 0.82, { fill: '#fffaf0', ink: m.dark, w: w * 0.6 })
  )
}
/** A cog or the arms, with its number on it. `turn` runs over whole turns; the number stays upright. */
export function cog(c: Cog, r: number, turn = 0, metal = metalOf(c)): string {
  const w = Math.max(2.6, r * 0.062)
  const text = label(c)
  const size = r * (text.length > 2 ? 0.5 : 0.6)
  return c.by === 'add'
    ? wheel(c.n, r, metal, turn, w) + sign(0, 0, text, size, INK)
    : arms(c.n, r, 1 - Math.sin(Math.PI * (turn % 1)) * 0.8, w) + sign(0, 0, text, size * 0.98, INK)
}
