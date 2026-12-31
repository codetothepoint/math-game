// specs/stalls/w09-savings-office.md: what a rate comes to, the rounds and what gives them away, the offers, the work and
// every word.
import { describe, expect, it } from 'vitest'
import {
  dialed,
  firstStack,
  isEven,
  judge,
  judgeOffers,
  onPaper,
  outcome,
  paperOf,
  rateText,
} from '../../src/stalls/savings-office/compound.ts'
import {
  bestOf,
  evenShare,
  isFirstEver,
  notchOf,
  rateAt,
  ROUNDS,
  thirdOf,
  TIMES,
  yearly,
  type OffersRound,
  type RateRound,
  type SavingsRound,
} from '../../src/stalls/savings-office/rounds.ts'
import * as words from '../../src/stalls/savings-office/words.ts'
import {
  again,
  award,
  fresh,
  isRight,
  percentOf,
  ready,
  restore,
  slide,
  turn,
  turnBy,
  type OffersWork,
} from '../../src/stalls/savings-office/work.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import { MEANS } from '../../src/stalls/shop/hollow.ts'

const SLIDING = [1, 2, 3, 5] as const
const rates = (level: (typeof SLIDING)[number], from = ROUNDS.pool(level)): RateRound[] =>
  from.filter((r) => r.kind === 'rate')
const offers = ROUNDS.pool(4).filter((r): r is OffersRound => r.kind === 'offers')
const every = SLIDING.flatMap((l) => rates(l))
const all: readonly SavingsRound[] = LEVELS.flatMap((l) => ROUNDS.pool(l))
const first = (level: Level): SavingsRound => {
  const r = ROUNDS.pool(level).find((x) => x.id === ROUNDS.fixed[level])
  if (!r) throw new Error(String(level))
  return r
}
const firstRate = (level: (typeof SLIDING)[number]): RateRound => {
  const r = first(level)
  if (r.kind !== 'rate') throw new Error(r.id)
  return r
}
const notches = (r: RateRound): number[] =>
  Array.from({ length: r.slider.notches }, (_, i) => rateAt(r.slider, i))
/** The three steps of a level, from the easiest. */
const steps = (level: Level): (readonly SavingsRound[])[] => {
  const easy = ROUNDS.among(level, 0, null)
  const more = ROUNDS.among(level, 1, easy[0]?.id ?? null)
  return [easy, more, ROUNDS.among(level, 2, more[0]?.id ?? null)]
}
const part = <T>(of: readonly T[], is: (x: T) => boolean): number =>
  of.filter(is).length / of.length
const even = (r: RateRound): number => evenShare(r).over / evenShare(r).under
const right = (r: OffersRound): OffersWork => {
  const set = r.offers.reduce((w, o, i) => turn(w, i, o.times), fresh(r))
  const best = bestOf(r.offers)
  return award(set, best === 0 ? 0 : best === 1 ? 1 : 2)
}

