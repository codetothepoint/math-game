// specs/stalls/w04-bakery.md §15 (BK-90, BK-91) and specs/platform/web/README.md (mg- names).
import { describe, expect, it } from 'vitest'
import {
  deserializeSound,
  deserializeState,
  freshState,
  serializeSound,
  serializeState,
  SOUND_STORAGE_KEY,
  STALL_STORAGE_KEY,
  STATE_VERSION,
  startVisit,
} from '../../src/stalls/bakery/logic/index.ts'
import { playAll } from './bakery-helpers.ts'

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
    ]
    for (const text of bad) expect(deserializeState(text), String(text)).toEqual(freshState())
  })

  it('keeps whether a visit was ever started (BK-62), and reads a version 1 state', () => {
    const v = startVisit(freshState(), '2026-12-21')
    expect(v.state.visited).toBe(true)
    expect(deserializeState(serializeState(v.state)).visited).toBe(true)
    expect(deserializeState(serializeState(freshState())).visited).toBe(false)
    // Version 1 had no `visited`: a stored last-visit day means a visit was made.
    const v2 = JSON.parse(serializeState(v.state)) as Record<string, unknown>
    const { visited: _drop, ...rest } = v2
    void _drop
    const back = deserializeState(JSON.stringify({ ...rest, v: 1 }))
    expect(back).toEqual(v.state)
    const never = deserializeState(JSON.stringify({ ...rest, v: 1, lastVisitDay: null }))
    expect(never.visited).toBe(false)
    expect(STATE_VERSION).toBe(2)
  })

  it('sound is on unless stored off (BK-102)', () => {
    expect(deserializeSound(null)).toBe(true)
    expect(deserializeSound('garbage')).toBe(true)
    expect(deserializeSound(serializeSound(false))).toBe(false)
    expect(deserializeSound(serializeSound(true))).toBe(true)
  })
})
