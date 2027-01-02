// specs/stalls/w04-loading-dock.md LD-51: the rules of the loads, the lifts, the small problems and the climb, and every crate.
import { describe, expect, it } from 'vitest'
import {
  boardFrom,
  boardOf,
  canDraw,
  canPull,
  canSend,
  CARGOES,
  choose,
  complete,
  dealt,
  drawRound,
  enough,
  fewest,
  finished,
  finishJob,
  FITS,
  FIXED,
  freshState,
  hooks,
  judge,
  LEVELS,
  live,
  mostEach,
  nameOf,
  newBoard,
  newLeftovers,
  nextJob,
  openWheels,
  pageOf,
  pilesOf,
  pull,
  pulls,
  RANGE,
  readState,
  roundFor,
  send,
  serializeState,
  share,
  startAtLevel,
  started,
  startVisit,
  turnTo,
  WAYS,
  WHEELS,
  withUnfinished,
  writing,
  type Board,
  type DockState,
  type Job,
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
import { allOf, someOf } from '../dock-loads.ts'

const lift = (b: Board, n: number): Board => pull(turnTo(b, n))
const lifts = (round: Round, ...all: number[]): Board => all.reduce(lift, newBoard(round))
/** The parts of a number, one for each digit that isn't 0, the largest first. */
const digits = (n: number): number[] =>
  String(n)
    .split('')
    .map((d, i, all) => Number(d) * 10 ** (all.length - 1 - i))
    .filter(Boolean)
const EVERY = LEVELS.flatMap((level) =>
  [FIXED[level].load, ...someOf(level)].map((load) => roundFor(level, load)),
)
/** LD-20: writes what every truck got, where the player has to. */
const write = (b: Board, n = b.each): Board => (writing(b) ? send(turnTo(b, n)) : b)
const sum = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0)

/** Everything on the docket, the signs and the plates is true, and adds up to the boat's crates. */
function isTrue(b: Board): void {
  const { crates, trucks } = b.load
  const open = openWheels(b)
  const all = [
    b.each * trucks + b.left === crates,
    sum(b.piles) === b.left,
    sum(b.lifts) === b.each,
    b.piles.length === 1 || b.piles.every((n) => n > 0),
    open.every((is, i) => is === (writing(b) || 10 ** (open.length - 1 - i) * trucks <= live(b))),
    // While there is something to share the ones are open, so there is always a next thing to do.
    finished(b) === b.left < trucks,
    finished(b) || open.at(-1) === true,
    // LD-20: the plates say what every truck got, or nothing yet, and the number to write is always one the wheels can set.
    writing(b) === (b.left < trucks && !b.written),
    b.each < 10 ** b.wheels,
  ]
  for (const rows of [3, 4]) {
    const { done, live: now, waiting, left } = pageOf(b, rows)
    all.push(
      sum(done.map((d) => d.crates)) + (now ?? 0) + sum(waiting) + (left ?? 0) === crates,
      sum(done.map((d) => d.each)) === b.each,
      done.every((d) => d.each * trucks === d.crates),
      done.length + 1 + waiting.length <= rows,
      (now === null) === finished(b) && (left !== null) === finished(b),
    )
  }
  if (all.includes(false)) expect.fail(`${JSON.stringify(b)} ${all.join(' ')}`)
}

