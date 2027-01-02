// The rules of Goat in the garden (specs/games/w04-fairgrounds.md FF-901 to FF-907): a lawn in squares a foot wide, with weeds
// and roses in the middle of some, a post on a corner of them, and a goat on a leash of so many feet. It reaches whatever is no further
// from the post than the leash is long.
import { LAWNS } from './lawns.ts'

export { LAWNS }
export type P2 = readonly [x: number, y: number]
/** How many squares it is across, and down. */
export const SIZE = { w: 10, h: 6 } as const
export const LEASH = { least: 1, most: 6 } as const
export interface Lawn {
  readonly weeds: readonly P2[]
  readonly roses: readonly P2[]
  /** Where the post is at first, and how long the leash. */
  readonly post: P2
  readonly leash: number
}
export interface Garden {
  readonly lawn: number
  readonly post: P2
  readonly leash: number
  /** The goat has had every weed, and no rose. */
  readonly fed: boolean
}

export const lawnOf = (g: Garden): Lawn => LAWNS[g.lawn] ?? (LAWNS[0] as Lawn)
export const fresh = (lawn: number): Garden => {
  const { post, leash } = LAWNS[lawn] ?? (LAWNS[0] as Lawn)
  return { lawn, post, leash, fed: false }
}
export const NEW = fresh(0)
export const next = (g: Garden): Garden => fresh((g.lawn + 1) % LAWNS.length)

/** FF-904: what grows is in the middle of a square, so it is never just as far from a corner as a leash is long. */
export const within = ([x, y]: P2, [u, v]: P2, leash: number): boolean =>
  (x - u) ** 2 + (y - v) ** 2 < leash ** 2
/** How much room a plant takes each way from its middle, in feet, with the line of dots and a little grass beside it. */
export const ROOM = 0.36
/** FF-904: where a plant is drawn: where it grows, or, if the line would go through it, leaning to the side of it that it is on. */
export function leaning(p: P2, post: P2, leash: number): P2 {
  const far = Math.hypot(p[0] - post[0], p[1] - post[1])
  const to = far < leash ? Math.min(far, leash - ROOM) : Math.max(far, leash + ROOM)
  return [post[0] + ((p[0] - post[0]) * to) / far, post[1] + ((p[1] - post[1]) * to) / far]
}
export interface Reach {
  readonly weeds: readonly boolean[]
  readonly roses: readonly boolean[]
}
export const reach = (lawn: Lawn, post: P2, leash: number): Reach => ({
  weeds: lawn.weeds.map((p) => within(p, post, leash)),
  roses: lawn.roses.map((p) => within(p, post, leash)),
})
export const reachOf = (g: Garden): Reach => reach(lawnOf(g), g.post, g.leash)
export type Meal = 'all' | 'rose' | 'left'
/** FF-903: what comes of letting it graze. */
export function meal({ weeds, roses }: Reach): Meal {
  if (roses.includes(true)) return 'rose'
  return weeds.every(Boolean) ? 'all' : 'left'
}

const same = (a: P2, b: P2): boolean => a[0] === b[0] && a[1] === b[1]
/** Whether the post can go there: on a corner of the lawn's squares. Nothing grows on any. */
export const isCorner = ([x, y]: P2): boolean =>
  Number.isInteger(x) && Number.isInteger(y) && x >= 0 && y >= 0 && x <= SIZE.w && y <= SIZE.h
/** The corner that is nearest to a place, on the lawn or off it. */
export const corner = ([x, y]: P2): P2 => [
  Math.max(0, Math.min(SIZE.w, Math.round(x))),
  Math.max(0, Math.min(SIZE.h, Math.round(y))),
]
export const put = (g: Garden, to: P2): Garden =>
  g.fed || same(g.post, to) || !isCorner(to) ? g : { ...g, post: to }
/** One corner on, that way. */
export const push = (g: Garden, [dx, dy]: P2): Garden => put(g, [g.post[0] + dx, g.post[1] + dy])
export const lengthen = (g: Garden, by: number): Garden => {
  const leash = Math.max(LEASH.least, Math.min(LEASH.most, g.leash + by))
  return g.fed || leash === g.leash ? g : { ...g, leash }
}
/** It grazes: every weed and no rose, and it is fed. */
export const graze = (g: Garden): Garden => (meal(reachOf(g)) === 'all' ? { ...g, fed: true } : g)

/** Kept as `lawn:x,y:leash`, with a ! once it is fed (FF-907). */
export const write = (g: Garden): string =>
  `${String(g.lawn)}:${g.post.join()}:${String(g.leash)}${g.fed ? '!' : ''}`
export function read(text: string): Garden | null {
  const [, lawn, x, y, leash, fed] = /^(\d):(\d{1,2}),(\d):(\d)(!?)$/.exec(text) ?? []
  const on = LAWNS[Number(lawn)]
  const g: Garden = { lawn: Number(lawn), post: [Number(x), Number(y)], leash: Number(leash), fed: fed === '!' } // prettier-ignore
  if (!on || !isCorner(g.post) || g.leash < LEASH.least || g.leash > LEASH.most) return null
  return g.fed && meal(reachOf(g)) !== 'all' ? null : g
}
