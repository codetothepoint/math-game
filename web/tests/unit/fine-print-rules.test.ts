// specs/stalls/w09-fine-print.md: what a bill comes to, the rounds, what the player does, and the words.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  answerOf,
  gone,
  HOUSES,
  isStruck,
  judge,
  outcomeOf,
  paperOf,
  partsOf,
  stepsOf,
  tagsOf,
  total,
  waysOf,
  whyOf,
  type Piece,
  type Token,
} from '../../src/stalls/fine-print/bill.ts'
import { NEIGHBORS, ROUNDS, type Bill, type PartId } from '../../src/stalls/fine-print/rounds.ts'
import * as words from '../../src/stalls/fine-print/words.ts'
import {
  again,
  fresh,
  isRight,
  ready,
  restore,
  tap,
  type Work,
} from '../../src/stalls/fine-print/work.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import { roundOf } from '../../src/stalls/shop/state.ts'

const all = LEVELS.flatMap((level) => ROUNDS.pool(level))
function first(level: Level): Bill {
  const b = roundOf(ROUNDS, { level, id: ROUNDS.fixed[level] })
  if (!b) throw new Error('no first round')
  return b
}
const text = (pieces: readonly Piece[]): string =>
  pieces.map((p) => (p.up ? `^${p.text}` : p.text)).join('')
const line = (b: Bill): string =>
  paperOf(b)
    .tokens.map((t) => text(t.text))
    .join(' ')
const done = (b: Bill, off: readonly PartId[]): Work => ({ round: b.id, off })

// ── worked out here from what the paper says, and not as the game does it ──
type Frac = readonly [bigint, bigint]
const frac = (s: string): Frac => {
  const [a = '', b = ''] = s.split('.')
  return [BigInt(a + b), 10n ** BigInt(b.length)]
}
/** Reads the paper's own tokens in the usual order. A part crossed off is worth nothing, or one where it multiplies. */
function read(b: Bill, off: readonly PartId[], n = 0): Frac {
  const { tokens } = paperOf(b)
  let i = 0
  const value = (t: Token): Frac => {
    if (t.part !== null && off.includes(t.part))
      return ['tax', 'discount', 'late fee'].includes(t.part) ? [1n, 1n] : [0n, 1n]
    const [base, up] = t.text
    const v = base?.text === 'n' ? ([BigInt(n), 1n] as const) : frac(base?.text ?? '')
    const e = BigInt(up?.text ?? '1')
    return [v[0] ** e, v[1] ** e]
  }
  const factor = (): Frac => {
    const t = tokens[i++]
    if (!t) throw new Error(`cut short: ${line(b)}`)
    if (t.kind !== 'open') return value(t)
    const v = sum()
    expect(tokens[i++]?.kind).toBe('close')
    return v
  }
  const is = (sign: string): boolean => tokens[i]?.text[0]?.text === sign
  const product = (): Frac => {
    let v = factor()
    while (is('×')) {
      i++
      const w = factor()
      v = [v[0] * w[0], v[1] * w[1]]
    }
    return v
  }
  const sum = (): Frac => {
    let v = product()
    while (is('+')) {
      i++
      const w = product()
      v = [v[0] * w[1] + w[0] * v[1], v[1] * w[1]]
    }
    return v
  }
  const v = sum()
  expect(i).toBe(tokens.length)
  return v
}
const dollarsOf = ([a, b]: Frac): number | null => (a % b === 0n ? Number(a / b) : null)

const priceIn = (b: Bill, part: PartId): number | null => {
  for (const t of b.sum)
    for (const p of t.kind === 'each' ? t.parts : [t.part]) if (p.id === part) return p.price
  return null
}
const goesOf = ({ ask }: Bill): number => (ask.kind === 'total' ? ask.from - ask.to : ask.less)

