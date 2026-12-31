// specs/stalls/w04-clock-tower.md
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { CAST } from '../../src/places/cogsworth/cast.js'
import { OUT } from '../../src/stalls/clock-tower/face.ts'
import { DULL, teethPath } from '../../src/stalls/clock-tower/gear.ts'
import * as part from '../../src/stalls/clock-tower/open.ts'
import { PICTURES } from '../../src/stalls/clock-tower/real.ts'
import {
  APART,
  beforeTop,
  nextOf,
  NOT_FOR,
  onFace,
  partsAt,
  pileOf,
  quiet,
  rings,
  ringsAt,
  ROUNDS,
  verdict,
  type Cog,
  type Job,
  type Meet,
  type Nests,
  type Ring,
  type Rule,
} from '../../src/stalls/clock-tower/rounds.ts'
import { CLOCK } from '../../src/stalls/clock-tower/view.ts'
import * as words from '../../src/stalls/clock-tower/words.ts'
import { spoken } from '../../src/stalls/shop/board.ts'
import { LABEL } from '../../src/stalls/shop/shop.ts'
import { freshShop, nextPlay } from '../../src/stalls/shop/state.ts'
import { told } from '../../src/stalls/shop/story.ts'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { inkOf, kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { footOf, NAME, OPENING, OPENINGS, REAL, RESULT } = words
const L1 = '3+4'
const L2 = '4+6_13'
const L3 = '3x2'
const L4 = '3+4:23,28,35,43'
const L5 = '3+4&4+5'
type Work = { at: number; cog: number | null }
const work = (g: Stand): Work | null => g.work<Work>()
const layer = (g: Stand, name: string): Element =>
  g.root.querySelector(`#art > [data-part="${name}"]`)!
const text = (g: Stand, name: string): string => layer(g, name).textContent ?? ''
const numbers = (g: Stand, name: string): string[] =>
  [...layer(g, name).querySelectorAll('text')].map((t) => t.textContent ?? '')
const jobs = <J extends Job>(level: 1 | 2 | 3 | 4 | 5): readonly J[] =>
  ROUNDS.pool(level) as readonly J[]
const jobOf = <J extends Job>(level: 1 | 2 | 3 | 4 | 5, id: string): J => {
  const r = jobs<J>(level).find((j) => j.id === id)
  if (!r) throw new Error(`no round ${id}`)
  return r
}
const at = (level: number, id: string, made: object): string => kept(level, id, { work: made })
/** To the end of what Submit shows, at once: a test of its own checks that it is the same end. */
const settle = (g: Stand): void => {
  g.press('Submit')
  run(0.7)
  g.tap([460, 200])
  run(0.1)
}
/** Where a minute is on the face in the window: from the keys that turn the hand, which lie across its middle. */
function mark(g: Stand, minute: number, out = 0.86): readonly [number, number] {
  const [a, b] = [g.key(/back 5$/), g.key(/on 5$/)]
  const [x0, x1] = [a.middle[0], b.middle[0]]
  const y = a.middle[1]
  // Their middles are a radius and a half apart, but for a key that is wider than its place.
  const r = (x1 - x0) / 1.5
  const way = (minute / 60) * Math.PI * 2
  return [(x0 + x1) / 2 + Math.sin(way) * r * out, y - Math.cos(way) * r * out]
}
const axle = (g: Stand) => g.key(/^(Take off|The place for a gear)/).middle
const cogKey = (g: Stand, c: string) => g.key(new RegExp(`^Put on the .*${c}$`))

describe('the rounds (CL §4)', () => {
  it('counts round the face, and multiplies how far it is from the top', () => {
    expect([1, 60, 61, 62, 120, 121].map(onFace)).toEqual([1, 60, 1, 2, 60, 1])
    const add4: Cog = { by: 'add', n: 4 }
    expect(rings({ start: 3, cog: add4 }, 5)).toEqual([3, 7, 11, 15, 19])
    expect(rings({ start: 53, cog: add4 }, 4)).toEqual([53, 57, 1, 5])
    expect(rings({ start: 3, cog: { by: 'times', n: 2 } }, 5)).toEqual([3, 6, 12, 24, 48])
    expect(nextOf(40, { by: 'times', n: 2 })).toBe(20)
    expect(nextOf(60, { by: 'times', n: 3 })).toBe(60)
  })

  it('starts each level with the round the spec gives', () => {
    expect(ROUNDS.fixed).toEqual({ 1: L1, 2: L2, 3: L3, 4: L4, 5: L5 })
    expect(jobOf<Ring>(1, L1).want).toEqual([3, 7, 11, 15, 19])
    expect(jobOf<Ring>(2, L2)).toMatchObject({ want: [4, 10, 16, 22, 28], smudged: [1, 3] })
    expect(jobOf<Ring>(3, L3).want).toEqual([3, 6, 12, 24])
    expect(jobOf<Meet>(5, L5).at).toBe(19)
  })

  it('CL-15, CL-16: levels 1 and 2 keep every promise', () => {
    for (const level of [1, 2] as const)
      for (const j of jobs<Ring>(level)) {
        const d = j.cog.n
        const teeth = j.rack.map((c) => c.n)
        const bad = [
          j.want.length !== 5 || j.want.at(-1)! > 60,
          j.want.some((v, i) => i > 0 && v - j.want[i - 1]! !== d),
          j.start < 1 || j.start > 12 || d < 3 || d > 9 || j.cog.by !== 'add',
          level === 1 && j.start % 5 === 0 && d % 5 === 0,
          j.rack.length !== 4 || new Set(teeth).size !== 4 || j.rack.some((c) => c.by !== 'add'),
          !teeth.includes(d) || !(teeth.includes(d - 1) || teeth.includes(d + 1)),
          !teeth.includes(j.start),
          teeth.some((n) => n < 1 || n > 12),
          level === 1 && j.smudged.length > 0,
          level === 2 && (j.smudged.length !== 2 || j.smudged.includes(0)),
          level === 2 && 2 * d <= 12 && !teeth.includes(2 * d),
          // One missing number, with one on each side of it that can be read.
          level === 2 &&
            !j.smudged.some(
              (i) => i < 4 && !j.smudged.includes(i - 1) && !j.smudged.includes(i + 1),
            ),
        ]
        expect(bad.indexOf(true), j.id).toBe(-1)
      }
  })

  it('CL-16: in about half of level 2 no two that can be read are next to each other', () => {
    const all = jobs<Ring>(2)
    const apart = all.filter((j) => j.smudged.join('') === '13')
    expect(apart.length / all.length).toBeGreaterThan(0.35)
    expect(apart.length / all.length).toBeLessThan(0.65)
  })

  it('CL-17: at level 3 two numbers fit an adding cog and a multiplying one, and both are there', () => {
    const all = jobs<Ring>(3)
    expect(all.filter((j) => j.cog.by === 'times')).toHaveLength(all.length / 2)
    for (const j of all) {
      const [a, b] = j.want
      const fits = j.rack.filter((c) => nextOf(a!, c) === b)
      expect(fits.map((c) => c.by).sort(), j.id).toEqual(['add', 'times'])
      expect(j.want).toHaveLength(4)
      expect(j.want.at(-1)).toBeLessThanOrEqual(60)
      expect(j.rack).toHaveLength(4)
      expect(new Set(j.rack.map(words.label)).size).toBe(4)
      expect(j.rack.map(words.label)).toEqual(expect.arrayContaining(['×2', '×3']))
    }
  })

  it('every round can be solved with what it gives, in one way', () => {
    for (const level of [1, 2, 3] as const)
      for (const j of jobs<Ring>(level)) {
        const right = j.rack.filter(
          (cog) => partsAt(j, rings({ start: j.start, cog }, j.want.length)) < 0,
        )
        expect(right, j.id).toEqual([j.cog])
        // A minute either side of the start, no cog puts right.
        for (const start of [j.start - 1 || 60, j.start + 1])
          for (const cog of j.rack)
            expect(partsAt(j, rings({ start, cog }, j.want.length)), j.id).toBe(0)
      }
  })

  it('CL-18: one nest of the four is quiet, and each has room for a finger', () => {
    for (const j of jobs<Nests>(4)) {
      const still = j.nests.filter((n) => !ringsAt(j, n))
      const bad = [
        j.nests.length !== 4 || still.length !== 1,
        j.nests[quiet(j)] !== still[0],
        // Two rings further on than the third, at least.
        j.nests.some((n) => n < j.start + 4 * j.cog.n),
        j.nests.some((n, i) => i > 0 && n - j.nests[i - 1]! < APART),
        j.nests.at(-1)! > 52,
        j.cog.by !== 'add' || j.cog.n < 3 || j.cog.n > 8,
      ]
      expect(bad.indexOf(true), j.id).toBe(-1)
    }
    // Which of them it is can't be guessed.
    const where = new Set(jobs<Nests>(4).map(quiet))
    expect(where.size).toBe(4)
  })

  it('CL-19: both bells ring together by minute 40, and first there', () => {
    for (const j of jobs<Meet>(5)) {
      const [a, b] = j.bells
      const both = Array.from({ length: 60 }, (_, i) => i + 1).filter(
        (m) =>
          m >= a.start &&
          m >= b.start &&
          (m - a.start) % a.cog.n === 0 &&
          (m - b.start) % b.cog.n === 0,
      )
      expect(both[0], j.id).toBe(j.at)
      expect(j.at).toBeLessThanOrEqual(40)
      for (const r of j.bells) expect(j.at).toBeGreaterThan(r.start + 2 * r.cog.n)
      expect(a.cog.n).not.toBe(b.cog.n)
    }
    const j = jobOf<Meet>(5, L5)
    expect([18, 19, 20, 39, 3, 14].map((m) => verdict(j, m))).toEqual([
      'none',
      'both',
      'none',
      'before',
      'one',
      'one',
    ])
  })

  it('CL-23: no round has the lessons’ start and rule', () => {
    const lesson = (r: Rule): boolean =>
      r.start === 2 && words.label(r.cog) !== '+2' && ['+5', '×2'].includes(words.label(r.cog))
    for (const level of LEVELS)
      for (const j of ROUNDS.pool(level))
        expect((j.kind === 'meet' ? j.bells : [j]).some(lesson), j.id).toBe(false)
  })
})

describe('the clock (CL §2)', () => {
  for (const [shape, window] of Object.entries({ ...WINDOWS, low: [568, 320] as const }))
    it(`the hand is dragged round and tapped along, and cogs go on and off (${shape})`, () => {
      const g = open(part, { window, kept: kept(1, L1) })
      // CL-02: no number until it has been turned.
      expect(text(g, 'hands')).toBe('')
      expect(g.key('Submit').node.disabled).toBe(true)
      // CL-02: anywhere near the rim.
      g.tap(mark(g, 7))
      expect(work(g)).toEqual({ at: 7, cog: null })
      g.tap(mark(g, 33, 0.5))
      expect(work(g)?.at).toBe(33)
      g.drag(mark(g, 33), mark(g, 3))
      expect(work(g)?.at).toBe(3)
      run(0.4)
      expect(text(g, 'hands')).toBe('3')
      expect(g.key('Submit').node.disabled).toBe(true)
      // CL-03: a tap, another in its place, and off again.
      g.tap(cogKey(g, 'add 5').middle)
      expect(work(g)).toEqual({ at: 3, cog: 2 })
      expect(g.key('Submit').node.disabled).toBe(false)
      expect(numbers(g, 'axle')).toEqual(['+5'])
      g.tap(cogKey(g, 'add 3').middle)
      expect(numbers(g, 'axle')).toEqual(['+3'])
      g.tap(axle(g))
      expect(work(g)).toEqual({ at: 3, cog: null })
      expect(g.key('Submit').node.disabled).toBe(true)
      // By drags: onto the axle, and away from it.
      g.drag(cogKey(g, 'add 4').middle, axle(g))
      expect(work(g)).toEqual({ at: 3, cog: 1 })
      const home = cogKey(g, 'add 6').middle
      g.drag(axle(g), home)
      expect(work(g)).toEqual({ at: 3, cog: null })
      // Dropped where it doesn't go, it is back on the rack.
      g.drag(home, [window[0] - 8, window[1] - 6])
      expect(work(g)).toEqual({ at: 3, cog: null })
      expect(numbers(g, 'rack')).toContain('+6')
    })

  it('CL-05: with the hand back at 60 there is nothing to submit', () => {
    const g = open(part, { kept: at(1, L1, { at: 59, cog: 1 }) })
    expect(g.key('Submit').node.disabled).toBe(false)
    g.press(NAME.on(1))
    expect(work(g)?.at).toBe(60)
    expect(g.key('Submit').node.disabled).toBe(true)
    expect(text(g, 'hands')).toBe('')
    expect(numbers(g, 'board')).toEqual(['Start at', ',', 'add 4'])
    g.press(NAME.on(5))
    expect(work(g)?.at).toBe(5)
    g.press(NAME.back(1))
    g.press(NAME.back(5))
    expect(work(g)?.at).toBe(59)
  })

  it('CL-03: a cog has as many teeth as it says', () => {
    for (let n = 1; n <= 30; n++) {
      const d = teethPath(n, 70, 17)
      // From root to tip once for each tooth, and an arc over its top.
      const [ups, over] = [d.match(/L/g)?.length, d.match(/A70 70/g)?.length]
      expect([ups, over]).toEqual([n * 2, n])
      expect(d).not.toMatch(/NaN/)
    }
  })

  it('CL-03: the empty place says gear, inside its ring and clear of the axle, until there is one', () => {
    for (const window of [...Object.values(WINDOWS), [568, 320]] as const) {
      const g = open(part, { window, kept: kept(1, L1) })
      const it = inkOf(layer(g, 'axle')).find((t) => t.words === words.GEAR)!
      const units =
        Number(g.root.getElementById('art')!.getAttribute('viewBox')!.split(' ')[2]) / window[0]
      expect(it.size / units, String(window)).toBeGreaterThan(13)
      const [ring, hub] = [...layer(g, 'axle').querySelectorAll('ellipse')].map((e) =>
        ['cx', 'cy', 'rx'].map((a) => Number(e.getAttribute(a))),
      )
      const [cx, cy, r] = ring as [number, number, number]
      const [x, y, w, h] = it.spot
      for (const [px, py] of [
        [x, y + h],
        [x + w, y + h],
      ] as const)
        expect(Math.hypot(px - cx, py - cy), String(window)).toBeLessThan(r - 2)
      expect(y, String(window)).toBeGreaterThan(cy + hub![2]!)
      g.press(/^Put on the gear with 4 teeth/)
      expect(numbers(g, 'axle')).toEqual(['+4'])
      g.game.stop()
    }
  })

  it('CL-04: the board has the rule as it stands, and nothing says if it is right', () => {
    const g = open(part, { window: WINDOWS.wide, kept: kept(1, L1) })
    // What isn't known is a line to write on, and nothing that looks like a place to put something.
    const lines = (on: Stand): number =>
      layer(on, 'board').querySelectorAll('path[stroke="#a595ad"]').length
    expect(numbers(g, 'board')).toEqual(['Start at', ',', 'add'])
    expect(lines(g)).toBe(2)
    expect(layer(g, 'board').innerHTML).not.toContain('dasharray')
    g.tap(mark(g, 4))
    expect(numbers(g, 'board')).toEqual(['Start at 4,', 'add'])
    expect(lines(g)).toBe(1)
    g.press(/^Put on the gear with 6 teeth/)
    expect(text(g, 'board')).toBe('Start at 4, add 6')
    const wrong = numbers(g, 'card')
    g.tap(mark(g, 3))
    g.press(/^Put on the gear with 4 teeth/)
    // EW-02.
    expect(numbers(g, 'card')).toEqual(wrong)
    expect(numbers(g, 'card')).toEqual(['3', '7', '11', '15', '19'])
    expect(layer(g, 'marks').querySelectorAll('ellipse')).toHaveLength(0)
    const m = open(part, { kept: at(3, L3, { at: 3, cog: 2 }) })
    expect(text(m, 'board')).toBe('Start at 3, multiply by 2')
    // Where some of the cogs multiply, it doesn't say that this one adds.
    const n = open(part, { kept: kept(3, L3) })
    expect(numbers(n, 'board')).toEqual(['Start at', ','])
    expect(lines(n)).toBe(2)
  })

  it('CL-16: what is smudged can’t be read, and a screen reader isn’t told either', () => {
    const g = open(part, { kept: kept(2, L2) })
    expect(numbers(g, 'card')).toEqual(['4', '16', '28'])
    expect(g.said()).toContain(
      'It is to ring at 4, one that is smudged, 16, one that is smudged and 28.',
    )
    expect(g.said()).not.toMatch(/\b(10|22)\b/)
  })

  it('SH-33: the keys turn the hand and put cogs on, and say what is where', () => {
    const g = open(part, { kept: kept(1, L1) })
    expect(g.said()).toBe(
      `${OPENING}. It is to ring at 3, 7, 11, 15 and 19. The hand is at 60. On the rack are a gear with 3 teeth, add 3, a gear with 4 teeth, add 4, a gear with 5 teeth, add 5 and a gear with 6 teeth, add 6.`,
    )
    g.press(NAME.on(5))
    g.press(NAME.back(1))
    g.press(NAME.back(1))
    expect(g.said()).toBe('The hand is at 3.')
    g.press('Put on the gear with 4 teeth, add 4')
    expect(g.said()).toBe('Start at 3, add 4.')
    expect(work(g)).toEqual({ at: 3, cog: 1 })
    g.press('Take off the gear with 4 teeth, add 4')
    expect(g.said()).toBe('It is back on the rack.')
  })

  it('SH-31: no letters are too small to read while the player works', () => {
    for (const window of [...Object.values(WINDOWS), [568, 320], [360, 640]] as const)
      for (const level of LEVELS) {
        const g = open(part, { window, kept: kept(level, ROUNDS.fixed[level]) })
        const svg = g.root.getElementById('art')!
        const units = Number(svg.getAttribute('viewBox')?.split(' ')[2]) / window[0]
        for (const t of svg.querySelectorAll('text')) {
          // The little cogs beside a rule have it in words as well.
          if (t.textContent.startsWith('+')) continue
          expect(
            Number(t.getAttribute('font-size')) / units,
            `${String(window)} ${String(level)} ${t.textContent}`,
          ).toBeGreaterThan(12.9)
        }
        g.game.stop()
      }
  })

  it('CL-02: the hand has a grip, and an arrow each way until it is turned', () => {
    const arrows = (g: Stand): number =>
      layer(g, 'hands').querySelectorAll('path[stroke="#fff"]').length
    const grip = (g: Stand): boolean =>
      layer(g, 'hands').querySelector('g[transform^="rotate"] ellipse') !== null
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window, kept: kept(1, L1) })
      expect([arrows(g), grip(g)]).toEqual([2, true])
      g.drag(mark(g, 60, OUT.grip), mark(g, 9))
      run(0.5)
      expect(work(g)?.at).toBe(9)
      expect([arrows(g), grip(g)]).toEqual([0, true])
      g.press(/^Put on the gear with 4/)
      g.press('Submit')
      run(0.1)
      // It goes by itself now.
      expect(grip(g)).toBe(false)
      g.game.stop()
    }
  })

  it('SH-01: the first move ever shown is the hand, from 60 to the first minute', () => {
    const g = open(part, { window: WINDOWS.wide })
    expect(g.state()['unfinished']).toMatchObject({ id: L1 })
    const seen: number[] = []
    for (let i = 0; i < 20; i++) {
      run(0.2)
      const t = /translate\(([\d.]+) ([\d.]+)\)/.exec(g.root.getElementById('ghost')!.innerHTML)
      if (t) seen.push(Number(t[1]))
    }
    const [from, to] = [mark(g, 60, OUT.grip)[0], mark(g, 3, OUT.grip)[0]]
    expect(Math.min(...seen)).toBeCloseTo(from, -1)
    expect(Math.max(...seen)).toBeCloseTo(to, -1)
  })
})