describe('what a rate comes to (§3)', () => {
  it('is the drawing’s, to the cent', () => {
    const r = firstRate(1)
    const o = outcome(r, 22)
    expect(o.stacks.map((s) => s.text)).toEqual(['$100', '$122', '$148.84'])
    expect(o.stacks.map((s) => s.change?.text)).toEqual([undefined, '$22', '$26.84'])
    expect(o).toMatchObject({ verdict: 'high', goal: '$144', goalTall: 1.44 })
    expect(o.off).toEqual({ text: '$4.84', exact: true })
    expect(o.even).toEqual({ each: '$22', rest: { text: '$4.84', exact: true }, all: true })
    expect(words.whyOf(r, 22)).toBe('+$4.84: 22% of the $22')
    expect(paperOf(r, 22)).toEqual({ start: '100', base: '1.22', exponent: '2', goal: '144' })
    expect(onPaper(r, 22)).toEqual({ text: '148.84', exact: true })
    expect(firstStack(r, 22)).toEqual({ tall: 1.22, text: '$122', change: '$22' })
    expect(outcome(r, 20)).toMatchObject({ verdict: 'right', off: null, even: null })
    expect(outcome(r, 18)).toMatchObject({ verdict: 'low', off: { text: '$4.76' }, even: null })
  })

  it('SO-11: has ≈ where it lies between two cents, and only there', () => {
    const r = firstRate(2)
    expect(outcome(r, 11).end).toEqual({ text: '≈ $1,367.63', exact: false })
    expect(onPaper(r, 11)).toEqual({ text: '1,367.63', exact: false })
    expect(outcome(r, 10).end).toEqual({ text: '$1,331', exact: true })
    expect(words.whyOf(r, 11)).toBe('Growing the growth adds ≈ $37.63')
    const three = firstRate(3)
    expect(outcome(three, 22).stacks.map((s) => s.text)).toEqual(['100%', '122%', '148.84%'])
    expect(paperOf(three, 22)).toEqual({
      start: null,
      base: '1 + 22%',
      exponent: '2',
      goal: '1.44',
    })
    expect(onPaper(three, 22).text).toBe('1.4884')
  })

  it('SO-24: shrinks, and is over the line where too little was lost', () => {
    const r = firstRate(5)
    expect(outcome(r, 18)).toMatchObject({ verdict: 'high', off: { text: '$324' } })
    expect(words.whyOf(r, 18)).toBe('+$324: 18% of the $1,800')
    expect(outcome(r, 22)).toMatchObject({ verdict: 'low', even: null })
    expect(paperOf(r, 20)).toEqual({ start: '10,000', base: '0.80', exponent: '2', goal: '6,400' })
  })

  it('is what multiplying it out in whole numbers makes it, for every notch of every round', () => {
    const bad: string[] = []
    for (const r of every)
      for (const p of notches(r)) {
        const m = BigInt(r.level === 5 ? 100 - p : 100 + p)
        const g = BigInt(r.level === 5 ? 100 - r.percent : 100 + r.percent)
        let [had, need] = [BigInt(r.start), BigInt(r.start)]
        for (let i = 0; i < r.times; i++) [had, need] = [had * m, need * g]
        const said = had === need ? 'right' : had > need ? 'high' : 'low'
        const o = outcome(r, p)
        const under = 100n ** BigInt(r.times)
        // Cents over the whole, or hundredths of a percent: what is written is it, or the nearest to it.
        const unit = r.level === 3 ? 10000n : 100n
        const read = BigInt(Math.round(Number(o.end.text.replace(/[≈ $,%]/g, '')) * 100))
        const miss = had * unit - read * under
        const near = 2n * (miss < 0n ? -miss : miss) <= under
        if (o.verdict !== said || judge(r, p) !== said || !near || o.end.exact !== (miss === 0n))
          bad.push(`${r.id}: ${String(p)}`)
        if ((o.off === null) !== (said === 'right')) bad.push(`${r.id}: off ${String(p)}`)
        if (!Number.isSafeInteger(r.start * 200 ** r.times)) bad.push(r.id)
      }
    expect(bad).toEqual([])
  })
})

