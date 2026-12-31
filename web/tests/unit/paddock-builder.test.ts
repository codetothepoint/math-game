// specs/stalls/w04-paddock-builder.md: the rounds, the judge, how a paddock is shared out, and the words. Playing it is in
// paddock-builder-play.test.ts, and what a result shows in paddock-builder-show.test.ts.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { share, type Cell } from '../../src/stalls/paddock-builder/patches.ts'
import {
  allowed,
  areaOf,
  complete,
  cost,
  fed,
  FIELD,
  fits,
  judge,
  left,
  nearest,
  NEEDS,
  needs,
  rightHalves,
  rightShapes,
  ROUNDS,
  RULE,
  START,
  startOf,
  ways,
  type Pen,
  type Work,
} from '../../src/stalls/paddock-builder/rounds.ts'
import * as words from '../../src/stalls/paddock-builder/words.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { answer, penOf } from '../paddock-hands.ts'

const spec = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../../../specs/stalls/w04-paddock-builder.md'),
  'utf8',
).replaceAll('’', "'")
const work = (o: Partial<Work>): Work => ({ ...START, ...o })
/** Every shape the fence and the field allow, each way round. */
const shapes = (p: Pen): readonly (readonly [number, number])[] =>
  Array.from({ length: FIELD.w }, (_, i) => i + 1).flatMap((w) =>
    Array.from({ length: FIELD.h }, (_, j) => [w, j + 1] as const).filter(([a, b]) =>
      allowed(p, a, b),
    ),
  )
const all = (level: 1 | 2 | 3 | 4 | 5): readonly Pen[] => ROUNDS.pool(level)

