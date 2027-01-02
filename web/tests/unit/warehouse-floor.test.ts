// specs/stalls/w04-warehouse-floor.md WF-51: the rules of the bay, the lines, the laying and the results.
import { describe, expect, it } from 'vitest'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { baysOf, QUAYS } from '../warehouse-bays.ts'
import {
  areaOf,
  bareRows,
  boardFor,
  boardOf,
  canDraw,
  choose,
  cut,
  drawRound,
  finishJob,
  firstBlank,
  FIXED,
  freshState,
  gap,
  handOnTotal,
  isQuay,
  judge,
  keyOf,
  kindOf,
  lay,
  layRows,
  LESSON_BAYS,
  legalLines,
  LEVELS,
  mostOf,
  move,
  nameOf,
  newBoard,
  nextJob,
  partsOf,
  places,
  POOL,
  pullTo,
  quayOf,
  RANGE,
  readState,
  ready,
  roundFor,
  serializeState,
  startAtLevel,
  started,
  startVisit,
  stepTo,
  stopsOf,
  tapTo,
  TOTAL,
  wipe,
  withUnfinished,
  write,
  writtenIn,
  type Bay,
  type Board,
  type FloorState,
  type Job,
  type Level,
  type Lines,
  type Part,
} from '../../src/stalls/warehouse-floor/logic/index.ts'

const bay = (across: number, down: number): Bay => ({ across, down })
const sides = (b: Board): string[] => b.parts.map((p) => `${String(p.w)}x${String(p.h)}`)
/** Every part's number set, the right one unless `off` changes it, and the total of them where there is one, `total` off. */
const filled = (b: Board, off: readonly number[] = [], total = 0): Board => {
  const all = b.parts.reduce(
    (now, p, i) => (now.given[i] ? now : write(choose(now, i), areaOf(p) + (off[i] ?? 0))),
    b,
  )
  if (all.total === null) return all
  return write(choose(all, TOTAL), all.numbers.reduce((sum, n) => sum + n, 0) + total)
}
const cells = ({ x, y, w, h }: Part): string[] =>
  Array.from({ length: w * h }, (_, i) => `${String(x + (i % w))},${String(y + Math.floor(i / w))}`)
const upTo = (n: number): number[] => Array.from({ length: n - 1 }, (_, i) => i + 1)
/** A spread of ways to cut a side: none, one line anywhere, and some pairs. */
const cutsOf = (n: number): number[][] => [
  [],
  ...upTo(n).map((a) => [a]),
  ...upTo(n)
    .filter((a) => a % 3 === 0 && a + 2 < n)
    .map((a) => [a, a + 1 + (a % (n - a - 1))]),
]
const everyLines = (b: Bay): Lines[] =>
  cutsOf(b.across)
    .filter((_, i) => i % (b.across > 40 ? 5 : 1) === 0)
    .flatMap((across) =>
      cutsOf(b.down)
        .filter((_, i) => i % 3 === 0)
        .map((down) => ({ across, down })),
    )

describe('§3: the rounds', () => {
  it("every bay a level can draw is inside the level's range and its wheels, whatever the cut", () => {
    for (const level of LEVELS)
      for (const b of baysOf(level, 1)) {
        const { across, down } = RANGE[level === 5 && !isQuay(b) ? 4 : level]
        expect(b.across).toBeGreaterThanOrEqual(across[0])
        expect(b.across).toBeLessThanOrEqual(across[1])
        expect(b.down).toBeGreaterThanOrEqual(down[0])
        expect(b.down).toBeLessThanOrEqual(down[1])
        // No part is bigger than the bay, so the bay is the largest number there is to set. Level 1's is cut already.
        const most = level === 1 ? 10 * b.down : b.across * b.down
        expect(most).toBeLessThanOrEqual(mostOf(level))
      }
  })

  it('WF-15, WF-32: a side ends in 0 only from level 4, and never both; no lesson size is ever a round, either way round', () => {
    const all = LEVELS.flatMap((l) => baysOf(l, 1))
    const tens = (b: Bay): number => [b.across, b.down].filter((n) => n % 10 === 0).length
    for (const level of LEVELS)
      expect(Math.max(...baysOf(level, 1).map(tens)), String(level)).toBe(level < 4 ? 0 : 1)
    for (const { across, down } of LESSON_BAYS)
      for (const b of all)
        expect([nameOf(bay(across, down)), nameOf(bay(down, across))]).not.toContain(nameOf(b))
  })

  it('WF-15: draws never repeat the last bay, either way round, and reach every bay', () => {
    for (const level of LEVELS) {
      const random = seededRandom(level)
      const seen = new Set<string>()
      let last: string | null = null
      for (let i = 0; i < 6000; i++) {
        const { bay: b } = drawRound(level, last, random)
        expect([nameOf(b), nameOf(bay(b.down, b.across))]).not.toContain(last)
        last = nameOf(b)
        seen.add(last)
      }
      if (level === 4 || level === 5) expect(seen.size).toBeGreaterThan(3000)
      else expect(seen.size).toBe(POOL[level].length)
    }
    // 17 across and 12 down is the last floor turned round.
    const turned = drawRound(3, '12x17', () => 0.5)
    expect(nameOf(turned.bay)).not.toBe('17x12')
  })

  it('WF-14: level 1 comes with its line at ten chalked, which stays put', () => {
    const b = newBoard(roundFor(1, bay(17, 6)))
    expect(sides(b)).toEqual(['10x6', '7x6'])
    expect(cut(b, 'down', 3)).toBe(b)
    expect(move(b, 'across', 10, 9)).toBe(b)
    expect(wipe(b, 'across', 10)).toBe(b)
  })
})

