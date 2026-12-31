// specs/stalls/w09-luthier.md §2 to §5: the lengths, the rounds, what fits, what is kept and the words.
import { describe, expect, it } from 'vitest'
import {
  along,
  canBeDone,
  diamondOf,
  goalOf,
  judge,
  lying,
  paper,
  reachOf,
  stops,
  type Work,
} from '../../src/stalls/luthier/fit.ts'
import {
  compare,
  marksOf,
  plain,
  plus,
  power,
  reading,
  rooted,
  said,
  sign,
  spoken,
  worth,
  written,
  type Length,
} from '../../src/stalls/luthier/lengths.ts'
import {
  goalFrets,
  ROUNDS,
  setsAmong,
  sideOf,
  widthOf,
  type FretRound,
  type LuthierRound,
  type SlotRound,
  type TrayRound,
} from '../../src/stalls/luthier/rounds.ts'
import {
  again,
  fresh,
  goesIn,
  hasCant,
  place,
  ready,
  restore,
  sayCant,
  takeOut,
  tap,
  turn,
} from '../../src/stalls/luthier/work.ts'
import * as words from '../../src/stalls/luthier/words.ts'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import {
  finish,
  freshShop,
  nextPlay,
  roundOf,
  type ShopState,
} from '../../src/stalls/shop/state.ts'

type Filled = SlotRound | TrayRound
const all = LEVELS.flatMap((level) => ROUNDS.pool(level))
const filled = all.filter((r): r is Filled => r.kind !== 'frets')
const frets = all.filter((r): r is FretRound => r.kind === 'frets')
const first = (level: Level): LuthierRound => {
  const r = roundOf(ROUNDS, { level, id: ROUNDS.fixed[level] })
  if (!r) throw new Error('no first round')
  return r
}
const slotAt = (level: Level): Filled => {
  const r = first(level)
  if (r.kind === 'frets') throw new Error('no slot')
  return r
}
const text = (p: Length): string => written(marksOf(p))
const rackOf = (r: Filled): string[] => r.rack.map(text)

// √2 and the other roots to forty places, worked out here and not as the game settles it: a length in whole 10^-40ths of a sixtieth.
const TEN = 10n ** 40n
const known = new Map<number, bigint>()
const rootTo40 = (of: number): bigint => {
  const was = known.get(of)
  if (was !== undefined) return was
  let v = BigInt(Math.ceil(Math.sqrt(of))) * TEN
  for (let i = 0; i < 12; i++) v = (v + (BigInt(of) * TEN * TEN) / v) / 2n
  known.set(of, v)
  return v
}
const ROOT = rootTo40(2)
const fine = ({ a, r, of = 2 }: Length): bigint => BigInt(a) * TEN + BigInt(r) * rootTo40(of)
const abs = (v: bigint): bigint => (v < 0n ? -v : v)

/** Every way to fill a slot there is, and by how much it is out. */
interface Way {
  readonly square: number | null
  readonly placed: readonly number[]
  readonly out: bigint
  readonly root: number
}
const waysOf = (r: Filled): Way[] =>
  (r.kind === 'slot'
    ? [[null, r.pearl] as const]
    : r.squares.map((s, i) => [i, widthOf(s)] as const)
  ).flatMap(([square, start]) =>
    setsAmong(r.rack.length).map((placed) => {
      const parts = [start, ...placed.map((i) => r.rack[i] ?? plain(0))]
      return {
        square,
        placed,
        out: parts.reduce((s, p) => s + fine(p), 0n) - BigInt(r.slot * 60) * TEN,
        root: parts.reduce((s, p) => s + p.r, 0),
      }
    }),
  )
const ways = new Map(filled.map((r) => [r.id, waysOf(r)] as const))
const of = (r: Filled): readonly Way[] => ways.get(r.id) ?? []
const exactOf = (r: Filled): readonly Way[] => of(r).filter((w) => w.out === 0n)
/** The work that way, whatever would stick out. */
const workOf = (r: Filled, w: Pick<Way, 'square' | 'placed'>): Work => {
  const start = fresh(r)
  return start.kind === 'tray'
    ? { ...start, square: w.square, placed: w.placed }
    : { ...start, placed: w.placed }
}
const triesOf = (r: FretRound): (readonly number[])[] =>
  setsAmong(r.cards.length).filter((at) => at.length === r.jumps)
const added = (r: FretRound, at: readonly number[]): number =>
  at.reduce((s, i) => s + (r.cards[i] ?? 0), 0)
const rightJumps = (r: FretRound): (readonly number[])[] =>
  triesOf(r).filter((at) => added(r, at) === goalFrets(r))
const hop = (r: FretRound, at: readonly number[]): Work => ({ ...fresh(r), placed: at })
const steps = (level: Level): readonly (readonly LuthierRound[])[] => {
  const easy = ROUNDS.among(level, 0, null)
  const more = ROUNDS.among(level, 1, easy[0]?.id ?? '')
  return [easy, more, ROUNDS.among(level, 2, more[0]?.id ?? '')]
}

