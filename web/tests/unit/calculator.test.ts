// The calculator's sums (specs/stalls/w09-hollow-shops.md HS-16, HS-21, §5).
import { describe, expect, it } from 'vitest'
import {
  answerSaid,
  answerText,
  CLEAR,
  KEYS,
  pieces,
  press,
  refused,
  spoken,
  WIDE,
  type Calc,
  type CalcKey,
} from '../../src/stalls/calculator/sums.ts'
import { ruleOf as ruleOfWay } from '../../src/stalls/rumor-mill/words.ts'
import { ROUNDS as RUMORS } from '../../src/stalls/rumor-mill/rounds.ts'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { countOn, ruleOf } from '../../src/stalls/timber-lab/mold.ts'
import { ROUNDS as TIMBERS } from '../../src/stalls/timber-lab/rounds.ts'
import { people } from '../rumor-stand.ts'

const type = (keys: string, from: Calc = CLEAR): Calc =>
  [...keys].reduce((c, k) => press(c, k as CalcKey), from)
const answer = (keys: string): string => {
  const { out } = type(keys)
  return out === null ? 'nothing' : answerText(out)
}
/** As it is drawn: what is raised in braces. */
const drawn = (keys: string): string =>
  pieces(type(keys).typed)
    .map(({ text, up }) => (up ? `{${text}}` : text))
    .join('')
    .replaceAll('}{', '')

// ── exact arithmetic of the test's own, for what the calculator says to be held against (§5) ──
type Exact = readonly [over: bigint, under: bigint]
const exact = (typed: string): Exact => {
  const [w = '', p = ''] = typed.split('.')
  return [BigInt(w + p), 10n ** BigInt(p.length)]
}
const DO: Readonly<Record<string, (a: Exact, b: Exact) => Exact>> = {
  '+': ([a, b], [c, d]) => [a * d + c * b, b * d],
  '−': ([a, b], [c, d]) => [a * d - c * b, b * d],
  '×': ([a, b], [c, d]) => [a * c, b * d],
  '÷': ([a, b], [c, d]) => (c < 0n ? [-a * d, -b * c] : [a * d, b * c]),
}
/** What it has to say: at most eight digits, or three and a word, and ≈ wherever those aren't all of it. */
function said([n, d]: Exact): string {
  const [minus, m] = [n < 0n, n < 0n ? -n : n]
  const round = (over: bigint, under: bigint, digits: number): [string, boolean] => {
    const front = over / under
    const places = Math.max(0, digits - (front ? String(front).length : 0))
    const ten = 10n ** BigInt(places)
    const near = (over * ten * 2n + under) / (under * 2n)
    const all = String(near).padStart(places + 1, '0')
    const cut = all.length - places
    const w = all.slice(0, cut).replace(/\B(?=(\d{3})+$)/g, ',')
    const p = all.slice(cut).replace(/0+$/, '')
    return [w + (p ? `.${p}` : ''), near * under === over * ten]
  }
  const big = m * 2n >= 199_999_999n * d
  let [text, all] = round(m, d, 8)
  if (big) {
    // 999.5 million is a billion already.
    const units = ['million', 'billion', 'trillion']
    const k = units.findIndex((_, i) => m * 2n < 1999n * d * 10n ** BigInt(6 + 3 * i))
    if (k < 0) return 'too big to show'
    ;[text, all] = round(m, d * 10n ** BigInt(6 + 3 * k), 3)
    text += ` ${units[k] ?? ''}`
  }
  return `${all ? '' : '≈ '}${minus && /[1-9]/.test(text) ? '−' : ''}${text}`
}

