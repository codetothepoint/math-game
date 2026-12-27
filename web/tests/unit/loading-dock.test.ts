// specs/stalls/w04-loading-dock.md LD-51: the rules of the loads, the lifts, the coal and the results, and every crate.
import { describe, expect, it } from 'vitest'
import {
  boardOf,
  canLift,
  canSubmit,
  COAL,
  drawRound,
  finishJob,
  FIXED,
  freshState,
  hooks,
  judge,
  LEVELS,
  mostEach,
  nameOf,
  newBoard,
  nextJob,
  NO_COAL,
  POOL,
  pull,
  RANGE,
  readState,
  RESULT,
  roundFor,
  sentEarly,
  serializeState,
  share,
  spent,
  startAtLevel,
  started,
  startVisit,
  turnTo,
  WHEELS,
  withUnfinished,
  type Board,
  type DockState,
  type Level,
  type Round,
} from '../../src/stalls/loading-dock/logic/index.ts'
import {
  deal,
  fitIn,
  roomFor,
  setOf,
  setOut,
  worth,
} from '../../src/stalls/loading-dock/view/pieces.js'
import { seededRandom } from '../../src/stalls/shared/random.ts'

const lift = (b: Board, n: number): Board => pull(turnTo(b, n))
const lifts = (round: Round, ...all: number[]): Board => all.reduce(lift, newBoard(round))
/** One lift for each digit that isn't 0, the largest first. */
const digits = (n: number): number[] =>
  String(n)
    .split('')
    .map((d, i, all) => Number(d) * 10 ** (all.length - 1 - i))
    .filter(Boolean)
const EVERY = LEVELS.flatMap((level) =>
  [FIXED[level].load, ...POOL[level]].map((load) => roundFor(level, load)),
)

describe('§3: the rounds', () => {
  it('every load a level can draw is inside its range, gives more than ten each, and has no 0 in the answer', () => {
    for (const { level, load } of EVERY) {
      const { crates, trucks } = RANGE[level]
      const { each, left } = share(load)
      const name = nameOf(load)
      expect(load.crates, name).toBeGreaterThanOrEqual(crates[0])
      expect(load.crates, name).toBeLessThanOrEqual(crates[1])
      expect(load.trucks, name).toBeGreaterThanOrEqual(trucks[0])
      expect(load.trucks, name).toBeLessThanOrEqual(trucks[1])
      expect(each, name).toBeGreaterThan(10)
      expect(String(each), name).not.toContain('0')
      expect(each, name).toBeLessThanOrEqual(mostEach(level, load.trucks))
      expect(each, name).toBeLessThan(10 ** WHEELS[level])
      if (level === 1) expect(left, name).toBe(0)
    }
  })

  it('LD-04: one lift for each digit fits the coal, with at least one lump over, and it all comes out right', () => {
    for (const round of EVERY) {
      const { each, left } = share(round.load)
      const b = lifts(round, ...digits(each))
      expect(b.coal, nameOf(round.load)).toBeGreaterThanOrEqual(1)
      expect([b.each, b.left]).toEqual([each, left])
      expect(judge(b).outcome).toBe('right')
      expect(newBoard(round).coal).toBe(COAL[round.level])
    }
  })

  it('LD-14: draws never repeat the last load, leave something over two times in three, and spread over the trucks', () => {
    for (const level of LEVELS) {
      const random = seededRandom(level)
      const trucks = new Map<number, number>()
      let last: string | null = null
      let over = 0
      const n = 2000
      for (let i = 0; i < n; i++) {
        const { load } = drawRound(level, last, random)
        expect(nameOf(load)).not.toBe(last)
        last = nameOf(load)
        trucks.set(load.trucks, (trucks.get(load.trucks) ?? 0) + 1)
        if (share(load).left) over++
      }
      expect(over / n).toBeCloseTo(level === 1 ? 0 : 2 / 3, 1)
      const [from, to] = RANGE[level].trucks
      for (let t = from; t <= to; t++) expect(trucks.get(t), String(t)).toBeGreaterThan(n * 0.03)
    }
  })
})