describe('lengths (HS-16, LU-10)', () => {
  it('are told apart as √2 to forty places tells them', () => {
    expect(String(ROOT)).toMatch(/^14142135623730950488016887242096980785696/)
    const bad: string[] = []
    for (let a = -420; a <= 420; a += 7)
      for (let r = -120; r <= 120; r += 15) {
        const v = fine({ a, r })
        if (sign({ a, r }) !== (v > 0n ? 1 : v < 0n ? -1 : 0)) bad.push(`${String(a)} ${String(r)}`)
      }
    expect(bad).toEqual([])
    expect([sign(rooted(-99, 70)), sign(rooted(99, -70)), sign(rooted(-7, 5))]).toEqual([-1, 1, 1])
    expect(sign(plain(0))).toBe(0)
    for (const of of [10, 12, 14, 20, 26])
      for (let a = -420; a <= 0; a += 7)
        expect(sign(rooted(a, 60, of))).toBe(fine(rooted(a, 60, of)) > 0n ? 1 : -1)
    // Two kinds of root are never in one length.
    expect(() => plus(rooted(0, 60), rooted(0, 60, 10))).toThrow()
  })

  it('are written as people do, and out loud', () => {
    const some = [plain(216), plain(30), plain(180), rooted(120, -60), rooted(-60, 60)]
    expect(some.map(text)).toEqual(['3 3/5', '1/2', '3', '2 − √2', '√2 − 1'])
    expect([rooted(0, 60), rooted(0, 45), rooted(150, -30)].map(text)).toEqual([
      '√2',
      '¾√2',
      '2 1/2 − ½√2',
    ])
    expect(some.map((p) => spoken(marksOf(p)))).toEqual([
      '3 and 3 fifths',
      'a half',
      '3',
      '2 minus root 2',
      'root 2 minus 1',
    ])
    expect(spoken(marksOf(rooted(120, -45)))).toBe('2 minus 3 quarters of root 2')
    expect([rooted(0, 120), rooted(0, 60, 10)].map(text)).toEqual(['2√2', '√10'])
    expect(spoken(marksOf(rooted(0, 120)))).toBe('2 times root 2')
  })

  it('come to three decimals, with “about” where they don’t end', () => {
    expect(said(reading(rooted(-84, 60)))).toBe('about 0.014')
    expect(said(reading(plain(30)))).toBe('0.5')
    expect(said(reading(plain(20)))).toBe('about 0.333')
    expect(said(reading(plain(300)))).toBe('5')
    expect(said(reading(rooted(0, 60), 2))).toBe('about 1.41')
    expect(said(reading(rooted(120, -60), 2))).toBe('about 0.59')
    const bad: string[] = []
    for (const r of filled)
      for (const p of r.rack)
        for (const places of [2, 3]) {
          const unit = (60n * TEN) / 10n ** BigInt(places)
          const near = (2n * fine(p) + unit) / (2n * unit)
          if (Number(reading(p, places).text) !== Number(near) / 10 ** places) bad.push(text(p))
        }
    expect(bad).toEqual([])
    expect([3, 5, 7, 11, 12, 13, 24].map((n) => said(power(n, 2)))).toEqual([
      'about 1.19',
      'about 1.33',
      'about 1.50',
      'about 1.89',
      '2',
      'about 2.12',
      '4',
    ])
  })
})