describe('what a bill comes to', () => {
  it('is what its own paper says, whole dollars, whatever is crossed off (HS-16, FP-23, FP-24)', () => {
    const bad: string[] = []
    for (const b of all)
      for (const off of [[], ...partsOf(b).map((p) => [p]), ...waysOf(b)])
        for (const n of b.level === 3 ? HOUSES : [0])
          if (dollarsOf(read(b, off, n)) !== total(b, off, n)) bad.push(`${b.id} ${off.join()}`)
    expect(bad).toEqual([])
  })

  it('has every part once on the paper, as a chip, and no other chip (FP-04)', () => {
    for (const b of all) {
      const { tokens, breaks } = paperOf(b)
      expect(tokens.flatMap((t) => (t.kind === 'chip' ? [t.part] : []))).toEqual(partsOf(b))
      for (const t of tokens) {
        expect(t.part !== null).toBe(t.kind === 'chip')
        if (t.kind === 'chip' || t.kind === 'number') expect(t.label).toBeTruthy()
        if (t.part) expect(t.goesWith).toContain(t.part)
      }
      expect(breaks.length).toBe(b.sum.length - 1)
      for (const at of breaks) expect(tokens[at]?.text).toEqual([{ text: '+' }])
    }
    // The repair takes its late fee with it, and not the other way round.
    const five = paperOf(first(5)).tokens
    const struck = (off: PartId): string[] =>
      five.filter((t) => isStruck(t, [off])).map((t) => text(t.text))
    expect(struck('repair')).toEqual(['100', '×', '1.2^2'])
    expect(struck('late fee')).toEqual(['×', '1.2^2'])
    const lines = (b: Bill): string[] => {
      const { tokens, breaks } = paperOf(b)
      const t = tokens.map((x) => text(x.text))
      return [t.slice(0, breaks[0]).join(' '), t.slice(breaks[0]).join(' ')]
    }
    expect(LEVELS.map((l) => lines(first(l)))).toEqual([
      ['40', '+ 3 × ( 25 + 12 )'],
      ['20 + 3 × ( 25 + 15 )', '+ 2 × ( 35 + 17 )'],
      ['40 + 15', '+ n × ( 25 + 15 )'],
      ['1.2 × ( 30', '+ 3 × ( 25 + 15 ) )'],
      ['40 + 100 × 1.2^2', '+ 2 × 15'],
    ])
  })

  it('hangs a tag wherever a part is charged (FP-02)', () => {
    for (const b of all) {
      const tags = tagsOf(b)
      expect(new Set(tags.map((t) => t.part))).toEqual(new Set(partsOf(b)))
      for (const t of b.sum)
        if (t.kind === 'each')
          for (const p of t.parts)
            expect(tags.filter((x) => x.part === p.id).length).toBe(t.times === 'n' ? 1 : t.times)
    }
    const labor = tagsOf(first(1)).filter((t) => t.part === 'labor')
    expect(labor.map((t) => [t.place, t.at, text(t.text)])).toEqual([
      ['window', 0, '$12'],
      ['window', 1, '$12'],
      ['window', 2, '$12'],
    ])
  })

  it('adds itself up an amount at a time to what it comes to (§3)', () => {
    const bad: string[] = []
    for (const b of all)
      for (const off of waysOf(b)) {
        const steps = stepsOf(b, off)
        if (b.level === 3) {
          expect(steps).toEqual([])
          continue
        }
        let now = 0
        for (const s of steps) {
          now += s.adds
          if (now !== s.total || !Number.isInteger(s.adds) || off.includes(s.part)) bad.push(b.id)
        }
        if (now !== total(b, off)) bad.push(`${b.id} ${off.join()}`)
      }
    expect(bad).toEqual([])
    expect(stepsOf(first(5), ['visit']).map((s) => [s.part, s.adds, s.total])).toEqual([
      ['repair', 100, 100],
      ['late fee', 20, 120],
      ['late fee', 24, 144],
      ['storage', 15, 159],
      ['storage', 15, 174],
    ])
  })

  it('FP-10: writes what came off, and what it writes is true', () => {
    const why = (level: Level, ...off: PartId[]): string => text(whyOf(first(level), off))
    expect(why(1, 'labor')).toBe('3 × 12 = 36 off')
    expect(why(1, 'visit')).toBe('40 off')
    expect(why(2, 'labor', 'small paint')).toBe('3 × 15 + 2 × 17 = 79 off')
    expect(why(2, 'glass', 'labor')).toBe('3 × (25 + 15) = 120 off')
    expect(why(2, 'visit', 'labor')).toBe('20 + 3 × 15 = 65 off')
    expect(why(3, 'cleanup')).toBe('15 off, any n')
    expect(why(3, 'labor')).toBe('n × 15 off')
    expect(why(4, 'labor')).toBe('1.2 × 3 × 15 = 54 off')
    expect(why(4, 'visit')).toBe('1.2 × 30 = 36 off')
    expect(why(4, 'tax')).toBe('1.2 × 150 − 150 = 30 off')
    expect(why(5, 'late fee')).toBe('100 × 1.2^2 − 100 = 44 off')
    expect(why(5, 'repair')).toBe('100 × 1.2^2 = 144 off')
    expect(why(5, 'storage')).toBe('2 × 15 = 30 off')
    const off = ROUNDS.pool(4).find((b) => b.whole?.id === 'discount')
    if (!off) throw new Error('no discount')
    expect(text(whyOf(off, ['discount']))).toMatch(/^\d+ − 0\.\d × \d+ = \d+ more$/)
    const bad: string[] = []
    for (const b of all.filter((x) => x.level !== 3))
      for (const w of waysOf(b)) {
        const s = text(whyOf(b, w)).replaceAll(',', '')
        const [left = '', right = ''] = s.includes('=') ? s.split(' = ') : [s.split(' ')[0], s]
        const js = left.replaceAll('×', '*').replaceAll('−', '-').replaceAll('^', '**')
        const v = Number(new Function(`return ${js}`)())
        const said = Number(right.split(' ')[0]) * (right.endsWith('more') ? -1 : 1)
        if (Math.abs(Math.abs(v) - Math.abs(said)) > 1e-6 || said !== gone(b, w)) bad.push(s)
      }
    expect(bad).toEqual([])
  })
})

