// The duck shuffle's rules (specs/games/w04-hearthbake.md HG-201 to HG-204), with no screen. Duck 0 is the big one, 2 the small one.

/** Every order three ducks can swim in, the first in line first. */
export const ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
] as const
export interface Ducks {
  /** The order they swim in now. */
  readonly order: number
  /** The orders seen, this one included. */
  readonly seen: readonly number[]
}
export const NEW: Ducks = { order: 0, seen: [0] }
export const hat = (d: Ducks): boolean => d.seen.length === ORDERS.length

/** They dive and come up again: in an order never seen, while there is one (HG-202). */
export function shuffle(d: Ducks, random: () => number = Math.random): Ducks {
  const all = ORDERS.map((_, i) => i).filter((i) => i !== d.order)
  const fresh = all.filter((i) => !d.seen.includes(i))
  const from = fresh.length > 0 ? fresh : all
  const order = from[Math.floor(random() * from.length)] ?? 0
  return { order, seen: d.seen.includes(order) ? d.seen : [...d.seen, order].sort() }
}

export const write = (d: Ducks): string => `${String(d.order)}:${d.seen.join('')}`
export function read(text: string): Ducks | null {
  const m = /^([0-5]):([0-5]{1,6})$/.exec(text)
  if (!m) return null
  const order = Number(m[1])
  const seen = Array.from(m[2] ?? '', Number)
  const rising = seen.every((v, i) => i === 0 || v > (seen[i - 1] ?? 9))
  return rising && seen.includes(order) ? { order, seen } : null
}
