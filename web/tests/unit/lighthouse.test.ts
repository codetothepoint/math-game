// specs/stalls/w04-lighthouse.md §3, §4 and §6: the rounds, what a flash finds, and every word about it.
import { describe, expect, it } from 'vitest'
import { spoken } from '../../src/stalls/shop/board.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { freshShop, nextPlay } from '../../src/stalls/shop/state.ts'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import {
  apart,
  BUOYS,
  countsFor,
  finds,
  FULL,
  KINDS,
  onDial,
  PARTS_2,
  read,
  ROUNDS,
  START,
  turnTo,
  type Call,
  type Job,
} from '../../src/stalls/lighthouse/rounds.ts'
import {
  callOf,
  comesTo,
  footOf,
  foundLine,
  LESSONS,
  missLine,
  saidOf,
} from '../../src/stalls/lighthouse/words.ts'
import { jobOf } from '../lighthouse-hands.ts'

const all = (level: (typeof LEVELS)[number]): readonly Job[] => ROUNDS.pool(level)
const pairs = (j: Job): readonly (readonly [Call, Call])[] => [
  [j.calls[0], j.calls[1]],
  [j.calls[1], j.calls[2]],
  [j.calls[0], j.calls[2]],
]
const said = (j: Job): string[] => j.calls.map((c) => (c.back ? '-' : '') + saidOf(c))