describe('the rounds of one rate', () => {
  it('SO-25: begin with the spec’s', () => {
    const what = SLIDING.map((l) => {
      const r = firstRate(l)
      const on = notches(r)
      return [words.openingOf(r), on[0], on.at(-1), r.slider.gap, r.percent]
    })
    expect(what).toEqual([
      ['Grow $100 into $144 in 2 years.', 10, 30, 2, 20],
      ['Grow $1,000 into $1,331 in 3 years.', 5, 17, 1, 10],
      ['Grow 100% into 144% in a year.', 10, 30, 2, 20],
      ['This van’s price drops from $10,000 to $6,400.', 10, 30, 2, 20],
    ])
    expect(isFirstEver(first(1))).toBe(true)
    expect(all.filter(isFirstEver)).toHaveLength(1)
  })

  it('are as many as there should be, each its own, the same every time they are asked for', () => {
    for (const level of LEVELS) {
      const pool = ROUNDS.pool(level)
      expect(ROUNDS.pool(level)).toBe(pool)
      expect(pool.length).toBeGreaterThan(100)
      expect(pool.length).toBeLessThanOrEqual(300)
      expect(pool.every((r) => r.level === level)).toBe(true)
    }
    expect(new Set(all.map((r) => r.id)).size).toBe(all.length)
  })

  it('SO-20 to SO-24: have the spec’s numbers', () => {
    const asked = (level: (typeof SLIDING)[number]) =>
      [...new Set(rates(level).map((r) => `${String(r.percent)}x${String(r.times)}`))].sort()
    expect(asked(1)).toEqual(['15x2', '20x2', '25x2', '30x2', '40x2', '50x2', '60x2'])
    expect(asked(2)).toEqual(['10x3', '20x3', '25x3', '30x3', '40x3', '50x3'])
    expect([...new Set(rates(3).map((r) => outcome(r, r.percent).goal))].sort()).toEqual(
      ['132.25%', '144%', '156.25%', '169%', '196%', '225%', '256%']
        .concat(['133.1%', '172.8%', '146.41%'])
        .sort(),
    )
    expect(asked(5)).toEqual([
      '20x2',
      '20x3',
      '25x2',
      '25x3',
      '30x2',
      '30x3',
      '40x2',
      '40x3',
      '50x2',
      '50x3',
    ])
    for (const r of every) {
      const o = outcome(r, r.percent)
      expect(o.end.exact, r.id).toBe(true)
      if (r.level < 3) {
        expect(r.start).toBeGreaterThanOrEqual(50)
        expect(r.start).toBeLessThanOrEqual(1000)
      }
      if (r.level === 5 && o.goal.includes('.')) expect(o.goal, r.id).toBe('$562.50')
      expect(r.thing !== null).toBe(r.level === 5)
    }
    expect(new Set(rates(5).map((r) => r.thing)).size).toBe(4)
  })

  it('SO-20a: have one right notch, never at an end, and none next to the even share', () => {
    const bad: string[] = []
    for (const r of every) {
      const on = notches(r)
      const { gap } = r.slider
      const at = notchOf(r)
      const share = even(r)
      const right = on.filter((p) => judge(r, p) === 'right')
      if (right.length !== 1 || right[0] !== r.percent || on[at] !== r.percent) bad.push(r.id)
      if (at < 1 || at > on.length - 2) bad.push(`${r.id}: at an end`)
      if (![1, 2, 5].includes(gap) || on.length < 11 || on.length > 17) bad.push(`${r.id}: slider`)
      if (Math.min(...on) < 1 || Math.max(...on) > 95) bad.push(`${r.id}: ${String(on.at(-1))}`)
      if (Math.abs(share - r.percent) < gap) bad.push(`${r.id}: near ${String(share)}`)
      const down = r.level === 5
      if (!on.some((p) => (down ? p < share : p > share))) bad.push(`${r.id}: nothing beyond`)
      // One step to either side is judged as what it is: the smaller rate leaves it under the line, or a van over it.
      const [less, more] = [judge(r, r.percent - gap), judge(r, r.percent + gap)]
      if (less !== (down ? 'high' : 'low') || more !== (down ? 'low' : 'high')) bad.push(r.id)
      // SO-10: sharing evenly always goes past the line, by no more than two notches do.
      const shared = on.filter((p) => isEven(r, p))
      if (shared.length < 1 || shared.length > 2 || shared.some((p) => judge(r, p) !== 'high'))
        bad.push(`${r.id}: even ${shared.join()}`)
    }
    expect(bad).toEqual([])
    expect([even(firstRate(1)), even(firstRate(5))]).toEqual([22, 18])
  })

  it('SO-21: get harder', () => {
    const plain = (r: SavingsRound): boolean =>
      r.kind === 'rate' && [100, 1000, 10000].includes(r.start)
    for (const level of [1, 2, 5] as const) {
      const [easy = [], more = [], most = []] = steps(level)
      expect(easy.every(plain)).toBe(true)
      expect(most.some(plain)).toBe(false)
      for (const r of rates(level, easy)) expect(r.percent % 10, r.id).toBe(0)
      expect(rates(level, more).some((r) => r.percent % 10 === 5)).toBe(true)
    }
    expect(rates(5, steps(5)[0]).every((r) => r.times === 2)).toBe(true)
    expect(rates(3, steps(3)[0]).every((r) => r.times === 2)).toBe(true)
    expect(rates(3, steps(3)[2]).some((r) => r.times === 4)).toBe(true)
  })

  it('SO-20b, HS-15: nothing but the math finds the answer', () => {
    // By how a player who can't do the math might pick a notch.
    const down = (r: RateRound): boolean => r.level === 5
    const near = (r: RateRound): number =>
      Math.round((even(r) - r.slider.from) / r.slider.gap) * r.slider.gap + r.slider.from
    const back = (r: RateRound, by: number): number => near(r) + (down(r) ? by : -by) * r.slider.gap
    /** The next round number back from it that the slider has. */
    const to = (r: RateRound, whole: number): number => {
      const some = notches(r).filter((p) => p % whole === 0)
      return (down(r) ? some.find((p) => p > even(r)) : some.findLast((p) => p < even(r))) ?? 0
    }
    const naive: Readonly<Record<string, (r: RateRound) => number>> = {
      'the even share': near,
      'one notch back from it': (r) => back(r, 1),
      'two notches back from it': (r) => back(r, 2),
      'three notches back from it': (r) => back(r, 3),
      'the ten before it': (r) => to(r, 10),
      'the five before it': (r) => to(r, 5),
      'the middle notch': (r) => rateAt(r.slider, Math.floor(r.slider.notches / 2)),
      'the lowest': (r) => rateAt(r.slider, 0),
      'the highest': (r) => rateAt(r.slider, r.slider.notches - 1),
      'the first ten on it': (r) => notches(r).find((p) => p % 10 === 0) ?? 0,
      'the last ten on it': (r) => notches(r).findLast((p) => p % 10 === 0) ?? 0,
      'the ten nearest the middle': (r) => {
        const mid = rateAt(r.slider, (r.slider.notches - 1) / 2)
        const tens = notches(r).filter((p) => p % 10 === 0)
        return tens.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a), 999)
      },
      'always 20': () => 20,
      'always 50': () => 50,
    }
    const found: string[] = []
    for (const level of SLIDING)
      for (const [name, guess] of Object.entries(naive)) {
        const wins = part(rates(level), (r) => guess(r) === r.percent)
        // The likeliest of them is given less.
        const most = name === 'the five before it' ? 0.45 : 0.48
        if (wins >= most) found.push(`${String(level)} ${name}: ${wins.toFixed(2)}`)
        for (const [i, step] of steps(level).entries()) {
          const w = part(rates(level, step), (r) => guess(r) === r.percent)
          if (w > 0.6) found.push(`${String(level)}.${String(i)} ${name}: ${w.toFixed(2)}`)
        }
      }
    expect(found).toEqual([])
    for (const level of SLIDING) {
      for (const third of [0, 1, 2])
        expect(part(rates(level), (r) => thirdOf(r) === third)).toBeGreaterThan(0.2)
      for (let at = 0; at < 17; at++)
        expect(part(rates(level), (r) => notchOf(r) === at)).toBeLessThan(0.2)
      // Another notch as plain as the answer.
      for (const r of rates(level).filter((x) => x.id !== ROUNDS.fixed[level])) {
        const plain = r.percent % 10 === 0 ? 10 : 5
        expect(notches(r).filter((p) => p % plain === 0).length, r.id).toBeGreaterThan(1)
      }
    }
  })
})

