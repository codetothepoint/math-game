import { describe, expect, it } from 'vitest'
import {
  Equation,
  equationRules,
  FIXED,
  POOL,
  seededRandom,
  toText,
  type MeasureId,
  type Plus,
  type Term,
} from '../../src/stalls/bakery/logic/index.ts'

const level2 = () => new Equation<MeasureId>(equationRules(FIXED[2]))
const level1 = () => new Equation<MeasureId>(equationRules(POOL[1][1]![0]!))
const at = (e: Equation<MeasureId>, i: number): Term<MeasureId> => e.terms[i]!
const show = (e: Equation<MeasureId>) =>
  e.terms
    .map(
      (t, i) =>
        `${t.origin === 'given' ? '' : '~'}${t.value?.pile ?? '_'}${i < e.pluses.length ? (e.pluses[i]!.origin === 'given' ? ' + ' : ' ~+ ') : ''}`,
    )
    .join('')

describe('the written equation (EQ-02 to EQ-09, EQ-18)', () => {
  it('opens as the round gives it (EQ-16)', () => {
    expect(show(level2())).toBe('_')
    expect(show(level1())).toBe('_ + _ + _ + _')
  })

  it('writes a value in a slot, and is complete with no slot open', () => {
    const e = level2()
    expect(e.complete()).toBe(false)
    e.write(at(e, 0), '1/8')
    expect(e.complete()).toBe(true)
    const slot = e.extend(at(e, 0), 1)
    expect(slot).not.toBeNull()
    expect(e.complete()).toBe(false)
    expect(show(e)).toBe('1/8 ~+ ~_')
    expect(toText(e.total())).toBe('1/8')
  })

  it('extends on either side of any term (EQ-03, EQ-04)', () => {
    const e = level2()
    e.write(at(e, 0), '1/8')
    e.extend(at(e, 0), -1)
    expect(show(e)).toBe('~_ ~+ 1/8')
    e.extend(at(e, 0), 1)
    expect(show(e)).toBe('~_ ~+ ~_ ~+ 1/8')
  })

  it('stops opening at the slot limit (EQ-09, BK-121)', () => {
    const e = level2()
    while (e.canExtend()) expect(e.extend(at(e, 0), 1)).not.toBeNull()
    expect(e.terms).toHaveLength(10)
    expect(e.extend(at(e, 0), 1)).toBeNull()
    expect(e.terms).toHaveLength(10)
  })

  it('pulls a plus off with its slot and whatever is written there (EQ-07)', () => {
    const e = level2()
    e.write(at(e, 0), '1/8')
    const slot = e.extend(at(e, 0), 1)!
    e.write(slot, '1/8')
    expect(e.removePlus(e.pluses[0]!)).toBe(slot)
    expect(show(e)).toBe('1/8')
  })

  it('never takes a given plus or a given slot off (EQ-07)', () => {
    const e = level1()
    expect(e.removePlus(e.pluses[0]!)).toBeNull()
    expect(e.plusOf(at(e, 1))).toBeNull()
    expect(show(e)).toBe('_ + _ + _ + _')
  })

  it('gives every placed plus its own slot beside it, in any order of drops (EQ-07)', () => {
    const random = seededRandom(3)
    for (let game = 0; game < 300; game++) {
      const e = level2()
      for (let i = 0; i < 12; i++) {
        const spot = Math.floor(random() * e.terms.length)
        if (random() < 0.75) e.extend(at(e, spot), random() < 0.5 ? -1 : 1)
        else if (e.pluses.length > 0)
          e.removePlus(e.pluses[Math.floor(random() * e.pluses.length)]!)
        const slots = e.pluses.map((p) => e.slotOf(p))
        expect(new Set(slots).size).toBe(e.pluses.length)
        for (const [j, s] of slots.entries()) {
          expect(s!.origin).toBe('placed')
          expect([e.terms[j], e.terms[j + 1]]).toContain(s)
          expect(e.plusOf(s!)).toBe(e.pluses[j])
        }
        expect(e.terms.filter((t) => t.origin === 'given')).toHaveLength(1)
      }
    }
  })

  it('keeps each stretch to its own given slot where a round gives several', () => {
    const e = new Equation<MeasureId>({ ...equationRules(POOL[1][0]![0]!), limit: 6 })
    e.extend(at(e, 0), 1) // _ ~+ ~_ + _
    e.extend(at(e, 2), -1) // _ ~+ ~_ + ~_ ~+ _
    expect(show(e)).toBe('_ ~+ ~_ + ~_ ~+ _')
    const placed = e.pluses.filter((p: Plus) => p.origin === 'placed')
    expect(placed.map((p) => e.terms.indexOf(e.slotOf(p)!))).toEqual([1, 2])
  })
})

