// Surveyor's Tent by keys alone (specs/stalls/w04-octus-shops.md SH-33): each string can be turned on and back, each number too, and the
// compass can be brought to a landmark.
import type { Key, Stage } from '../../town-games/stage.ts'
import type { Row } from './sheet.ts'
import type { Spot } from './lay.ts'
import type { Plan } from './plan.ts'
import { pulls, STEP, type Find } from './rounds.ts'
import { NAME } from './words.ts'

interface Does {
  /** One step on or back. */
  turn(i: number, way: -1 | 1): void
  look(i: number): void
}
interface Lie {
  readonly find: Find
  readonly plan: Plan
  readonly rows: readonly Row[]
  readonly active: number
  readonly live: boolean
}
/** Gives what puts them where they belong. */
export function makeKeys(stage: Stage, does: Does): (lie: Lie) => void {
  const turns = [0, 1, 2].map((i) =>
    ([-1, 1] as const).map((way) => ({
      way,
      key: stage.key('', () => {
        does.turn(i, way)
      }),
    })),
  )
  const looks: Key[] = [0, 1, 2].map((i) =>
    stage.key('', () => {
      does.look(i)
    }),
  )
  return ({ find: f, plan: p, rows, active, live: on }) => {
    const by = STEP[f.level]
    const markAt = (i: number): Spot => p.marks[i] ?? { x: 0, y: 0 }
    turns.forEach((pair, i) => {
      const kind = f.marks[i]?.kind
      const row = rows.find((r) => r.mark === i && r.what === 'write')
      for (const { way, key } of pair) {
        key.node.hidden = !on || !kind || (!pulls(f, i) && !row)
        key.on(on)
        if (!kind) continue
        if (row?.less && row.more) {
          const r = way < 0 ? row.less : row.more
          key.at(r.x, r.y, r.w, r.h)
          key.name((way < 0 ? NAME.less : NAME.more)(kind, by))
        } else {
          const m = markAt(i)
          key.at(m.x + (way < 0 ? -50 : 2), m.y - 24, 48, 48)
          key.name((way < 0 ? NAME.back : NAME.on)(kind, by))
        }
      }
    })
    looks.forEach((key, i) => {
      const kind = f.marks[i]?.kind
      const row = rows.find((r) => r.mark === i && r.what === 'write')
      key.node.hidden = !on || !kind || !row
      key.on(on)
      if (!kind) return
      const m = markAt(i)
      key.at(m.x - 24, m.y - 24, 48, 48)
      key.name(NAME.compass(kind))
      key.pressed(active === i)
    })
  }
}