describe('the rounds (§4)', () => {
  it('FP-25: each level’s first is the spec’s, and so is what is right', () => {
    const what = LEVELS.map((l) => {
      const b = first(l)
      const { ask } = b
      return [
        line(b),
        ask.kind === 'total' ? [ask.from, ask.to] : [ask.kind, ask.less],
        answerOf(b),
      ]
    })
    expect(what).toEqual([
      ['40 + 3 × ( 25 + 12 )', [151, 115], ['labor']],
      ['20 + 3 × ( 25 + 15 ) + 2 × ( 35 + 17 )', [244, 165], ['labor', 'small paint']],
      ['40 + 15 + n × ( 25 + 15 )', ['bill', 15], ['cleanup']],
      ['1.2 × ( 30 + 3 × ( 25 + 15 ) )', [180, 126], ['labor']],
      ['40 + 100 × 1.2^2 + 2 × 15', [214, 170], ['late fee']],
    ])
    expect([1, 2, 4, 5].map((l) => NEIGHBORS[first(l as Level).who])).toEqual([
      'Wangari',
      'Percy',
      'Sofya',
      'Kiyoshi',
    ])
    expect(goesOf(first(5))).toBe(44)
  })

  it('has as many as it should, each once, always the same ones', () => {
    for (const level of LEVELS) {
      const pool = ROUNDS.pool(level)
      expect(pool.length).toBe(217)
      expect(new Set(pool.map((b) => b.id)).size).toBe(217)
      // The same bill with the same goal is the same round, whoever's it is.
      expect(new Set(pool.map((b) => b.id.replace(/^\w+: /, ''))).size).toBe(217)
      expect(ROUNDS.pool(level)).toBe(pool)
      expect(pool.map((b) => b.level).every((l) => l === level)).toBe(true)
      expect(new Set(pool.map((b) => b.who)).size).toBe(Object.keys(NEIGHBORS).length)
    }
    // A saved round finds its way back in every build: these are the ids of this one.
    expect(ROUNDS.fixed[1]).toBe('wangari: 40 visit + 3 windows (25 glass + 12 labor) to 115')
  })

  it('has exactly one way that is right, and judges a dollar either side as a miss', () => {
    const bad: string[] = []
    for (const b of all) {
      const right = waysOf(b).filter((w) => judge(b, w) === 'right')
      if (right.length !== 1) bad.push(`${b.id}: ${String(right.length)}`)
      const { ask } = b
      if (ask.kind !== 'total') continue
      if (total(b, []) !== ask.from) bad.push(b.id)
      const answer = answerOf(b)
      for (const [by, says] of [
        [1, 'tooMuch'],
        [-1, 'tooLittle'],
      ] as const)
        if (judge({ ...b, ask: { ...ask, to: ask.to + by } }, answer) !== says) bad.push(b.id)
      // Nothing else is less than $4 from it, one part at level 2 included (FP-20, FP-21).
      for (const w of [...waysOf(b), ...partsOf(b).map((p) => [p])]) {
        if (w.join() === answer.join()) continue
        const miss = gone(b, w) - goesOf(b)
        if (Math.abs(miss) < 4) bad.push(`${b.id} ${w.join()}`)
        if (w.length === b.cut && judge(b, w) !== (miss > 0 ? 'tooMuch' : 'tooLittle'))
          bad.push(`${b.id} ${w.join()} judged`)
      }
    }
    expect(bad).toEqual([])
  })

  it('keeps to the spec’s numbers', () => {
    for (const b of all) {
      const prices = b.sum.flatMap((t) =>
        t.kind === 'each' ? t.parts : t.kind === 'once' ? [t.part] : [],
      )
      for (const p of prices) {
        expect(p.price, b.id).toBeGreaterThanOrEqual(5)
        expect(p.price, b.id).toBeLessThanOrEqual(60)
        expect(Number.isInteger(p.price)).toBe(true)
      }
      const groups = b.sum.filter((t) => t.kind === 'each')
      const windows = groups.map((t) => t.times)
      expect(b.cut).toBe(b.level === 2 ? 2 : 1)
      expect(b.whole !== null).toBe(b.level === 4)
      if (b.level === 1 || b.level === 4) {
        expect(partsOf(b).length).toBe(b.level === 1 ? 3 : 4)
        expect([2, 3, 4, 5]).toContain(windows[0])
      }
      if (b.level === 1) {
        const comes = partsOf(b)
          .map((p) => gone(b, [p]))
          .sort((x, y) => x - y)
        expect(Math.min(...comes.slice(1).map((v, i) => v - (comes[i] ?? 0)))).toBeGreaterThan(3)
      }
      if (b.level === 2) {
        expect(partsOf(b).length).toBe(5)
        expect([4, 5]).toContain(Number(windows[0]) + Number(windows[1]))
      }
      if (b.level === 3) {
        const [out, inside] = [b.sum.slice(0, 2), groups[0]?.parts ?? []]
        const outs = out.map((t) => (t.kind === 'once' ? t.part.price : 0))
        const ins = inside.map((p) => p.price)
        expect(windows).toEqual(['n'])
        expect(outs.filter((v) => ins.includes(v))).toEqual([goesOf(b)])
        expect(new Set([...outs, ...ins]).size).toBe(3)
      }
      if (b.whole) {
        expect(b.whole.id).toBe(b.whole.tenths < 10 ? 'discount' : 'tax')
        expect([5, 7, 8, 9, 11, 12]).toContain(b.whole.tenths)
        if (b.whole.id === 'discount') expect(gone(b, ['discount'])).toBeLessThan(0)
      }
      const grown = b.sum.find((t) => t.kind === 'grows')
      expect(grown !== undefined).toBe(b.level === 5)
      if (grown) {
        expect(windows[0]).toBe(grown.months)
        expect(grown.months === 3 ? [12, 15] : [11, 12, 13, 14, 15]).toContain(grown.tenths)
      }
    }
  })

  it('FP-26: gets harder with each one right, and easier again after a miss', () => {
    for (const level of LEVELS) {
      const easy = ROUNDS.among(level, 0, null)
      const more = ROUNDS.among(level, 1, easy[0]?.id ?? null)
      const most = ROUNDS.among(level, 2, more[0]?.id ?? null)
      expect(ROUNDS.among(level, 1, ROUNDS.fixed[level])).toBe(easy)
      expect(ROUNDS.among(level, 3, most[0]?.id ?? null)).toBe(most)
      expect(ROUNDS.among(level, 0, most[0]?.id ?? null)).toBe(easy)
      for (const some of [easy, more, most]) {
        expect(some.length).toBe(72)
        expect(some.every((b) => ROUNDS.pool(level).includes(b))).toBe(true)
      }
      expect(new Set([...easy, ...more, ...most]).size).toBe(216)
      const size = (bs: readonly Bill[]): number =>
        bs.reduce((s, b) => s + total(b, [], 3), 0) / bs.length
      expect(size(most)).toBeGreaterThan(1.3 * size(easy))
      // At first nothing else on the bill is close.
      for (const b of easy) expect(closePrices(b), b.id).toEqual([])
    }
  })

  it('TS-35: none is the lesson’s', () => {
    for (const b of all) {
      const prices = partsOf(b).map((p) => priceIn(b, p))
      expect(prices).not.toContain(90)
      for (const t of b.sum)
        if (t.kind === 'each') {
          if (t.times === 4) expect(t.parts.map((p) => p.price).sort()).not.toEqual([6, 8])
          if (t.times === 'n') expect(t.parts.map((p) => p.price)).not.toContain(14)
        }
    }
  })
})

