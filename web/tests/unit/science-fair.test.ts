// Science Fair's own rules (specs/stalls/w04-science-fair.md): its rounds, what the judge says, and what is where. How it is played
// by a finger is in science-fair-play.test.ts.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { lensAt, lensSpan } from '../../src/stalls/science-fair/bench.ts'
import * as part from '../../src/stalls/science-fair/open.ts'
import { foot, frameOf, right } from '../../src/stalls/science-fair/plan.ts'
import {
  fits,
  INCH,
  MOST,
  order,
  ROUNDS,
  sum,
  teamsOf,
  winners,
} from '../../src/stalls/science-fair/rounds.ts'
import { looksOf } from '../../src/stalls/science-fair/view.ts'
import {
  footOf,
  NAME,
  OPENINGS,
  REAL,
  RESULT,
  SAYS,
  tall,
} from '../../src/stalls/science-fair/words.ts'
import { fresh, judge, read, valueOf, type Work } from '../../src/stalls/science-fair/work.ts'
import { spoken } from '../../src/stalls/shop/board.ts'
import { at, first, SEVEN, solve } from '../fair-judge.ts'
import { inkOf, kept, open, run, setUp, tidy, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const ALL = LEVELS.flatMap((l) => ROUNDS.pool(l))
const slot = (h: number) => ({ w: Math.floor(h / INCH), p: h % INCH || null })
/** Everything as it should be. */
const right1 = (f: (typeof ALL)[number]): Work => ({
  ...fresh(f),
  lines: f.heights.map((h, i) => (i < f.given ? null : slot(h))),
  plot: f.heights.map((h) => (f.plot === 'none' ? null : h)),
  pins: winners(f),
  sums: f.sums.map(slot),
})

describe('the rounds (SN §4)', () => {
  it('starts each level with the round the spec gives', () => {
    expect(first(1).heights).toEqual([12, 18, 14])
    expect(first(2).heights).toEqual([18, 13, 19, 15])
    expect(first(3).heights).toEqual([11, 16, 11, 14, 20, 11])
    expect(first(4).heights).toEqual([11, 16, 14, 13, 21])
    expect(teamsOf(first(5))).toEqual([
      [11, 17],
      [15, 14],
    ])
  })

  it('SN-15 to SN-19: every round keeps every promise', () => {
    for (const level of LEVELS) expect(ROUNDS.pool(level).length).toBeGreaterThanOrEqual(10)
    for (const f of ALL) {
      expect(fits(f.level, f.heights, f.red), f.id).toBe(true)
      const [a = 0, b = 0, c = 0] = order(f.heights).map((i) => f.heights[i] ?? 0)
      expect(Math.max(...f.heights)).toBeLessThanOrEqual(3 * INCH)
      expect(Math.min(...f.heights)).toBeGreaterThanOrEqual(f.level < 3 ? 6 : INCH)
      if (f.level < 5) expect(a, f.id).toBeGreaterThan(b)
      // The plot has room for three letters over one mark.
      for (const h of f.heights)
        expect(f.heights.filter((k) => k === h).length, f.id).toBeLessThanOrEqual(3)
      if (f.level === 1) expect(f.heights.every((h) => h % 2 === 0) && a - b <= 4).toBe(true)
      else {
        expect(f.heights.filter((h) => h % 2).length * 2).toBeGreaterThanOrEqual(f.heights.length)
        expect(f.heights.some((h) => h % 2 === 0 && h % INCH)).toBe(true)
      }
      if (f.level === 2) expect(a - b <= 3 && b > c).toBe(true)
      if (f.level === 4) {
        expect(f.sums).toEqual([a - b])
        expect(a - b).toBeLessThan(INCH)
        expect(b).toBeGreaterThan(c)
      }
      if (f.level === 5) {
        expect(f.sums).toEqual(teamsOf(f).map(sum))
        expect(Math.max(...f.sums)).toBeLessThanOrEqual(MOST)
        expect(f.sums[0]).not.toBe(f.sums[1])
        expect(Math.abs((f.sums[0] ?? 0) - (f.sums[1] ?? 0))).toBeLessThanOrEqual(INCH)
        expect(teamsOf(f).some((t) => sum(t.map((h) => h % INCH)) > INCH)).toBe(true)
      }
    }
  })

  it('SN-15: no letter wins more often than another, and neither does a team', () => {
    for (const level of LEVELS) {
      const pool = ROUNDS.pool(level)
      const many = level === 5 ? 2 : (pool[0]?.heights.length ?? 0)
      const wins = Array.from(
        { length: many },
        (_, i) => pool.filter((f) => winners(f)[0] === i).length,
      )
      expect(Math.max(...wins) - Math.min(...wins), String(level)).toBeLessThanOrEqual(2)
    }
  })

  it('SN-01, SN-15: neither the pot nor its place gives the tallest away', () => {
    const random = seededRandom(5)
    const seen = { size: [0, 0, 0], high: [0, 0, 0] }
    for (let i = 0; i < 1500; i++) {
      const f = ROUNDS.pool(1)[i % 60]!
      const { looks, high } = looksOf(f, random)
      const top = winners(f)[0]!
      seen.size[looks[top]!.size]!++
      seen.high[high[top]!]!++
      expect(new Set(looks.map((l) => l.clay)).size).toBe(looks.length)
      expect(new Set(looks.map((l) => l.kind)).size).toBe(looks.length)
    }
    for (const n of [...seen.size, ...seen.high]) {
      expect(n).toBeGreaterThan(400)
      expect(n).toBeLessThan(600)
    }
  })

  it('SN-15: four of one height are no round, at any level', () => {
    expect(fits(5, [13, 13, 13, 20, 11, 13], 3)).toBe(false)
    expect(fits(5, [13, 13, 12, 20, 11, 13], 3)).toBe(true)
  })

  it('SN-24: no plant is as long as a pencil of the lessons', () => {
    for (const f of ALL) for (const h of [25, 28, 29, 30]) expect(f.heights).not.toContain(h)
  })
})

describe('the judge (SN §3)', () => {
  it('agrees with the ruler, one step either side of it', () => {
    for (const f of ALL) {
      const good = right1(f)
      expect(judge(f, good), f.id).toEqual({ how: 'right' })
      for (const by of [-1, 1]) {
        for (let i = f.given; i < f.heights.length; i++) {
          const lines = good.lines.map((l, k) => (k === i ? slot(valueOf(l)! + by) : l))
          expect(judge(f, { ...good, lines })).toEqual({ how: 'height', i })
        }
        if (f.plot === 'empty') {
          const plot = good.plot.map((h, k) => (k === 1 ? h! + by : h))
          expect(judge(f, { ...good, plot })).toEqual({ how: 'plot', i: 1 })
        }
        f.sums.forEach((s, i) => {
          const sums = good.sums.map((v, k) => (k === i ? slot(s + by) : v))
          expect(judge(f, { ...good, sums }).how).toBe(f.level === 5 ? 'total' : 'amount')
        })
      }
    }
  })

  it('a ribbon on anybody else: another plant is taller, and that is so', () => {
    for (const f of [...ROUNDS.pool(1), ...ROUNDS.pool(2), ...ROUNDS.pool(3), ...ROUNDS.pool(4)])
      for (let i = 0; i < f.heights.length; i++)
        for (let k = 0; k < f.heights.length; k++) {
          if (f.ribbons === 2 ? i === k : k > 0) continue
          const pins = f.ribbons === 2 ? [i, k] : [i]
          if (pins.every((p, r) => p === winners(f)[r])) continue
          const v = judge(f, { ...right1(f), pins })
          expect(v.how).toBe('ribbon')
          if (v.how === 'ribbon') expect(f.heights[v.taller]).toBeGreaterThan(f.heights[v.has]!)
        }
    for (const f of ROUNDS.pool(5))
      expect(judge(f, { ...right1(f), pins: [1 - winners(f)[0]!] })).toEqual({ how: 'team' })
  })

  it('SN-03, SN-17: a 0 before a part changes nothing', () => {
    let many = 0
    for (const f of ALL) {
      const zero = <T extends { w: number | null; p: number | null } | null>(s: T) =>
        s && s.w === 0 ? { ...s, w: null } : s
      const good = right1(f)
      const bare = { ...good, lines: good.lines.map(zero), sums: good.sums.map(zero) }
      if (JSON.stringify(bare) !== JSON.stringify(good)) many++
      expect(judge(f, bare)).toEqual({ how: 'right' })
      expect(judge(f, good)).toEqual({ how: 'right' })
    }
    expect(many).toBeGreaterThan(60)
  })

  it('every line names its plant or its team as the spec has it', () => {
    expect([1, 2, 4].map(SAYS.wins)).toEqual([RESULT.first, RESULT.right, RESULT.last])
    expect(LEVELS.slice(0, 4).map((l) => SAYS.wins(winners(first(l))[0]!))).toEqual([
      RESULT.first,
      RESULT.right,
      RESULT.last,
      RESULT.last,
    ])
    expect(SAYS.wins(0)).toBe('Yes. Plant A wins the blue ribbon.')
    expect(SAYS.height(5)).toBe('Not yet. Look at plant F again.')
    expect(SAYS.total(1)).toBe('Not yet. Add up the blue team again.')
  })
})

describe('what is kept (SH-08)', () => {
  it('comes back as it was, and what doesn’t fit the round is put away', () => {
    for (const level of LEVELS) {
      const f = first(level)
      const w = right1(f)
      expect(read(f, JSON.parse(JSON.stringify(w)))).toEqual(w)
      for (const odd of [
        { ...w, at: 9 },
        { ...w, lines: [] },
        { ...w, lines: w.lines.map(() => ({ w: 7, p: null })) },
        { ...w, pins: [17] },
        { ...w, tab: level < 3 ? 'plot' : 'x' },
        { ...w, order: w.order.map(() => 0) },
        { ...w, sums: [{ w: 1, p: 8 }] },
      ])
        expect(read(f, odd)).toBeNull()
    }
    const f = first(4)
    // A letter that stood there from the start can't have moved, and who was measured isn't at the ruler.
    expect(read(f, { ...right1(f), plot: [12, 16, 14, 13, 21] })).toBeNull()
    expect(read(f, { ...right1(f), at: 0 })).toBeNull()
  })
})

const art = (g: Stand): Element => g.root.getElementById('art')!
const letters = (g: Stand): ReturnType<typeof inkOf> => [
  ...inkOf(art(g)),
  ...inkOf(g.root.getElementById('ui')!),
]
const unit = (g: Stand, window: readonly [number, number]): number =>
  window[0] / Number(art(g).getAttribute('viewBox')!.split(' ')[2])

describe('the screen (SN §5, FR-01, SH-30, SH-31)', () => {
  it('has the job and every name of the spec’s list, at its level, in every window', () => {
    const WORDS: Record<number, string[]> = {
      1: [
        'Plants to judge',
        'Drag a',
        'Ledger',
        'inches',
        'Whole inches',
        'Parts of an inch',
        'Blue ribbon:',
      ],
      2: ['Red ribbon:', 'Blue ribbon:'],
      3: ['Measured already', 'Yours to measure', 'Measure', 'Line', 'the tallest'],
      4: ['Measured already', 'Yours to measure', 'Line'],
      5: [
        'Red team:',
        'Blue team:',
        'inches',
        'in all',
        'Gold ribbon:',
        'How tall are our plants?',
        'Height in inches',
      ],
    }
    for (const window of Object.values(SEVEN))
      for (const level of LEVELS) {
        const g = open(part, { window, kept: kept(level, ROUNDS.fixed[level]) })
        const text = letters(g).map((w) => w.words)
        for (const w of WORDS[level]!)
          expect(
            text.some((t) => t.startsWith(w)) || (w === 'in all' && text.includes('inches in all')),
            `${String(window)} ${w}`,
          ).toBe(true)
        expect(g.line()).toBe(OPENINGS[level])
        // The job stays until Submit (FR-02), and nothing on the screen says whether it is right (SN-06).
        solve(g)
        expect(g.root.getElementById('line')?.style.opacity).toBe('1')
        expect(g.line()).toBe(OPENINGS[level])
        expect(
          letters(g)
            .map((w) => w.words)
            .join(' '),
        ).not.toMatch(/Yes|Not yet/)
        g.game.stop()
      }
  }, 30_000)

  it('has no words under 14 dp and no numbers under 13.9, before a move or after', () => {
    for (const [name, window] of Object.entries(SEVEN))
      for (const level of LEVELS) {
        const g = open(part, { window, kept: kept(level, ROUNDS.fixed[level]) })
        const look = (when: string): void => {
          const k = unit(g, window)
          for (const w of inkOf(art(g)))
            if (w.words.trim().length > 1 || /\d/.test(w.words))
              // The goat's book is a picture of one, and so are the numbers on the ribbons.
              if (
                !(w.words === 'Ledger' && level === 5) &&
                w.fill.startsWith('#') &&
                !RIBBON.has(w.fill)
              )
                expect(
                  w.size * k,
                  `${name} ${String(level)} ${when} ${w.words}`,
                ).toBeGreaterThanOrEqual(13.9)
        }
        look('first')
        solve(g)
        run(1)
        look('done')
        g.game.stop()
      }
  }, 30_000)

  it('nothing of the frame lies on anything of the shop, in every window', () => {
    for (const [name, window] of Object.entries(SEVEN)) {
      const g = open(part, { window })
      const [l, t, w, h] = art(g).getAttribute('viewBox')!.split(' ').map(Number) as number[]
      const dp = w! / window[0]
      const safe = { top: 0, right: 0, bottom: 0, left: 0 }
      const f = frameOf({
        left: l!,
        top: t!,
        right: l! + w!,
        bottom: t! + h!,
        dp,
        tall: false,
        safe,
      })
      const parts: [string, Rect][] = [
        ['scene', f.scene],
        ['prizes', f.prizes],
        ['ledger', f.ledger],
        ['pad', f.pad],
        ['submit', f.buttons.submit],
        ['learn', f.buttons.learnHow],
        ['real', f.forReal],
        ['say', f.say],
        [
          'pencil',
          { x: right(f.whole) - 62 * dp, y: foot(f.whole) - 68 * dp, w: 62 * dp, h: 68 * dp },
        ],
        ['menu', { x: right(f.whole) - 58 * dp, y: f.whole.y, w: 58 * dp, h: 56 * dp }],
        ['back', { x: f.whole.x, y: f.whole.y, w: 58 * dp, h: 56 * dp }],
      ]
      for (const [i, [a, p]] of parts.entries()) {
        expect(
          p.x >= -0.5 && p.y >= -0.5 && right(p) <= w! + 0.5 && foot(p) <= h! + 0.5,
          `${name} ${a}`,
        ).toBe(true)
        for (const [b, q] of parts.slice(i + 1)) {
          const over =
            p.x < right(q) - 0.5 &&
            q.x < right(p) - 0.5 &&
            p.y < foot(q) - 0.5 &&
            q.y < foot(p) - 0.5
          expect(over, `${name}: ${a} and ${b}`).toBe(false)
        }
      }
      g.game.stop()
    }
  })

  it('SN-02: the glass shows the whole inch that the tip is in, with both its numbers', () => {
    for (let h = 6; h <= 24; h++) {
      const [a, b] = lensSpan(h)
      expect(h - a).toBeGreaterThan(1)
      expect(b - h).toBeGreaterThan(1)
      const [low, high] = [Math.floor(h / 8) * 8, Math.ceil(h / 8) * 8]
      expect(a <= low && b >= high, String(h)).toBe(true)
      expect(b - a).toBeLessThan(11)
    }
  })

  it('SN-02: the larger piece is level with the string wherever it has room, and nothing crosses the ruler’s 0', () => {
    for (const [name, window] of Object.entries(SEVEN))
      for (const level of [1, 3] as const) {
        const { g, p } = at(level, window)
        const { bench: b } = p
        let level_ = 0
        for (let h = 6; h <= 24; h++) {
          const r = lensAt(b, h)
          const [from, to] = lensSpan(h)
          const tip = foot(r) - ((h - from) * r.h) / (to - from)
          const y = b.rim.y - (h * b.inch) / 8
          expect(r.y >= b.ruler.y && foot(r) <= foot(b.ruler), name).toBe(true)
          const stuck = r.y < b.ruler.y + 3.1 || foot(r) > foot(b.ruler) - 3.1
          if (stuck) continue
          level_++
          expect(tip).toBeCloseTo(y, 3)
        }
        expect(level_, name).toBeGreaterThan(5)
        // Larger than on the ruler, and never of marks that the ruler hasn't.
        expect(b.lens.h / 10.8).toBeGreaterThan((b.inch / 8) * 1.4)
        expect(lensSpan(24)[1]).toBeLessThan(26)
        // "inches" is under the 0 with room between them, and inside the ruler.
        expect(foot(b.ruler) - 8 - 11 - (b.rim.y + 9)).toBeGreaterThan(6)
        g.game.stop()
      }
  })

  it('SN-03: the ledger has room, and as many whole inches as the ruler', () => {
    for (const [name, window] of Object.entries(SEVEN))
      for (const level of LEVELS) {
        const { g, p, dp } = at(level, window)
        expect(p.keys.map((k) => k.length)).toEqual([level === 5 ? 7 : 4, 7])
        for (const k of p.keys.flat())
          expect(Math.min(k.w, k.h) / dp, `${name} key`).toBeGreaterThanOrEqual(47.9)
        if (level < 5) {
          const { lines, all } = p.book
          const slots = lines.slice(first(level).given).map((l) => l.slot)
          for (const [i, s] of slots.entries()) {
            expect(foot(all) - foot(s), name).toBeGreaterThanOrEqual(6)
            expect(s.h, name).toBeGreaterThanOrEqual(38)
            for (const q of slots.slice(i + 1))
              expect(
                Math.max(q.x - right(s), s.x - right(q), q.y - foot(s), s.y - foot(q)),
                name,
              ).toBeGreaterThanOrEqual(6)
          }
        }
        // A letter on the plot leaves room for one on the next mark, edges and all.
        expect(p.plot.w + 2.6).toBeLessThan(p.plot.step - 2)
        g.game.stop()
      }
  })

  it('SN-04: a ribbon in the ledger is nearer to its own letter than to anything of another plant', () => {
    for (const [name, window] of Object.entries(SEVEN))
      for (const level of [1, 2, 3, 4] as const) {
        const { g, p } = at(level, window)
        const { lines } = p.book
        lines.forEach(({ all, slot: s, pin }, i) => {
          // Its letter is between it and its own slot.
          expect(pin.x, name).toBeGreaterThan(all.x + 5)
          expect(s.x - pin.x, name).toBeLessThan(40)
          lines.forEach((l, k) => {
            if (k === i) return
            const far = Math.hypot(
              Math.max(l.slot.x - pin.x, 0, pin.x - right(l.slot)),
              Math.max(l.slot.y - pin.y, 0, pin.y - foot(l.slot)),
            )
            expect(far, `${name} ${String(level)}`).toBeGreaterThan(15)
          })
        })
        g.game.stop()
      }
  })

  it('SN-25: the foot of For real? names what is in the ledger already, and nothing that isn’t', () => {
    expect(spoken(footOf(first(1), fresh(first(1))))).toBe(spoken(REAL.foot))
    expect(spoken(footOf(first(3), fresh(first(3))))).toMatch(/^Plant A is 1.3\/8 inches\./)
    expect(spoken(footOf(first(5), fresh(first(5))))).toMatch(/^Plant A is 1.3\/8 inches\./)
    const w = { ...fresh(first(1)), lines: [null, { w: 2, p: 2 }, null] }
    // Only a height with an odd eighth shows what those are good for.
    expect(spoken(footOf(first(1), w))).toMatch(
      /^You measured plant B at 2.1\/4 inches\. Measure it again in a week to see how fast it grows\.$/,
    )
    const says = (w_: number | null, p: number | null): string =>
      spoken(footOf(first(2), { ...fresh(first(2)), lines: [{ w: w_, p }, null, null, null] }))
    expect(says(1, null)).toMatch(/^You measured plant A at 1 inch\. Measure/)
    expect(says(null, 6)).toMatch(/^You measured plant A at 3\/4 inch\. Measure/)
    expect(says(1, 5)).toMatch(/at 1.5\/8 inches\. That’s why the eighths matter\.$/)
    expect(spoken(REAL.foot)).not.toContain('eighths')
  })

  it('FR-02, SN-20: the job is said in at most twelve words, and at level 4 all three parts of it', () => {
    for (const l of LEVELS) expect(OPENINGS[l].split(' ').length, String(l)).toBeLessThanOrEqual(12)
    expect(OPENINGS[4]).toMatch(/Measure, plot, pin the ribbon\. How much taller .* second/)
  })

  it('SN-03: one inch, and less, is “inch”: in the ledger, the tray, the card and a team’s', () => {
    const says = (level: 1 | 3 | 4 | 5, work: Partial<Work>): string[] => {
      const { g } = at(level, SEVEN.wide, { ...fresh(first(level)), ...work })
      const all = inkOf(art(g)).map((t) => t.words)
      g.game.stop()
      return all.filter((t) => /^inch(es)?( in all)?$/.test(t))
    }
    const one = { w: 1, p: null }
    const inches = (all: string[]): number[] => [
      all.filter((t) => t.startsWith('inches')).length,
      all.filter((t) => t === 'inch' || t === 'inch in all').length,
    ]
    // One of them is on the ruler.
    expect(inches(says(1, {}))).toEqual([4, 0])
    expect(inches(says(1, { lines: [one, { w: null, p: 6 }, { w: 1, p: 1 }] }))).toEqual([2, 2])
    expect(inches(says(3, { tab: 'plot', lines: [null, null, null, one, null, null] }))).toEqual([
      3, 1,
    ])
    const full = right1(first(4))
    expect(inches(says(4, { ...full, tab: 'plot' }))).toEqual([0, 1])
    expect(inches(says(4, { ...full, tab: 'plot', sums: [{ w: 1, p: 1 }] }))).toEqual([1, 0])
    // And the other team's, which is still empty.
    expect(inches(says(5, { sums: [one, { w: 3, p: null }] }))).toEqual([2, 1])
  })

  it('SH-33: a screen reader hears where the tip is by its marks, and not what they are called', () => {
    const g = open(part, { kept: kept(2, ROUNDS.fixed[2]) })
    g.press(NAME.plant(2))
    expect(g.said()).toBe(
      'Plant C is at the ruler. Its tip is at 2 inches and 3 small marks more. Each inch has 8 small marks.',
    )
    expect(tall(19)).toBe('2 and 3 eighths inches')
    expect(tall(18)).toBe('2 and 1 quarter inches')
  })
})
const RIBBON = new Set(['#123f76', '#7c170c', '#7a4a00'])