describe('the rounds (§4)', () => {
  it('LU-26: each level’s first round is the spec’s, and so is what is right', () => {
    const says = (r: Filled, w: Way): string[] => [
      ...(r.kind === 'tray' ? r.squares.filter((_, i) => i === w.square).map(sideOf) : []),
      ...w.placed.map((i) => rackOf(r)[i] ?? ''),
    ]
    const right = (level: Level) => exactOf(slotAt(level)).map((w) => says(slotAt(level), w))
    expect(slotAt(1)).toMatchObject({ slot: 5, pearl: rooted(0, 60) })
    expect(rackOf(slotAt(1))).toEqual(['3 3/5', '1', '1/2', '3', '3 1/2', '2 − √2', '√2 − 1'])
    expect(right(1)).toEqual([['3', '2 − √2']])
    expect(slotAt(2)).toMatchObject({ slot: 5, pearl: rooted(0, 45) })
    expect(rackOf(slotAt(2))).toEqual(['2 − ½√2', '1 − ¼√2', '2', '1 1/2', '3 − √2', '4'])
    expect(right(2)).toEqual([['2 − ½√2', '1 − ¼√2', '2']])
    expect(slotAt(3)).toMatchObject({ slot: 4, pearl: rooted(0, 60) })
    expect(rackOf(slotAt(3))).toEqual(['2 3/5', '1', '1 1/2', '3 − ½√2', '2'])
    expect(right(3)).toEqual([])
    const four = slotAt(4)
    expect(four.kind === 'tray' && four.squares.map(sideOf)).toEqual(['1', '√2', '2'])
    expect([four.slot, ...rackOf(four)]).toEqual([5, '3', '3 1/2', '2', '2 1/5'])
    expect(right(4)).toEqual([['√2', '3']])
    const five = first(5)
    expect(five).toMatchObject({ kind: 'frets', goal: 'half', jumps: 2, cards: [3, 4, 5, 6, 7] })
    expect(rightJumps(five as FretRound)).toEqual([[2, 4]])
    for (const level of LEVELS) expect(ROUNDS.pool(level)).toContain(first(level))
  })

  it('LU-20, LU-23: one or two sets are exact, or none where it can’t be done, and one of plain pieces comes close', () => {
    expect(LEVELS.map((level) => ROUNDS.pool(level).length)).toEqual([181, 181, 181, 181, 181])
    expect(new Set(all.map((r) => r.id)).size).toBe(all.length)
    const bad: string[] = []
    let never = 0
    for (const r of filled) {
      const right = exactOf(r)
      if (r.level === 3 && right.length === 0) {
        never++
        // Marie says that no set can cancel the root, and none can.
        if (of(r).some((w) => w.root === 0) || r.rack.every((p) => p.r === 0)) bad.push(r.id)
      } else if (right.length < 1 || right.length > 2) bad.push(r.id)
      if (canBeDone(r) !== right.length > 0) bad.push(r.id)
      const close = of(r).filter(
        (w) => w.root !== 0 && w.placed.every((i) => r.rack[i]?.r === 0) && abs(w.out) < 6n * TEN,
      )
      if (close.length === 0) bad.push(`${r.id}: nothing close`)
      // Where the roots are gone it is exact, or out by enough to see: "never exact" is only said of a root.
      if (of(r).some((w) => w.root === 0 && w.out !== 0n && abs(w.out) < 12n * TEN)) bad.push(r.id)
      if (right.some((w) => w.root !== 0)) bad.push(`${r.id}: a root adds up`)
    }
    expect(bad).toEqual([])
    // LU-23: two in five.
    expect(never).toBe(73)
    expect(steps(3).map((rs) => rs.filter((r) => !canBeDone(r as Filled)).length)).toEqual([
      24, 24, 24,
    ])
  })

  it('LU-20: at level 1 two pieces or more have a root in them, and at every level one of those leads nowhere', () => {
    for (const r of filled) {
      if (r.kind !== 'slot') continue
      const roots = r.rack.flatMap((p, i) => (p.r ? [i] : []))
      if (r.level === 1) expect(roots.length, r.id).toBeGreaterThanOrEqual(2)
      const used = new Set(exactOf(r).flatMap((w) => w.placed))
      expect(
        roots.some((i) => !used.has(i)),
        r.id,
      ).toBe(true)
    }
  })

  it('LU-02, LU-21, LU-24: its numbers are friendly ones, and every piece goes in', () => {
    for (const r of filled) {
      expect([3, 4, 5, 6, 7]).toContain(r.slot)
      const plains = r.rack.filter((p) => p.r === 0)
      expect(plains.every((p) => [1, 2, 3, 4, 5].some((d) => (p.a * d) % 60 === 0))).toBe(true)
      expect(plains.every((p) => p.a >= 30)).toBe(true)
      for (const p of r.rack.filter((q) => q.r !== 0)) {
        expect(Math.abs(p.a) % 30, r.id).toBe(0)
        expect([-15, -30, -45, -60, 60]).toContain(p.r)
        if (r.level === 1) expect(Math.abs(p.r)).toBe(60)
      }
      expect(r.rack.every((p) => compare(p, plain(15)) >= 0)).toBe(true)
      expect(new Set(rackOf(r)).size).toBe(r.rack.length)
      expect(r.rack.reduce((s, p) => s + worth(p), 0)).toBeLessThanOrEqual(2.6 * r.slot)
      if (r.kind === 'slot') {
        expect(r.rack.length).toBeGreaterThanOrEqual(5)
        expect(r.rack.length).toBeLessThanOrEqual(7)
        expect(r.level === 1 ? [60] : [30, 45, 60]).toContain(r.pearl.r)
        expect(
          r.rack.every((_, i) => goesIn(r, fresh(r), i)),
          r.id,
        ).toBe(true)
      } else {
        expect(r.rack.every((p) => p.r === 0)).toBe(true)
        expect([4, 5]).toContain(r.rack.length)
        expect([3, 4]).toContain(r.squares.length)
        // LU-24: one at least that is a whole number wide, and one that isn't.
        expect(new Set(r.squares.map((s) => widthOf(s).r === 0)).size, r.id).toBe(2)
        for (const s of r.squares) {
          expect(['1', '2', '√2', '√8', '√18', '√5', '√6', '√7', '√10', '√13']).toContain(sideOf(s))
          // The width times itself is the side times itself, twice.
          const { a, r: root, of: under = 2 } = widthOf(s)
          expect(root === 0 ? a * a : under * root * root).toBe(
            2 * 3600 * (s.root ? s.n : s.n * s.n),
          )
          expect(compare(widthOf(s), plain(r.slot * 60))).toBe(-1)
        }
      }
    }
    for (const r of frets) {
      expect(r.cards.length).toBeGreaterThanOrEqual(5)
      expect(r.cards.length).toBeLessThanOrEqual(7)
      expect(new Set(r.cards).size).toBe(r.cards.length)
      expect(r.cards.every((n) => n >= 1 && n < 12)).toBe(true)
    }
  })

  it('LU-25: one or two sets of jumps land, and one is a fret short and one a fret past', () => {
    for (const r of frets) {
      const right = rightJumps(r)
      expect(right.length, r.id).toBeGreaterThanOrEqual(1)
      expect(right.length, r.id).toBeLessThanOrEqual(2)
      const sums = triesOf(r).map((at) => added(r, at) - goalFrets(r))
      expect(sums).toContain(-1)
      expect(sums).toContain(1)
      if (r.goal === 'quarter') expect(r.jumps).toBe(3)
    }
  })

  it('LU-27: gets harder with each one right, and easier again after a miss', () => {
    for (const level of LEVELS) {
      const [easy = [], more = [], most = []] = steps(level)
      expect(ROUNDS.among(level, 0, most[0]?.id ?? '')).toBe(easy)
      expect(ROUNDS.among(level, 1, ROUNDS.fixed[level])).toBe(easy)
      expect(ROUNDS.among(level, 3, most[0]?.id ?? '')).toBe(most)
      expect([easy, more, most].map((rs) => rs.length)).toEqual([60, 60, 60])
      for (const [step, rs] of [easy, more, most].entries())
        for (const r of rs) {
          if (r.kind === 'frets') {
            expect([r.jumps, r.goal]).toEqual(
              [
                [2, 'half'],
                [3, 'half'],
                [3, 'quarter'],
              ][step],
            )
            continue
          }
          for (const w of exactOf(r))
            expect(w.placed.length + (r.kind === 'tray' ? 1 : 0), r.id).toBe(step === 0 ? 2 : 3)
          const outs = of(r)
            .filter((w) => w.root !== 0 && w.placed.every((i) => r.rack[i]?.r === 0))
            .map((w) => Number(abs(w.out) / 10n ** 30n) / 6e11)
          const near = Math.min(...outs)
          if (step < 2) expect(near, r.id).toBeGreaterThan(0.035)
          expect(near, r.id).toBeLessThan(step < 2 ? 0.1 : 0.03)
        }
    }
    const random = seededRandom(5)
    let s: ShopState = freshShop()
    for (let i = 0; i < 3000; i++) {
      const play = nextPlay(s, ROUNDS, random)
      expect(roundOf(ROUNDS, play)).not.toBeNull()
      expect(play.id).not.toBe(s.lastId)
      s = finish(s, play, random() < 0.7, true).state
    }
  })
})