describe('§2: lifts and coal', () => {
  const round = FIXED[3] // 137 for 4 trucks

  it('LD-02: a lift gives every truck the same, burns a lump, and the wheels start again at 0', () => {
    const b = lift(newBoard(round), 30)
    expect(b).toMatchObject({ each: 30, left: 17, coal: 3, set: 0 })
    expect(b.lifts).toEqual([{ each: 30, takes: 120, through: true, left: 17 }])
    expect(lift(b, 4)).toMatchObject({ each: 34, left: 1, coal: 2 })
  })

  it('LD-03: too many puts everything back and burns one lump; exactly enough goes through', () => {
    const b = lift(newBoard(round), 40)
    expect(b).toMatchObject({ each: 0, left: 137, coal: 3, set: 0 })
    expect(b.lifts[0]).toMatchObject({ takes: 160, through: false, left: 137 })
    expect(lift(newBoard(round), 34).lifts[0]?.through).toBe(true)
    expect(lift(newBoard(round), 35).lifts[0]?.through).toBe(false)
    expect(lift(newBoard(FIXED[1]), 13)).toMatchObject({ each: 13, left: 0 })
  })

  it('LD-03: the hooks fill one after another, and the last ones run short', () => {
    expect(hooks(round.load, 40, 137)).toEqual([40, 40, 40, 17])
    expect(hooks(round.load, 100, 137)).toEqual([100, 37, 0, 0])
    expect(hooks(round.load, 30, 137)).toEqual([30, 30, 30, 30])
  })

  it('LD-05: the lever is live with a number on the wheels and coal in the bin', () => {
    const b = newBoard(round)
    expect(canLift(b)).toBe(false)
    expect(pull(b)).toBe(b)
    expect(canLift(turnTo(b, 1))).toBe(true)
    const out = lifts(round, 40, 40, 40, 40)
    expect(out.coal).toBe(0)
    expect(turnTo(out, 5)).toBe(out)
  })

  it('LD-07, LD-08: Submit has something to do with a number to lift or a loaded truck, and the round is over with the coal gone', () => {
    const b = newBoard(round)
    expect(canSubmit(b)).toBe(false)
    expect(canSubmit(turnTo(b, 4))).toBe(true)
    expect(canSubmit(lift(b, 40))).toBe(false)
    const one = lift(b, 10)
    expect(canSubmit(one)).toBe(true)
    // With the coal gone and more to share it is over, loaded or not.
    const none = lifts(round, 99, 98, 97, 96)
    expect([none.each, spent(none), canSubmit(none), judge(none).outcome]).toEqual([
      0,
      true,
      false,
      'short',
    ])
    const some = lifts(round, 30, 99, 98, 97)
    expect([some.each, spent(some), judge(some).line]).toEqual([30, true, NO_COAL])
    // With the coal gone and the load well shared, the player sends it.
    const all = lifts(round, 40, 30, 3, 1)
    expect([all.coal, spent(all), canSubmit(all)]).toEqual([0, false, true])
    expect([spent(one), spent(b)]).toEqual([false, false])
    // LD-16: in the teaching round it waits until there is no more to share, a number on the wheels or not.
    expect(canSubmit(one, true)).toBe(false)
    expect(canSubmit(turnTo(one, 4), true)).toBe(false)
    expect(canSubmit(lift(b, 34), true)).toBe(true)
  })

  it('crates on the trucks and the platform always add up to the boat’s, whatever is lifted', () => {
    const random = seededRandom(8)
    for (let i = 0; i < 3000; i++) {
      const { level, load } = EVERY[Math.floor(random() * EVERY.length)]!
      let b = newBoard(roundFor(level, load))
      while (b.coal) {
        b = lift(b, 1 + Math.floor(random() ** 3 * (10 ** WHEELS[level] - 1)))
        expect(b.each * load.trucks + b.left).toBe(load.crates)
        expect(b.left).toBeGreaterThanOrEqual(0)
      }
    }
  })
})

describe('§4: the result', () => {
  it('is right exactly when fewer are left than there are trucks, one either side', () => {
    const at = (left: number, coal = 2) =>
      judge({ load: { crates: 100, trucks: 6 }, each: 1, left, coal })
    expect([0, 5, 6, 7].map((n) => at(n).outcome)).toEqual(['right', 'right', 'short', 'short'])
    // LD-08: with no coal for another lift, she says so.
    expect(at(6).line).toBe(RESULT.short)
    expect(at(6, 0).line).toBe(NO_COAL)
    expect(at(5, 0).line).toBe(RESULT.right)
  })
})

