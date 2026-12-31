// specs/stalls/w09-glass-studio.md §2 to §4, and HS-15: every plan there is, for every round there is.
import { describe, expect, it } from 'vitest'
import { roughly, workOut } from '../../src/tools/sums.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import { limitOf, lineOf, openingOf as howOf, goalOf } from '../../src/stalls/glass-studio/words.ts'
import { overOf, ruleOf } from '../../src/stalls/glass-studio/rule.ts'
import { isFirstEver, ROUNDS } from '../../src/stalls/glass-studio/rounds.ts'
import {
  alone,
  bandAt,
  COOL,
  heatAt,
  HOT,
  isRight,
  judge,
  lastOf,
  moved,
  NOTCH,
  openingOf,
  spotsOf,
  STEP,
  stretchesOf,
  type Plan,
  type Round,
} from '../../src/stalls/glass-studio/rules.ts'
import { again, fresh, restore } from '../../src/stalls/glass-studio/work.ts'
import { plans } from '../glass-play.ts'

const pool = (level: Level): readonly Round[] => ROUNDS.pool(level)
const ALL = LEVELS.flatMap(pool)
const first = (level: Level): Round => {
  const r = pool(level).find((q) => q.id === ROUNDS.fixed[level])
  if (!r) throw new Error('no first round')
  return r
}
const last = (p: Plan): number => lastOf(p).h
const plain = (s: string): string => s.replaceAll('\u00a0', ' ')
/** The rule again, said another way: small steps down the plan, each against the band it is in. */
function cracks(r: Round, plan: Plan): boolean {
  const slow = stretchesOf(plan).some((s) => {
    for (let t = s.from.t; t > s.to.t; t -= 10)
      if (s.drop / s.hours > bandAt(r, t).most + 1e-9) return true
    return false
  })
  const { gas } = r
  if (slow || !gas) return slow
  const off = lastOf(plan).t
  return Array.from({ length: 30 }, (_, k) => k).some((k) => {
    const [a, b] = [k, k + 1].map((h) => Math.round(alone(gas, off, h)))
    return (a ?? 0) - (b ?? 0) > bandAt(r, alone(gas, off, k)).most
  })
}

