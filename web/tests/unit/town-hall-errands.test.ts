// specs/stalls/w04-town-hall-errands.md
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { spoken } from '../../src/stalls/shop/board.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import { FESTIVALS } from '../../src/stalls/town-hall-errands/festivals.ts'
import { fatesOf, guestsOf } from '../../src/stalls/town-hall-errands/gates.ts'
import { place, thingsOf } from '../../src/stalls/town-hall-errands/lawn.ts'
import * as part from '../../src/stalls/town-hall-errands/open.ts'
import { REAL_ART } from '../../src/stalls/town-hall-errands/real.ts'
import {
  bestFor,
  cheapest,
  childrenOf,
  costOf,
  endOf,
  headsOf,
  idOf,
  isRight,
  judge,
  NOTHING,
  OURS,
  readId,
  ROUNDS,
  winsOf,
  type Festival,
  type Plan,
} from '../../src/stalls/town-hall-errands/rounds.ts'
import { MOST, read } from '../../src/stalls/town-hall-errands/view.ts'
import * as words from '../../src/stalls/town-hall-errands/words.ts'
import { first, plan, play, roundOf, winOf } from '../festival-hands.ts'
import {
  FIRST,
  gradeOf,
  HOSTS,
  keeps,
  make,
  seeded,
  SHOPPERS,
  twistOf,
  waysOf,
  wins,
} from '../festival-maker.ts'
import { inkOf, kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)

const SPEC = readFileSync('../specs/stalls/w04-town-hall-errands.md', 'utf8').replaceAll('’', "'")
const inSpec = (s: string): void => {
  expect(SPEC).toContain(s.replaceAll('’', "'"))
}
const all = LEVELS.flatMap((level) => ROUNDS.pool(level).map((f) => ({ level, f })))
const sum = (n: readonly number[]): number => n.reduce((a, b) => a + b, 0)
const { NAME, LABEL, CANT, RESULT } = words
const art = (g: Stand): Element => {
  const el = g.root.getElementById('art')
  if (!el) throw new Error('no drawing')
  return el
}
const said = (g: Stand): string => art(g).textContent
/** The level's round, open and new. */
const at = (level: Level, id = ROUNDS.fixed[level], more: object = {}): Stand =>
  open(part, { window: WINDOWS.wide, kept: kept(level, id), ...more })
const some = (level: Level, fits: (f: Festival) => boolean): Festival => {
  const f = ROUNDS.pool(level).find(fits)
  if (!f) throw new Error('no such festival')
  return f
}
/** Everybody has come: the same end as after waiting for it (SH-04), and sooner. */
const hurried = (g: Stand): void => {
  run(0.7)
  g.tap([5, 300])
  expect(g.line()).not.toBe('')
}
/** One thing less of the first thing there is more than none of. */
const less = (n: readonly number[]): number[] => {
  const i = n.findIndex((v) => v > 0)
  return n.map((v, j) => (j === i ? v - 1 : v))
}

