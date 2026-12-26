// Shared by the stalls (specs/stalls/w04-bakery.md BK-23): draws use an injectable random source so tests are
// repeatable. A source returns a number in [0, 1), like Math.random.

export type RandomSource = () => number

/** A uniform index in [0, n). */
export function pickIndex(random: RandomSource, n: number): number {
  if (n <= 0) throw new Error('nothing to pick from')
  const r = random()
  const i = Math.floor(r * n)
  return Math.min(Math.max(i, 0), n - 1)
}

export function pick<T>(random: RandomSource, items: readonly T[]): T {
  const item = items[pickIndex(random, items.length)]
  if (item === undefined) throw new Error('nothing to pick from')
  return item
}

/** A small seeded source (mulberry32), for tests and repeatable builder sessions. */
export function seededRandom(seed: number): RandomSource {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
