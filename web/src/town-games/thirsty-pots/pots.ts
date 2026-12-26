// The thirsty pots' rules (specs/games/w04-hearthbake.md HG-1401 to HG-1406), with no screen.

export type Two = readonly [number, number]
/** A pot to fill: the sizes of the two jugs, and how many cups fill it to its line. */
export interface Pot {
  readonly jugs: Two
  readonly line: number
}
export interface Pots extends Pot {
  /** The cups in each jug, and in the pot. */
  readonly water: Two
  readonly pot: number
  /** Which plant is in the pot, and which stand on the shelf, the newest last. */
  readonly plant: number
  readonly shelf: readonly number[]
  /** How many of the first three have bloomed. */
  readonly first: number
}
export type Place = 'barrel' | 'drain' | 'jug' | 'pot'

export const PLANTS = 6
export const SHELF = 5
/** At most this many moves from two empty jugs (HG-1404). */
export const MOST = 7
const PAIRS: readonly Two[] = [
  [3, 5],
  [2, 5],
  [3, 4],
  [4, 7],
]
export const FIRST: readonly Pot[] = [3, 2, 4].map((line) => ({ jugs: [3, 5], line }))

/** What a jug can do: fill at the barrel, empty down the drain, pour into the other jug, or into the pot. */
export function pour(p: Pot, water: Two, pot: number, jug: 0 | 1, to: Place): [Two, number] {
  const other = jug === 0 ? 1 : 0
  const [mine, its] = [water[jug], water[other]]
  const both = (a: number, b: number): Two => (jug === 0 ? [a, b] : [b, a])
  switch (to) {
    case 'barrel':
      return [both(p.jugs[jug], its), pot]
    case 'drain':
      return [both(0, its), pot]
    case 'jug': {
      const some = Math.min(mine, p.jugs[other] - its)
      return [both(mine - some, its + some), pot]
    }
    case 'pot':
      // over the line the plant sneezes it all out again (HG-1403)
      return [both(0, its), pot + mine > p.line ? 0 : pot + mine]
  }
}

/** The fewest moves to the line from here; null where there is no way. */
export function fewest(p: Pot, water: Two = [0, 0], pot = 0): number | null {
  const key = (w: Two, n: number): string => `${w.join()},${String(n)}`
  const seen = new Set([key(water, pot)])
  let now: [Two, number][] = [[water, pot]]
  for (let moves = 0; now.length; moves++) {
    if (now.some(([, n]) => n === p.line)) return moves
    const next: [Two, number][] = []
    for (const [w, n] of now)
      for (const jug of [0, 1] as const)
        for (const to of ['barrel', 'drain', 'jug', 'pot'] as const) {
          const after = pour(p, w, n, jug, to)
          if (seen.has(key(...after))) continue
          seen.add(key(...after))
          next.push(after)
        }
    now = next
  }
  return null
}

/** Every pot there is (HG-1404): a line no higher than both jugs together, no more than seven moves away. */
export const ALL: readonly Pot[] = PAIRS.flatMap((jugs) =>
  Array.from({ length: jugs[0] + jugs[1] }, (_, i) => ({ jugs, line: i + 1 })),
).filter((p) => (fewest(p) ?? Infinity) <= MOST)

const same = (a: Pot, b: Pot): boolean => a.line === b.line && a.jugs.join() === b.jugs.join()
const some = <T>(all: readonly T[], random: () => number): T =>
  all[Math.min(all.length - 1, Math.floor(random() * all.length))] as T

const START = FIRST[0] as Pot
export const NEW: Pots = { ...START, water: [0, 0], pot: 0, plant: 0, shelf: [], first: 0 }

/** The pot after one that has bloomed, which is on the shelf now. */
export function after(p: Pots, random: () => number = Math.random): Pots {
  const first = Math.min(FIRST.length, p.first + 1)
  const pot =
    FIRST[first] ??
    some(
      ALL.filter((q) => !same(p, q)),
      random,
    )
  const shelf = [...p.shelf, p.plant].slice(-SHELF)
  // one that isn't on the shelf, so every plant blooms before any comes back
  const plants = Array.from({ length: PLANTS }, (_, i) => i).filter((i) => !shelf.includes(i))
  return {
    ...pot,
    water: [0, 0],
    pot: 0,
    plant: some(plants, random),
    shelf,
    first,
  }
}

/** One move, and what came of it. */
export function move(
  p: Pots,
  jug: 0 | 1,
  to: Place,
): { readonly pots: Pots; readonly came: 'nothing' | 'poured' | 'bloom' | 'sneeze' } {
  const [water, pot] = pour(p, p.water, p.pot, jug, to)
  const pots = { ...p, water, pot }
  if (water.join() === p.water.join()) return { pots, came: 'nothing' }
  if (pot === p.line) return { pots, came: 'bloom' }
  return { pots, came: to === 'pot' && pot === 0 ? 'sneeze' : 'poured' }
}

export const write = (p: Pots): string => JSON.stringify({ v: 1, ...p })
export function read(text: string): Pots | null {
  try {
    const o = JSON.parse(text) as Record<string, unknown> | null
    const whole = (x: unknown, from: number, to: number): x is number =>
      Number.isInteger(x) && (x as number) >= from && (x as number) <= to
    if (o?.v !== 1 || !Array.isArray(o.jugs) || !Array.isArray(o.water)) return null
    const pot = ALL.find((p) => p.line === o.line && p.jugs.join() === String(o.jugs))
    const water = o.water as unknown[]
    if (!pot || water.length !== 2 || !water.every((w, i) => whole(w, 0, pot.jugs[i as 0 | 1])))
      return null
    if (!whole(o.pot, 0, pot.line - 1) || !whole(o.plant, 0, PLANTS - 1) || !whole(o.first, 0, 3))
      return null
    const shelf = o.shelf
    if (!Array.isArray(shelf) || shelf.length > SHELF) return null
    if (!shelf.every((s) => whole(s, 0, PLANTS - 1))) return null
    if (new Set([...shelf, o.plant]).size !== shelf.length + 1) return null
    return {
      ...pot,
      water: water as unknown as Two,
      pot: o.pot,
      plant: o.plant,
      shelf: shelf as number[],
      first: o.first,
    }
  } catch {
    return null
  }
}