describe('SO-23: three offers', () => {
  it('write what they make in a year, exactly rounded', () => {
    const r = first(4)
    if (r.kind !== 'offers') throw new Error(r.id)
    expect(r.offers.map((o) => [rateText(o.tenths), o.times])).toEqual([
      ['1%', 12],
      ['3%', 4],
      ['12.5%', 1],
    ])
    expect(r.offers.map((o) => dialed(o, o.times).year.text)).toEqual([
      '≈ 12.7%',
      '≈ 12.6%',
      '12.5%',
    ])
    const [month] = r.offers
    expect(dialed(month, 12)).toMatchObject({ base: '1.01', exponent: '12' })
    expect(dialed(month, 4).year.text).toBe('≈ 4.1%')
    expect(bestOf(r.offers)).toBe(0)
    for (const { offers: three } of offers)
      for (const o of three) {
        const real = ((1 + o.tenths / 1000) ** o.times - 1) * 1000
        expect(Math.abs(yearly(o, o.times).tenths - real)).toBeLessThan(0.5001)
        expect(dialed(o, o.times).base).toMatch(/^1\.\d{1,3}$/)
      }
  })

  it('have one right answer among every way to set them', () => {
    const bad: string[] = []
    for (const r of offers) {
      let good = 0
      for (const a of TIMES)
        for (const b of TIMES)
          for (const c of TIMES)
            for (const on of [0, 1, 2])
              if (judgeOffers(r, [a, b, c], on).verdict === 'right') good++
      if (good !== 1 || !isRight(r, right(r))) bad.push(r.id)
      const years = r.offers.map((o) => yearly(o, o.times).tenths)
      if (new Set(years).size !== 3 || new Set(r.offers.map((o) => o.times)).size !== 3)
        bad.push(`${r.id}: alike`)
      // What is best as written is best in truth too.
      const real = r.offers.map((o) => (1 + o.tenths / 1000) ** o.times)
      if (real.indexOf(Math.max(...real)) !== bestOf(r.offers)) bad.push(`${r.id}: best`)
      // TS-35.
      if (r.offers.some((o) => o.tenths === 20 && o.times === 12)) bad.push(`${r.id}: lesson`)
    }
    expect(bad).toEqual([])
    const same = offers.map((r) =>
      [...r.offers].map((o) => `${String(o.tenths)}x${String(o.times)}`),
    )
    expect(new Set(same.map((s) => s.sort().join())).size).toBe(offers.length)
  })

  it('say which dial, and only then the ribbon', () => {
    for (const r of offers) {
      const good = right(r)
      const best = bestOf(r.offers)
      const other = best === 0 ? 1 : 0
      const missed = award(good, other)
      expect(words.lineFor(r, good)).toBe(words.RESULT.best)
      expect(words.lineFor(r, missed)).toBe(words.RESULT.ribbon)
      for (const i of [0, 1, 2])
        for (const by of [-1, 1] as const) {
          const w = turnBy(missed, i, by)
          if (w.dials[i] === good.dials[i]) continue
          expect(words.lineFor(r, w)).toBe(words.RESULT.dial)
          expect(judgeOffers(r, w.dials, w.ribbon).dials).toEqual([0, 1, 2].map((k) => k !== i))
        }
    }
  })

  it('HS-15: nothing but the math finds the best', () => {
    const top = (of: readonly number[]): number => of.indexOf(Math.max(...of))
    const naive: Readonly<Record<string, (r: OffersRound) => number>> = {
      'the biggest rate': (r) => top(r.offers.map((o) => o.tenths)),
      'the smallest rate': (r) => top(r.offers.map((o) => -o.tenths)),
      'paid most often': (r) => top(r.offers.map((o) => o.times)),
      'paid least often': (r) => top(r.offers.map((o) => -o.times)),
      'rate times clock': (r) => top(r.offers.map((o) => o.tenths * o.times)),
      'second by rate times clock': (r) => {
        const flat = r.offers.map((o) => o.tenths * o.times)
        return flat.indexOf([...flat].sort((a, b) => b - a)[1] ?? 0)
      },
      'last by rate times clock': (r) => top(r.offers.map((o) => -o.tenths * o.times)),
      'the first card': () => 0,
      'the last card': () => 2,
    }
    const found = Object.entries(naive)
      .map(([name, guess]) => [name, part(offers, (r) => guess(r) === bestOf(r.offers))] as const)
      .filter(([, wins]) => wins >= 0.49)
    expect(found).toEqual([])
    for (const t of TIMES) {
      const best = part(offers, (r) => r.offers[bestOf(r.offers)]?.times === t)
      expect(Math.abs(best - 1 / 6)).toBeLessThan(0.02)
      // No one turn of a dial is right on every card, nor on most.
      expect(part(offers, (r) => r.offers.some((o) => o.times === t))).toBeLessThan(0.55)
    }
    for (const i of [0, 1, 2])
      expect(Math.abs(part(offers, (r) => bestOf(r.offers) === i) - 1 / 3)).toBeLessThan(0.02)
    const [easy = [], more = [], most = []] = steps(4)
    const odd = (r: SavingsRound): boolean =>
      r.kind === 'offers' && r.offers.some((o) => o.times === 3 || o.times === 6)
    expect(easy.some(odd)).toBe(false)
    expect(more.every(odd) && most.every(odd)).toBe(true)
  })
})