describe('the crates themselves', () => {
  it('LD-01: any number is set out in stacks, rows and single ones, and fits its box', () => {
    for (const [w, h] of [
      [28, 190],
      [72, 160],
      [240, 48],
      [600, 90],
    ] as const)
      for (const ways of [[false], [false, true]])
        for (let n = 1; n < 1000; n += 7) {
          const fit = fitIn({ w, h }, roomFor(n), 16, ways)
          if (!fit) continue
          const all = setOut(n, fit)
          expect(worth(all)).toBe(n)
          for (const p of all) {
            const half = p.kind === 'one' ? p.u / 2 : p.u * 5
            expect(p.x + (p.a ? p.u / 2 : half), String(n)).toBeLessThanOrEqual(w + 0.01)
            expect(p.y + (p.a || p.kind === 'stack' ? half : p.u / 2)).toBeLessThanOrEqual(h + 0.01)
            expect(Math.min(p.x, p.y)).toBeGreaterThan(0)
          }
        }
  })

  it('LD-02: every crate goes to a hook or stays, a stack or row is opened only where it must be, and what stays needs no tidying', () => {
    const fit = fitIn({ w: 600, h: 90 }, roomFor(999), 14, [false])!
    const random = seededRandom(5)
    for (let i = 0; i < 4000; i++) {
      const trucks = 2 + Math.floor(random() * 8)
      const left = 10 + Math.floor(random() * 990)
      const each = 1 + Math.floor(random() * (left / trucks) * 1.4)
      const amounts = hooks({ crates: left, trucks }, each, left)
      const { hooks: on, rest, open } = deal(setOut(left, fit), amounts)
      expect(on.map(worth)).toEqual(amounts)
      expect(on.map((h) => h.length)).toEqual(
        amounts.map((n) => Object.values(setOf(n)).reduce((a, b) => a + b, 0)),
      )
      const stays = left - amounts.reduce((a, b) => a + b, 0)
      expect(worth(rest)).toBe(stays)
      expect(rest.map((p) => p.kind)).toEqual(setOut(stays, fit).map((p) => p.kind))
      if (each % 10 === 0 && each < 100 && (each / 10) * trucks <= setOf(left).row)
        expect(open).toBe(0)
    }
  })
})

