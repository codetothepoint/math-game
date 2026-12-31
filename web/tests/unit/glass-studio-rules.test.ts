// specs/stalls/w09-glass-studio.md §2 to §4, and HS-15: every plan there is, for every round there is.
import { describe, expect, it } from 'vitest'
import { roughly, workOut } from '../../src/tools/sums.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import {
  limitOf,
  lineOf,
  openingOf as howOf,
  goalOf,
  cameTo,
} from '../../src/stalls/glass-studio/words.ts'
import { LEGS } from '../../src/stalls/glass-studio/lessons.ts'
import { ruleOf } from '../../src/stalls/glass-studio/rule.ts'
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
  latest,
  moved,
  NOTCH,
  openingOf,
  spotsOf,
  STEP,
  stretchesOf,
  stopIn,
  type Gas,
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
        // No piece can take the same in two bands: that looks like a mistake.
        for (const k of r.pieces.keys())
          expect(new Set(r.bands.map((b) => b.each[k])).size, r.id).toBe(r.bands.length)
        // At level 5 there is no hour that it is due.
        expect(r.by === null).toBe(level === 5)
        const by = r.by ?? r.least
        expect(by).toBeGreaterThanOrEqual(r.least)
        expect(by - r.least).toBeLessThanOrEqual(1)
        expect(r.end).toBeLessThanOrEqual(12)
        expect(r.end).toBeGreaterThanOrEqual(by)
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
      expect(judge(r, open).kind).toMatch(
        r.level === 5 ? /^(cracked|alone|late)$/ : /^(cracked|alone)$/,
      )
      // It is one that a player could have made.
      open.forEach((s, i) => {
        expect(moved(r, open, i, s)).toBe(open)
      })
      // It looks sensible: it is done in time, and goes down all the way.
      expect(last(open)).toBeLessThanOrEqual(r.by ?? latest(r))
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
  it('GL-11: both of two break where the run has come to what is too much for each, and never one that it hasn’t', () => {
    for (const r of pool(3)) {
      let two = 0
      for (const p of plans(r, false)) {
        const v = judge(r, p)
        if (v.kind !== 'cracked') continue
        const s = stretchesOf(p)[v.at]
        if (!s) throw new Error()
        const until = s.from.t - (s.drop * stopIn(s)) / s.hours
        const broke = r.pieces.flatMap((_, k) => {
          // Down to there in small steps.
          for (let t = s.from.t; t > until; t -= 5)
            if (s.drop > (bandAt(r, t).each[k] ?? 0) * s.hours) return [k]
          return []
        })
        expect(v.broke.map((b) => b.who).sort(), `${r.id} ${JSON.stringify(p)}`).toEqual(broke)
        if (broke.length > 1) two++
      }
      expect(two, r.id).toBeGreaterThan(0)
    }
  })
  it('GL-23: the rule, typed into our calculator as it is written, comes to the true heat', () => {
    for (const r of pool(5)) {
      const { gas } = r
      if (!gas) throw new Error()
      for (const t of [900, 700, gas.safe]) {
        const plan = [
          { h: 1, t: 900 },
          { h: latest(r), t },
        ] as const
        const [off, part] = ruleOf(gas, plan)
        expect(off).toBe(String(t))
        const [n = '', d = ''] = part.slice(1, -1).split('/')
        for (const hours of [0, 1, 2, 5]) {
          const typed = [
            ...['100', '+', '(', off, '−', '100', ')', '×'],
            ...['(', n, '÷', d, ')', '^', String(hours)],
          ]
          const out = workOut(typed)
          if (typeof out === 'string') throw new Error(out)
          expect(roughly(out.value)).toBeCloseTo(alone(gas, t, hours), 6)
        }
      }
    }
  })
})