describe('the rounds', () => {
  it('PB-15: each kind needs what the spec says, and no round has more than 14 animals', () => {
    expect(NEEDS).toEqual({ goose: 2, pig: 3, goat: 4, sheep: 5, cow: 6, pony: 8 })
    for (const level of LEVELS)
      for (const p of all(level)) {
        const n = p.herds.reduce((s, h) => s + h.n, 0)
        expect(n, p.id).toBeLessThanOrEqual(14)
        expect(p.level).toBe(level)
      }
    expect(FIELD).toEqual({ w: 12, h: 7 })
  })
  it('PB-21: every level has ten rounds or more, and every one can be done', () => {
    for (const level of LEVELS) {
      expect(all(level).length).toBeGreaterThanOrEqual(10)
      for (const p of all(level)) {
        const w = answer(p)
        expect(complete(p, w), p.id).toBe(true)
        expect(judge(p, w), p.id).toMatchObject({ kind: 'right', right: true })
        if (p.job !== 'sized') expect(allowed(p, w.w, w.h), p.id).toBe(true)
      }
    }
  })
  it('§4: starts each level with the round the spec gives', () => {
    expect(penOf(1)).toMatchObject({ roll: 20, herds: [{ who: 'goat', n: 6 }] })
    expect(penOf(2)).toMatchObject({ roll: 24, herds: [{ who: 'goat', n: 9 }] })
    expect(penOf(3)).toMatchObject({ job: 'wall', roll: 16, herds: [{ who: 'goat', n: 8 }] })
    expect(penOf(4)).toMatchObject({ area: 96, side: 8, other: 12, roll: 40 })
    expect(penOf(5)).toMatchObject({
      roll: 32,
      herds: [
        { who: 'goat', n: 4 },
        { who: 'sheep', n: 4 },
      ],
    })
  })
  it('PB-16: at level 1 two or three shapes are right, and one that takes all the fence is not', () => {
    for (const p of all(1)) {
      expect(p.roll, p.id).toBeGreaterThanOrEqual(14)
      expect(p.roll, p.id).toBeLessThanOrEqual(28)
      const right = rightShapes(p)
      expect(right.length, p.id).toBeGreaterThanOrEqual(2)
      expect(right.length, p.id).toBeLessThanOrEqual(3)
      expect(
        shapes(p).some(([w, h]) => cost(p.job, w, h) === p.roll && !judge(p, work({ w, h })).right),
        p.id,
      ).toBe(true)
    }
  })
  it('PB-17: at level 2 one shape is right and takes all the fence, a square in about half of them', () => {
    let squares = 0
    for (const p of all(2)) {
      const right = rightShapes(p)
      expect(right, p.id).toHaveLength(1)
      const [w = 0, h = 0] = right[0] ?? []
      expect(cost(p.job, w, h), p.id).toBe(p.roll)
      expect(w - h, p.id).toBeLessThanOrEqual(1)
      if (w === h) squares++
      expect(p.roll >= 14 && p.roll <= 30, p.id).toBe(true)
    }
    expect(squares / all(2).length).toBeGreaterThan(0.4)
    expect(squares / all(2).length).toBeLessThan(0.6)
  })
  it('PB-18: by the wall one or two shapes are right, and never a square', () => {
    for (const p of all(3)) {
      const right = rightShapes(p)
      expect(right.length === 1 || right.length === 2, p.id).toBe(true)
      expect(right.every(([w, h]) => w !== h)).toBe(true)
      expect(p.roll >= 12 && p.roll <= 26, p.id).toBe(true)
    }
    expect(cost('wall', 8, 4)).toBe(16)
  })
  it('PB-19: at level 4 each wrong roll comes of a slip, and neither its size nor its place gives the right one away', () => {
    const [at, rank] = [
      [0, 0, 0],
      [0, 0, 0],
    ]
    for (const p of all(4)) {
      const [a, b] = [p.side, p.other]
      expect(a >= 4 && a <= 12 && b >= 5 && b <= 20 && a !== b, p.id).toBe(true)
      expect(p.area).toBe(a * b)
      expect(p.area, p.id).toBeLessThanOrEqual(240)
      expect(new Set(p.rolls).size, p.id).toBe(3)
      const others = p.rolls.filter((r) => r !== 2 * (a + b))
      expect(others, p.id).toHaveLength(2)
      for (const r of others)
        expect(
          r < p.roll ? [a + b, a + 2 * b, 2 * a + b] : [a * b, 4 * (a + b)],
          `${p.id}: ${String(r)}`,
        ).toContain(r)
      const i = p.rolls.indexOf(p.roll)
      at[i] = (at[i] ?? 0) + 1
      const less = others.filter((r) => r < p.roll).length
      rank[less] = (rank[less] ?? 0) + 1
    }
    for (const n of [...at, ...rank]) {
      expect(n / all(4).length).toBeGreaterThan(0.3)
      expect(n / all(4).length).toBeLessThan(0.37)
    }
  })
  it('PB-19: the paddock of level 4 has grass for all who come', () => {
    for (const p of all(4)) {
      expect(needs(p.herds[0]!), p.id).toBeLessThanOrEqual(p.area)
      expect(p.herds[0]!.n, p.id).toBeGreaterThanOrEqual(3)
    }
  })
  it('PB-20: at level 5 one to three depths are right, and equal halves do in no more than one round in three', () => {
    let half = 0
    for (const p of all(5)) {
      const right = rightHalves(p)
      const depths = new Set(right.map(([, h]) => h)).size
      expect(depths >= 1 && depths <= 3, p.id).toBe(true)
      const even = right.some(([w, , m]) => m * 2 === w)
      // The quick count says the same as trying every one.
      expect(ways(p), p.id).toEqual({ depths, all: right.length, even })
      if (even) half++
      expect(p.roll >= 24 && p.roll <= 42, p.id).toBe(true)
      expect(p.herds[0]?.who).not.toBe(p.herds[1]?.who)
    }
    expect(half / all(5).length).toBeLessThanOrEqual(1 / 3)
  })
  it('PB-26: no round has the lessons’ numbers', () => {
    for (const level of LEVELS)
      for (const p of all(level)) {
        expect(p.roll, p.id).not.toBe(10)
        expect(p.rolls).not.toContain(10)
        expect(p.area).not.toBe(6)
        for (const h of p.herds) if (p.job !== 'sized') expect(needs(h), p.id).not.toBe(6)
      }
  })
})