describe('every round (GL-20 to GL-27)', () => {
  it('has twelve or more at every level, each once, all of one kind', () => {
    for (const level of LEVELS) {
      const ids = pool(level).map((r) => r.id)
      expect(ids.length).toBeGreaterThanOrEqual(12)
      expect(new Set(ids).size).toBe(ids.length)
      for (const r of pool(level)) {
        expect(r.level).toBe(level)
        expect(r.pieces).toHaveLength(level === 3 ? 2 : 1)
        expect(r.bends).toBe(level === 2 ? 2 : isFirstEver(r) ? 0 : 1)
        expect(r.bands).toHaveLength(level === 2 ? 3 : isFirstEver(r) ? 1 : 2)
        expect(r.gas !== null).toBe(level > 3)
        expect(r.gas?.ruled ?? false).toBe(level === 5)
        // The bands lie on each other from the hottest glass to where it can be held.
        expect(r.bands[0]?.under).toBe(HOT)
        expect(r.bands.at(-1)?.over).toBe(COOL)
        r.bands.slice(1).forEach((b, i) => {
          expect(b.under).toBe(r.bands[i]?.over)
          // A crack always comes at the start of a stretch, because the limits only grow on the way down.
          expect(b.most).toBeGreaterThanOrEqual(r.bands[i]?.most ?? 0)
        })
        expect(r.by).toBeGreaterThanOrEqual(r.least)
        expect(r.by - r.least).toBeLessThanOrEqual(1)
        expect(r.end).toBeLessThanOrEqual(12)
        expect(r.end).toBeGreaterThanOrEqual(r.by)
      }
    }
  })
  it.each(ALL.map((r) => [r.id, r] as const))(
    '%s: can be won, not as it opens, and in no fewer hours than it says',
    (_, r) => {
      let [wins, best, off] = [0, Infinity, 0]
      for (const p of plans(r)) {
        const v = judge(r, p)
        if (v.kind === 'alone') continue
        best = Math.min(best, p.find((s) => s.t <= COOL && !r.gas)?.h ?? last(p))
        if (v.kind === 'whole') wins++
        if (r.gas) off = Math.max(off, lastOf(p).t)
      }
      expect(wins).toBeGreaterThan(0)
      expect(best).toBe(r.least)
      if (r.gas) expect(off).toBe(r.gas.safe)
      const open = openingOf(r)
      expect(judge(r, open).kind).toMatch(/^(cracked|alone)$/)
      // It is one that a player could have made.
      open.forEach((s, i) => {
        expect(moved(r, open, i, s)).toBe(open)
      })
      // It looks sensible: it is done in time, and goes down all the way.
      expect(last(open)).toBeLessThanOrEqual(r.by)
      expect(stretchesOf(open).every((s) => s.drop > 0)).toBe(true)
    },
  )
  it('says the same of a plan as small steps down it do', () => {
    for (const r of ALL) {
      let n = 0
      for (const p of plans(r, false))
        if (n++ % (r.bends === 2 ? 97 : 3) === 0)
          expect(/cracked|alone/.test(judge(r, p).kind), `${r.id} ${JSON.stringify(p)}`).toBe(
            cracks(r, p),
          )
    }
  })
  it('GL-22: with no gas the safe heat is right, one notch more isn’t, and the first hour is the biggest drop', () => {
    for (const r of [...pool(4), ...pool(5)]) {
      const { gas } = r
      if (!gas) throw new Error()
      for (let t = COOL; t <= HOT; t += NOTCH) {
        const drops = Array.from({ length: 30 }, (_, k) => {
          const at = alone(gas, t, k)
          return { at, by: at - alone(gas, t, k + 1) }
        })
        const holds = drops.every(({ at, by }) => by <= bandAt(r, at).most + 0.5)
        expect(holds, `${r.id} ${String(t)}`).toBe(t <= gas.safe)
        expect(Math.max(...drops.map((d) => d.by))).toBe(drops[0]?.by)
      }
      // It comes to whole degrees, so that reading and working it out agree.
      const [over, under] = gas.keeps
      expect(((gas.safe - COOL) * over) % under).toBe(0)
    }
  })
  it('GL-21: of two in one kiln each decides once', () => {
    for (const r of pool(3)) {
      const [up, down] = r.bands.map((b) => b.each.indexOf(b.most))
      expect(up, r.id).not.toBe(down)
      const [a, b] = r.bands.map((q) => q.each)
      expect((a?.[0] ?? 0) === (a?.[1] ?? 0) || (b?.[0] ?? 0) === (b?.[1] ?? 0)).toBe(false)
    }
  })
  it('GL-23: the rule, typed into our calculator as it is written, comes to the true heat', () => {
    for (const r of pool(5)) {
      const { gas } = r
      if (!gas) throw new Error()
      for (const t of [900, 700, gas.safe]) {
        const plan = [
          { h: 1, t: 900 },
          { h: r.by, t },
        ] as const
        const [over, part] = ruleOf(gas, plan)
        expect(overOf(plan)).toBe(t - COOL)
        const [n = '', d = ''] = part.slice(1, -1).split('/')
        for (const hours of [0, 1, 2, 5]) {
          const typed = ['100', '+', over, '×', '(', n, '÷', d, ')', '^', String(hours)]
          const out = workOut(typed)
          if (typeof out === 'string') throw new Error(out)
          expect(roughly(out.value)).toBeCloseTo(alone(gas, t, hours), 6)
        }
      }
    }
  })
})

describe('no lazy way (HS-15, GL-27)', () => {
  const near = (v: number, by: number): number => Math.round(v / by) * by
  type Way = (r: Round) => Plan | null
  /** A plan with its bends where the limits change, at these hours, done by the hour it is due. */
  const edges = (r: Round, hours: readonly number[], off = 500): Plan => [
    ...hours.map((h, i) => ({ h, t: Math.max(r.bands[i]?.over ?? COOL, r.gas ? off : COOL) })),
    { h: r.by, t: r.gas ? off : COOL },
  ]
  const all: Record<string, Way> = {
    'as it opens': openingOf,
    'straight down': (r) => {
      const to = r.gas ? 500 : COOL
      const at = (k: number) => ({ h: near(r.by * k, STEP), t: near(HOT - (HOT - to) * k, NOTCH) })
      return [...Array.from({ length: r.bends }, (_, i) => at((i + 1) / (r.bends + 1))), at(1)]
    },
  }
  const heats = [100, 300, 350, 400, 450, 500, 600, 700]
  for (let h = STEP; h <= 9; h += STEP) {
    all[`the end at ${String(h)}, and nothing else`] = (r) => [
      ...openingOf(r).slice(0, -1),
      { h, t: lastOf(openingOf(r)).t },
    ]
    for (const off of heats)
      all[`the bend at the edge at ${String(h)}, off at ${String(off)}`] = (r) =>
        r.bends === 1 ? edges(r, [h], off) : null
    for (const off of heats)
      all[`the bend at the edge ${String(h)} before the end, off at ${String(off)}`] = (r) =>
        r.bends === 1 ? edges(r, [r.by - h], off) : null
    for (let k = h + STEP; k <= 11; k += STEP)
      all[`the bends at the edges at ${String(h)} and ${String(k)}`] = (r) =>
        r.bends === 2 ? edges(r, [h, k]) : null
  }
  for (const part of [0.3, 0.4, 0.5, 0.6, 0.7])
    for (const off of heats) {
      all[`the bend at the edge at ${String(part)} of it, off at ${String(off)}`] = (r) =>
        r.bends === 1 ? edges(r, [near(r.by * part, STEP)], off) : null
      for (const other of [0.5, 0.6, 0.7, 0.8])
        all[`the bends at the edges at ${String(part)} and ${String(other)} of it`] = (r) =>
          r.bends === 2 && other > part
            ? edges(r, [near(r.by * part, STEP), near(r.by * other, STEP)])
            : null
    }
  const could = (r: Round, p: Plan): boolean => p.every((s, i) => moved(r, p, i, s) === p)
  it.each(LEVELS.map((l) => [l] as const))('level %i: none wins often', (level) => {
    for (const [name, way] of Object.entries(all)) {
      const won = pool(level).filter((r) => {
        const p = way(r)
        return p && could(r, p) && isRight(r, p)
      })
      const most =
        name === 'as it opens'
          ? 0
          : name === 'straight down'
            ? 1 / 8
            : level === 2 || level > 3
              ? 1 / 3
              : 0.45
      expect(won.length / pool(level).length, name).toBeLessThanOrEqual(most)
    }
  })
  it('no one plan wins more than a fifth of a level or so', () => {
    for (const level of LEVELS) {
      const met = new Map<string, number>()
      for (const r of pool(level))
        for (const p of plans(r))
          if (isRight(r, p)) met.set(JSON.stringify(p), (met.get(JSON.stringify(p)) ?? 0) + 1)
      expect(Math.max(...met.values()) / pool(level).length).toBeLessThan(0.25)
    }
  })
})