describe('§2: chalk lines', () => {
  it('for any lines at all, the parts cover the bay exactly once', () => {
    for (const b of [bay(13, 4), bay(23, 14), bay(29, 19), bay(99, 9)])
      for (const lines of everyLines(b)) {
        const all = partsOf(b, lines).flatMap(cells)
        expect(all.length).toBe(b.across * b.down)
        expect(new Set(all).size).toBe(all.length)
      }
  })

  it('WF-02, WF-03: a string stops on whole tiles inside the bay, and two each way is the most', () => {
    const b = bay(23, 14)
    const none: Lines = { across: [], down: [] }
    expect(pullTo(b, none, 'across', 19.6)).toBe(20)
    expect(pullTo(b, none, 'across', -3)).toBe(1)
    expect(pullTo(b, none, 'across', 40)).toBe(22)
    expect(pullTo(b, { across: [20], down: [] }, 'across', 20.1)).toBe(21)
    expect(pullTo(b, { across: [10, 20], down: [] }, 'across', 5)).toBeNull()
    expect(pullTo(b, { across: [10, 20], down: [] }, 'across', 5, 10)).toBe(5)
    const two = cut(cut(newBoard(FIXED[3]), 'across', 10), 'across', 20)
    expect(cut(two, 'across', 5)).toBe(two)
    expect(places(b, two.lines, 'down')).toHaveLength(13)
  })

  it('WF-05: a tap goes to the nearest ten, or the nearest tile where no ten is left inside', () => {
    const none: Lines = { across: [], down: [] }
    expect(tapTo(bay(23, 14), none, 'across', 14)).toBe(10)
    expect(tapTo(bay(23, 14), none, 'across', 22.8)).toBe(20)
    expect(tapTo(bay(23, 14), { across: [20], down: [] }, 'across', 22)).toBe(10)
    expect(tapTo(bay(23, 14), none, 'down', 2)).toBe(10)
    expect(tapTo(bay(24, 6), none, 'down', 2.2)).toBe(2)
    expect(tapTo(bay(23, 14), { across: [10, 20], down: [] }, 'across', 2)).toBeNull()
  })

  it('WF-05: a line steps by one or by ten, over another line, and never out of the bay', () => {
    const lines: Lines = { across: [10, 12], down: [] }
    const b = bay(23, 14)
    expect(stepTo(b, lines, 'across', 10, 1)).toBe(11)
    expect(stepTo(b, lines, 'across', 11, 1)).toBeNull() // no such line's place: both are taken
    expect(stepTo(b, { across: [11, 12], down: [] }, 'across', 11, 1)).toBe(13)
    expect(stepTo(b, lines, 'across', 12, 10)).toBe(22)
    expect(stepTo(b, lines, 'across', 12, -10)).toBe(2)
    expect(stepTo(b, { across: [1], down: [] }, 'across', 1, -1)).toBeNull()
    expect(stepTo(b, { across: [22], down: [] }, 'across', 22, 1)).toBeNull()
  })

  it('WF-04: adding, moving and wiping a line clears the parts it changes, and no others', () => {
    const start = filled(cut(cut(newBoard(FIXED[3]), 'across', 20), 'down', 10))
    expect(start.numbers).toEqual([200, 30, 80, 12])
    for (const next of [
      cut(start, 'across', 10),
      cut(start, 'down', 12),
      move(start, 'across', 20, 21),
      move(start, 'down', 10, 4),
      wipe(start, 'across', 20),
      wipe(start, 'down', 10),
    ]) {
      const before = new Map(start.parts.map((p, i) => [keyOf(p), start.numbers[i]]))
      next.parts.forEach((p, i) => {
        expect(next.numbers[i]).toBe(before.get(keyOf(p)) ?? 0)
      })
      expect(next.numbers.filter((n) => n > 0).length).toBeLessThan(4)
    }
    expect(cut(start, 'across', 10).numbers).toEqual([0, 0, 30, 0, 0, 12])
    expect(move(start, 'across', 20, 20)).toBe(start)
  })

  it('CW-24, WF-07: the wheels stay with their part, or go to the first new one where it is gone', () => {
    const b = cut(cut(newBoard(FIXED[3]), 'across', 20), 'down', 10)
    expect(b.chosen).toBe(0)
    const last = choose(b, 3) // 3 by 4
    const elsewhere = cut(last, 'down', 5)
    expect(sides(elsewhere)[elsewhere.chosen as number]).toBe('3x4')
    const itself = cut(choose(b, 1), 'across', 21)
    expect(sides(itself)[itself.chosen as number]).toBe('1x10')
    expect(writtenIn(itself)).toBe(0)
  })

  it('WF-06, WF-09: any cut is allowed and so is none; Submit waits for every number', () => {
    const b = newBoard(FIXED[2])
    expect(ready(b)).toBe(false)
    expect(judge(write(b, 144)).outcome).toBe('right')
    const odd = cut(cut(b, 'across', 7), 'down', 1)
    expect(ready(write(odd, 7))).toBe(false)
    expect(judge(filled(odd)).outcome).toBe('right')
  })
})