describe('the rounds (§4)', () => {
  it('LH-20: has more than ten at every level, and begins with the spec’s own', () => {
    for (const level of LEVELS) expect(all(level).length, String(level)).toBeGreaterThan(10)
    expect(said(jobOf(1))).toEqual(['1/4 turn', '1/2 turn', '3/4 turn'])
    expect(said(jobOf(2))).toEqual(['90°', '1/3 turn', '1/8 turn'])
    expect(said(jobOf(3))).toEqual(['30°', '120°', '300°'])
    expect(said(jobOf(4))).toEqual(['40°', '130°', '250°'])
    expect(said(jobOf(5))).toEqual(['90°', '170°', '-50°'])
    expect(jobOf(5).from).toBe(30)
  })
  it('every boat is where it says it is, in whole degrees, and the lamp can be turned there', () => {
    for (const level of LEVELS)
      for (const j of all(level)) {
        expect([j.beam, j.marks]).toEqual(level < 4 ? [40, 30] : [20, 10])
        for (const c of j.calls) {
          if (c.part) expect(c.turn * c.part[1]).toBe(c.part[0] * FULL)
          expect(c.turn % 5).toBe(0)
          expect(c.at).toBe(onDial(j.from + (c.back ? -c.turn : c.turn)))
          expect(finds(j, c, c.back ? -c.turn : c.turn)).toBe(true)
        }
        // LH-12.
        expect(new Set(j.calls.map((c) => c.who)).size).toBe(3)
      }
    const crews = new Set(LEVELS.flatMap((l) => all(l).flatMap((j) => j.calls.map((c) => c.who))))
    expect(crews.size).toBe(KINDS.length)
  })
  it('LH-15: level 1 has quarters, and a whole turn only as the last boat of some', () => {
    const whole = all(1).filter((j) => said(j).includes('whole turn'))
    expect(whole.length).toBeGreaterThan(0)
    expect(whole.length).toBeLessThanOrEqual(all(1).length / 2)
    for (const j of whole) {
      expect(said(j).indexOf('whole turn')).toBe(2)
      expect(j.calls[2].at).toBe(0)
      expect(callOf(j, j.calls[2])).toEqual(['I’m lost. Make a', 'whole turn', 'from the pier'])
    }
    for (const j of all(1))
      for (const s of said(j)) expect(s).toMatch(/^(1\/4|1\/2|3\/4|whole) turn$/)
    for (const level of [2, 3, 4, 5] as const)
      for (const j of all(level)) for (const c of j.calls) expect(c.turn).toBeLessThan(FULL)
  })
  it('LH-15, LH-20: no round has the same call twice', () => {
    for (const level of LEVELS)
      for (const j of all(level)) expect(new Set(said(j)).size, j.id).toBe(3)
  })
  it('LH-16: level 2 has two parts and one in degrees, never near each other', () => {
    for (const j of all(2)) {
      expect(j.calls.filter((c) => c.part).length).toBe(2)
      for (const c of j.calls)
        if (c.part) expect(PARTS_2).toContain(c.part.join('/'))
        else expect([45, 90, 180, 270]).toContain(c.turn)
      for (const [a, b] of pairs(j)) expect(apart(a.at, b.at)).toBeGreaterThanOrEqual(30)
    }
  })
  it('LH-17, LH-18: levels 3 and 4 are in thirties and in tens', () => {
    for (const j of all(3)) {
      for (const c of j.calls) expect([c.part, c.turn % 30]).toEqual([null, 0])
      expect(j.calls.filter((c) => c.turn % 90 === 0).length).toBeLessThanOrEqual(1)
      for (const [a, b] of pairs(j)) expect(apart(a.at, b.at)).toBeGreaterThanOrEqual(60)
    }
    for (const j of all(4)) {
      for (const c of j.calls) {
        expect(c.turn % 10).toBe(0)
        expect(c.turn % 30).not.toBe(0)
        expect(c.turn).toBeGreaterThanOrEqual(20)
        expect(c.turn).toBeLessThanOrEqual(340)
      }
      for (const [a, b] of pairs(j)) expect(apart(a.at, b.at)).toBeGreaterThanOrEqual(50)
    }
  })
  it('LH-19: level 5 starts at the buoy, some go back, and a slip finds nobody', () => {
    expect(new Set(all(5).map((j) => j.from)).size).toBe(BUOYS.length)
    for (const j of all(5)) {
      for (const q of [0, 90, 180, 270]) expect(apart(j.from, q)).toBeGreaterThanOrEqual(30)
      const back = j.calls.filter((c) => c.back).length
      expect(back === 1 || back === 2).toBe(true)
      for (const c of j.calls) {
        expect(c.turn).toBeGreaterThanOrEqual(30)
        expect(c.turn).toBeLessThanOrEqual(170)
        // Counted from the pier, the way it says or on, or from the buoy the wrong way.
        for (const slip of [c.turn, c.back ? -c.turn : c.turn])
          expect(finds({ ...j, from: 0 }, c, slip)).toBe(false)
        expect(finds(j, c, c.back ? c.turn : -c.turn)).toBe(false)
        expect(callOf(j, c)[0]).toBe(c.back ? 'I’m lost. Turn back' : 'I’m lost. Turn')
        expect(callOf(j, c)[2]).toBe('from the red buoy')
      }
      for (const [a, b] of pairs(j)) expect(apart(a.at, b.at)).toBeGreaterThanOrEqual(40)
    }
  })
  it('LH-20: the next round never begins with the same call, and differs in who is there', () => {
    const random = seededRandom(5)
    for (const level of LEVELS) {
      let state = { ...freshShop(), level, met: LEVELS, lastId: ROUNDS.fixed[level] }
      for (let i = 0; i < 60; i++) {
        const was = jobOf(level, state.lastId)
        const next = jobOf(level, nextPlay(state, ROUNDS, random).id)
        expect(saidOf(next.calls[0]) + String(next.calls[0].back)).not.toBe(
          saidOf(was.calls[0]) + String(was.calls[0].back),
        )
        const crew = was.calls.map((c) => c.who)
        expect(next.calls.filter((c) => crew.includes(c.who)).length).toBeLessThanOrEqual(1)
        state = { ...state, lastId: next.id }
      }
    }
  })
})