describe('the judge', () => {
  it('SH-13: goes by whole squares, one yard either side of what is right', () => {
    const p = penOf(1)
    expect(judge(p, work({ w: 6, h: 4 })).kind).toBe('right')
    expect(judge(p, work({ w: 5, h: 5 })).kind).toBe('right')
    expect(judge(p, work({ w: 7, h: 3 })).kind).toBe('one') // 21 squares: five have a patch
    expect(judge(p, work({ w: 5, h: 4 })).kind).toBe('one')
    expect(judge(p, work({ w: 8, h: 2 })).kind).toBe('some')
    // Not even one has enough.
    expect(judge(p, work({ w: 3, h: 1 })).kind).toBe('none')
    expect(judge(p, work({ w: 4, h: 1 })).kind).toBe('some')
    expect(words.resultOf(p, judge(p, work({ w: 3, h: 1 })))).toBe(
      'Not yet. Nobody has enough grass.',
    )
    for (const line of Object.values(words.RESULT))
      expect(spec).toContain(`"${line.replaceAll('’', "'")}"`)
    const two = penOf(5)
    expect(judge(two, work({ w: 9, h: 4, mid: 4 })).kind).toBe('right')
    expect(judge(two, work({ w: 9, h: 4, mid: 3 })).kind).toBe('first')
    expect(judge(two, work({ w: 9, h: 4, mid: 5 })).kind).toBe('second')
    expect(judge(two, work({ w: 4, h: 4, mid: 2 })).kind).toBe('both')
  })
  it('PB-19: judges each part of level 4 by the player’s own numbers', () => {
    const p = penOf(4)
    const roll = (n: number): number => p.rolls.indexOf(n)
    const of = (far: number, n: number) => judge(p, work({ far, pick: roll(n) }))
    expect(of(12, 40)).toEqual({ kind: 'right', right: true, sized: true, closed: true })
    expect(of(11, 40)).toMatchObject({ kind: 'small', right: false, closed: false })
    expect(of(13, 40)).toMatchObject({ kind: 'big', right: false })
    expect(of(12, 20)).toMatchObject({ kind: 'short', sized: true, closed: false })
    expect(of(12, 96)).toMatchObject({ kind: 'over', sized: true, closed: false })
    // 8 by 2 takes 20 yards: that roll fits it, though the paddock is too small.
    expect(of(2, 20)).toMatchObject({ kind: 'small', right: false, sized: false, closed: true })
  })
  it('PB-02, PB-03: what is left on the roll is what the fence doesn’t take, and it is never less than nothing', () => {
    expect(left(penOf(1), START)).toBe(12)
    expect(left(penOf(3), START)).toBe(10)
    expect(left(penOf(5), startOf(penOf(5)))).toBe(18)
    for (const level of [1, 2, 3, 5] as const)
      for (const p of all(level))
        for (const [x, y] of [
          [12, 7],
          [12, 1],
          [1, 7],
          [5.4, 3.2],
          [40, -3],
        ] as const) {
          const [w, h] = nearest(p, x, y)
          expect(fits(w, h) && left(p, work({ w, h })) >= 0, p.id).toBe(true)
          // Nothing the fence allows is nearer.
          const far = Math.hypot(w - x, h - y)
          for (const [a, b] of shapes(p))
            expect(Math.hypot(a - x, b - y)).toBeGreaterThanOrEqual(far - 1e-6)
        }
  })
  it('PB-05: there is something to try once the corner has been moved, and at level 4 a roll is picked as well', () => {
    expect(complete(penOf(1), START)).toBe(false)
    expect(complete(penOf(1), work({ w: 3 }))).toBe(true)
    expect(complete(penOf(5), startOf(penOf(5)))).toBe(false)
    expect(complete(penOf(5), { ...startOf(penOf(5)), mid: 1 })).toBe(true)
    const s = startOf(penOf(4))
    expect(complete(penOf(4), { ...s, pick: 0 })).toBe(false)
    expect(complete(penOf(4), { ...s, far: 12 })).toBe(false)
    expect(complete(penOf(4), { ...s, far: 12, pick: 0 })).toBe(true)
    expect(RULE).toBe(20)
  })
})

describe('patches (§3)', () => {
  const joined = (cells: readonly Cell[]): boolean => {
    const open = new Set(cells.map(String))
    const next: Cell[] = cells.slice(0, 1)
    for (let c = next.pop(); c; c = next.pop())
      if (open.delete(String(c)))
        next.push([c[0] + 1, c[1]], [c[0] - 1, c[1]], [c[0], c[1] + 1], [c[0], c[1] - 1])
    return open.size === 0
  }
  it('gives everybody joined squares of their own, as many as they need, and nobody the same', () => {
    for (let w = 1; w <= 12; w++)
      for (let h = 1; h <= 7; h++)
        for (const need of Object.values(NEEDS)) {
          const n = Math.min(14, Math.floor((w * h) / need))
          const { patches, spare } = share(w, h, need, n)
          const used = [...patches.flat(), ...spare].map(String)
          expect(new Set(used).size, `${String(w)} by ${String(h)}`).toBe(w * h)
          expect(used).toHaveLength(w * h)
          expect(patches).toHaveLength(n)
          for (const p of patches) expect(p.length === need && joined(p)).toBe(true)
        }
  })
  it('gives a goat a block of two by two where the paddock goes into those', () => {
    for (const p of share(6, 4, 4, 6).patches) {
      expect(new Set(p.map(([x]) => x)).size).toBe(2)
      expect(new Set(p.map(([, y]) => y)).size).toBe(2)
    }
  })
  it('feeds as many as there are whole patches for', () => {
    expect(fed(penOf(1), work({ w: 7, h: 3 }))).toEqual([5])
    expect(fed(penOf(5), work({ w: 9, h: 4, mid: 3 }))).toEqual([3, 4])
    expect(areaOf(work({ w: 7, h: 3 }))).toBe(21)
  })
})