// ── ways to play that leave the math out ──
const byLength = (r: Filled, sense: 1 | -1) => (i: number, j: number) =>
  sense * compare(r.rack[i] ?? plain(0), r.rack[j] ?? plain(0))
const places = (r: LuthierRound): number[] =>
  (r.kind === 'frets' ? r.cards : r.rack).map((_, i) => i)
/** Goes on with what still fits inside the slot, in the order given. */
function packed(r: Filled, work: Work, order: readonly number[]): Work {
  return order.reduce(
    (w, i) =>
      w.placed.includes(i) ||
      compare(reachOf(r, { ...w, placed: [...w.placed, i] }), plain(r.slot * 60)) > 0
        ? w
        : { ...w, placed: [...w.placed, i] },
    work,
  )
}
const inTurn = (r: Filled, work: Work, order: readonly number[]): Work =>
  order.reduce((w, i) => place(r, w, i), work)
const longest = (r: Filled): number[] => places(r).sort(byLength(r, -1))
const shortest = (r: Filled): number[] => places(r).sort(byLength(r, 1))
const isWhole = (r: Filled) => (i: number) => r.rack[i]?.r === 0 && (r.rack[i]?.a ?? 1) % 60 === 0
const isRoot = (r: Filled) => (i: number) => (r.rack[i]?.r ?? 0) !== 0
type Way1 = (r: Filled) => Work
/** With the pearl in: the same for each of levels 1 to 3. */
const SLOT_WAYS: Readonly<Record<string, Way1>> = {
  'the plain set that looks best': (r) => {
    const best = of(r)
      .filter((w) => w.placed.every((i) => r.rack[i]?.r === 0))
      .sort((x, y) => (abs(x.out) < abs(y.out) ? -1 : 1))[0]
    return workOf(r, best ?? { square: null, placed: [] })
  },
  'longest first': (r) => packed(r, fresh(r), longest(r)),
  'shortest first': (r) => packed(r, fresh(r), shortest(r)),
  'from the left': (r) => packed(r, fresh(r), places(r)),
  'the last two': (r) => inTurn(r, fresh(r), places(r).slice(-2)),
  'the first root, then the longest': (r) =>
    packed(
      r,
      packed(r, fresh(r), places(r).filter(isRoot(r)).slice(0, 1)),
      longest(r).filter((i) => !isRoot(r)(i)),
    ),
  'the shortest root, then the longest': (r) =>
    packed(
      r,
      packed(r, fresh(r), shortest(r).filter(isRoot(r)).slice(0, 1)),
      longest(r).filter((i) => !isRoot(r)(i)),
    ),
  'the longest root, then the longest': (r) =>
    packed(
      r,
      packed(r, fresh(r), longest(r).filter(isRoot(r)).slice(0, 1)),
      longest(r).filter((i) => !isRoot(r)(i)),
    ),
  'every root, then the longest': (r) =>
    packed(
      r,
      packed(r, fresh(r), longest(r).filter(isRoot(r))),
      longest(r).filter((i) => !isRoot(r)(i)),
    ),
  'the first root, then whole numbers': (r) =>
    packed(
      r,
      packed(r, fresh(r), places(r).filter(isRoot(r)).slice(0, 1)),
      longest(r).filter(isWhole(r)),
    ),
  'the first with √2 taken away, then the longest': (r) =>
    packed(
      r,
      packed(
        r,
        fresh(r),
        places(r)
          .filter((i) => (r.rack[i]?.r ?? 0) < 0)
          .slice(0, 1),
      ),
      longest(r).filter((i) => !isRoot(r)(i)),
    ),
}
const picks = (r: Filled, which: (r: TrayRound) => number): Work =>
  r.kind === 'tray' ? turn(r, fresh(r), which(r)) : fresh(r)
/** A diamond is wider where its square has more in it. */
const inIt = (s: TrayRound['squares'][number] | undefined): number =>
  s ? (s.root ? s.n : s.n * s.n) : 0
const widest = (r: TrayRound, sense: 1 | -1): number[] =>
  r.squares.map((_, i) => i).sort((i, j) => sense * (inIt(r.squares[i]) - inIt(r.squares[j])))
const TRAY_WAYS: Readonly<Record<string, Way1>> = {
  'the first square': (r) =>
    packed(
      r,
      picks(r, () => 0),
      longest(r),
    ),
  'the last square': (r) =>
    packed(
      r,
      picks(r, (t) => t.squares.length - 1),
      longest(r),
    ),
  'the smallest': (r) =>
    packed(
      r,
      picks(r, (t) => widest(t, 1)[0] ?? 0),
      longest(r),
    ),
  'the biggest': (r) =>
    packed(
      r,
      picks(r, (t) => widest(t, -1)[0] ?? 0),
      longest(r),
    ),
  'a whole side': (r) =>
    packed(
      r,
      picks(r, (t) => t.squares.findIndex((s) => !s.root)),
      longest(r),
    ),
  'the first root': (r) =>
    packed(
      r,
      picks(r, (t) => t.squares.findIndex((s) => s.root)),
      longest(r),
    ),
}
type Way5 = (r: FretRound) => readonly number[]
const up = (r: FretRound): number[] =>
  places(r).sort((i, j) => (r.cards[i] ?? 0) - (r.cards[j] ?? 0))
const FRET_WAYS: Readonly<Record<string, Way5>> = {
  'the shortest': (r) => up(r).slice(0, r.jumps),
  'the longest': (r) => up(r).slice(-r.jumps),
  'the ends, and the middle': (r) => {
    const o = up(r)
    const mid = o[Math.floor(o.length / 2)] ?? 0
    return [o[0] ?? 0, ...(r.jumps === 3 ? [mid] : []), o.at(-1) ?? 0]
  },
  'the middle ones': (r) =>
    up(r)
      .slice(Math.floor((r.cards.length - r.jumps) / 2))
      .slice(0, r.jumps),
  'the first': (r) => places(r).slice(0, r.jumps),
  'the last': (r) => places(r).slice(-r.jumps),
}
/** Goes on from a square to what fits it, if anything does: the pieces are all found, and only the square is picked without math. */
const fits = (r: TrayRound, square: number | undefined): boolean =>
  square !== undefined && exactOf(r).some((w) => w.square === square)
