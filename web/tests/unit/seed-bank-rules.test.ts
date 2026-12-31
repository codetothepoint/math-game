// specs/stalls/w09-seed-bank.md: the rounds, what comes of every way to answer one, what is kept, and every word.
import { describe, expect, it } from 'vitest'
import { framed, goalOf } from '../../src/stalls/seed-bank/goal.ts'
import {
  askedOf,
  bedOf,
  bedsOf,
  decimal,
  labelWith,
  partsOf,
  playFix,
  playGrow,
  repeats,
  ruleText,
  sameSeason,
  seasonOf,
  sumOf,
  sumText,
  type Season,
} from '../../src/stalls/seed-bank/grow.ts'
import {
  isFirstEver,
  ROUNDS,
  type Card,
  type Fix,
  type Grow,
  type Seed,
} from '../../src/stalls/seed-bank/rounds.ts'
import * as words from '../../src/stalls/seed-bank/words.ts'
import {
  again,
  bag,
  canBag,
  canTurn,
  fresh,
  isRight,
  LEAST,
  MOST,
  outcomeOf,
  pickCard,
  pickNumber,
  plant,
  ready,
  restore,
  room,
  tapHole,
  turn,
  type Work,
} from '../../src/stalls/seed-bank/work.ts'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { spoken } from '../../src/stalls/shop/board.ts'
import { MEANS } from '../../src/stalls/shop/hollow.ts'
import { GOLD, INK } from '../../src/stalls/shop/world-09.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import {
  finish,
  freshShop,
  nextPlay,
  roundOf,
  type ShopState,
} from '../../src/stalls/shop/state.ts'

const all = LEVELS.flatMap((level) => ROUNDS.pool(level))
const isGrow = (r: Seed): r is Grow => r.kind === 'grow'
const grows = (level?: Level): readonly Grow[] =>
  all.filter(isGrow).filter((r) => !level || r.level === level)
const fixes = all.filter((r): r is Fix => r.kind === 'fix')
const first = (level: Level): Seed => {
  const r = ROUNDS.pool(level).find((x) => x.id === ROUNDS.fixed[level])
  if (!r) throw new Error(String(level))
  return r
}
const firstGrow = (level: 1 | 2 | 3 | 4): Grow => {
  const r = first(level)
  if (r.kind !== 'grow') throw new Error(r.id)
  return r
}
const firstFix = (): Fix => {
  const r = first(5)
  if (r.kind !== 'fix') throw new Error(r.id)
  return r
}
const rightCard = (r: Grow): number =>
  r.cards.findIndex((c) => sameSeason(seasonOf(c), r.rule.season))
const cardAt = (r: Grow, i: number): Card => {
  const c = r.cards[i]
  if (!c) throw new Error(`${r.id} ${String(i)}`)
  return c
}
const counts = (r: Seed): number[] => {
  const { start, season } = askedOf(r)
  return bedsOf(start, season, r.seasons).map((b) => b.count)
}
const isTimes = (s: Season): boolean => s.by === 'times'
const share = <T>(items: readonly T[], is: (t: T) => boolean): number =>
  items.filter(is).length / items.length

/** The same worked out another way: one season after another, in fractions of BigInts. */
function slowly(start: number, s: Season, seasons: number): { over: bigint; under: bigint }[] {
  const beds = [{ over: BigInt(start), under: 1n }]
  for (let k = 0; k < seasons; k++) {
    const { over, under } = beds.at(-1) ?? { over: 0n, under: 1n }
    if (s.by === 'times') beds.push({ over: over * BigInt(s.n), under: under * BigInt(s.d) })
    else {
      const v = over + BigInt(s.add) * under
      beds.push({ over: v < 0n ? 0n : v, under })
    }
  }
  return beds
}
const same = (a: { over: bigint; under: bigint }, b: { over: bigint; under: bigint }): boolean =>
  a.over * b.under === b.over * a.under