describe('level 5: the gas off as early as it can (GL-23, GL-24, GL-27b)', () => {
  const five = pool(5)
  const gasOf = (r: Round): Gas => {
    if (!r.gas) throw new Error('no gas')
    return r.gas
  }
  const many = (n: number): number => n / five.length
  it('has sixteen rounds or more, and in each only the hottest safe heat is right', () => {
    expect(five.length).toBeGreaterThanOrEqual(16)
    for (const r of five)
      for (const p of plans(r)) {
        const v = judge(r, p)
        const off = lastOf(p)
        expect(v.kind === 'whole', `${r.id} ${JSON.stringify(p)}`).toBe(
          v.kind !== 'alone' && off.h === r.least,
        )
        if (v.kind === 'whole') expect(off.t, r.id).toBe(gasOf(r).safe)
        if (v.kind === 'late') expect(off.h).toBeGreaterThan(r.least)
      }
  })
  it('the heat that is right and the part it keeps are never the same for long', () => {
    const share = (of: (r: Round) => unknown): number[] => {
      const met = new Map<unknown, number>()
      for (const r of five) met.set(of(r), (met.get(of(r)) ?? 0) + 1)
      return [...met.values()].map(many)
    }
    const heats = share((r) => gasOf(r).safe)
    expect(heats.length).toBeGreaterThanOrEqual(6)
    // No guess at the heat is right more often than one in four, however well the rest is done.
    expect(Math.max(...heats)).toBeLessThanOrEqual(0.25)
    const keeps = share((r) => gasOf(r).keeps.join('/'))
    expect(keeps.length).toBeGreaterThanOrEqual(5)
    expect(Math.max(...keeps)).toBeLessThanOrEqual(0.3)
    expect(Math.max(...share((r) => r.least))).toBeLessThanOrEqual(0.25)
  })
  it('the first hour alone decides, above the dashed line too', () => {
    for (const r of five)
      for (let t = COOL; t <= HOT; t += NOTCH) {
        const [a, b] = [t, Math.round(alone(gasOf(r), t, 1))]
        expect(a - b <= bandAt(r, t).most, `${r.id} ${String(t)}`).toBe(t <= gasOf(r).safe)
      }
    const at = (of: (safe: number, line: number) => boolean): number =>
      many(five.filter((r) => of(gasOf(r).safe, r.bands[0]?.over ?? 0)).length)
    expect(at((safe, line) => safe > line)).toBeGreaterThan(0)
    // The dashed line itself is hardly ever it.
    expect(at((safe, line) => safe === line)).toBeLessThanOrEqual(1 / 8)
  })
  it('opens too hot, or less hot than it has to be and too late, and by no one amount', () => {
    const by = new Map<number, number>()
    let [hot, late] = [0, 0]
    for (const r of five) {
      const { opens, safe } = gasOf(r)
      const kind = judge(r, openingOf(r)).kind
      if (opens.t > safe) hot++
      else {
        late++
        expect(opens.t).toBeLessThan(safe)
        expect(opens.h).toBeGreaterThan(r.least)
      }
      expect(kind).not.toBe('whole')
      by.set(opens.t - safe, (by.get(opens.t - safe) ?? 0) + 1)
      // With its heat as it was, no hour and no bend is right.
      for (const p of plans(r)) if (lastOf(p).t === opens.t) expect(isRight(r, p)).toBe(false)
    }
    expect(many(hot)).toBeGreaterThan(0.35)
    expect(many(late)).toBeGreaterThan(0.35)
    expect(Math.max(...[...by.values()].map(many))).toBeLessThanOrEqual(0.25)
    // The first one shows what is new.
    expect(judge(first(5), openingOf(first(5))).kind).toBe('alone')
    // Its hour isn't the one either.
    expect(many(five.filter((r) => gasOf(r).opens.h === r.least).length)).toBeLessThanOrEqual(1 / 8)
  })
  it('as cool as the limits let it be by some hour is hardly ever right', () => {
    for (let h = 1; h <= 10; h += STEP) {
      const won = five.filter((r) => {
        if (h > latest(r)) return false
        const all = [...plans(r)].filter((p) => last(p) === h)
        const least = Math.min(...all.map((p) => lastOf(p).t))
        return all.some((p) => lastOf(p).t === least && isRight(r, p))
      })
      expect(many(won.length), String(h)).toBeLessThanOrEqual(0.25)
    }
    // And by the hour that it opens with.
    const won = five.filter((r) => {
      const all = [...plans(r)].filter((p) => last(p) === gasOf(r).opens.h)
      const least = Math.min(...all.map((p) => lastOf(p).t))
      return all.some((p) => lastOf(p).t === least && isRight(r, p))
    })
    expect(many(won.length)).toBeLessThanOrEqual(1 / 8)
  })
})

