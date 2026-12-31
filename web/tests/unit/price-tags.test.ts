// specs/stalls/w04-price-tags.md
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import * as part from '../../src/stalls/price-tags/open.ts'
import { GOODS } from '../../src/stalls/price-tags/goods.ts'
import {
  alike,
  cents,
  judge,
  reads,
  ROUNDS,
  written,
  type Shelf,
  type Tag,
  type Worth,
} from '../../src/stalls/price-tags/rounds.ts'
import { TAGS } from '../../src/stalls/price-tags/view.ts'
import * as words from '../../src/stalls/price-tags/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { inkOf, kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const HERE = dirname(fileURLToPath(import.meta.url))
const { BOTH, CHEWED, NAME, OPENING, RESULT, SHOWN } = words
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
const ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
]
const tag = (text: string): Tag => {
  const digits = [...text.replace(/[$.]/g, '')]
  const hole = digits.indexOf('_')
  return {
    digits: digits.map((d) => (d === '_' ? 0 : Number(d))) as [number, number, number],
    hole: hole < 0 ? null : (hole as 0 | 1 | 2),
  }
}
/** Whether a tag can be made right for a thing, asking the judge about every stamp. */
const can = (w: Worth, t: Tag): boolean =>
  (t.hole === null ? [null] : [null, ...DIGITS]).some(
    (d) => reads(t, d) !== null && judge(w, t, d) === 'right',
  )
const rightWays = (s: Shelf): number[][] =>
  ORDERS.filter((o) => s.things.every((w, i) => can(w, s.tags[o[i]!]!)))

describe('the mice’s work (PT §4)', () => {
  it('starts every level with the round the spec has', () => {
    const spec = readFileSync(join(HERE, '../../../specs/stalls/w04-price-tags.md'), 'utf8')
    for (const level of LEVELS) {
      const row = spec.split('\n').find((l) => l.startsWith(`| ${String(level)} | `)) ?? ''
      const said = row
        .split('|')
        .at(-2)!
        .split(';')
        .map((s) => s.trim().split(' with '))
      const first = ROUNDS.pool(level).find((s) => s.id === ROUNDS.fixed[level])!
      expect(first.tags.map((t) => written(t))).toEqual(said.map(([, price]) => price))
      const worth = said.map(([w]) =>
        w!.split(' + ').reduce((all, f) => {
          const [, whole, n, d] = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(f)!
          return all + Number(whole ?? 0) * 100 + Number(n) * (100 / Number(d))
        }, 0),
      )
      expect(first.things.map(cents)).toEqual(worth)
    }
  })

  for (const level of LEVELS)
    it(`PT-15, PT-23: keeps every promise in every round of level ${String(level)}`, () => {
      const pool = ROUNDS.pool(level)
      expect(pool.length).toBeGreaterThan(300)
      for (const s of pool) {
        const worth = s.things.map(cents)
        const holes = s.tags.filter((t) => t.hole !== null)
        const ways = rightWays(s)
        const bad = {
          three: s.things.length !== 3 || s.tags.length !== 3,
          apart: new Set(worth).size !== 3,
          lesson: worth.some((n) => [149, 49, 40, 2].includes(n)),
          under: worth.some((n) => n <= 0 || n >= 200 || !Number.isInteger(n)),
          solved: ways.length === 0,
          mixed: s.mixed !== (level !== 3),
          // PT-02a, and never right from the start, whatever is stamped.
          start: ways.some((o) => o.every((t, i) => t === i)) !== (level === 3),
          one: level !== 3 && s.things.filter((w, i) => can(w, s.tags[i]!)).length > 1,
          alike: level !== 3 && !worth.some((a, i) => worth.some((b, j) => j > i && alike(a, b))),
          holes: !(level < 3 ? [0] : level === 3 ? [2, 3] : [2]).includes(holes.length),
          must: level === 3 && !holes.some((t) => t.hole !== 2),
          dollars: level < 5 && s.tags.some((t) => t.hole === 0 || t.digits[0] !== 0),
          over: (level === 5) !== worth.some((n) => n >= 100) || s.over !== (level === 5),
          as:
            level === 1
              ? s.things.some((w) => w.as !== 'square')
              : level < 5
                ? s.things.some((w) => w.as !== 'part' || w.whole > 0)
                : s.things.filter((w) => w.as === 'sum').length !== 1 ||
                  s.things.filter((w) => w.as === 'part' && w.whole === 1).length !== 1 ||
                  s.things.filter((w) => w.as === 'part' && w.n > w.d).length !== 1,
        }
        const broken = Object.entries(bad).flatMap(([what, is]) => (is ? [what] : []))
        expect(broken, `${String(level)}: ${s.id}`).toEqual([])
      }
    })

  it('PT-15: knows what is easy to take for each other', () => {
    for (const [a, b] of [
      [7, 70],
      [36, 63],
      [16, 60],
      [105, 150],
      [165, 150],
    ] as const) {
      expect(alike(a, b), `${String(a)} ${String(b)}`).toBe(true)
      expect(alike(b, a), `${String(b)} ${String(a)}`).toBe(true)
    }
    for (const [a, b] of [
      [7, 7],
      [7, 30],
      [37, 45],
      [5, 150],
      [16, 65],
    ] as const)
      expect(alike(a, b), `${String(a)} ${String(b)}`).toBe(false)
  })

  it('judges to the hundredth, and a hole says nothing (PT-05)', () => {
    const three: Worth = { as: 'part', whole: 0, n: 3, d: 10 }
    expect(judge(three, tag('$0.3_'), 0)).toBe('right')
    expect(judge(three, tag('$0.3_'), 1)).toBe('high')
    expect(judge(three, tag('$0.29'), null)).toBe('low')
    expect(judge(three, tag('$0.31'), null)).toBe('high')
    expect(judge(three, tag('$0._3'), 0)).toBe('low')
    expect(judge({ as: 'sum', tenths: 5, hundredths: 6 }, tag('$_.56'), 0)).toBe('right')
    expect(judge({ as: 'part', whole: 1, n: 5, d: 100 }, tag('$1.05'), null)).toBe('right')
    expect(judge({ as: 'part', whole: 0, n: 15, d: 10 }, tag('$1.5_'), 0)).toBe('right')
    for (const t of ['$0._5', '$_.50', '$0.3_']) expect(reads(tag(t), null), t).toBeNull()
  })
})

