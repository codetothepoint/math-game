// specs/stalls/w04-weigh-station.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { comma } from '../../src/stalls/shop/tens.ts'
import * as part from '../../src/stalls/weigh-station/open.ts'
import { rise } from '../../src/stalls/weigh-station/road.ts'
import {
  caught,
  dipsOf,
  ROUNDS,
  rollsTo,
  shown,
  side,
  stepOf,
  topOf,
  type Stuck,
} from '../../src/stalls/weigh-station/rounds.ts'
import { WEIGH } from '../../src/stalls/weigh-station/view.ts'
import * as words from '../../src/stalls/weigh-station/words.ts'
import { widthOf } from '../../src/stalls/bakery/view/writing.js'
import { keepsTheRules } from '../shop-rules.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { LABEL, NAME, RESULT } = words
const L1 = '100:230,370,480'
const L2 = '1000:2300,3482,5810'
const L4 = '1000:2500,3499,4250'
const L5 = '47362'
type Work = { to: (number | null)[] }
const to = (g: Stand) => g.work<Work>()?.to
const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
const at = (level: number, id: string, sent: (number | null)[]) =>
  kept(level, id, { work: { to: sent } })
const roundOf = (level: 1 | 2 | 3 | 4 | 5, id: string): Stuck => {
  const r = ROUNDS.pool(level).find((s) => s.id === id)
  if (!r) throw new Error(`no round ${id}`)
  return r
}
/** What is right, for every truck. */
const right = (s: Stuck): number[] => s.trucks.map((t, i) => rollsTo(t.at, stepOf(s, i)))
/** Submits, and goes to the end of what it shows at once: that is the same end (SH-04), which a test of its own checks. */
const settle = (g: Stand): void => {
  g.press('Submit')
  run(0.7)
  g.tap([500, 150])
  run(0.1)
}
/** The card with a number on it, by its place among the cards. */
const card = (g: Stand, i: number) => {
  const k = g.all(/^(Tow truck for|Leave|Bring back)/)[i]
  if (!k) throw new Error(`no card ${String(i)}`)
  return k
}
/** Where a dip is: from its key, which is there once a tow truck is in hand. */
const dip = (g: Stand, n: number) => g.key(new RegExp(`(Dip at|Send it to) ${comma(n)}$`)).middle

