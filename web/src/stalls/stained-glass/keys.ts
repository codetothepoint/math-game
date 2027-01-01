// What a keyboard and a screen reader have of Stained Glass: a key for the line, for each piece and for each place
// (specs/stalls/w04-stained-glass.md SW-04, SW-05, SW-23).
import type { Stage } from '../../town-games/stage.ts'
import { CELLS } from './panes.ts'
import { cellAt, knobAt, type Plan } from './plan.ts'
import { halves, open, type Job } from './rounds.ts'
import { restOf, type Scene } from './scene.ts'
import { NAME } from './words.ts'

const MOST = 8
export interface Acts {
  turn(): void
  /** A piece by its place on the tray, or by its place in the window. */
  slot(i: number): void
  cell(k: number): void
}
export function keysOf(
  stage: Stage,
  acts: Acts,
): (s: Scene, j: Job, q: Plan, live: boolean) => void {
  const knob = stage.key('', () => {
    acts.turn()
  })
  const tray = Array.from({ length: MOST }, (_, i) =>
    stage.key('', () => {
      acts.slot(i)
    }),
  )
  const cells = Array.from({ length: CELLS }, (_, k) =>
    stage.key('', () => {
      acts.cell(k)
    }),
  )
  return (s, j, q, live) => {
    const { work, picked, ended } = s
    const turnable = halves(j)
    knob.node.hidden = j.start === null || ended
    knob.on(live && j.start !== null)
    if (j.start !== null) {
      const c = knobAt(q.pane, restOf(s))
      knob.at(c.x - 24, c.y - 24, 48, 48)
      knob.name(NAME.line(work.fold ?? 0))
    }
    tray.forEach((key, i) => {
      const r = q.slots[i]
      const away = (work.at[i] ?? null) !== null
      // SW-23: a half pane that is picked in the window can go back to its place.
      const shown = r && !ended && (!away || (turnable && picked === i))
      key.node.hidden = !shown
      key.on(live && !!shown)
      if (!r) return
      key.at(r.x, r.y, r.w, r.h)
      key.name(
        away ? NAME.back(j, work, i) : turnable ? NAME.turn(j, work, i) : NAME.pick(j, work, i),
      )
      key.pressed(picked === i)
    })
    cells.forEach((key, k) => {
      const i = work.at.indexOf(k)
      const shown = !ended && open(j, k) && (i >= 0 || picked !== null)
      key.node.hidden = !shown
      key.on(live && shown)
      const r = cellAt(q.pane, k)
      key.at(r.x, r.y, r.w, r.h)
      key.name(
        i < 0 ? NAME.put(k) : turnable ? NAME.turnAt(j, work, i, k) : NAME.take(j, work, i, k),
      )
    })
  }
}
