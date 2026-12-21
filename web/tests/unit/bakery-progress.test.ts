// specs/stalls/w04-bakery.md §7 (BK-80 to BK-87) as scripted sequences, with BK-60/BK-62 (what
// opens a round), BK-52/BK-70 (chalking) and BK-92 (builder controls).
import { describe, expect, it } from 'vitest'
import {
  commit,
  finishRound,
  freshState,
  markTaught,
  HINT_OFFER,
  hintDue,
  pickMeasure,
  startAtLevel,
  startOver,
  startRound,
  startVisit,
  deserializeState,
  exactCount,
  FRESH_TAUGHT,
  isWhole,
  LEVELS,
  POOL,
  sameRound,
  teachingFor,
  type FlourMeasureId,
  type RoundStart,
  seededRandom,
  serializeState,
  tapSource,
  type BakeryState,
  type RandomSource,
} from '../../src/stalls/bakery/logic/index.ts'
import { fill, heard, play, playAll } from './bakery-helpers.ts'

const D1 = '2026-12-21'
const D2 = '2026-12-22'
const D3 = '2026-12-23'

const texts = (r: { opening: { teaching: readonly { text: string }[] } }): string[] =>
  r.opening.teaching.map((t) => t.text)

function state(patch: Partial<BakeryState>): BakeryState {
  return { ...freshState(), lastVisitDay: D1, ...patch }
}

function visitOn(s: BakeryState, day: string) {
  return startVisit(s, day)
}

/** A random source that returns the given values in turn, then 0. */
function seq(...values: number[]): RandomSource {
  let i = 0
  return () => values[i++] ?? 0
}

describe('challenge level (BK-80)', () => {
  it('a new player starts at level 1; three proper in a row move up one', () => {
    const { state: s0, visit } = visitOn(freshState(), D1)
    expect(s0.level).toBe(1)
    const a = playAll(s0, visit, ['proper', 'proper', 'proper'])
    expect(a.ends.map((e) => e.levelChange)).toEqual([0, 0, 1])
    expect(a.state).toMatchObject({ level: 2, climb: 0, fall: 0 })
    const b = playAll(a.state, a.visit, ['proper', 'miss', 'proper', 'proper'])
    expect(b.state).toMatchObject({ level: 2, climb: 2, fall: 0 })
    const c = playAll(b.state, b.visit, ['proper'])
    expect(c.state.level).toBe(3)
  })

  it('three misses in a row move down one, never below 1', () => {
    const s = startAtLevel(freshState(), 3, D1)
    const { state: s0, visit } = visitOn(s, D1)
    const a = playAll(s0, visit, ['miss', 'miss', 'miss'])
    expect(a.ends.map((e) => e.levelChange)).toEqual([0, 0, -1])
    expect(a.state).toMatchObject({ level: 2, climb: 0, fall: 0 })
    const b = playAll(a.state, a.visit, ['miss', 'proper', 'miss', 'miss', 'miss'])
    expect(b.state.level).toBe(1)
    const c = playAll(b.state, b.visit, ['miss', 'miss', 'miss', 'miss'])
    expect(c.state.level).toBe(1)
    expect(c.ends.every((e) => e.levelChange === 0)).toBe(true)
  })

  it('never above 5', () => {
    const { state: s0, visit } = visitOn(startAtLevel(freshState(), 5, D1), D1)
    const a = playAll(s0, visit, ['proper', 'proper', 'proper', 'proper'])
    expect(a.state.level).toBe(5)
    expect(a.ends.every((e) => e.levelChange === 0)).toBe(true)
  })

  it("a can't-be-done round is a miss", () => {
    const { state: s0, visit } = visitOn(startAtLevel(freshState(), 5, D1), D1)
    const start = startRound(s0, visit, seq(0.9, 0.9, 0)) // 2/3 cup, tray third+eighth
    let board = start.board
    // Pick the measure that cannot make the amount.
    const wrong = board.round.measures.find((m) => m !== 'third')
    if (!wrong) throw new Error('no other measure')
    board = pickMeasure(board, wrong).board
    board = commit(tapSource(board).board)
    const end = finishRound(start.state, start.visit, board)
    expect(end.result.cantBeDone).toBe(true)
    expect(end.state).toMatchObject({ fall: 1, climb: 0, hintMisses: 1, run: 0 })
  })
})