/** Ways other than the right one whose prices, just as they stand on the paper, are within $5 of what has to go. */
const asPriced = (b: Bill, w: readonly PartId[]): number =>
  w.reduce((s, p) => s + (priceIn(b, p) ?? Infinity), 0)
function closePrices(b: Bill): PartId[][] {
  const right = answerOf(b).join()
  return waysOf(b).filter(
    (w) =>
      w.join() !== right &&
      // At level 3 the same price is there twice on purpose.
      !(b.level === 3 && asPriced(b, w) === goesOf(b)) &&
      Math.abs(asPriced(b, w) - goesOf(b)) <= 5,
  )
}

describe('no giveaway (HS-15)', () => {
  type Pick = (b: Bill, ways: readonly PartId[][]) => readonly PartId[] | undefined
  const least =
    (by: (b: Bill, w: readonly PartId[]) => number): Pick =>
    (b, ways) =>
      [...ways].sort((x, y) => by(b, x) - by(b, y))[0]
  const comes = (b: Bill, w: readonly PartId[]): number => gone(b, w, 3)
  const finite = (v: number): number => (Number.isFinite(v) ? v : 0)
  const inside = (b: Bill, w: readonly PartId[]): number =>
    w.filter((p) => b.sum.some((t) => t.kind === 'each' && t.parts.some((x) => x.id === p))).length
  const NAIVE: Readonly<Record<string, Pick>> = {
    'the first': (_, ways) => ways[0],
    'the last': (_, ways) => ways.at(-1),
    'the biggest price': least((b, w) => -finite(asPriced(b, w))),
    'the smallest price': least(asPriced),
    'what comes to the most': least((b, w) => -comes(b, w)),
    'what comes to the least': least(comes),
    'the middle one': (b, ways) =>
      [...ways].sort((x, y) => comes(b, x) - comes(b, y))[Math.floor(ways.length / 2)],
    'the price most like what has to go': least((b, w) => Math.abs(asPriced(b, w) - goesOf(b))),
    'the price least like it': least((b, w) => -Math.abs(finite(asPriced(b, w)) - goesOf(b))),
    'the trap': (b) => closePrices(b)[0],
    'anything but the trap': (b, ways) =>
      ways.find((w) => !closePrices(b).some((c) => c.join() === w.join())),
    // Not in the spec: the most of what is in parentheses, and what looks right without the tax or the discount.
    'inside the parentheses': least((b, w) => -inside(b, w)),
    'as if there were no tax or discount': least((b, w) =>
      b.whole?.id === w[0]
        ? Infinity
        : Math.abs((gone(b, w, 3) * 10) / (b.whole?.tenths ?? 10) - goesOf(b)),
    ),
  }

  it('a rule about the round instead of the math wins well under half of the time', () => {
    const table: Record<string, number[]> = {}
    for (const [name, choose] of Object.entries(NAIVE))
      table[name] = LEVELS.map((level) => {
        const pool = ROUNDS.pool(level)
        const wins = pool.filter((b) => choose(b, waysOf(b))?.join() === answerOf(b).join()).length
        return Math.round((100 * wins) / pool.length)
      })
    // Where nothing multiplies the whole, that last one is not a rule but the math.
    table['as if there were no tax or discount'] = [
      0,
      0,
      0,
      table['as if there were no tax or discount']?.[3] ?? 100,
      0,
    ]
    for (const [name, won] of Object.entries(table))
      won.forEach((percent, i) => {
        // At level 3 the price is there twice, and which of the two is the question: half is all a guess can get.
        const most = i === 2 && name === 'the price most like what has to go' ? 51 : 44
        expect(percent, `${name}, ${String(i + 1)}`).toBeLessThanOrEqual(most)
      })
  })

  it('what is right is spread over all there is to choose from', () => {
    const share = (level: Level, is: (b: Bill, right: readonly PartId[]) => boolean): number => {
      const pool = ROUNDS.pool(level)
      return pool.filter((b) => is(b, answerOf(b))).length / pool.length
    }
    const place = (b: Bill, w: readonly PartId[]): number =>
      waysOf(b).findIndex((x) => x.join() === w.join())
    // FP-20: each of the three about as often. FP-22: each of the four, and each of the two things asked.
    for (const [level, ways, low, high] of [
      [1, 3, 0.3, 0.37],
      [2, 10, 0.08, 0.12],
      [3, 4, 0.22, 0.28],
      [5, 4, 0.18, 0.3],
    ] as const)
      for (let i = 0; i < ways; i++) {
        const v = share(level, (b, r) => place(b, r) === i)
        expect(v, `${String(level)} ${String(i)}`).toBeGreaterThan(low)
        expect(v, `${String(level)} ${String(i)}`).toBeLessThan(high)
      }
    expect(share(3, (b) => b.ask.kind === 'bill')).toBeCloseTo(0.5, 1)
    // FP-23: a tax sometimes, a discount never.
    expect(share(4, (_, r) => r[0] === 'discount')).toBe(0)
    expect(share(4, (_, r) => r[0] === 'tax')).toBeGreaterThan(0.1)
    for (const i of [1, 2, 3]) expect(share(4, (b, r) => place(b, r) === i)).toBeGreaterThan(0.24)
    expect(share(4, (b) => b.whole?.id === 'tax')).toBeGreaterThan(0.4)
    expect(share(4, (b) => b.whole?.id === 'tax')).toBeLessThan(0.65)
    // FP-20: in about half the rounds a price is close and still not it.
    const close = share(1, (b) => closePrices(b).length > 0)
    expect(close).toBeGreaterThan(0.42)
    expect(close).toBeLessThan(0.58)
  })
})