interface Work {
  order: number[]
  stamps: (number | null)[]
}
const work = (order: number[], stamps: (number | null)[] = [null, null, null]): Work => ({
  order,
  stamps,
})
const tags = (g: Stand) => g.all(/^Tag on/)
const submit = (g: Stand): boolean => !g.key('Submit').node.disabled
const art = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
const on = (level: number, w: Work | null = null, more: object = {}): string =>
  kept(level, ROUNDS.fixed[level as 1], { work: w, ...more })

describe('putting them right', () => {
  for (const [shape, window] of Object.entries(WINDOWS)) {
    it(`PT-02: tags change places by drags, onto the tag or its thing, and by taps (${shape})`, () => {
      const g = open(part, { window, kept: on(1) })
      expect(submit(g)).toBe(false)
      const [a, b, c] = tags(g).map((k) => k.middle) as [
        [number, number],
        [number, number],
        [number, number],
      ]
      g.drag(a, c)
      expect(g.work()).toEqual(work([2, 1, 0]))
      expect(submit(g)).toBe(true)
      run(1)
      g.drag(c, a) // and back: as the mice left them (PT-05)
      expect(g.work()).toEqual(work([0, 1, 2]))
      expect(submit(g)).toBe(false)
      run(1)
      g.tap(a)
      expect(tags(g)[0]!.node.getAttribute('aria-pressed')).toBe('true')
      expect(g.work()).toEqual(work([0, 1, 2]))
      g.tap(a) // again: put back
      expect(tags(g)[0]!.node.getAttribute('aria-pressed')).toBe('false')
      g.tap(a)
      g.tap(b)
      expect(g.work()).toEqual(work([1, 0, 2]))
      run(1)
      g.drag(b, [b[0] + 13, b[1] + 6]) // let go beside its own place: nothing
      expect(g.work()).toEqual(work([1, 0, 2]))
      g.drag(b, [window[0] / 2, window[1] - 6]) // and off the shelves: nothing
      expect(g.work()).toEqual(work([1, 0, 2]))
      // Over the other's thing is enough.
      const x = shape === 'tall' || shape === 'small' ? 40 : c[0]
      const up = shape === 'tall' || shape === 'small' ? 0 : 70
      g.drag(a, [x, c[1] - up])
      expect(g.work()).toEqual(work([2, 0, 1]))
    })

    it(`PT-03: a stamp fills a hole by a drag, and by taps either way round (${shape})`, () => {
      const g = open(part, { window, kept: on(3) })
      const stamp = (d: number) => g.key(NAME.stamp(d)).middle
      const [a, b, c] = tags(g).map((k) => k.middle)
      g.tap(a!)
      g.tap(stamp(4))
      expect(g.work()).toEqual(work([0, 1, 2], [4, null, null]))
      expect(submit(g)).toBe(false)
      g.tap(stamp(3))
      expect(g.key(NAME.stamp(3)).node.getAttribute('aria-pressed')).toBe('true')
      g.tap(b!)
      expect(g.work()).toEqual(work([0, 1, 2], [4, 3, null]))
      expect(submit(g)).toBe(false) // PT-05: a hole at the end is one too
      g.drag(stamp(0), b!) // another one replaces it
      expect(g.work()).toEqual(work([0, 1, 2], [4, 0, null]))
      g.tap(stamp(7)) // only one is still open
      expect(g.work()).toEqual(work([0, 1, 2], [4, 0, 7]))
      expect(submit(g)).toBe(true)
      g.tap(stamp(7)) // none is: it waits for a tag
      expect(g.work()).toEqual(work([0, 1, 2], [4, 0, 7]))
      g.tap(stamp(7)) // and goes back
      g.drag(stamp(5), [stamp(5)[0], stamp(5)[1] + 14]) // let go in the tray
      expect(g.work()).toEqual(work([0, 1, 2], [4, 0, 7]))
      g.tap(c!)
      g.tap(stamp(0))
      expect(g.work()).toEqual(work([0, 1, 2], [4, 0, 0]))
      g.tap(a!) // the same one again takes it out
      g.tap(stamp(4))
      expect(g.work()).toEqual(work([0, 1, 2], [null, 0, 0]))
      expect(submit(g)).toBe(false)
    })
  }

  it('PT-02a: where nothing is mixed up the tags stay, and a tap chooses', () => {
    const g = open(part, { kept: on(3) })
    expect(g.line()).toBe(CHEWED)
    const [a, b] = tags(g).map((k) => k.middle)
    g.drag(a!, b!)
    expect(g.work()).toEqual(work([0, 1, 2]))
    run(1)
    g.tap(a!)
    g.tap(b!)
    expect(tags(g).map((k) => k.node.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
    ])
    g.press(NAME.stamp(0))
    expect(g.work()).toEqual(work([0, 1, 2], [null, 0, null]))
  })

  it('PT-04: a stamped digit goes where its tag goes, and a tag with no hole takes none', () => {
    expect(open(part, { kept: on(2) }).line()).toBe(OPENING)
    const g = open(part, { kept: on(4) })
    expect(g.line()).toBe(BOTH)
    g.press(/^Tag on.*0 point 5, a hole$/)
    g.press(NAME.stamp(6))
    g.press(/: \$0\.56$/)
    g.press(/: \$0\.60$/)
    expect(g.work()).toEqual(work([2, 1, 0], [6, null, null]))
    expect(tags(g)[2]!.node.getAttribute('aria-label')).toMatch(/56 hundredths.*: \$0\.56$/)
    const [whole] = tags(g).map((k) => k.middle)
    g.drag(g.key(NAME.stamp(9)).middle, whole!)
    expect(g.work()).toEqual(work([2, 1, 0], [6, null, null]))
  })

  it('SH-33: goes through by keys alone, and says what is where', () => {
    const g = open(part, { kept: on(1) })
    expect(g.said()).toMatch(
      /^The mice mixed up the tags\. Fix them\. The .+ is worth 7 small squares of a dollar\./,
    )
    expect(g.said()).toContain('is worth 3 full columns and 7 small squares of a dollar.')
    expect(g.said()).toMatch(/: \$0\.70\. .*: \$0\.37\. .*: \$0\.07\.$/)
    g.press(/: \$0\.70$/)
    g.press(/: \$0\.07$/)
    expect(g.said()).toMatch(/^The .+: \$0\.07\. The .+: \$0\.70\.$/)
    g.press('Submit')
    run(12)
    expect(g.line()).toBe(RESULT.right)
    const five = open(part, { kept: on(5) })
    expect(five.said()).toContain('is worth 1 dollar and 5 hundredths.')
    expect(five.said()).toContain('is worth 5 tenths and 6 hundredths of a dollar.')
    expect(five.said()).toContain(': a hole point 5, 0.')
  })

  it('says nothing of right or not before Submit', () => {
    const g = open(part, { kept: on(1) })
    g.press(/: \$0\.70$/)
    g.press(/: \$0\.07$/)
    run(2)
    const right = art(g)
    for (const s of [SHOWN.low, SHOWN.high, SHOWN.gone, '#2f9e44']) expect(right).not.toContain(s)
    expect(g.played.filter((s) => s === 'star' || s === 'bell')).toEqual([])
  })

  it('SH-01: the hand takes a tag from the wrong thing to the one it belongs to', () => {
    const g = open(part)
    run(2)
    expect(g.root.getElementById('ghost')?.innerHTML).not.toBe('')
    const still = open(part, { calm: true })
    run(0.2)
    const d = still.root.querySelector('#ghost path')?.getAttribute('d') ?? ''
    const [x0, y0, x1, y1] = [...d.matchAll(/[\d.]+/g)].map(Number)
    const [a, , c] = tags(still).map((k) => k.middle)
    // Right under the price, and on the tag still (SH-01a).
    for (const [x, y, tag] of [
      [x0!, y0!, a!],
      [x1!, y1!, c!],
    ] as const) {
      expect(Math.abs(x - tag[0])).toBeLessThan(3)
      expect(y - tag[1]).toBeGreaterThan(5)
      expect(y - tag[1]).toBeLessThan(27)
    }
  })
})

