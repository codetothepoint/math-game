// specs/stalls/w04-loading-dock.md LD-50: the stall's state as text, for the saved game to keep under its stall id. Anything
// that can't be read gives null, and whoever holds the text keeps it aside before starting fresh (BK-91).
import { count, counts, obj, oneOf, readClimb, readJob } from '../../shared/reading.ts'
import { boardOf, type DockState, type Unfinished } from './progress.ts'
import { FIXED, LEVELS, nameOf, POOL, roundFor } from './rounds.ts'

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
      missed: u.missed,
      ...u.written,
    },
  })
}

/** A round that can't be read back is put away, not the whole state with it. */
function unfinished(x: unknown): Unfinished | null {
  try {
    const o = obj(x)
    const level = oneOf(o['level'], LEVELS)
    const load = [...POOL[level], FIXED[level].load].find((l) => nameOf(l) === o['load'])
    if (!load) return null
    const u: Unfinished = {
      round: roundFor(level, load, oneOf(o['opens'], [0, FIXED[level].set])),
      ...readJob(o),
      // A round kept before there was such a thing has none.
      missed: oneOf(o['missed'] ?? false, [true, false]),
      written: { lifts: counts(o['lifts']), set: count(o['set']) },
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