describe("the jug's limit (BK-12, BK-122)", () => {
  const halves = (n: number) => {
    const e = new Equation<MeasureId>(equationRules(POOL[4][2]![0]!))
    e.write(at(e, 0), '1/2')
    for (let i = 1; i < n; i++) e.write(e.extend(at(e, i - 1), 1)!, '1/2')
    return e
  }

  it('takes exactly two cups', () => {
    expect(toText(halves(4).total())).toBe('2')
  })

  it('refuses the next, and takes back the slot and plus the player added for it', () => {
    const e = halves(4)
    const slot = e.extend(at(e, 1), 1)!
    expect(e.write(slot, '1/2')).toBe(false)
    expect(e.terms).toHaveLength(4)
    expect(e.pluses).toHaveLength(3)
    expect(e.complete()).toBe(true)
  })

  it('leaves a given slot open when it refuses, until a value is pulled off', () => {
    const e = halves(4)
    at(e, 0).value = null
    const slot = e.extend(at(e, 3), 1)!
    expect(e.write(slot, '1/2')).toBe(true)
    expect(e.write(at(e, 0), '1/2')).toBe(false)
    expect(e.terms).toHaveLength(5)
    slot.value = null
    expect(e.write(at(e, 0), '1/2')).toBe(true)
  })
})

describe('coming back as it was (GF-10)', () => {
  it('writes itself down and reads back the same, wherever the values and pluses are', () => {
    const random = seededRandom(8)
    for (let game = 0; game < 200; game++) {
      const e = game % 2 ? level2() : level1()
      for (let i = 0; i < 9; i++) {
        const t = at(e, Math.floor(random() * e.terms.length))
        if (random() < 0.5) e.extend(t, random() < 0.5 ? -1 : 1)
        else if (!t.value) e.write(t, e.rules.piles[0]!)
      }
      const back = Equation.from(e.rules, JSON.parse(JSON.stringify(e.written())))
      expect(back && show(back)).toBe(show(e))
    }
  })

  const rules = equationRules(FIXED[2])
  it.each([
    ['no slots', [], []],
    [
      'too few pluses',
      [
        ['given', null],
        ['placed', null],
      ],
      [],
    ],
    ['no given slot', [['placed', '1/8']], []],
    [
      'two given slots',
      [
        ['given', null],
        ['given', null],
      ],
      ['placed'],
    ],
    [
      'a given plus the round has not',
      [
        ['given', null],
        ['given', null],
      ],
      ['given'],
    ],
    ['a value that is not on the bench', [['given', '1/2']], []],
    ['past the slot limit', Array(11).fill(['placed', null]), Array(10).fill('placed')],
  ])('refuses a board that has %s', (_n, terms, pluses) => {
    expect(Equation.from(rules, { terms, pluses } as never)).toBeNull()
  })

  it('refuses more than the jug holds', () => {
    const r = equationRules(POOL[4][2]![0]!)
    const terms = [['given', '1/2'], ...Array<unknown>(4).fill(['placed', '1/2'])]
    expect(Equation.from(r, { terms, pluses: Array(4).fill('placed') } as never)).toBeNull()
  })
})