describe('the result (CL §3)', () => {
  const played = (level: number, id: string, made: object, window = WINDOWS.wide) => {
    const g = open(part, { window, kept: at(level, id, made) })
    settle(g)
    return g
  }
  const who = (g: Stand): string => {
    const s = layer(g, 'folk').innerHTML
    // Her straw hat, his fur, and his night shirt.
    return [
      s.includes('#f7d777') && 'goose',
      s.includes('#a9713f') && 'bear',
      s.includes('#dfe9fb') && 'nightcap',
    ]
      .filter(Boolean)
      .join(' ')
  }

  it('as asked: the card’s row, what was done each time, and something nobody asked for', () => {
    const g = played(1, L1, { at: 3, cog: 1 })
    expect(g.line()).toBe(RESULT.right)
    expect(g.said()).toBe(
      `It rang at 3, 7, 11, 15 and 19. It was to ring at 3, 7, 11, 15 and 19. ${RESULT.right}`,
    )
    expect(numbers(g, 'card')).toEqual([
      ...['3', '7', '11', '15', '19'],
      ...['+4', '+4', '+4', '+4'],
      'They are all odd.',
    ])
    expect(who(g)).toBe('goose bear')
  })

  it('the first ring is off: both rows, that place ringed, and the bear in his nightcap', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(1, L1, { at: 4, cog: 1 }) })
    g.press('Submit')
    run(3)
    expect(who(g)).toBe('bear nightcap')
    run(9)
    expect(g.line()).toBe(RESULT.first)
    expect(who(g)).toBe('') // gone in again
    const all = numbers(g, 'card')
    for (const v of ['4', '8', '12', '16', '20', '+4']) expect(all).toContain(v)
    const ring = layer(g, 'card').querySelector('rect[stroke="#c23b14"]')!
    const x = (t: string): number =>
      Number(
        [...layer(g, 'card').querySelectorAll('text')]
          .find((e) => e.textContent === t)
          ?.getAttribute('x'),
      )
    const [left, wide] = ['x', 'width'].map((a) => Number(ring.getAttribute(a)))
    expect(Math.abs(left! + wide! / 2 - x('3'))).toBeLessThan(2)
  })

  it('PT-04: a later one is off: what was right has its tick, and the first that wasn’t its ring', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(3, L3, { at: 3, cog: 1 }) })
    g.press('Submit')
    run(1.6)
    const ticks = (): number => layer(g, 'card').querySelectorAll('ellipse[fill="#2f9e44"]').length
    expect(ticks()).toBe(1)
    run(10)
    expect(ticks()).toBe(2)
    expect(g.line()).toBe(RESULT.later)
    expect(who(g)).toBe('goose bear')
    const all = numbers(g, 'card')
    for (const v of ['9', '×2', '+3']) expect(all).toContain(v)
    expect(g.played).toEqual(expect.arrayContaining(['stone', 'cog', 'quack', 'boing']))
  })

  it('CL-10: after a miss each row has its name, clear of every number and sign, and after a right one neither', () => {
    for (const window of [...Object.values(WINDOWS), [568, 320]] as const)
      for (const [level, id, made] of [
        [1, L1, { at: 3, cog: 0 }],
        [1, L1, { at: 4, cog: 1 }],
        [2, L2, { at: 4, cog: 3 }],
        [3, L3, { at: 20, cog: 3 }],
        [3, L3, { at: 3, cog: 3 }],
      ] as const) {
        const g = open(part, { window, kept: at(level, id, made) })
        settle(g)
        const ink = inkOf(layer(g, 'card'))
        const boxes = [...layer(g, 'card').querySelectorAll('rect')]
          .slice(1)
          .map((r) => ['x', 'y', 'width', 'height'].map((a) => Number(r.getAttribute(a))))
        for (const name of Object.values(words.ROWS)) {
          const what = `${String(window)} ${id} ${name}`
          const it = ink.find((t) => t.words === name)!
          const [x, y, w, h] = it.spot
          const others = ink.filter((t) => t !== it).map((t) => t.spot as readonly number[])
          for (const o of [...others, ...boxes])
            if (o[2]! < 200)
              expect(
                o[0]! >= x + w || o[0]! + o[2]! <= x || o[1]! >= y + h || o[1]! + o[3]! <= y,
                what,
              ).toBe(true)
        }
        g.game.stop()
      }
    const g = played(1, L1, { at: 3, cog: 1 })
    for (const name of Object.values(words.ROWS)) expect(numbers(g, 'card')).not.toContain(name)
  })

  it('CL-16: the smudges are wiped away to be compared', () => {
    const g = played(2, L2, { at: 4, cog: 3 })
    expect(numbers(g, 'card')).toEqual(expect.arrayContaining(['10', '22', '+6', '+12', '52']))
  })

  it('CL-17: past 60 the hand goes on round, and the player’s row ends there', () => {
    for (const [level, id, made, rang, by, ends] of [
      [3, L3, { at: 3, cog: 3 }, ['3', '9', '27'], '×3', '21'],
      [3, L3, { at: 20, cog: 3 }, ['20', '60'], '×3', '60'],
      [1, L1, { at: 50, cog: 3 }, ['50', '56'], '+6', '14'],
      // With one ring before the top there is still what became of it.
      [1, L1, { at: 57, cog: 1 }, ['57'], '+4', '13'],
    ] as const) {
      const want = jobOf<Ring>(level, id).want.map(String)
      const g = played(level, id, made)
      const card = numbers(g, 'card')
      expect(card.slice(want.length, want.length + rang.length + 2)).toEqual([
        ...rang,
        ...words.PAST,
      ])
      // An arc from each of them to the next, and the last to where it went past the top.
      const own = by === '+4' ? want.length - 1 : 0
      expect(card.filter((t) => t === by)).toHaveLength(rang.length + own)
      const list =
        rang.length === 1 ? rang[0]! : `${rang.slice(0, -1).join(', ')} and ${rang.at(-1)!}`
      expect(g.said()).toContain(`It rang at ${list}, and then the hand went past 60. It was to`)
      expect(text(g, 'hands')).toBe(ends)
      g.game.stop()
    }
  })

  it('CL-17: every arc of the player’s row is true, and where the rows part is always in it', () => {
    for (const level of [1, 2, 3] as const)
      for (const j of jobs<Ring>(level))
        for (const cog of j.rack)
          for (let start = 1; start < 60; start++) {
            const all = rings({ start, cog }, j.want.length)
            const before = beforeTop({ start, cog }, all.length)
            const raw = (v: number): number => (cog.by === 'add' ? v + cog.n : v * cog.n)
            const row = all.slice(0, before)
            const bad = [
              row.some((v, i) => i > 0 && v !== raw(row[i - 1]!)),
              before < all.length && raw(row.at(-1)!) <= 60,
              partsAt(j, all) >= before,
            ]
            expect(bad.indexOf(true), `${j.id} ${String(start)} ${words.label(cog)}`).toBe(-1)
          }
  })

  it('CL-10: what it says of a right pattern is true, and is one of the spec’s kinds', () => {
    const kinds = new Set<string>()
    const check = (all: readonly number[], cog: Cog): void => {
      const s = words.about(all, cog)
      const odd = all.map((v) => v % 2 === 1)
      if (s === 'They are all odd.') expect(odd).not.toContain(false)
      else if (s === 'They are all even.') expect(odd).not.toContain(true)
      else if (s.startsWith('Each jump'))
        for (let i = 2; i < all.length; i++)
          expect(all[i]! - all[i - 1]!).toBeGreaterThan(all[i - 1]! - all[i - 2]!)
      else if (s.startsWith('The last'))
        expect(s).toBe(`The last digits go ${all.map((v) => v % 10).join(', ')}.`)
      else {
        expect(['Odd, even, odd, even.', 'Even, odd, even, odd.']).toContain(s)
        expect(odd[0]).toBe(s.startsWith('Odd'))
        odd.forEach((o, i) => {
          expect(o).toBe(odd[0] === (i % 2 === 0))
        })
      }
      kinds.add(s.startsWith('The last') ? 'digits' : s)
    }
    for (const level of [1, 2, 3] as const) for (const j of jobs<Ring>(level)) check(j.want, j.cog)
    expect(kinds.has('digits')).toBe(true)
    // So many last digits that nobody could take them in, it never lists.
    const digits = kinds.size
    for (const j of jobs<Nests>(4)) {
      const all = rings(j, Math.floor((j.nests.at(-1)! - j.start) / j.cog.n) + 1)
      check(all, j.cog)
      if (all.length > 6) expect(words.about(all, j.cog), j.id).not.toContain('digits')
    }
    expect(digits).toBe(6)
  })

  it('is over soon enough', () => {
    for (const [level, id, made] of [
      [1, L1, { at: 3, cog: 1 }],
      [1, L1, { at: 4, cog: 1 }],
      [2, L2, { at: 4, cog: 1 }],
      [4, L4, { at: 35, cog: null }],
      [5, L5, { at: 19, cog: null }],
      [5, L5, { at: 60, cog: null }],
    ] as const) {
      const g = open(part, { window: WINDOWS.wide, kept: at(level, id, made) })
      g.press('Submit')
      let t = 0
      for (; !g.labels().includes('Next') && t < 20; t += 0.1) run(0.1)
      expect(t, id).toBeGreaterThan(3)
      expect(t, id).toBeLessThan(8.8)
      g.game.stop()
    }
  }, 20_000)

  it('SH-04, SH-34: comes to the same end hurried, or with reduce motion on', () => {
    for (const [level, id, made] of [
      [1, L1, { at: 3, cog: 1 }],
      [1, L1, { at: 5, cog: 1 }],
      [3, L3, { at: 3, cog: 1 }],
      [4, L4, { at: 35, cog: null }],
      [5, L5, { at: 39, cog: null }],
    ] as const) {
      const end = (calm: boolean, hurried: boolean): string => {
        const g = open(part, { calm, window: WINDOWS.wide, kept: at(level, id, made) })
        g.press('Submit')
        if (hurried) {
          run(0.8)
          g.tap([460, 200])
        } else run(12)
        run(0.1)
        const out = [
          g.line(),
          ...['card', 'marks', 'hands', 'axle', 'board', 'house', 'rim'].map(
            (n) => layer(g, n).innerHTML,
          ),
        ].join('|')
        g.game.stop()
        return out
      }
      const slow = end(false, false)
      expect(end(false, true), id).toBe(slow)
      expect(end(true, false), id).toBe(slow)
    }
  }, 30_000)
})

