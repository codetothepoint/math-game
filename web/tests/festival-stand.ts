// Festival Planner's stall, open at a round, for the tests of how it looks.
import { jobOf, type Job, type Work } from '../src/stalls/festival-planner/job.ts'
import { ROUNDS } from '../src/stalls/festival-planner/rounds.ts'
import { FESTIVAL } from '../src/stalls/festival-planner/view.ts'
import type { Level } from '../src/stalls/shop/climb.ts'
import type { Kind, Layout } from '../src/stalls/shop/kind.ts'
import { openShop } from '../src/stalls/shop/shop.ts'
import type { Round } from '../src/stalls/shop/state.ts'
import { kept, open, run, WINDOWS as FIVE, type Stand } from './shop-stand.ts'

export const WINDOWS = [...Object.values(FIVE), [1000, 900], [900, 1000]] as const
export type Size = readonly [number, number]
let at: () => Layout
/** Where the frame has everything in the one that is open. */
export const layout = (): Layout => at()
const SPIED: Kind<Job> = {
  ...FESTIVAL,
  make(shop) {
    at = () => shop.at()
    return FESTIVAL.make(shop)
  },
}
export const stand = (level: Level, window: Size, id: string, work: Work | null = null): Stand =>
  open(
    { open: (box, host) => openShop(box, host, SPIED as unknown as Kind<Round>) },
    {
      window,
      world: 4,
      calm: true,
      kept: kept(level, id, work ? { work, begun: true } : {}),
    },
  )
/** What a sleeping goat breathes out is no word. */
export const asleep = (a: string): boolean => a === 'z'
export const toEnd = (g: Stand): void => {
  g.press('Submit')
  run(0.7)
  g.tap([g.root.host.clientWidth / 2 || 200, 200])
  run(0.2)
  // What was there before Submit is put away, not taken off.
  for (const gone of g.root.querySelectorAll('[style*="display: none"]')) gone.remove()
}
/** The first round of a level, and one of every kind of board, of break and of thing between that it has. */
export const some = (level: Level): Job[] => {
  const kinds = new Map<string, Job>()
  for (const j of [jobOf(ROUNDS.fixed[level]), ...ROUNDS.pool(level)]) {
    const key = [j.kind, j.between, j.pin?.at, j.tickets.length].join()
    if (!kinds.has(key)) kinds.set(key, j)
  }
  return [...kinds.values()]
}