describe('how a patch grows (§3, SB-20)', () => {
  it('what each card does', () => {
    const does = (c: Card) => partsOf({ start: 1, season: seasonOf(c) })
    const written = (c: Card): string => `${does(c).sign}${does(c).by}`
    expect(written({ what: 'turns', n: 3 })).toBe('×3')
    expect(written({ what: 'stays', n: 1 })).toBe('×2')
    expect(written({ what: 'patch', n: 2 })).toBe('+2')
    expect(written({ what: 'eatShare', of: 5 })).toBe('×0.8')
    expect(written({ what: 'leaveShare', of: 5 })).toBe('×0.2')
    expect(written({ what: 'eatShare', of: 4 })).toBe('×0.75')
    expect(written({ what: 'eatShare', of: 10 })).toBe('×0.9')
    expect(written({ what: 'eatShare', of: 2 })).toBe('×0.5')
    expect(written({ what: 'moreShare', of: 4 })).toBe('×1.25')
    expect(written({ what: 'moreShare', of: 5 })).toBe('×1.2')
    expect(written({ what: 'moreShare', of: 2 })).toBe('×1.5')
    expect(written({ what: 'eat', n: 8 })).toBe('−8')
    expect(written({ what: 'come', n: 8 })).toBe('+8')
    expect(decimal(1, 4)).toBe('0.25')
    expect(decimal(21, 20)).toBe('1.05')
  })

  it('every bed of every way to answer is what BigInts make of it, one season after another', () => {
    const bad: string[] = []
    const check = (id: string, start: number, s: Season, seasons: number): void => {
      slowly(start, s, seasons).forEach(({ over, under }, k) => {
        const b = bedOf(start, s, k)
        const off = 2n * (BigInt(b.count) * under - over)
        const near = off <= under && off > -under - 1n
        if (!near || b.exact !== (over % under === 0n)) bad.push(`${id}: ${String(start)}`)
        if (b.drawn > 100 || b.all !== b.count <= 100 || b.small !== b.drawn > 30) bad.push(id)
      })
    }
    for (const r of grows())
      for (const c of r.cards)
        for (let start = 0; start <= room(r); start++) check(r.id, start, seasonOf(c), r.seasons)
    for (const r of fixes)
      for (let a = LEAST; a <= MOST; a++)
        for (let b = LEAST; b <= MOST; b++) check(r.id, a, labelWith(r, a, b).season, r.seasons)
    expect(bad).toEqual([])
  })

  it('SB-10: what is written out is true, and stops once the mice have had them all', () => {
    const times = (n: number, d = 1): Season => ({ by: 'times', n, d })
    expect(sumText(sumOf(3, times(2), 3))).toBe('3 × 2 × 2 × 2 = 24')
    expect(sumText(sumOf(3, { by: 'plus', add: 2 }, 3))).toBe('3 + 2 + 2 + 2 = 9')
    expect(sumText(sumOf(50, times(4, 5), 2))).toBe('50 × 0.8 × 0.8 = 32')
    expect(sumText(sumOf(37, times(4, 5), 2))).toBe('37 × 0.8 × 0.8 ≈ 24')
    expect(sumText(sumOf(13, { by: 'plus', add: -10 }, 3))).toBe('13 − 10 − 3 = 0')
    expect(sumText(sumOf(8, times(6), 3))).toBe('8 × 6 × 6 × 6 = 1,728')
    const bad: string[] = []
    for (const r of grows())
      for (const c of r.cards)
        for (let start = 1; start <= room(r); start++) {
          const sum = sumOf(start, seasonOf(c), r.seasons)
          const each = sum.each.map(Number)
          const came =
            sum.sign === '×'
              ? each.reduce((a, b) => a * b, start)
              : each.reduce((a, b) => (sum.sign === '−' ? a - b : a + b), start)
          const total = Number(sum.total.replace(',', ''))
          const off = Math.abs(came - total)
          if (sum.equals === '=' ? off > 1e-9 : off > 0.5 + 1e-9 || off < 1e-9) bad.push(r.id)
        }
    expect(bad).toEqual([])
  })
})