describe('the meter (BK-82 to BK-86)', () => {
  it('★ on the first proper result', () => {
    const { state: s0, visit } = visitOn(freshState(), D1)
    const a = playAll(s0, visit, ['miss', 'proper', 'proper'])
    expect(a.ends.map((e) => e.starsEarned)).toEqual([[], [1], []])
    expect(a.state.stars).toBe(1)
  })

  it('★ on a hinted proper result too', () => {
    const { state: s0, visit } = visitOn(freshState(), D1)
    const a = playAll(s0, visit, ['miss', 'miss', 'hint-proper'])
    expect(a.ends[2]?.hinted).toBe(true)
    expect(a.ends[2]?.starsEarned).toEqual([1])
  })

  it('★★: five proper in a row at level 3 or above, across a level change', () => {
    const { state: s0, visit } = visitOn(startAtLevel(freshState(), 3, D1), D1)
    const a = playAll(s0, visit, ['proper', 'proper', 'proper', 'proper', 'proper'])
    expect(a.ends.map((e) => e.start.round.level)).toEqual([3, 3, 3, 4, 4])
    expect(a.ends.map((e) => e.starsEarned)).toEqual([[1], [], [], [], [2]])
    expect(a.state).toMatchObject({ stars: 2, level: 4, reachedLevel4: true })
  })

  it('★★: rounds below level 3 do not count', () => {
    const { state: s0, visit } = visitOn(startAtLevel(freshState(), 2, D1), D1)
    const a = playAll(s0, visit, Array(7).fill('proper'))
    expect(a.state).toMatchObject({ stars: 1, run: 4 })
    const b = playAll(a.state, a.visit, ['proper'])
    expect(b.state.stars).toBe(2)
  })

  it('★★: a miss ends the run', () => {
    const { state: s0, visit } = visitOn(startAtLevel(freshState(), 3, D1), D1)
    const a = playAll(s0, visit, ['proper', 'proper', 'proper', 'proper', 'miss'])
    expect(a.state).toMatchObject({ run: 0, stars: 1 })
    const b = playAll(a.state, a.visit, ['proper', 'proper', 'proper', 'proper'])
    expect(b.state.stars).toBe(1)
    expect(playAll(b.state, b.visit, ['proper']).state.stars).toBe(2)
  })

  it('★★: a hinted round neither counts nor breaks the run', () => {
    // In play: the offer follows two misses, which end any run; the hinted loaf does not start one.
    const { state: s0, visit } = visitOn(startAtLevel(freshState(), 3, D1), D1)
    const a = playAll(s0, visit, [
      'miss',
      'miss',
      'hint-proper',
      'proper',
      'proper',
      'proper',
      'proper',
    ])
    expect(a.state).toMatchObject({ stars: 1, run: 4 })
    expect(playAll(a.state, a.visit, ['proper']).state.stars).toBe(2)
    // Inside a run: a hinted round (here a miss) leaves the run where it was.
    const mid = visitOn(state({ level: 3, stars: 1, run: 4, hintMisses: 2 }), D1)
    const b = playAll(mid.state, mid.visit, ['hint-miss'])
    expect(b.state).toMatchObject({ run: 4, stars: 1, hintMisses: 0 })
    const c = playAll(b.state, b.visit, ['proper'])
    expect(c.ends[0]?.starsEarned).toEqual([2])
  })

  it('★★★ on a later day: the first three rounds proper and unhinted', () => {
    const day1 = visitOn(startAtLevel(freshState(), 3, D1), D1)
    const a = playAll(day1.state, day1.visit, Array(5).fill('proper'))
    expect(a.state).toMatchObject({ stars: 2, level: 4, reachedLevel4: true })
    // The same day: nothing.
    const again = visitOn(a.state, D1)
    expect(playAll(again.state, again.visit, ['proper', 'proper', 'proper']).state.stars).toBe(2)
    // A later day.
    const day2 = visitOn(a.state, D2)
    expect(day2).toMatchObject({ levelDropped: true, state: { level: 3 } })
    const b = playAll(day2.state, day2.visit, ['proper', 'proper', 'proper', 'proper'])
    expect(b.ends.map((e) => e.starsEarned)).toEqual([[], [], [3], []])
    expect(b.state.stars).toBe(3)
  })

  it('★★★ needs level 4 reached, and an unhinted first three', () => {
    const notReached = visitOn(state({ level: 3, stars: 2, reachedLevel4: false }), D2)
    expect(playAll(notReached.state, notReached.visit, Array(3).fill('proper')).state.stars).toBe(2)
    const hinted = visitOn(state({ level: 3, stars: 2, reachedLevel4: true, hintMisses: 2 }), D2)
    const h = playAll(hinted.state, hinted.visit, ['hint-proper', 'proper', 'proper', 'proper'])
    expect(h.state.stars).toBe(2)
    const missed = visitOn(state({ level: 3, stars: 2, reachedLevel4: true }), D2)
    const m = playAll(missed.state, missed.visit, ['proper', 'miss', 'proper', 'proper', 'proper'])
    expect(m.state.stars).toBe(2)
  })

  it('★★★ needs ★★ when the visit starts (QUESTION)', () => {
    const s = visitOn(state({ level: 4, stars: 1, run: 4, reachedLevel4: true }), D2)
    const a = playAll(s.state, s.visit, ['proper', 'proper', 'proper'])
    expect(a.ends.map((e) => e.starsEarned)).toEqual([[2], [], []])
    expect(a.state.stars).toBe(2)
  })

  it('BK-85: revisit drop, and coming back on a later day', () => {
    const s = state({ level: 4, stars: 3, reachedLevel4: true })
    // The same day: a miss changes nothing.
    const same = visitOn(s, D1)
    expect(playAll(same.state, same.visit, ['miss']).state.stars).toBe(3)
    // A later day: the first three all proper keeps ★★★ and earns nothing.
    const kept = visitOn(s, D2)
    const k = playAll(kept.state, kept.visit, ['proper', 'proper', 'proper', 'miss'])
    expect(k.state.stars).toBe(3)
    expect(k.ends.every((e) => !e.starDropped && e.starsEarned.length === 0)).toBe(true)
    // A later day whose first round misses: down to ★★ at once.
    const day2 = visitOn(s, D2)
    const a = playAll(day2.state, day2.visit, ['miss', 'proper', 'proper', 'proper'])
    expect(a.ends.map((e) => e.starDropped)).toEqual([true, false, false, false])
    expect(a.state.stars).toBe(2)
    // Comes back as in BK-84.
    const day3 = visitOn(a.state, D3)
    const b = playAll(day3.state, day3.visit, ['proper', 'proper', 'proper'])
    expect(b.ends[2]?.starsEarned).toEqual([3])
  })

  it('BK-85: a miss on the third round, or a hinted round, also drops ★★★', () => {
    const s = state({ level: 4, stars: 3, reachedLevel4: true })
    const day2 = visitOn(s, D2)
    const a = playAll(day2.state, day2.visit, ['proper', 'proper', 'miss'])
    expect(a.ends.map((e) => e.starDropped)).toEqual([false, false, true])
    const h = visitOn({ ...s, hintMisses: 2 }, D2)
    const b = playAll(h.state, h.visit, ['hint-proper'])
    expect(b.state.stars).toBe(2)
    expect(b.ends[0]?.starDropped).toBe(true)
  })
})