describe('§3: the rounds', () => {
  it('every load a level can draw is inside its range and gives more than ten each, with two digits or more that aren’t 0', () => {
    for (const { level, load } of LEVELS.flatMap((l) =>
      [FIXED[l].load, ...allOf(l)].map((load) => ({ level: l, load })),
    )) {
      const { crates, trucks } = RANGE[level]
      const { each, left } = share(load)
      const name = nameOf(load)
      expect(load.crates, name).toBeGreaterThanOrEqual(crates[0])
      expect(load.crates, name).toBeLessThanOrEqual(crates[1])
      expect(load.trucks, name).toBeGreaterThanOrEqual(trucks[0])
      expect(load.trucks, name).toBeLessThanOrEqual(trucks[1])
      expect(each, name).toBeGreaterThan(10)
      expect(digits(each).length, name).toBeGreaterThan(1)
      if (level < 4) expect(String(each), name).not.toContain('0')
      expect(each, name).toBeLessThanOrEqual(mostEach(load))
      expect(each, name).toBeLessThan(10 ** WHEELS[level])
      if (level === 1) expect(left, name).toBe(0)
    }
  })

  it('LD-13: what a level can draw is said by its rule alone, and level 5 draws all that level 4 does', () => {
    for (const load of allOf(4)) expect(canDraw(5, load)).toBe(true)
    expect(canDraw(3, { crates: 415, trucks: 4 })).toBe(false) // 103
    expect(canDraw(4, { crates: 415, trucks: 4 })).toBe(true)
    // One digit that isn't 0 leaves nothing to split: 400 for 4, and 100 each of a thousand.
    for (const [crates, trucks] of [
      [400, 4],
      [803, 4],
      [1003, 5],
      [99, 9],
      [10000, 4],
      [1326, 10],
      [1326.5, 6],
      [Number.NaN, 6],
    ] as const)
      expect(canDraw(5, { crates, trucks }), String(crates)).toBe(false)
  })

  it('LD-13: at level 1 the load is already in two piles, the tens of the answer and its ones', () => {
    expect(pilesOf(1, { crates: 52, trucks: 4 })).toEqual([40, 12])
    expect(pilesOf(2, { crates: 75, trucks: 6 })).toEqual([75])
    for (const { level, load } of EVERY) {
      const piles = pilesOf(level, load)
      expect(sum(piles)).toBe(load.crates)
      if (level > 1) continue
      const [tens = 0, ones = 0] = piles
      expect((tens / load.trucks) % 10).toBe(0)
      expect(ones / load.trucks).toBeGreaterThan(0)
      expect(ones / load.trucks).toBeLessThan(10)
      expect(Number.isInteger(ones / load.trucks)).toBe(true)
    }
  })

  it('LD-14: draws never repeat the last load, leave something over two times in three, and spread over the trucks', () => {
    for (const level of LEVELS) {
      const random = seededRandom(level)
      const trucks = new Map<number, number>()
      let last: string | null = null
      let over = 0
      let zeros = 0
      let big = 0
      const n = level > 4 ? 900 : 2000
      for (let i = 0; i < n; i++) {
        const { load } = drawRound(level, last, random)
        expect(nameOf(load)).not.toBe(last)
        last = nameOf(load)
        trucks.set(load.trucks, (trucks.get(load.trucks) ?? 0) + 1)
        if (share(load).left) over++
        if (String(share(load).each).includes('0')) zeros++
        if (load.crates > 999) big++
      }
      expect(over / n).toBeCloseTo(level === 1 ? 0 : 2 / 3, 1)
      expect(zeros / n).toBeCloseTo(level < 4 ? 0 : 1 / 3, 1)
      expect(big / n).toBeCloseTo(level < 5 ? 0 : 1 / 2, 1)
      const [from, to] = RANGE[level].trucks
      for (let t = from; t <= to; t++) expect(trucks.get(t), String(t)).toBeGreaterThan(n * 0.03)
    }
  })
})