const sized = (r: TrayRound, sense: 1 | -1): number[] =>
  widest(r, sense).filter((i) => r.squares[i]?.root)
const share = (n: number, of_: number): number => Math.round((n / of_) * 100)

describe('no giveaway (HS-15)', () => {
  it('no way to play that leaves the math out wins two times in five', () => {
    const won: Record<string, number> = {}
    for (const level of [1, 2, 3, 4] as const) {
      const rs = ROUNDS.pool(level) as readonly Filled[]
      for (const [name, way] of Object.entries(level === 4 ? TRAY_WAYS : SLOT_WAYS))
        won[`${String(level)} ${name}`] = share(
          rs.filter((r) => judge(r, way(r)).right).length,
          rs.length,
        )
    }
    const rs = ROUNDS.pool(5) as readonly FretRound[]
    for (const [name, way] of Object.entries(FRET_WAYS))
      won[`5 ${name}`] = share(rs.filter((r) => judge(r, hop(r, way(r))).right).length, rs.length)
    expect(Object.entries(won).filter(([, v]) => v >= 40)).toEqual([])
  })

  it('LU-24: at level 4 “take the one with the root” is right in well under half, whichever root that is', () => {
    const rs = ROUNDS.pool(4) as readonly TrayRound[]
    const won = (pick: (r: TrayRound) => number | undefined): number =>
      share(rs.filter((r) => fits(r, pick(r))).length, rs.length)
    const roots = (r: TrayRound): number[] => r.squares.flatMap((s, i) => (s.root ? [i] : []))
    const all4 = {
      'the first root': won((r) => roots(r)[0]),
      'the last root': won((r) => roots(r).at(-1)),
      'the smallest root': won((r) => sized(r, 1)[0]),
      'the biggest root': won((r) => sized(r, -1)[0]),
      '√2 where it is there': won((r) => r.squares.findIndex((s) => s.root && s.n === 2)),
      'the smallest': won((r) => widest(r, 1)[0]),
      'the biggest': won((r) => widest(r, -1)[0]),
    }
    expect(Object.entries(all4).filter(([, v]) => v >= 46)).toEqual([])
    // Any root at all: one in three or so.
    const any = rs.reduce(
      (s, r) => s + roots(r).filter((i) => fits(r, i)).length / roots(r).length,
      0,
    )
    expect(share(any, rs.length)).toBeLessThan(40)
    // But for the first round one is always there that doesn't make a whole number, and in one round in three more than one.
    const odd = rs.slice(1).map((r) => r.squares.filter((s) => s.root && widthOf(s).r !== 0).length)
    expect(Math.min(...odd)).toBe(1)
    expect(share(odd.filter((n) => n > 1).length, odd.length)).toBeGreaterThan(30)
  })

  it('LU-24: of two diamonds a whole number wide the smaller is right about as often as the bigger, at every step', () => {
    for (const rs of steps(4) as readonly (readonly TrayRound[])[]) {
      let [two, smaller] = [0, 0]
      for (const r of rs) {
        const even = widest(r, 1).filter((i) => {
          const s = r.squares[i]
          return s !== undefined && widthOf(s).r === 0
        })
        if (even.length < 2) continue
        two++
        expect(even.length, r.id).toBe(2)
        expect(even.filter((i) => fits(r, i)).length, r.id).toBe(1)
        if (fits(r, even[0])) smaller++
      }
      expect(two).toBe(30)
      expect(share(smaller, two)).toBeGreaterThanOrEqual(40)
      expect(share(smaller, two)).toBeLessThanOrEqual(60)
    }
  })

  it('LU-24: nothing says how wide a diamond is before the result does', () => {
    for (const r of ROUNDS.pool(4) as readonly TrayRound[])
      r.squares.forEach((_, i) => {
        const set = turn(r, fresh(r), i)
        expect(words.NAME.square(r, set, i)).toMatch(
          /^Diamond from the square with side (root )?\d+, in the slot$/,
        )
      })
  })

  it('LU-23: “can’t be done” every time is right in two rounds in five', () => {
    const rs = ROUNDS.pool(3) as readonly SlotRound[]
    const won = rs.filter((r) => judge(r, sayCant(r, fresh(r))).right).length
    expect(share(won, rs.length)).toBe(40)
  })

  it('what is right lies anywhere, and is neither the longest nor kept from being it', () => {
    for (const level of [1, 2, 3, 4] as const) {
      const rs = (ROUNDS.pool(level) as readonly Filled[]).filter(canBeDone)
      const has = (test: (r: Filled, w: Way) => boolean): number =>
        share(rs.filter((r) => exactOf(r).some((w) => test(r, w))).length, rs.length)
      const ends = [
        has((_, w) => w.placed.includes(0)),
        has((r, w) => w.placed.includes(r.rack.length - 1)),
        has((r, w) => w.placed.includes(longest(r)[0] ?? -1)),
      ]
      for (const v of ends) {
        expect(v, String(level)).toBeGreaterThan(10)
        expect(v, String(level)).toBeLessThan(65)
      }
    }
    const trays = ROUNDS.pool(4) as readonly TrayRound[]
    for (const at of [0, 1, 2]) {
      const n = trays.filter((r) => exactOf(r).some((w) => w.square === at)).length
      expect(share(n, trays.length)).toBeGreaterThan(20)
      expect(share(n, trays.length)).toBeLessThan(50)
    }
    for (const r of [0, 1, 2]) {
      const n = frets.filter((f) => rightJumps(f).some((at) => at.includes(r))).length
      expect(share(n, frets.length)).toBeLessThan(75)
    }
  })

  it('LU-23: nothing about the rack but its roots says that it can’t be done', () => {
    const rs = (ROUNDS.pool(3) as readonly SlotRound[]).filter((r) => r !== first(3))
    const minus = (r: SlotRound) => r.rack.filter((p) => p.r < 0).length
    const looks: readonly ((r: SlotRound) => string)[] = [
      (r) => `${String(r.rack.filter((p) => p.r).length)} roots`,
      (r) => `${String(minus(r))} taken away`,
      (r) => `${String(r.rack.length)} pieces`,
      (r) => `slot of ${String(r.slot)}`,
      (r) => `pearl ${text(r.pearl)}`,
      (r) => `a whole root: ${String(r.rack.some((p) => p.r === -60))}`,
      (r) => `longest a root: ${String(r.rack[longest(r)[0] ?? 0]?.r !== 0)}`,
    ]
    for (const look of looks) {
      const lots = new Map<string, SlotRound[]>()
      for (const r of rs) lots.set(look(r), [...(lots.get(look(r)) ?? []), r])
      // Going by it alone, saying each time what is true more often.
      const best = [...lots.values()].reduce((s, lot) => {
        const can = lot.filter(canBeDone).length
        return s + Math.max(can, lot.length - can)
      }, 0)
      // Saying each time that it can is right in 60 of a hundred.
      expect(share(best, rs.length), [...lots.keys()].join()).toBeLessThan(69)
    }
  })

  it('LU-30, LU-31: no lesson’s sum can be made in a round (TS-35)', () => {
    for (const r of filled) {
      // √2 + 1/3, 1/3 + 1/4 and √3 × √3.
      for (const p of [plain(20), plain(15)]) expect(rackOf(r)).not.toContain(text(p))
      if (r.kind === 'tray') expect(r.squares.map(sideOf)).not.toContain('√3')
    }
    // For real? says that the twelfth fret is the half, and no card is.
    for (const r of frets) expect(r.cards).not.toContain(12)
  })
})

