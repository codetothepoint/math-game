// specs/stalls/w04-coin-counter.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import * as part from '../../src/stalls/coin-counter/open.ts'
import { PRIZES } from '../../src/stalls/coin-counter/prizes.ts'
import { answers, judge, ROUNDS, worth } from '../../src/stalls/coin-counter/rounds.ts'
import { COINS } from '../../src/stalls/coin-counter/view.ts'
import * as words from '../../src/stalls/coin-counter/words.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { standsApart } from '../labels-apart.ts'
import { inkOf, kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { NAME, RESULT } = words

describe('the prices (CC §4)', () => {
  it('CC-15, CC-23: can always be paid from the purse, and never as a lesson pays them', () => {
    const [low, high] = [
      [20, 11, 21, 31, 101],
      [90, 99, 79, 99, 149],
    ] as const
    for (const level of LEVELS)
      for (const r of ROUNDS.pool(level)) {
        const ways = answers(r)
        const tens = Math.floor(r.price / 10)
        const bad = [
          ways.length === 0,
          ways.some((d) => judge(r, { dimes: d, pennies: r.price - d * 10 }) !== 'right'),
          r.price < low[level - 1]! || r.price > high[level - 1]!,
          [10, 60, 61].includes(r.price),
          level === 1 && r.price % 10 !== 0,
          (level === 1 || level === 2) && r.all.dimes < tens,
          level === 3 && r.all.dimes >= tens,
          level > 2 && ways.every((d) => d === tens),
          level === 4 ? worth(r.start) < 11 || worth(r.start) >= r.price : worth(r.start) !== 0,
          r.start.dimes > r.all.dimes || r.start.pennies > r.all.pennies,
          r.all.dimes > 12,
        ]
        expect(bad.indexOf(true), `${String(level)}: ${r.id}`).toBe(-1)
      }
  })

  it('knows short from over', () => {
    const r = ROUNDS.pool(3).find((x) => x.id === '35;2+30;0+0')!
    expect(judge(r, { dimes: 2, pennies: 14 })).toBe('short')
    expect(judge(r, { dimes: 0, pennies: 35 })).toBe('right')
    expect(judge(r, { dimes: 2, pennies: 16 })).toBe('over')
  })
})

describe('the prize machine', () => {
  const at35 = (work: unknown) => kept(3, '35;2+30;0+0', { work })
  const art = (g: ReturnType<typeof open>): string =>
    g.root.getElementById('art')?.textContent ?? ''

  for (const [shape, window] of Object.entries(WINDOWS))
    it(`CC-02, CC-03: coins go in by taps, drags and a held finger, and come back from the tray (${shape})`, () => {
      const g = open(part, { window, kept: at35({ dimes: 0, pennies: 0 }) })
      const [dimes, pennies] = [g.key(NAME.dime).middle, g.key(NAME.penny).middle]
      g.tap(dimes)
      expect(g.work()).toEqual({ dimes: 1, pennies: 0 })
      run(1)
      const tube = g.key(NAME.dimeBack).middle
      g.drag(dimes, tube)
      expect(g.work()).toEqual({ dimes: 2, pennies: 0 })
      g.drag(pennies, [pennies[0] + 30, pennies[1] + 10]) // let go outside: back in the purse
      expect(g.work()).toEqual({ dimes: 2, pennies: 0 })
      expect(g.key(NAME.dime).node.disabled).toBe(true) // that was the last one
      g.send('down', pennies)
      run(1.5)
      g.send('up', pennies)
      const poured = g.work<{ pennies: number }>()!.pennies
      expect(poured).toBeGreaterThan(6)
      run(1)
      expect(g.work()).toEqual({ dimes: 2, pennies: poured })
      g.tap(g.key(NAME.pennyBack).middle)
      expect(g.work()).toEqual({ dimes: 2, pennies: poured - 1 })
      g.tap(tube)
      g.tap(tube)
      expect(g.work()).toEqual({ dimes: 0, pennies: poured - 1 })
      expect(g.said()).toBe(
        `In the machine: 0 dimes and ${String(poured - 1)} pennies. The price is 35 hundredths. In the purse: 2 dimes and ${String(31 - poured)} pennies.`,
      )
    })

  it('CC-04: writes what is in it and never adds it up before the crank is pulled', () => {
    const g = open(part, { kept: at35({ dimes: 2, pennies: 14 }) })
    expect(g.said()).toBe(
      'Pay the exact price to win a prize. The price is 35 hundredths of a dollar. In the purse: 0 dimes and 16 pennies. In the machine: 2 dimes and 14 pennies.',
    )
    expect(art(g)).toContain('210+14100')
    expect(art(g)).not.toContain('=')
    g.press(NAME.penny)
    run(0.6)
    g.press('Submit')
    run(8)
    expect(g.line()).toBe(RESULT.right)
    expect(art(g)).toContain('20100+15100=35100')
  })

  it('CC-02: only the pennies pour, and a coin on its way when Submit is pressed doesn’t hang there', () => {
    const g = open(part, { kept: kept(1, '30;9+9;0+0') })
    const dimes = g.key(NAME.dime).middle
    g.send('down', dimes)
    run(1.5)
    expect(g.work()).toEqual({ dimes: 0, pennies: 0 })
    g.send('up', dimes)
    g.press(NAME.dime)
    g.press(NAME.dime)
    expect(g.work()).toEqual({ dimes: 3, pennies: 0 })
    const flying = () => g.root.getElementById('art')?.lastElementChild?.innerHTML
    expect(flying()).not.toBe('')
    g.press('Submit')
    expect(flying()).toBe('')
  })

  it('SH-31: a coin in the tray can be seen and taken back in a short window too', () => {
    for (const window of [
      [360, 640],
      [412, 780],
      [640, 360],
    ] as const) {
      const g = open(part, { window, kept: at35({ dimes: 2, pennies: 3 }) })
      expect(g.key(NAME.dimeBack).h, String(window)).toBeGreaterThan(60)
      g.game.stop()
    }
  })

  it.each(
    [...Object.values(WINDOWS), [568, 320] as const, [360, 640] as const].map(
      (w) => [w.join(' by '), w] as const,
    ),
  )(
    'CC-01, CC-04: the strip says it is what is paid, and each coin’s mark what it is a part of: %s',
    (_, window) => {
      for (const [level, id, work] of [
        [1, '30;9+9;0+0', { dimes: 0, pennies: 0 }],
        [4, '47;3+30;2+5', { dimes: 3, pennies: 14 }],
        [5, '112;12+30;0+0', { dimes: 10, pennies: 14 }],
      ] as const) {
        const g = open(part, { window, kept: kept(level, id, { work }) })
        const both = (): void => {
          standsApart(g, NAME.strip, window)
          standsApart(g, NAME.part, window, { times: 2 })
        }
        both()
        if (level > 1) {
          g.press('Submit')
          run(8)
          both()
        }
        g.game.stop()
      }
    },
  )

  it('CC-05: has nothing to submit until the player has changed something', () => {
    const g = open(part, { kept: kept(4, '47;3+30;2+5') })
    expect(g.key('Submit').node.disabled).toBe(true)
    g.press(NAME.penny)
    expect(g.key('Submit').node.disabled).toBe(false)
    g.press(NAME.pennyBack)
    expect(g.key('Submit').node.disabled).toBe(true)
  })

  it('CC-05: the lever pays: a tap on it or a pull down is Submit, and until Submit is live it does nothing', () => {
    for (const window of Object.values(WINDOWS)) {
      /** The word under it says where it is. */
      const lever = (g: Stand): readonly [number, number] => {
        const art = g.root.getElementById('art')
        const [left = 0, top = 0, wide = 1] = (art?.getAttribute('viewBox') ?? '')
          .split(' ')
          .map(Number)
        const it = art && inkOf(art).find((i) => i.words === NAME.lever)
        if (!it) throw new Error('no lever')
        const k = window[0] / wide
        return [(it.spot[0] + it.spot[2] / 2 - left) * k, (it.spot[1] - top) * k - 4]
      }
      const over = (g: Stand): boolean => g.labels().includes('Next')
      const g = open(part, { window, kept: kept(1, ROUNDS.fixed[1]) })
      g.tap(lever(g))
      run(8)
      expect(over(g)).toBe(false)
      g.press(NAME.dime)
      run(1)
      const [x, y] = lever(g)
      // Up is no pull.
      g.drag([x, y], [x, y - 90])
      // Nor is one off to the side.
      g.drag([x, y], [x - 60, y + 40])
      run(8)
      expect(over(g)).toBe(false)
      g.drag([x, y], [x + 4, y + 50])
      run(8)
      expect(over(g)).toBe(true)

      const h = open(part, { window, kept: kept(1, ROUNDS.fixed[1]) })
      h.press(NAME.dime)
      run(1)
      h.tap(lever(h))
      run(8)
      expect(over(h)).toBe(true)
    }
  }, 60_000)

  it('says short and over, and draws the price’s line on the tray', () => {
    for (const [pennies, line] of [
      [11, RESULT.short],
      [20, RESULT.over],
    ] as const) {
      const g = open(part, { kept: at35({ dimes: 2, pennies }) })
      g.press('Submit')
      run(8)
      expect(g.line()).toBe(line)
      expect(g.key(NAME.penny).node.disabled).toBe(true)
    }
  })

  /** The coins in the tray, as the pictures of them say: the columns dimes cover, and how many round coins there are. */
  const tray = (g: ReturnType<typeof open>) => {
    const html = g.root.getElementById('art')?.children[1]?.innerHTML ?? ''
    return {
      columns: (html.match(/fill="#cfdae4"/g) ?? []).length,
      dimes: (html.match(/fill="#dfe7ee"/g) ?? []).length,
      pennies: (html.match(/fill="#e09a63"/g) ?? []).length,
      dollars: (html.match(/>one dollar</g) ?? []).length,
      ends: Math.max(
        0,
        ...[...html.matchAll(/<rect x="([\d.]+)"[^>]*#cfdae4/g)].map((m) => Number(m[1])),
      ),
      firstPenny: Number(/<ellipse cx="([\d.]+)"[^>]*#e09a63/.exec(html)?.[1] ?? 0),
    }
  }

  it('CC-02: a dime is a round coin that covers a column, and the pennies make way for it', () => {
    const g = open(part, { kept: at35({ dimes: 1, pennies: 4 }) })
    const before = tray(g)
    expect(before).toMatchObject({ columns: 1, dimes: 1, pennies: 4, dollars: 1 })
    g.press(NAME.dime)
    run(1)
    const after = tray(g)
    expect(after).toMatchObject({ columns: 2, dimes: 2, pennies: 4 })
    const column = after.ends - before.ends
    expect(column).toBeGreaterThan(15)
    expect(after.firstPenny - before.firstPenny).toBeCloseTo(column, 0)
    g.press(NAME.dimeBack)
    run(1)
    expect(tray(g)).toEqual(before)
  })

  it('CC-03: a tap on the tray gives back the sort of coin that lies there', () => {
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window, kept: at35({ dimes: 2, pennies: 13 }) })
      g.tap(g.key(NAME.pennyBack).middle)
      expect(g.work()).toEqual({ dimes: 2, pennies: 12 })
      g.tap(g.key(NAME.dimeBack).middle)
      expect(g.work()).toEqual({ dimes: 1, pennies: 12 })
      run(1)
      // A dime by itself beside pennies takes a finger too (SH-31), and an empty square gives nothing back.
      const [d, n] = [g.key(NAME.dimeBack), g.key(NAME.pennyBack)]
      g.tap([n.x + n.w * 0.25, d.middle[1]]) // the first column of pennies, close to the dime
      expect(g.work()).toEqual({ dimes: 1, pennies: 11 })
      g.press(NAME.penny)
      const column = (n.w * 1.0) / 2
      g.tap([n.x + n.w + 24 + column, d.middle[1]])
      g.tap([n.x + n.w + 24 + column * 4, d.middle[1]])
      expect(g.work()).toEqual({ dimes: 1, pennies: 12 })
      g.game.stop()
    }
  })

  it('CC-02: there is a second dollar only where the price is over one, and all the coins there are fit', () => {
    const g = open(part, { kept: kept(5, '112;12+30;0+0', { work: { dimes: 12, pennies: 30 } }) })
    expect(tray(g)).toMatchObject({ columns: 12, dimes: 12, pennies: 30, dollars: 2 })
    for (const level of LEVELS)
      for (const r of ROUNDS.pool(level))
        expect(worth(r.all), r.id).toBeLessThanOrEqual(r.price > 100 ? 200 : 100)
  })

  it('CC-11: a dozen prizes, never one twice running', () => {
    expect(PRIZES).toHaveLength(12)
    expect(new Set(PRIZES.map((p) => p.name)).size).toBe(12)
    const g = open(part, { kept: kept(1, '30;9+9;0+0') })
    let last = ''
    for (let i = 0; i < 6; i++) {
      const price = Number(/price is (\d+)/.exec(g.said())?.[1])
      for (let d = 0; d < Math.floor(price / 10) && !g.key(NAME.dime).node.disabled; d++)
        g.press(NAME.dime)
      const need = price - 10 * (g.work<{ dimes: number }>()?.dimes ?? 0)
      for (let c = 0; c < need; c++) g.press(NAME.penny)
      g.press('Submit')
      run(0.7)
      g.tap([20, 300]) // a tap hurries it
      run(0.5)
      expect(g.line()).toBe(RESULT.right)
      const prize = /The prize is ([^.]+)\./.exec(g.said())?.[1]
      expect(prize, g.said()).toBeDefined()
      expect(prize).not.toBe(last)
      last = prize ?? ''
      g.press('Next')
      run(1)
    }
  })
})

keepsTheRules('coin-counter', COINS, words, (g) => {
  g.press(NAME.penny)
})