describe('who comes', () => {
  const slips = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
  for (const [made, line, heard, shown] of [
    [work([0, 1, 2], [4, 0, 0]), RESULT.right, 'Somebody buys', []],
    [work([0, 1, 2], [3, 0, 0]), RESULT.low, 'Too low: a crowd runs off with', ['low', 'gone']],
    [work([0, 1, 2], [4, 6, 0]), RESULT.high, 'Too high: a spider spins a web on', ['high']],
    [work([0, 1, 2], [3, 6, 0]), RESULT.both, 'It is worth 6 hundredths.', ['low', 'high', 'gone']],
  ] as const)
    it(`§3, PT-10: ${line}`, () => {
      const g = open(part, { kept: on(3, made) })
      g.press('Submit')
      expect(g.all(/^Stamp/)).toHaveLength(0) // put away
      expect(tags(g).every((k) => k.node.disabled)).toBe(true)
      run(0.2)
      expect(slips(g)).toContain(SHOWN.closed)
      run(0.6)
      expect(slips(g)).toContain(SHOWN.open)
      run(12)
      expect(slips(g)).not.toContain(SHOWN.open)
      expect(g.line()).toBe(line)
      expect(g.said()).toContain(heard)
      const all = slips(g)
      for (const what of ['low', 'high', 'gone'] as const)
        expect(all.includes(SHOWN[what]), what).toBe((shown as readonly string[]).includes(what))
      // Its square with what it is, and its number both ways.
      const off = shown.filter((s) => s !== 'gone').length
      expect(all.split(SHOWN.price)).toHaveLength(1 + 3 - off)
      expect(all.split(SHOWN.was)).toHaveLength(1 + off)
      for (const n of ['0.45', '0.06', '0.30']) expect(all).toContain(`=${n}`)
      // A red line for each that was off, and its verdict; a tick for each that was right.
      expect(art(g).split('stroke="#c23b14"')).toHaveLength(1 + off * 2)
      expect(art(g).split('#1c5c2a')).toHaveLength(1 + 3 - off)
    })

  it('PT-10: over a dollar there are two squares by everything', () => {
    for (const window of [WINDOWS.tall, WINDOWS.square]) {
      const g = open(part, { window, kept: on(5, work([2, 0, 1], [1, 6, null])) })
      g.press('Submit')
      run(12)
      expect(g.line()).toBe(RESULT.right)
      expect(slips(g).split(SHOWN.dollar)).toHaveLength(7)
      expect(slips(g)).toContain('=1.05')
    }
    const low = open(part, { window: [568, 320], kept: on(5, work([2, 0, 1], [1, 6, null])) })
    low.press('Submit')
    run(12)
    expect(slips(low).split(SHOWN.small)).toHaveLength(1 + 6 + 2) // the squares, and two tags
  }, 20_000)

  it('PT-10: a tag that says 0, or more than there is, still plays out', () => {
    const high = open(part, { kept: on(5, work([1, 2, 0], [9, 6, null])) })
    high.press('Submit')
    run(12)
    expect(high.line()).toBe(RESULT.both)
    const none = ROUNDS.pool(3).find((s) => written(s.tags[0]!) === '$0.0_')!
    const g = open(part, {
      kept: kept(3, none.id, {
        work: work(
          [0, 1, 2],
          none.tags.map((t, i) => (t.hole === null ? null : i)),
        ),
      }),
    })
    g.press('Submit')
    run(12)
    expect(g.said()).toContain(': $0.00. Too low')
    for (const one of [high, g]) expect(art(one)).not.toMatch(/NaN|undefined/)
  })

  it('SH-04: a tap takes it to its end, and Again puts the mice’s work back', () => {
    const g = open(part, { kept: on(4, work([1, 2, 0], [6, 0, null])) })
    g.press('Submit')
    run(1.3)
    g.tap([200, 300])
    expect(g.line()).toBe(RESULT.right)
    expect(slips(g)).toContain('=0.60')
    g.press('Again')
    expect(g.work()).toEqual(work([0, 1, 2]))
    expect(g.all(/^Stamp/)).toHaveLength(10)
  })
})