/** Everything a player could have in the slot, or on the string. */
const triesAt = (r: LuthierRound): Work[] =>
  r.kind === 'frets'
    ? triesOf(r).map((at) => hop(r, at))
    : of(r)
        .filter((w) => w.out <= 60n * TEN)
        .map((w) => workOf(r, w))

describe('what comes of it (§3)', () => {
  it('is exact, near, too long or too short, as the exact lengths are', () => {
    const bad: string[] = []
    for (const r of filled)
      for (const w of of(r)) {
        const o = judge(r, workOf(r, w))
        const near = abs(w.out) < 12n * TEN
        const v = w.out === 0n ? 'exact' : near ? 'near' : w.out > 0n ? 'long' : 'short'
        const far = o.kind === 'slot' && o.note
        if (
          o.verdict !== v ||
          o.right !== (w.out === 0n) ||
          (far === null) !== o.right ||
          (far && far.includes('long') !== w.out > 0n)
        )
          bad.push(`${r.id} ${w.placed.join()}`)
      }
    expect(bad).toEqual([])
  })

  it('a step either side of what is right is not: a sixtieth, or a hair of the root', () => {
    for (const r of filled)
      for (const w of exactOf(r)) {
        const i = w.placed.at(-1) ?? 0
        const last = r.rack[i] ?? plain(0)
        for (const [a, root, says] of [
          [1, 0, 'near'],
          [-1, 0, 'near'],
          // A half added and a third of √2 or so taken off comes nearer still.
          [7, -5, 'near'],
          [-7, 5, 'near'],
          [12, 0, 'long'],
          [-12, 0, 'short'],
        ] as const) {
          const rack = r.rack.map((p, k) => (k === i ? rooted(last.a + a, last.r + root) : p))
          const o = judge({ ...r, rack }, workOf(r, w))
          expect([o.right, o.verdict], r.id).toEqual([false, says])
        }
      }
  })

  it('writes the first round as the spec’s drawings do', () => {
    const r = slotAt(1)
    const near = judge(r, workOf(r, { square: null, placed: [0] }))
    expect(near).toMatchObject({ verdict: 'near', note: 'about 0.014 cm too long' })
    expect(near.came).toEqual({ text: '5.014', exact: false })
    expect(written(near.marks)).toBe('√2 + 3 3/5')
    const short = judge(r, workOf(r, { square: null, placed: [4] }))
    expect(short).toMatchObject({ verdict: 'near', note: 'about 0.086 cm too short' })
    const right = judge(r, workOf(r, { square: null, placed: [5, 3] }))
    expect(right).toMatchObject({ verdict: 'exact', note: null, came: { text: '5', exact: true } })
    expect(written(right.marks)).toBe('√2 + (2 − √2) + 3')
    expect(right.marks.filter((m) => m.kind === 'root').map((m) => m.gone)).toEqual([true, true])
    const four = judge(r, workOf(r, { square: null, placed: [5, 1, 2] }))
    expect(four).toMatchObject({ verdict: 'short', note: '1.5 cm too short' })
    expect(four.kind === 'slot' && written(four.cameMarks ?? [])).toBe('3 1/2')
    const tray = first(4)
    const none = place(tray, fresh(tray), 0)
    expect(written(paper(tray, none))).toBe('□ + 3')
    const two = turn(tray, none, 1)
    expect(written(paper(tray, two))).toBe('√2 × √2 + 3')
    expect([judge(tray, two).verdict, words.lineFor(tray, two)]).toEqual([
      'exact',
      words.RESULT.rootTwo,
    ])
    expect(two.placed.length && diamondOf(tray, two)).toEqual(plain(120))
    expect(written(paper(tray, turn(tray, none, 2)))).toBe('2 × √2 + 3')
  })

  it('LU-25: a jump at a time, to the mark, short of it or past it', () => {
    const r = first(5) as FretRound
    expect(written(paper(r, fresh(r)))).toBe('□ × □')
    const one = place(r, fresh(r), 2)
    expect(written(paper(r, one))).toBe('2^(5/12) × □')
    const lands = judge(r, place(r, one, 4))
    expect(lands).toMatchObject({ verdict: 'lands', right: true, off: 0, stops: [5, 12] })
    expect(lands.came).toEqual({ text: '2', exact: true })
    expect(lands.kind === 'frets' && written([lands.added])).toBe('2^(12/12)')
    const past = judge(r, hop(r, [3, 4]))
    expect(past).toMatchObject({ verdict: 'past', off: 1, came: { text: '2.119', exact: false } })
    expect(judge(r, hop(r, [1, 4]))).toMatchObject({ verdict: 'before', off: -1 })
    expect([along(0), along(12), along(24)]).toEqual([0, 0.5, 0.75])
    expect([goalOf(r), stops(r, one)]).toEqual([2, [5]])
    for (const f of frets)
      for (const at of triesOf(f)) {
        const o = judge(f, hop(f, at))
        const off = added(f, at) - goalFrets(f)
        expect(o.verdict).toBe(off === 0 ? 'lands' : off < 0 ? 'before' : 'past')
      }
  })

  it('LU-23: “can’t be done” is right where no set is exact', () => {
    for (const r of ROUNDS.pool(3) as readonly SlotRound[]) {
      const said3 = sayCant(r, place(r, fresh(r), 0))
      expect(said3).toMatchObject({ placed: [], cant: true })
      const o = judge(r, said3)
      expect([o.right, o.verdict]).toEqual(exactOf(r).length ? [false, 'can'] : [true, 'cant'])
      expect(o.came).toBeNull()
    }
  })
})