describe('the festivals (§4)', () => {
  it('HF-31 to HF-33, HF-45: every one keeps to what its level promises, and its id is all of it', () => {
    for (const { level, f } of all) {
      expect(keeps(level, f), f.id).toBe(true)
      expect(f.id).toMatch(OURS)
      expect(idOf(f)).toBe(f.id)
      expect(readId(f.id)).toEqual(f)
      expect([headsOf(f), f.job === 'invite' ? endOf(f, NOTHING).gotSeats : 0]).not.toContain(17)
      if (f.job !== 'shop') continue
      expect(waysOf(f)).toBeGreaterThan(1)
      expect(f.purse).toBeLessThan(100)
    }
    expect([1, 2, 3, 4, 5].map((l) => ROUNDS.pool(l as Level)[0]?.job)).toEqual([
      'shop',
      'shop',
      'invite',
      'shop',
      'both',
    ])
  })

  it('are what the maker draws', () => {
    // The first three levels: the last two take some seconds more.
    expect(make([1, 2, 3])).toEqual({ 1: FESTIVALS[1], 2: FESTIVALS[2], 3: FESTIVALS[3] })
  }, 30_000)

  it('HF-35: start each level with the one the spec gives', () => {
    const [a, b, c, d, e] = LEVELS.map(first) as [Festival, Festival, Festival, Festival, Festival]
    for (const l of [1, 2, 3] as const) expect(ROUNDS.fixed[l]).toBe(FIRST[l])
    expect([a, b, c, d, e].map((f) => f.purse)).toEqual([20, 33, 0, 29, 45])
    expect([headsOf(a), headsOf(b), headsOf(d), childrenOf(d), d.chairs]).toEqual([
      14, 15, 18, 10, 7,
    ])
    expect([endOf(c, NOTHING).gotSeats, endOf(c, NOTHING).gotSlices]).toEqual([14, 20])
    expect(e.last).toBe(10)
    expect(e.loads.map((l) => [l.how, l.size, l.who])).toEqual([
      ['wagon', 3, 'grown'],
      ['boat', 4, 'child'],
    ])
    for (const f of FESTIVALS[5][0]?.map(readId) ?? [])
      expect(f.last).toBeGreaterThanOrEqual(e.last)
  })

  it('HF-30: no player with one habit wins more than one in three at levels 3 and 4', () => {
    for (const [level, players] of [
      [3, HOSTS],
      [4, SHOPPERS],
    ] as const)
      for (const [name, player] of Object.entries(players)) {
        const pool = ROUNDS.pool(level)
        const won = pool.filter((f) => wins(f, player)).length
        expect(won / pool.length, `${String(level)}: ${name}`).toBeLessThanOrEqual(1 / 3)
      }
    for (const level of [1, 2] as const)
      expect(
        ROUNDS.pool(level).filter((f) =>
          wins(f, SHOPPERS['the biggest of each'] ?? (() => NOTHING)),
        ).length,
      ).toBeLessThanOrEqual(ROUNDS.pool(level).length / 2)
    // Buying one size alone is no way through any level.
    for (const level of [1, 2, 4] as const)
      expect(
        ROUNDS.pool(level).every((f) =>
          wins(f, SHOPPERS['the smallest of each'] ?? (() => NOTHING)),
        ),
      ).toBe(false)
  })

  it('HF-33: has each of level 4’s twists as often as the others', () => {
    const twists = Map.groupBy(ROUNDS.pool(4), twistOf)
    expect([...twists.keys()].sort()).toEqual(['ages', 'chairs', 'here', 'noPie'])
    for (const [what, some] of twists) expect(some.length, what).toBe(10)
  })

  it('HF-34: level 5 begins gently, goes on harder, and is gentle again after a miss', () => {
    FESTIVALS[5].forEach((ids, grade) => {
      for (const id of ids) expect(gradeOf(readId(id)), id).toBe(grade)
    })
    const grades = (climb: number): number[] => [
      ...new Set((ROUNDS.among?.(5, climb, null) ?? []).map(gradeOf)),
    ]
    expect([0, 1, 2, 3, 9].map(grades)).toEqual([[0], [1], [1], [2], [2]])
    expect(ROUNDS.among?.(2, 9, null)).toBe(ROUNDS.pool(2))
  })

  it('finds the cheapest plan, as trying every one does', () => {
    const random = seeded(7)
    for (const { f } of all) {
      if (f.job === 'invite') continue
      for (const need of ['seat', 'pie'] as const) {
        const amount = 1 + Math.floor(random() * 40)
        const own = f.wares.filter((w) => w.need === need)
        const [a, b] = own
        if (!a || !b) continue
        const here = sum(f.wares.map((w, i) => (w.need === need ? w.size * (f.have[i] ?? 0) : 0)))
        let best = Infinity
        for (let i = 0; i <= 40; i++)
          for (let j = 0; j <= 40; j++)
            if (here + i * a.size + j * b.size >= amount)
              best = Math.min(best, i * a.cost + j * b.cost)
        const found = cheapest(f, need, amount)
        expect(found.cost, `${f.id} ${String(amount)}`).toBe(best)
        expect(costOf(f, { buy: found.buy, ask: NOTHING.ask })).toBe(best)
      }
    }
  })
})

