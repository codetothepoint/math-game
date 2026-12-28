// A way's rule as people write it (specs/stalls/w09-rumor-mill.md RM-01).
import { chipOf, type Means } from '../shop/hollow.ts'
import type { Mark, Script } from '../shop/script.ts'
import type { Way } from './reach.ts'
import { ruleOf } from './words.ts'

/** `people = 10 × 2^days`, each number in the color of what it is (HS-02). */
export function ruleScript(way: Way): Script {
  const means: Readonly<Record<string, Means>> = { start: 'much', every: 'every', days: 'times' }
  return ruleOf(way).map((p, i): Mark => {
    const it: Mark = p.means
      ? chipOf(p.text, means[p.means] ?? 'much')
      : i
        ? ` ${p.text} `
        : `${p.text} `
    return p.up ? { up: [it] } : it
  })
}

/** In one row; with "people =" over the rest, in a narrow card; or only what comes after the equals sign, beside the card's name. */
export type RuleHow = 'one' | 'two' | 'short'
export function rowsOfRule(way: Way, how: RuleHow): readonly Script[] {
  const line = ruleScript(way)
  const rest = line.slice(1)
  return how === 'one' ? [line] : how === 'two' ? [line.slice(0, 1), rest] : [['= ', ...rest]]
}
