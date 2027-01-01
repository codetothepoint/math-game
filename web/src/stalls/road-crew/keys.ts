// Road Crew by keys alone (specs/stalls/w04-octus-shops.md SH-33): a grip, or all of a road, is picked up, and then moved a peg at a time.
import type { Key, Stage } from '../../town-games/stage.ts'
import type { Road } from './geo.ts'
import type { Two } from './grips.ts'
import { mix, type Spot } from './pen.ts'
import { NAME, type Turn } from './words.ts'

export interface Pick {
  readonly road: number
  readonly end: 0 | 1 | 'all'
}
export const TURNS: readonly Turn[] = ['left', 'right', 'up', 'down']
interface Lie {
  readonly roads: readonly Road[]
  readonly at: readonly Two[]
  readonly pick: Pick | null
  readonly live: boolean
}
/** As many roads as a round has. */
const MOST = 4
/** Gives what puts them where they belong. */
export function makeKeys(
  stage: Stage,
  does: { pick(p: Pick): void; move(turn: Turn): void },
): (lie: Lie) => void {
  const picks: { readonly pick: Pick; readonly key: Key }[] = []
  for (let road = 0; road < MOST; road++)
    for (const end of [0, 1, 'all'] as const) {
      const pick = { road, end }
      picks.push({
        pick,
        key: stage.key('', () => {
          does.pick(pick)
        }),
      })
    }
  const moves = TURNS.map((turn) => ({
    turn,
    key: stage.key(NAME.move(turn), () => {
      does.move(turn)
    }),
  }))
  return ({ roads, at, pick, live }) => {
    let here: Spot | null = null
    for (const { pick: q, key } of picks) {
      const [r, two] = [roads[q.road], at[q.road]]
      const shown = live && !!r && !!two && !r.built && (r.sort !== 'ray' || q.end === 1)
      key.node.hidden = !shown
      key.on(shown)
      if (!r || !two || !shown) continue
      const c = q.end === 'all' ? mix(two[0], two[1], 0.5) : two[q.end]
      const mine = pick?.road === q.road && pick.end === q.end
      if (mine) here = c
      key.at(c.x - 24, c.y - 24, 48, 48)
      key.name(q.end === 'all' ? NAME.slide(r) : NAME.grip(r, q.end))
      key.pressed(mine)
    }
    for (const { key } of moves) {
      const shown = live && here !== null
      key.node.hidden = !shown
      key.on(shown)
      if (here) key.at(here.x - 24, here.y - 24, 48, 48)
    }
  }
}