describe('the owl’s nest (CL-18)', () => {
  const nest = (g: Stand, n: number) => g.key(`Nest at ${String(n)}`).middle
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`the owl is dragged to a nest and on to another, tapped there, and taken home (${shape})`, () => {
      const g = open(part, { window, kept: kept(4, L4) })
      expect(g.line()).toBe(OPENINGS.nests)
      expect(text(g, 'board')).toBe('Start at 3, add 4')
      expect(numbers(g, 'card')).toEqual(['3', '7', '11'])
      expect(layer(g, 'marks').querySelectorAll('ellipse')).toHaveLength(6)
      expect(g.key('Submit').node.disabled).toBe(true)
      g.tap(nest(g, 35))
      expect(work(g)?.at).toBe(35)
      const there = g.key('Take the owl out again').middle
      g.drag(there, nest(g, 23))
      expect(work(g)?.at).toBe(23)
      g.tap(g.key('Take the owl out again').middle)
      expect(work(g)?.at).toBe(0)
      expect(g.key('Submit').node.disabled).toBe(true)
      // Every nest is its own, however near the next one is.
      for (const n of [23, 28, 35, 43]) {
        g.tap(nest(g, n))
        expect(work(g)?.at).toBe(n)
      }
      // Let go of off the nests, it goes back to its perch.
      g.drag(g.key('Take the owl out again').middle, [window[0] / 2, window[1] * 0.45])
      expect(work(g)?.at).toBe(0)
      g.press('Nest at 28')
      expect(g.said()).toBe('The owl is in the nest at 28.')
      expect(g.key('Submit').node.disabled).toBe(false)
    })

  it('from its branch the owl is taken only while it is on it', () => {
    const g = open(part, { window: WINDOWS.wide, kept: kept(4, L4) })
    g.drag([760, 215], nest(g, 28))
    expect(work(g)?.at).toBe(28)
    g.drag([760, 215], [780, 175])
    expect(work(g)?.at).toBe(28)
    g.drag([760, 215], nest(g, 43))
    expect(work(g)?.at).toBe(28)
    g.tap([760, 215])
    expect(work(g)?.at).toBe(28)
    g.drag(g.key('Take the owl out again').middle, [780, 175])
    expect(work(g)?.at).toBe(0)
  })

  it('a quiet one: it sleeps, and every ring to the last nest is marked', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(4, L4, { at: 28, cog: null }) })
    settle(g)
    expect(g.line()).toBe(RESULT.quiet)
    expect(g.said()).toContain('it rang at 3, 7, 11, 15, 19, 23, 27, 31, 35, 39 and 43.')
    expect(numbers(g, 'card')).toEqual([
      ...['3', '7', '11', '15', '19', '23', '27', '31', '35', '39', '43'],
      'They are all odd.',
    ])
    // Its bell is beside them all, and over none.
    const bell = /translate\(([\d.]+) /.exec(
      layer(g, 'card').querySelector('g[transform*="scale"]')!.getAttribute('transform')!,
    )![1]
    const first = Math.min(
      ...[...layer(g, 'card').querySelectorAll('text')].map((t) => Number(t.getAttribute('x'))),
    )
    expect(Number(bell)).toBeLessThan(first - 25)
    expect(layer(g, 'marks').querySelectorAll('ellipse')).toHaveLength(22)
    expect(layer(g, 'rim').innerHTML).not.toContain('#f6b9a8')
    expect(g.played).not.toContain('flap')
  })

  it('where it rings: out of its feathers', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(4, L4, { at: 35, cog: null }) })
    settle(g)
    expect(g.line()).toBe(RESULT.shaken)
    expect(layer(g, 'rim').innerHTML).toContain('#f6b9a8') // its own pink skin
  })
})