describe('HS-14: harder with each right one', () => {
  it('goes a step on from the last round, and back to the easiest after a miss', () => {
    for (const level of LEVELS) {
      const [easy = [], more = [], most = []] = steps(level)
      for (const some of [easy, more, most]) {
        expect(some.length).toBeGreaterThanOrEqual(30)
        expect(some.every((r) => ROUNDS.pool(level).includes(r))).toBe(true)
      }
      expect(new Set([...easy, ...more, ...most]).size).toBe(ROUNDS.pool(level).length - 1)
      // Right at the first round, one more, and then two.
      expect(ROUNDS.among(level, 1, ROUNDS.fixed[level])).toBe(easy)
      expect(ROUNDS.among(level, 2, most[0]?.id ?? null)).toBe(most)
      expect(ROUNDS.among(level, 0, most[0]?.id ?? null)).toBe(easy)
    }
  })
})

describe('what the player has made', () => {
  it('SO-04, SO-20: starts at the low end, and can be submitted from the first move on', () => {
    for (const r of every) {
      const w = fresh(r)
      expect([percentOf(r, w), ready(r, w)]).toEqual([r.slider.from, false])
      const there = slide(r, w, notchOf(r))
      expect([ready(r, there), isRight(r, there), again(r, there)]).toEqual([true, true, null])
      const off = slide(r, there, notchOf(r) + 1)
      expect(again(r, off)).toEqual(off)
      expect(ready(r, slide(r, w, 0))).toBe(true)
      expect(slide(r, w, 99).at).toBe(r.slider.notches - 1)
      expect(slide(r, w, -3).at).toBe(0)
    }
  })

  it('SO-23: needs all three dials and the ribbon, in any order', () => {
    const [r] = offers
    if (!r) throw new Error('none')
    let w = award(fresh(r), 1)
    expect(ready(r, w)).toBe(false)
    w = turn(turn(w, 2, 4), 0, 1)
    expect([w.dials, ready(r, w)]).toEqual([[1, null, 4], false])
    w = turnBy(w, 1, -1)
    expect([w.dials, ready(r, w)]).toEqual([[1, 12, 4], true])
    expect(turnBy(w, 1, 1).dials[1]).toBe(12)
    expect(turnBy(w, 0, 1).dials[0]).toBe(2)
    expect(turnBy(fresh(r), 0, 1).dials[0]).toBe(1)
    expect(ready(r, award(w, null))).toBe(false)
    expect(again(r, w)).toEqual(w)
    expect(again(r, right(r))).toBeNull()
  })

  it('SH-50: comes back as it was, and anything else is a fresh one', () => {
    const junk: unknown[] = [null, undefined, 0, 'x', [], {}, true, NaN, { kind: 'rate' }]
    all.forEach((r, i) => {
      const w = r.kind === 'rate' ? slide(r, fresh(r), 1 + (i % (r.slider.notches - 1))) : right(r)
      expect(restore(r, JSON.parse(JSON.stringify(w)))).toEqual(w)
      expect(restore(r, fresh(r))).toEqual(fresh(r))
      for (const x of junk) expect(restore(r, x)).toEqual(fresh(r))
      const other = all[(i + 7) % all.length]
      if (other) expect(restore(other, w)).toEqual(fresh(other))
    })
    const r = firstRate(1)
    const mine = { kind: 'rate', of: r.id }
    for (const at of [-1, 11, 1.5, '3', null, Infinity])
      expect(restore(r, { ...mine, at, moved: true })).toEqual(fresh(r))
    const o = first(4)
    expect(restore(o, { kind: 'offers', of: o.id, dials: [5, 12, 'x', 1], ribbon: 3 })).toEqual({
      ...fresh(o),
      dials: [null, 12, null],
    })
    expect(restore(o, { kind: 'offers', of: o.id, dials: 7, ribbon: {} })).toEqual(fresh(o))
  })
})