describe('BK-85a: the later-day check belongs to the day', () => {
  it('★★★: open the next day with no rounds, open again that day and miss three: down to ★★', () => {
    const s = state({ level: 4, stars: 3, reachedLevel4: true })
    // The next day's first opening plays no rounds, and is stored and read back.
    const empty = visitOn(s, D2)
    expect(empty.state.dayCheck).toEqual({ day: D2, decide: 'keep', rounds: 0 })
    const kept = deserializeState(serializeState(empty.state))
    expect(kept.dayCheck).toEqual({ day: D2, decide: 'keep', rounds: 0 })
    // Opened again the same day: the check is still pending.
    const again = visitOn(kept, D2)
    expect(again.visit.laterDay).toBe(false)
    expect(again.state.dayCheck).toEqual({ day: D2, decide: 'keep', rounds: 0 })
    const a = playAll(again.state, again.visit, ['miss', 'miss', 'miss'])
    expect(a.state.stars).toBe(2)
    expect(a.ends.some((e) => e.starDropped)).toBe(true)
    expect(a.state.dayCheck).toBeNull() // used up
  })

  it('counts the rounds across visits that day until three have finished', () => {
    const day1 = state({ level: 4, stars: 2, reachedLevel4: true })
    const v1 = visitOn(day1, D2)
    const one = playAll(v1.state, v1.visit, ['proper'])
    expect(one.state.dayCheck).toEqual({ day: D2, decide: 'earn', rounds: 1 })
    const v2 = visitOn(deserializeState(serializeState(one.state)), D2)
    const two = playAll(v2.state, v2.visit, ['proper', 'proper'])
    expect(two.ends.map((e) => e.starsEarned)).toEqual([[], [3]])
    expect(two.state.dayCheck).toBeNull()
    // Three rounds of the day have finished: a later visit that day decides nothing.
    const kept = state({ ...two.state, stars: 3 })
    const v3 = visitOn({ ...kept, lastVisitDay: D2 }, D2)
    expect(playAll(v3.state, v3.visit, ['miss']).state.stars).toBe(3)
  })

  it("a later day replaces an earlier day's unfinished check", () => {
    const s = state({ level: 4, stars: 3, reachedLevel4: true })
    const d2 = visitOn(s, D2)
    const one = playAll(d2.state, d2.visit, ['proper'])
    const d3 = visitOn(one.state, D3)
    expect(d3.state.dayCheck).toEqual({ day: D3, decide: 'keep', rounds: 0 })
    // An earlier date (the clock moved back) is the same day: the check stays as it was.
    const back = visitOn(one.state, D1)
    expect(back.state.dayCheck).toEqual({ day: D2, decide: 'keep', rounds: 1 })
  })
})

