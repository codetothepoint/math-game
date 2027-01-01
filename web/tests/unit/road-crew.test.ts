// specs/stalls/w04-road-crew.md §4: the rounds, every one tried in every way there is, and when the roads can be opened.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { shifted, stepped } from '../../src/stalls/road-crew/hold.ts'
import type { Peg, Road } from '../../src/stalls/road-crew/geo.ts'
import {
  fresh,
  judge,
  laid,
  may,
  readWork,
  ROUNDS,
  served,
  type Job,
  type Work,
} from '../../src/stalls/road-crew/rounds.ts'
import {
  CARD,
  footOf,
  LESSONS,
  DRY,
  NAME,
  OPENINGS,
  RAY,
  REAL,
  RESULT,
  ruleOf,
  SIGN,
  TAG,
} from '../../src/stalls/road-crew/words.ts'
import { spoken } from '../../src/stalls/shop/board.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { freshShop, finish, nextPlay } from '../../src/stalls/shop/state.ts'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import {
  ALL,
  answer,
  between,
  crossAt,
  holds,
  inWater,
  isDone,
  jobOf,
  long,
  LOW,
  nameOf,
  over,
  planOf,
  ways,
  type Size,
} from '../road-crew-hands.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
afterAll(putBack)
const SPEC = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../../../specs/stalls/w04-road-crew.md'),
  'utf8',
).replaceAll('’', "'")
const every = (f: (j: Job) => void): void => {
  for (const level of LEVELS) for (const j of ROUNDS.pool(level)) f(j)
}
const solution = (j: Job): readonly Road[] => laid(j, answer(j))
const apartOf = (r: Road, s: Road): number =>
  Math.abs((r.b[0] - r.a[0]) * (s.a[1] - r.a[1]) - (r.b[1] - r.a[1]) * (s.a[0] - r.a[0])) / long(r)