describe('what is whose at level 4 (CL-18)', () => {
  const arrows = (g: Stand): number =>
    layer(g, 'rack').querySelectorAll('path[stroke="#fff"]').length
  const unknown = (g: Stand): number =>
    layer(g, 'rim').querySelectorAll('path[stroke="#fff0b8"]').length

  it('it is the owl that moves, and no nest has been tried: arrows, a shuffle and question marks', () => {
    const perch = (g: Stand): string => layer(g, 'rack').innerHTML
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window, kept: kept(4, L4) })
      expect(arrows(g)).toBe(2)
      expect(unknown(g)).toBe(4)
      const seen = new Set<string>()
      for (let t = 0; t < 4; t += 0.2) {
        run(0.2)
        seen.add(perch(g))
      }
      expect(seen.size).toBeGreaterThan(3)
      g.press('Nest at 28')
      run(0.5)
      expect([arrows(g), unknown(g)]).toEqual([0, 3])
      const still = perch(g)
      run(1.3)
      expect(perch(g)).toBe(still)
      settle(g)
      expect(unknown(g)).toBe(0)
      g.game.stop()
    }
    // With reduce motion on it sits still, and the arrow is there all the same.
    const g = open(part, { calm: true, window: WINDOWS.wide, kept: kept(4, L4) })
    const still = perch(g)
    run(4)
    expect(perch(g)).toBe(still)
    expect(arrows(g)).toBe(2)
  })

  it('its arrows are clear of every nest and at none, in any window, whatever the round', () => {
    // As few rounds as have a nest at every minute there can be one at.
    const seen = new Set<number>()
    const some = jobs<Nests>(4).filter((j) => {
      const fresh = j.nests.some((n) => !seen.has(n))
      for (const n of j.nests) seen.add(n)
      return fresh
    })
    expect(seen.size).toBeGreaterThan(35)
    for (const window of [...Object.values(WINDOWS), [568, 320]] as const)
      for (const j of some) {
        const g = open(part, { window, kept: kept(4, j.id) })
        const view = g.root.getElementById('art')!.getAttribute('viewBox')!.split(' ').map(Number)
        const k = window[0] / view[2]!
        const to = (x: number, y: number) => [(x - view[0]!) * k, (y - view[1]!) * k] as const
        const nests = g.all(/^Nest at/)
        const hit: string[] = []
        for (const el of layer(g, 'rack').querySelectorAll('path[stroke="#fff"]')) {
          const w = (Number(el.getAttribute('stroke-width')) / 2) * k
          const v = [...el.getAttribute('d')!.matchAll(/-?[\d.]+/g)].map(Number)
          const points = Array.from({ length: v.length / 2 }, (_, i) =>
            to(v[i * 2]!, v[i * 2 + 1]!),
          )
          // The way it points: from the bend of its curve to its end.
          const [bend, tip] = [points[1]!, points[2]!]
          const [dx, dy] = [tip[0] - bend[0], tip[1] - bend[1]]
          const far = Math.hypot(dx, dy)
          // Upright the nests are all over it, with the board between: there it only ends well before them.
          for (let s = 0; s < (window[0] < 500 ? 40 : 240); s += 6)
            points.push([tip[0] + (dx / far) * s, tip[1] + (dy / far) * s])
          for (const n of nests)
            if (
              points.some(
                ([x, y]) => x > n.x - w && x < n.x + n.w + w && y > n.y - w && y < n.y + n.h + w,
              )
            )
              hit.push(n.node.getAttribute('aria-label')!)
        }
        expect(hit, `${j.id} in ${String(window)}`).toEqual([])
        g.game.stop()
      }
  }, 30_000)

  it('the hand and the cog don’t look like something to take, until they run', () => {
    const g = open(part, { window: WINDOWS.wide, kept: kept(4, L4) })
    const both = (): boolean[] =>
      ['hands', 'axle'].map((n) => layer(g, n).innerHTML.includes(`fill="${DULL.body}"`))
    expect(both()).toEqual([true, true])
    expect(layer(g, 'hands').querySelector('g[transform^="rotate"] ellipse')).toBeNull()
    expect(layer(g, 'hands').querySelector('path[stroke="#fff"]')).toBeNull()
    g.press('Nest at 28')
    g.press('Submit')
    run(0.2)
    expect(both()).toEqual([false, false])
  })

  it('no nest’s own 48 px are in another’s, in any of the five windows, whatever the round', () => {
    // Every pair of nests that there can be, as near as they come.
    const pairs = new Map<string, Nests>()
    for (const j of jobs<Nests>(4))
      j.nests.forEach((n, i) => {
        const before = j.nests[i - 1]
        if (before !== undefined && n - before === APART)
          pairs.set(`${String(before)} ${String(n)}`, j)
      })
    expect(pairs.size).toBeGreaterThan(8)
    for (const window of Object.values(WINDOWS))
      for (const [pair, j] of pairs) {
        const g = open(part, { window, kept: kept(4, j.id) })
        const [a, b] = pair.split(' ').map((n) => g.key(`Nest at ${n}`).middle)
        const [dx, dy] = [Math.abs(a![0] - b![0]), Math.abs(a![1] - b![1])]
        expect(Math.max(dx, dy), `${pair} in ${String(window)}`).toBeGreaterThanOrEqual(48)
        g.game.stop()
      }
  }, 20_000)
})