describe('the calculator', () => {
  it('works in the usual order: parentheses, powers, then times and divided by, then the rest', () => {
    expect(answer('320×0.5^3=')).toBe('40')
    expect(answer('120×1.2^3=')).toBe('207.36')
    expect(answer('500+200×8=')).toBe('2,100')
    expect(answer('10×2^14=')).toBe('163,840')
    expect(answer('(500+200)×8=')).toBe('5,600')
    expect(answer('240×0.5^(12÷3)=')).toBe('15')
    expect(answer('100×1.1^(2×4)=')).toBe('≈ 214.35888')
    expect(answer('100×1.1^2×4=')).toBe('484')
    expect(answer('(2^3)^2=')).toBe('64')
    expect(answer('2×(3+(4−1)×2)=')).toBe('18')
    expect(answer('100−40−20=')).toBe('40')
    expect(answer('100÷4÷5=')).toBe('5')
    expect(answer('0.1+0.2=')).toBe('0.3')
  })
  it('HS-16: never says anything that only the machine’s rounding makes', () => {
    expect(answer('0.3−0.2−0.1=')).toBe('0')
    expect(answer('1000.1−1000=')).toBe('0.1')
    expect(answer('1÷3×3=')).toBe('1')
    // Going on from an answer goes on from all of it, not from the eight digits that are shown.
    expect(answer('1÷3=×3=')).toBe('1')
    expect(answer('0.5^25=')).toBe('≈ 0.00000003')
    expect(answer('0.5^25=×2^25=')).toBe('1')
    // A root is exact where it comes out.
    expect(answer('4^0.5=')).toBe('2')
    expect(answer('0.25^(3÷2)=')).toBe('0.125')
    expect(answer('2^0.5=')).toBe('≈ 1.4142136')
    expect(answer('1.21^0.5=')).toBe('1.1')
    expect(answer('2^(3−5)=')).toBe('0.25')
  })
  it('says ≈ wherever what is shown isn’t all of it', () => {
    expect(answer('1.01^12=')).toBe('≈ 1.126825')
    expect(answer('1÷3=')).toBe('≈ 0.33333333')
    expect(answer('200×0.9^3=')).toBe('145.8')
    expect(answer('1.2^2=')).toBe('1.44')
    expect(answer('0.9^8=')).toBe('0.43046721')
    expect(answer('0.9^9=')).toBe('≈ 0.38742049')
    expect(answer('0.5^8=')).toBe('0.00390625')
    expect(answer('0.5^9=')).toBe('≈ 0.00195313')
  })
  it('has at most eight digits, and says a number that needs more in millions', () => {
    expect(answer('99999998+1=')).toBe('99,999,999')
    expect(answer('99999999+1=')).toBe('100 million')
    expect(answer('99999999+1.5=')).toBe('≈ 100 million')
    expect(answer('12345678×2+0.5=')).toBe('≈ 24,691,357')
    expect(answer('6^10×3.56=')).toBe('≈ 215 million')
    expect(answer('2^31=')).toBe('≈ 2.15 billion')
    expect(answer('999999999=')).toBe('99,999,999')
    expect(answer('999.6×1000000=')).toBe('≈ 1 billion')
    expect(answer('2^40=')).toBe('≈ 1.1 trillion')
    expect(answer('10^15=')).toBe('too big to show')
    // It goes on from all of it there too.
    expect(answer('2^31=÷2^30=')).toBe('2')
  })
  it('never breaks on what can’t be worked out', () => {
    expect(answer('5÷0=')).toBe('can’t do that')
    expect(answer('0^(1−3)=')).toBe('can’t do that')
    expect(answer('(1−3)^0.5=')).toBe('can’t do that')
    expect(answer('9999999^9=')).toBe('too big to show')
    expect(answer('99999999^99999999=')).toBe('too big to show')
    expect(answer('0.5^99999999=')).toBe('≈ 0')
    expect(answer('(1−2)^99999999=')).toBe('−1')
    expect(answer('1^99999999=')).toBe('1')
    expect(answer('=')).toBe('nothing')
    expect(answer('+=')).toBe('nothing')
    expect(answer('5×=')).toBe('5')
    expect(type('5÷0=+3').typed).toEqual(['5', '÷', '0', '+', '3'])
  })
  it('closes what is still open, and takes no empty or lonely parenthesis', () => {
    expect(type('0.5^(12÷3=').typed.join('')).toBe('0.5^(12÷3)')
    expect(answer('0.5^(12÷3=')).toBe('0.0625')
    expect(answer('2×(3+(4=')).toBe('14')
    expect(answer('5×(=')).toBe('5')
    expect(answer('1.1^(2×=')).toBe('1.21')
    expect(type('5)').typed).toEqual(['5'])
    expect(type('5×()').typed).toEqual(['5', '×', '('])
    expect(type('5×(+').typed).toEqual(['5', '×', '('])
    expect(type('(5+)').typed).toEqual(['(', '5', '+'])
    // Right after a number, or a ), it can only be times, and says so.
    expect(type('3(4)5').typed.join('')).toBe('3×(4)×5')
  })
  it('goes on from an answer with a sign, and afresh with a digit', () => {
    expect(answer('2^5=×10=')).toBe('320')
    expect(type('2^5=7').typed).toEqual(['7'])
    expect(type('2^5=.5').typed).toEqual(['0.5'])
    expect(type('2^5=(').typed).toEqual(['('])
    // One below zero has its parentheses, and a minus as it is written everywhere.
    expect(answer('3−5=')).toBe('−2')
    expect(drawn('3−5=^2')).toBe('(−2){2}')
    expect(answer('3−5=^2=')).toBe('4')
    expect(spoken(type('3−5=^2').typed)).toBe('minus 2 to the power of 2')
  })
  it('steps back one key at a time, and first from the answer', () => {
    expect(type('12×3⌫').typed).toEqual(['12', '×'])
    expect(type('12×3⌫⌫⌫').typed).toEqual(['1'])
    expect(type('12×3=⌫')).toEqual({ ...CLEAR, typed: ['12', '×', '3'] })
    expect(type('⌫⌫')).toEqual(CLEAR)
    expect(type('12×C')).toEqual(CLEAR)
    // An answer that was gone on from is one thing, and nothing is added to its digits.
    expect(type('1÷3=×⌫⌫')).toEqual(CLEAR)
    expect(type('1÷3=×⌫5')).toEqual({ ...CLEAR, typed: ['5'] })
  })
  it('takes no second point, no second sign, and no number that wouldn’t fit', () => {
    expect(type('1.2.5').typed).toEqual(['1.25'])
    expect(type('5+×3').typed).toEqual(['5', '×', '3'])
    expect(type('007').typed).toEqual(['7'])
    expect(type('1234567899').typed).toEqual(['12345678'])
    expect(type('1+'.repeat(20)).typed.length).toBeLessThanOrEqual(17)
  })
  it('writes the exponent raised, all of it, and an empty place for one that is still to come', () => {
    expect(drawn('10×2^')).toBe('10×2{□}')
    expect(drawn('10×2^8')).toBe('10×2{8}')
    expect(drawn('1.1^(')).toBe('1.1{(□}')
    expect(drawn('1.1^(2×4')).toBe('1.1{(2×4}')
    expect(drawn('1.1^(2×4)×100')).toBe('1.1{(2×4)}×100')
    expect(drawn('(2+1)^2')).toBe('(2+1){2}')
    expect(spoken(type('10×2^8').typed)).toBe('10 times 2 to the power of 8')
  })
  it('gives an exponent no exponent of its own: 2 to the 3 to the 2 would read as 2 to the 32', () => {
    for (const t of ['2^3', '2^(3', '2^(3)', '2^3×'])
      expect(type(`${t}^`).typed).toEqual(type(t).typed)
    // And the number that was meant for it doesn't join the one before it, nor does it start another.
    for (const k of ['2', '2^2', '.5', '(2'])
      expect(type(`2^3^${k}`).typed, k).toEqual(['2', '^', '3'])
    expect(answer('2^3^2=')).toBe('8')
    expect(type('1.1^(2×4)^2').typed).toEqual(type('1.1^(2×4)').typed)
    // Any other key goes on as ever, and then so do the digits.
    expect(answer('2^3^2×5=')).toBe('40')
    expect(answer('2^(3^2)×5=')).toBe('40')
    expect(answer('2^3^2⌫4=')).toBe('16')
    expect(type('2^3^C2').typed).toEqual(['2'])
    // A sign that can't go there bars nothing.
    expect(type('(×2').typed).toEqual(['(', '2'])
  })
  it('knows a key that was refused from one that did something', () => {
    const last = (keys: string, k: CalcKey): boolean => {
      const c = type(keys)
      return refused(c, press(c, k), k)
    }
    for (const [keys, k] of [
      ['2^3', '^'],
      ['2^3^', '2'],
      ['2^3^', '^'],
      ['1.2', '.'],
      ['', '×'],
      ['5', ')'],
      ['', '='],
    ] as const)
      expect(last(keys, k), `${keys} ${k}`).toBe(true)
    for (const [keys, k] of [
      ['2^3^', '⌫'],
      ['2^3^', '×'],
      ['2^3^', '='],
      ['', '⌫'],
      ['', 'C'],
      ['2^', '3'],
    ] as const)
      expect(last(keys, k), `${keys} ${k}`).toBe(false)
  })
  it('has every row as wide as the others', () => {
    for (const row of KEYS) expect(row.reduce((w, k) => w + (WIDE.includes(k) ? 2 : 1), 0)).toBe(6)
  })
})

