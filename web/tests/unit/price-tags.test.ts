// specs/stalls/w04-price-tags.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import * as part from '../../src/stalls/price-tags/open.ts'
import { GOODS } from '../../src/stalls/price-tags/goods.ts'
import { cents, filled, judge, ROUNDS, says, type Tag } from '../../src/stalls/price-tags/rounds.ts'
import { TAGS } from '../../src/stalls/price-tags/view.ts'
import * as words from '../../src/stalls/price-tags/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { kept, open, run, setUp, tidy, WINDOWS } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { NAME, RESULT } = words
/** The tag that is right for so many hundredths of a dollar. */
const tagFor = (n: number, dollars: boolean, places: number): Tag => [
  dollars ? Math.floor(n / 100) : null,
  Math.floor((n % 100) / 10),
  places === 2 ? n % 10 : null,
]

describe('the shelves (PT §4)', () => {
  it('PT-15, PT-23: every tag can be stamped right, no two things alike, and none as a lesson has it', () => {
    for (const level of LEVELS) {
      const pool = ROUNDS.pool(level)
      expect(pool.length).toBeGreaterThan(40)
      for (const s of pool) {
        const worth = s.things.map(cents)
        const tags = worth.map((n) => tagFor(n, s.dollars, s.places))
        const bad = [
          s.things.length !== (level < 3 ? 2 : 3),
          new Set(worth).size !== worth.length,
          worth.some((n) => [149, 49, 40, 2].includes(n) || n >= 300 || n <= 0),
          tags.some((t, i) => says(t) !== worth[i] || !filled(s, t)),
          !s.dollars && worth.some((n) => n >= 100),
          level === 1 && worth.some((n) => n % 10 !== 0),
          level > 1 && !worth.some((n) => n % 100 < 10 || n % 10 === 0),
          level === 2 && s.things.filter((w) => w.as === 'coins' && w.dimes === 0).length !== 1,
          level === 4 && worth.some((n) => n < 100),
          level === 5 && new Set(s.things.map((w) => w.as)).size !== 3,
        ]
        expect(bad.indexOf(true), `${String(level)}: ${s.id}`).toBe(-1)
      }
    }
  })

  it('PT-03: 0.3 and 0.30 are the same price, and 7 pennies are not 0.7', () => {
    const three = { as: 'part', whole: 0, n: 3, d: 10 } as const
    expect(judge(three, [null, 3, null])).toBe('right')
    expect(judge(three, [null, 3, 0])).toBe('right')
    expect(judge(three, [null, 0, 3])).toBe('low')
    const seven = { as: 'coins', dimes: 0, pennies: 7 } as const
    expect(judge(seven, [null, 7, null])).toBe('high')
    expect(judge(seven, [null, 0, 7])).toBe('right')
  })
})