describe('the rounds (§4)', () => {
  it('SB-26: each level’s first round is the spec’s, and so is what is right', () => {
    const rules = ([1, 2, 3, 4] as const).map((level) => {
      const r = firstGrow(level)
      return [ruleText(r.rule), r.rule.start, words.cardText(cardAt(r, rightCard(r)))]
    })
    expect(rules).toEqual([
      ['3 × 2^seasons', 3, 'Each plant turns into 2'],
      ['2 + 3 × seasons', 2, 'The whole patch gets 3 more'],
      ['3 × 2^seasons', 3, 'Each plant stays and adds 1'],
      ['50 × 0.8^seasons', 50, 'Mice eat a fifth of them'],
    ])
    expect(counts(first(1))).toEqual([3, 6, 12, 24])
    expect(counts(first(4))).toEqual([50, 40, 32])
    const five = firstFix()
    expect(ruleText(five.label)).toBe('4 × 2^seasons')
    expect([counts(five), five.covered]).toEqual([[4, 12, 36], false])
    expect(playFix(five, 4, 3).right).toBe(true)
    // SB-03's four, as they are drawn.
    expect(firstGrow(1).cards.map(words.cardText)).toEqual([
      'Each plant turns into 2',
      'Each plant turns into 3',
      'The whole patch gets 2 more',
      'The whole patch gets 3 more',
    ])
    expect(all.filter(isFirstEver)).toEqual([first(1)])
  })

  it('are the same every time, with an id each', () => {
    for (const level of LEVELS) {
      const pool = ROUNDS.pool(level)
      expect(ROUNDS.pool(level)).toBe(pool)
      expect(new Set(pool.map((r) => r.id)).size).toBe(pool.length)
      expect(pool.length).toBeGreaterThanOrEqual(30)
      expect(pool.length).toBeLessThanOrEqual(300)
      expect(pool.every((r) => r.level === level)).toBe(true)
    }
    // An id says all of it: a change here puts away the rounds players have left unfinished.
    expect(ROUNDS.fixed[1]).toBe('3 × 2^seasons, 3: turns 2, turns 3, patch 2, patch 3')
    expect(ROUNDS.fixed[5]).toBe('4 × 2^seasons, grew 4 × 3^seasons, 2')
  })

  it('levels 1 to 4: one start and one card are right, and everything else is what §3 calls it', () => {
    const bad: string[] = []
    for (const r of grows()) {
      const right = rightCard(r)
      expect(r.cards.length).toBe(4)
      expect(new Set(r.cards.map(words.cardText)).size, r.id).toBe(4)
      const asked = slowly(r.rule.start, r.rule.season, r.seasons)
      let answers = 0
      r.cards.forEach((c, i) => {
        for (let start = 1; start <= room(r); start++) {
          const came = playGrow(r, start, c)
          // Judged by what is in the beds, and nothing else.
          const mine = slowly(start, seasonOf(c), r.seasons)
          const beds = mine.map((v, k) => same(v, asked[k] ?? { over: -1n, under: 1n }))
          const isIt = beds.every(Boolean)
          answers += isIt ? 1 : 0
          const old = c.what === 'stays' && isTimes(r.rule.season) && c.n === repeats(r.rule)
          const is =
            start === r.rule.start
              ? i === right
                ? 'right'
                : old
                  ? 'old'
                  : 'seasons'
              : i === right
                ? 'start'
                : 'both'
          // What Chien says is there to see: the first beds match, or they don't.
          const seen = (is === 'right' || is === 'seasons' || is === 'old') === beds[0]
          if (came.result !== is || came.right !== isIt || !seen)
            bad.push(`${r.id} ${String(start)}`)
        }
      })
      expect(answers, r.id).toBe(1)
    }
    expect(bad).toEqual([])
  })

  it('level 5: one label is true, and one step on the number that is off gets there or not', () => {
    for (const r of fixes) {
      const [start, by] = [r.grew.start, repeats(r.grew)]
      let answers = 0
      for (let a = LEAST; a <= MOST; a++)
        for (let b = LEAST; b <= MOST; b++) {
          const came = playFix(r, a, b)
          expect(came.result).toBe(came.right ? 'labelRight' : 'labelOff')
          // Under straw too: what can be seen of it leaves one label only.
          const seen = (bs: readonly { readonly count: number }[]): string =>
            bs
              .slice(r.covered ? 1 : 0)
              .map((x) => x.count)
              .join()
          expect(seen(came.mine) === seen(came.asked), r.id).toBe(came.right)
          answers += came.right ? 1 : 0
        }
      expect(answers, r.id).toBe(1)
      for (const [a, b] of [
        [start - 1, by],
        [start + 1, by],
        [start, by - 1],
        [start, by + 1],
      ] as const)
        expect(playFix(r, a, b).right).toBe(false)
      // SB-25: exactly one is off, by one or two, and the kind never is.
      const off = [r.label.start - start, repeats(r.label) - by]
      expect(off.filter((v) => v !== 0).length, r.id).toBe(1)
      expect(Math.abs(off[0] ?? 0) + Math.abs(off[1] ?? 0)).toBeLessThanOrEqual(2)
      expect(r.label.season.by).toBe(r.grew.season.by)
      expect(r.label.start).not.toBe(repeats(r.label))
    }
  })

  it('SB-20 to SB-25: its numbers are the ones the spec has', () => {
    for (const r of all) {
      const { start, season } = askedOf(r)
      const beds = bedsOf(start, season, r.seasons)
      expect(
        beds.every((b) => b.exact && b.count >= 1 && b.count <= 100),
        r.id,
      ).toBe(true)
      // Three seasons unless a third doesn't fit.
      const next = bedOf(start, season, 3)
      expect(r.seasons, r.id).toBe(next.exact && next.count >= 1 && next.count <= 100 ? 3 : 2)
      if (r.kind === 'fix' || r.level < 4) {
        expect(start).toBeGreaterThanOrEqual(2)
        expect(start).toBeLessThanOrEqual(8)
        expect(start, r.id).not.toBe(repeats(askedOf(r)))
      }
    }
    for (const r of grows(1)) {
      const n = repeats(r.rule)
      expect(isTimes(r.rule.season) ? [2, 3, 4] : [2, 3, 4, 5, 6]).toContain(n)
      const of = (what: Card['what']) =>
        r.cards.flatMap((c) => (c.what === what && 'n' in c ? [c.n] : [])).sort()
      expect(of('turns')).toEqual(of('patch'))
      expect(of('turns')).toContain(n)
      expect(Math.abs((of('turns')[0] ?? 0) - (of('turns')[1] ?? 0))).toBe(1)
      expect(of('turns')).not.toContain(1)
    }
    for (const r of grows(2)) {
      const both = [r.rule.start, repeats(r.rule)]
      expect(both.every((v) => v >= 2 && v <= 5)).toBe(true)
      const made = both.flatMap((n) => [`turns ${String(n)}`, `patch ${String(n)}`])
      expect(r.cards.map((c) => `${c.what} ${'n' in c ? String(c.n) : ''}`).sort()).toEqual(
        made.sort(),
      )
    }
    // All four arrangements of each pair.
    expect(new Set(grows(2).map((r) => ruleText(r.rule))).size).toBe(24)
    for (const r of grows(3)) {
      // SB-23: the rule's own number is always there to be taken for how many each adds.
      const n = repeats(r.rule)
      expect(
        r.cards.some((c) => c.what === 'stays' && c.n === n),
        r.id,
      ).toBe(true)
      expect(r.cards.some((c) => c.what === 'turns')).toBe(false)
    }
    const shares = new Set<string>()
    for (const r of grows(4)) {
      const { start, season } = r.rule
      expect(start).toBeGreaterThanOrEqual(10)
      expect(start).toBeLessThanOrEqual(100)
      const [a = 0, b = 0, c = 0] = counts(r)
      const plants = r.cards.flatMap((card) => {
        const s = seasonOf(card)
        return s.by === 'plus' ? [s.add] : []
      })
      expect(plants.length).toBe(2)
      if (season.by === 'plus') expect(plants).toContain(season.add)
      else {
        shares.add(partsOf(r.rule).by)
        // SB-24: one right for the first season only, and one for the second.
        expect(plants, r.id).toContain(b - a)
        expect(plants, r.id).toContain(c - b)
        expect(b - a).not.toBe(c - b)
      }
    }
    expect([...shares].sort()).toEqual([
      '0.2',
      '0.25',
      '0.5',
      '0.75',
      '0.8',
      '0.9',
      '1.2',
      '1.25',
      '1.5',
    ])
  })

  it('SB-20: multiplying about as often as adding, at every step of every level', () => {
    for (const level of LEVELS) {
      const easy = ROUNDS.among(level, 0, null)
      const more = ROUNDS.among(level, 1, easy[0]?.id ?? null)
      const most = ROUNDS.among(level, 2, more[0]?.id ?? null)
      for (const some of [easy, more, most, ROUNDS.pool(level)]) {
        const p = share(some, (r) => isTimes(askedOf(r).season))
        expect(p, String(level)).toBeGreaterThanOrEqual(level === 4 ? 0.55 : 0.4)
        expect(p, String(level)).toBeLessThanOrEqual(level === 4 ? 0.65 : 0.6)
      }
    }
  })

  it('HS-14, SB-27: gets harder with each one right, and easier again after a miss', () => {
    for (const level of LEVELS) {
      const easy = ROUNDS.among(level, 0, null)
      const [e] = easy
      const more = ROUNDS.among(level, 1, e?.id ?? null)
      const most = ROUNDS.among(level, 2, more[0]?.id ?? null)
      expect(ROUNDS.among(level, 1, ROUNDS.fixed[level]).every((r) => easy.includes(r))).toBe(true)
      expect(ROUNDS.among(level, 0, most[0]?.id ?? null).every((r) => easy.includes(r))).toBe(true)
      expect(ROUNDS.among(level, 5, most[0]?.id ?? null).some((r) => most.includes(r))).toBe(true)
      expect(easy.some((r) => more.includes(r) || most.includes(r))).toBe(false)
      for (const some of [easy, more, most]) expect(some.length).toBeGreaterThan(30)
      const big = (rs: readonly Seed[], kind: Season['by']): number => {
        const of = rs.filter((r) => askedOf(r).season.by === kind)
        return of.reduce((s, r) => s + (counts(r).at(-1) ?? 0), 0) / of.length
      }
      if (level < 4)
        for (const kind of ['times', 'plus'] as const) {
          expect(big(more, kind), String(level)).toBeGreaterThan(big(easy, kind))
          expect(big(most, kind), String(level)).toBeGreaterThan(big(more, kind))
        }
      if (level === 4) {
        const of = (rs: readonly Seed[]) =>
          new Set(rs.flatMap((r) => (isTimes(askedOf(r).season) ? [partsOf(askedOf(r)).by] : [])))
        expect([...of(easy)].sort()).toEqual(['0.5', '1.5'])
        expect([...of(more)].sort()).toEqual(['0.25', '0.75', '1.25'])
        expect([...of(most)].sort()).toEqual(['0.2', '0.8', '0.9', '1.2'])
      }
      if (level === 5) {
        const straw = (rs: readonly Seed[]) => rs.map((r) => r.kind === 'fix' && r.covered)
        expect(straw(easy)).not.toContain(true)
        expect(straw([...more, ...most])).not.toContain(false)
      }
    }
  })

  it('SH-10: never runs out, and never asks for the same rule twice running', () => {
    const random = seededRandom(5)
    let s: ShopState = freshShop()
    let before = ''
    const seen = new Set<string>()
    for (let i = 0; i < 4000; i++) {
      const play = nextPlay(s, ROUNDS, random)
      const r = roundOf(ROUNDS, play)
      if (!r) throw new Error(play.id)
      if (!play.fixed) expect(`${String(s.level)} ${ruleText(askedOf(r))}`).not.toBe(before)
      before = `${String(s.level)} ${ruleText(askedOf(r))}`
      seen.add(play.id)
      s = finish(s, play, random() < 0.62, true).state
      if (!before.startsWith(String(s.level))) before = ''
    }
    expect(seen.size).toBeGreaterThan(500)
  })
})