describe('the rounds (WS §4)', () => {
  it('WS-05: a truck rolls to the nearest dip, and on from the very top', () => {
    expect(rollsTo(3482, 1000)).toBe(3000)
    expect(rollsTo(3499, 1000)).toBe(3000)
    expect(rollsTo(3500, 1000)).toBe(4000)
    expect(rollsTo(3501, 1000)).toBe(4000)
    expect(rollsTo(3649, 100)).toBe(3600)
    expect(rollsTo(3650, 100)).toBe(3700)
    expect(rollsTo(3962, 100)).toBe(4000)
    expect([10_000, 1000, 100].map((s) => rollsTo(47_362, s))).toEqual([50_000, 47_000, 47_400])
    expect([3499, 3500, 3501].map((v) => side(v, 1000))).toEqual([-1, 0, 1])
    expect(topOf(3482, 1000)).toBe(3500)
    // Against how far it is to each, over a whole road.
    for (let v = 1000; v < 3000; v++) {
      const [back, on] = [v % 1000, 1000 - (v % 1000)]
      expect(rollsTo(v, 1000), String(v)).toBe(back < on ? v - back : v + on)
    }
  })

  it('WS-15 to WS-19, WS-23: every round keeps every promise of its level', () => {
    for (const level of LEVELS)
      for (const s of ROUNDS.pool(level)) {
        const { trucks, roads } = s
        const where = trucks.map((t, i) => side(t.at, stepOf(s, i)))
        const past = trucks.map((t, i) => (t.at % stepOf(s, i)) / stepOf(s, i))
        const goes = right(s)
        const pairs = trucks.flatMap((a, i) =>
          trucks.slice(i + 1).map((b, j) => ({ a, b, i, j: i + 1 + j })),
        )
        const digits = [3, 4, 4, 4, 5][level - 1]
        const bad = [
          trucks.length !== 3,
          trucks.some((t) => String(t.at).length !== digits || t.at === 362 || t.at === 350),
          roads.length !== (level === 5 ? 3 : 1),
          s.tops !== level >= 4,
          roads.some(
            (r) => (r.dips !== 5 && r.dips !== 6) || r.first < r.step || r.first % r.step !== 0,
          ),
          // The dips on either side of every truck, and one more.
          roads.some((r, k) => {
            const all = dipsOf(r)
            const mine = trucks.filter((t) => t.road === k)
            const need = new Set(
              mine.flatMap((t) => [t.at - (t.at % r.step), t.at - (t.at % r.step) + r.step]),
            )
            return ![...need].every((n) => all.includes(n)) || need.size >= all.length
          }),
          !where.includes(-1) || !where.some((w) => w >= 0),
          level < 4 && where.includes(0),
          // Never on a sign's own number: there is nothing to work out.
          trucks.some((t, i) => t.at % stepOf(s, i) === 0),
          level === 1 && trucks.some((t) => Math.abs((t.at % 100) - 50) < 10),
          level === 2 && !trucks.some((t) => t.at % 1000 >= 450 && t.at % 1000 < 500),
          level === 3 && !goes.some((n) => n % 1000 === 0),
          level === 4 && where.filter((w) => w === 0).length !== 1,
          level === 4 && !past.some((p) => p >= 0.43 && p < 0.5),
          past.some((p) => p < 0.1 || p > 0.9),
          level < 5 && pairs.some(({ a, b, i }) => Math.abs(a.at - b.at) * 2 < stepOf(s, i)),
          level < 5 &&
            pairs.some(({ i, j }) => goes[i] === goes[j] && where[i]! < 0 === where[j]! < 0),
          level === 5 && (new Set(goes).size !== 3 || new Set(trucks.map((t) => t.at)).size !== 1),
          !caught(s, goes).every(Boolean),
        ]
        expect(bad.indexOf(true), `${String(level)}: ${s.id}`).toBe(-1)
      }
  })

  it('starts each level with the round the spec gives', () => {
    expect(ROUNDS.fixed).toEqual({ 1: L1, 2: L2, 3: '100:3649,3782,3962', 4: L4, 5: L5 })
  })

  it('WS-17: seeing where one truck goes leaves the others to work out', () => {
    // Every way round comes up, and none so often that it could be guessed.
    for (const level of LEVELS) {
      const ways = new Map<string, number>()
      const pool = ROUNDS.pool(level)
      for (const s of pool) {
        const way = s.trucks.map((t, i) => (side(t.at, stepOf(s, i)) < 0 ? '<' : '>')).join('')
        ways.set(way, (ways.get(way) ?? 0) + 1)
      }
      expect(ways.size, String(level)).toBe(6)
      expect(Math.max(...ways.values()), String(level)).toBeLessThan(pool.length / 3)
    }
  })

  it('level 4 has both sizes of hill, and level 5 some trucks on the very top', () => {
    const steps = new Set(ROUNDS.pool(4).map((s) => stepOf(s, 0)))
    expect(steps).toEqual(new Set([100, 1000]))
    expect(ROUNDS.pool(5).some((s) => side(s.trucks[2]!.at, 100) === 0)).toBe(true)
  })

  it('catches a truck only in the dip it rolls to, a step either side of it as well', () => {
    const s = roundOf(2, L2)
    expect(caught(s, [2000, 3000, 6000])).toEqual([true, true, true])
    expect(caught(s, [3000, 4000, 5000])).toEqual([false, false, false])
    expect(caught(s, [2000, 2000, null])).toEqual([true, false, false])
    // WS-10: the first that got away, or the one nearest a top.
    expect(shown(s, [true, true, true])).toBe(1)
    expect(shown(s, [true, true, false])).toBe(2)
    expect(shown(roundOf(4, L4), [true, true, true])).toBe(0)
  })

  it('WS-01: the road is lowest at every dip and highest halfway between', () => {
    for (let k = 0; k < 5; k++) {
      expect(rise(k, 5)).toBeCloseTo(0)
      if (k < 4) expect(rise(k + 0.5, 5)).toBeCloseTo(1)
      expect(rise(k + 0.2, 5)).toBeCloseTo(rise(k - 0.2, 5))
    }
  })
})