describe('the words', () => {
  const lesson = words.LESSONS.flat()
  /** Some of what each round can come to: every notch, or the dials put right and wrong. */
  const works = (r: SavingsRound) =>
    r.kind === 'rate'
      ? notches(r).map((_, i) => slide(r, fresh(r), i))
      : [right(r), award(right(r), 0), turnBy(turnBy(right(r), 1, 1), 2, -1)]

  it('are few and fair', () => {
    const said = new Set<string>([
      ...Object.values(words.RESULT),
      ...lesson.flatMap((p) => [p.head, p.text]),
      words.REAL.head,
      ...words.REAL.pictures.flatMap((p) => [p.head, p.text]),
      words.REAL.last,
      ...Object.values(words.CLOCK),
    ])
    const lines = new Set<string>(Object.values(words.RESULT))
    const met = new Set<string>()
    for (const r of all) {
      const top = words.openingOf(r)
      expect(top.split(' ').length, top).toBeLessThanOrEqual(8)
      expect(words.secondOf(r).split(' ').length, words.secondOf(r)).toBeLessThanOrEqual(8)
      said.add(top).add(words.secondOf(r)).add(words.told(r))
      if (r.kind === 'rate') {
        // HS-02: its numbers are on chips, the start in teal and the goal in gold.
        const chips = words.goalOf(r).filter((b) => typeof b !== 'string')
        expect(chips.map((c) => c.fill)).toEqual([MEANS.much, MEANS.goal])
        expect(chips[0]?.chip).toBe(outcome(r, r.percent).stacks[0]?.text)
        const goal = outcome(r, r.percent).goal
        const asked = chips.at(-1)?.chip ?? ''
        // SO-22: at level 3 too it is what the scene and the paper have, and never how banks state a rate.
        expect(asked).toBe(goal)
        expect(top).not.toMatch(/\bpaid\b|\ba year,? paid/)
      }
      for (const w of works(r)) {
        const line = words.lineFor(r, w)
        expect(lines.has(line)).toBe(true)
        expect(line.startsWith(isRight(r, w) ? 'Yes. ' : 'Not yet. '), line).toBe(true)
        met.add(line)
        said.add(words.cameTo(r, w))
        if (r.kind === 'rate' && w.kind === 'rate') {
          const p = percentOf(r, w)
          said.add(words.NAME.value(r, w)).add(words.whyOf(r, p) ?? '')
          said.add(words.NAME.paperEnd(r, p)).add(words.NAME.slider(r))
          // SO-10: each of its sums is so.
          const o = outcome(r, p)
          if (o.even?.all) expect(o.even.rest).toEqual(o.off)
        }
      }
    }
    expect(met).toEqual(lines)
    for (const s of said) {
      expect(s).not.toMatch(/!|undefined|NaN|null/)
      expect(s).not.toMatch(/\b(wrong|incorrect|test|level|score|round 1|try again)\b/i)
    }
  })

  it('say each kind of round as the spec does', () => {
    const second = (level: (typeof SLIDING)[number], times: number) => {
      const r = rates(level).find((x) => x.times === times)
      return r ? words.secondOf(r) : ''
    }
    expect([second(1, 2), second(2, 3)]).toEqual([
      'Pick one yearly rate for both years.',
      'Pick one yearly rate for all three years.',
    ])
    expect([2, 3, 4].map((n) => second(3, n))).toEqual([
      'Pick one rate for each 6 months.',
      'Pick one rate for each 4 months.',
      'Pick one rate for each 3 months.',
    ])
    // The slider says it with the same words, and so do the names under the stacks.
    for (const [times, months] of [
      [2, 6],
      [3, 4],
      [4, 3],
    ] as const) {
      const r = rates(3).find((x) => x.times === times)
      if (!r) throw new Error('no such round')
      expect(words.SIGN.slider(r)).toBe(`growth each ${String(months)} months`)
      expect(words.SIGN.after(r, 1)).toBe(`after ${String(months)} months`)
    }
    // For how many years a price drops is in this line: the one over it has no room for it.
    expect([second(5, 2), second(5, 3)]).toEqual([
      'Pick one yearly loss for both years.',
      'Pick one yearly loss for all three years.',
    ])
    const [one, five] = [firstRate(1), firstRate(5)]
    expect(words.NAME.value(one, slide(one, fresh(one), 6))).toBe(
      '22 percent, 122 dollars after a year',
    )
    expect(words.cameTo(one, slide(one, fresh(one), 6))).toBe(
      'At 22 percent: after a year 122 dollars, after 2 years 148.84 dollars. That is 4.84 dollars over the goal of 144 dollars. +4.84 dollars: 22 percent of the 22 dollars.',
    )
    expect(words.told(five)).toBe(
      'The van is worth 10,000 dollars now, and has to come down to 6,400 dollars after 2 years. The slider goes from 10 to 30 percent, 2 apart.',
    )
    expect([0, 1, 2].map((k) => words.SIGN.after(firstRate(3), k))).toEqual([
      'now',
      'after 6 months',
      'after 1 year',
    ])
  })

  it('never says what would have been right', () => {
    for (const r of every)
      for (const w of works(r)) {
        if (isRight(r, w) || w.kind !== 'rate') continue
        expect(words.cameTo(r, w)).not.toContain(`${String(r.percent)} percent:`)
      }
  })

  it('SO-30: no lesson reads as if a power were two times the number', () => {
    for (const p of lesson) expect(p.text).not.toMatch(/two times|twice as|2 times/i)
    expect(lesson[2]?.text).toContain('Multiplying by the same number twice')
  })

  it('TS-35: a lesson never works a round', () => {
    expect(words.LESSONS.map((b) => b.length)).toEqual([4, 3])
    for (const r of every) {
      // 100 by 10%, and what times itself makes 1.21.
      expect(r.start === 100 && r.percent === 10, r.id).toBe(false)
      expect(r.times === 2 && r.percent === 10, r.id).toBe(false)
      expect(onPaper(r, r.percent).text, r.id).not.toMatch(/^(121|1\.21)$/)
    }
    expect(Math.round(yearly({ tenths: 20 }, 12).tenths / 10)).toBe(27)
  })
})
