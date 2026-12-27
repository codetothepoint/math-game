// specs/stalls/w04-warehouse-floor.md WF-50: the stall's state as text, for the saved game to keep under its stall id.
// Anything that can't be read gives null, and whoever holds the text keeps it aside before starting fresh (BK-91).
import { count, counts, obj, oneOf, readClimb, readJob } from '../../shared/reading.ts'
import { TOTAL, type Written } from './board.ts'
import { boardOf, PICTURES, type FloorState, type Unfinished } from './progress.ts'
import { canDraw, LEVELS, nameOf, roundFor } from './rounds.ts'

const VERSION = 1

export function serializeState(s: FloorState): string {
  const u = s.unfinished
  return JSON.stringify({
    v: VERSION,
    ...s,
    unfinished: u && {
      level: u.round.level,
      bay: nameOf(u.round.bay),
      given: u.round.given,
      first: u.first,
      counts: u.counts,
      ...u.written,
    },
  })
}

/** A round that can't be read back is put away, not the whole state with it. */
function unfinished(x: unknown): Unfinished | null {
  try {
    const o = obj(x)
    const level = oneOf(o['level'], LEVELS)
    const given = oneOf(o['given'], [0, 1] as const)
    const [across = 0, down = 0] = String(o['bay']).split('x').map(Number)
    const bay = { across, down }
    if (nameOf(bay) !== o['bay'] || !canDraw(level, bay)) return null
    const lines = obj(o['lines'])
    const w: Written = {
      lines: { across: counts(lines['across']), down: counts(lines['down']) },
      numbers: counts(o['numbers']),
      chosen: o['chosen'] === TOTAL ? TOTAL : count(o['chosen']),
      ...(o['total'] === undefined ? {} : { total: count(o['total']) }),
    }
    const u: Unfinished = {
      round: roundFor(level, bay, given === 1),
      ...readJob(o),
      written: w,
    }
    return u.round.given === given && boardOf(u) ? Object.freeze(u) : null
  } catch {
    return null
  }
}

export function readState(text: string): FloorState | null {
  try {
    const o = obj(JSON.parse(text))
    if (o['v'] !== VERSION) return null
    const lastBay = o['lastBay']
    if (lastBay !== null && !(typeof lastBay === 'string' && /^\d+x\d+$/.test(lastBay))) return null
    return Object.freeze({
      ...readClimb(o, LEVELS),
      lastBay,
      lastPicture: o['lastPicture'] === null ? null : oneOf(o['lastPicture'], PICTURES),
      unfinished: o['unfinished'] === null ? null : unfinished(o['unfinished']),
    })
  } catch {
    return null
  }
}