describe('which comes next (HS-14, GL-26)', () => {
  it('goes from a level’s easiest rounds to its hardest, and back after a miss', () => {
    for (const level of LEVELS) {
      const steps = [0, 1, 2].map((climb) => {
        const was = climb === 0 ? ROUNDS.fixed[level] : null
        return ROUNDS.among(level, 0, was)
      })
      const [easy] = steps
      const second = ROUNDS.among(level, 1, easy?.[0]?.id ?? null)
      const third = ROUNDS.among(level, 2, second[0]?.id ?? null)
      expect(ROUNDS.among(level, 3, third[0]?.id ?? null)).toBe(third)
      expect(ROUNDS.among(level, 0, third[0]?.id ?? null)).toBe(easy)
      const together = [ROUNDS.fixed[level], ...[easy ?? [], second, third].flat().map((r) => r.id)]
      expect(together.sort()).toEqual(
        pool(level)
          .map((r) => r.id)
          .sort(),
      )
    }
  })
})

describe('moving a dot (GL-03)', () => {
  it('keeps it between its neighbors, on the grid, wherever it is taken', () => {
    let s = 7
    const rnd = (): number => (s = (s * 16807) % 2147483647) / 2147483647
    for (const r of ALL)
      for (let n = 0; n < 60; n++) {
        let p = openingOf(r)
        for (let m = 0; m < 12; m++)
          p = moved(r, p, Math.floor(rnd() * p.length), {
            h: rnd() * 16 - 2,
            t: rnd() * 1200 - 100,
          })
        spotsOf(p).forEach((q, i, all) => {
          const before = all[i - 1]
          if (!before) return
          expect(q.h - before.h).toBeGreaterThanOrEqual(STEP)
          expect(q.t).toBeLessThanOrEqual(before.t)
          expect([q.h % STEP, q.t % NOTCH]).toEqual([0, 0])
          expect(q.t).toBeGreaterThanOrEqual(COOL)
        })
        expect(last(p)).toBeLessThanOrEqual(r.gas ? r.by : r.end)
        if (!r.gas) expect(lastOf(p).t).toBe(COOL)
        expect(restore(r, JSON.parse(JSON.stringify({ round: r.id, plan: p }))).plan).toEqual(p)
      }
  })
  it('reads back nothing that couldn’t have been made', () => {
    const [a, b] = [first(1), first(4)]
    const ok = {
      round: b.id,
      plan: [
        { h: 4, t: 700 },
        { h: 6, t: 500 },
      ],
    }
    expect(restore(b, ok).plan).toEqual(ok.plan)
    for (const odd of [
      null,
      7,
      {},
      { ...ok, round: a.id },
      { ...ok, plan: [] },
      { ...ok, plan: [{ h: 4, t: 700 }] },
      {
        ...ok,
        plan: [
          { h: 4.2, t: 700 },
          { h: 6, t: 500 },
        ],
      },
      {
        ...ok,
        plan: [
          { h: 6, t: 700 },
          { h: 4, t: 500 },
        ],
      },
      {
        ...ok,
        plan: [
          { h: 4, t: 400 },
          { h: 6, t: 500 },
        ],
      },
      {
        ...ok,
        plan: [
          { h: 4, t: 700 },
          { h: 9, t: 500 },
        ],
      },
      { ...ok, plan: [{ h: 'x', t: 700 }, null] },
    ])
      expect(restore(b, odd)).toEqual(fresh(b))
    expect(again(b, ok)).toBeNull()
    expect(again(b, fresh(b))).toEqual(fresh(b))
  })
  it('knows how hot it is at every hour', () => {
    const r = first(4)
    const p: Plan = [
      { h: 4, t: 700 },
      { h: 6, t: 500 },
    ]
    expect([0, 2, 4, 5, 6, 7, 8].map((h) => heatAt(r, p, h))).toEqual([
      900, 800, 700, 600, 500, 400, 325,
    ])
  })
})

