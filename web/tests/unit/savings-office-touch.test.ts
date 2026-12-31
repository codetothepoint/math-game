// specs/stalls/w09-savings-office.md §3, §6: at level 5 after three years the most is said over the stacks, by how much it is off
// and why. The longest of them, in every window. (A file of its own, so that neither takes long.)
import { afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { outcome } from '../../src/stalls/savings-office/compound.ts'
import { ROUNDS, rateAt, type RateRound } from '../../src/stalls/savings-office/rounds.ts'
import { SAVINGS } from '../../src/stalls/savings-office/view.ts'
import { SIGN, whyOf } from '../../src/stalls/savings-office/words.ts'
import type { Kind } from '../../src/stalls/shop/kind.ts'
import { LABEL, openShop } from '../../src/stalls/shop/shop.ts'
import type { Round } from '../../src/stalls/shop/state.ts'
import { ALL, NONE, NOTCHED } from '../culture-stand.ts'
import { faults, seen } from '../hollow-rules.ts'
import { slideTo } from '../savings-stand.ts'
import { kept, open, run, setUpHollow, tidy, wideOf } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

const part = {
  open: (box: HTMLElement, host: Parameters<typeof openShop>[1]) =>
    openShop(box, host, SAVINGS as unknown as Kind<Round>),
}
interface Said {
  readonly r: RateRound
  readonly notch: number
  readonly off: string
  readonly why: string
}
/** Every miss of three years that says both, the longest first. */
const said: readonly Said[] = ROUNDS.pool(5)
  .filter((r): r is RateRound => r.kind === 'rate' && r.times === 3)
  .flatMap((r) =>
    Array.from({ length: r.slider.notches }, (_, notch): Said | null => {
      const percent = rateAt(r.slider, notch)
      const { off, verdict } = outcome(r, percent)
      const why = whyOf(r, percent)
      if (!off || why === null) return null
      return { r, notch, why, off: verdict === 'high' ? SIGN.over(off) : SIGN.short(off) }
    }).filter((s) => s !== null),
  )
  .toSorted((a, b) => wideOf(b.off + b.why, 1) - wideOf(a.off + a.why, 1))
/** The longest of each rate. */
const longest = [20, 25, 30, 40, 50].flatMap((percent) =>
  said.filter((s) => s.r.percent === percent).slice(0, 2),
)
/** And two more that once touched: beside the last arrow's rate, and the names of four quarters. */
const others = [
  { level: 5, id: 'boat 5000 at 40 x 3, 26 by 1 x 17', notch: 4 },
  { level: 3, id: '1 at 10 x 4 in a year, 9 by 1 x 14', notch: 0 },
] as const

const played = [
  ...longest.map(({ r, notch, off, why }) => ({ r, notch, says: [off, why] })),
  ...others.map(({ level, id, notch }) => {
    const r = ROUNDS.pool(level).find((q) => q.id === id)
    if (!r) throw new Error(`no ${id}`)
    return { r, notch, says: [] }
  }),
]
it('there are twelve of them', () => {
  expect(played.length).toBe(12)
})
it.each(
  [...ALL.map((w) => [w, NONE] as const), ...NOTCHED].map(
    ([w, safe]) => [`${w.join(' by ')}${safe === NONE ? '' : ' with a notch'}`, w, safe] as const,
  ),
)('SO-10, SO-24: by how much and why both have a place of their own: %s', (at, window, safe) => {
  const bad: string[] = []
  for (const { r, notch, says } of played) {
    const g = open(part, { window, safe, calm: true, kept: kept(r.level, r.id) })
    slideTo(g, notch)
    g.press(LABEL.submit)
    run(9)
    const words = seen(g, 'art').map((s) => s.words)
    for (const t of says) if (!words.includes(t)) bad.push(`${at}, ${r.id}: no "${t}"`)
    bad.push(...faults(g, window, safe).map((f) => `${at}, ${r.id}: ${f}`))
    g.game.stop()
  }
  expect(bad).toEqual([])
})
