// The rules of the dock ropes (specs/games/w04-port-ledger.md PG-101 to PG-107): a floor of numbers, and the ropes laid on it.
export const SIDE = 6
export const SLABS = SIDE * SIDE
const [LEAST, MOST] = [2, 12] // slabs to a rectangle
const [FEW, MANY] = [6, 10] // rectangles to a floor

/** A rectangle of slabs, by its first and last column and row. */
export interface Rope {
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
}
/** The number painted on each slab; 0 where there is none. */
export type Floor = readonly number[]
export interface Ropes {
  readonly floor: Floor
  readonly ropes: readonly Rope[]
}

export const wide = (r: Rope): number => r.x1 - r.x0 + 1
export const high = (r: Rope): number => r.y1 - r.y0 + 1
export const area = (r: Rope): number => wide(r) * high(r)
export const holds = (r: Rope, slab: number): boolean => {
  const [x, y] = [slab % SIDE, Math.floor(slab / SIDE)]
  return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1
}
export const cross = (a: Rope, b: Rope): boolean =>
  a.x0 <= b.x1 && b.x0 <= a.x1 && a.y0 <= b.y1 && b.y0 <= a.y1
/** The rectangle between two slabs at opposite corners. */
export const between = (a: number, b: number): Rope => {
  const [ax, bx] = [a % SIDE, b % SIDE]
  const [ay, by] = [Math.floor(a / SIDE), Math.floor(b / SIDE)]
  return { x0: Math.min(ax, bx), y0: Math.min(ay, by), x1: Math.max(ax, bx), y1: Math.max(ay, by) }
}
export const slabsOf = (r: Rope): number[] =>
  Array.from({ length: SLABS }, (_, i) => i).filter((i) => holds(r, i))
/** It holds one number, and that many slabs. */
export function right(floor: Floor, r: Rope): boolean {
  const inside = slabsOf(r)
    .map((i) => floor[i] ?? 0)
    .filter(Boolean)
  return inside.length === 1 && inside[0] === area(r)
}
export const roped = ({ floor, ropes }: Ropes): boolean =>
  ropes.reduce((n, r) => n + area(r), 0) === SLABS && ropes.every((r) => right(floor, r))
/** A new rope takes away any it would cross (PG-102). */
export const lay = (now: Ropes, rope: Rope): Ropes => ({
  ...now,
  ropes: [...now.ropes.filter((r) => !cross(r, rope)), rope],
})
export const at = (now: Ropes, slab: number): Rope | undefined =>
  now.ropes.find((r) => holds(r, slab))
export const take = (now: Ropes, rope: Rope): Ropes => ({
  ...now,
  ropes: now.ropes.filter((r) => r !== rope),
})
export const clear = (now: Ropes): Ropes => ({ ...now, ropes: [] })

/** Every way to rope a floor off, up to so many. */
export function answers(floor: Floor, most = 2): Rope[][] {
  const numbers = floor.flatMap((n, slab) => (n ? [{ n, slab }] : []))
  // the rectangles each number could be in: its size, with no other number inside
  const fits = numbers.map(({ n, slab }) => {
    const all: Rope[] = []
    for (let w = 1; w <= SIDE; w++) {
      const h = n / w
      if (!Number.isInteger(h) || h > SIDE) continue
      for (let x0 = 0; x0 + w <= SIDE; x0++)
        for (let y0 = 0; y0 + h <= SIDE; y0++) {
          const r = { x0, y0, x1: x0 + w - 1, y1: y0 + h - 1 }
          if (holds(r, slab) && right(floor, r)) all.push(r)
        }
    }
    return all
  })
  const found: Rope[][] = []
  const on: Rope[] = []
  const left = new Set(numbers.keys())
  const search = (): void => {
    if (found.length >= most) return
    if (!left.size) {
      if (on.reduce((n, r) => n + area(r), 0) === SLABS) found.push([...on])
      return
    }
    // the number with the fewest places left goes first
    let [who, few]: [number, Rope[]] = [-1, []]
    for (const i of left) {
      const open = (fits[i] ?? []).filter((r) => !on.some((o) => cross(o, r)))
      if (who < 0 || open.length < few.length) [who, few] = [i, open]
    }
    left.delete(who)
    for (const r of few) {
      on.push(r)
      search()
      on.pop()
    }
    left.add(who)
  }
  search()
  return found
}

const pick = <T>(list: readonly T[], random: () => number): T | undefined =>
  list[Math.floor(random() * list.length)]
/** A floor cut up at random, or null where that went wrong. */
function cut(random: () => number): Floor | null {
  const taken = new Set<number>()
  const floor = Array<number>(SLABS).fill(0)
  let n = 0
  for (let i = 0; i < SLABS; i++) {
    if (taken.has(i)) continue
    const [x, y] = [i % SIDE, Math.floor(i / SIDE)]
    const all: Rope[] = []
    for (let x1 = x; x1 < SIDE && !taken.has(y * SIDE + x1); x1++)
      for (let y1 = y; y1 < SIDE; y1++) {
        const r = { x0: x, y0: y, x1, y1 }
        if (area(r) >= LEAST && area(r) <= MOST) all.push(r)
      }
    const r = pick(all, random)
    if (!r || ++n > MANY) return null
    const slabs = slabsOf(r)
    for (const s of slabs) taken.add(s)
    const s = pick(slabs, random)
    if (s !== undefined) floor[s] = area(r)
  }
  return n < FEW ? null : floor
}
/** The floor anyone new finds, and what there is should chance ever let us down. */
const FIRST: Floor = [
  ...[2, 0, 0, 0, 0, 12],
  ...[0, 0, 6, 0, 0, 0],
  ...[2, 2, 0, 0, 0, 0],
  ...[0, 0, 0, 0, 0, 0],
  ...[0, 4, 0, 0, 0, 0],
  ...[0, 2, 0, 0, 0, 6],
]
/** A floor with one answer, and not this one again (PG-101, PG-105). */
export function paint(random: () => number, not: Floor = []): Floor {
  for (let i = 0; i < 4000; i++) {
    const floor = cut(random)
    if (floor && floor.join() !== not.join() && answers(floor).length === 1) return floor
  }
  return FIRST
}
export const NEW: Ropes = { floor: FIRST, ropes: [] }

export const write = ({ floor, ropes }: Ropes): string =>
  JSON.stringify({ v: 1, floor, ropes: ropes.map((r) => [r.x0, r.y0, r.x1, r.y1]) })
export function read(text: string): Ropes | null {
  try {
    const was = JSON.parse(text) as { v?: unknown; floor?: unknown; ropes?: unknown }
    if (was.v !== 1 || !Array.isArray(was.floor) || !Array.isArray(was.ropes)) return null
    const floor = was.floor as unknown[]
    if (floor.length !== SLABS || !floor.every((n) => Number.isInteger(n) && Number(n) >= 0))
      return null
    if (answers(floor as number[]).length !== 1) return null
    const ropes: Rope[] = []
    for (const r of was.ropes as unknown[]) {
      if (!Array.isArray(r) || r.length !== 4) return null
      if (!r.every((v) => Number.isInteger(v) && Number(v) >= 0 && Number(v) < SIDE)) return null
      const [x0, y0, x1, y1] = r as [number, number, number, number]
      const rope = { x0, y0, x1, y1 }
      if (x1 < x0 || y1 < y0 || ropes.some((o) => cross(o, rope))) return null
      ropes.push(rope)
    }
    return { floor: floor as number[], ropes }
  } catch {
    return null
  }
}
