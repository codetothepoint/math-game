// Rope and Tailor, as every shop (specs/stalls/w04-octus-shops.md §9). Its own rules are in rope-and-tailor.test.ts.
import { afterEach, beforeEach } from 'vitest'
import { ROUNDS } from '../../src/stalls/rope-and-tailor/rounds.ts'
import { ROPE } from '../../src/stalls/rope-and-tailor/view.ts'
import * as words from '../../src/stalls/rope-and-tailor/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { setUp, tidy, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)

/** The rope on the counter to so many, by keys alone. */
function to(g: Stand, want: number): void {
  for (;;) {
    const by = want - (g.work<{ out: number }>()?.out ?? 0)
    if (!by) return
    const ten = Math.abs(by) >= 10
    g.press(new RegExp(`^${ten ? '10' : '1'} (inch|centimeter)e?s? ${by > 0 ? 'more' : 'less'}$`))
  }
}
/** A rope for everybody that fits, whatever is there of the last try. */
function play(g: Stand): void {
  const { id } = (g.state()['unfinished'] ?? {}) as { id: string }
  const job = [1, 2, 3, 4, 5].flatMap((l) => ROUNDS.pool(l as 1)).find((j) => j.id === id)!
  while (g.all(/^(Put the|Take back)/).length) g.press(/^(Put the|Take back)/)
  if (job.kind === 'roll') {
    to(g, 0)
    for (const o of job.orders) {
      to(g, o.long)
      g.press(/^Snip/)
    }
    return
  }
  let left = job.orders[0]!.long
  for (; job.kind === 'long' && left > 84; left -= 72) {
    to(g, 72)
    g.press(/^Add this pull$/)
  }
  to(g, left)
}
keepsTheRules('rope-and-tailor', ROPE, words, play, { stays: true })