describe('what a plan comes to (HF-20)', () => {
  const by = (f: Festival, buy: number[], ask = [0, 0]) => judge(f, { buy, ask })
  it('tells what is short, for each of the three jobs', () => {
    const f = first(2) // 15 guests, a slice each; tables 4 and 7, pies 5 and 8
    expect(by(f, [2, 1, 3, 0])).toBe('happy')
    expect(by(f, [1, 1, 3, 0])).toBe('seats')
    expect(by(f, [2, 1, 2, 0])).toBe('pie')
    expect(by(f, [1, 0, 1, 0])).toBe('neither')
    expect(by(first(1), [0, 2])).toBe('happy')
    const c = first(3) // 14 seats, 20 slices; boats of 2 who eat 4, wagons of 4 who eat 4
    expect(by(c, [], [1, 3])).toBe('full')
    expect(by(c, [], [3, 2])).toBe('full')
    expect(by(c, [], [7, 0])).toBe('pie')
    expect(by(c, [], [1, 2])).toBe('empty')
    expect(by(c, [], [2, 3])).toBe('seats')
    expect(by(c, [], [9, 9])).toBe('neither')
    const e = first(5) // 3 who eat 6, 4 who eat 4; tables 2 and 7, pies 5 and 10
    expect(by(e, [2, 1, 1, 1], [1, 2])).toBe('more')
    expect(by(e, [5, 0, 0, 2], [2, 1])).toBe('fewer')
  })

  it('counts chairs that are brought, guests who want no pie, children, those who stay home and what is there', () => {
    const chairs = some(4, (f) => f.chairs > 0)
    expect(endOf(chairs, NOTHING).seats).toBe(headsOf(chairs) - chairs.chairs)
    const plain = some(4, (f) => f.noPie > 0)
    expect(endOf(plain, NOTHING).slices).toBe(headsOf(plain) - plain.noPie)
    const ages = some(4, (f) => f.child !== f.slices)
    expect(endOf(ages, NOTHING).slices).toBe(2 * headsOf(ages) - childrenOf(ages))
    const home = some(2, (f) => f.away > 0)
    expect(headsOf(home)).toBe(
      (home.groups[0]?.many ?? 0) * (home.groups[0]?.each ?? 0) - home.away,
    )
    const here = some(4, (f) => f.have.some(Boolean))
    expect(endOf(here, NOTHING).gotSeats).toBeGreaterThan(0)
  })

  it('every festival can be won within its purse, and one coin’s worth less than its cheapest plan is short', () => {
    for (const { f } of all) {
      const won = winsOf(f)
      expect(won.length, f.id).toBeGreaterThan(0)
      for (const p of won) {
        expect(costOf(f, p)).toBeLessThanOrEqual(f.purse)
        expect(isRight(judge(f, p))).toBe(true)
        // It can be made on the lawn, and read back.
        const made = { buy: [...p.buy, ...NOTHING.buy].slice(0, 4), ask: p.ask }
        expect(read(made, f)).toEqual(made)
      }
      if (f.job === 'shop')
        expect(isRight(judge(f, { ...bestFor(f), buy: less(bestFor(f).buy) }))).toBe(false)
    }
  })
})