describe('WF-10: what the crew lays', () => {
  const parts: Part[] = [
    [3, 4],
    [20, 10],
    [3, 10],
    [20, 4],
    [23, 14],
    [29, 19],
    [7, 13],
    [90, 9],
    [1, 1],
    [11, 11],
  ].map(([w, h]) => ({ x: 2, y: 1, w: w!, h: h! }))

  it('is exactly what was written, in pieces that fit, none over another, for every number up to full', () => {
    for (const part of parts)
      for (let n = 1; n <= areaOf(part) + 12; n += areaOf(part) > 300 ? 7 : 1) {
        const pieces = lay(part, n)
        const laid = pieces.flatMap(cells)
        expect(laid.length).toBe(Math.min(n, areaOf(part)))
        expect(new Set(laid).size).toBe(laid.length)
        const room = new Set(cells(part))
        expect(laid.every((c) => room.has(c))).toBe(true)
        for (const p of pieces) expect([1, 10, 100]).toContain(areaOf(p))
        const bare = gap(part, n).flatMap(cells)
        expect(bare.length).toBe(Math.max(0, areaOf(part) - n))
        expect(bare.some((c) => laid.includes(c))).toBe(false)
      }
  })

  it('takes the biggest pieces that fit, and opens them where a part is too narrow', () => {
    const kinds = (w: number, h: number, n: number): string => {
      const count = new Map<string, number>()
      for (const p of lay({ x: 0, y: 0, w, h }, n)) count.set(p.kind, (count.get(p.kind) ?? 0) + 1)
      return [...count].map(([k, c]) => `${String(c)} ${k}`).join(', ')
    }
    expect(kinds(3, 4, 12)).toBe('12 tile')
    expect(kinds(20, 10, 200)).toBe('2 slab')
    expect(kinds(20, 10, 150)).toBe('1 slab, 5 across')
    expect(kinds(20, 4, 60)).toBe('6 across')
    expect(kinds(3, 10, 30)).toBe('3 down')
    expect(kinds(3, 10, 24)).toBe('2 down, 4 tile')
    expect(kinds(23, 14, 322)).toBe('2 slab, 3 down, 8 across, 12 tile')
  })

  it("WF-08: a part's tint goes by its sides alone", () => {
    expect(
      [
        [20, 10],
        [3, 10],
        [20, 4],
        [3, 4],
      ].map(([w, h]) => kindOf({ x: 0, y: 0, w: w!, h: h! })),
    ).toEqual(['slab', 'down', 'across', 'tile'])
  })
})

describe('§4: the results', () => {
  const four = cut(cut(newBoard(FIXED[3]), 'across', 20), 'down', 10)

  it('are right, short, over or both at one tile either side, part by part', () => {
    expect(judge(filled(four))).toMatchObject({
      outcome: 'right',
      total: 322,
      spare: 0,
      line: "That's a floor.",
    })
    expect(judge(filled(four, [0, -1]))).toMatchObject({
      outcome: 'short',
      total: null,
      line: 'Not yet. One tile short.',
    })
    expect(judge(filled(four, [0, 0, 0, 1]))).toMatchObject({
      outcome: 'over',
      total: null,
      spare: 1,
      line: 'Not yet. One tile too many.',
    })
    const both = judge(filled(four, [1, 0, -1]))
    expect(both).toMatchObject({
      outcome: 'both',
      total: null,
      line: 'Not yet. Too many here, too few there.',
    })
    expect(both.parts.map((p) => [p.missing, p.spare])).toEqual([
      [0, 1],
      [0, 0],
      [1, 0],
      [0, 0],
    ])
  })

  it('never cancel out: ten too many here and ten too few there is both, not right', () => {
    expect(judge(filled(four, [10, -10])).outcome).toBe('both')
  })

  it('say the true number too many or short up to twenty, then only that it is more', () => {
    expect(judge(filled(four, [0, 0, 0, 10])).line).toBe('Not yet. Ten tiles too many.')
    expect(judge(filled(four, [10, 0, 0, 10])).line).toBe('Not yet. Twenty tiles too many.')
    expect(judge(filled(four, [10, 0, 1, 10])).line).toBe(
      'Not yet. More than twenty tiles too many.',
    )
    expect(judge(filled(four, [-7, 0, 0, -3])).line).toBe('Not yet. Ten tiles short.')
    expect(judge(filled(four, [-21])).line).toBe('Not yet. More than twenty tiles short.')
  })
})