describe('what the player does (FP-03)', () => {
  it('crosses off and brings back, and the first comes back when there are too many', () => {
    const one = first(1)
    let w = fresh(one)
    expect(ready(one, w)).toBe(false)
    w = tap(one, w, 'visit')
    expect([w.off, ready(one, w)]).toEqual([['visit'], true])
    w = tap(one, w, 'labor')
    expect(w.off).toEqual(['labor'])
    expect(isRight(one, w)).toBe(true)
    expect(tap(one, w, 'labor').off).toEqual([])
    expect(tap(one, w, 'storage')).toBe(w)
    const two = first(2)
    w = tap(two, fresh(two), 'small paint')
    expect(ready(two, w)).toBe(false)
    w = tap(two, w, 'visit')
    w = tap(two, w, 'labor')
    expect(w.off).toEqual(['visit', 'labor'])
    // In whatever order they were crossed off.
    expect(isRight(two, done(two, ['small paint', 'labor']))).toBe(true)
    expect(isRight(two, done(two, ['labor']))).toBe(false)
  })

  it('can be right in every round, by taps', () => {
    for (const b of all) {
      const w = [...answerOf(b)].reverse().reduce((s, p) => tap(b, s, p), fresh(b))
      expect(ready(b, w) && isRight(b, w), b.id).toBe(true)
      expect(again(b, w)).toBeNull()
      expect(restore(b, JSON.parse(JSON.stringify(w)))).toEqual(w)
    }
  })

  it('HS-12: Again after a miss has it as it was left', () => {
    const w = done(first(1), ['visit'])
    expect(again(first(1), w)).toBe(w)
  })

  it('takes anything at all, and starts afresh where it doesn’t fit', () => {
    const b = first(2)
    const id = b.id
    for (const x of [
      ...[
        null,
        undefined,
        0,
        'x',
        [],
        {},
        { off: ['visit'] },
        { round: id },
        { round: id, off: 'x' },
      ],
      ...[[7], ['tax'], [null], ['visit', 'visit'], ['visit', 'glass', 'labor'], [['visit']]].map(
        (off) => ({ round: id, off }),
      ),
      done(first(1), ['visit']),
    ])
      expect(restore(b, x)).toEqual(fresh(b))
    expect(restore(b, { round: id, off: ['small paint'], more: 1 })).toEqual(
      done(b, ['small paint']),
    )
  })
})