describe('the words (§5)', () => {
  it('are the spec’s, and no opening line gives a total', () => {
    for (const s of Object.values(RESULT)) inSpec(`"${s}"`)
    for (const s of Object.values(words.ASKS)) inSpec(`"${s}"`)
    for (const s of Object.values(LABEL)) inSpec(s)
    inSpec(words.CHANGE)
    inSpec('You have 6 coins left.')
    inSpec(words.moreThan(first(5).last))
    inSpec(CANT.dear(8, 6))
    for (const s of [CANT.coming, CANT.room, CANT.stays]) inSpec(s)
    for (const { f } of all) {
      const line = words.openingOf(f)
      expect(line.split(' ').length, line).toBeLessThanOrEqual(12)
      const e = endOf(f, NOTHING)
      if (f.job === 'shop') {
        const told = [line, NAME.story(f)].join(' ')
        for (const n of [e.guests, e.seats, e.slices])
          if (n > 9 && !f.groups.some((g) => g.many === n) && n !== f.purse)
            expect(told, `${f.id}: ${String(n)}`).not.toMatch(new RegExp(`\\b${String(n)}\\b`))
      }
    }
  })

  it('HF-02: says one of a thing as one, and how many of them do something else', () => {
    expect(words.groupLines({ how: 'wagon', many: 3, each: 4 })).toEqual([
      '3 wagons like this,',
      '4 guests in each',
    ])
    inSpec(words.groupLines({ how: 'wagon', many: 3, each: 4 }).join(' '))
    inSpec(words.groupLine({ how: 'wagon', many: 2, each: 4 }))
    expect(words.groupLines({ how: 'grown', many: 1, each: 1 })).toEqual(['1 grown-up'])
    expect(words.groupLines({ how: 'child', many: 1, each: 1 })).toEqual(['1 child'])
    expect(words.purseLine(1, 9)).toBe('1 coin left')
    expect(words.purseLine(9, 9)).toBe('9 coins')
    const notes = new Set(all.map(({ f }) => words.noteOf(f).replace(/^\d+/, 'n')))
    expect([...notes].sort()).toEqual([
      '',
      'n guests bring a chair',
      'n guests don’t want pie',
      'n guests stay home',
    ])
  })

  it('HF-21, HF-22: the reasons add up, whatever was planned', () => {
    const random = seeded(3)
    const int = (n: number): number => Math.floor(random() * n)
    for (const { f } of all)
      for (let i = 0; i < 40; i++) {
        const p: Plan = {
          buy: f.job === 'invite' ? [0, 0, 0, 0] : [int(5), int(4), int(5), int(4)],
          ask: f.job === 'shop' ? [0, 0] : [1 + int(4), int(4)],
        }
        if (costOf(f, p) > f.purse) continue
        const e = endOf(f, p)
        const how = judge(f, p)
        const why = words.whyOf(f, p)
        const text = why.map((w) => w.text).join(' ')
        expect(text).not.toMatch(/NaN|undefined|-\d/)
        expect(text).toContain(`${String(e.guests)} guests came`)
        if (e.seats > e.gotSeats)
          expect(text).toContain(`${String(e.seats - e.gotSeats)} had to stand`)
        if (e.slices > e.gotSlices)
          expect(text).toContain(`${String(e.slices - e.gotSlices)} too few`)
        // A mark beside what fell short, and only there.
        expect(why.some((w) => w.ok === false)).toBe(!isRight(how))
        if (how === 'happy')
          expect(text.includes('No other plan costs less.')).toBe(costOf(f, p) === bestFor(f).cost)
        if (how === 'happy' && costOf(f, p) > bestFor(f).cost)
          expect(text).toContain(`You have ${words.coins(f.purse - costOf(f, p))} left.`)
        expect(text.includes('Grown-ups eat 2')).toBe(
          e.slices > e.gotSlices && (f.job !== 'shop' || f.child !== f.slices),
        )
      }
    inSpec(
      words
        .whyOf(first(2), { buy: [1, 1, 2, 0], ask: [0, 0] })
        .map((w) => `"${w.text}"`)
        .join(' '),
    )
  })

  it('HF-46: For real? ends with what the bigger table of the round holds', () => {
    const end = spoken(words.footOf(first(1)))
    expect(end).toBe(
      '36 fit on a bus, and 8 at a table here. A number is only an answer once it fits the story.',
    )
    inSpec(`"${end}"`)
    for (const { f } of all)
      expect(f.wares.map((w) => String(w.size))).toContain(
        words.footOf(f).flatMap((b) => (typeof b === 'string' ? [] : [b.chip]))[1],
      )
    expect(REAL_ART).toHaveLength(words.REAL.cards.length)
    expect([Math.floor(1128 / 36), 1128 % 36]).toEqual([31, 12])
  })
})