describe('level 4: the curve has to be read (GL-22, GL-27a)', () => {
  const four = pool(4)
  it('opens too hot where the gas runs out in 13 of its 16 rounds or more, the first one too', () => {
    const hot = four.filter((r) => (r.gas?.opens.t ?? 0) > (r.gas?.safe ?? 0))
    expect(four).toHaveLength(16)
    expect(hot.length).toBeGreaterThanOrEqual(13)
    expect(hot).toContain(first(4))
    expect(judge(first(4), openingOf(first(4))).kind).toBe('alone')
    // With the heat left as it was and only the rest moved, most of them can't be won.
    const won = four.filter((r) =>
      [...plans(r)].some((p) => lastOf(p).t === r.gas?.opens.t && isRight(r, p)),
    )
    expect(won.length).toBeLessThanOrEqual(3)
  })
  it('one or two notches less than it opened with aren’t often enough', () => {
    for (const less of [50, 100]) {
      const won = four.filter((r) =>
        [...plans(r)].some(
          (p) => lastOf(p).t === (r.gas?.opens.t ?? 0) - less && last(p) === r.by && isRight(r, p),
        ),
      )
      expect(won.length / four.length, String(less)).toBeLessThanOrEqual(0.4)
    }
  })
  it('always 500, with the limits minded otherwise, is right in nine at most', () => {
    const won = four.filter((r) => [...plans(r)].some((p) => lastOf(p).t === 500 && isRight(r, p)))
    expect(won.length).toBeLessThanOrEqual(9)
  })
  it('as cool as the limits let it be always works here, as the spec says', () => {
    for (const r of four) {
      const all = [...plans(r)].filter((p) => last(p) === r.by)
      const least = Math.min(...all.map((p) => lastOf(p).t))
      expect(all.some((p) => lastOf(p).t === least && isRight(r, p))).toBe(true)
    }
  })
})