describe('the words', () => {
  const says = (level: Level, ...off: PartId[]): string =>
    words.lineFor(first(level), done(first(level), off))

  it('opens with the round’s own numbers, in at most eight words', () => {
    expect(LEVELS.map((l) => words.openingOf(first(l)))).toEqual([
      'Cut Wangari’s bill from $151 to $115.',
      'Cut Percy’s bill from $244 to $165.',
      'Make every bill $15 less.',
      'Cut Sofya’s bill from $180 to $126.',
      'Cut Kiyoshi’s bill from $214 to $170.',
    ])
    expect(words.secondOf(first(1))).toBe('Which one part should come off?')
    expect(words.secondOf(first(2))).toBe('Which two parts should come off?')
    for (const b of all) expect(words.openingOf(b).split(' ').length).toBeLessThanOrEqual(8)
  })

  it('says of every way to cut every bill what the spec has for it', () => {
    const { RESULT: R } = words
    expect([says(1, 'labor'), says(1, 'visit'), says(1, 'glass')]).toEqual([
      R.each,
      'Not yet. That takes off too much.',
      R.tooMuch,
    ])
    expect(says(2, 'labor', 'small paint')).toBe(R.bothEach)
    expect(says(2, 'visit', 'labor')).toBe('Not yet. That doesn’t take off enough.')
    expect([says(3, 'cleanup'), says(3, 'labor'), says(3, 'visit'), says(3, 'glass')]).toEqual([
      R.everyHouse,
      R.grows,
      R.other,
      R.other,
    ])
    const window: Bill = { ...first(3), ask: { kind: 'window', less: 15 } }
    const said = (off: PartId): string => words.lineFor(window, done(window, [off]))
    expect([said('labor'), said('cleanup'), said('glass')]).toEqual([
      R.moreWindows,
      R.same,
      R.other,
    ])
    expect(says(5, 'late fee')).toBe('Yes. The late fee grew on itself.')
    const lines = new Set<string>(Object.values(R))
    const met = new Set<string>()
    const bad: string[] = []
    for (const b of all)
      for (const off of waysOf(b)) {
        const w = done(b, off)
        const s = words.lineFor(b, w)
        met.add(s)
        if (!lines.has(s) || s.startsWith('Yes. ') !== isRight(b, w)) bad.push(b.id)
        if (!isRight(b, w) && !s.startsWith('Not yet. ')) bad.push(b.id)
      }
    expect(bad).toEqual([])
    // And every line the keeper has is said somewhere.
    expect(met).toEqual(lines)
  })

  it('shows what the line came to, and the goal (HS-03, FP-22)', () => {
    expect(outcomeOf(first(1), ['visit'])).toMatchObject({ came: '111', goal: '115', houses: [] })
    const three = outcomeOf(first(3), ['labor'])
    expect([three.goal, three.came]).toEqual(['$15 less, any n', '$15 less for each window'])
    expect(three.houses).toEqual([
      { windows: 2, before: 135, after: 105, less: 30 },
      { windows: 5, before: 255, after: 180, less: 75 },
      { windows: 9, before: 415, after: 280, less: 135 },
    ])
    for (const b of all)
      for (const off of waysOf(b)) {
        const o = outcomeOf(b, off)
        expect(o.came === o.goal).toBe(o.right)
      }
  })

  it('FP-41: has it all to be heard', () => {
    const one = first(1)
    expect(words.NAME.button(one, 'labor', [])).toBe(
      'labor, 12 dollars at each of 3 windows, on the bill',
    )
    expect(words.NAME.button(one, 'labor', ['labor'])).toBe(
      'labor, 12 dollars at each of 3 windows, crossed off',
    )
    expect(words.told(one)).toBe(
      'On the bill: visit, 40 dollars once; glass, 25 dollars at each of 3 windows; ' +
        'labor, 12 dollars at each of 3 windows. It comes to 151 dollars, and Wangari has 115 dollars.',
    )
    expect(words.cameTo(one, done(one, ['labor']))).toBe(
      'Crossed off: labor, 12 dollars at each of 3 windows. 3 times 12 is 36 off. ' +
        'The bill comes to 115 dollars. The goal is 115 dollars.',
    )
    const five = first(5)
    expect(words.cameTo(five, done(five, ['late fee']))).toContain(
      '100 times 1.2 to the power 2 minus 100 is 44 off.',
    )
    // No two parts of a bill sound alike.
    for (const b of all)
      expect(new Set(partsOf(b).map((p) => words.NAME.part(b, p))).size).toBe(partsOf(b).length)
  })

  it('are the spec’s own', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const spec = readFileSync(join(here, '../../../specs/stalls/w09-fine-print.md'), 'utf8')
    const { LESSONS, REAL, RESULT, SECOND } = words
    for (const s of [
      ...[
        words.openingOf(first(1)),
        SECOND.one,
        SECOND.two,
        REAL.head,
        REAL.last,
        ...Object.values(RESULT),
      ],
      ...[...LESSONS.flat(), ...REAL.pages].flatMap((p) => [p.head, p.text]),
    ])
      expect(spec.replaceAll('’', "'")).toContain(s.replaceAll('’', "'"))
  })

  it('keeps to the rules for words (BK-63)', () => {
    const texts = (x: unknown): string[] =>
      typeof x === 'string'
        ? [x]
        : typeof x === 'object' && x !== null
          ? Object.values(x).flatMap(texts)
          : []
    const heard = all.flatMap((b) => [
      words.told(b),
      words.openingOf(b),
      ...waysOf(b).map((w) => words.cameTo(b, done(b, w))),
    ])
    for (const s of [...texts(words), ...heard]) {
      expect(s).not.toMatch(
        /!|\bwrong\b|incorrect|try again|\bround \d|\blevel\b|\bscore\b|\btest\b|undefined|NaN|Infinity/i,
      )
      expect(s).not.toMatch(/ {2}/)
    }
    for (const s of heard) expect(s).not.toMatch(/[×−=^]/)
  })
})
