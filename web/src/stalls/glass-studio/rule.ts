// The rule of the curve (specs/stalls/w09-glass-studio.md GL-23): `100 + 400 × (3/4)^hours`, written as our calculator takes it, with
// each number in the color of what it means (HS-02).
import { MEANS } from '../shop/hollow.ts'
import { text, wide } from '../shop/pen.ts'
import { COOL, lastOf, type Gas, type Plan } from './rules.ts'
import { SIGN } from './words.ts'

/** What of the glass's heat is over 100° when the gas goes off: the one number of the rule that the player's plan sets. */
export const overOf = (plan: Plan): number => lastOf(plan).t - COOL
export const ruleOf = ({ keeps }: Gas, plan: Plan): readonly [over: string, keeps: string] => [
  String(overOf(plan)),
  `(${keeps.join('/')})`,
]
/** Its exponent stands clearly raised, its foot over the middle of its base (HS-04). */
const RAISED = 0.78
const small = (size: number): number => Math.max(12, size * RAISED)
const bitsOf = (over: string, part: string): readonly (readonly [string, string?])[] => [
  [`${String(COOL)} + `],
  [over, MEANS.much],
  [' × '],
  [part, MEANS.every],
]
/** As wide as it ever is; in two rows, the wider of them. */
export function ruleWide(size: number, rows: 1 | 2 = 1): number {
  const [a = 0, b = 0, c = 0, d = 0] = bitsOf('800', '(3/4)').map(([t]) => wide(t, size))
  const [front, back] = [a + b + c, d + 1 + wide(SIGN.exponent, small(size))]
  return rows === 1 ? front + back : Math.max(front, back)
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
  for (const [t, fill] of bitsOf(...ruleOf(gas, plan))) {
    if (down && fill === MEANS.every) [at, mid] = [x, y + down]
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