describe('the rounds (RC-15 to RC-22)', () => {
  it('RC-21: twelve and more at each level, each its own', () => {
    for (const level of LEVELS) {
      const all = ROUNDS.pool(level)
      expect(all.length, String(level)).toBeGreaterThanOrEqual(12)
      const red = (j: Job): string => nameOf(j.roads[0]!)
      expect(new Set(all.map((j) => j.homes.join('|'))).size).toBe(all.length)
      expect(new Set(all.map(red)).size).toBeGreaterThanOrEqual(8)
      expect(new Set(all.map((j) => j.homes.length)).size).toBeGreaterThan(1)
      for (const j of all) {
        expect(j.homes.length, j.id).toBeGreaterThanOrEqual(4)
        expect(j.homes.length, j.id).toBeLessThanOrEqual(7)
        expect(new Set(j.homes.map(String)).size).toBe(j.homes.length)
      }
    }
  })
  it('RC-21: each can be finished, and where the spec says so in one way only', () => {
    every((j) => {
      const all = ways(j)
      const swap = (j.level === 2 && j.roads.length === 4) || j.id === ROUNDS.fixed[3]
      expect(all.length, j.id).toBe(swap ? 2 : 1)
      for (const w of all) {
        const work = { at: w.flatMap((r) => (r.built ? [] : [[r.a, r.b] as const])) }
        expect(judge(j, work).done, j.id).toBe(true)
      }
      // Two that can change places are the same roads.
      if (swap) expect(all[0]!.map(nameOf).sort().join()).toBe(all[1]!.map(nameOf).sort().join())
    })
  })
  it('RC-21: none is finished at first, no rule is kept, and at most one house is awake', () => {
    every((j) => {
      const is = judge(j, fresh(j))
      expect([is.done, is.rules.some(Boolean)], j.id).toEqual([false, false])
      expect(is.homes.filter(Boolean).length, j.id).toBeLessThanOrEqual(1)
      if (j.roads[0]!.built) expect(is.homes.filter(Boolean).length, j.id).toBe(1)
      for (const r of j.roads) expect(r.built || may(j, r, r.a, r.b), j.id).toBe(true)
    })
  })
  it('RC-15: level 1 lies along the rows, one beside Red and one across, of either color', () => {
    const how = new Set<string>()
    for (const j of ROUNDS.pool(1)) {
      for (const r of solution(j)) expect(r.a[0] === r.b[0] || r.a[1] === r.b[1], j.id).toBe(true)
      expect(j.rules.map((r) => r.is).sort()).toEqual(['beside', 'square'])
      how.add(j.roads[j.rules.find((r) => r.is === 'beside')!.who]!.hue)
    }
    expect([...how].sort()).toEqual(['Blue', 'Yellow'])
  })
  it('RC-16: level 2 is slanted, with three roads first and four after one is done', () => {
    for (const j of ROUNDS.pool(2)) {
      for (const r of solution(j)) {
        expect(r.a[0] !== r.b[0] && r.a[1] !== r.b[1], j.id).toBe(true)
        if (r.hue === 'Purple') expect(j.rules.at(-1)).toMatchObject({ is: 'beside' })
      }
    }
    const random = seededRandom(5)
    let s = { ...freshShop(), level: 2 as const, met: [1 as const] }
    const roads: number[] = []
    for (let i = 0; i < 3; i++) {
      const play = nextPlay(s, ROUNDS, random)
      roads.push(jobOf(2, play.id).roads.length)
      if (i < 2) s = finish(s, play, true).state as never
    }
    expect(roads).toEqual([3, 4, 4])
    for (let i = 0; i < 20; i++)
      expect(jobOf(2, nextPlay({ ...s, climb: 0 }, ROUNDS, random).id).roads.length).toBe(3)
  })
  it('RC-17: level 3 has one green ray from the pond, that crosses a road or runs beside one', () => {
    const how = new Set<string>()
    for (const j of ROUNDS.pool(3)) {
      const rays = j.roads.filter((r) => r.sort === 'ray')
      expect(rays.map((r) => r.hue)).toEqual(['Green'])
      expect(j.pond).toEqual(rays[0]!.a)
      const g = j.roads.indexOf(rays[0]!)
      how.add(j.rules.find((r) => r.who === g)!.is + String(j.roads.length))
    }
    expect([...how].sort()).toEqual(['beside3', 'square3', 'square4'])
  })
  it('RC-18, RC-19: level 4 has a river beside Red, a house on a rock in it, and a bridge that is long enough', () => {
    let rays = 0
    for (const j of ROUNDS.pool(4)) {
      const wet = j.homes.filter((h) => inWater(j, h))
      expect(wet.length, j.id).toBe(1)
      const river = { ...j.roads[0]!, a: j.river!.a, b: j.river!.b }
      expect(between(j.roads[0]!, river) % 180).toBeCloseTo(0, 6)
      const way = solution(j)
      const bridge = way.find((r) => r.sort === 'bridge')!
      expect(long(bridge), j.id).toBeLessThanOrEqual(j.most)
      expect(long(bridge), j.id).toBeGreaterThan(j.most - 1)
      expect(over(bridge, wet[0]!), j.id).toBe(true)
      // From one bank to the other.
      const side = (p: Peg): number =>
        Math.sign(
          (river.b[0] - river.a[0]) * (p[1] - river.a[1]) -
            (river.b[1] - river.a[1]) * (p[0] - river.a[0]),
        )
      expect(side(bridge.a) * side(bridge.b)).toBe(-1)
      const ray = way.find((r) => r.sort === 'ray')
      if (!ray) continue
      rays++
      const blue = way.find((r) => r.hue === 'Blue')!
      expect(crossAt(ray, blue), j.id).not.toBe(null)
      expect(side(ray.a)).toBe(side(blue.a))
    }
    expect(Math.abs(rays * 2 - ROUNDS.pool(4).length)).toBeLessThanOrEqual(1)
  })
  it('RC-20, RC-22: level 5 starts at one pond, and its corners are plainly narrow or wide', () => {
    for (const j of ROUNDS.pool(5)) {
      const way = solution(j)
      for (const r of way.filter((q) => q.hue !== 'Yellow')) {
        expect(r.sort).toBe('ray')
        expect(r.a).toEqual(j.pond)
      }
      expect(j.roads[0]!.built).toBe(true)
      for (const rule of j.rules) {
        const d = between(way[rule.who]!, way[rule.to]!)
        if (rule.is === 'narrow') expect(Math.abs(d - 45), j.id).toBeLessThanOrEqual(25)
        if (rule.is === 'wide') expect(Math.abs(d - 135), j.id).toBeLessThanOrEqual(25)
      }
    }
  })
  it('RC-22: what is beside another is a whole space away', () => {
    every((j) => {
      const way = solution(j)
      for (const rule of j.rules)
        if (rule.is === 'beside')
          expect(apartOf(way[rule.to]!, way[rule.who]!), j.id).toBeGreaterThanOrEqual(1)
    })
  })
  it('RC-04: no road touches a house that it doesn’t go to, as the round begins and when it is done, whichever way the field lies', () => {
    // The corners of a house asleep, and half of what a road and its edges take, where two pegs are 46 apart.
    const house = [
      [-11.3, -3.5],
      [11.3, -3.5],
      [-13.5, -16],
      [13.5, -16],
      [0, -30],
    ] as const
    const half = 11
    const touches = (r: Road, h: Peg, turned: boolean): boolean => {
      const at = ([x, y]: Peg): readonly [number, number] =>
        turned ? [(6 - y) * 46, x * 46] : [x * 46, y * 46]
      const [a, b, c] = [at(r.a), at(r.b), at(h)]
      const d = Math.hypot(b[0] - a[0], b[1] - a[1])
      const [u, v] = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]
      const near = house
        .map(([x, y]) => [c[0] + x - a[0], c[1] + y - a[1]] as const)
        .filter(([x, y]) => r.sort === 'line' || x * u + y * v > 0)
        .filter(([x, y]) => r.sort !== 'bridge' || x * u + y * v < d)
        .map(([x, y]) => y * u - x * v)
      return Math.min(...near) < half && Math.max(...near) > -half
    }
    every((j) => {
      const first = laid(j, fresh(j))
      for (const h of j.homes)
        for (const turned of [false, true]) {
          const where = `${j.id} ${String(h)}`
          for (const r of first)
            if (!over(r, h)) expect(touches(r, h, turned), `${where} ${r.hue}`).toBe(false)
          for (const r of solution(j))
            if (!over(r, h)) expect(touches(r, h, turned), `${where} ${r.hue} done`).toBe(false)
        }
    })
  })
  it('RC-07: where two roads belong at a square corner they cross in sight, in every way to finish and every window', () => {
    every((j) => {
      for (const way of ways(j))
        for (const rule of j.rules.filter((r) => r.is === 'square')) {
          const [x = NaN, y = NaN] = crossAt(way[rule.who]!, way[rule.to]!) ?? []
          const out = Math.max(-x, x - 12, -y, y - 6)
          // No window shows less than half a space round the pegs.
          expect(out, `${j.id} ${String([x, y])}`).toBeLessThanOrEqual(0.5)
        }
    })
    for (const window of [...Object.values(ALL), ...LOW])
      every((j) => {
        const { from, to } = planOf(j, window).sight
        expect(Math.max(from[0], from[1]), String(window)).toBeLessThan(-0.5)
        expect(Math.min(to[0] - 12, to[1] - 6), String(window)).toBeGreaterThan(0.5)
      })
  })
  it('RC-07: two roads that only meet off the field don’t cross: their rule has no tick there', () => {
    const j = ROUNDS.pool(2).find(({ id }) => id.startsWith('red 2,4 5,2'))!
    // They meet at (9.4, -0.9).
    const blue = [
      [10, 0],
      [12, 3],
    ] as const
    const w: Work = { at: [blue, ...fresh(j).at.slice(1)] }
    const rule = j.rules.findIndex((r) => r.is === 'square')
    const at = (window: Size): boolean => judge(j, w, planOf(j, window).sight).rules[rule]!
    expect(at(ALL['wide']!)).toBe(false)
    // There is more grass over the pegs here, and they are seen to cross.
    expect(at(ALL['upright']!)).toBe(true)
  })
  it('says in one sentence which roads are open, the bridge in the middle of it', () => {
    expect(NAME.all(jobOf(4).roads)).toBe('Red, Blue and the bridge are open.')
    for (const level of LEVELS)
      for (const j of ROUNDS.pool(level)) expect(NAME.all(j.roads)).toMatch(/^Red.* are open\.$/)
  })
  it('every house is on just one of the roads, and where roads cross there is none', () => {
    every((j) => {
      for (const h of j.homes)
        expect(solution(j).filter((r) => over(r, h)).length, `${j.id} ${String(h)}`).toBe(1)
    })
  })
})