/** How often a way of picking a card without reading the rule finds the right one. Ties share. */
const wins = (rs: readonly Grow[], ways: (r: Grow) => readonly number[]): number =>
  rs.reduce((s, r) => {
    const picked = ways(r)
    return s + (picked.includes(rightCard(r)) ? 1 / picked.length : 0)
  }, 0) / rs.length
const those = (r: Grow, is: (c: Card) => boolean): readonly number[] => {
  const some = r.cards.flatMap((c, i) => (is(c) ? [i] : []))
  return some.length ? some : r.cards.map((_, i) => i)
}
const most = (r: Grow, of: (c: Card) => number): readonly number[] => {
  const top = Math.max(...r.cards.map(of))
  return those(r, (c) => of(c) === top)
}
const numberOn = (c: Card): number => ('of' in c ? 1 / c.of : c.n)
/** What the patch would come to with a card, were the start right: the tallest or the shortest pile. */
const comes = (r: Grow) => (c: Card) => bedOf(r.rule.start, seasonOf(c), r.seasons).count

describe('no giveaway (HS-15)', () => {
  it('SB-01: the first number is the start in 40 to 65 of a hundred rounds at each of levels 2 to 4', () => {
    for (const level of [2, 3, 4] as const) {
      // Read off the rule as it is written, and not off how it was made.
      const p = share(
        grows(level),
        (r) =>
          /^\d+/.exec(words.openingOf(r).split('plants = ')[1] ?? '')?.[0] ===
            String(r.rule.start) &&
          !/^[\d.]+(\^| × seasons)/.test(words.openingOf(r).split('plants = ')[1] ?? ''),
      )
      expect(p, String(level)).toBeGreaterThanOrEqual(0.4)
      expect(p, String(level)).toBeLessThanOrEqual(0.65)
    }
    // At level 1, and where a level begins, it is in the usual order; and what is taken away never stands first.
    expect(grows(1).some((r) => r.turned)).toBe(false)
    for (const level of [1, 2, 3, 4] as const) expect(firstGrow(level).turned).toBe(false)
    expect(grows().some((r) => r.turned && ruleText(r.rule).includes('−'))).toBe(false)
    // From level 3 on some of those that multiply are turned as well.
    for (const level of [3, 4] as const)
      expect(grows(level).some((r) => r.turned && isTimes(r.rule.season))).toBe(true)
    expect(grows(2).some((r) => r.turned && isTimes(r.rule.season))).toBe(false)
    const said = grows(3).find((r) => r.turned && isTimes(r.rule.season))
    expect(said && words.told(said)).toMatch(/to the power of the seasons, times \d\. It grows/)
  })
  it('no way of picking a card without the rule wins anywhere near half of the time', () => {
    const report: Record<string, number[]> = {}
    const say = (name: string, ways: (r: Grow) => readonly number[]): void => {
      report[name] = ([1, 2, 3, 4] as const).map((l) => Math.round(wins(grows(l), ways) * 100))
    }
    for (let i = 0; i < 4; i++) say(`place ${String(i + 1)}`, () => [i])
    say('the largest number', (r) => most(r, numberOn))
    say('the smallest number', (r) => most(r, (c) => -numberOn(c)))
    say('grows the most', (r) => most(r, comes(r)))
    say('grows the least', (r) => most(r, (c) => -comes(r)(c)))
    // Second and third in how much they grow, which takes playing out all four.
    const rank = (r: Grow, at: number) => {
      const sorted = r.cards.map(comes(r)).sort((a, b) => b - a)
      return those(r, (c) => comes(r)(c) === sorted[at])
    }
    say('grows second most', (r) => rank(r, 1))
    say('grows third most', (r) => rank(r, 2))
    say('always by plant', (r) => those(r, (c) => c.what === 'turns' || c.what === 'stays'))
    say('always the patch', (r) => those(r, (c) => c.what === 'patch'))
    say('smallest by plant', (r) =>
      most(r, (c) => (c.what === 'turns' || c.what === 'stays' ? 9 - c.n : -9)),
    )
    say('largest of the patch', (r) => most(r, (c) => (c.what === 'patch' ? c.n : -9)))
    say('mice eat a share', (r) => those(r, (c) => c.what === 'eatShare'))
    say('a share, whichever', (r) => those(r, (c) => 'of' in c))
    say('a number, whichever', (r) => those(r, (c) => c.what === 'eat' || c.what === 'come'))
    // Nor does the start give the card away, taken for the number on it.
    say('the start’s number', (r) => those(r, (c) => 'n' in c && c.n === r.rule.start))
    // Nor the kind that three of the four cards have, or the one that only one has.
    const kinds = (r: Grow) => (c: Card) => r.cards.filter((o) => o.what === c.what).length
    say('the odd one out', (r) => most(r, (c) => -kinds(r)(c)))
    say('of the usual kind', (r) => most(r, kinds(r)))
    for (const [name, at] of Object.entries(report))
      for (const [i, v] of at.entries())
        // Whoever has played out all four has read every one of them, and still it is no rule.
        expect(v, `${name}, ${String(i + 1)}`).toBeLessThanOrEqual(name.endsWith('most') ? 48 : 40)
    for (let i = 1; i <= 4; i++)
      for (const v of report[`place ${String(i)}`] ?? []) {
        expect(v).toBeGreaterThanOrEqual(20)
        expect(v).toBeLessThanOrEqual(30)
      }
  })

  it('level 3 and level 4: the one that isn’t the trap isn’t always the one', () => {
    // With the old plants forgotten, or a share taken the other way round, it is never right; but nor is any one other.
    const three = grows(3)
    expect(wins(three, (r) => those(r, (c) => c.what === 'stays' && c.n === repeats(r.rule)))).toBe(
      0,
    )
    const four = grows(4).filter((r) => isTimes(r.rule.season))
    for (const what of ['eatShare', 'leaveShare', 'moreShare'] as const)
      expect(wins(four, (r) => those(r, (c) => c.what === what))).toBeLessThanOrEqual(0.5)
    // Both numbers of plants are right about as often, where one is.
    const plants = grows(4).filter((r) => !isTimes(r.rule.season))
    const large = wins(plants, (r) => most(r, (c) => ('of' in c ? 0 : c.n)))
    expect(large).toBeGreaterThan(0.3)
    expect(large).toBeLessThan(0.7)
  })

  it('level 5: neither number, nor one way to turn it, is right much more often', () => {
    const startOff = (r: Fix): boolean => r.label.start !== r.grew.start
    const up = (r: Fix): boolean =>
      r.grew.start + repeats(r.grew) > r.label.start + repeats(r.label)
    const ways: Readonly<Record<string, number>> = {
      'the start is off': share(fixes, startOff),
      'it is too small': share(fixes, up),
      'the larger one is off': share(
        fixes,
        (r) => startOff(r) === r.label.start > repeats(r.label),
      ),
    }
    for (const [name, v] of Object.entries(ways)) {
      expect(v, name).toBeGreaterThan(0.38)
      expect(v, name).toBeLessThan(0.62)
    }
    // One press on a number, without looking.
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const)
      expect(
        share(fixes, (r) => playFix(r, r.label.start + a, repeats(r.label) + b).right),
      ).toBeLessThan(0.2)
  })
})