describe('coming back', () => {
  it('SH-08: finds the tags and the stamps as they were', () => {
    const made = work([2, 0, 1], [6, 0, null])
    const g = open(part, { kept: on(4, made, { begun: true }) })
    expect(g.work()).toEqual(made)
    expect(g.said()).toContain(': $0.06.')
    expect(submit(g)).toBe(true)
  })

  it('takes nothing for work that can’t be', () => {
    const odd: unknown[] = [
      work([0, 1]),
      work([0, 0, 1]),
      work([0, 1, 3]),
      work([1, 0, 2], [null, null]),
      work([1, 0, 2], [10, null, null]),
      work([1, 0, 2], [0.5, null, null]),
      work([1, 0, 2], [null, null, 4]), // no hole in that one
      { order: [1, 0, 2] },
      { order: 'abc', stamps: 'abc' },
      [[null, 4, null], [null], []],
    ]
    for (const w of odd) {
      const g = open(part, { kept: kept(4, ROUNDS.fixed[4], { work: w }) })
      expect(g.work(), JSON.stringify(w)).toEqual(work([0, 1, 2]))
      expect(g.aside).toEqual([])
      g.game.stop()
    }
    // PT-02a: at level 3 no tag can have moved.
    const three = open(part, { kept: on(3, work([1, 0, 2], [4, 0, null])) })
    expect(three.work()).toEqual(work([0, 1, 2]))
  })

  it('SH-51: starts anew for a save from the game that was here before, and keeps the stars', () => {
    for (const [level, id, was] of [
      [1, '3d0p|6d0p', [[null, 3, null]]],
      [
        3,
        '45/100|7/100|3/10',
        [
          [null, 4, 5],
          [null, 0, 7],
          [null, null, null],
        ],
      ],
      [5, '2d13p|12/10|5/10+6/100', null],
    ] as const) {
      const text = kept(level, id, { work: was, begun: true }, { stars: 2, climb: 2, run: 1 })
      const g = open(part, { kept: text })
      expect(g.aside).toEqual([])
      expect(g.state()).toMatchObject({ level: 1, stars: 2, climb: 0, met: [] })
      const next = (g.state()['unfinished'] as { id: string }).id
      expect(next).toBe(ROUNDS.fixed[1])
      expect(tags(g)).toHaveLength(3)
      expect(g.root.getElementById('line')?.style.opacity).toBe('1')
      g.game.stop()
    }
  })
})