describe('BK-23: the last round is stored (R-02 across visits)', () => {
  it("a new visit's first round never repeats the previous visit's last round", () => {
    for (const level of [1, 2, 3, 4, 5] as const) {
      for (let seed = 1; seed <= 200; seed++) {
        const random = seededRandom(seed)
        const v1 = visitOn(startAtLevel(freshState(), level, D1), D1)
        const last = startRound(v1.state, v1.visit, random)
        // Stored and read back, then opened again (the same day, and a later day at level 1).
        const stored = deserializeState(serializeState(last.state))
        expect(stored.lastRound, `${String(level)}/${String(seed)}`).toEqual(last.state.lastRound)
        const v2 = visitOn(stored, D1)
        const next = startRound(v2.state, v2.visit, random)
        expect(sameRound(next.round, last.round), `${String(level)}/${String(seed)}`).toBe(false)
      }
    }
  })

  it('the stored last round is the pool entry, without its batch', () => {
    const v = visitOn(freshState(), D1)
    const r = startRound(v.state, v.visit, seq(0.5, 0.9))
    expect(r.state.lastRound).toEqual({
      level: 1,
      amount: { n: 1, d: 2 },
      unit: 'cup',
      measures: ['quarter'],
    })
  })
})

describe('returning (BK-81)', () => {
  it('drops one level only on a later calendar day', () => {
    const s = state({ level: 3, climb: 2, fall: 1 })
    expect(startVisit(s, D1)).toMatchObject({ levelDropped: false, state: { level: 3, climb: 2 } })
    const later = startVisit(s, D2)
    expect(later).toMatchObject({ levelDropped: true, state: { level: 2, climb: 0, fall: 0 } })
    expect(later.visit.laterDay).toBe(true)
    // A second visit the same later day does not drop again.
    expect(startVisit(later.state, D2)).toMatchObject({ levelDropped: false, state: { level: 2 } })
    // An earlier date (the clock moved back) is not a later day.
    expect(startVisit(s, '2026-12-20')).toMatchObject({ levelDropped: false, state: { level: 3 } })
  })

  it('a later day starts the climb and fall over even at level 1 (BK-81, BK-84)', () => {
    const s = state({ level: 1, climb: 2, fall: 2 })
    expect(startVisit(s, D2).state).toMatchObject({ level: 1, climb: 0, fall: 0 })
    // So a later-day ★★★ is three rounds at the level the player restarts at.
    const r = startVisit(state({ level: 4, climb: 2, stars: 2, reachedLevel4: true }), D2)
    const a = playAll(r.state, r.visit, ['proper', 'proper', 'proper'])
    expect(a.ends.map((e) => e.start.round.level)).toEqual([3, 3, 3])
    expect(a.ends[2]?.starsEarned).toEqual([3])
  })

  it('the stored last-visit day only moves forward (BK-81)', () => {
    const s = state({ level: 3, lastVisitDay: D2 })
    const back = startVisit(s, D1) // the clock moved back
    expect(back.visit.laterDay).toBe(false)
    expect(back.levelDropped).toBe(false)
    expect(back.state.lastVisitDay).toBe(D2)
    // Back to the stored day: still the same day, no drop.
    expect(startVisit(back.state, D2)).toMatchObject({ levelDropped: false, state: { level: 3 } })
    expect(startVisit(back.state, D3)).toMatchObject({
      levelDropped: true,
      state: { level: 2, lastVisitDay: D3 },
    })
    // The builder never moves it back either.
    expect(startAtLevel(s, 4, D1).lastVisitDay).toBe(D2)
  })

  it('never below 1, and not on the first visit ever', () => {
    expect(startVisit(state({ level: 1 }), D2)).toMatchObject({
      levelDropped: false,
      state: { level: 1 },
    })
    const first = startVisit(freshState(), D2)
    expect(first.visit.laterDay).toBe(false)
    expect(first.state.lastVisitDay).toBe(D2)
  })

  it("drops a pending day check from an earlier day, also at a round's end (BK-81)", () => {
    // A check left from D1 while the last-visit day moved on (the builder moves it forward).
    const s = state({
      level: 4,
      stars: 3,
      reachedLevel4: true,
      lastVisitDay: D2,
      dayCheck: { day: D1, decide: 'keep', rounds: 1 },
    })
    const v = startVisit(s, D2) // the same day as the last visit: not a later day
    expect(v.visit.laterDay).toBe(false)
    expect(v.state.dayCheck).toBeNull()
    // An earlier date than the check's (the clock moved back) is the same day: it stays.
    expect(
      startVisit(state({ ...s, dayCheck: { day: D2, decide: 'keep', rounds: 1 } }), D1).state
        .dayCheck,
    ).toEqual({ day: D2, decide: 'keep', rounds: 1 })
    // finishRound's guard: a stale check decides nothing, even if one reaches it.
    const stale = { ...v.state, dayCheck: { day: D1, decide: 'keep' as const, rounds: 1 } }
    const a = playAll(stale, v.visit, ['miss'])
    expect(a.ends[0]?.starDropped).toBe(false)
    expect(a.state.stars).toBe(3)
    expect(a.state.dayCheck).toBeNull()
  })

  it('refuses a malformed day', () => {
    expect(() => startVisit(freshState(), '21/12/2026')).toThrow()
  })
})