describe('the player’s work', () => {
  it('SB-02: tapping holes plants up to one and takes the last one out', () => {
    const r = firstGrow(1)
    let w = tapHole(r, fresh(r), 5)
    expect(w.start).toBe(5)
    w = tapHole(r, w, 3)
    expect(w.start).toBe(3)
    w = tapHole(r, w, 3)
    expect(w.start).toBe(2)
    expect(tapHole(r, tapHole(r, fresh(r), 1), 1).start).toBe(0)
    expect([plant(r, w, 99).start, plant(r, w, -4).start]).toEqual([8, 0])
  })

  it('SB-24: tens and ones go in and out, and only where they can', () => {
    const r = firstGrow(4)
    let w = fresh(r)
    for (const b of [10, 10, 10, 1, 1] as const) w = bag(r, w, b)
    expect(w.start).toBe(32)
    w = bag(r, bag(r, w, -10), -1)
    expect(w.start).toBe(21)
    expect(bag(r, plant(r, w, 7), -10).start).toBe(7)
    expect(canBag(r, plant(r, w, 95), 10)).toBe(false)
    expect(bag(r, plant(r, w, 100), 1).start).toBe(100)
  })

  it('SB-04: is ready with something planted and a card picked', () => {
    const r = firstGrow(1)
    const w = fresh(r)
    expect(ready(r, w)).toBe(false)
    expect(ready(r, plant(r, w, 3))).toBe(false)
    expect(ready(r, pickCard(r, w, 0))).toBe(false)
    const done = pickCard(r, pickCard(r, plant(r, w, 3), 2), 0)
    expect(ready(r, done)).toBe(true)
    expect(isRight(r, done)).toBe(true)
    expect(pickCard(r, done, 7)).toBe(done)
    expect(outcomeOf(r, w)).toBeNull()
  })

  it('SB-25: a number is picked and turned, and something has to be changed', () => {
    const r = firstFix()
    let w = fresh(r)
    expect(turn(w, 1)).toBe(w)
    expect(ready(r, w)).toBe(false)
    w = turn(pickNumber(w, 'by'), 1)
    expect([w.start, w.by, ready(r, w), isRight(r, w)]).toEqual([4, 3, true, true])
    w = turn(w, -1)
    expect(ready(r, w)).toBe(false)
    for (let i = 0; i < 20; i++) w = turn(w, -1)
    expect([w.by, canTurn(w, -1), canTurn(w, 1)]).toEqual([LEAST, false, true])
    for (let i = 0; i < 20; i++) w = turn(w, 1)
    expect([w.by, canTurn(w, 1)]).toEqual([MOST, false])
  })

  it('every round can be played to its end by these moves', () => {
    for (const r of all) {
      let w: Work
      if (r.kind === 'grow') {
        let g = pickCard(r, fresh(r), rightCard(r))
        if (r.bed === 'holes') g = tapHole(r, g, r.rule.start)
        else {
          while (r.rule.start - g.start >= 10) g = bag(r, g, 10)
          while (g.start < r.rule.start) g = bag(r, g, 1)
        }
        w = g
      } else {
        let f = fresh(r)
        for (const which of ['start', 'by'] as const) {
          const to = which === 'start' ? r.grew.start : repeats(r.grew)
          f = pickNumber(f, which)
          while (f[which] !== to) f = turn(f, f[which] < to ? 1 : -1)
        }
        w = f
      }
      expect(isRight(r, w), r.id).toBe(true)
      expect(again(r, w)).toBeNull()
      expect(restore(r, JSON.parse(JSON.stringify(w)))).toEqual(w)
    }
  })

  it('HS-12: Again after a miss has it as it was left', () => {
    const r = firstGrow(1)
    const miss = pickCard(r, plant(r, fresh(r), 3), 1)
    expect(again(r, miss)).toEqual(miss)
    const f = firstFix()
    const off = turn(pickNumber(fresh(f), 'start'), 1)
    expect(again(f, off)).toEqual(off)
  })

  it('takes anything at all, and leaves out what doesn’t fit', () => {
    const junk = [
      null,
      undefined,
      0,
      'x',
      [],
      {},
      NaN,
      true,
      [1, 2],
      { kind: 'x' },
      { kind: 'grow' },
      { kind: 'fix' },
      { kind: 'grow', start: 1.5, card: 0 },
      { kind: 'grow', start: -1 },
      { kind: 'grow', start: 101 },
      { kind: 'fix', start: 0, by: 2 },
      { kind: 'fix', start: 2, by: 10 },
      { kind: 'fix', start: '2', by: 2 },
    ]
    for (const level of LEVELS)
      for (const x of junk) expect(restore(first(level), x)).toEqual(fresh(first(level)))
    const [one, five] = [firstGrow(1), firstFix()]
    expect(restore(one, fresh(five))).toEqual(fresh(one))
    expect(restore(five, { kind: 'grow', start: 3, card: 1 })).toEqual(fresh(five))
    // Level 4's bed holds more than level 1's.
    expect(restore(one, { kind: 'grow', start: 50, card: 1 })).toEqual(fresh(one))
    expect(restore(one, { kind: 'grow', start: 3, card: 9 })).toEqual({
      kind: 'grow',
      start: 3,
      card: null,
    })
    expect(restore(five, { kind: 'fix', start: 3, by: 3, picked: 7 })).toEqual({
      kind: 'fix',
      start: 3,
      by: 3,
      picked: null,
    })
  })
})

