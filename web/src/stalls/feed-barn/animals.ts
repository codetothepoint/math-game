// Who eats in Feed Barn (specs/stalls/w04-feed-barn.md FE-01, FE-16).
import { cow, donkey, horse, ox } from './big.ts'
import { put, type Animal, type Face } from './face.ts'
import { goat, pig, sheep } from './small.ts'

const DRAW: Readonly<Record<Animal, (f: Face, body?: boolean) => string>> = {
  goat,
  sheep,
  pig,
  donkey,
  horse,
  cow,
  ox,
}
/** The smallest first. */
export const SMALL: readonly Animal[] = ['goat', 'sheep', 'pig', 'donkey']
export const BIG: readonly Animal[] = ['horse', 'cow', 'ox']
/** Its head and neck, 0, 0 where it comes over its half door, and so many units high at `k` 1. */
export const HIGH: Readonly<Record<Animal, number>> = {
  goat: 158,
  sheep: 128,
  pig: 138,
  donkey: 190,
  horse: 160,
  cow: 142,
  ox: 150,
}
export const animal = (who: Animal, f: Face = {}): string => DRAW[who](f)
/** Only its head, its middle at x, y and about `size` high: on a sign, a strap or a door. */
export const head = (who: Animal, x: number, y: number, size: number, f: Face = {}): string => {
  const [mid, high] = MIDDLE[who]
  const k = size / high
  return put(x - mid[0] * k, y - mid[1] * k, DRAW[who](f, false), ` scale(${k.toFixed(3)})`)
}
const MIDDLE: Readonly<Record<Animal, readonly [readonly [number, number], number]>> = {
  goat: [[0, -78], 150],
  sheep: [[4, -76], 118],
  pig: [[3, -80], 118],
  donkey: [[6, -98], 168],
  horse: [[4, -90], 160],
  cow: [[4, -74], 136],
  ox: [[4, -82], 144],
}