describe('what is said (GL-10 to GL-15)', () => {
  const at = (level: Level, has: string): Round => {
    const r = pool(level).find((q) => q.id.startsWith(has))
    if (!r) throw new Error(`no ${has}`)
    return r
  }
  const say = (r: Round, ...p: readonly (readonly [number, number])[]): string =>
    plain(
      lineOf(
        r,
        p.map(([h, t]) => ({ h, t })),
      ),
    )
  it('of one piece', () => {
    const vase = at(1, 'vase: 50 to 700, 200')
    expect(say(vase, [2, 700], [7, 100])).toBe(
      'It cracked here. It dropped 200° in 2 hours. That’s 100° an hour, and up here it can only take 50°.',
    )
    expect(say(vase, [4, 700], [6, 100])).toBe(
      'It cracked here. It dropped 600° in 2 hours. That’s 300° an hour, and down here it can only take 200°.',
    )
    expect(say(vase, [4, 700], [9, 100])).toBe(
      'It came out whole, but at hour 9. The shop opened at 8.',
    )
    expect(say(vase, [4, 700], [7, 100])).toBe(
      'Whole, and ready at hour 7. Glass can’t cool any faster than that.',
    )
    expect(say(vase, [4, 700], [8, 100])).toBe('Whole, and ready at hour 8.')
    expect(say(first(1), [4, 100])).toBe(
      'It cracked here. It dropped 800° in 4 hours. That’s 200° an hour, and it can only take 100°.',
    )
    expect(say(first(2), [2, 800], [2.5, 700], [7, 100])).toBe(
      'It cracked here. It dropped 100° in half an hour. That’s 200° an hour, and here it can only take 100°.',
    )
  })
  it('of two, only the one that it was too fast for', () => {
    const cup = at(3, 'cup+vase')
    expect(say(cup, [4, 700], [8, 100])).toBe(
      'The cup cracked. It dropped 600° in 4 hours. That’s 150° an hour, and down here the cup can only take 100°.',
    )
    expect(say(cup, [2, 700], [8, 100])).toBe(
      'The vase cracked. It dropped 200° in 2 hours. That’s 100° an hour, and up here the vase can only take 50°.',
    )
    expect(say(cup, [0.5, 700], [8, 100])).toBe(
      'Both cracked. They dropped 200° in half an hour. That’s 400° an hour, and up here the cup can only take 200° and the vase 50°.',
    )
    expect(say(cup, [4, 700], [10, 100])).toBe(
      'Both whole, and ready at hour 10. They can’t cool any faster than that.',
    )
    expect(say(cup, [4, 700], [11, 100])).toBe('Both whole, and ready at hour 11.')
    expect(say(cup, [4, 700], [12, 100])).toBe(
      'Both came out whole, but at hour 12. The shop opened at 11.',
    )
    expect(plain(goalOf(cup))).toBe(
      'Cool the cup and the vase before the shop opens, without cracking either.',
    )
    expect(howOf(cup)).toBe('Drag the yellow dots to plan how they cool. Then press Cool them.')
  })
  it('of one that is left alone', () => {
    expect(say(first(4), [4, 700], [5, 700])).toBe(
      'It cracked on its own. In the first hour with no gas it dropped from 700° to 550°. That’s 150°, and it can only take 100°.',
    )
    expect(say(first(4), [4, 700], [6, 500])).toBe(
      'Whole. On its own it never dropped more than 100° in an hour.',
    )
    expect(plain(goalOf(first(4)))).toBe(
      'The gas runs out at hour 6½. Cool the vase enough by then that it won’t crack on its own.',
    )
  })
  it('of the limits', () => {
    const r = first(2)
    expect([0, 1, 2].map((i) => limitOf(r, i))).toEqual([
      'Above 800° it cracks if it cools faster than',
      '800° to 700° it cracks if it cools faster than',
      'Below 700° it cracks if it cools faster than',
    ])
    expect(limitOf(first(1), 0)).toBe('All the way down it cracks if it cools faster than')
    expect(limitOf(first(3), 0)).toBe('Above 700° each cracks if it cools faster than')
  })
})