describe('the round (§2)', () => {
  it('HF-05: taps buy and give back, and the purse follows', () => {
    const g = at(1)
    const f = first(1)
    const [small, big] = f.wares as [Festival['wares'][number], Festival['wares'][number]]
    expect(said(g)).toContain('20 coins')
    expect(said(g)).toContain(LABEL.buyHere)
    g.press(NAME.buy(big))
    expect(said(g)).toContain('12 coins left')
    expect(said(g)).not.toContain(LABEL.buyHere)
    g.press(NAME.buy(big))
    expect(g.work()).toEqual({ buy: [0, 2, 0, 0], ask: [0, 0] })
    // HF-10: it can't be paid for, and nothing changes.
    g.press(NAME.buy(big))
    expect(said(g)).toContain('That costs 8 coins. You have 4.')
    expect(g.said()).toBe('That costs 8 coins. You have 4.')
    expect(g.work()).toEqual({ buy: [0, 2, 0, 0], ask: [0, 0] })
    run(4)
    expect(said(g)).not.toContain('That costs')
    g.press(NAME.buy(small))
    expect(g.said()).toBe('1 table of 3 seats, 2 tables of 8 seats. 0 coins left.')
    g.press(NAME.back(small))
    expect(g.work()).toEqual({ buy: [0, 2, 0, 0], ask: [0, 0] })
    // HF-09: with nothing there, there is nothing to submit.
    g.press(NAME.back(big))
    g.press(NAME.back(big))
    expect(said(g)).toContain('20 coins')
    expect(g.key('Submit').node.disabled).toBe(true)
  })

  for (const [shape, window] of Object.entries(WINDOWS))
    it(`HF-05, HF-06: a finger taps and drags, both ways (${shape})`, () => {
      const g = open(part, { window, kept: kept(5, ROUNDS.fixed[5]) })
      const f = first(5)
      const mid = (name: string): [number, number] => {
        const k = g.key(name)
        return [k.x + k.w / 2, k.y + k.h / 2]
      }
      const [w] = f.wares
      const [l] = f.loads
      if (!w || !l) throw new Error('nothing to buy')
      g.tap(mid(NAME.buy(w)))
      expect(g.work()).toEqual({ buy: [1, 0, 0, 0], ask: [0, 0] })
      const lawn = mid(NAME.back(w))
      g.drag(mid(NAME.buy(w)), [lawn[0] + 20, lawn[1] + 10])
      g.drag(mid(NAME.invite(l)), lawn)
      g.tap(mid(NAME.invite(l)))
      expect(g.work()).toEqual({ buy: [2, 0, 0, 0], ask: [2, 0] })
      // Let go beside the lawn, nothing is bought.
      g.drag(mid(NAME.buy(w)), [3, window[1] - 3])
      expect(g.work()).toEqual({ buy: [2, 0, 0, 0], ask: [2, 0] })
      // Off the lawn it goes back; moved about on it, it stays.
      const [x, y] = mid(NAME.home(l))
      g.drag([x, y], [x + 14, y + 6])
      expect(g.work()).toEqual({ buy: [2, 0, 0, 0], ask: [2, 0] })
      g.drag([x, y], [3, window[1] - 3])
      expect(g.work()).toEqual({ buy: [2, 0, 0, 0], ask: [1, 0] })
      g.tap(mid(NAME.back(w)))
      expect(g.work()).toEqual({ buy: [1, 0, 0, 0], ask: [1, 0] })
    })

  it('HF-06, HF-10: only as many loads as are waiting come, and the lawn holds so many', () => {
    const f = first(5)
    const g = at(5)
    const [, boats] = f.loads
    if (!boats) throw new Error('no boats')
    for (let i = 0; i < boats.wait; i++) g.press(NAME.invite(boats))
    expect(said(g)).toContain('none waiting')
    g.press(NAME.invite(boats))
    expect(g.said()).toBe(CANT.coming)
    expect(g.work()).toEqual({ buy: [0, 0, 0, 0], ask: [0, boats.wait] })
    const c = first(3)
    const h = at(3)
    const [grown, young] = c.loads
    if (!grown || !young) throw new Error('nobody')
    for (let i = 0; i < 12; i++) h.press(NAME.invite(i % 2 ? grown : young))
    expect(sum((h.work() as Plan).ask)).toBe(MOST.loads)
    expect(h.said()).toBe(CANT.room)
  })

  it('HF-07: what is there already says so, and stays', () => {
    const f = some(4, (q) => q.have.some(Boolean))
    const g = at(4, f.id)
    expect(said(g)).toContain(LABEL.here)
    const lawn = at(3)
    for (const w of ['4 seats', '6 seats', '10 slices']) expect(said(lawn)).toContain(w)
    expect(lawn.labels().some((l) => /^Give back/.test(l))).toBe(false)
  })

  it('HF-05: a tap beside the lawn gives nothing back, and what is gone already can’t go twice', () => {
    const g = at(1)
    const [small] = first(1).wares
    if (!small) throw new Error('nothing to buy')
    for (let i = 0; i < 4; i++) g.press(NAME.buy(small))
    const bought = g.work()
    // All along the head of the market, right under the lawn.
    const market = g.key(NAME.buy(small))
    for (let x = 200; x < 730; x += 40) g.tap([x, market.y - 8])
    expect(g.work()).toEqual(bought)
    // A finger holds the last one as a key gives it back.
    for (let i = 0; i < 3; i++) g.press(NAME.back(small))
    const [x, y] = g.key(NAME.back(small)).middle
    g.send('down', [x, y])
    g.send('move', [x + 30, y])
    g.press(NAME.back(small))
    g.send('move', [3, 390])
    g.send('up', [3, 390])
    run(0.1)
    expect(g.work()).toEqual(NOTHING)
    expect(said(g)).toContain('20 coins')
  })

  it('SH-33: the keyboard goes on to the next thing as one is given back', () => {
    const g = at(1)
    const [small] = first(1).wares
    if (!small) throw new Error('nothing to buy')
    for (let i = 0; i < 3; i++) g.press(NAME.buy(small))
    const last = g.all(NAME.back(small)).at(-1)?.node
    last?.focus()
    for (let left = 2; left > 0; left--) {
      ;(g.root.activeElement as HTMLButtonElement).click()
      run(0.04)
      expect(g.root.activeElement?.getAttribute('aria-label')).toBe(NAME.back(small))
      expect((g.work() as Plan).buy[0]).toBe(left)
    }
    ;(g.root.activeElement as HTMLButtonElement).click()
    run(0.04)
    expect(g.root.activeElement?.getAttribute('aria-label')).toMatch(/^Buy /)
  })

  it('HF-09: nothing on the screen counts for the player', () => {
    for (const level of LEVELS) {
      const f = first(level)
      const p = winOf(f)
      const g = at(level)
      plan(g, f, p)
      const e = endOf(f, p)
      const numbers = [...said(g).matchAll(/\d+/g)].map(Number)
      const given = [
        ...f.groups.flatMap((q) => [q.many, q.each]),
        ...f.wares.flatMap((w) => [w.size, w.cost]),
        ...f.loads.flatMap((l, i) => [l.size, l.eats, l.wait - (p.ask[i] ?? 0)]),
        ...[f.chairs, f.noPie, f.away, f.purse - costOf(f, p), f.purse],
      ]
      for (const n of [e.guests, e.slices, e.gotSeats, e.gotSlices])
        if (!given.includes(n)) expect(numbers, `level ${String(level)}`).not.toContain(n)
    }
  })

  it('HF-11, SH-51: a round of an earlier game begins anew, with its stars', () => {
    for (const id of ['carts_4x6+3_plates', '4w6+3f|plates', 'x']) {
      const g = open(part, {
        window: WINDOWS.wide,
        kept: kept(4, id, { work: { in: [{ card: 1 }] } }, { stars: 2 }),
      })
      expect(g.aside).toEqual([])
      expect(g.state()).toMatchObject({
        level: 1,
        stars: 2,
        unfinished: { id: ROUNDS.fixed[1], work: NOTHING },
      })
      expect(g.line()).toBe(words.OPENING)
      g.game.stop()
    }
  })

  it('HF-11: reads back only what can have been made', () => {
    const f = first(1)
    const ok = { buy: [2, 1, 0, 0], ask: [0, 0] }
    expect(read(ok, f)).toEqual(ok)
    for (const work of [
      null,
      7,
      {},
      { buy: [1, 1], ask: [0, 0] },
      { buy: [9, 9, 0, 0], ask: [0, 0] },
      { buy: [0, 0, 1, 0], ask: [0, 0] },
      { buy: [-1, 0, 0, 0], ask: [0, 0] },
      { buy: [0.5, 0, 0, 0], ask: [0, 0] },
      { buy: ['1', 0, 0, 0], ask: [0, 0] },
      { buy: [0, 0, 0, 0], ask: [1, 0] },
    ])
      expect(read(work, f)).toBeNull()
    const c = first(3)
    expect(read({ buy: [1, 0, 0, 0], ask: [0, 0] }, c)).toBeNull()
    expect(read({ buy: [0, 0, 0, 0], ask: [5, 5] }, c)).toBeNull()
    expect(read({ buy: [0, 0, 0, 0], ask: [1, 3] }, c)).not.toBeNull()
  })

  it('HF-23: after a miss the same plan is there to change, and only the first try counts', () => {
    const f = first(2)
    const g = at(2)
    plan(g, f, { buy: [1, 1, 2, 0], ask: [0, 0] })
    const made = g.work()
    g.press('Submit')
    run(15)
    expect(g.line()).toBe(RESULT.neither)
    expect(g.labels()).toContain(words.CHANGE)
    g.press(words.CHANGE)
    expect(g.work()).toEqual(made)
    expect(g.key('Submit').node.disabled).toBe(false)
    const before = g.state()
    const [small, , pie] = f.wares
    if (!small || !pie) throw new Error('no wares')
    g.press(NAME.buy(small))
    g.press(NAME.buy(pie))
    g.press('Submit')
    run(15)
    expect(g.line()).toBe(RESULT.happy)
    for (const k of ['level', 'climb', 'stars'])
      expect(g.state()[k], k).toEqual((before as Record<string, unknown>)[k])
    expect(g.labels()).toContain('Again')
  })

  it('HF-42: a screen reader hears the story, what there is, and why', () => {
    const f = some(4, (q) => q.have.some(Boolean))
    const g = at(4, f.id)
    expect(g.said()).toContain(words.openingOf(f))
    expect(g.said()).toContain('Here already: ')
    expect(g.said()).toContain(`Your purse has ${String(f.purse)} coins.`)
    play(g)
    g.press('Submit')
    run(15)
    expect(g.said()).toContain('guests came')
    expect(g.said()).toContain(RESULT.happy)
    expect(at(3).said()).toContain('9 boats of 2 grown-ups, who eat 2 slices each, can be invited.')
  })
})