describe('in every window', () => {
  const ALL = [
    ...Object.values(WINDOWS),
    [412, 780],
    [360, 640],
    [320, 568],
    [640, 360],
    [568, 320],
    [600, 500],
  ] as const
  it('SH-31: every letter can be read, and nothing needed is under the top bar or the buttons', () => {
    for (const window of ALL)
      for (const level of LEVELS) {
        const g = open(part, { window, kept: on(level) })
        const look = (when: string): void => {
          const node = g.root.getElementById('art')!
          const view = node.getAttribute('viewBox')!.split(' ').map(Number)
          const dp = view[2]! / window[0]
          const sizes = [...node.querySelectorAll('text')]
            .filter((t) => /\w/.test(t.textContent))
            .map((t) => {
              const by = [
                ...(t.closest('g[transform*="scale"]')?.getAttribute('transform') ?? '').matchAll(
                  /scale\(([\d.]+)\)/g,
                ),
              ]
              return (Number(t.getAttribute('font-size')) * Number(by.at(-1)?.[1] ?? 1)) / dp
            })
          expect(Math.min(...sizes), `${String(window)} ${String(level)} ${when}`).toBeGreaterThan(
            12.9,
          )
        }
        look('at first')
        const [s, ...hung] = [g.key('Submit'), ...tags(g)]
        for (const k of hung) {
          expect(k.y, String(window)).toBeGreaterThanOrEqual(58)
          const clear = k.x + k.w <= s.x || k.y + k.h <= s.y || k.x >= s.x + s.w
          expect(clear, `${String(window)} ${String(level)}`).toBe(true)
        }
        // The stamps are clear of the tags, and of Submit.
        for (const k of g.all(/^Stamp/)) {
          for (const t of hung) expect(k.y >= t.y + t.h - 1.5, String(window)).toBe(true)
          expect(k.x + k.w <= s.x || k.y + k.h <= s.y, String(window)).toBe(true)
        }
        for (const [i] of hung.entries()) if (i < 2) g.press(/^Tag on/)
        if (level > 1) {
          if (level > 2)
            for (const k of [0, 1, 2]) {
              const t = tags(g)[k]!
              if (!t.node.getAttribute('aria-label')!.includes('a hole')) continue
              t.node.click()
              g.press(NAME.stamp(1))
            }
          else {
            tags(g)[0]!.node.click()
            tags(g)[1]!.node.click()
          }
          g.press('Submit')
          g.tap([window[0] / 2, window[1] / 2])
          look('at the end')
        }
        g.game.stop()
      }
  }, 30_000)

  it.each(ALL.map((w) => [w.join(' by '), w] as const))(
    'PT-01, PT-10: says what a square is and what a fraction is of, in every window, and it touches nothing: %s',
    (_, window) => {
      for (const level of LEVELS) {
        const check = (g: Stand, when: string): void => {
          const node = g.root.getElementById('art')!
          const [, , wide] = node.getAttribute('viewBox')!.split(' ').map(Number)
          const ink = inkOf(node)
          const named = (...all: string[]) => ink.filter((t) => all.includes(t.words))
          const said =
            when === 'at first' && level > 1
              ? named(SHOWN.part)
              : level < 5
                ? named(SHOWN.price, SHOWN.tight, SHOWN.was)
                : named(SHOWN.dollar, SHOWN.small, SHOWN.was)
          const at = `${String(window)} ${String(level)} ${when}`
          expect(said, at).toHaveLength(
            when === 'at the end' && level === 5 ? 6 - named(SHOWN.was).length : 3,
          )
          for (const a of said)
            for (const b of ink) {
              if (a === b) continue
              const [x, y, w, h] = a.spot
              const [x1, y1, w1, h1] = b.spot
              const meet = x < x1 + w1 && x1 < x + w && y < y1 + h1 && y1 < y + h
              expect(meet, `${at}: ${a.words}, ${b.words}`).toBe(false)
            }
          // The whole wording wherever the phone is not a low one.
          if (window[1] > 390 && level < 5) expect(named(SHOWN.tight), at).toHaveLength(0)
          expect(Math.min(...said.map((t) => (t.size / wide!) * window[0])), at).toBeGreaterThan(
            12.9,
          )
        }
        const g = open(part, { window, kept: on(level) })
        check(g, 'at first')
        g.game.stop()
        const made = { 1: [2, 1, 0], 2: [1, 2, 0], 3: [0, 1, 2], 4: [1, 2, 0], 5: [2, 0, 1] }[level]
        const holes = ROUNDS.pool(level).find((s) => s.id === ROUNDS.fixed[level])!.tags
        const end = open(part, {
          window,
          kept: on(
            level,
            work(
              made,
              holes.map((t) => (t.hole === null ? null : 1)),
            ),
          ),
        })
        end.press('Submit')
        run(1)
        end.tap([window[0] / 2, window[1] / 2])
        check(end, 'at the end')
        end.game.stop()
      }
    },
    30_000,
  )

  it('keeps what is made when the window changes in the middle of a drag', () => {
    const g = open(part, { kept: on(1) })
    const [a, , c] = tags(g).map((k) => k.middle)
    g.send('down', a!)
    g.send('move', [a![0], a![1] + 40])
    g.send('move', c!)
    window.dispatchEvent(new Event('resize'))
    run(0.1)
    g.send('up', c!)
    expect(g.work()).toEqual(work([0, 1, 2]))
    expect(art(g)).not.toMatch(/NaN|undefined/)
  })
})