describe('against exact arithmetic (§5)', () => {
  it('says what a thousand random sums come to, digit for digit', () => {
    const random = seededRandom(2801)
    const pick = <T>(all: readonly T[]): T => all[Math.floor(random() * all.length)] ?? all[0]!
    const number = (): string => {
      const digits = 1 + Math.floor(random() * 4)
      const v = String(Math.floor(random() * 10 ** digits))
      return random() < 0.4 ? `${v}.${String(1 + Math.floor(random() * 99)).padStart(2, '0')}` : v
    }
    type Made = readonly [keys: string, value: Exact]
    const tight = '×÷'
    const make = (deep: number): Made => {
      const kind = random()
      if (deep === 0 || kind < 0.2) {
        const v = number()
        return [v, exact(v)]
      }
      if (kind < 0.4) {
        const [base, times] = [number(), Math.floor(random() * 13)]
        let v: Exact = [1n, 1n]
        for (let i = 0; i < times; i++) v = DO['×']!(v, exact(base))
        return [`${base}^${String(times)}`, v]
      }
      const sign = pick(['+', '−', '×', '÷'])
      const [a, b] = [make(deep - 1), make(deep - 1)]
      if (sign === '÷' && b[1][0] === 0n) return a
      // Always in parentheses where there is any sign within.
      const its = ([keys]: Made): string => (/[+−×÷]/.test(keys) ? `(${keys})` : keys)
      return [its(a) + sign + its(b), DO[sign]!(a[1], b[1])]
    }
    let many = 0
    while (many < 1000) {
      const [keys, value] = make(2)
      if (type(keys).typed.length > 15) continue
      many++
      expect(answer(`${keys}=`), keys).toBe(said(value))
    }
    // And without parentheses, by the usual order.
    for (let i = 0; i < 300; i++) {
      const parts = Array.from({ length: 4 }, number)
      const signs = [0, 1, 2].map(() => pick(['+', '−', '×', '÷']))
      if (parts.some((p, k) => signs[k - 1] === '÷' && Number(p) === 0)) continue
      const terms: Exact[] = [exact(parts[0]!)]
      const between: string[] = []
      signs.forEach((s, k) => {
        const next = exact(parts[k + 1]!)
        if (tight.includes(s)) terms.push(DO[s]!(terms.pop()!, next))
        else {
          between.push(s)
          terms.push(next)
        }
      })
      const value = terms.reduce((v, t, k) => DO[between[k - 1]!]!(v, t))
      const keys = parts.map((p, k) => p + (signs[k] ?? '')).join('')
      expect(answer(`${keys}=`), keys).toBe(said(value))
    }
  })
  it('HS-21: a rule typed as it is written comes to its true number, on every board of the Timber Lab', () => {
    let many = 0
    for (const level of LEVELS)
      for (const round of TIMBERS.pool(level))
        for (const b of round.boards) {
          const { start, by, power } = ruleOf(b, round.day)
          if (by === null || !power) continue
          const raised = power.pieces
            .filter((p) => p.is !== 'unit')
            .map((p) => (p.text === '/' ? '÷' : p.text.replace(',', '')))
            .join('')
          const keys = `${start}×${by}^${power.parens ? `(${raised})` : raised}=`
          const { least } = countOn(b, round.day)
          if (b.beam) {
            // No fraction says it. Its days over years, typed as if they were the same, still come within a hundredth of it.
            const { out } = type(keys)
            const came = out === null ? 0 : Number(answerText(out).slice(2))
            expect(Math.abs(came - b.start)).toBeLessThan(b.start / 100)
          } else expect(answer(keys), keys).toBe(said([least.over, least.under]))
          many++
        }
    expect(many).toBeGreaterThan(1500)
  })
  it('and on both cards of the Rumor Mill, on every day', () => {
    for (const level of LEVELS)
      for (const job of RUMORS.pool(level)) {
        if (level === 3) continue
        const days =
          job.kind === 'send'
            ? job.events.map((e) => e.day)
            : Array.from({ length: job.last }, (_, i) => i + 1)
        for (const card of [0, 1] as const)
          for (const day of days) {
            const keys = ruleOfWay(job.ways[card])
              .slice(1)
              .map(
                (p) => (p.up ? '^' : '') + p.text.replace('days', String(day)).replaceAll(',', ''),
              )
              .join('')
            expect(answer(`${keys}=`), keys).toBe(people(job, card, day).toLocaleString('en-US'))
          }
      }
  })
  it('is heard as it is read', () => {
    const heard = (keys: string): string => {
      const { out } = type(keys)
      return out === null ? '' : answerSaid(out)
    }
    expect(heard('3−5=')).toBe('minus 2')
    expect(heard('1÷3=')).toBe('about 0.33333333')
  })
})