describe('§2: a good lift breaks the problem in two', () => {
  const round = FIXED[3] // 137 for 4 trucks

  it('LD-02: 137 splits into 120, done, and 17, and 17 into 16 and 1, that can’t go round', () => {
    const b = lift(newBoard(round), 30)
    expect(b).toMatchObject({ each: 30, left: 17, piles: [17], set: 0, over: 0, stuck: null })
    expect(pageOf(b, 3)).toEqual({
      done: [{ crates: 120, each: 30 }],
      live: 17,
      waiting: [],
      left: null,
    })
    expect(finished(b)).toBe(false)
    const end = lift(b, 4)
    expect(end).toMatchObject({ each: 34, left: 1 })
    expect(pageOf(end, 3)).toMatchObject({ live: null, left: 1 })
    expect(finished(end)).toBe(true)
    expect(judge(end)).toMatchObject({ right: true, best: true, each: 34, left: 1 })
    // Nothing more can be set or lifted.
    expect(lift(end, 1)).toBe(end)
  })

  it('LD-13: at level 1 the crane takes from the first pile only, and the second comes when that is done', () => {
    const b = newBoard(FIXED[1])
    expect([b.piles, live(b)]).toEqual([[40, 12], 40])
    expect(enough(b, 11)).toBe(false)
    expect(lift(b, 13)).toMatchObject({ each: 0, over: 0, stuck: 13, piles: [40, 12] })
    // The whole load has enough for 13 each, so it is no mistake. For 14 it has not.
    expect(lift(b, 14)).toMatchObject({ each: 0, over: 1, stuck: 14 })
    const half = lift(b, 5)
    expect(half.piles).toEqual([20, 12])
    expect(pageOf(half, 3)).toMatchObject({ live: 20, waiting: [12] })
    expect(lift(half, 5).piles).toEqual([12])
    expect(lift(lift(b, 10), 3)).toMatchObject({ each: 13, left: 0, piles: [0] })
  })

  it('LD-03: too many changes nothing but the count of pulls, and the lever waits for another number', () => {
    const b = lift(newBoard(round), 40)
    expect(b).toMatchObject({ each: 0, left: 137, set: 40, over: 1, stuck: 40, lifts: [] })
    expect(canPull(b)).toBe(false)
    expect(pull(b)).toBe(b)
    expect(canPull(turnTo(b, 30))).toBe(true)
    // Any other number may be tried, and back at the one that ran short it waits again.
    expect(canPull(turnTo(b, 50))).toBe(true)
    expect(canPull(turnTo(turnTo(b, 30), 40))).toBe(false)
    // For the next problem it is forgotten.
    expect(lift(b, 30).stuck).toBeNull()
    expect([enough(b, 34), enough(b, 35)]).toEqual([true, false])
  })

  it('LD-03: the hooks fill one after another, and the last ones run short', () => {
    expect(hooks(round.load, 40, 137)).toEqual([40, 40, 40, 17])
    expect(hooks(round.load, 100, 137)).toEqual([100, 37, 0, 0])
    expect(hooks(round.load, 30, 137)).toEqual([30, 30, 30, 30])
  })

  it('LD-05: a wheel is shut where not even one of its crates goes round', () => {
    const b = newBoard(round)
    expect(openWheels(b)).toEqual([false, true, true])
    expect(openWheels(lift(b, 30))).toEqual([false, false, true])
    expect(openWheels(lifts(round, 30, 4))).toEqual([false, false, false])
    const at = (crates: number) => openWheels(newBoard(roundFor(3, { crates, trucks: 4 })))
    expect([at(399), at(400)].map((o) => o[0])).toEqual([false, true])
  })

  it('LD-11: where there would be too many lines the oldest done ones are put together, and it stays true', () => {
    const b = lifts(round, 10, 10)
    expect(pageOf(b, 3).done).toEqual([
      { crates: 40, each: 10 },
      { crates: 40, each: 10 },
    ])
    const c = lift(b, 10)
    expect(pageOf(c, 3)).toMatchObject({
      done: [
        { crates: 80, each: 20 },
        { crates: 40, each: 10 },
      ],
      live: 17,
    })
    expect(pageOf(lift(c, 4), 3)).toMatchObject({
      done: [
        { crates: 120, each: 30 },
        { crates: 16, each: 4 },
      ],
      left: 1,
    })
  })

  it('every number is true and adds up at every moment of thousands of games, and each can be finished', () => {
    const random = seededRandom(8)
    for (let i = 0; i < 4000; i++) {
      const round = EVERY[Math.floor(random() * EVERY.length)]!
      let b = newBoard(round)
      isTrue(b)
      for (let n = 0; !finished(b); n++) {
        const most = Math.floor(live(b) / b.load.trucks)
        // Now and then too many. After a while only what fits, and it always ends.
        const set = 1 + Math.floor(random() * most * (n < 12 ? 1.5 : 0.999))
        const was = b
        b = lift(b, set)
        isTrue(b)
        const good = set * b.load.trucks <= live(was)
        expect(b.lifts.length).toBe(was.lifts.length + (good ? 1 : 0))
        // LD-13: a number the whole load has enough for doesn't count.
        const counts = set * b.load.trucks > was.left
        if (!good && set !== was.stuck) expect(b.over).toBe(was.over + (counts ? 1 : 0))
      }
      expect({ each: b.each, left: b.left }).toEqual(share(b.load))
      // LD-20: a few numbers that are off, and then the one that is on the trucks. It always ends.
      for (let n = Math.floor(random() * 3); n > 0; n--) {
        b = write(b, 1 + Math.floor(random() * (10 ** b.wheels - 1)))
        isTrue(b)
      }
      expect(complete(write(b))).toBe(true)
    }
  })
})