describe('the words (§5, §6)', () => {
  const works = (r: Seed): Work[] =>
    r.kind === 'grow'
      ? r.cards.flatMap((_, card) =>
          [r.rule.start, r.rule.start - 1, 1].map((start): Work => ({ kind: 'grow', start, card })),
        )
      : [
          { kind: 'fix', start: r.grew.start, by: repeats(r.grew), picked: null },
          { kind: 'fix', start: r.label.start + 1, by: 9, picked: null },
        ]

  it('SB-01: the banner has the round’s own rule, in eight words at most', () => {
    expect(words.openingOf(first(1))).toBe('Follow this rule: plants = 3 × 2^seasons')
    expect(words.secondOf(first(1))).toBe('Plant the start. Pick what every season does.')
    expect(words.openingOf(first(5))).toBe('This label isn’t true. Fix one number.')
    expect(words.secondOf(first(5))).toBe('Make it match what grew.')
    expect(goalOf(first(5))).toEqual(['This label isn’t true. Fix one number.'])
    for (const r of grows()) expect(spoken(goalOf(r)), r.id).toBe(words.openingOf(r))
    for (const r of all)
      expect(words.openingOf(r).match(/[A-Za-z’]+/g)?.length, r.id).toBeLessThanOrEqual(8)
  })

  it('SB-01, TS-58: the rule is the goal: one frame in dashes, with nothing that says which number is the start', () => {
    for (const r of grows()) {
      const bits = goalOf(r)
      const rule = bits[1]
      if (bits.length !== 2 || typeof rule !== 'object' || !rule.drawn) throw new Error('no rule')
      const drawn = rule.drawn.draw(0, 0, 16)
      expect(drawn.match(/<rect[^>]*stroke-dasharray/g), r.id).toHaveLength(1)
      expect(drawn).toContain('>goal<')
      // Both numbers in the same plain ink, and the one color is the seasons'.
      const { start, by } = partsOf(r.rule)
      const inks = [start, by].map(
        (n) =>
          new RegExp(`fill="([^"]+)">(?:[^<]* )?${n.replace('.', '\\.')}(?: [^<]*)?<`).exec(
            drawn,
          )?.[1],
      )
      expect(new Set(inks), r.id).toEqual(new Set([INK]))
      for (const color of [MEANS.much, MEANS.every]) expect(drawn).not.toContain(color)
      expect(drawn).toContain(MEANS.times)
    }
  })

  it('SB-06: once it is over it is solid gold, or stays in dashes over what the patch follows', () => {
    const { rule, turned } = first(1) as Grow
    const got = framed({ rule, turned, stand: 'got' }).draw(0, 0, 16)
    expect(got).not.toContain('dasharray')
    expect(got).toContain(`fill="${GOLD}"`)
    expect(got).not.toContain('>goal<')
    for (const r of grows())
      for (const w of works(r)) {
        const came = outcomeOf(r, w)
        if (!came) continue
        const { follows, mine, right } = came
        // Mice that have had them all leave no rule that is true to the end.
        const last = follows && bedsOf(follows.rule.start, follows.rule.season, r.seasons)
        if (last) expect(last.map((b) => b.text)).toEqual(mine.map((b) => b.text))
        else expect(mine.at(-1)?.count, r.id).toBe(0)
        if (right) expect(follows).toEqual({ rule: r.rule, turned: r.turned })
        if (follows)
          expect(ruleText(follows.rule, follows.turned)).not.toMatch(/^[−-]|^\d+ × seasons −/)
      }
  })

  it('Chien says the line of §3, "Yes." only when it is right', () => {
    const lines = new Set<string>(Object.values(words.RESULT))
    for (const r of all)
      for (const w of works(r)) {
        if (!ready(r, w)) continue
        const line = words.lineFor(r, w)
        expect(lines.has(line)).toBe(true)
        expect(line.startsWith(isRight(r, w) ? 'Yes. ' : 'Not yet. '), r.id).toBe(true)
        expect(words.cameTo(r, w)).not.toBe('')
      }
    expect(words.lineFor(first(3), { kind: 'grow', start: 3, card: 1 })).toBe(
      'Not yet. The old plants are still there too.',
    )
  })

  it('SB-41: a screen reader hears the job and both rows of numbers', () => {
    expect(words.told(first(1))).toBe(
      'The goal is a patch that follows this rule: plants equal 3 times 2 to the power of the seasons. It grows for three seasons.',
    )
    expect(words.told(first(5))).toBe(
      'The label says 4 times 2 to the power of the seasons. What grew: 4, 12, 36.',
    )
    expect(words.cameTo(first(1), { kind: 'grow', start: 3, card: 2 })).toBe(
      'Your patch: 3, 5, 7, 9. Its rule: plants equal 3 plus 2 times the seasons. By the rule: 3, 6, 12, 24.',
    )
    expect(words.cameTo(first(1), { kind: 'grow', start: 3, card: 0 })).toBe(
      'Your patch: 3, 6, 12, 24. By the rule: 3, 6, 12, 24.',
    )
    expect(words.cameTo(first(4), { kind: 'grow', start: 37, card: 1 })).toBe(
      'Your patch: 37, about 30, about 24. Its rule: plants equal 37 times 0.8 to the power of the seasons. By the rule: 50, 40, 32.',
    )
    // What is under the straw is never said.
    for (const r of fixes.filter((f) => f.covered)) {
      expect(words.told(r)).toContain('under straw')
      const said = words.told(r).split('there were ')[1]?.match(/\d+/g) ?? []
      expect(said.map(Number)).toEqual(counts(r).slice(1))
    }
  })

  it('keeps to the rules of the copy', () => {
    const { SIGN: s, NAME: n } = words
    const copy = [
      ...all.flatMap((r) => [
        words.openingOf(r),
        words.secondOf(r),
        words.told(r),
        ...(r.kind === 'grow' ? r.cards.map(words.cardText) : []),
        ...works(r).map((w) => words.cameTo(r, w)),
      ]),
      ...Object.values(words.RESULT),
      ...[...words.LESSONS.flat(), ...words.REAL.pages].flatMap((p) => [p.head, p.text]),
      words.REAL.head,
      words.REAL.last,
      ...Object.values(s).filter((v) => typeof v === 'string'),
      s.season(1),
      s.after(3),
      n.bed,
      n.planted(0),
      n.planted(1),
      n.cards,
      n.up,
      n.down,
      n.number('by', 3),
      ...([10, 1, -10, -1] as const).map(n.bag),
    ]
    const bad = /!|\b(wrong|incorrect|test|level|score|round 1|try again)\b/i
    expect(copy.filter((c) => bad.test(c))).toEqual([])
  })

  it('SB-31, TS-35: no lesson’s rule is a round’s', () => {
    expect(words.LESSONS.map((l) => l.length)).toEqual([3, 3])
    expect(words.REAL.pages.length).toBe(3)
    for (const r of all) {
      const rules = r.kind === 'fix' ? [r.label, r.grew] : [r.rule]
      const texts = rules.map((rule) => ruleText(rule))
      expect(texts).not.toContain('6 + 7 × seasons')
      for (const rule of rules) {
        expect(rule.start).not.toBe(1)
        expect(partsOf(rule).form === 'power' && partsOf(rule).by === '10').toBe(false)
      }
      expect(counts(r).join()).not.toMatch(/^(6,13,20|1,10,100)/)
    }
  })
})
