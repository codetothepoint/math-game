import { describe, expect, it } from 'vitest'
import {
  bandOf,
  equality,
  finishBatch,
  FIXED,
  frac,
  freshState,
  nextBatch,
  POOL,
  readState,
  seededRandom,
  serializeState,
  SLATE_LINES,
  smudged,
  startAtLevel,
  startVisit,
  toText,
  withUnfinished,
  boardOf,
  bake,
  exactCount,
  scalarPiles,
  type BakeryState,
  type Batch,
  type BatchEnd,
  type Level,
  type MeasureId,
} from '../../src/stalls/bakery/logic/index.ts'

const random = seededRandom(2)

/** The measure and count that make a round's amount. */
function right(b: Batch): MeasureId[] {
  for (const m of scalarPiles(b.round)) {
    const n = exactCount(b.round.amount, m)
    if (n !== null) return Array<MeasureId>(n).fill(m)
  }
  throw new Error('no right answer')
}
/** One value short, or for a single value the wrong amount: never the amount. */
const missed = (b: Batch): MeasureId[] => {
  const r = right(b)
  return r.length > 1 ? r.slice(1) : [...r, ...r]
}

/** Plays drawn rounds: 'p' proper, 'm' a miss. */
function play(state: BakeryState, script: string): { state: BakeryState; ends: BatchEnd[] } {
  const ends: BatchEnd[] = []
  for (const c of script) {
    const b = nextBatch(state, random)
    const end = finishBatch(state, b, c === 'p' ? right(b) : missed(b))
    expect(end.band === 'proper').toBe(c === 'p')
    ends.push(end)
    state = end.state
  }
  return { state, ends }
}

const on = (day: string, s = freshState()) => startVisit(s, day).state
/** A player who has met every level, at `level`. */
const at = (level: Level, more: Partial<BakeryState> = {}): BakeryState => ({
  ...freshState(),
  level,
  met: [1, 2, 4, 5],
  reachedLevel4: level >= 4,
  lastVisitDay: '2026-12-25',
  visited: true,
  ...more,
})

describe('which round comes next (BK-23, BK-25, BK-27)', () => {
  it('is the story round first, then random rounds without end', () => {
    let s = on('2026-12-25')
    const first = nextBatch(s, random)
    expect(first.round).toBe(FIXED[1])
    s = finishBatch(s, first, ['1/8', '1/8']).state
    for (let i = 0; i < 50; i++) {
      const b = nextBatch(s, random)
      expect(b.fixed).toBe(!s.met.includes(b.round.level))
      if (!b.fixed) expect(b.round.job).not.toBe(s.lastJob)
      s = finishBatch(s, b, right(b)).state
    }
    expect(s.level).toBe(5)
  })

  it('counts the story round toward nothing, but bakes and chalks it (BK-25)', () => {
    const s = on('2026-12-25')
    const end = finishBatch(s, nextBatch(s, random), ['1/8', '1/8'])
    expect(end.band).toBe('proper')
    expect(end.state).toMatchObject({ climb: 0, fall: 0, stars: 0, hintMisses: 0, met: [1] })
    expect(end.state.slate).toHaveLength(1)
    expect(end.starsEarned).toEqual([])
  })

  it('opens each level on its fixed round once, and a round left before Submit comes back', () => {
    let s = play(on('2026-12-25'), 'pppp').state
    expect(s.level).toBe(2)
    expect(nextBatch(s, random)).toMatchObject({ round: FIXED[2], fixed: true, counts: 'all' })
    expect(nextBatch(s, random).round).toBe(FIXED[2])
    s = play(s, 'm').state
    expect(s.met).toEqual([1, 2])
    expect(nextBatch(s, random).fixed).toBe(false)
  })
})

describe('the level (BK-80, BK-28)', () => {
  it('climbs on three proper loaves in a row, 1 to 2 to 4 to 5', () => {
    let s = play(on('2026-12-25'), 'p').state // the story round
    const seen: number[] = []
    for (let i = 0; i < 4; i++) {
      s = play(s, 'ppp').state
      seen.push(s.level)
    }
    expect(seen).toEqual([2, 4, 5, 5])
  })

  it('falls on three misses in a row, over the missing level 3, never below 1', () => {
    let s = at(5)
    const seen: number[] = []
    for (let i = 0; i < 4; i++) {
      s = play(s, 'mmm').state
      seen.push(s.level)
    }
    expect(seen).toEqual([4, 2, 1, 1])
  })

  it('starts the count over on the other result', () => {
    expect(play(at(2), 'ppmpp').state.level).toBe(2)
    expect(play(at(2), 'mmpmm').state.level).toBe(2)
  })
})