describe('when they can be opened (RC-04, RC-08)', () => {
  it('is what another geometry says, for a great many places, and one peg either side of the answer', () => {
    const random = seededRandom(11)
    const at = (n: number): number => Math.floor(random() * n)
    every((j) => {
      const try1 = (w: Work): void => {
        const roads = laid(j, w)
        const is = judge(j, w)
        const text = `${j.id} ${JSON.stringify(w)}`
        expect(is.done, text).toBe(isDone(j, roads))
        j.rules.forEach((_, i) => {
          expect(is.rules[i], text).toBe(holds(j, roads, i))
        })
        j.homes.forEach((h, i) => {
          const on = roads.some((r) => over(r, h) && (r.sort === 'bridge' || !inWater(j, h)))
          expect(is.homes[i], text).toBe(on)
          expect(served(j, roads, h)).toBe(on)
        })
      }
      const mine = j.roads.filter((r) => !r.built)
      for (let n = 0; n < 40; n++) {
        const pegs = mine.map((r): readonly [Peg, Peg] => {
          for (;;) {
            const a: Peg = r.sort === 'ray' ? r.a : [at(13), at(7)]
            const b: Peg = [at(13), at(7)]
            if (may(j, r, a, b)) return [a, b]
          }
        })
        try1({ at: pegs })
      }
      const so = answer(j)
      try1(so)
      mine.forEach((r, i) => {
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          const two = so.at[i]!
          const b: Peg = [two[1][0] + dx, two[1][1] + dy]
          if (!may(j, r, two[0], b)) continue
          const to = { at: so.at.map((w, k) => (k === i ? ([two[0], b] as const) : w)) }
          try1(to)
          // On another line it is not finished any more.
          const moved = laid(j, to)
          if (nameOf(moved[j.roads.indexOf(r)]!) !== nameOf(laid(j, so)[j.roads.indexOf(r)]!))
            expect(judge(j, to).done && ways(j).length === 1, j.id).toBe(false)
        }
      })
    })
  })
  it('RC-18: a road in the river keeps the roads shut, and the rock is only reached by the bridge', () => {
    const j = jobOf(4)
    const so = answer(j)
    const [blue, bridge] = so.at
    // Blue right through the rock.
    const wet = {
      at: [
        [
          [4, 1],
          [4, 5],
        ] as const,
        bridge!,
      ],
    }
    expect(judge(j, wet)).toMatchObject({ dry: false, done: false })
    expect(
      judge(j, {
        at: [
          wet.at[0]!,
          [
            [8, 4],
            [9, 4],
          ] as const,
        ],
      }).homes[1],
    ).toBe(false)
    expect(judge(j, { at: [blue!, bridge!] })).toMatchObject({ dry: true, done: true })
  })
  it('SH-50: reads back what can be, and nothing else', () => {
    every((j) => {
      expect(readWork(fresh(j), j)).toEqual(fresh(j))
      expect(readWork(JSON.parse(JSON.stringify(answer(j))), j)).toEqual(answer(j))
    })
    const j = jobOf(1)
    const [a, b] = fresh(j).at
    for (const bad of [
      null,
      {},
      { at: [] },
      { at: [a] },
      { at: [a, b, b] },
      {
        at: [
          a,
          [
            [0, 0],
            [0, 0],
          ],
        ],
      },
      {
        at: [
          a,
          [
            [0, 0],
            [13, 0],
          ],
        ],
      },
      {
        at: [
          a,
          [
            [0, 0],
            [1.5, 0],
          ],
        ],
      },
      { at: [a, [[0, 0], 'x']] },
    ])
      expect(readWork(bad, j), JSON.stringify(bad)).toBe(null)
    const river = jobOf(4)
    const [blue] = fresh(river).at
    expect(
      readWork(
        {
          at: [
            blue,
            [
              [4, 5],
              [4, 0],
            ],
          ],
        },
        river,
      ),
    ).toBe(null) // longer than it may be
    expect(
      readWork(
        {
          at: [
            blue,
            [
              [4, 5],
              [4, 3],
            ],
          ],
        },
        river,
      ),
    ).toBe(null) // ends in the water
    const pond = jobOf(5)
    const [green, other] = fresh(pond).at
    expect(readWork({ at: [[[0, 0], green![1]], other] }, pond)).toBe(null) // it starts elsewhere
  })
})

