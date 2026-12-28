// The rules of the ring of pots (specs/games/w04-cogsworth.md CG-201 to CG-205).
export const SIZES = [6, 8] as const
/** The pots' numbers, once round the bed. Between each and the next is a bud, the last one's before the first pot. */
export type Ring = readonly number[]

export const isPrime = (n: number): boolean => {
  for (let d = 2; d * d <= n; d++) if (n % d === 0) return false
  return n > 1
}
/** Which buds are open: the ith is between the ith pot and the next. */
export const open = (ring: Ring): boolean[] =>
  ring.map((n, i) => isPrime(n + (ring[(i + 1) % ring.length] ?? 0)))
export const whole = (ring: Ring): boolean => open(ring).every(Boolean)
export const swap = (ring: Ring, a: number, b: number): Ring =>
  ring.map((n, i) => (i === a ? (ring[b] ?? n) : i === b ? (ring[a] ?? n) : n))

const SHUT = 3 // buds at least, when a ring is new
/** The numbers up to `size` in any order that leaves enough to do, and not the order they are in already. */
export function mixed(random: () => number, size: number, but: Ring = []): Ring {
  for (;;) {
    const ring = Array.from({ length: size }, (_, i) => i + 1)
    for (let i = size - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[ring[i], ring[j]] = [ring[j] ?? 0, ring[i] ?? 0]
    }
    if (open(ring).filter((o) => !o).length >= SHUT && ring.join() !== but.join()) return ring
  }
}
/** The ring that comes after a whole one: of the other size (CG-203). */
export const next = (random: () => number, ring: Ring): Ring =>
  mixed(random, ring.length === SIZES[0] ? SIZES[1] : SIZES[0])

/** What someone new to it finds: two are open and four are shut, and two swaps do it. */
export const NEW: Ring = [1, 4, 2, 6, 5, 3]
export const write = (ring: Ring): string => ring.join('')
export function read(text: string): Ring | null {
  const ring = [...text].map(Number)
  const size = SIZES.find((n) => n === ring.length)
  return size && ring.toSorted((a, b) => a - b).every((n, i) => n === i + 1) ? ring : null
}