describe('the words', () => {
  it('PB-22: each level’s job is the spec’s, for whoever is waiting', () => {
    for (const level of LEVELS) {
      const line = words.openingOf(penOf(level))
      expect(line).toBe(words.OPENINGS[level])
      expect(spec).toContain(`**"${line}"**`)
      for (const p of all(level)) {
        expect(words.openingOf(p).split(' ').length).toBeLessThanOrEqual(12)
        if (level !== 4)
          for (const { who } of p.herds)
            expect(words.openingOf(p).toLowerCase(), p.id).toMatch(
              new RegExp(words.CALLED[who].join('|')),
            )
      }
    }
    expect(words.openingOf(penOf(5, all(5).find((p) => p.herds[0]?.who === 'goose')?.id))).toMatch(
      /^Geese left, /,
    )
  })
  it('PB-23: the words on the screen are the spec’s', () => {
    const [who, needWords] = [
      words.herdOf({ who: 'goat', n: 6 }),
      words.needOf({ who: 'goat', n: 6 }),
    ]
    for (const text of [
      words.LEFT,
      words.ofYards(8, 20),
      words.SQUARE,
      who,
      needWords.join(' '),
      words.WALL,
      words.MIDDLE,
      words.EXTRA,
      words.FROM,
      `${words.ORDER[0]} 96 ${words.ORDER[1]}`,
      words.PICK,
      words.ROUND,
      words.HEAD.grass,
      words.HEAD.need,
      words.HEAD.fence,
      words.HEAD.of('goats'),
      words.HEAD.size,
      words.HEAD.round,
      words.MORE,
      words.MID,
      words.OTHER,
      words.CHANGE,
    ])
      expect(spec, text).toContain(text)
    expect(words.herdOf({ who: 'goose', n: 1 })).toBe('1 goose')
  })
  it('PB-04: says that extra grass is fine at each level where it can be, and at no other', () => {
    for (const level of LEVELS)
      for (const p of all(level)) {
        const says = `${words.extraOf(p)} ${words.openingOf(p)}`.includes(words.EXTRA)
        expect(says, p.id).toBe(level !== 2 && level !== 4)
      }
    // Level 2: the one paddock that is right has no square to spare.
    for (const p of all(2))
      for (const [w, h] of rightShapes(p)) expect(w * h, p.id).toBe(needs(p.herds[0]!))
  })
  it('PB-10, PB-18 to PB-20: the math is true, and is the spec’s', () => {
    expect(words.grassMath(5, 4)).toBe('5 × 4 = 20 squares')
    expect(words.grassMath(1, 1)).toBe('1 × 1 = 1 square')
    const read = (w: Partial<Work>): string =>
      words.NAME.end(penOf(1), work(w), judge(penOf(1), work(w)))
    expect(read({ w: 3, h: 1 })).toBe('1 row of 3 is 3 squares. 0 of 6 goats have enough grass.')
    expect(read({ w: 4, h: 2 })).toMatch(/^2 rows of 4 is 8 squares\./)
    expect(words.needMath({ who: 'goat', n: 6 })).toBe('6 goats × 4 = 24 squares')
    expect(words.fenceMath(penOf(1), 6, 4)).toBe('2 × (6 + 4) = 20 yards')
    expect(words.fenceMath(penOf(3), 4, 8)).toBe('4 + 8 + 4 = 16 yards')
    expect(words.fenceMath(penOf(5), 4, 10)).toBe('2 × (4 + 10) + 4 = 32 yards')
    const p = penOf(4)
    expect(words.sizeMath(p)).toBe('96 ÷ 8 = 12 yards')
    expect(words.roundMath(p, 12)).toBe('2 × (8 + 12) = 40 yards')
    expect(words.sizeAsk(p)).toBe('8 × ? = 96')
    expect(words.roundAsk(p, 12)).toBe('8 + 12 + 8 + 12 = ?')
    for (const text of [
      '5 × 4 = 20 squares',
      '6 goats × 4 = 24 squares',
      '2 × (6 + 4) = 20 yards',
      '4 + 8 + 4 = 16 yards',
      '2 × (4 + 10) + 4 = 32 yards',
      '96 ÷ 8 = 12 yards',
      '2 × (8 + 12) = 40 yards',
      '8 × ? = 96',
      '8 + 12 + 8 + 12 = ?',
    ])
      expect(spec, text).toContain(`\`${text}\``)
  })
  it('PB-27: the foot of For real? has the round’s own number', () => {
    const say = (p: Pen): string =>
      words
        .footOf(p)
        .map((b) => (typeof b === 'string' ? b : b.chip))
        .join('')
    expect(say(penOf(1))).toBe('You have 20 yards. How much grass can they go round?')
    expect(say(penOf(4))).toBe('Your field needs 96 square yards. How far is it round?')
    for (const p of [penOf(1), penOf(4)]) expect(spec).toContain(`"${say(p)}"`)
  })
})
