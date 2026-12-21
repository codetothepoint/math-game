// specs/stalls/w04-bakery.md §15 (BK-90, BK-91) and specs/platform/web/README.md (mg- names).
import { describe, expect, it } from 'vitest'
import {
  commit,
  deserializeSound,
  deserializeState,
  finishRound,
  freshState,
  POOL,
  seededRandom,
  serializeSound,
  serializeState,
  SOUND_STORAGE_KEY,
  STALL_STORAGE_KEY,
  STATE_VERSION,
  startRound,
  startVisit,
} from '../../src/stalls/bakery/logic/index.ts'
import { fill, playAll } from './bakery-helpers.ts'

describe('storage (BK-90, BK-91)', () => {
  it('names start with mg-', () => {
    expect(STALL_STORAGE_KEY).toBe('mg-stall-w04-bakery')
    expect(SOUND_STORAGE_KEY).toBe('mg-sound')
  })

  it('round-trips a played state, with a version', () => {
    const v = startVisit(freshState(), '2026-12-21')
    const a = playAll(v.state, v.visit, ['proper', 'proper', 'miss', 'proper', 'proper', 'proper'])
    const text = serializeState(a.state)
    expect(JSON.parse(text)).toMatchObject({ v: STATE_VERSION })
    const back = deserializeState(text)
    expect(back).toEqual(a.state)
    expect(back.slate.length).toBeGreaterThan(0)
  })

  it('keeps the slate as written (unreduced)', () => {
    const s = {
      ...freshState(),
      slate: [{ left: { n: 6, d: 8 }, right: { n: 3, d: 4 }, unit: 'cup' as const }],
    }
    expect(deserializeState(serializeState(s)).slate[0]).toEqual({
      left: { n: 6, d: 8 },
      right: { n: 3, d: 4 },
      unit: 'cup',
    })
  })

  it('starts fresh on missing, unreadable, unknown-version or malformed input', () => {
    const good = JSON.parse(serializeState(freshState())) as Record<string, unknown>
    const bad: (string | null | undefined)[] = [
      null,
      undefined,
      '',
      'not json',
      '[]',
      'null',
      JSON.stringify({ ...good, v: STATE_VERSION + 1 }),
      JSON.stringify({ ...good, v: 0 }),
      JSON.stringify({ ...good, visited: 'yes' }),
      JSON.stringify({ ...good, visited: undefined }),
      JSON.stringify({ ...good, v: undefined }),
      JSON.stringify({ ...good, level: 6 }),
      JSON.stringify({ ...good, level: 0 }),
      JSON.stringify({ ...good, stars: 4 }),
      JSON.stringify({ ...good, climb: -1 }),
      JSON.stringify({ ...good, run: 1.5 }),
      JSON.stringify({ ...good, lastVisitDay: 'yesterday' }),
      JSON.stringify({ ...good, reachedLevel4: 'yes' }),
      JSON.stringify({ ...good, taught: { card: true } }),
      JSON.stringify({ ...good, slate: [{ left: [3, 4], right: [5, 8], unit: 'cup' }] }),
      JSON.stringify({ ...good, slate: [{ left: [3, 4], right: [6, 8], unit: 'pint' }] }),
      JSON.stringify({ ...good, slate: [{ left: [3, 0], right: [6, 8], unit: 'cup' }] }),
      JSON.stringify({
        ...good,
        slate: Array(5).fill({ left: [1, 2], right: [2, 4], unit: 'cup' }),
      }),
      JSON.stringify({ ...good, lastRound: undefined }),
      JSON.stringify({ ...good, lastRound: 'level 1' }),
      JSON.stringify({
        ...good,
        lastRound: { level: 9, amount: [1, 2], unit: 'cup', measures: [] },
      }),
      JSON.stringify({ ...good, dayCheck: undefined }),
      JSON.stringify({ ...good, dayCheck: { day: '2026-12-22', decide: 'win', rounds: 0 } }),
      JSON.stringify({ ...good, dayCheck: { day: 'today', decide: 'keep', rounds: 0 } }),
      JSON.stringify({ ...good, dayCheck: { day: '2026-12-22', decide: 'keep', rounds: 3 } }),
    ]
    for (const text of bad) expect(deserializeState(text), String(text)).toEqual(freshState())
  })

  it('keeps whether a visit was ever made (BK-62), and reads a version 1 state', () => {
    const opened = startVisit(freshState(), '2026-12-21')
    expect(opened.state.visited).toBe(false) // BK-62: no round yet
    const started = startRound(opened.state, opened.visit, seededRandom(1))
    expect(started.state.visited).toBe(false) // BK-62: started, not yet in the oven
    const v = finishRound(started.state, started.visit, commit(fill(started.board, 1)))
    expect(v.state.visited).toBe(true)
    expect(deserializeState(serializeState(v.state)).visited).toBe(true)
    expect(deserializeState(serializeState(freshState())).visited).toBe(false)
    // Version 1 had no `visited`: a stored last-visit day means a visit was made.
    const v2 = JSON.parse(serializeState(v.state)) as Record<string, unknown>
    const { visited: _drop, ...rest } = v2
    void _drop
    const { lastRound: _r, dayCheck: _c, ...v1 } = rest
    void _r
    void _c
    const back = deserializeState(JSON.stringify({ ...v1, v: 1 }))
    expect(back).toEqual({ ...v.state, lastRound: null }) // version 1 had no last round
    const never = deserializeState(JSON.stringify({ ...v1, v: 1, lastVisitDay: null }))
    expect(never.visited).toBe(false)
  })

  it('version 3 keeps the last round (BK-23) and the day check (BK-85a); older versions lack both', () => {
    expect(STATE_VERSION).toBe(3)
    const s = {
      ...freshState(),
      lastVisitDay: '2026-12-22',
      visited: true,
      stars: 3 as const,
      reachedLevel4: true,
      level: 4 as const,
      lastRound: POOL[4][0] ?? null,
      dayCheck: { day: '2026-12-22', decide: 'keep' as const, rounds: 2 },
    }
    const text = serializeState(s)
    expect(deserializeState(text)).toEqual(s)
    // A version 2 state (no last round, no day check) is read with neither.
    const { lastRound: _r, dayCheck: _c, ...v2 } = JSON.parse(text) as Record<string, unknown>
    void _r
    void _c
    expect(deserializeState(JSON.stringify({ ...v2, v: 2 }))).toEqual({
      ...s,
      lastRound: null,
      dayCheck: null,
    })
    // A last round the pool no longer has is forgotten, not fatal.
    const gone = { ...(JSON.parse(text) as Record<string, unknown>) }
    gone['lastRound'] = { level: 4, amount: [5, 8], unit: 'cup', measures: ['quarter'] }
    expect(deserializeState(JSON.stringify(gone))).toEqual({ ...s, lastRound: null })
  })

  it('sound is on unless stored off (BK-102)', () => {
    expect(deserializeSound(null)).toBe(true)
    expect(deserializeSound('garbage')).toBe(true)
    expect(deserializeSound(serializeSound(false))).toBe(false)
    expect(deserializeSound(serializeSound(true))).toBe(true)
  })
})