describe('LD-20: the plates', () => {
  const round = FIXED[4] // 415 for 4 trucks: 103 each, 3 left
  const full = lifts(round, 100, 3)

  it('are blank until the player writes them, once no more can go round, and every wheel is open for it', () => {
    for (const b of [newBoard(round), lifts(round, 100), full]) expect(b.written).toBe(false)
    expect([newBoard(round), lifts(round, 100), full].map(writing)).toEqual([false, false, true])
    expect([finished(full), complete(full)]).toEqual([true, false])
    expect(openWheels(full)).toEqual([true, true, true])
    expect(openWheels(lifts(round, 100))).toEqual([false, false, true])
    expect([full.set, canSend(full), canPull(turnTo(full, 5))]).toEqual([0, false, false])
    expect(complete(send(turnTo(full, 103)))).toBe(true)
    // Below level 4 they say it by themselves, and nothing is asked.
    expect(newBoard(FIXED[3]).written).toBe(true)
    expect(writing(lifts(FIXED[3], 30, 4))).toBe(false)
  })

  it('a number that is off changes nothing but the count, and Send waits until it is another one', () => {
    for (const n of [13, 104, 999, 1]) {
      const b = send(turnTo(full, n))
      expect(b).toEqual({ ...full, set: n, off: 1, last: n })
      expect([writing(b), canSend(b), send(b) === b]).toEqual([true, false, true])
      expect(canSend(turnTo(b, n - 1 || 2))).toBe(true)
      expect(canSend(turnTo(turnTo(b, 5), n))).toBe(false)
      const again = send(turnTo(b, 500))
      expect(again).toMatchObject({ off: 2, last: 500 })
      expect(complete(send(turnTo(again, 103)))).toBe(true)
    }
  })

  it('are written with it where one lift gave every truck all it got', () => {
    for (const [r, each] of [
      [FIXED[4], 103],
      [FIXED[5], 221],
    ] as const) {
      const b = lift(newBoard(r), each)
      expect([b.written, complete(b), b.off]).toEqual([true, true, 0])
      // One that ran short before it changes nothing in that.
      expect(complete(lift(lift(newBoard(r), 999), each))).toBe(true)
    }
    // One lift that isn't all of it writes nothing.
    expect(lifts(FIXED[4], 100).written).toBe(false)
  })
})