describe('the rounds as they come (CL-25)', () => {
  it('a player who stays at a level never gets one of the last four again', () => {
    for (const level of LEVELS) {
      const random = seededRandom(40 + level)
      let state = { ...freshShop(), level, met: LEVELS }
      const got: string[] = [ROUNDS.fixed[level]]
      for (let i = 0; i < 400; i++) {
        state = { ...state, lastId: got.at(-1)! }
        got.push(nextPlay(state, ROUNDS, random).id)
      }
      got.forEach((id, i) => {
        expect(got.slice(Math.max(0, i - NOT_FOR + 1), i), `level ${String(level)}`).not.toContain(
          id,
        )
      })
      // And all of a small level's rounds do come.
      if (level === 3) expect(new Set(got).size).toBe(ROUNDS.pool(3).length)
    }
  })

  it('at level 3 which comes next can’t be told: adding and multiplying are as likely', () => {
    const all = jobs<Ring>(3)
    for (let pile = 0; pile < NOT_FOR; pile++) {
      const those = all.filter((_, i) => pileOf(3, i) === pile)
      expect(those.filter((j) => j.cog.by === 'times')).toHaveLength(those.length / 2)
    }
    // After another level's round, any of them.
    expect(ROUNDS.among!(3, 0, L1)).toBe(ROUNDS.pool(3))
  })
})