describe('moving (RC-03, RC-19)', () => {
  it('slides a whole road over, to other pegs of its own where its grips would leave the field', () => {
    const j = jobOf(1)
    const r = j.roads[2]!
    expect(
      shifted(
        j,
        r,
        [
          [7, 4],
          [11, 2],
        ],
        [1, 0],
      ),
    ).toEqual([
      [8, 4],
      [12, 2],
    ])
    const over1 = shifted(
      j,
      r,
      [
        [7, 4],
        [11, 2],
      ],
      [3, 0],
    )!
    expect(over1).not.toBe(null)
    const to = { ...r, a: over1[0], b: over1[1] }
    expect(nameOf(to)).toBe(nameOf({ ...r, a: [10, 4], b: [14, 2] }))
    expect(
      shifted(
        j,
        r,
        [
          [7, 4],
          [11, 2],
        ],
        [9, 9],
      ),
    ).toBe(null)
  })
  it('steps over the other grip and over the water, and stops where the planks end', () => {
    const j = jobOf(4)
    const r = j.roads[2]!
    expect(
      stepped(
        j,
        r,
        1,
        [-1, 0],
        [
          [7, 4],
          [8, 4],
        ],
      ),
    ).toEqual([
      [7, 4],
      [6, 4],
    ])
    expect(
      stepped(
        j,
        r,
        1,
        [0, -1],
        [
          [7, 4],
          [8, 4],
        ],
      ),
    ).toEqual([
      [7, 4],
      [8, 2],
    ])
    expect(
      stepped(
        j,
        r,
        1,
        [1, 0],
        [
          [7, 4],
          [11, 4],
        ],
      ),
    ).toBe(null)
  })
})