describe('WF-18: the long quay', () => {
  const none: Lines = { across: [], down: [] }
  const lengths = QUAYS.map((b) => b.across)

  it('has a stretch for each place of its length that is not 0, and they add up to it', () => {
    expect(quayOf(7346)).toEqual([
      { at: 0, size: 7000, unit: 1000 },
      { at: 7000, size: 300, unit: 100 },
      { at: 7300, size: 40, unit: 10 },
      { at: 7340, size: 6, unit: 1 },
    ])
    expect(quayOf(5020).map((s) => s.size)).toEqual([5000, 20])
    for (let n = 101; n <= 9999; n += 7) {
      const all = quayOf(n)
      expect(all.reduce((sum, s) => sum + s.size, 0)).toBe(n)
      expect(all).toHaveLength(String(n).replaceAll('0', '').length)
      all.forEach((s, i) => {
        expect(s.at).toBe(all.slice(0, i).reduce((sum, q) => sum + q.size, 0))
        expect(s.size / s.unit).toBeLessThanOrEqual(9)
      })
    }
  })

  it('WF-15: half of level 5 is quays, half of those a thousand or longer, with two digits that are not 0', () => {
    const random = seededRandom(5)
    const all = Array.from({ length: 4000 }, () => drawRound(5, null, random))
    const quays = all.map((r) => r.bay).filter(isQuay)
    expect(all.every((r) => r.level === 5)).toBe(true)
    expect(quays.length / all.length).toBeCloseTo(0.5, 1)
    expect(quays.filter((b) => b.across >= 1000).length / quays.length).toBeCloseTo(0.5, 1)
    for (const b of quays) {
      expect(String(b.across).replaceAll('0', '').length).toBeGreaterThan(1)
      expect([b.across >= 101, b.across <= 9999, b.down >= 3, b.down <= 9]).not.toContain(false)
    }
    expect(all.every((r) => canDraw(5, r.bay))).toBe(true)
    for (const [across, down] of [
      [5000, 4],
      [300, 4],
      [100, 4],
      [10000, 4],
      [213, 2],
      [213, 10],
      [213.5, 4],
    ] as const)
      expect(canDraw(5, bay(across, down)), String(across)).toBe(false)
    expect(canDraw(4, bay(213, 4))).toBe(false)
    // Never the same one again: not even where the length comes up again.
    const next = drawRound(5, '101x3', () => 0)
    expect(nameOf(next.bay)).toBe('101x4')
  })

  it('a string stops on the marks, and a tap goes to the end of a stretch, or to a mark where none is left', () => {
    const b = bay(7346, 4)
    expect(stopsOf(b, 'across')).toEqual([
      ...[1, 2, 3, 4, 5, 6, 7].map((n) => n * 1000),
      ...[7100, 7200, 7300, 7310, 7320, 7330, 7340, 7341, 7342, 7343, 7344, 7345],
    ])
    expect(stopsOf(b, 'down')).toEqual([1, 2, 3])
    let lines = none
    // Enter puts a line at the largest end that is still free.
    for (const end of [7340, 7300, 7000]) {
      expect(tapTo(b, lines, 'across', b.across)).toBe(end)
      lines = { ...lines, across: [end, ...lines.across] }
    }
    expect(tapTo(b, lines, 'across', b.across)).toBeNull() // three is the most
    expect(pullTo(b, lines, 'across', 5000)).toBeNull()
    expect(pullTo(b, lines, 'across', 5000, 7000)).toBe(5000)
    // 5,020 has one end inside; after it, the marks.
    expect(tapTo(bay(5020, 4), { ...none, across: [5000] }, 'across', 5020)).toBe(5010)
    for (const across of lengths) {
      const q = bay(across, 4)
      const ends = quayOf(across).map((s) => s.at)
      for (let at = 0; at <= across; at += across / 97) {
        expect(ends).toContain(tapTo(q, none, 'across', at))
        expect(stopsOf(q, 'across')).toContain(pullTo(q, none, 'across', at))
      }
    }
  })

  it('WF-03: takes three lines along it and two the other way, each moved by one tile to anywhere', () => {
    let b = newBoard(roundFor(5, bay(7346, 4)))
    for (const at of [7000, 7300, 7340, 10]) b = cut(b, 'across', at)
    for (const at of [1, 2, 3]) b = cut(b, 'down', at)
    expect(b.lines).toEqual({ across: [7000, 7300, 7340], down: [1, 2] })
    expect(b.parts).toHaveLength(12)
    expect(stepTo(b.bay, b.lines, 'across', 7000, 1)).toBe(7001)
    expect(stepTo(b.bay, b.lines, 'across', 7340, 10)).toBeNull()
    const moved = move(b, 'across', 7000, 6999)
    expect(sides(moved).slice(0, 2)).toEqual(['6999x1', '301x1'])
    expect(legalLines(b.bay, { across: [1, 2, 3, 4], down: [] })).toBe(false)
    expect(legalLines(FIXED[4].bay, { across: [1, 2, 3], down: [] })).toBe(false)
    expect(judge(filled(moved)).outcome).toBe('right')
  })

  it('WF-10: what the crew lays is what was written, row by row, and the bare patch is what is missing', () => {
    for (const q of QUAYS)
      for (const part of [
        { x: 0, y: 0, w: q.across, h: q.down },
        { x: 100, y: 1, w: q.across - 100, h: q.down - 1 },
      ]) {
        const full = areaOf(part)
        for (const n of [1, part.w - 1, part.w, part.w + 1, full - 1, full, full + 1, 99999]) {
          if (n < 1) continue
          const rows = layRows(part, n)
          const laid = rows.reduce((sum, r) => sum + areaOf(r), 0)
          expect(laid).toBe(Math.min(n, full))
          rows.forEach((r, i) => {
            expect([r.x, r.y, r.h]).toEqual([part.x, part.y + i, 1])
            if (i < rows.length - 1) expect(r.w).toBe(part.w)
          })
          const bare = bareRows(part, n)
          expect(bare.reduce((sum, r) => sum + areaOf(r), 0)).toBe(full - laid)
          // They meet, and fill the part between them.
          const last = rows.at(-1)!
          if (last.w < part.w) expect(bare[0]).toMatchObject({ x: last.x + last.w, y: last.y })
          else if (bare[0]) expect(bare[0]).toMatchObject({ x: part.x, y: last.y + 1 })
        }
      }
  })

  it('WF-50: a quay left unfinished comes back, and one that could never be drawn doesn’t', () => {
    const s = startAtLevel(freshState(), 5, '2026-01-05')
    const round = roundFor(5, bay(7346, 4))
    const b = filled(cut(cut(newBoard(round), 'across', 7001), 'across', 7300))
    const text = serializeState(withUnfinished(s, { round, first: false, counts: 'all' }, b))
    expect(boardOf(readState(text)!.unfinished!)).toEqual(b)
    for (const name of ['7000x4', '07346x4', '7346x4x1', '7346', 'x4'])
      expect(readState(text.replace('"7346x4"', `"${name}"`))!.unfinished, name).toBeNull()
  })
})