describe('the result card (CL-10)', () => {
  it('has numbers that are big in every window', () => {
    for (const [shape, least] of [
      ['wide', 32],
      ['square', 38],
      ['tablet', 38],
      ['tall', 28],
      ['small', 26],
    ] as const) {
      const window = WINDOWS[shape]
      const g = open(part, { window, kept: at(1, L1, { at: 4, cog: 3 }) })
      settle(g)
      const svg = g.root.getElementById('art')!
      const units = Number(svg.getAttribute('viewBox')?.split(' ')[2]) / window[0]
      const size = (words: string): number =>
        Number(
          [...layer(g, 'card').querySelectorAll('text')]
            .find((t) => t.textContent === words)
            ?.getAttribute('font-size'),
        ) / units
      for (const v of ['19', '28']) expect(size(v), `${shape} ${v}`).toBeGreaterThan(least)
      g.game.stop()
    }
  })
})

describe('two bells (CL-19)', () => {
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`the flag is tapped to a mark, dragged round the rim, and moved by keys (${shape})`, () => {
      const g = open(part, { window, kept: kept(5, L5) })
      expect(g.line()).toBe(OPENINGS.meet)
      expect(layer(g, 'marks').querySelectorAll('ellipse')).toHaveLength(12)
      expect(g.key('Submit').node.disabled).toBe(true)
      g.tap(mark(g, 24))
      expect(work(g)?.at).toBe(24)
      g.drag(mark(g, 24), mark(g, 40))
      expect(work(g)?.at).toBe(40)
      expect(g.said()).toBe('The flag is at 40.')
      g.press(NAME.flagBack(5))
      g.press(NAME.flagOn(1))
      expect(work(g)?.at).toBe(36)
      expect(text(g, 'hands')).toBe('36')
    })

  it('the flag is taken from its stand as well', () => {
    const g = open(part, { window: WINDOWS.wide, kept: kept(5, L5) })
    const flag = layer(g, 'rack').querySelector('g')!
    const [, x, y] = /translate\((\S+) (\S+)\)/.exec(flag.getAttribute('transform')!)!
    const [l, t, w] = g.root.getElementById('art')!.getAttribute('viewBox')!.split(' ').map(Number)
    const s = WINDOWS.wide[0] / w!
    g.drag([(Number(x) - l!) * s, (Number(y) - t! - 20) * s], mark(g, 19))
    expect(work(g)?.at).toBe(19)
  })

  it('says what happens at the minute with the flag', () => {
    for (const [flag, line, who] of [
      [19, RESULT.both, ['#f7d777', '#a9713f']],
      [39, RESULT.before, ['#f7d777', '#a9713f']],
      [11, RESULT.one, ['#f7d777']],
      [24, RESULT.one, ['#a9713f']],
      [20, RESULT.none, []],
    ] as const) {
      const g = open(part, { window: WINDOWS.wide, kept: at(5, L5, { at: flag, cog: null }) })
      settle(g)
      expect(g.line()).toBe(line)
      const folk = layer(g, 'folk').innerHTML
      if (line !== RESULT.none)
        for (const c of ['#f7d777', '#a9713f'])
          expect(folk.includes(c), `${String(flag)} ${c}`).toBe(
            (who as readonly string[]).includes(c),
          )
      expect(g.said()).toContain('Both bells first ring together at 19.')
      // Both rows of numbers, up to the shared one, which is ringed in each.
      const all = numbers(g, 'card')
      for (const v of ['15', '19', '14']) expect(all).toContain(v)
      expect(layer(g, 'card').querySelectorAll('ellipse[fill="#ffe98a"]')).toHaveLength(2)
      g.game.stop()
    }
  })
})

