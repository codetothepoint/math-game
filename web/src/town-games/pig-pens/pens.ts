// The rules of the pig pens (specs/games/w04-fairgrounds.md FF-301 to FF-305): a ring, its pigs, and three straight ropes across it.
export type P2 = readonly [x: number, y: number]
/** The show ring: two straight sides and two half circles, so that no straight rope leaves it. */
export const RING = { w: 100, h: 56 } as const
const R = RING.h / 2
const SIDE = RING.w - RING.h
/** All the way round. */
export const ROUND = 2 * SIDE + 2 * Math.PI * R
/** A rope with a pig nearer than this lies on it. */
export const UNDER = 4.6
/** A pig that has the room stands this far from every rope, or as near to that as it can (FF-301). */
const ROOM = 7.6
/** How far from the rail it stays. */
const WALL = 7

/** Where the pigs stand, ring by ring: 4 to 7 of them (FF-303). With seven there is one way. */
export const RINGS: readonly (readonly P2[])[] = [
  [[19, 16], [85.5, 35], [61, 10.5], [46, 42.5]], // prettier-ignore
  [[54, 15.5], [13.5, 16.5], [32.5, 43.5], [69.5, 37], [82, 15]], // prettier-ignore
  [[26, 20], [90, 32], [50, 8], [70, 48], [72, 20]], // prettier-ignore
  [[16, 14], [22, 46], [64, 48], [62, 14], [86, 40], [90, 18]], // prettier-ignore
  [[46, 22], [90, 34], [70, 8], [8, 34], [58, 44], [22, 48]], // prettier-ignore
  [[20, 34], [20, 10], [40, 10], [42, 46], [46, 26], [70, 38], [86, 14]], // prettier-ignore
]
/** Where a rope's two posts are on the rail: how far round, clockwise from the top left, in the ring's own measure. */
export type Rope = readonly [a: number, b: number]
export const ROPES = 3
/** Where the ropes are when the pigs come in, ring by ring: none lies across a pig, and every post has room for its arrows. */
export const STARTS: readonly (readonly Rope[])[] = [
  [[42, 94], [152, 219], [198, 21]], // prettier-ignore
  [[93, 143], [172, 224], [199, 5]], // prettier-ignore
  [[150, 228], [55, 122], [31, 83]], // prettier-ignore
  [[173, 26], [87, 211], [2, 149]], // prettier-ignore
  [[29, 228], [53, 120], [159, 256]], // prettier-ignore
  [[41, 120], [198, 80], [100, 153]], // prettier-ignore
]
export interface Pens {
  readonly ring: number
  readonly ropes: readonly Rope[]
}
export type State = 'alone' | 'shared' | 'under'

const on = (d: number): number => ((d % ROUND) + ROUND) % ROUND
/** The place on the rail that is so far round. */
export function rail(at: number): P2 {
  let d = on(at)
  if (d < SIDE) return [R + d, 0]
  d -= SIDE
  const arc = Math.PI * R
  if (d < arc) return [R + SIDE + Math.sin(d / R) * R, R - Math.cos(d / R) * R]
  d -= arc
  if (d < SIDE) return [R + SIDE - d, RING.h]
  d -= SIDE
  return [R - Math.sin(d / R) * R, R + Math.cos(d / R) * R]
}
/** How far round the place on the rail is that is nearest to a point. */
export function nearest([x, y]: P2): number {
  const arc = Math.PI * R
  if (x > R && x < R + SIDE) return y < R ? x - R : SIDE + arc + (R + SIDE - x)
  if (x >= R + SIDE) return SIDE + Math.atan2(x - R - SIDE, R - y) * R
  return on(2 * SIDE + arc + Math.atan2(R - x, y - R) * R)
}

/** How far a point is from the line through a rope, more than nothing on one side of it and less on the other. */
export function off([a, b]: Rope, [x, y]: P2): number {
  const [p, q] = [rail(a), rail(b)]
  const [dx, dy] = [q[0] - p[0], q[1] - p[1]]
  return (dx * (y - p[1]) - dy * (x - p[0])) / (Math.hypot(dx, dy) || 1)
}
export const pigsOf = (p: Pens): readonly P2[] => RINGS[p.ring] ?? (RINGS[0] as readonly P2[])
/** Which pigs lie under a rope, which share a pen, and which have one to themselves (FF-302). */
export function states(pigs: readonly P2[], ropes: readonly Rope[]): State[] {
  const sides = pigs.map((p) => ropes.map((r) => off(r, p)))
  const pens = sides.map((s) => s.map((d) => (d > 0 ? '+' : '-')).join(''))
  return sides.map((s, i) => {
    if (s.some((d) => Math.abs(d) < UNDER)) return 'under'
    return pens.filter((p) => p === pens[i]).length > 1 ? 'shared' : 'alone'
  })
}
export const statesOf = (p: Pens): State[] => states(pigsOf(p), p.ropes)
/** The rope that is nearest to a pig: the one that lies on it, if one does. */
export const nearestRope = (p: Pens, pig: number): number => {
  const far = p.ropes.map((r) => Math.abs(off(r, pigsOf(p)[pig] ?? [0, 0])))
  return far.indexOf(Math.min(...far))
}
/** Where each pig is seen: one that isn't under a rope steps aside from those near it, and from the rail, for some room. */
export function aside(p: Pens): P2[] {
  const all = statesOf(p)
  return pigsOf(p).map((from, i) => {
    let [x, y] = from
    if (all[i] === 'under') return from
    for (let k = 0; k < 8; k++) {
      for (const r of p.ropes) {
        const d = off(r, [x, y])
        if (Math.abs(d) >= ROOM) continue
        const [a, b] = [rail(r[0]), rail(r[1])]
        const long = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
        const by = ((Math.sign(off(r, from)) * ROOM - d) / long) * 0.6
        ;[x, y] = [x - (b[1] - a[1]) * by, y + (b[0] - a[0]) * by]
      }
      const [mid, far] = [Math.max(R, Math.min(R + SIDE, x)), deep([x, y])]
      const pull = Math.min(1, (R - WALL) / (far || 1))
      ;[x, y] = [mid + (x - mid) * pull, R + (y - R) * pull]
    }
    return [x, y]
  })
}
export const alone = (p: Pens): number => statesOf(p).filter((s) => s === 'alone').length
export const isDone = (p: Pens): boolean => alone(p) === pigsOf(p).length