describe('the words (RC-25 to RC-30)', () => {
  const inSpec = (text: string): void => {
    expect(SPEC).toContain(text.replaceAll('’', "'"))
  }
  it('are the spec’s', () => {
    for (const t of [...Object.values(OPENINGS), ...Object.values(RESULT)]) inSpec(t)
    for (const t of [
      CARD.head,
      CARD.count(1, 5),
      CARD.most(4),
      SIGN.built,
      SIGN.starts('Green'),
      SIGN.drag,
      DRY,
    ])
      inSpec(`"${t}"`)
    for (const t of Object.values(TAG)) inSpec(`"${t}"`)
    inSpec('"Pond", "River"')
    for (const p of LESSONS.flat()) inSpec(`| ${p.head} |`)
    for (const p of REAL.panels) inSpec(`| ${p.head} |`)
    inSpec(spoken(footOf(jobOf(1))))
  })
  it('RC-26: each rule is one of the card’s, in other colors', () => {
    const shape = (t: string): string => t.replace(/\b(Red|Blue|Green|Yellow|Purple)\b/g, '*')
    const rows = SPEC.split('\n')
      .filter((l) => l.startsWith('|'))
      .map(shape)
    const seen = new Set<string>()
    every((j) => {
      for (const r of j.rules) {
        const { text, plain, term } = ruleOf(j, r)
        const how = plain ? `"${plain}: ${term}"` : `"${term}"`
        expect(
          rows.some((l) => l.includes(`"${shape(text)}"`) && l.includes(how)),
          `${text}: ${how}`,
        ).toBe(true)
        seen.add(shape(text))
      }
    })
    expect(seen.size).toBe(6)
    expect(rows.some((l) => l.includes(`"${shape(RAY.text)}" | "${RAY.plain}: ${RAY.term}"`))).toBe(
      true,
    )
  })
  it('RC-31: no lesson speaks of a road, a house or a peg', () => {
    for (const p of LESSONS.flat()) expect(p.text).not.toMatch(/road|house|peg/i)
  })
})