describe('a flash (LH-07 to LH-11)', () => {
  it('LH-09: finds the boat as far as the edge of the beam, and not a step further, whichever way round', () => {
    for (const level of LEVELS) {
      const j = jobOf(level)
      for (const c of j.calls) {
        const to = c.back ? -c.turn : c.turn
        const half = j.beam / 2
        for (const by of [-half, 0, half]) expect(finds(j, c, to + by)).toBe(true)
        for (const by of [-half - 5, half + 5]) expect(finds(j, c, to + by)).toBe(false)
        expect(finds(j, c, to - FULL)).toBe(true)
      }
    }
    const whole = all(1).find((j) => j.calls[2].at === 0)
    expect(whole && finds(whole, whole.calls[2], FULL)).toBe(true)
  })
  it('LH-03: turns are counted on from the pier, and all the way round is a full turn', () => {
    const j = jobOf(1)
    expect(turnTo(j, 0, 92)).toBe(90)
    expect(turnTo(j, 350, 1)).toBe(FULL)
    expect(turnTo(j, 5, 1)).toBe(0)
    expect(turnTo(j, FULL, 5)).toBe(5)
    expect(turnTo(j, 0, -10)).toBe(350)
    const b = jobOf(5) // from 30
    expect(turnTo(b, 0, 120)).toBe(90)
    expect(turnTo(b, 0, -20)).toBe(-50)
    expect(turnTo(b, -50, 30)).toBe(0)
    expect(turnTo(b, 170, 220)).toBe(190)
    expect(turnTo(b, 350, 50)).toBe(20)
    expect(turnTo(b, -350, 10)).toBe(-20)
  })
  it('LH-11: one miss at most is right, three are a miss, and two are neither', () => {
    expect([0, 1, 2, 3, 9].map((missed) => countsFor({ ...START, missed }))).toEqual([
      'right',
      'right',
      'nothing',
      'miss',
      'miss',
    ])
  })
  it('LH-07, LH-21: what Hasan says is true of every miss there can be', () => {
    for (const level of LEVELS)
      for (const j of all(level).slice(0, 24))
        for (const c of j.calls)
          for (let t = j.from ? 5 - FULL : 5; t <= FULL - (j.from ? 5 : 0); t += 5) {
            if (t === 0 || finds(j, c, t)) continue
            const line = missLine(j, c, t)
            const far = Math.abs(t)
            expect(line).toMatch(
              c === j.calls[0] ? /^Nobody here\. You / : /^No lost boat here\. You /,
            )
            expect(line).not.toMatch(/!|wrong/)
            // It never says how far would be right.
            if (far !== c.turn) {
              expect(line).not.toContain(` ${String(c.turn)}°`)
              expect(line).not.toContain(` ${saidOf(c)}`)
            }
            if (j.from && t < 0 !== c.back) {
              expect(line).toMatch(
                c.back
                  ? /here\. You turned \d+° from the red buoy\. This boat says turn back\.$/
                  : /here\. You turned back \d+° from the red buoy\. This boat doesn’t say back\.$/,
              )
              expect(line).toContain(` ${String(far)}° `)
              continue
            }
            expect(line.includes('farther')).toBe(far < c.turn)
            expect(line.includes('too far')).toBe(far > c.turn)
            const lot = Math.abs(far - c.turn) > 45
            expect(/a lot farther|much too far/.test(line)).toBe(lot)
            expect(/a little farther|a little too far/.test(line)).toBe(!lot)
            const part = /a (\d)\/(\d+) turn|a (whole) turn/.exec(line)
            if (part) expect(part[3] ? FULL : (Number(part[1]) * FULL) / Number(part[2])).toBe(far)
            else
              expect(line).toContain(
                `You turned ${c.back ? 'back ' : ''}${String(far)}°${j.from ? ' from the red buoy' : ''}.`,
              )
            if (!c.part) expect(part).toBeNull()
          }
    const j = jobOf(1)
    expect(missLine(j, j.calls[0], 60)).toBe('Nobody here. You turned 60°. Turn a little farther.')
    expect(missLine(j, j.calls[0], 180)).toBe(
      'Nobody here. You made a 1/2 turn. That’s much too far.',
    )
  })
  it('SH-50: what is kept is read back only where this round can have it', () => {
    const j = jobOf(3)
    const ok = { found: 1, turned: 90, looked: [90], missed: 1 }
    expect(read(ok, j)).toEqual(ok)
    for (const bad of [
      null,
      7,
      {},
      { ...ok, found: 3 },
      { ...ok, turned: 92 },
      { ...ok, turned: -30 },
      { ...ok, turned: 365 },
      { ...ok, looked: [360] },
      { ...ok, looked: 'x' },
      { ...ok, missed: 0 },
    ])
      expect(read(bad, j)).toBeNull()
    expect(read({ ...ok, turned: -30 }, jobOf(5))).not.toBeNull()
  })
})