describe('the road', () => {
  for (const [shape, window] of Object.entries({ ...WINDOWS, low: [568, 320] as const }))
    it(`WS-03: a tow truck is dragged to a dip and on to another, tapped there, and sent home (${shape})`, () => {
      const g = open(part, { window, kept: kept(2, L2) })
      expect(g.key('Submit').node.disabled).toBe(true)
      g.drag(card(g, 0).middle, dip(g, 2000))
      expect(to(g)).toEqual([2000, null, null])
      expect(g.said()).toBe('Waiting at 2,000 for the truck at 2,300. 2,300 is about 2,000.')
      expect(g.key('Submit').node.disabled).toBe(true)
      // By taps: the card, then the dip.
      g.tap(card(g, 1).middle)
      expect(g.said()).toBe('Tow truck for the truck at 3,482. Where to?')
      g.tap(dip(g, 4000))
      expect(to(g)).toEqual([2000, 4000, null])
      // Out of its dip again, by its wheels, and into the one beside.
      const [x, y] = dip(g, 4000)
      const low = g.key(/Dip at 4,000/)
      g.drag([x, low.y + low.h * 0.55], [dip(g, 3000)[0], y])
      expect(to(g)).toEqual([2000, 3000, null])
      g.tap(card(g, 2).middle)
      g.tap(dip(g, 6000))
      expect(to(g)).toEqual([2000, 3000, 6000])
      expect(g.key('Submit').node.disabled).toBe(false)
      // Taken by its card, and put back on it.
      g.tap(card(g, 2).middle)
      g.tap(card(g, 2).middle)
      expect(to(g)).toEqual([2000, 3000, null])
      expect(g.key('Submit').node.disabled).toBe(true)
      // Dropped off the road, it goes home too.
      g.drag([dip(g, 3000)[0], low.y + low.h * 0.55], card(g, 1).middle)
      expect(to(g)).toEqual([2000, null, null])
    })

  it('WS-24: a tap on ≈ or on the umbrella says what it means, and moves nothing', () => {
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window, kept: kept(1, L1) })
      const all = g.all(/^Tow truck for/)
      const c = all[1]
      if (!c) throw new Error('no card')
      const means = (): boolean => art(g).includes(words.MEANS.about.shown)
      /** Looks for it from the card's foot up, putting back whatever is taken on the way. */
      const find = (): readonly [number, number] => {
        for (let y = c.y + c.h - 6; y > c.y; y -= 6)
          for (let x = c.x + 4; x < c.x + c.w; x += 8) {
            g.tap([x, y])
            run(0.05)
            if (means()) return [x, y]
            const [back] = g.all(/^Leave/)
            back?.node.click()
          }
        throw new Error('no sign')
      }
      const [x, y] = find()
      expect(g.all(/^Leave/)).toHaveLength(0)
      expect(to(g) ?? [null, null, null]).toEqual([null, null, null])
      // Another touch puts it away, and does what it does.
      g.tap([c.x + c.w - 10, c.y + 12])
      run(0.05)
      expect(means()).toBe(false)
      expect(g.all(/^Leave/)).toHaveLength(1)
      g.key(/^Leave/).node.click()
      g.tap([x, y])
      run(0.05)
      expect(means()).toBe(true)
      // Taking a truck from the keyboard puts it away too.
      card(g, 0).node.click()
      run(0.05)
      expect(means()).toBe(false)
      // With a tow truck in hand it is a card like any other.
      g.tap([x, y])
      run(0.05)
      expect(means()).toBe(false)

      const h = open(part, { window, kept: at(1, L1, [300, 400, 500]) })
      settle(h)
      run(12)
      expect(art(h)).not.toContain('This truck got away')
      let found = false
      for (let yy = 4; yy < window[1] && !found; yy += 12)
        for (let xx = 4; xx < window[0] && !found; xx += 12) {
          h.tap([xx, yy])
          run(0.04)
          found = art(h).includes('This truck got away')
        }
      expect(found).toBe(true)
      // The next round has nothing up from this one.
      h.press('Next')
      run(1)
      expect(art(h)).not.toContain('got away')
    }
  }, 60_000)

  it('WS-03: more than one waits in one dip, and either can be taken out of it', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(4, L4, [3000, 3000, 4000]) })
    g.tap(card(g, 1).middle)
    g.tap(dip(g, 2000))
    expect(to(g)).toEqual([3000, 2000, 4000])
    const d = g.key(/Dip at 3,000/)
    g.drag([d.middle[0], d.y + d.h * 0.55], dip(g, 5000))
    expect(to(g)).toEqual([5000, 2000, 4000])
  })

  it('WS-03: a tow truck comes back when the finger is taken away from it', () => {
    const g = open(part, { kept: kept(2, L2) })
    g.send('down', card(g, 0).middle)
    g.send('move', dip(g, 2000))
    run(0.1)
    expect(g.root.getElementById('art')?.innerHTML).toContain('rotate(-5)') // in the hand
    g.send('cancel', dip(g, 2000))
    run(0.2)
    expect(g.root.getElementById('art')?.innerHTML).not.toContain('rotate(-5)')
    expect(to(g)).toEqual([null, null, null])
    g.tap(dip(g, 2000)) // with nothing in hand a dip does nothing
    expect(to(g)).toEqual([null, null, null])
  })

  it('a drag that the window breaks off is no tap on the card it ends on', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(2, L2, [2000, null, null]) })
    const from = dip(g, 2000)
    g.send('down', [from[0], from[1] + 14])
    g.send('move', [from[0] + 60, from[1] + 60])
    window.dispatchEvent(new Event('resize'))
    run(0.1)
    g.send('up', card(g, 1).middle)
    run(0.1)
    expect(to(g)).toEqual([2000, null, null])
    expect(g.all(/^Send it to/)).toHaveLength(0)
  })

  it('SH-31: the letters on the cards and the signs are never too small to read', () => {
    for (const window of [...Object.values(WINDOWS), [568, 320], [360, 640]] as const)
      for (const [level, id] of [
        [1, L1],
        [2, L2],
        [5, L5],
      ] as const) {
        const g = open(part, { window, kept: kept(level, id) })
        const svg = g.root.getElementById('art')!
        const units = Number(svg.getAttribute('viewBox')?.split(' ')[2]) / window[0]
        for (const t of svg.querySelectorAll('text'))
          expect(
            Number(t.getAttribute('font-size')) / units,
            `${String(window)} ${t.textContent}`,
          ).toBeGreaterThan(12.9)
        g.game.stop()
      }
  })

  /** Every word and number that is drawn and can be seen: what it says, and where. */
  const seen = (g: Stand) =>
    [...g.root.querySelectorAll<SVGTextElement>('#art text')]
      .filter((t) => {
        for (let e: Element | null = t; e; e = e.parentElement)
          if (e.getAttribute('opacity') !== null && Number(e.getAttribute('opacity')) < 0.05)
            return false
        return true
      })
      .map((t) => {
        const [x, y, size] = ['x', 'y', 'font-size'].map((k) => Number(t.getAttribute(k)))
        const text = t.textContent
        const w = widthOf(text, size!, 700)
        const left = t.getAttribute('text-anchor') === 'middle' ? x! - w / 2 : x!
        return { text, x: left, y: y! - size! * 0.72, w, h: size! * 0.72 }
      })
  const touching = (g: Stand): string[] => {
    const all = seen(g)
    return all.flatMap((a, i) =>
      all
        .slice(i + 1)
        .filter(
          (b) =>
            a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5,
        )
        .map((b) => `${a.text} on ${b.text}`),
    )
  }
  const SIZES = [...Object.values(WINDOWS), [568, 320], [360, 640]] as const
  it('WS-02, WS-05: what each number on a card is stands with it, and "halfway" on every hill, on no other word', () => {
    for (const window of SIZES)
      for (const [level, id, sent] of [
        [1, L1, [200, 400, 500]],
        [2, L2, [2000, 3000, 6000]],
        [4, L4, [3000, 3000, 4000]],
        [5, L5, [50_000, 47_000, 47_400]],
      ] as const)
        for (const to of [[null, null, null], sent]) {
          const g = open(part, { window, kept: at(level, id, [...to]) })
          run(1)
          const said = seen(g).map((t) => t.text)
          const count = (...any: string[]) => said.filter((t) => any.includes(t)).length
          const where = `${String(window)} ${id}`
          expect(count(LABEL.from, LABEL.near), where).toBe(3)
          expect(count(LABEL.to, LABEL.till), where).toBe(3)
          // The shorter words are for the smallest window alone.
          if (window[0] !== 568) expect(count(LABEL.near, LABEL.till), where).toBe(0)
          expect(count(LABEL.top), where).toBe(level < 4 ? 0 : level === 4 ? 4 : 12)
          expect(touching(g), where).toEqual([])
          g.game.stop()
        }
  })

  it('WS-10: the reason names the middle and both distances, on no other word', () => {
    for (const window of SIZES)
      for (const [level, id, sent] of [
        [1, L1, [200, 300, 500]],
        [2, L2, [2000, 4000, 6000]],
        [4, L4, [2000, 3000, 4000]],
        [5, L5, [40_000, 47_000, 47_400]],
      ] as const) {
        const g = open(part, { window, kept: at(level, id, [...sent]) })
        settle(g)
        const said = seen(g).map((t) => t.text)
        const where = `${String(window)} ${id}`
        expect(
          said.filter((t) => t === LABEL.far),
          where,
        ).toHaveLength(2)
        expect(
          said.filter((t) => t === LABEL.top),
          where,
        ).toHaveLength(1)
        expect(touching(g), where).toEqual([])
        g.game.stop()
      }
  })

  it('SH-33: every move can be made with the keys, which say what is where', () => {
    const g = open(part, { kept: kept(2, L2) })
    expect(g.said()).toBe(
      'Catch each truck at the nearest sign. Three trucks are stuck, at 2,300, 3,482 and 5,810. There is a dip with a sign at every thousand, from 1,000 to 6,000, with a hill between them.',
    )
    expect(g.key(NAME.dip(3000)).node.disabled).toBe(true)
    g.press(/^Tow truck for the truck at 3,482, not sent yet/)
    expect(g.labels()).toContain('Leave the tow truck for the truck at 3,482')
    g.press('Send it to 3,000')
    expect(to(g)).toEqual([null, 3000, null])
    g.press('Tow truck for the truck at 3,482, waiting at 3,000')
    g.press('Bring back the tow truck for the truck at 3,482')
    expect(to(g)).toEqual([null, null, null])
    expect(g.said()).toBe(NAME.back)
  })

  it('WS-05: from level 4 a sign on every top, and the words, say which way the very top goes', () => {
    const g = open(part, { kept: kept(4, L4) })
    expect(g.said()).toContain(
      'A truck exactly halfway, on the very top, rolls on, up the numbers.',
    )
    expect(g.root.getElementById('art')?.innerHTML.split('#ffd23f').length).toBeGreaterThan(4)
    const without = open(part, { kept: kept(2, L2) })
    expect(without.root.getElementById('art')?.innerHTML).not.toContain('#ffd23f')
    expect(without.said()).not.toContain('very top')
  })

  it('WS-18: with three roads each tow truck stays on its own', () => {
    for (const window of [WINDOWS.wide, WINDOWS.square, WINDOWS.tall]) {
      const g = open(part, { window, kept: kept(5, L5) })
      expect(g.said()).toContain('Three trucks are stuck at 47,362, each on a road of its own.')
      expect(g.all(/^(Dip|Send)/)).toHaveLength(0)
      g.press(/47,362 on the thousands road/)
      expect(g.all(/^Send it to 4\d,000$/)).toHaveLength(5)
      g.press('Send it to 47,000')
      g.press(/^Tow truck .* on the ten thousands road/)
      const [x, y] = dip(g, 50_000)
      g.press('Leave the tow truck for the truck at 47,362 on the ten thousands road')
      // Let go over another road, it still goes to a dip of its own.
      g.drag(card(g, 0).middle, [x, y + 60])
      expect(to(g)).toEqual([50_000, 47_000, null])
      g.game.stop()
    }
  })

  it('nothing before Submit shows where a truck is, or whether it will be caught', () => {
    for (const [level, id, sent] of [
      [2, L2, [2000, 3000, 6000]],
      [2, L2, [2000, 4000, 6000]],
      [5, L5, [50_000, 48_000, 47_400]],
    ] as const) {
      const g = open(part, { window: WINDOWS.wide, kept: at(level, id, [...sent]) })
      run(1)
      const s = roundOf(level, id)
      // Each number once, on its card; no marker on the road, and no math beyond what was sent.
      for (const t of s.trucks)
        expect(art(g).split(comma(t.at)).length - 1).toBe(level === 5 ? 3 : 1)
      expect(art(g)).not.toMatch(/[<>=]/)
      g.game.stop()
    }
    // The road looks the same whichever dips are right.
    const road = (id: string): string => {
      const g = open(part, { window: WINDOWS.wide, kept: kept(2, id) })
      return g.root.querySelectorAll('#art > g')[1]?.innerHTML ?? ''
    }
    const twin = ROUNDS.pool(2).find((s) => {
      const [a, b] = [s, roundOf(2, L2)]
      return (
        a.id !== b.id &&
        a.roads[0]!.first === b.roads[0]!.first &&
        a.roads[0]!.dips === b.roads[0]!.dips
      )
    })
    expect(twin).toBeDefined()
    expect(road(L2)).toContain('3,000')
    expect(road(twin!.id)).toBe(road(L2))
  })
})