describe('WF-12: the total', () => {
  const start = cut(cut(newBoard(FIXED[4]), 'across', 30), 'down', 20)
  const right = filled(start)

  it('is written by the player from level 4, in a place of its own, and Submit waits for it', () => {
    for (const level of LEVELS) expect(newBoard(FIXED[level]).total).toBe(level < 4 ? null : 0)
    const three = newBoard(FIXED[3])
    expect(choose(three, TOTAL)).toBe(three)
    expect(right.numbers).toEqual([600, 120, 150, 30])
    expect([right.total, right.chosen]).toEqual([900, TOTAL])
    const without = write(right, 0)
    expect([ready(without), ready(right)]).toEqual([false, true])
    expect(without.numbers).toEqual(right.numbers) // the wheels set only the one place
    expect(writtenIn(right)).toBe(900)
    expect(writtenIn(right, 1)).toBe(120)
  })

  it('WF-09: is the last place still to be written, after every part', () => {
    expect(firstBlank(start)).toBe(0)
    expect(firstBlank(write(choose(start, 0), 600))).toBe(1)
    expect(firstBlank(write(choose(start, TOTAL), 9))).toBe(0)
    expect(firstBlank(write(right, 0))).toBe(TOTAL)
    expect(firstBlank(right)).toBeNull()
    expect(firstBlank(filled(newBoard(FIXED[3])))).toBeNull()
  })

  it('too small, too big and right, over right parts and over missed ones', () => {
    const line = 'Not yet. Add the parts again.'
    for (const off of [-1, 1, -100])
      expect(judge(filled(start, [], off))).toMatchObject({ outcome: 'total', total: null, line })
    expect(judge(right)).toMatchObject({ outcome: 'right', total: 900 })
    // A missed part shows first, by itself, whatever the total is.
    for (const off of [-1, 0, 1]) {
      expect(judge(filled(start, [-1], off)).outcome).toBe('short')
      expect(judge(filled(start, [0, 1], off)).outcome).toBe('over')
      expect(judge(filled(start, [1, -1], off)).outcome).toBe('both')
    }
    // It is never judged against the bay: 900 over parts that come to 899 is a missed part.
    expect(judge(filled(start, [-1], 1)).outcome).toBe('short')
  })

  it('WF-16: the small hand taps its place in level 4’s first round, and in no other', () => {
    for (const level of LEVELS) {
      const s = startAtLevel(freshState(), level, '2026-01-05')
      const job = nextJob(s, seededRandom(1))
      expect(handOnTotal(job), String(level)).toBe(level === 4)
      expect(handOnTotal({ ...job, first: false })).toBe(false)
      if (level > 2) expect(job.counts).toBe('all')
    }
  })

  it('is cleared by adding, moving and wiping a line, and by nothing else', () => {
    for (const next of [
      cut(right, 'across', 10),
      move(right, 'across', 30, 29),
      wipe(right, 'down', 20),
    ]) {
      expect(next.total).toBe(0)
      // The wheels were on it: they go on to the first of the new parts, at 0.
      expect(next.chosen).toBe(next.numbers.indexOf(0))
    }
    expect(write(choose(right, 1), 7).total).toBe(900)
    expect(cut(right, 'across', 30)).toBe(right)
    expect(cut(filled(newBoard(FIXED[3])), 'across', 10).total).toBeNull()
  })

  it('missed alone, Lay it again keeps the lines and the parts, and only the total is to be written', () => {
    const s = startAtLevel(freshState(), 4, '2026-01-05')
    const job = nextJob(s, seededRandom(1))
    const again = (b: Board): Job => finishJob(s, job, b, seededRandom(1)).again
    const kept = boardFor(again(filled(start, [], 10)))
    expect(kept).toMatchObject({
      lines: { across: [30], down: [20] },
      numbers: [600, 120, 150, 30],
      total: 0,
      chosen: TOTAL,
    })
    expect(started(again(filled(start, [], 10)), kept)).toBe(false)
    for (const b of [right, filled(start, [1]), filled(start, [1], 5)])
      expect(boardFor(again(b))).toEqual(newBoard(FIXED[4]))
    // BK-141: it counts as any round laid again after a miss.
    expect(again(filled(start, [], 10)).counts).toBe('all')
    const { state } = finishJob(s, job, filled(start, [], 10), seededRandom(1))
    expect(state).toMatchObject({ fall: 1, climb: 0 })
  })

  it('WF-50: is stored with the round and comes back, on its own place too; a round stored before there was one reads as before', () => {
    const s = startAtLevel(freshState(), 4, '2026-01-05')
    const job = nextJob(s, seededRandom(1))
    for (const b of [right, write(right, 0), choose(right, 2)]) {
      const back = readState(serializeState(withUnfinished(s, job, b)))!
      expect(boardOf(back.unfinished!)).toEqual(b)
    }
    const old =
      '{"v":1,"level":3,"climb":7,"fall":0,"lastVisitDay":"2026-01-05","met":[1,2,3],"lastBay":"17x12","lastPicture":"crab","unfinished":{"level":3,"bay":"23x14","given":0,"first":false,"counts":"all","lines":{"across":[20],"down":[]},"numbers":[280,0],"chosen":1}}'
    const read = readState(old)!
    expect(boardOf(read.unfinished!)).toMatchObject({ numbers: [280, 0], total: null, chosen: 1 })
    // Written again it is the same, but for the stars, which weren't counted then (TS-14).
    expect(JSON.parse(serializeState(read))).toEqual({
      ...(JSON.parse(old) as object),
      ...{ run: 0, stars: 0, reachedLevel4: false, dayCheck: null },
    })
    // Where there is one it has to be there, a number the wheels can show, and nowhere else.
    const bent = (text: string, a: string, b: string) => readState(text.replace(a, b))!.unfinished
    const text = serializeState(withUnfinished(s, job, right))
    expect(bent(text, '"total":900', '"total":900')).not.toBeNull()
    expect(bent(text, ',"total":900', '')).toBeNull()
    expect(bent(text, '"total":900', '"total":10000')).toBeNull()
    expect(bent(old, '"chosen":1', '"chosen":1,"total":5')).toBeNull()
    expect(bent(old, '"chosen":1', '"chosen":"total"')).toBeNull()
  })
})