describe('PT-06: the mice', () => {
  it('look out and breathe now and then, wake at a thump and run at the bell, and stay still when asked', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    vi.spyOn(Math, 'random').mockReturnValue(0.9)
    const g = open(part, { kept: on(4) })
    const before = art(g)
    vi.advanceTimersByTime(3300)
    run(1)
    const out = art(g)
    expect(out).not.toBe(before)
    run(3)
    expect(art(g)).toBe(before) // and in again
    g.press(NAME.stamp(6))
    g.press(/^Tag on/)
    run(0.3)
    const calm = open(part, { calm: true, kept: on(4) })
    const still = art(calm)
    vi.advanceTimersByTime(20_000)
    run(2)
    expect(art(calm)).toBe(still)
    vi.useRealTimers()
  })
})

it('has plenty of things to sell, each with a name', () => {
  expect(GOODS.length).toBeGreaterThan(7)
  expect(new Set(GOODS.map((g) => g.name)).size).toBe(GOODS.length)
})

keepsTheRules(
  'price-tags',
  TAGS,
  words,
  (g) => {
    // Fill every hole, or where there is none change two tags round.
    if (g.all(/^Stamp/).length > 0) {
      for (let i = 0; i < 3 && g.all(/a hole/).length > 0; i++) {
        g.press(/a hole/)
        g.press(NAME.stamp(3))
      }
      return
    }
    const [a, b] = tags(g)
    a?.node.click()
    b?.node.click()
    run(0.04)
  },
  { openings: { 3: words.CHEWED, 4: words.BOTH, 5: words.BOTH } },
)