describe('what is kept', () => {
  it('SH-08: comes back to what was made, and puts away what doesn’t fit the round', () => {
    const g = open(part, { kept: at(1, L1, { at: 3, cog: 1 }) })
    expect(work(g)).toEqual({ at: 3, cog: 1 })
    for (const odd of [
      { at: 0, cog: 1 },
      { at: 61, cog: 1 },
      { at: 3.5, cog: 1 },
      { at: 3, cog: 4 },
      { at: '3', cog: null },
      { at: 3 },
      7,
    ]) {
      const o = open(part, { kept: kept(1, L1, { work: odd }) })
      expect(work(o)).toEqual({ at: 60, cog: null })
      o.game.stop()
    }
    for (const [level, id, bad] of [
      [4, L4, 24],
      [5, L5, 61],
    ] as const) {
      const o = open(part, { kept: at(level, id, { at: bad, cog: null }) })
      expect(work(o)).toEqual({ at: 0, cog: null })
    }
  })

  it('goes from one kind of round to another with nothing left of the last', () => {
    const g = open(part, {
      kept: kept(5, L5, { work: { at: 20, cog: null } }, { fall: 2, level: 5 }),
    })
    settle(g)
    g.press('Next')
    run(0.2)
    expect(g.state()).toMatchObject({ level: 4 })
    expect(text(g, 'folk')).toBe('')
    expect(layer(g, 'folk').innerHTML).not.toContain('#a9713f')
    expect(numbers(g, 'card')).toHaveLength(3)
  })
})