describe('the result (WS §3)', () => {
  it('catches every truck, says so, and shows the hill of the one nearest a top', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(2, L2, [2000, 3000, 6000]) })
    g.press('Submit')
    run(12)
    expect(g.line()).toBe(RESULT.right)
    expect(g.said()).toBe(
      `The truck at 2,300 rolls back to 2,000, and is caught. The truck at 3,482 rolls back to 3,000, and is caught. The truck at 5,810 rolls on to 6,000, and is caught. ${RESULT.right}`,
    )
    expect(art(g)).toContain('3,482 < 3,500')
    expect(art(g)).toContain('482')
    expect(art(g)).toContain('518')
    expect(g.all(/^(Tow truck|Dip|Send)/)).toHaveLength(0)
    expect(g.played.filter((s) => s === 'splash')).toHaveLength(0)
  })

  it('PT-04: the ones that were right are ticked, one after another, also when one gets away', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(2, L2, [2000, 4000, 6000]) })
    g.press('Submit')
    const ticks = (): number =>
      [...(g.root.getElementById('art')?.querySelectorAll('ellipse[fill="#2f9e44"]') ?? [])].length
    const seen: number[] = []
    for (let i = 0; i < 16; i++) {
      run(0.5)
      seen.push(ticks())
    }
    expect(seen[0]).toBe(0)
    // On the truck and on its card; at the end on the cards alone, or on both where they are still seen.
    expect(seen).toContain(2)
    expect(Math.max(...seen)).toBeGreaterThanOrEqual(3)
    expect(g.line()).toBe(RESULT.away)
    expect(g.said()).toContain('The truck at 3,482 rolls back to 3,000, into the puddle.')
    expect(art(g)).toContain('3,482 < 3,500')
    expect(g.played).toContain('splash')
  })

  it('WS-10: past the top the sign turns round, and on the very top both ways are as long', () => {
    for (const [level, id, sent, math, far] of [
      [1, L1, [200, 300, 500], '370 > 350', ['70', '30']],
      [4, L4, [2000, 3000, 4000], '500 = 500', ['500', '500']],
      [5, L5, [40_000, 47_000, 47_400], '47,362 > 45,000', ['7,362', '2,638']],
    ] as const)
      for (const window of [WINDOWS.wide, WINDOWS.tall]) {
        const g = open(part, { window, kept: at(level, id, [...sent]) })
        settle(g)
        expect(g.line()).toBe(RESULT.away)
        expect(art(g)).toContain(math)
        for (const n of far) expect(art(g)).toContain(n)
        g.game.stop()
      }
  })

  it('each truck stands where its number is once the fog has lifted', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(2, L2, [2000, 3000, 6000]) })
    g.press('Submit')
    run(1.1)
    const art = g.root.getElementById('art')!
    const xs = (sel: string): number[] =>
      [...art.querySelectorAll(sel)].map((t) => Number(t.getAttribute('x')))
    const texts = (n: string): number[] =>
      [...art.querySelectorAll('text')]
        .filter((t) => t.textContent === n)
        .map((t) => Number(t.getAttribute('x')))
    expect(xs('text').length).toBeGreaterThan(5)
    const [two, three] = [texts('2,000')[0]!, texts('3,000')[0]!]
    const unit = three - two
    // The marker behind it: the first text of its number, on the road.
    for (const v of [2300, 3482, 5810])
      expect((texts(comma(v))[0]! - two) / unit).toBeCloseTo((v - 2000) / 1000, 1)
    // The truck itself, by the middle of its wheels.
    const trucks = [...art.querySelectorAll('g[transform*="rotate"]')]
      .filter((t) => t.innerHTML.includes('#e2ac6c'))
      .map((t) => Number(/translate\((\S+)/.exec(t.getAttribute('transform') ?? '')?.[1]))
    expect(trucks.length).toBeGreaterThanOrEqual(3)
    for (const v of [2300, 3482, 5810]) {
      const x = two + (unit * (v - 2000)) / 1000
      expect(Math.min(...trucks.map((t) => Math.abs(t - x)))).toBeLessThan(unit * 0.01)
    }
  })

  it('is over soon: about two seconds for each truck, and a moment for the fog and the reason', () => {
    for (const [level, id, sent] of [
      [2, L2, [2000, 3000, 6000]],
      [2, L2, [3000, 4000, 5000]],
      [5, L5, [40_000, 48_000, 47_300]],
    ] as const) {
      const g = open(part, { window: WINDOWS.wide, kept: at(level, id, [...sent]) })
      g.press('Submit')
      let t = 0
      for (; !g.labels().includes('Next') && t < 20; t += 0.1) run(0.1)
      expect(t, id).toBeGreaterThan(4)
      expect(t, id).toBeLessThan(8.5)
      g.game.stop()
    }
  }, 20_000)

  it('the line is right however many got away: it is about the one that is shown', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(2, L2, [3000, 4000, 5000]) })
    settle(g)
    expect(g.line()).toBe('Not yet. Look which way this truck rolled.')
    // One hill, with the first that got away on it, and only its two dips.
    expect(art(g)).toContain('2,300 < 2,500')
    expect(art(g)).not.toContain('< 3,500')
  })

  it('SH-04, SH-34: comes to the same end hurried, or with reduce motion on', () => {
    for (const sent of [
      [2000, 4000, 6000],
      [2000, 3000, 6000],
    ]) {
      const end = (calm: boolean, hurried: boolean): string => {
        const g = open(part, { calm, window: WINDOWS.wide, kept: at(2, L2, sent) })
        g.press('Submit')
        if (hurried) {
          run(0.8)
          g.tap([500, 150])
        } else run(9)
        run(0.1)
        const out = [g.line(), art(g)].join('|')
        g.game.stop()
        return out
      }
      const slow = end(false, false)
      expect(end(false, true)).toBe(slow)
      expect(end(true, false)).toBe(slow)
    }
  }, 20_000)
})