describe('the hint (BK-87)', () => {
  it('is offered after two misses in a row and stays until taken or a proper result', () => {
    const { state: s0, visit } = visitOn(freshState(), D1)
    const a = playAll(s0, visit, ['miss'])
    expect(hintDue(a.state)).toBe(false)
    const b = playAll(a.state, a.visit, ['miss'])
    expect(hintDue(b.state)).toBe(true)
    const offered = startRound(b.state, b.visit, seq(0, 0))
    expect(offered.opening.hintOffer).toBe(HINT_OFFER)
    expect(offered.opening.lines[offered.opening.lines.length - 1]).toBe(HINT_OFFER)
    expect(offered.board.hint).toBe('offered')
    // Not taken, a miss: still offered.
    const c = playAll(b.state, b.visit, ['miss'])
    expect(hintDue(c.state)).toBe(true)
    // Not taken, a proper result clears it.
    const d = playAll(c.state, c.visit, ['proper'])
    expect(hintDue(d.state)).toBe(false)
    expect(startRound(d.state, d.visit, seq(0, 0)).opening.hintOffer).toBeNull()
  })

  it('finishing a hinted round clears the misses, hit or miss', () => {
    const { state: s0, visit } = visitOn(freshState(), D1)
    const a = playAll(s0, visit, ['miss', 'miss', 'hint-miss'])
    expect(a.state.hintMisses).toBe(0)
    expect(hintDue(a.state)).toBe(false)
  })

  it('counts misses across levels', () => {
    const { state: s0, visit } = visitOn(startAtLevel(freshState(), 2, D1), D1)
    const a = playAll(s0, visit, ['miss', 'miss', 'miss'])
    expect(a.state.level).toBe(1)
    expect(hintDue(a.state)).toBe(true)
  })

  it('a hinted round moves neither the climb nor the fall (QUESTION)', () => {
    const fall = visitOn(state({ level: 3, fall: 2, hintMisses: 2 }), D1)
    const a = playAll(fall.state, fall.visit, ['hint-miss'])
    expect(a.state).toMatchObject({ level: 3, fall: 2 })
    expect(playAll(a.state, a.visit, ['miss']).state.level).toBe(2)
    const climb = visitOn(state({ level: 3, climb: 2, hintMisses: 2 }), D1)
    const b = playAll(climb.state, climb.visit, ['hint-proper'])
    expect(b.state).toMatchObject({ level: 3, climb: 2 })
    expect(playAll(b.state, b.visit, ['proper']).state.level).toBe(4)
  })
})

