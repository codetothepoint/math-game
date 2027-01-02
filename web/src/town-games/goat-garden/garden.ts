// The rules of Goat in the garden (specs/games/w04-fairgrounds.md FF-901 to FF-907): a lawn in squares a foot wide, a peg on a corner
// of them, and a goat on a lead of so many feet. It reaches whatever is no further from the peg than the lead is long.
import { LAWNS } from './lawns.ts'

export { LAWNS }
export type P2 = readonly [x: number, y: number]
/** How many squares it is across, and down. */
export const SIZE = { w: 10, h: 6 } as const
export const LEADS = { least: 1, most: 6 } as const
export interface Lawn {
  readonly weeds: readonly P2[]
  readonly roses: readonly P2[]
  /** Where the peg is at first, and how long the lead. */
  readonly peg: P2
  readonly lead: number
}
export interface Garden {
  readonly lawn: number
  readonly peg: P2
  readonly lead: number
  /** The goat has had every weed, and no rose. */
  readonly fed: boolean
}

export const lawnOf = (g: Garden): Lawn => LAWNS[g.lawn] ?? (LAWNS[0] as Lawn)
export const fresh = (lawn: number): Garden => {
  const { peg, lead } = LAWNS[lawn] ?? (LAWNS[0] as Lawn)
  return { lawn, peg, lead, fed: false }
}
export const NEW = fresh(0)
export const next = (g: Garden): Garden => fresh((g.lawn + 1) % LAWNS.length)

/** FF-904: just as far as the lead is long is in reach. All are whole numbers, so nothing is rounded. */
export const within = ([x, y]: P2, [u, v]: P2, lead: number): boolean =>
  (x - u) ** 2 + (y - v) ** 2 <= lead ** 2
export interface Reach {
  readonly weeds: readonly boolean[]
  readonly roses: readonly boolean[]
}
export const reach = (lawn: Lawn, peg: P2, lead: number): Reach => ({
  weeds: lawn.weeds.map((p) => within(p, peg, lead)),
  roses: lawn.roses.map((p) => within(p, peg, lead)),
})
export const reachOf = (g: Garden): Reach => reach(lawnOf(g), g.peg, g.lead)
export type Meal = 'all' | 'rose' | 'left'
/** FF-903: what comes of letting it graze. */
export function meal({ weeds, roses }: Reach): Meal {
  if (roses.includes(true)) return 'rose'
  return weeds.every(Boolean) ? 'all' : 'left'
}

const same = (a: P2, b: P2): boolean => a[0] === b[0] && a[1] === b[1]
/** Whether the peg can go on a corner: on the lawn, and where nothing grows. */
export const free = (lawn: Lawn, [x, y]: P2): boolean =>
  x >= 0 && y >= 0 && x <= SIZE.w && y <= SIZE.h && ![...lawn.weeds, ...lawn.roses].some((p) => same(p, [x, y])) // prettier-ignore
/** The free corner that is nearest to a place, on the lawn or off it. */
export function corner(lawn: Lawn, [x, y]: P2): P2 {
  let [best, least]: [P2, number] = [[0, 0], Infinity]
  for (let u = 0; u <= SIZE.w; u++)
    for (let v = 0; v <= SIZE.h; v++) {
      const far = (u - x) ** 2 + (v - y) ** 2
      if (far < least && free(lawn, [u, v])) [best, least] = [[u, v], far]
    }
  return best
}
export const put = (g: Garden, to: P2): Garden =>
  g.fed || same(g.peg, to) || !free(lawnOf(g), to) ? g : { ...g, peg: to }
/** One corner on, that way, or past whatever grows there. */
export function push(g: Garden, [dx, dy]: P2): Garden {
  let to: P2 = [g.peg[0] + dx, g.peg[1] + dy]
  while (to[0] >= 0 && to[1] >= 0 && to[0] <= SIZE.w && to[1] <= SIZE.h) {
    if (free(lawnOf(g), to)) return put(g, to)
    to = [to[0] + dx, to[1] + dy]
  }
  return g
}
export const lengthen = (g: Garden, by: number): Garden => {
  const lead = Math.max(LEADS.least, Math.min(LEADS.most, g.lead + by))
  return g.fed || lead === g.lead ? g : { ...g, lead }
}
/** It grazes: every weed and no rose, and it is fed. */
export const graze = (g: Garden): Garden => (meal(reachOf(g)) === 'all' ? { ...g, fed: true } : g)

/** Kept as `lawn:x,y:lead`, with a ! once it is fed (FF-907). */
export const write = (g: Garden): string =>
  `${String(g.lawn)}:${g.peg.join()}:${String(g.lead)}${g.fed ? '!' : ''}`
export function read(text: string): Garden | null {
  const [, lawn, x, y, lead, fed] = /^(\d):(\d{1,2}),(\d):(\d)(!?)$/.exec(text) ?? []
  const on = LAWNS[Number(lawn)]
  const g: Garden = { lawn: Number(lawn), peg: [Number(x), Number(y)], lead: Number(lead), fed: fed === '!' } // prettier-ignore
  if (!on || !free(on, g.peg) || g.lead < LEADS.least || g.lead > LEADS.most) return null
  return g.fed && meal(reachOf(g)) !== 'all' ? null : g
}