describe('LD-15: the leftovers', () => {
  it('each cargo has one sign that fits, and the other two can both be tried first', () => {
    expect(new Set(Object.values(FITS)).size).toBe(3)
    for (const cargo of CARGOES) {
      const at = { cargo, signs: WAYS, settled: false }
      expect(choose(at, FITS[cargo])).toEqual({ cargo, signs: [], settled: true })
      const silly = WAYS.filter((w) => w !== FITS[cargo])
      expect(silly).toHaveLength(2)
      const one = choose(at, silly[0]!)
      expect(one).toMatchObject({ settled: false })
      expect(one.signs).toEqual(WAYS.filter((w) => w !== silly[0]))
      expect(choose(one, silly[0]!)).toBe(one)
      const two = choose(one, silly[1]!)
      expect(two.signs).toEqual([FITS[cargo]])
      expect(choose(two, FITS[cargo]).settled).toBe(true)
    }
  })

  it('a different cargo comes each time, and all of them come', () => {
    const random = seededRandom(3)
    const seen = new Set<string>()
    let last: ReturnType<typeof newLeftovers> | null = null
    for (let i = 0; i < 60; i++) {
      const next = newLeftovers(last?.cargo ?? null, random)
      expect(next.cargo).not.toBe(last?.cargo)
      seen.add(next.cargo)
      last = next
    }
    expect(seen.size).toBe(3)
  })

  it('what is dealt out is all there is: as many to each place as there were crates', () => {
    for (const { load } of EVERY.filter((r) => share(r.load).left)) {
      const { inside, each } = dealt(load)
      expect(each * load.trucks).toBe(share(load).left * inside)
    }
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

describe('§3, LD-08, LD-50: what is kept, and what a round moves', () => {
  const DAY = '2000-01-01'
  const at = (level: Level, more: Partial<DockState> = {}): DockState => ({
    ...startAtLevel(freshState(), level, DAY),
    met: LEVELS,
    ...more,
  })
  /** Plays a round right at first try, or with too many pulls. */
  const play = (state: DockState, right: boolean): DockState => {
    const job = nextJob(state, seededRandom(state.climb * 7 + state.fall + 1))
    return finishJob(state, job, done(job.round, right ? 0 : 3)).state
  }
  /** The load finished with so many pulls more than it takes. */
  const done = (round: Round, more: number): Board => {
    let b = newBoard(round)
    for (let i = 0; i < more; i++) b = lift(b, 10 ** WHEELS[round.level] - 1 - i)
    return write(digits(share(round.load).each).reduce(lift, b))
  }

  it('LD-08: right at first try is at most two pulls more than the answer has digits other than 0', () => {
    expect(fewest({ crates: 137, trucks: 4 })).toBe(2)
    expect(fewest({ crates: 556, trucks: 4 })).toBe(3)
    expect(fewest({ crates: 412, trucks: 4 })).toBe(2) // 103
    for (const round of EVERY) {
      const boards = [0, 1, 2, 3].map((n) => done(round, n))
      expect(boards.every(complete), nameOf(round.load)).toBe(true)
      expect(boards.map((b) => pulls(b) - fewest(round.load))).toEqual([0, 1, 2, 3])
      expect(boards.map((b) => judge(b).right)).toEqual([true, true, true, false])
      expect(boards.map((b) => judge(b).best)).toEqual([true, false, false, false])
    }
    // Small lifts count the same as ones that ran short, and one bold lift for it all is the best there is.
    expect(judge(lifts(FIXED[3], 10, 10, 10, 4))).toMatchObject({ right: true, best: false })
    expect(judge(lifts(FIXED[3], 10, 10, 10, 2, 2)).right).toBe(false)
    expect(judge(lifts(FIXED[3], 34)).best).toBe(true)
    // LD-20: a number for the plates that was off is a miss, however few the pulls.
    const full = lifts(FIXED[4], 100, 3)
    expect(judge(write(full))).toMatchObject({ right: true, best: true })
    expect(judge(write(write(full, 13)))).toMatchObject({ right: false, best: false, each: 103 })
  })

  it('LD-16: the first round ever opens with ten on the wheels and counts toward nothing, again or not', () => {
    const job = nextJob(freshState(), seededRandom(1))
    expect(job).toEqual({ round: FIXED[1], first: true, counts: 'nothing' })
    const b = newBoard(job.round)
    expect([b.set, started(job, b), canPull(b)]).toEqual([10, false, true])
    const end = finishJob(freshState(), job, lifts(job.round, 10, 3))
    expect(end.state).toMatchObject({ level: 1, climb: 0, fall: 0, met: [1], lastLoad: '52/4' })
    expect(end.again).toEqual({ round: FIXED[1], first: false, counts: 'nothing' })
    expect(finishJob(freshState(), job, done(job.round, 9)).state).toMatchObject({ fall: 0 })
  })

  it('the first rounds of levels 2 to 5 are fixed, and count', () => {
    for (const level of [2, 3, 4, 5] as const) {
      const state = startAtLevel(freshState(), level, DAY)
      const job = nextJob(state, seededRandom(1))
      expect(job).toEqual({ round: FIXED[level], first: true, counts: 'all' })
      expect(finishJob(state, job, done(job.round, 0)).state.climb).toBe(1)
    }
  })

  it('BK-80: three right climb, three misses fall, and a climb from level 5 stays there', () => {
    const three = (level: Level, right: boolean) =>
      play(play(play(at(level), right), right), right).level
    expect(LEVELS.map((l) => three(l, true))).toEqual([2, 3, 4, 5, 5])
    expect(LEVELS.map((l) => three(l, false))).toEqual([1, 1, 2, 3, 4])
    // Level 3 was the last one once, and its climb went on. The next good round moves it.
    expect(play(at(3, { climb: 7 }), true)).toMatchObject({ level: 4, climb: 0 })
  })

  it('BK-141: loaded again after it went right it counts toward nothing, after a miss it counts, but not once that moved a level', () => {
    const job: Job = { round: FIXED[3], first: false, counts: 'all' }
    const end = (state: DockState, more: number) => finishJob(state, job, done(job.round, more))
    expect(end(at(3), 0).again.counts).toBe('nothing')
    expect(end(at(3), 3)).toMatchObject({ again: { counts: 'all' }, state: { fall: 1 } })
    expect(end(at(3, { fall: 2 }), 3)).toMatchObject({
      again: { counts: 'no level' },
      state: { level: 2 },
    })
    const { again } = end(at(3), 0)
    expect(finishJob(at(3, { climb: 1 }), again, done(again.round, 0)).state.climb).toBe(1)
  })

  it('BK-81: a later day starts one level down with the round put away', () => {
    const job = nextJob(at(3), seededRandom(2))
    const kept = withUnfinished(at(3), job, newBoard(job.round))
    expect(startVisit(kept, DAY).state).toBe(kept)
    expect(startVisit(kept, '2000-01-02').state).toMatchObject({ level: 2, unfinished: null })
  })

  const run = (state: DockState, results: string): DockState =>
    [...results].reduce((s, r) => play(s, r === '+'), state)

  it('TS-14, BK-82, BK-83: the first right load earns one star, and five in a row from level 3 on the second', () => {
    expect(run(freshState(), '+').stars).toBe(0) // the teaching round
    expect(run(freshState(), '+-+')).toMatchObject({ stars: 1, run: 0 })
    expect(run(at(3), '++++')).toMatchObject({ level: 4, stars: 1, run: 4, reachedLevel4: true })
    expect(run(at(3), '+++++')).toMatchObject({ stars: 2, run: 5 })
    expect(run(at(3), '++++-++++')).toMatchObject({ stars: 1, run: 4 })
    expect(run(at(3), '++++-+++++')).toMatchObject({ stars: 2, run: 5 })
    // Once met, it stays met.
    expect(run(at(3), '+++++------').stars).toBe(2)
  })

  it('BK-141: loaded again after it went right moves no star', () => {
    const job: Job = { round: FIXED[3], first: false, counts: 'all' }
    const end = finishJob(at(3), job, done(job.round, 0))
    expect(finishJob(end.state, end.again, done(job.round, 0)).state).toMatchObject({
      stars: 1,
      run: 1,
      climb: 1,
    })
  })

  it('BK-84 to BK-85a: a later day’s first three rounds earn the third star, or lose it at a miss', () => {
    const on = (stars: DockState['stars'], level: Level, day = '2000-01-02'): DockState =>
      startVisit(at(level, { stars }), day).state
    const s = on(2, 5)
    expect(s).toMatchObject({ level: 4, dayCheck: { decide: 'earn', rounds: 0 } })
    const two = readState(serializeState(run(s, '++')))!
    expect(two).toMatchObject({ stars: 2, dayCheck: { rounds: 2 } })
    expect(run(two, '+')).toMatchObject({ stars: 3, dayCheck: null })
    expect(run(s, '+-++')).toMatchObject({ stars: 2, dayCheck: null })
    expect(on(2, 3).dayCheck).toBeNull() // never at level 4
    expect(on(1, 5).dayCheck).toBeNull()
    expect(on(2, 5, DAY).dayCheck).toBeNull() // the same day
    expect(run(on(3, 5), '-').stars).toBe(2)
    expect(run(on(3, 5), '+++-').stars).toBe(3)
  })

  it('LD-50: a game saved before stars were counted keeps its level and its counts, and starts with none', () => {
    for (const level of LEVELS) {
      const old = {
        ...{ level, climb: 2, fall: 0, lastVisitDay: DAY, met: [1, 2, 3] },
        ...{ lastLoad: '137/4', unfinished: null },
      }
      expect(readState(JSON.stringify({ v: 1, ...old }))).toEqual({
        ...freshState(),
        ...old,
        reachedLevel4: level >= 4,
      })
    }
  })

  it('LD-50: the stars come back as they were, and ones that can’t be give nothing', () => {
    const s = at(4, { stars: 2, run: 7, dayCheck: { day: DAY, decide: 'earn', rounds: 1 } })
    const text = serializeState(s)
    expect(JSON.parse(text)).toMatchObject({ v: 1 })
    expect(readState(text)).toEqual(s)
    for (const [from, to] of [
      ['"stars":2', '"stars":4'],
      ['"run":7', '"run":-1'],
      ['"reachedLevel4":true', '"reachedLevel4":1'],
      ['"rounds":1', '"rounds":3'],
    ] as const) {
      expect(text).toContain(from)
      expect(readState(text.replace(from, to)), to).toBeNull()
    }
  })

  it('GF-10: an unfinished round comes back as it was, whatever has been done', () => {
    const random = seededRandom(4)
    for (const level of LEVELS)
      for (let i = 0; i < 300; i++) {
        const state = at(level)
        const job = nextJob(i ? state : { ...state, met: [] }, random)
        let b = newBoard(job.round)
        // Only an open wheel can be turned.
        const any = (): number =>
          Math.floor(random() * (openWheels(b).reduce((m, is) => m * 10 + (is ? 9 : 0), 0) + 1))
        for (let n = Math.floor(random() * 5); n > 0; n--) b = lift(b, any())
        if (random() < 0.5) b = turnTo(b, any())
        // LD-20: at the plates too, with a number that was off or not.
        if (writing(b) && random() < 0.6) b = turnTo(write(b, 1 + any()), any())
        const back = readState(serializeState(withUnfinished(state, job, b)))!
        expect(boardOf(back.unfinished!)).toEqual(b)
        expect(back.unfinished).toMatchObject({ ...job })
      }
  })

  it('LD-50: of what an older game kept the good lifts count, and the rest is dropped', () => {
    const old = (round: Round, all: number[], set = 0): Board =>
      boardFrom(round, { lifts: all, set, over: 0, stuck: null, off: 0, last: null })!
    // One that ran short stood among the others.
    expect(old(FIXED[3], [40, 30, 50], 4)).toEqual({ ...lift(newBoard(FIXED[3]), 30), set: 4 })
    // A digit on a wheel that is shut now.
    expect(old(FIXED[3], [30], 14).set).toBe(4)
    expect(old(FIXED[3], [], 234).set).toBe(34)
    // All shared, but not sent.
    expect(finished(old(FIXED[3], [30, 4, 9], 7))).toBe(true)
    // At level 1 there was one pile, so a lift could take from both of what are two now.
    const over = old(FIXED[1], [12])
    expect(over).toMatchObject({ each: 12, left: 4, piles: [4] })
    isTrue(over)
    isTrue(old(FIXED[1], [3, 9]))
    const text = JSON.stringify({
      ...{ v: 1, level: 3, climb: 2, fall: 0, lastVisitDay: DAY, met: [1, 2, 3], lastLoad: null },
      unfinished: {
        ...{ level: 3, load: '137/4', opens: 0, first: false, counts: 'all', missed: true },
        ...{ lifts: [40, 30], set: 0 },
      },
    })
    const u = readState(text)!.unfinished!
    expect(boardOf(u)).toEqual(lift(newBoard(FIXED[3]), 30))
    expect(u).not.toHaveProperty('missed')
  })

  it('LD-50: a round is kept at its plates, with how many numbers were off and the last of them', () => {
    const b = write(lifts(FIXED[4], 100, 3), 13)
    const job: Job = { round: FIXED[4], first: true, counts: 'all' }
    const text = serializeState(withUnfinished(at(4), job, b))
    expect(boardOf(readState(text)!.unfinished!)).toEqual(b)
    expect(JSON.parse(text)).toMatchObject({ unfinished: { off: 1, last: 13, set: 13 } })
    // What can't be is put right: a number that was off can't be the one on the trucks.
    for (const [from, to, last] of [
      ['"last":13', '"last":103', null],
      ['"off":1', '"off":0', null],
    ] as const)
      expect(boardOf(readState(text.replace(from, to))!.unfinished!)).toMatchObject({ last })
    for (const [from, to] of [
      ['"last":13', '"last":1000'],
      ['"off":1', '"off":-1'],
      ['"load":"415/4"', '"load":"0415/4"'],
      ['"load":"415/4"', '"load":"400/4"'],
      ['"load":"415/4"', '"load":415'],
    ] as const) {
      expect(text).toContain(from)
      expect(readState(text.replace(from, to))).toMatchObject({ level: 4, unfinished: null })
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
      ['"lifts":[]', '"lifts":[1000]'],
      ['"over":0', '"over":-1'],
      ['"stuck":null', '"stuck":"4"'],
      ['"opens":0', '"opens":3'],
      [`"load":"${nameOf(job.round.load)}"`, '"load":"92/8"'],
    ] as const) {
      expect(text).toContain(from)
      expect(readState(text.replace(from, to))).toMatchObject({ level: 3, unfinished: null })
    }
  })
})