export const fresh = (ring: number): Pens => ({ ring, ropes: STARTS[ring] ?? [] })
export const NEW: Pens = fresh(0)
export const next = (p: Pens): Pens => fresh((p.ring + 1) % RINGS.length)
/** To a tenth, so that what is kept is what was seen. */
const tenth = (d: number): number => Math.round(on(d) * 10) / 10
/** Slides one end of a rope to a place on the rail. */
export const slide = (p: Pens, rope: number, end: 0 | 1, to: number): Pens => ({
  ...p,
  ropes: p.ropes.map((r, i): Rope => {
    if (i !== rope) return r
    return end ? [r[0], tenth(to)] : [tenth(to), r[1]]
  }),
})
/** How far a post slides by itself to show how (TG-25). */
export const NUDGE = 8
/** The post that can do that with the most room, and with no pig in the way of its rope. */
export function freest(p: Pens): { readonly rope: number; readonly end: 0 | 1 } {
  const posts = p.ropes.flat()
  let [best, most]: [{ rope: number; end: 0 | 1 }, number] = [{ rope: 0, end: 0 }, -1]
  p.ropes.forEach((r, rope) => {
    for (const end of [0, 1] as const) {
      const room = Math.min(...posts.map((d) => on(d - r[end])).filter((d) => d > 0))
      const flat = states(pigsOf(p), slide(p, rope, end, r[end] + NUDGE).ropes).includes('under')
      if (!flat && room > most) [best, most] = [{ rope, end }, room]
    }
  })
  return best
}
/** How far a point is from the middle line of the ring: on the rail, it is as far as the ring's round ends are wide. */
const deep = ([x, y]: P2): number => Math.hypot(x - Math.max(R, Math.min(R + SIDE, x)), y - R)
/** Carries a whole rope along, the way it lies, so that it goes through a point; it never leaves the ring. */
export function carry(p: Pens, rope: number, through: P2): Pens {
  const now = p.ropes[rope]
  if (!now) return p
  const [a, b] = [rail(now[0]), rail(now[1])]
  const long = Math.hypot(b[0] - a[0], b[1] - a[1])
  if (long < 1) return p
  const [ux, uy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long]
  // how far it lies from the middle of the ring, and the furthest it may
  const most = R + (Math.abs(uy) * SIDE) / 2 - 4
  const far = (through[1] - R) * ux - (through[0] - RING.w / 2) * uy
  const d = Math.max(-most, Math.min(most, far))
  const at = (t: number): P2 => [RING.w / 2 - uy * d + ux * t, R + ux * d + uy * t]
  let [from, to]: [number, number] = [-RING.w, RING.w]
  for (let i = 0; i < 60; i++) {
    const [u, v] = [from + (to - from) / 3, to - (to - from) / 3]
    if (deep(at(u)) < deep(at(v))) to = v
    else from = u
  }
  const middle = (from + to) / 2
  const end = (way: 1 | -1): number => {
    let [near, out] = [0, 2 * RING.w]
    for (let i = 0; i < 40; i++) {
      const t = (near + out) / 2
      if (deep(at(middle + t * way)) < R) near = t
      else out = t
    }
    return tenth(nearest(at(middle + near * way)))
  }
  const [first, last] = [end(-1), end(1)]
  return { ...p, ropes: p.ropes.map((r, i): Rope => (i === rope ? [first, last] : r)) }
}

/** Kept as `ring:a,b;a,b;a,b` (FF-305). */
export const write = (p: Pens): string =>
  `${String(p.ring)}:${p.ropes.map((r) => r.join()).join(';')}`
export function read(text: string): Pens | null {
  const [, n, all] = /^(\d):([\d.,;]+)$/.exec(text) ?? []
  if (!all || !RINGS[Number(n)]) return null
  const ropes = all.split(';').map((r) => r.split(',').map(Number))
  if (ropes.length !== ROPES || ropes.some((r) => r.length !== 2)) return null
  if (ropes.flat().some((d) => !(d >= 0 && d < ROUND))) return null
  return { ring: Number(n), ropes: ropes.map(([a = 0, b = 0]): Rope => [a, b]) }
}