describe('the words', () => {
  const spec = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), '../../../specs/stalls/w04-clock-tower.md'),
    'utf8',
  ).replaceAll('’', "'")

  it('CL-24, TS-57: For real? has the spec’s own words, a picture for each, and this round’s numbers', () => {
    expect(PICTURES).toHaveLength(REAL.panels.length)
    for (const s of [REAL.title, ...REAL.panels.flatMap((c) => [c.head, c.text])])
      expect(spec).toContain(s.replaceAll('’', "'"))
    for (const svg of PICTURES) {
      expect(svg.length).toBeGreaterThan(400)
      expect(svg).not.toMatch(/NaN|undefined/)
    }
    const story = CLOCK.story!
    for (const [level, id, foot] of [
      [
        1,
        L1,
        'A clock knows only where to start, and which gear it has. That is enough for all 5 rings.',
      ],
      [
        3,
        L3,
        'A clock knows only where to start, and which gear it has. That is enough for all 4 rings.',
      ],
      [4, L4, 'This clock’s gear has 4 teeth, so it rings every 4 minutes.'],
      [5, L5, 'The red bell’s gear has 4 teeth, and the blue bell’s has 5.'],
    ] as const) {
      const line = footOf(jobOf(level, id))
      expect(spoken(line)).toBe(foot)
      if (level !== 3) expect(spec).toContain(foot.replaceAll('’', "'"))
      const g = open(part, { kept: kept(level, id) })
      g.press(LABEL.forReal)
      expect(g.said()).toBe(told({ ...story, foot: line }))
      g.game.stop()
    }
    // It gives nothing away.
    for (const level of [1, 2, 3] as const)
      for (const j of jobs<Ring>(level))
        expect(spoken(footOf(j)).match(/\d+/g)).toEqual([String(j.want.length)])
  })

  it('TS-57: its button has a place of its own in every window', () => {
    for (const window of [...Object.values(WINDOWS), [568, 320], [360, 640], [600, 500]] as const)
      for (const level of LEVELS) {
        const g = open(part, { window, kept: kept(level, ROUNDS.fixed[level]) })
        const look = (): void => {
          const real = g.key(LABEL.forReal)
          expect(Math.min(real.w, real.h)).toBeGreaterThanOrEqual(48)
          // Clear of the way back and the menu, and of everything else to press.
          expect(real.x).toBeGreaterThanOrEqual(58)
          expect(real.x + real.w).toBeLessThanOrEqual(window[0] - 58)
          for (const b of g.all(/./))
            if (b.node !== real.node)
              expect(
                b.x >= real.x + real.w - 0.2 ||
                  real.x >= b.x + b.w - 0.2 ||
                  b.y >= real.y + real.h - 0.2 ||
                  real.y >= b.y + b.h - 0.2,
                `${String(window)} ${b.node.getAttribute('aria-label') ?? ''}`,
              ).toBe(true)
        }
        look()
        g.game.stop()
      }
  })

  it('every line about a pattern is in the spec, and so are the openings', () => {
    const lines = new Set(
      jobs<Ring>(1)
        .concat(jobs<Ring>(3))
        .map((j) => words.about(j.want, j.cog)),
    )
    for (const s of lines)
      expect(spec).toContain(s.startsWith('The last digits') ? 'The last digits go' : s)
    for (const s of Object.values(OPENINGS)) expect(spec).toContain(`"${s}"`)
  })
})

keepsTheRules(
  'clock-tower',
  CLOCK,
  words,
  (g) => {
    const nest = g.all(/^Nest at/)[0]
    if (nest) {
      nest.node.click()
      return
    }
    g.all(/^(Turn the hand|Move the flag) on 1$/)[0]?.node.click()
    g.all(/^Put on the/)[0]?.node.click()
  },
  { cast: CAST },
)