describe('words (§3, §6)', () => {
  const value = (s: string): number => {
    const t = s.replaceAll('°', '').replaceAll('×', '*').replaceAll('÷', '/').replaceAll('−', '-')
    const [, a = 0, op = '', b = 0] = /^(\d+) ([*/+-]) (\d+)$/.exec(t.trim()) ?? []
    const [x, y] = [Number(a), Number(b)]
    return { '*': x * y, '/': x / y, '+': x + y, '-': x - y }[op] ?? NaN
  }
  it('LH-13: the math beside each small dial is right, and comes to where the boat was', () => {
    for (const level of LEVELS)
      for (const j of all(level))
        for (const c of j.calls) {
          const s = comesTo(j, c)
          if (level === 1) expect(s).toBe(`= ${String(c.turn)}°`)
          else if (s.startsWith('= ')) {
            const [, n = 0, d = 1] = /^= (\d)\/(\d) turn$/.exec(s) ?? []
            expect((Number(n) * FULL) / Number(d)).toBe(c.turn)
          } else if (s.includes('past')) {
            const [, by] = /^goes (\d+)° past 0°$/.exec(s) ?? []
            expect(onDial(c.back ? -Number(by) : Number(by))).toBe(c.at)
            expect(Number(by)).toBeLessThan(c.turn)
          } else {
            const [left = '', right = ''] = s.split(' = ')
            expect(value(left), s).toBe(parseInt(right))
            expect(onDial(parseInt(right)), s).toBe(level === 5 ? c.at : onDial(c.turn))
          }
        }
    const [a, , b] = jobOf(5).calls
    expect(comesTo(jobOf(5), a)).toBe('30° + 90° = 120°')
    expect(comesTo(jobOf(5), b)).toBe('goes 20° past 0°')
    const three = all(2).flatMap((j) =>
      j.calls.filter((c) => c.part?.[0] === 3).map((c) => comesTo(j, c)),
    )
    expect(three[0]).toBe('3 × 45° = 135°')
  })
  it('LH-12: says who was found', () => {
    for (const who of KINDS) expect(foundLine(who)).toMatch(/^You found (a |sheep )[a-z ]+\.$/)
  })
  it('LH-30: no round has a fifth of a turn or 72°, which the lessons have', () => {
    expect(JSON.stringify(LESSONS)).toMatch(/72°/)
    for (const level of LEVELS)
      for (const j of all(level))
        for (const c of j.calls) {
          expect(c.turn).not.toBe(72)
          expect(c.part?.[1]).not.toBe(5)
        }
  })
  it('LH-31: For real? names the round’s own number, as a lookout says it', () => {
    expect(spoken(footOf(jobOf(3)))).toBe('Your first boat says 30°. A lookout says: 0-3-0.')
    expect(spoken(footOf(jobOf(5)))).toBe(
      'One boat says 90° from the red buoy. A lookout says: 0-9-0.',
    )
    // A lookout counts one way only, so it is never a boat that says back.
    for (const j of all(5)) {
      const [, n = ''] = /^One boat says (\d+)° from the red buoy/.exec(spoken(footOf(j))) ?? []
      expect(
        j.calls.some((c) => !c.back && c.turn === Number(n)),
        j.id,
      ).toBe(true)
      expect(spoken(footOf(j))).toContain(`says: ${[...n.padStart(3, '0')].join('-')}.`)
    }
    expect(spoken(footOf(jobOf(1)))).toBe(
      'Your first boat says 1/4 turn. How many degrees would a lookout say?',
    )
  })
})