describe('Bake again (BK-141)', () => {
  it('is the same round, and after a proper loaf moves nothing', () => {
    const s = at(2, { climb: 2 - 1 })
    const b = nextBatch(s, random)
    const end = finishBatch(s, b, right(b))
    expect(end.again.round).toBe(b.round)
    let now = end.state
    let again = end.again
    for (const values of [right(b), missed(b), right(b), right(b)]) {
      const e = finishBatch(now, again, values)
      expect({ ...e.state, slate: null }).toEqual({ ...now, slate: null })
      now = e.state
      again = e.again
    }
  })

  it('counts after a miss', () => {
    const s = at(2)
    const b = nextBatch(s, random)
    const miss = finishBatch(s, b, missed(b))
    expect(miss.state.fall).toBe(1)
    const e = finishBatch(miss.state, miss.again, right(b))
    expect(e.state).toMatchObject({ climb: 1, fall: 0, stars: 1 })
  })

  it('moves no level when the miss before it moved the player down', () => {
    const s = at(4, { fall: 2 })
    const b = nextBatch(s, random)
    const miss = finishBatch(s, b, missed(b))
    expect(miss.state.level).toBe(2)
    const e = finishBatch(miss.state, miss.again, right(b))
    expect(e.state).toMatchObject({ level: 2, climb: 0, fall: 0, run: 1, stars: 1 })
  })

  it('never counts the story round, however often it is baked', () => {
    let s = on('2026-12-25')
    let b = nextBatch(s, random)
    for (const values of [['1/8'], ['1/8', '1/8'], ['1/8']] as MeasureId[][]) {
      const e = finishBatch(s, b, values)
      expect(e.state).toMatchObject({ climb: 0, fall: 0, hintMisses: 0, stars: 0 })
      s = e.state
      b = e.again
    }
  })
})

describe('the star meter (BK-82 to BK-86)', () => {
  it('gives the first star for the first proper loaf after the story round', () => {
    const { ends } = play(on('2026-12-25'), 'pmpp')
    expect(ends.map((e) => e.starsEarned)).toEqual([[], [], [1], []])
  })

  it('gives the second for five in a row at level 3 or above, across a level change', () => {
    const { ends } = play(at(4, { stars: 1 }), 'ppppp')
    expect(ends.map((e) => e.starsEarned.join())).toEqual(['', '', '', '', '2'])
    expect(play(at(4, { stars: 1 }), 'ppppmpppp').state.stars).toBe(1)
    expect(play(at(2, { stars: 1 }), 'ppp').state.run).toBe(0)
  })

  it('gives the third for three proper loaves first thing on a later day, over that day’s visits', () => {
    let s = on('2026-12-26', at(5, { stars: 2 }))
    expect(s.dayCheck).toEqual({ day: '2026-12-26', decide: 'earn', rounds: 0 })
    s = play(s, 'pp').state
    s = on('2026-12-26', s)
    const { state, ends } = play(s, 'p')
    expect(ends[0]!.starsEarned).toEqual([3])
    expect(state.dayCheck).toBeNull()
  })

  it('asks for both the second star and level 4 before that check starts', () => {
    expect(on('2026-12-26', at(2, { stars: 2 })).dayCheck).toBeNull()
    expect(on('2026-12-26', at(4, { stars: 1 })).dayCheck).toBeNull()
  })

  it('drops the third star on a miss among a later day’s first three, and not after them', () => {
    const s = on('2026-12-26', at(5, { stars: 3 }))
    expect(play(s, 'pm').state.stars).toBe(2)
    expect(play(s, 'pppm').state.stars).toBe(3)
  })

  it('leaves the day’s check alone for a repeat that counts toward nothing', () => {
    const s = on('2026-12-26', at(5, { stars: 3 }))
    const b = nextBatch(s, random)
    const end = finishBatch(s, b, right(b))
    expect(finishBatch(end.state, end.again, missed(b)).state.dayCheck?.rounds).toBe(1)
  })
})