describe('no lazy way (HS-15, GL-27)', () => {
  const near = (v: number, by: number): number => Math.round(v / by) * by
  /** The hour it is due, or at level 5 the one that it opens with. */
  const due = (r: Round): number => r.by ?? lastOf(openingOf(r)).h
  type Way = (r: Round) => Plan | null
  /** A plan with its bends where the limits change, at these hours, done by the hour it is due. */
  const edges = (r: Round, hours: readonly number[], off = 500): Plan => [
    ...hours.map((h, i) => ({ h, t: Math.max(r.bands[i]?.over ?? COOL, r.gas ? off : COOL) })),
    { h: due(r), t: r.gas ? off : COOL },
  ]
  const all: Record<string, Way> = {
    'as it opens': openingOf,
    'straight down': (r) => {
      const to = r.gas ? 500 : COOL
      const at = (k: number) => ({
        h: near(due(r) * k, STEP),
        t: near(HOT - (HOT - to) * k, NOTCH),
      })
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
        r.bends === 1 ? edges(r, [due(r) - h], off) : null
    for (let k = h + STEP; k <= 11; k += STEP)
      all[`the bends at the edges at ${String(h)} and ${String(k)}`] = (r) =>
        r.bends === 2 ? edges(r, [h, k]) : null
  }
  for (const part of [0.3, 0.4, 0.5, 0.6, 0.7])
    for (const off of heats) {
      all[`the bend at the edge at ${String(part)} of it, off at ${String(off)}`] = (r) =>
        r.bends === 1 ? edges(r, [near(due(r) * part, STEP)], off) : null
      for (const other of [0.5, 0.6, 0.7, 0.8])
        all[`the bends at the edges at ${String(part)} and ${String(other)} of it`] = (r) =>
          r.bends === 2 && other > part
            ? edges(r, [near(due(r) * part, STEP), near(due(r) * other, STEP)])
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

it('GL-30: nothing that a lesson draws is a stretch of a plan that wins, in any round (TS-35)', () => {
  const legs = Object.values(LEGS).flatMap((l) =>
    typeof l[0] === 'number' ? [l as readonly number[]] : (l as readonly (readonly number[])[]),
  )
  const shown = legs.map(
    ([h = 0, t = 0, to = 0, down = 0]) => `${String(t - down)} in ${String(to - h)}`,
  )
  expect(shown).toContain('180 in 3')
  for (const r of ALL)
    for (const p of plans(r))
      if (isRight(r, p))
        for (const s of stretchesOf(p))
          expect(shown).not.toContain(`${String(s.drop)} in ${String(s.hours)}`)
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
        expect(last(p)).toBeLessThanOrEqual(latest(r))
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
      'The cup cracked. It dropped 600° in 4 hours. That’s 150° an hour, and down here it can only take 100°.',
    )
    expect(say(cup, [2, 700], [8, 100])).toBe(
      'The vase cracked. It dropped 200° in 2 hours. That’s 100° an hour, and up here it can only take 50°.',
    )
    // The run has gone on into what is too much for the other one too.
    expect(say(cup, [6, 100], [8, 100])).toBe(
      'The vase cracked. It dropped 800° in 6 hours. That’s about 133° an hour, and up here it can only take 50°.',
    )
    expect(say(cup, [4, 100], [8, 100])).toBe(
      'The vase cracked. It dropped 800° in 4 hours. That’s 200° an hour, and up here it can only take 50°.',
    )
    expect(say(cup, [3, 150], [8, 100])).toBe(
      'Both cracked. They dropped 750° in 3 hours. That’s 250° an hour. Up here the cup can take 200°, the vase 50°.',
    )
    // Each in a band of its own.
    expect(say(at(3, 'bottle+vase: 200+50 to 800'), [4, 300], [9, 100])).toBe(
      'Both cracked. They dropped 600° in 4 hours. That’s 150° an hour. The vase can take 50° up here and the bottle 100° down here.',
    )
    expect(say(cup, [0.5, 700], [8, 100])).toBe(
      'Both cracked. They dropped 200° in half an hour. That’s 400° an hour. Up here the cup can take 200°, the vase 50°.',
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
      'The gas runs out at hour 6½. Get the vase cool enough to cool by itself without cracking.',
    )
  })
  it('of the gas that goes off as early as it can', () => {
    const r = first(5)
    expect(plain(goalOf(r))).toBe(
      'Gas costs money. Turn it off as early as you can, without cracking the bowl.',
    )
    expect(say(r, [2, 800], [5, 500])).toBe(
      'Whole, and the gas was off at hour 5. It can’t go off any sooner.',
    )
    expect(say(r, [2, 800], [6.5, 400])).toBe(
      'It came out whole, but the gas burned 1½ hours longer than it had to. How hot can the bowl be when the gas goes off?',
    )
    // Where it is as hot as it can be, it is only slow.
    expect(say(r, [2, 800], [5.5, 500])).toBe(
      'It came out whole, but the gas burned half an hour longer than it had to. The bowl can get that cool sooner.',
    )
    expect(say(r, [2, 800], [5, 600])).toBe(
      'It cracked on its own. In the first hour with no gas it dropped from 600° to 475°. That’s 125°, and it can only take 100°.',
    )
  })
  it('of its heats with no gas nothing, where the run never came to that (GL-41)', () => {
    for (const level of [4, 5] as const) {
      const r = first(level)
      const [h, t] = level === 4 ? [4, 700] : [2, 800]
      const at = (h1: number, h2: number, off: number): string =>
        cameTo(r, [
          { h: h1, t },
          { h: h2, t: off },
        ])
      expect(at(1, 5, 500)).not.toContain('no gas')
      expect(at(h, 5, 700)).toMatch(/no gas, hour by hour: 700°, 550°\.$/)
      expect(at(h, 6, 500)).toMatch(/no gas, hour by hour: 500°, 400°, 325°, 269°\.$/)
    }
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
