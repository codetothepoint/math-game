// Cake tower's rules (specs/games/w04-hearthbake.md HG-1201 to HG-1205), with no screen: the Tower of Hanoi on three stands.

export const STANDS = 3
export const FEWEST = 3
export const MOST = 5

export interface Cake {
  /** The stand each layer is on, from the smallest layer to the biggest. */
  readonly on: readonly number[]
  /** The stand the whole cake started from. */
  readonly from: number
}

export const NEW: Cake = { on: [0, 0, 0], from: 0 }

/** The layer on top of a stand, or null where the stand is empty. */
export function top(cake: Cake, stand: number): number | null {
  const i = cake.on.indexOf(stand)
  return i < 0 ? null : i
}

/** HG-1203: never a big layer on a small one. */
export function fits(cake: Cake, from: number, to: number): boolean {
  const layer = top(cake, from)
  const under = top(cake, to)
  return layer !== null && from !== to && (under === null || under > layer)
}

export function move(cake: Cake, from: number, to: number): Cake {
  if (!fits(cake, from, to)) return cake
  const layer = top(cake, from)
  return { ...cake, on: cake.on.map((s, i) => (i === layer ? to : s)) }
}

/** HG-1202: every layer on one stand, and not the one it started from. */
export function finished(cake: Cake): boolean {
  const [stand] = cake.on
  return stand !== undefined && stand !== cake.from && cake.on.every((s) => s === stand)
}

/** HG-1201: the next cake stands where this one was finished: one more layer, and after five, three again. */
export function next(cake: Cake): Cake {
  const stand = cake.on[0] ?? 0
  const layers = cake.on.length >= MOST ? FEWEST : cake.on.length + 1
  return { on: Array.from({ length: layers }, () => stand), from: stand }
}

export function write(cake: Cake): string {
  return JSON.stringify({ v: 1, ...cake })
}
export function read(text: string): Cake | null {
  try {
    const o = JSON.parse(text) as { v?: unknown; on?: unknown; from?: unknown } | null
    const stand = (s: unknown): s is number =>
      typeof s === 'number' && Number.isInteger(s) && s >= 0 && s < STANDS
    if (o?.v !== 1 || !Array.isArray(o.on) || !stand(o.from)) return null
    const on: unknown[] = o.on
    if (on.length < FEWEST || on.length > MOST || !on.every(stand)) return null
    const cake = { on, from: o.from }
    return finished(cake) ? next(cake) : cake
  } catch {
    return null
  }
}