describe('returning (BK-81, BK-140)', () => {
  const half = (s: BakeryState): BakeryState => {
    const b = nextBatch(s, random)
    return withUnfinished(
      s,
      b,
      {
        terms: [
          ['given', scalarPiles(b.round)[0]!],
          ['placed', null],
        ],
        pluses: ['placed'],
      },
      true,
    )
  }

  it('keeps the level and the board on the same day', () => {
    const s = half(at(4, { climb: 2 }))
    const v = startVisit(s, '2026-12-25')
    expect(v.laterDay).toBe(false)
    expect(v.state).toBe(s)
    expect(boardOf(v.state.unfinished!)!.terms).toHaveLength(2)
  })

  it('starts a level down on a later day, the counts over and the board put away', () => {
    const v = startVisit(half(at(4, { climb: 2, fall: 1 })), '2026-12-26')
    expect(v).toMatchObject({
      laterDay: true,
      state: { level: 2, climb: 0, fall: 0, unfinished: null, lastVisitDay: '2026-12-26' },
    })
    expect(startVisit(at(1), '2026-12-26').state.level).toBe(1)
  })

  it('treats an earlier date as the same day and never moves the stored day back', () => {
    expect(startVisit(at(5), '2026-12-01').state).toMatchObject({
      level: 5,
      lastVisitDay: '2026-12-25',
    })
  })

  it('counts a visit as the first until a round has been submitted (BK-132)', () => {
    const s = on('2026-12-25')
    expect(startVisit(s, '2026-12-25').first).toBe(true)
    expect(startVisit(play(s, 'm').state, '2026-12-25').first).toBe(false)
  })

  it('counts misses for the hint across levels (BK-87)', () => {
    expect(play(at(4, { fall: 1 }), 'mmm').state.hintMisses).toBe(3)
    expect(play(at(4), 'mmp').state.hintMisses).toBe(0)
  })
})

describe('the builder (BK-92, BK-140)', () => {
  it('starts at a level on its fixed round, which Play the same day keeps', () => {
    for (const l of [1, 2, 4, 5] as const) {
      const s = startVisit(startAtLevel(at(4), l, '2026-12-27'), '2026-12-27').state
      expect(s.level).toBe(l)
      expect(s.reachedLevel4).toBe(true)
      expect(nextBatch(s, random)).toMatchObject({ round: FIXED[l], fixed: true })
    }
  })
})

describe('the oven (BK-40 to BK-46)', () => {
  it.each([
    [frac(1), 'proper'],
    [frac(99, 100), 'flat'],
    [frac(3, 4), 'flat'],
    [frac(74, 100), 'pancake'],
    [frac(101, 100), 'tight'],
    [frac(5, 4), 'tight'],
    [frac(126, 100), 'brick'],
  ] as const)('bakes %o of the amount %s', (r, band) => {
    expect(bandOf(r, frac(1))).toBe(band)
  })

  it('bakes a mix by its total (BK-46)', () => {
    const r = POOL[5][2]!.find((x) => x.piles.length === 3)!
    expect(bake(r, ['1/2', '1/8', '1/8']).band).toBe('proper')
    expect(bake(r, ['1/2', '1/8']).line).toBe('Not yet. A bit flat.')
  })

  it('says to try the other measure only when the one used can never make it (BK-44)', () => {
    const two = POOL[5][0]!.find((x) => x.piles.length === 3)!
    const three = POOL[5][0]!.find((x) => x.piles.length === 4)!
    expect(bake(two, ['1/2']).line).toBe('Not yet. Try the other measure.')
    expect(bake(three, ['1/2']).line).toBe('Not yet. Try another measure.')
    expect(bake(two, ['1/8']).line).toBe("Not yet. That's a pancake.")
    expect(bake(two, ['1/2', '1/8']).line).toBe("Not yet. That's a brick.")
    // Below level 5 there is always a way with what is on the bench, so it is never said there.
    for (const level of [1, 2, 4] as const)
      for (const round of POOL[level].flat())
        for (const m of scalarPiles(round))
          for (const n of [1, 2, 3])
            expect(bake(round, Array<MeasureId>(n).fill(m)).line).not.toMatch(/measure/)
  })
})