describe('§3, LD-50: what is kept, and what a round moves', () => {
  const DAY = '2000-01-01'
  const at = (level: Level, more: Partial<DockState> = {}): DockState => ({
    ...startAtLevel(freshState(), level, DAY),
    met: LEVELS,
    ...more,
  })
  const play = (state: DockState, right: boolean): DockState => {
    const job = nextJob(state, seededRandom(state.climb * 7 + state.fall + 1))
    const { each } = share(job.round.load)
    return finishJob(state, job, lift(newBoard(job.round), right ? each : 1)).state
  }

  it('LD-16: the first round ever opens with ten on the wheels and counts toward nothing, again or not', () => {
    const job = nextJob(freshState(), seededRandom(1))
    expect(job).toEqual({ round: FIXED[1], first: true, counts: 'nothing', missed: false })
    const b = newBoard(job.round)
    expect([b.set, started(job, b), canLift(b)]).toEqual([10, false, true])
    const end = finishJob(freshState(), job, lifts(job.round, 10, 3))
    expect(end.result.outcome).toBe('right')
    expect(end.state).toMatchObject({ level: 1, climb: 0, fall: 0, met: [1], lastLoad: '52/4' })
    expect(end.again.counts).toBe('nothing')
    const miss = finishJob(freshState(), job, lifts(job.round, 10))
    expect(miss.state).toMatchObject({ climb: 0, fall: 0 })
  })

  it('the first rounds of levels 2 and 3 are fixed, and count', () => {
    for (const level of [2, 3] as const) {
      const state = startAtLevel(freshState(), level, DAY)
      const job = nextJob(state, seededRandom(1))
      expect(job).toEqual({ round: FIXED[level], first: true, counts: 'all', missed: false })
      const { each } = share(job.round.load)
      expect(finishJob(state, job, lift(newBoard(job.round), each)).state.climb).toBe(1)
    }
  })

  it('BK-80: three right climb, three misses fall, and a climb from level 3 stays there', () => {
    const three = (level: Level, right: boolean) =>
      play(play(play(at(level), right), right), right).level
    expect([three(1, true), three(2, true), three(3, true)]).toEqual([2, 3, 3])
    expect([three(1, false), three(2, false), three(3, false)]).toEqual([1, 1, 2])
  })

  it('LD-22: sent too soon, then finished, moves what a miss and Load it again do, from anywhere on the ladder', () => {
    const load = { crates: 137, trucks: 4 }
    for (const level of LEVELS)
      for (const fall of [0, 1, 2])
        for (const climb of [0, 1, 2])
          for (const counts of ['all', 'no level', 'nothing'] as const) {
            const state = at(level, { climb, fall })
            const round = roundFor(level, level === 3 ? load : FIXED[level].load)
            const job = { round, first: true, counts, missed: false }
            const { each } = share(round.load)
            const early = sentEarly(state, job)
            const one = finishJob(state, job, lifts(round, 1))
            expect(early.state).toEqual(one.state)
            expect(early.job).toEqual({ ...one.again, missed: true })
            // Sent too soon again, it is the same miss.
            expect(sentEarly(early.state, early.job)).toEqual(early)
            const right = finishJob(early.state, early.job, lifts(round, 1, each - 1))
            const again = finishJob(one.state, one.again, lifts(round, each))
            expect(right.state).toEqual(again.state)
            expect(right.again).toEqual(again.again)
            // And so it is where the coal runs out after it.
            const out = finishJob(early.state, early.job, lifts(round, 1))
            expect(out.state).toEqual(early.state)
            expect(out.again).toEqual({ ...early.job, missed: false })
          }
  })

  it('a lift that was too many is no miss', () => {
    const state = at(3)
    const job = {
      round: roundFor(3, { crates: 137, trucks: 4 }),
      first: false,
      counts: 'all' as const,
      missed: false,
    }
    expect(finishJob(state, job, lifts(job.round, 40, 30, 4)).state).toMatchObject({
      climb: 1,
      fall: 0,
    })
  })

  it('BK-81: a later day starts one level down with the round put away', () => {
    const job = nextJob(at(3), seededRandom(2))
    const kept = withUnfinished(at(3), job, newBoard(job.round))
    expect(startVisit(kept, DAY).state).toBe(kept)
    expect(startVisit(kept, '2000-01-02').state).toMatchObject({ level: 2, unfinished: null })
  })

  it('GF-10: an unfinished round comes back as it was, lifts, coal and wheels', () => {
    const random = seededRandom(4)
    for (const level of LEVELS)
      for (let i = 0; i < 300; i++) {
        const state = at(level)
        const job = nextJob(i ? state : { ...state, met: [] }, random)
        let b = newBoard(job.round)
        for (let n = Math.floor(random() * (COAL[level] + 1)); n > 0; n--)
          b = lift(b, 1 + Math.floor(random() * 60))
        b = turnTo(b, Math.floor(random() * 90))
        const back = readState(serializeState(withUnfinished(state, job, b)))!
        expect(boardOf(back.unfinished!)).toEqual(b)
        expect(back.unfinished).toMatchObject({ ...job })
      }
  })

  it('BK-91: what can’t be read gives nothing, and a round that can’t is put away by itself', () => {
    for (const text of [
      '',
      '{',
      '[]',
      '{"v":2}',
      serializeState(at(1)).replace('"level":1', '"level":7'),
    ])
      expect(readState(text)).toBeNull()
    const job = nextJob(at(3), seededRandom(2))
    const text = serializeState(withUnfinished(at(3), job, newBoard(job.round)))
    for (const [from, to] of [
      ['"set":0', '"set":1000'],
      ['"lifts":[]', '"lifts":[0]'],
      ['"lifts":[]', '"lifts":[9,9,9,9,9]'],
      ['"opens":0', '"opens":3'],
      ['"missed":false', '"missed":2'],
      [`"load":"${nameOf(job.round.load)}"`, '"load":"92/8"'],
    ] as const) {
      expect(text).toContain(from)
      expect(readState(text.replace(from, to))).toMatchObject({ level: 3, unfinished: null })
    }
  })
})