describe('what happens (§3)', () => {
  const seatsOf = (f: Festival, p: Plan): number[] =>
    thingsOf(f, p, false).flatMap((t) => {
      const w = f.wares[t.ware ?? -1]
      return w?.need === 'seat' ? [w.size] : []
    })
  it('has everybody in it, with the seat and the slices that the count gives', () => {
    const random = seeded(11)
    const int = (n: number): number => Math.floor(random() * n)
    for (const { f } of all)
      for (const p of [
        winOf(f),
        {
          buy: f.job === 'invite' ? [0, 0, 0, 0] : [int(4), int(3), int(4), int(3)],
          ask: f.job === 'shop' ? [0, 0] : [int(4), int(4)],
        },
      ]) {
        const e = endOf(f, p)
        const folk = fatesOf(f, p, seatsOf(f, p))
        expect(folk.length, f.id).toBe(e.guests)
        expect(sum(folk.map((g) => g.eats))).toBe(e.slices)
        expect(sum(folk.map((g) => g.got))).toBe(Math.min(e.slices, e.gotSlices))
        const seated = folk.filter((g) => g.table !== null)
        expect(new Set(seated.map((g) => `${String(g.table)}.${String(g.chair)}`)).size).toBe(
          seated.length,
        )
        const stand = folk.filter((g) => g.table === null && !g.own).length
        expect(stand).toBe(Math.max(0, e.seats - e.gotSeats))
        expect(folk.filter((g) => g.own).length).toBe(Math.min(f.chairs, folk.length))
        if (f.child !== f.slices)
          expect(guestsOf(f, p).filter((g) => g.kid).length).toBe(childrenOf(f))
      }
  })

  it('HF-20, HF-24: shows it: who stands is sad, what is eaten is gone, and a goose comes for what is left', () => {
    const f = first(2)
    const end = (buy: number[]): Element => {
      const g = at(2)
      plan(g, f, { buy, ask: [0, 0] })
      g.press('Submit')
      run(15)
      return art(g)
    }
    const good = end([2, 1, 3, 0])
    expect(good.querySelectorAll('[data-guest="glad"]')).toHaveLength(15)
    expect(good.querySelectorAll('[data-guest="sad"]')).toHaveLength(0)
    expect(good.querySelectorAll('[data-slice]')).toHaveLength(0)
    expect(good.querySelectorAll('[data-plate="1"]')).toHaveLength(15)
    const bad = end([1, 1, 2, 0])
    // Four stand, and the last five have no pie: the four of them, and one who sits.
    expect(bad.querySelectorAll('[data-guest="sad"]')).toHaveLength(5)
    expect(bad.querySelectorAll('[data-plate="0"]')).toHaveLength(5)
    const over = end([2, 1, 2, 1])
    expect(over.querySelectorAll('[data-slice]')).toHaveLength(3)
  })

  it('takes no more than some 7 seconds, however many come', () => {
    const f = [...ROUNDS.pool(4)].sort((a, b) => headsOf(b) - headsOf(a))[0] as Festival
    const g = at(4, f.id)
    plan(g, f, winOf(f))
    g.press('Submit')
    run(7.3)
    expect(g.labels()).toContain('Next')
  })

  it('SH-04: hurried, at rest or in a window that changes, it ends the same', () => {
    const f = some(4, (q) => q.chairs > 0)
    const p = { ...winOf(f), buy: less(winOf(f).buy) }
    const count = (g: Stand): number[] =>
      ['glad', 'sad'].map((m) => art(g).querySelectorAll(`[data-guest="${m}"]`).length)
    const ends = (['watched', 'hurried', 'calm', 'turned'] as const).map((way) => {
      const g = at(4, f.id, { calm: way === 'calm' })
      plan(g, f, p)
      g.press('Submit')
      if (way === 'hurried') {
        run(0.8)
        g.tap([400, 200])
      }
      if (way === 'turned') {
        run(2)
        // Another one opened upright: the window is that now, for both of them.
        open(part, { window: WINDOWS.tall })
        window.dispatchEvent(new Event('resize'))
      }
      run(15)
      expect(said(g)).toContain('guests came')
      return count(g)
    })
    for (const e of ends) expect(e).toEqual(ends[0])
    expect(sum(ends[0] ?? [])).toBe(headsOf(f))
  })
})