describe('the tags', () => {
  const LEVEL3 = '45/100|7/100|3/10'
  const art = (g: ReturnType<typeof open>): string =>
    g.root.getElementById('art')?.textContent ?? ''
  const blank = [null, null, null]

  for (const [shape, window] of Object.entries(WINDOWS))
    it(`PT-02: digits go on by taps and drags, move, and come off again (${shape})`, () => {
      const g = open(part, { window, kept: kept(3, LEVEL3) })
      const places = () => g.all(/^Price of/)
      expect(places()).toHaveLength(6)
      const stamp = (d: number) => g.key(NAME.stamp(d)).middle
      g.tap(stamp(4)) // onto the framed place, the first
      expect(g.work()).toEqual([[null, 4, null], blank, blank])
      g.tap(stamp(5))
      g.tap(stamp(7)) // the frame has gone on to the second tag
      expect(g.work()).toEqual([[null, 4, 5], [null, 7, null], blank])
      run(1)
      const [, , first, second] = places().map((k) => k.middle)
      g.drag(first!, second!) // 7 belongs one place over
      expect(g.work()).toEqual([[null, 4, 5], [null, null, 7], blank])
      g.drag(stamp(0), first!)
      expect(g.work()).toEqual([[null, 4, 5], [null, 0, 7], blank])
      g.drag(stamp(9), second!) // over what is there
      expect(g.work()).toEqual([[null, 4, 5], [null, 0, 9], blank])
      g.drag(second!, [second![0], second![1] - 62]) // off the tag
      expect(g.work()).toEqual([[null, 4, 5], [null, 0, null], blank])
      g.tap(first!)
      g.tap(first!) // framed, and tapped again: rubbed out
      expect(g.work()).toEqual([[null, 4, 5], blank, blank])
      g.drag(stamp(3), [stamp(3)[0], stamp(3)[1] + 25]) // let go outside: nothing
      expect(g.work()).toEqual([[null, 4, 5], blank, blank])
    })

  it('PT-03: is ready when only second places are blank', () => {
    const g = open(part, { kept: kept(4, '1 25/100|1 5/100|2 3/10') })
    const submit = () => g.key('Submit').node.disabled
    for (const d of [1, 2, 5, 1, 0, 5, 2]) g.press(NAME.stamp(d))
    expect(submit()).toBe(true)
    g.press(NAME.stamp(3))
    expect(submit()).toBe(false)
    g.press('Submit')
    run(14)
    expect(g.line()).toBe(RESULT.right)
  })

  it('PT-01: says what everything is worth, and what the tags say, to a screen reader', () => {
    const g = open(part, {
      kept: kept(5, '2d13p|12/10|5/10+6/100', { work: [[0, 3, 3], blank, blank] }),
    })
    const said = g.said()
    expect(said).toMatch(
      /^Stamp the right price on every tag\. The .+ is worth 2 dimes and 13 pennies\./,
    )
    expect(said).toContain('is worth 12 tenths of a dollar.')
    expect(said).toContain('is worth 5 tenths and 6 hundredths of a dollar.')
    expect(said).toMatch(/: \$0\.33\.$/)
    expect(
      g
        .labels()
        .some((l) => l.endsWith('worth 12 tenths of a dollar, dollars: blank, next to stamp')),
    ).toBe(true)
  })

  it('PT-10: sells what is right, loses what is cheap and webs what is dear, and hangs all on the rail', () => {
    for (const [work, line, heard] of [
      [
        [
          [null, 4, 5],
          [null, 0, 7],
          [null, 3, null],
        ],
        RESULT.right,
        'Somebody buys',
      ],
      [
        [
          [null, 4, 5],
          [null, 0, 1],
          [null, 3, null],
        ],
        RESULT.low,
        'A crowd runs off with',
      ],
      [
        [
          [null, 4, 5],
          [null, 7, null],
          [null, 3, null],
        ],
        RESULT.high,
        'A spider spins a web on',
      ],
      [
        [
          [null, 5, 4],
          [null, 0, 7],
          [null, 0, 3],
        ],
        RESULT.both,
        'Somebody buys',
      ],
    ] as const) {
      const g = open(part, { kept: kept(3, LEVEL3, { work }) })
      expect(art(g)).toContain('Closed')
      g.press('Submit')
      expect(g.all(/^Stamp/).every((k) => k.node.disabled)).toBe(true)
      run(14)
      expect(g.line()).toBe(line)
      expect(g.said()).toContain(heard)
      expect(art(g)).toContain('Open')
      expect(art(g)).toContain(words.written(work[1], 2)) // on the rail
      expect(g.all(/^Stamp/)).toHaveLength(0) // the rail lies where they were
      g.press('Next')
      expect(g.all(/^Stamp/)).toHaveLength(10)
    }
  })

  it('PT-10: every miss has an arrow, however near', () => {
    const g = open(part, {
      kept: kept(5, '2d13p|12/10|5/10+6/100', {
        work: [
          [0, 2, 3],
          [1, 1, 9],
          [0, 5, 6],
        ],
      }),
    })
    g.press('Submit')
    run(14)
    expect(g.line()).toBe(RESULT.low)
    expect(g.root.getElementById('art')?.innerHTML.split('stroke="#c23b14"').length).toBe(5) // two arrows, each a line and a head
  })

  it('SH-31: worths can be read in every window, short ones too', () => {
    for (const window of [...Object.values(WINDOWS), [412, 780], [360, 640], [640, 360]] as const)
      for (const id of [ROUNDS.fixed[3], ROUNDS.fixed[4]]) {
        const g = open(part, { window, kept: kept(id === ROUNDS.fixed[3] ? 3 : 4, id) })
        const view = g.root.getElementById('art')?.getAttribute('viewBox')?.split(' ').map(Number)
        const dp = (view?.[2] ?? 1) / window[0]
        const sizes = [...(g.root.getElementById('art')?.querySelectorAll('text') ?? [])]
          .filter((t) => /^\d+$/.test(t.textContent))
          .map((t) => Number(t.getAttribute('font-size')) / dp)
        expect(Math.min(...sizes), `${String(window)} ${id}`).toBeGreaterThanOrEqual(12.9)
        g.game.stop()
      }
  })

  it('has plenty of things to sell, each with a name', () => {
    expect(GOODS.length).toBeGreaterThan(7)
    expect(new Set(GOODS.map((g) => g.name)).size).toBe(GOODS.length)
  })
})

keepsTheRules('price-tags', TAGS, words, (g) => {
  for (let i = 0; i < 9 && g.all(/: blank/).length > 0; i++) g.press(NAME.stamp(3))
})