describe('opening a round (BK-60, BK-62)', () => {
  it('teaches each measure once, the card on the first fraction, and gives the reason once a visit', () => {
    const { state: s0, visit: v0 } = visitOn(freshState(), D1)
    const r1 = heard(startRound(s0, v0, seq(0, 0))) // 1 cup with the half, rolls
    expect(r1.round.amount).toEqual({ n: 1, d: 1 })
    // BK-62: on a whole cup the measure's lesson would be the answer, so it waits.
    expect(texts(r1)).toEqual([])
    expect(r1.opening.cardDrawing).toBeNull() // a whole cup: no parts to draw
    expect(r1.opening.job).toContain('The other cups have gone next door')
    expect(r1.state.taught.measures.half).toBe(false)
    const r2 = heard(startRound(r1.state, r1.visit, seq(0, 0))) // 1 cup with the quarter
    expect(r2.round.measures).toEqual(['quarter'])
    expect(texts(r2)).toEqual([])
    expect(r2.opening.job).toBe('A tray of rolls next. One cup of flour. Use the quarter cup.')
    const r3 = heard(startRound(r2.state, r2.visit, seq(0.4, 0.9))) // 1/2 cup, quarter, biscuits
    expect(r3.round.amount).toEqual({ n: 1, d: 2 })
    expect(r3.round.batch).toBe('biscuits')
    expect(texts(r3)).toEqual([
      'A half. The bottom number says the cup is split into 2 equal parts. The top number says take 1 of them.',
      'This quarter cup holds one quarter. Four of them fill the cup.',
    ])
    expect(r3.opening.cardDrawing).toBe('cup')
    expect(r3.opening.lines).toEqual([...texts(r3), r3.opening.job])
    expect(r3.state.taught.card).toBe(true)
    expect(r3.state.taught.measures.quarter).toBe(true)
    // The quarter is taught now; the half still waits for a round that isn't a whole cup.
    const r4 = heard(startRound(r3.state, r3.visit, seq(0, 0))) // 1 cup with the half
    expect(r4.round.measures).toEqual(['half'])
    expect(texts(r4)).toEqual([])
  })

  it('BK-64: a teaching flag is stored only once its line is said in full', () => {
    const { state: s0, visit: v0 } = visitOn(freshState(), D1)
    const r1 = startRound(s0, v0, seq(0.5, 0)) // 1/2 cup with the quarter
    expect(r1.opening.teaching.map((t) => t.key)).toEqual(['card', 'quarter'])
    expect(r1.state.taught).toEqual(s0.taught) // nothing is marked as the round opens
    // Cut short: the same round again teaches both again.
    const again = startRound({ ...r1.state, lastRound: null }, v0, seq(0.5, 0))
    expect(texts(again)).toEqual(texts(r1))
    const said = markTaught(markTaught(r1.state, 'quarter'), 'card')
    expect(said.taught.measures.quarter).toBe(true)
    expect(markTaught(said, 'quarter')).toBe(said)
    expect(startRound({ ...said, lastRound: null }, v0, seq(0.5, 0)).opening.teaching).toEqual([])
    expect(markTaught(s0, 'slate').taught).toMatchObject({ slate: true, card: false })
  })

  it("BK-62: the card's drawing shows on every round of the first visit, then folds away", () => {
    // A visit with no round (opened upright, left at once) does not use up the first visit.
    const empty = visitOn(freshState(), D1)
    expect(empty.state.visited).toBe(false)
    const first = visitOn(deserializeState(serializeState(empty.state)), D1)
    expect(first.visit.first).toBe(true)
    const r = heard(startRound(first.state, first.visit, seq(0.5, 0.9))) // 1/2 cup
    expect(r.round.amount).toEqual({ n: 1, d: 2 })
    expect(r.opening.cardDrawing).toBe('cup')
    // A later round of the same visit, card already taught: still drawn.
    const r2 = startRound(r.state, r.visit, seq(0.9, 0.9)) // 1/4 cup with the eighth
    expect(r2.round.amount).toEqual({ n: 1, d: 4 })
    expect(r2.opening.teaching.map((t) => t.key)).not.toContain('card')
    expect(r2.opening.cardDrawing).toBe('cup')
    // Rounds started but none in the oven: the next visit is still the first (BK-62).
    expect(r2.state.visited).toBe(false)
    expect(visitOn(r2.state, D1).visit.first).toBe(true)
    // Once a round has gone into the oven, the next visit, even the same day: folded away.
    const baked = finishRound(r2.state, r2.visit, commit(fill(r2.board, 2)))
    expect(baked.state.visited).toBe(true)
    const second = visitOn(baked.state, D1)
    expect(second.visit.first).toBe(false)
    expect(startRound(second.state, second.visit, seq(0.5, 0.9)).opening.cardDrawing).toBeNull()
    // The builder does not make a new player's first visit a later one.
    const built = visitOn(startAtLevel(freshState(), 3, D1), D1)
    expect(built.visit.first).toBe(true)
    expect(startRound(built.state, built.visit, seq(0.7)).opening.cardDrawing).toBe('bar')
  })

  it('the first egg round and the first level-4 round', () => {
    const eggs = visitOn(startAtLevel(freshState(), 3, D1), D1)
    const e = heard(startRound(eggs.state, eggs.visit, seq(0.7))) // 3/4 dozen
    expect(texts(e)).toEqual([
      'A dozen is 12. Three quarters of a dozen.',
      'Three quarters, also said three fourths. The bottom number says the dozen is split into 4 equal parts. The top number says take 3 of them.',
    ])
    expect(e.opening.cardDrawing).toBe('bar')
    expect(startRound(e.state, e.visit, seq(0)).opening.teaching).toEqual([])
    const old = visitOn(startAtLevel(e.state, 4, D1), D1)
    const o = heard(startRound(old.state, old.visit, seq(0, 0))) // 6/8 with the quarter
    expect(texts(o)).toEqual([
      'I wrote these when the eighth was the only scoop we had, so they count in eighths. The quarter cup is back now.',
      'This quarter cup holds one quarter. Four of them fill the cup.',
    ])
    // BK-62: D §5's last sentence waits for the why step; it is not part of the opening.
    expect(o.opening.whyLine).toBe('Six eighths is three quarters.')
    expect(o.opening.lines).not.toContain('Six eighths is three quarters.')
    expect(e.opening.whyLine).toBeNull()
    const o2 = startRound(o.state, o.visit, seq(0))
    expect(o2.opening.teaching).toEqual([])
    expect(o2.opening.whyLine).toBeNull()
  })

  it('level 5 teaches every new measure on the tray (QUESTION)', () => {
    const v = visitOn(startAtLevel(freshState(), 5, D1), D1)
    const r = startRound(v.state, v.visit, seq(0.1, 0.9, 0)) // 1/4 cup, half+third+eighth
    expect(r.round.measures).toEqual(['half', 'third', 'eighth'])
    expect(texts(r).slice(1)).toEqual([
      'This half cup holds one half. Two of them fill the cup.',
      'This third cup holds one third. Three of them fill the cup.',
      'This little eighth scoop holds one eighth. Eight of them fill the cup.',
    ])
    expect(r.board.picked).toBeNull()
  })

  it('never repeats the previous round within a visit (R-02)', () => {
    const v = visitOn(freshState(), D1)
    const r1 = startRound(v.state, v.visit, seq(0, 0))
    const r2 = startRound(r1.state, r1.visit, seq(0, 0))
    expect(r2.round.measures).not.toEqual(r1.round.measures)
  })
})

