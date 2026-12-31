// The rule of the curve (specs/stalls/w09-glass-studio.md GL-23): `100 + (500 − 100) × (3/4)^hours`, written as our calculator takes
// it, with each number in the color of what it means (HS-02).
import { MEANS } from '../shop/hollow.ts'
import { text, wide } from '../shop/pen.ts'
import { COOL, lastOf, type Gas, type Plan } from './rules.ts'
import { SIGN } from './words.ts'

/** How hot it is when the gas goes off, which is the one number of the rule that the plan sets, and the part that it keeps. */
export const ruleOf = ({ keeps }: Gas, plan: Plan): readonly [off: string, keeps: string] => [
  String(lastOf(plan).t),
  `(${keeps.join('/')})`,
]
/** Its exponent stands clearly raised, its foot over the middle of its base (HS-04). */
const RAISED = 0.78
const small = (size: number): number => Math.max(12, size * RAISED)
const bitsOf = (off: string, part: string): readonly (readonly [string, string?])[] => [
  [`${String(COOL)} + (`],
  [off, MEANS.much],
  [` − ${String(COOL)})`],
  [' × '],
  [part, MEANS.every],
]
/** Which of its bits begins the second row, where it is in two. */
const TURN = 3
/** As wide as it ever is; in two rows, the wider of them. */
export function ruleWide(size: number, rows: 1 | 2 = 1): number {
  const all = bitsOf('800', '(3/4)').map(([t]) => wide(t, size))
  const sum = (ws: readonly number[]): number => ws.reduce((a, b) => a + b, 0)
  const [front, back] = [sum(all.slice(0, TURN)), sum(all.slice(TURN))]
  const end = back + 1 + wide(SIGN.exponent, small(size))
  return rows === 1 ? front + end : Math.max(front, end - wide(' ', size))
}
/** From x on, the middle of the letters of its first row at y; the second is `down` under it. */
export function ruleArt(
  gas: Gas,
  plan: Plan,
  x: number,
  y: number,
  size: number,
  down = 0,
): string {
  let [at, mid] = [x, y]
  let out = ''
  for (const [i, [t, fill]] of bitsOf(...ruleOf(gas, plan)).entries()) {
    if (down && i === TURN) [at, mid] = [x - wide(' ', size), y + down]
    const lead = wide(t, size) - wide(t.trimStart(), size)
    out += text(at + lead, mid, size, t.trim(), { at: 'start', ...(fill ? { fill } : {}) })
    at += wide(t, size)
  }
  const s = small(size)
  return (
    out +
    text(at + 1, mid - size * 0.16 - s * 0.36, s, SIGN.exponent, {
      at: 'start',
      fill: MEANS.times,
    })
  )
}