describe('what is kept', () => {
  it('SH-08: comes back to what was sent, and puts away what doesn’t fit the round', () => {
    const g = open(part, { kept: at(2, L2, [2000, null, 6000]) })
    expect(to(g)).toEqual([2000, null, 6000])
    expect(g.labels()).toContain('Tow truck for the truck at 2,300, waiting at 2,000')
    for (const odd of [
      { to: [2000, 3000] },
      { to: [2000, 3000, 6000, 1000] },
      { to: [2500, null, null] },
      { to: [9000, null, null] },
      { to: ['2000', null, null] },
      { to: 'x' },
      { to: null },
    ]) {
      const o = open(part, { kept: kept(2, L2, { work: odd }) })
      expect(to(o)).toEqual([null, null, null])
      expect(o.key('Submit').node.disabled).toBe(true)
      o.game.stop()
    }
  })

  it('goes from three roads back to one with nothing left of them', () => {
    const g = open(part, { kept: at(5, L5, [40_000, 48_000, 47_300]) })
    settle(g)
    g.press('Again')
    run(0.2)
    expect(to(g)).toEqual([null, null, null])
    expect(art(g)).toContain('60,000')
    g.game.stop()
    // A fall to level 4 has one road.
    const down = open(part, {
      kept: kept(5, L5, { work: { to: [40_000, 48_000, 47_300] } }, { fall: 2, level: 5 }),
    })
    settle(down)
    down.press('Next')
    run(0.2)
    expect(down.state()).toMatchObject({ level: 4 })
    const all = down.root.querySelectorAll('#art > g')[1]?.children
    const drawn = [...(all ?? [])].filter((r) => (r.textContent ?? '') !== '')
    expect(drawn).toHaveLength(1)
  })
})

keepsTheRules('weigh-station', WEIGH, words, (g) => {
  for (let i = 0; i < 3; i++) {
    const next = g.all(/^Tow truck for .* not sent yet$/)[0]
    if (!next) return
    next.node.click()
    g.all(/^Send it to/)[0]?.node.click()
  }
})