describe('the slate (BK-70, BK-71)', () => {
  const text = (l: ReturnType<typeof equality>) =>
    l && `${toText(l.left)} = ${l.right.map(toText).join(' + ')}`

  it('writes a count of one measure, or the mix as entered, never reduced', () => {
    expect(text(equality(frac(3, 4), Array<MeasureId>(6).fill('1/8')))).toBe('3/4 = 6/8')
    expect(text(equality(frac(6, 8), ['1/4', '1/4', '1/4']))).toBe('6/8 = 3/4')
    expect(text(equality(frac(3, 4), ['1/2', '1/8', '1/8']))).toBe('3/4 = 1/2 + 1/8 + 1/8')
    expect(equality(frac(2, 3), ['1/3', '1/3'])).toBeNull()
  })

  it('keeps the latest four, a repeat moving to the bottom', () => {
    const s = play(at(4), 'pppppppppppp').state
    expect(s.slate).toHaveLength(SLATE_LINES)
    const lines = s.slate.map(text)
    expect(new Set(lines).size).toBe(SLATE_LINES)
  })

  it('smudges what the round asks for, by value', () => {
    const l = equality(frac(6, 8), ['1/4', '1/4', '1/4'])!
    expect(smudged(l, frac(3, 4))).toBe(true)
    expect(smudged(l, frac(1, 2))).toBe(false)
  })
})

describe('the stored state (BK-90, BK-91)', () => {
  it('comes back exactly, with a round half built', () => {
    let s = play(on('2026-12-25'), 'pppppppmpp').state
    const b = nextBatch(s, random)
    s = withUnfinished(
      s,
      b,
      {
        terms: [
          ['given', null],
          ['placed', scalarPiles(b.round)[0]!],
        ],
        pluses: ['placed'],
      },
      true,
    )
    expect(readState(serializeState(s))).toEqual(s)
  })

  it('tells the story round from the drawn round of the same job', () => {
    for (const round of [FIXED[1], POOL[1][3]![0]!]) {
      const s = withUnfinished(
        on('2026-12-25'),
        { round, fixed: false, counts: 'nothing' },
        {
          terms: [
            ['given', '1/8'],
            ['given', null],
          ],
          pluses: ['given'],
        },
        false,
      )
      expect(readState(serializeState(s))!.unfinished!.round).toBe(round)
    }
  })

  it('puts away only a round that can’t be read back', () => {
    const s = { ...play(on('2026-12-25'), 'pp').state }
    const text = JSON.stringify({ ...JSON.parse(serializeState(s)), unfinished: { level: 9 } })
    expect(readState(text)).toEqual({ ...s, unfinished: null })
  })

  it.each(['', 'null', '[]', '{}', '{"v":5}', '{"v":4}', 'not json'])('refuses %j', (text) => {
    expect(readState(text)).toBeNull()
  })

  const v1 = {
    v: 3,
    level: 5,
    climb: 7,
    fall: 0,
    hintMisses: 0,
    run: 4,
    stars: 2,
    reachedLevel4: true,
    lastVisitDay: '2026-12-24',
    visited: true,
    slate: [
      { left: [3, 4], right: [6, 8], unit: 'cup' },
      { left: [3, 4], right: [9, 12], unit: 'dozen' },
    ],
    taught: {
      card: true,
      measures: { half: true, third: true, quarter: true, eighth: true },
      slate: true,
      egg: true,
      oldCard: true,
    },
    lastRound: { level: 5, amount: [1, 2], unit: 'cup', measures: ['quarter', 'third'] },
    dayCheck: { day: '2026-12-24', decide: 'earn', rounds: 1 },
  }

  it('reads what build v1 kept, and opens on the fixed round of that level', () => {
    const s = readState(JSON.stringify(v1))!
    expect(s).toMatchObject({
      level: 5,
      climb: 7,
      run: 4,
      stars: 2,
      reachedLevel4: true,
      lastVisitDay: '2026-12-24',
      visited: true,
      met: [],
      plusUsed: false,
      lastJob: '1/2:1/3,1/4',
      dayCheck: { day: '2026-12-24', decide: 'earn', rounds: 1 },
      unfinished: null,
    })
    expect(s.slate).toHaveLength(2)
    expect('taught' in s).toBe(false)
    expect(nextBatch(s, random).round).toBe(FIXED[5])
    expect(readState(serializeState(s))).toEqual(s)
  })

  it('reads v1’s egg level as level 2, and its older versions', () => {
    expect(readState(JSON.stringify({ ...v1, level: 3 }))!.level).toBe(2)
    const old = { ...v1, visited: undefined, lastRound: undefined, dayCheck: undefined }
    expect(readState(JSON.stringify({ ...old, v: 1 }))).toMatchObject({
      visited: true,
      lastJob: null,
      dayCheck: null,
    })
  })
})
