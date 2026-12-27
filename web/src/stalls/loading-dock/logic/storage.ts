// specs/stalls/w04-loading-dock.md LD-50: the stall's state as text, for the saved game to keep under its stall id. Anything
// that can't be read gives null, and whoever holds the text keeps it aside before starting fresh (BK-91).
import { count, counts, obj, oneOf, readClimb, readJob } from '../../shared/reading.ts'
import { boardOf, type DockState, type Unfinished } from './progress.ts'
import { canDraw, FIXED, LEVELS, nameOf, roundFor, type Load } from './rounds.ts'

const VERSION = 1

export function serializeState(s: DockState): string {
  const u = s.unfinished
  return JSON.stringify({
    v: VERSION,
    ...s,
    unfinished: u && {
      level: u.round.level,
      load: nameOf(u.round.load),
      opens: u.round.set,
      first: u.first,
      counts: u.counts,
      ...u.written,
    },
  })
}

const LOAD = /^(\d{1,4})\/(\d)$/
/** A load by its name, or null. */
function loadOf(name: unknown): Load | null {
  const [, crates, trucks] = (typeof name === 'string' && LOAD.exec(name)) || []
  const load = { crates: Number(crates), trucks: Number(trucks) }
  return nameOf(load) === name ? load : null
}

/** A round that can't be read back is put away, not the whole state with it. */
function unfinished(x: unknown): Unfinished | null {
  try {
    const o = obj(x)
    const level = oneOf(o['level'], LEVELS)
    const load = loadOf(o['load'])
    if (!load || !(canDraw(level, load) || nameOf(load) === nameOf(FIXED[level].load))) return null
    const u: Unfinished = {
      round: roundFor(level, load, oneOf(o['opens'], [0, FIXED[level].set])),
      ...readJob(o),
      // An older game kept no pulls that ran short by themselves: they stood among the lifts, and are left out (LD-50).
      written: {
        lifts: counts(o['lifts']),
        set: count(o['set']),
        over: count(o['over'] ?? 0),
        stuck: o['stuck'] == null ? null : count(o['stuck']),
        off: count(o['off'] ?? 0),
        last: o['last'] == null ? null : count(o['last']),
      },
    }
    return boardOf(u) ? Object.freeze(u) : null
  } catch {
    return null
  }
}

export function readState(text: string): DockState | null {
  try {
    const o = obj(JSON.parse(text))
    if (o['v'] !== VERSION) return null
    const lastLoad = o['lastLoad']
    if (lastLoad !== null && !(typeof lastLoad === 'string' && /^\d+\/\d+$/.test(lastLoad)))
      return null
    return Object.freeze({
      ...readClimb(o, LEVELS),
      lastLoad,
      unfinished: o['unfinished'] === null ? null : unfinished(o['unfinished']),
    })
  } catch {
    return null
  }
}
