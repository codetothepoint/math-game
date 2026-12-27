// What the player has made of a round, as it is kept (specs/stalls/w09-culture-room.md CR-60, specs/stalls/w04-octus-shops.md
// SH-50): where the flasks stand, the marks, and the last try after a miss. What is kept may be anything at all, so everything
// is checked, and what doesn't fit the round is left out.
import { judge, type Setting } from './growth.ts'
import { heights, withMark, type Marks } from './marks.ts'
import { isFirstEver, type Night } from './rounds.ts'

export interface Work extends Setting {
  /** One lot to each flask. */
  readonly marks: readonly Marks[]
  /** CR-11: what missed, faint on the glass. */
  readonly last: Setting | null
}

/** CR-39: a new round has the flask at the crew's time, or at level 2 the most the flask can be set to. */
export function fresh(night: Night): Work {
  const none = night.cultures.map((): Marks => [])
  return {
    at: night.cultures.map(() => (night.ladder ? 0 : night.crewAt)),
    rung: 0,
    // CR-33: the first round ever has two marks made already.
    marks: isFirstEver(night)
      ? [
          [
            { notch: night.crewAt - 2, value: night.need / 4 },
            { notch: night.crewAt - 1, value: night.need / 2 },
          ],
        ]
      : none,
    last: null,
  }
}
export const isRight = (night: Night, set: Setting): boolean =>
  night.cultures.every((_, i) => judge(night, i, set) === 'right')

/** CR-39: what Again starts with: the round as it was left and what missed; from the start where nothing did. */
export const again = (night: Night, work: Work): Work | null =>
  isRight(night, work) ? null : { ...work, last: { at: work.at, rung: work.rung } }

type Obj = Record<string, unknown>
const obj = (x: unknown): Obj | null =>
  typeof x === 'object' && x !== null && !Array.isArray(x) ? (x as Obj) : null
const list = (x: unknown): readonly unknown[] => (Array.isArray(x) ? x : [])
const whole = (x: unknown, most: number): number | null =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x <= most ? x : null

function setting(night: Night, x: unknown): Setting | null {
  const o = obj(x)
  if (!o) return null
  const at = list(o['at']).map((v) => whole(v, night.crewAt))
  const rung = whole(o['rung'], night.ladder ? night.ladder.rungs - 1 : 0)
  if (rung === null || at.length !== night.cultures.length) return null
  if (at.some((v) => v === null || (night.ladder !== null && v !== 0))) return null
  return { at: at.map((v) => v ?? 0), rung }
}
export function restore(night: Night, x: unknown): Work {
  const start = fresh(night)
  const o = obj(x)
  if (!o) return start
  const can = heights(night)
  const kept = list(o['marks'])
  const marks = night.cultures.map((_, i) =>
    list(kept[i]).reduce<Marks>((all, m) => {
      const [notch, value] = [whole(obj(m)?.['notch'], night.crewAt - 1), obj(m)?.['value']]
      const height = can.find((v) => v === value)
      return notch === null || height === undefined ? all : withMark(all, notch, height)
    }, []),
  )
  const last = setting(night, o['last'])
  return {
    ...(setting(night, o) ?? { at: start.at, rung: start.rung }),
    marks: Array.isArray(o['marks']) ? marks : start.marks,
    // Something right is never "the last try" that missed.
    last: last && !isRight(night, last) ? last : null,
  }
}