describe('the player’s work', () => {
  it('LU-03: goes in after what is there, closes up, and goes back where it would stick out too far', () => {
    const r = slotAt(1)
    let work = place(r, fresh(r), 1)
    work = place(r, work, 2)
    work = place(r, work, 5)
    expect(work.placed).toEqual([1, 2, 5])
    const at = lying(r, work)
    expect(at.map((l) => l.piece)).toEqual([null, 1, 2, 5])
    expect(at.at(-1)?.to).toEqual(reachOf(r, work))
    expect(takeOut(work, 2).placed).toEqual([1, 5])
    expect(lying(r, takeOut(work, 2))[2]?.from).toEqual(rooted(60, 60))
    expect(tap(r, work, 1).placed).toEqual([2, 5])
    expect(tap(r, tap(r, work, 1), 1).placed).toEqual([2, 5, 1])
    // √2 + 3 3/5 is just past the end already, and 1 more is more than 1 cm past it.
    const full = place(r, fresh(r), 0)
    expect(place(r, full, 1)).toBe(full)
    expect(goesIn(r, full, 2)).toBe(true)
    expect(place(r, full, 0)).toBe(full)
    expect(place(r, full, 99)).toBe(full)
    // The end and 1 cm more is still allowed.
    const tray = first(4)
    expect(place(tray, turn(tray, place(tray, fresh(tray), 0), 1), 2).placed).toEqual([0])
    for (const f of filled)
      for (const w of exactOf(f)) {
        const start = w.square === null ? fresh(f) : turn(f, fresh(f), w.square)
        for (const order of [w.placed, [...w.placed].reverse()])
          expect(
            judge(
              f,
              order.reduce((v, i) => place(f, v, i), start),
            ).right,
            f.id,
          ).toBe(true)
      }
  })

  it('LU-05, LU-23 to LU-25: is ready when it can be played out', () => {
    const [one, three, four, five] = [first(1), first(3), first(4), first(5)]
    expect(ready(one, fresh(one))).toBe(false)
    expect(ready(one, place(one, fresh(one), 3))).toBe(true)
    expect([one, three, four, five].map(hasCant)).toEqual([false, true, false, false])
    expect(sayCant(one, fresh(one))).toEqual(fresh(one))
    const cant = sayCant(three, fresh(three))
    expect(ready(three, cant)).toBe(true)
    expect(sayCant(three, cant)).toEqual(fresh(three))
    expect(place(three, cant, 0)).toMatchObject({ placed: [0], cant: false })
    const square = turn(four, fresh(four), 1)
    expect(ready(four, square)).toBe(false)
    expect(ready(four, place(four, fresh(four), 0))).toBe(false)
    expect(ready(four, place(four, square, 0))).toBe(true)
    expect(turn(four, square, 1)).toEqual(fresh(four))
    expect(turn(four, square, 2)).toMatchObject({ square: 2 })
    // LU-24: a wider diamond than there is room for goes back.
    const full = place(four, place(four, fresh(four), 0), 2)
    expect(turn(four, full, 2)).toBe(full)
    const jump = place(five, fresh(five), 0)
    expect(ready(five, jump)).toBe(false)
    const both = place(five, jump, 1)
    expect(ready(five, both)).toBe(true)
    expect(place(five, both, 2)).toBe(both)
    expect(turn(five, both, 0)).toBe(both)
  })

  it('SH-50: comes back as it was, and anything else at all is a fresh one', () => {
    for (const r of all)
      for (const work of [fresh(r), ...triesAt(r)])
        expect(restore(r, JSON.parse(JSON.stringify(work)))).toEqual(work)
    const three = first(3)
    const cant = sayCant(three, fresh(three))
    expect(restore(three, cant)).toEqual(cant)
    for (const level of LEVELS) {
      const r = first(level)
      const { id, kind } = r
      const other = all.find((o) => o.kind === r.kind && o !== r)
      for (const x of [
        null,
        undefined,
        0,
        'x',
        [],
        {},
        { id, kind },
        { id, kind, placed: 'x', square: null },
        { id, kind, placed: [99], square: null },
        { id, kind, placed: [1.5], square: null },
        { id, kind, placed: [0, 0], square: null },
        { id, kind, placed: [null], square: null },
        { id, kind: 'x', placed: [0] },
        other && place(other, fresh(other), 0),
      ])
        expect(restore(r, x)).toEqual(fresh(r))
    }
    const four = first(4)
    for (const square of [99, -1, 'x', 0.5, undefined])
      expect(restore(four, { ...fresh(four), square, placed: [0] })).toEqual(fresh(four))
  })

  it('HS-12: Again after a miss has it as it was left, and nothing after a right one', () => {
    for (const r of all)
      for (const work of triesAt(r).slice(0, 40))
        expect(again(r, work)).toEqual(judge(r, work).right ? null : work)
  })
})