describe("BK-62: no opening line states the round's exact count", () => {
  const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight']
  /** Every measure lesson in an opening, with the number its "{d} of them fill the cup" says. */
  const lessons = (r: RoundStart): { m: FlourMeasureId; said: number }[] =>
    r.opening.teaching
      .filter((t) => t.key !== 'card' && t.key !== 'egg' && t.key !== 'oldCard')
      .map((t) => {
        const word = /(\w+) of them fill the cup\.$/.exec(t.text)?.[1]?.toLowerCase() ?? ''
        return { m: t.key as FlourMeasureId, said: WORDS.indexOf(word) }
      })
  const check = (r: RoundStart, where: string): void => {
    for (const { m, said } of lessons(r)) {
      expect(said, where).toBeGreaterThan(0)
      // The lesson is never said on a whole cup (or whole card) ...
      expect(isWhole(r.round.amount), `${where}: ${m} on a whole amount`).toBe(false)
      // ... so its number is never the count of that measure that makes the amount.
      expect(said, `${where}: ${m}`).not.toBe(exactCount(r.round.amount, m))
      // Levels 1 to 4 have one measure: never the round's exact count.
      if (r.round.level !== 5) expect(said, where).not.toBe(exactCount(r.round.amount, m))
    }
  }

  /** Every number a line names, as words or digits. */
  const numbers = (text: string): number[] =>
    [...text.toLowerCase().matchAll(/\b(\d+|[a-z]+)\b/g)]
      .map((m) => m[1] ?? '')
      .map((w) => (/^\d+$/.test(w) ? Number(w) : WORDS.indexOf(w)))
      .filter((n) => n >= 0)

  it("the old card's opening line names no count of the measure in play (BK-62)", () => {
    for (const p of POOL[4]) {
      const round = { ...p, batch: 'rolls' as const }
      const old = teachingFor(round, FRESH_TAUGHT).find((l) => l.key === 'oldCard')
      const where = `${String(p.amount.n)}/${String(p.amount.d)} ${p.measures.join('+')}`
      expect(old, where).toBeDefined()
      for (const m of p.measures) {
        if (m === 'egg') continue
        expect(numbers(old?.text ?? ''), `${where}: ${old?.text ?? ''}`).not.toContain(
          exactCount(p.amount, m),
        )
      }
    }
  })

  it('over every pool round, nothing taught yet', () => {
    for (const level of LEVELS) {
      for (const p of POOL[level]) {
        const round = { ...p, batch: p.unit === 'dozen' ? ('cake' as const) : ('rolls' as const) }
        const t = teachingFor(round, FRESH_TAUGHT)
        const where = `${String(level)} ${String(p.amount.n)}/${String(p.amount.d)} ${p.measures.join('+')}`
        const measured = t.filter((l) => l.key !== 'card' && l.key !== 'egg' && l.key !== 'oldCard')
        if (isWhole(p.amount)) expect(measured, where).toEqual([])
        else
          expect(
            measured.map((l) => l.key),
            where,
          ).toEqual(p.measures.filter((m) => m !== 'egg'))
        check({ round, opening: { teaching: t } } as unknown as RoundStart, where)
      }
    }
  })

  it('over many seeded first visits, the measure lessons wait for a round that is not whole', () => {
    let taughtAll = 0
    for (let seed = 1; seed <= 150; seed++) {
      const random = seededRandom(seed)
      let { state: s, visit: v } = visitOn(freshState(), D1)
      for (let i = 0; i < 40; i++) {
        const how = random() < 0.75 ? 'proper' : 'miss'
        const end = play(s, v, s.hintMisses >= 2 ? `hint-${how}` : how, random)
        check(end.start, `seed ${String(seed)} round ${String(i)}`)
        s = end.state
        v = end.visit
      }
      if (Object.values(s.taught.measures).every(Boolean)) taughtAll += 1
    }
    expect(taughtAll).toBeGreaterThan(0) // every measure is taught in time
  })
})