describe('what it looks like (HF-50)', () => {
  const SIZES = [
    ...Object.values(WINDOWS),
    [640, 360],
    [568, 320],
    [667, 375],
    [360, 640],
    [600, 500],
    [320, 568],
  ] as const
  for (const window of SIZES)
    it(`everything is in the window, big enough to read, and nothing written lies on anything else (${String(window)})`, () => {
      const wrong: string[] = []
      // In the lowest and the narrowest windows all four cards of the market go side by side only with smaller letters.
      const least = window[1] < 370 || window[0] < 330 ? 10 : 12.95
      const check = (g: Stand, where: string): void => {
        const [left = 0, top = 0, wide = 1, high = 1] = (art(g).getAttribute('viewBox') ?? '')
          .split(' ')
          .map(Number)
        const ink = inkOf(art(g))
        expect(ink.length, where).toBeGreaterThan(1)
        ink.forEach((a, i) => {
          const [x, y, w, h] = a.spot
          if ((a.size * window[0]) / wide < least) wrong.push(`${where}: ${a.words} is small`)
          if (x < left || x + w > left + wide || y < top || y + h > top + high)
            wrong.push(`${where}: ${a.words} is cut off`)
          for (const { words: other, spot } of ink.slice(i + 1)) {
            const [bx, by, bw, bh] = spot
            if (x + w > bx + 1 && bx + bw > x + 1 && y + h > by + 1 && by + bh > y + 1)
              wrong.push(`${where}: ${a.words} is on ${other}`)
          }
        })
      }
      for (const level of LEVELS)
        for (const f of [first(level), ROUNDS.pool(level).at(-1) as Festival]) {
          const g = open(part, { window, kept: kept(level, f.id) })
          check(g, `${f.id} at first`)
          g.game.stop()
          const { buy, ask } = winOf(f)
          const work = { buy: NOTHING.buy.map((_, i) => buy[i] ?? 0), ask }
          const h = open(part, { window, kept: kept(level, f.id, { work, begun: true }) })
          expect(h.work()).toEqual(work)
          check(h, `${f.id} planned`)
          h.press('Submit')
          hurried(h)
          check(h, `${f.id} after`)
          h.game.stop()
        }
      expect(wrong).toEqual([])
    })

  it('HF-07: what is here already says so in letters as big as any, on a full lawn too', () => {
    const f = some(4, (q) => q.have[1] === 2)
    const things = thingsOf(f, { buy: [18, 0, 0, 2], ask: [0, 0] })
    for (const lawn of [
      { x: 0, y: 0, w: 560, h: 280 },
      { x: 0, y: 0, w: 330, h: 520 },
    ]) {
      const on = place(f, things, lawn, 0, 20)
      expect(on.filter((q) => q.tag).length).toBe(2)
      for (const q of on) {
        if (q.tag) expect(q.tag.size * q.k).toBeGreaterThanOrEqual(19.9)
        if (q.tag) expect(q.tag.w).toBeLessThan(q.w)
        expect(q.x - (q.w * q.k) / 2).toBeGreaterThanOrEqual(0)
        expect(q.y - q.h * q.k).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('SH-31: the lawn has room for all it may hold, each big enough for a finger to find', () => {
    const f = first(2)
    const lawn = { x: 0, y: 0, w: 560, h: 280 }
    const things = Array.from({ length: MOST.things }, (_, i) => ({ ware: i % 4, own: true }))
    const on = place(f, things, lawn)
    for (const q of on) {
      expect(q.k).toBeGreaterThan(0.25)
      expect(q.x - (q.w * q.k) / 2).toBeGreaterThanOrEqual(0)
      expect(q.x + (q.w * q.k) / 2).toBeLessThanOrEqual(lawn.w)
      expect(q.y).toBeLessThanOrEqual(lawn.h)
    }
  })

  it('TS-57: For real? has its button in every window, on nothing, and its page has every word', () => {
    for (const window of SIZES) {
      const f = first(1)
      const g = open(part, { window, kept: kept(1, f.id) })
      const b = g.key('For real?')
      expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(42)
      g.press('For real?')
      const page = (g.root.getElementById('lesson')?.textContent ?? '').replaceAll(/\s/g, '')
      for (const text of [
        words.REAL.title,
        ...words.REAL.cards.flatMap((c) => [c.head, c.text]),
        spoken(words.footOf(f)),
      ])
        expect(page, text).toContain(text.replaceAll(/\s/g, ''))
      g.game.stop()
    }
  })
})

describe('the hands of the tests', () => {
  it('win any festival', () => {
    for (const level of LEVELS) {
      const f = roundOf(level, ROUNDS.pool(level)[3]?.id ?? '')
      const g = at(level, f.id)
      play(g)
      g.press('Submit')
      run(15)
      expect(g.line()).toMatch(/^Yes\. /)
      g.game.stop()
    }
  })
})