describe('the words (§3 to §6)', () => {
  it('open with the round’s own numbers, in eight words at most', () => {
    const says = (level: Level) => [words.openingOf(first(level)), words.secondOf(first(level))]
    expect(LEVELS.map(says)).toEqual([
      ['Fill the 5 cm slot exactly.', 'The diamond stays. Add one piece or more.'],
      ['Fill the 5 cm slot exactly.', 'The diamond stays. Add one piece or more.'],
      ['Fill the 4 cm slot, if you can.', 'Or say that it can’t be done.'],
      ['Pick a diamond, then fill the slot.', 'Some diamonds are a whole number wide.'],
      ['Which jumps land exactly halfway?', 'Jumps divide the string. Halfway is ÷ 2.'],
    ])
    expect(words.secondOf(first(1))).toBe(words.OPENING)
    expect(frets.map(words.openingOf)).toContain('Which jumps leave exactly a quarter?')
    for (const r of all) {
      expect(words.openingOf(r).split(' ').length).toBeLessThanOrEqual(8)
      if (r.kind !== 'tray') expect(words.openingOf(r)).toContain(words.goalIn(r))
    }
  })

  it('say what comes of every try in a line of the spec’s, and out loud', () => {
    const lines = new Set<string>(Object.values(words.RESULT))
    const said4 = new Set<string>()
    const bad: string[] = []
    for (const r of all)
      for (const work of [...triesAt(r), ...(hasCant(r) ? [sayCant(r, fresh(r))] : [])]) {
        const line = words.lineFor(r, work)
        const loud = words.cameTo(r, work)
        said4.add(line)
        if (!lines.has(line) || line.startsWith('Yes. ') !== judge(r, work).right) bad.push(r.id)
        if (!/^(Yes|Not yet)\. /.test(line) || /undefined|NaN|\bnull\b| {2}/.test(loud))
          bad.push(loud)
      }
    expect(bad).toEqual([])
    expect(said4).toEqual(lines)
    const r = slotAt(1)
    expect(words.cameTo(r, workOf(r, { square: null, placed: [5, 3] }))).toBe(
      'root 2, plus 2 minus root 2, plus 3, comes to exactly 5.',
    )
    expect(words.cameTo(r, workOf(r, { square: null, placed: [0] }))).toBe(
      'root 2, plus 3 and 3 fifths, comes to about 5.014, about 0.014 centimeters too long.',
    )
    // LU-41: a diamond from a square as the paper has it.
    const four = slotAt(4)
    expect(words.cameTo(four, workOf(four, { square: 1, placed: [0] }))).toBe(
      'root 2 times root 2, plus 3, comes to exactly 5.',
    )
    expect(words.cameTo(four, workOf(four, { square: 2, placed: [2] }))).toBe(
      '2 times root 2, plus 2, comes to about 4.828, about 0.172 centimeters too short.',
    )
    const five = first(5) as FretRound
    expect(words.cameTo(five, hop(five, [3, 4]))).toBe(
      '6 plus 7 is 13 twelfths. That divides the string by about 2.119, 1 fret past the mark.',
    )
  })

  it('name every piece, square and card, and whether it is in', () => {
    const r = slotAt(1)
    const work = place(r, fresh(r), 5)
    expect(words.NAME.piece(r, work, 5)).toBe(
      'Piece, 2 minus root 2 centimeters, about 0.59, in the slot',
    )
    expect(words.NAME.piece(r, work, 1)).toBe('Piece, 1 centimeter, on the rack')
    expect(words.NAME.piece(r, work, 2)).toBe('Piece, a half of a centimeter, on the rack')
    const four = first(4)
    expect(words.NAME.square(four, turn(four, fresh(four), 1), 1)).toBe(
      'Diamond from the square with side root 2, in the slot',
    )
    expect(words.NAME.square(four, fresh(four), 0)).toBe('Square with side 1, in the tray')
    const five = first(5)
    expect(words.NAME.card(five, place(five, fresh(five), 2), 2)).toBe(
      'Jump of 5 frets, divides the string by 2 to the 5 twelfths, about 1.33, jump 1',
    )
    expect(words.SIGN.about(rooted(0, 60))).toBe('about 1.41')
    for (const q of all) expect(words.told(q)).not.toMatch(/undefined|NaN|\bnull\b/)
  })

  it('keep the copy rules (BK-63)', () => {
    const shown = [
      ...all.flatMap((r) => [words.openingOf(r), words.secondOf(r), words.told(r)]),
      ...Object.values(words.RESULT),
      ...words.LESSONS.flat().flatMap((p) => [p.head, p.text]),
      ...words.REAL.pictures.flatMap((p) => [p.head, p.text]),
      words.REAL.head,
      words.REAL.last,
      words.SIGN.cant,
    ]
    for (const line of new Set(shown))
      expect(line).not.toMatch(/!|\b(wrong|incorrect|test|level|score|round 1|try again)\b/i)
    expect(words.LESSONS.map((b) => b.length)).toEqual([3, 3])
    expect(words.REAL.pictures.length).toBe(3)
  })
})