describe('chalking (BK-52, BK-62, BK-70)', () => {
  it('a proper result chalks its equality and teaches the slate once', () => {
    const { state: s0, visit } = visitOn(freshState(), D1)
    const a = play(s0, visit, 'proper')
    expect(a.chalked).not.toBeNull()
    expect(a.state.slate).toHaveLength(1)
    expect(a.slateTeaching).toMatch(/is the same amount of flour as/)
    // BK-64: stored once the line has been said in full; until then it is due again.
    expect(a.state.taught.slate).toBe(false)
    expect(play(a.state, a.visit, 'proper').slateTeaching).not.toBeNull()
    const b = play(markTaught(a.state, 'slate'), a.visit, 'proper')
    expect(b.slateTeaching).toBeNull()
    const c = play(b.state, b.visit, 'miss')
    expect(c.chalked).toBeNull()
    expect(c.state.slate).toEqual(b.state.slate)
  })

  it('BK-70: an equality written the same both sides (2/3 = 2/3) is not chalked or taught', () => {
    const v = visitOn(startAtLevel(freshState(), 5, D1), D1)
    const start = startRound(v.state, v.visit, seq(0.9, 0.9, 0)) // 2/3 cup, third + eighth
    expect(start.round.amount).toEqual({ n: 2, d: 3 })
    let board = pickMeasure(start.board, 'third').board
    board = commit(tapSource(tapSource(board).board).board)
    const end = finishRound(start.state, start.visit, board)
    expect(end.result.proper).toBe(true)
    expect(end.chalked).toBeNull()
    expect(end.slateTeaching).toBeNull()
    expect(end.state.slate).toEqual([])
    expect(end.starsEarned).toEqual([1]) // still a proper result
  })

  it('BK-62: the egg slate line', () => {
    const v = visitOn(startAtLevel(freshState(), 3, D1), D1)
    const a = play(v.state, v.visit, 'proper', seq(0.7))
    expect(a.chalked?.right).toEqual({ n: 9, d: 12 })
    expect(a.slateTeaching).toBe(
      'Nine twelfths is the same number of eggs as three quarters. Same eggs, counted in twelfths.',
    )
  })

  it('a hinted proper result is chalked too', () => {
    const v = visitOn(state({ hintMisses: 2 }), D1)
    const a = play(v.state, v.visit, 'hint-proper')
    expect(a.chalked).not.toBeNull()
  })

  it('a round is finished only after Into the bowl', () => {
    const v = visitOn(freshState(), D1)
    const r = startRound(v.state, v.visit, seq(0, 0))
    expect(() => finishRound(r.state, r.visit, tapSource(r.board).board)).toThrow()
  })
})

describe('builder controls (BK-92)', () => {
  it('start at a chosen level, kept on the same day (acceptance 6)', () => {
    const s = startAtLevel(state({ level: 2, climb: 2, stars: 1 }), 5, D2)
    expect(s).toMatchObject({
      level: 5,
      climb: 0,
      fall: 0,
      stars: 1,
      reachedLevel4: true,
      lastVisitDay: D2,
    })
    const v = startVisit(s, D2)
    expect(v.state.level).toBe(5)
    const r = startRound(v.state, v.visit, seq(0.6, 0.9))
    expect(r.round.measures.length).toBeGreaterThanOrEqual(2)
    expect(() => startAtLevel(s, 6, D2)).toThrow()
    expect(() => startAtLevel(s, 0, D2)).toThrow()
    expect(startAtLevel(freshState(), 3, D1).reachedLevel4).toBe(false)
  })

  it('start over clears the stall', () => {
    expect(startOver()).toEqual(freshState())
  })
})