describe('§3: what comes next, and the level', () => {
  const DAY = '2026-01-05'
  const play = (s: FloorState, right: boolean, random = seededRandom(3)) => {
    const job = nextJob(s, random)
    const board = filled(newBoard(job.round), right ? [] : [0, 1])
    // A bay that isn't cut has one part only.
    const missed =
      right || board.parts.length > 1 ? board : write(board, areaOf(board.parts[0]!) + 1)
    return { job, end: finishJob(s, job, missed, random) }
  }
  const run = (s: FloorState, results: string): FloorState => {
    const random = seededRandom(9)
    return [...results].reduce((now, r) => play(now, r === '+', random).end.state, s)
  }

  it('WF-16: the first round ever is 13 by 4 with the 40 written, and counts toward nothing', () => {
    const job = nextJob(freshState(), seededRandom(1))
    expect(job).toMatchObject({ first: true, counts: 'nothing', round: FIXED[1] })
    const b = newBoard(job.round)
    expect([b.numbers, b.given, b.chosen]).toEqual([[40, 0], [true, false], 1])
    expect(choose(b, 0)).toBe(b) // the 40 is not the player's to set
    const { end } = play(freshState(), true)
    expect(end.state).toMatchObject({ level: 1, climb: 0, fall: 0, met: [1] })
    expect(end.again.counts).toBe('nothing')
  })

  it('WF-16, TS-29: level 2 opens with the cut shown, so that round counts toward nothing either way', () => {
    const two = startAtLevel(freshState(), 2, DAY)
    expect(nextJob(two, seededRandom(1))).toMatchObject({ first: true, counts: 'nothing' })
    for (const right of [true, false]) {
      const { end } = play(two, right)
      expect(end.state).toMatchObject({ level: 2, climb: 0, fall: 0, met: [1, 2] })
      expect(end.again.counts).toBe('nothing')
    }
    // Level 3's has no hand, so it counts.
    expect(nextJob(startAtLevel(two, 3, DAY), seededRandom(1)).counts).toBe('all')
  })

  it('TS-29: each level opens with its fixed round the first time, and random ones follow', () => {
    let s = startAtLevel(freshState(), 2, DAY)
    expect(nextJob(s, seededRandom(1)).first).toBe(true)
    expect(nameOf(nextJob(s, seededRandom(1)).round.bay)).toBe('24x6')
    s = play(s, true).end.state
    expect(nextJob(s, seededRandom(1)).first).toBe(false)
    expect(nameOf(nextJob(startAtLevel(s, 3, DAY), seededRandom(1)).round.bay)).toBe('23x14')
  })

  it('BK-80: three right in a row climb one, three misses fall one, and the last level is the top', () => {
    const one = run(freshState(), '+')
    expect(run(one, '++').level).toBe(1)
    expect(run(one, '++-++').level).toBe(1)
    expect(run(one, '+++')).toMatchObject({ level: 2, climb: 0 })
    expect(run(one, '++++++').level).toBe(2) // level 2's first round was a teaching round
    expect(run(one, '+++++++').level).toBe(3)
    expect(run(one, '++++++++++').level).toBe(4) // level 3's first round counts, and so does level 4's
    expect(run(one, '+'.repeat(20)).level).toBe(LEVELS.at(-1))
    expect(run(startAtLevel(one, 3, DAY), '---').level).toBe(2)
    expect(run(one, '-----').level).toBe(1)
  })

  it('BK-141: laid again after it was right it counts for nothing; after a miss it counts', () => {
    const s = startAtLevel(run(freshState(), '+'), 3, DAY)
    expect(play(s, true).end.again).toMatchObject({ first: false, counts: 'nothing' })
    expect(play(s, false).end.again.counts).toBe('all')
    const low = run(s, '--')
    expect(play(low, false).end.again.counts).toBe('no level') // that miss moved the player down
  })

  it('BK-81: a later day starts one level down and puts a round away; the same day keeps it', () => {
    const s = startVisit(startAtLevel(freshState(), 3, DAY), DAY).state
    const job = nextJob(s, seededRandom(1))
    const kept = withUnfinished(s, job, cut(newBoard(job.round), 'across', 20))
    expect(startVisit(kept, DAY)).toEqual({ state: kept, later: false })
    expect(startVisit(kept, '2026-01-04').state).toBe(kept)
    expect(startVisit(kept, '2026-01-06')).toMatchObject({
      later: true,
      state: { level: 2, unfinished: null, lastVisitDay: '2026-01-06' },
    })
  })

  it('TS-14, BK-82, BK-83: the first right floor earns one star, and five in a row from level 3 on the second', () => {
    expect(run(freshState(), '+').stars).toBe(0) // a teaching round
    expect(run(freshState(), '+-+')).toMatchObject({ stars: 1, run: 0 })
    const s = startAtLevel(freshState(), 3, DAY)
    expect(run(s, '++++')).toMatchObject({ level: 4, stars: 1, run: 4, reachedLevel4: true })
    expect(run(s, '+++++')).toMatchObject({ stars: 2, run: 5 })
    expect(run(s, '++++-++++')).toMatchObject({ stars: 1, run: 4 })
    expect(run(s, '++++-+++++')).toMatchObject({ stars: 2, run: 5 })
    // Once met, it stays met.
    expect(run(s, '+++++------').stars).toBe(2)
  })

  it('BK-141: a floor laid again after it was right moves no star', () => {
    const s = startAtLevel(freshState(), 3, DAY)
    const { end } = play(s, true)
    const board = filled(newBoard(end.again.round))
    expect(finishJob(end.state, end.again, board, seededRandom(1)).state).toMatchObject({
      stars: 1,
      run: 1,
      climb: 1,
    })
  })

  it('BK-84 to BK-85a: a later day’s first three rounds earn the third star, or lose it at a miss', () => {
    const on = (stars: FloorState['stars'], level: Level, day = '2026-01-06'): FloorState =>
      startVisit({ ...startAtLevel(run(freshState(), '+'), level, DAY), stars }, day).state
    const s = on(2, 5)
    expect(s).toMatchObject({ level: 4, dayCheck: { decide: 'earn', rounds: 0 } })
    const two = readState(serializeState(run(s, '++')))!
    expect(two).toMatchObject({ stars: 2, dayCheck: { rounds: 2 } })
    expect(run(two, '+')).toMatchObject({ stars: 3, dayCheck: null })
    expect(run(s, '+-++')).toMatchObject({ stars: 2, dayCheck: null })
    expect(on(2, 3).dayCheck).toBeNull() // never at level 4
    expect(on(1, 5).dayCheck).toBeNull()
    expect(on(2, 5, DAY).dayCheck).toBeNull() // the same day
    expect(run(on(3, 5), '-').stars).toBe(2)
    expect(run(on(3, 5), '+++-').stars).toBe(3)
  })

  it('WF-20: the picture is never the same one twice running', () => {
    const random = seededRandom(5)
    let s = startAtLevel(freshState(), 3, DAY)
    for (let i = 0; i < 60; i++) {
      const was = s.lastPicture
      s = play(s, true, random).end.state
      expect(s.lastPicture).not.toBe(was)
    }
  })

  it('WF-50, GF-10: the state and an unfinished round come back exactly, at every level', () => {
    for (const level of LEVELS) {
      const s = startAtLevel(freshState(), level, DAY)
      const job = nextJob(s, seededRandom(1))
      const start = newBoard(job.round)
      expect(started(job, start)).toBe(false)
      const b = write(level === 1 ? start : choose(cut(start, 'across', 20), 1), 7)
      expect(started(job, b)).toBe(true)
      const kept = withUnfinished(s, job, b)
      const back = readState(serializeState(kept))!
      expect(back).toEqual(kept)
      expect(boardOf(back.unfinished!)).toEqual(b)
    }
  })

  it('WF-50: a game saved before stars were counted keeps its level and its counts, and starts with none', () => {
    const old = (level: Level): string =>
      JSON.stringify({
        ...{ v: 1, level, climb: 2, fall: 0, lastVisitDay: DAY, met: [1, 2, 3] },
        ...{ lastBay: '23x14', lastPicture: 'crab', unfinished: null },
      })
    for (const level of LEVELS)
      expect(readState(old(level))).toEqual({
        ...freshState(),
        ...{ level, climb: 2, lastVisitDay: DAY, met: [1, 2, 3] },
        ...{ lastBay: '23x14', lastPicture: 'crab', reachedLevel4: level >= 4 },
      })
  })

  it('WF-50: the stars come back as they were, and ones that can not be give null', () => {
    const s: FloorState = {
      ...startAtLevel(freshState(), 4, DAY),
      ...{ stars: 2, run: 7, dayCheck: { day: DAY, decide: 'earn', rounds: 1 } },
    }
    const text = serializeState(s)
    expect(JSON.parse(text)).toMatchObject({ v: 1 })
    expect(readState(text)).toEqual(s)
    for (const [from, to] of [
      ['"stars":2', '"stars":4'],
      ['"stars":2', '"stars":null'],
      ['"run":7', '"run":-1'],
      ['"reachedLevel4":true', '"reachedLevel4":1'],
      ['"rounds":1', '"rounds":3'],
      ['"decide":"earn"', '"decide":"win"'],
      [`"day":"${DAY}"`, '"day":"today"'],
    ] as const) {
      expect(text).toContain(from)
      expect(readState(text.replace(from, to)), to).toBeNull()
    }
  })

  it('WF-50: a round that can not be read is put away by itself, and a strange state gives null', () => {
    const s = startAtLevel(freshState(), 3 as Level, DAY)
    const text = serializeState(withUnfinished(s, nextJob(s, seededRandom(1)), four()))
    const bent = (change: (u: Record<string, unknown>) => void): FloorState | null => {
      const o = JSON.parse(text) as { unfinished: Record<string, unknown> }
      change(o.unfinished)
      return readState(JSON.stringify(o))
    }
    expect(bent(() => undefined)?.unfinished).not.toBeNull()
    for (const change of [
      (u: Record<string, unknown>) => (u['bay'] = '40x14'),
      (u: Record<string, unknown>) => (u['lines'] = { across: [25], down: [] }),
      (u: Record<string, unknown>) => (u['numbers'] = [1]),
      (u: Record<string, unknown>) => (u['numbers'] = [1000, 0, 0, 0]),
      (u: Record<string, unknown>) => (u['chosen'] = 4),
      (u: Record<string, unknown>) => (u['given'] = 1),
    ])
      expect(bent(change)).toEqual(s)
    for (const bad of ['', 'null', '{}', '{"v":99}', text.replace('"level":3', '"level":9')])
      expect(readState(bad)).toBeNull()
  })
  const four = (): Board => cut(cut(newBoard(FIXED[3]), 'across', 20), 'down', 10)
})
