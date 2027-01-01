// Slide Repair's rounds, its judge, its words and how its slides are drawn (specs/stalls/w04-slide-repair.md §2 to §5).
import { describe, expect, it } from 'vitest'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { dirOf, gap, reach } from '../../src/stalls/slide-repair/ground.ts'
import {
  apart,
  complete,
  corner,
  fitOf,
  fresh,
  give,
  judge,
  LESSON,
  lies,
  nextSide,
  norm,
  read,
  ROUNDS,
  STRAIGHT,
  takes,
  tilts,
  turned,
  type Slide,
} from '../../src/stalls/slide-repair/rounds.ts'
import { endOf } from '../../src/stalls/slide-repair/scene.ts'
import { cornersOf } from '../../src/stalls/slide-repair/spots.ts'
import { offBody, tenOf } from '../../src/stalls/slide-repair/tool.ts'
import {
  footOf,
  LESSONS,
  noteOf,
  openingOf,
  RESULT,
  resultOf,
  sideOf,
} from '../../src/stalls/slide-repair/words.ts'
import { spoken } from '../../src/stalls/shop/board.ts'
import { ALL, answer, laid, planOf, slideOf, SMALLEST } from '../slide-hands.ts'

const every: readonly Slide[] = LEVELS.flatMap((l) => ROUNDS.pool(l))
const spots = (s: Slide): string[] => s.corners.map((c) => c.spot)

describe('the rounds (§4)', () => {
  it('SR-21: there are ten or more at every level, and each can be solved with what it gives', () => {
    for (const l of LEVELS) expect(ROUNDS.pool(l).length, String(l)).toBeGreaterThanOrEqual(10)
    for (const s of every) {
      const w = answer(s)
      expect(w.picks, s.id).not.toContain(-1)
      expect(complete(s, w), s.id).toBe(true)
      expect(judge(s, w), s.id).toEqual({ right: true, how: 'right', at: -1 })
      expect(read(s, JSON.parse(JSON.stringify(w))), s.id).toEqual(w)
      expect(complete(s, fresh(s)), s.id).toBe(false)
    }
  })
  it('has the first rounds the spec names', () => {
    const deg = (l: 1 | 2 | 4 | 5) => slideOf(l).corners.map((c) => c.deg)
    expect([deg(1), slideOf(1).rack]).toEqual([[140], [120, 40, 140, 160]])
    expect([deg(2), slideOf(2).rack]).toEqual([
      [130, 140],
      [150, 130, 50, 140, 120, 40],
    ])
    expect([slideOf(3).plan, slideOf(3).start]).toEqual([40, 65])
    expect([deg(4), slideOf(4).rack]).toEqual([[145], [140, 155, 130, 145, 135, 150]])
    expect([deg(5), slideOf(5).rack]).toEqual([
      [137, 146],
      [143, 137, 147, 135],
    ])
  })
  it('SR-15, SR-26: no corner, piece or plan is 90, out of range, or a number of the lessons', () => {
    for (const s of every)
      for (const d of [
        ...(s.job === 'build' ? [s.plan] : s.corners.map((c) => c.deg)),
        ...s.rack,
      ]) {
        expect(d, s.id).toBeGreaterThanOrEqual(30)
        expect(d, s.id).toBeLessThanOrEqual(160)
        expect(LESSON as readonly number[], s.id).not.toContain(d)
      }
    const said = LESSONS.flat()
      .map((p) => p.text)
      .join(' ')
    for (const n of said.match(/\d+(?=°)/g) ?? []) expect([...LESSON, 180]).toContain(Number(n))
  })
  it('SR-16: level 1 has printed numbers, 20 or more apart, with the one from the other end', () => {
    for (const s of ROUNDS.pool(1)) {
      const [c] = s.corners
      expect(s.rack).toHaveLength(4)
      for (const d of s.rack) expect(d % 20).toBe(0)
      const sorted = s.rack.toSorted((a, b) => a - b)
      for (const [i, d] of sorted.entries())
        if (i) expect(d - (sorted[i - 1] ?? 0)).toBeGreaterThan(19)
      if (c!.deg !== 160) expect(s.rack).toContain(180 - c!.deg)
      // START goes on the part that runs out.
      expect(c!.a).toBe(c!.to)
      expect(c!.spot).not.toBe('top')
    }
    expect(new Set(ROUNDS.pool(1).flatMap(spots)).size).toBe(2)
    expect(new Set(ROUNDS.pool(1).map((s) => s.corners[0]?.deg)).size).toBe(7)
  })
  it('SR-17: level 2 turns the protractor over for the top, and has both numbers from the other end', () => {
    for (const s of ROUNDS.pool(2)) {
      const [one, two] = s.corners
      expect(s.rack).toHaveLength(6)
      expect(new Set(s.rack).size).toBe(6)
      expect(one!.deg).not.toBe(two!.deg)
      expect([one!.spot, one!.a]).toEqual(['top', 180])
      for (const c of s.corners) expect(s.rack).toContain(180 - c.deg)
      for (const d of s.rack) expect(d % 10).toBe(0)
    }
    expect(new Set(ROUNDS.pool(2).map((s) => s.corners[1]?.spot))).toEqual(
      new Set(['foot', 'hairpin']),
    )
  })
  it('SR-18: level 3 pulls a foot or a top, and starts 10 to 30 away from the plan', () => {
    for (const s of ROUNDS.pool(3)) {
      expect(s.plan % 10).toBe(0)
      expect(s.start % 5).toBe(0)
      expect(Math.abs(s.plan - s.start)).toBeGreaterThanOrEqual(10)
      expect(Math.abs(s.plan - s.start)).toBeLessThanOrEqual(30)
      const [least, most] = tilts(s)
      expect(least).toBeLessThan(Math.min(s.plan, s.start))
      expect(most).toBeGreaterThan(Math.max(s.plan, s.start))
    }
    expect(new Set(ROUNDS.pool(3).map((s) => s.pull)).size).toBe(2)
  })
  it('SR-19: level 4 has six neighbors 5 apart, in fives, leaning either way', () => {
    const rank = new Set<number>()
    for (const s of ROUNDS.pool(4)) {
      const sorted = s.rack.toSorted((a, b) => a - b)
      expect(sorted).toHaveLength(6)
      for (const [i, d] of sorted.entries()) expect(d).toBe((sorted[0] ?? 0) + i * 5)
      expect(s.corners[0]!.deg % 10).toBe(5)
      rank.add(sorted.indexOf(s.corners[0]!.deg))
    }
    expect(rank.size).toBeGreaterThan(4)
    const left = ROUNDS.pool(4).filter((s) => s.left).length
    expect(Math.abs(left * 2 - ROUNDS.pool(4).length)).toBeLessThan(3)
    expect(new Set(ROUNDS.pool(4).flatMap(spots)).size).toBe(3)
  })
  it('SR-20: level 5 has one 2 away, one 10 away, and one counted the wrong way from a ten', () => {
    for (const s of ROUNDS.pool(5)) {
      const d = s.corners[0]!.deg
      expect(s.rack).toHaveLength(4)
      expect(s.rack).toContain(20 * Math.round(d / 10) - d)
      const off = s.rack.map((r) => Math.abs(r - d))
      expect(off).toContain(2)
      expect(off).toContain(10)
      expect(s.corners[1]!.deg % 5).not.toBe(0)
    }
    expect(new Set(ROUNDS.pool(5).map((s) => s.left)).size).toBe(2)
  })
})

describe('the protractor (SR-04, SR-05, EU-04)', () => {
  it('reaches the other side from START one way round only, and turns any way', () => {
    for (const s of every)
      for (const c of s.corners) {
        expect(c.deg).toBeLessThan(180)
        expect(new Set([c.a, norm(c.a + c.deg)])).toEqual(new Set([c.from, c.to]))
      }
    const c = corner('foot', 140, 0)
    expect(c).toMatchObject({ a: 0, deg: 140 })
    const how = (turn: number, on: number | null = 0) => lies(c, { on, turn })
    expect([how(0), how(140), how(180), how(320), how(33), how(0, null)]).toEqual([
      'good',
      'over',
      'away',
      'away',
      'free',
      'off',
    ])
  })
  it('clicks onto a side within 7 degrees, and else goes in steps', () => {
    const c = corner('foot', 143, 9)
    expect(turned(c, 15.9, 5)).toBe(9)
    expect(turned(c, 17, 5)).toBe(15)
    expect(turned(c, 137, 5)).toBe(143)
    expect(turned(c, 359 - 360, 1)).toBe(359)
    expect(turned(undefined, 52, 5)).toBe(50)
    expect(nextSide(c, 77)).toBe(9)
    expect(nextSide(c, 9)).toBe(143)
    expect(nextSide(c, 143)).toBe(9)
  })
  it('SR-05: the note names the next corner, the side START goes on, and the big button', () => {
    const s = slideOf(2)
    const w = fresh(s)
    const note = (on: number | null, turn: number, picks = w.picks) =>
      noteOf(s, { ...w, picks }, s.corners, on, turn)
    expect(note(null, 20)).toBe('Drag the protractor. Put its red dot on corner 1.')
    expect(note(0, 20)).toBe('Turn START onto the flat part.')
    expect(note(0, 0)).toBe('START points away. Turn it onto the flat part.')
    expect(note(0, 310)).toBe('No number there. Turn START onto the flat part.')
    expect(note(0, 180)).toBe('Read the number at the red line. Tap that piece.')
    expect(note(0, 180, [1, null])).toBe('Drag the protractor. Put its red dot on corner 2.')
    expect(note(1, 20, [1, null])).toBe('Turn START onto the bottom part.')
    expect(note(0, 180, [null, 3])).toBe('Read the number at the red line. Tap that piece.')
    expect(note(1, 350, [null, 3])).toBe('Drag the protractor. Put its red dot on corner 1.')
    expect(note(1, 350, [1, 3])).toBe('All set. Now press Put them in.')
  })
  it('SR-05: names no number but the one on the card, and doesn’t tell whether it is reached', () => {
    for (const s of every) {
      const w = fresh(s)
      const wanted = s.job === 'build' ? s.plan : s.job === 'bend' ? s.corners[1]?.deg : null
      const all = new Set<string>()
      const corners = cornersOf(s, s.start)
      for (const on of [null, ...corners.keys()])
        for (let turn = 0; turn < 360; turn++) all.add(noteOf(s, w, corners, on, turn))
      const done = { ...w, picks: w.picks.map((_, i) => i) }
      if (s.job === 'bend') {
        const at = (bend: number): string =>
          noteOf(s, { ...done, bench: true, bend }, corners, 0, 0)
        expect(new Set(Array.from({ length: 160 }, (_, i) => at(20 + i))).size).toBe(1)
        all.add(at(100)).add(at(180))
        all.add(noteOf(s, { ...w, bench: true, bend: 100 }, corners, 0, 0))
      }
      if (s.job === 'build') {
        const [least, most] = tilts(s)
        const told = new Set<string>()
        for (let steep = least; steep <= most; steep += 5)
          if (steep !== s.start) told.add(noteOf(s, { ...w, steep }, cornersOf(s, steep), 0, 0))
        expect(told.size).toBe(1)
        for (const t of told) all.add(t)
      }
      for (const t of all)
        for (const d of t.replace(/corner \d/gi, '').match(/\d+/g) ?? [])
          expect(Number(d), t).toBe(wanted)
    }
  })
  it('SR-04: the side START goes on is what it is called', () => {
    /** How far a side is from level. */
    const slope = (d: number): number => Math.min(d % 180, 180 - (d % 180))
    for (const s of every) {
      if (s.job === 'build') continue
      for (const c of s.corners) {
        const other = (c.a + c.deg) % 360
        const name = sideOf(s, c)
        expect(name === 'the flat part').toBe(slope(c.a) === 0)
        if (name === 'the steep part') expect(slope(c.a)).toBeGreaterThan(slope(other))
        if (name === 'the bottom part') {
          expect(c.a).toBe(c.to)
          expect(slope(c.a)).toBeLessThan(slope(other))
        }
      }
    }
  })
  it('the lens shows the ten that the side is in', () => {
    expect(tenOf(137)).toEqual([130, 140])
    expect(tenOf(140)).toEqual([140, 150])
    expect(tenOf(179)).toEqual([170, 180])
  })
})

describe('the judge (§3, SR-10)', () => {
  it('EU-03: every line that says too much or too little is true of every miss it can follow', () => {
    for (const s of every) {
      if (s.job === 'build') {
        const [least, most] = tilts(s)
        for (let steep = least; steep <= most; steep += 5) {
          const end = judge(s, { ...fresh(s), steep })
          expect(end.right).toBe(steep === s.plan)
          expect(resultOf(s, end)).toBe(
            steep === s.plan ? RESULT.built : steep < s.plan ? RESULT.low : RESULT.steep,
          )
        }
        continue
      }
      const right = answer(s)
      for (const [i, d] of s.rack.entries()) {
        for (let at = 0; at < takes(s); at++) {
          const w = give({ ...right, picks: right.picks.map((p) => (p === i ? null : p)) }, i, at)
          const c = s.corners[at]!
          const how = fitOf(c, d)
          if (how === 'sharp') expect(d).toBeLessThan(c.deg)
          if (how === 'flat') expect(d).toBeGreaterThan(c.deg)
          if (how === 'back') {
            expect(d).toBe(180 - c.deg)
            expect(Math.abs(d - c.deg)).toBeGreaterThan(39)
          }
          if (d === c.deg || w.picks.includes(null)) continue
          const line = resultOf(s, judge(s, w))
          expect(line).toMatch(/^Not yet\. /)
          expect(line).not.toContain(String(c.deg))
          if (s.corners.length > 1) expect(line).toContain(`corner\u00a0${String(at + 1)}`)
        }
      }
    }
  })
  it('one degree either side of the order is not it', () => {
    for (const s of ROUNDS.pool(5)) {
      const w = answer(s)
      expect(resultOf(s, judge(s, { ...w, bend: w.bend - 1 }))).toBe(RESULT.sharp2)
      expect(resultOf(s, judge(s, { ...w, bend: w.bend + 1 }))).toBe(RESULT.flat2)
    }
  })
  it('the first corner that doesn’t fit is the one that is named', () => {
    const s = slideOf(2)
    expect(judge(s, { ...fresh(s), picks: [0, 4] })).toEqual({ right: false, how: 'flat', at: 0 })
    expect(judge(s, { ...fresh(s), picks: [1, 5] })).toEqual({ right: false, how: 'back', at: 1 })
  })
})

describe('what is kept (SH-50)', () => {
  it('reads back only what fits its round', () => {
    const s = slideOf(5)
    const w = { ...answer(s), tool: laid(0, 180) }
    expect(read(s, w)).toEqual(w)
    for (const bad of [
      null,
      {},
      { ...w, picks: [4] },
      { ...w, picks: [1, 2] },
      { ...w, bend: 181 },
      { ...w, bend: 130.5 },
      { ...w, steep: 40 },
      { ...w, bench: 1 },
    ])
      expect(read(s, bad), JSON.stringify(bad)).toBeNull()
    // A protractor that can't be there only goes back to where it began.
    expect(read(s, { ...w, tool: { on: 7, x: 0, y: 0, turn: 0 } })?.tool).toBeNull()
    const b = slideOf(3)
    expect(read(b, { ...fresh(b), steep: 42 })).toBeNull()
    expect(read(b, { ...fresh(b), steep: 90 })).toBeNull()
    expect(read(slideOf(1), { ...fresh(slideOf(1)), bend: 120 })).toBeNull()
    expect(read(slideOf(2), { ...fresh(slideOf(2)), picks: [1, 1] })).toBeNull()
  })
  it('SR-06: a piece is for one corner, and goes back when it is given there again', () => {
    const w = fresh(slideOf(2))
    const one = give(w, 3, 0)
    expect(one.picks).toEqual([3, null])
    expect(give(one, 3, 1).picks).toEqual([null, 3])
    expect(give(one, 2, 0).picks).toEqual([2, null])
    expect(give(one, 3, 0).picks).toEqual([null, null])
  })
})

describe('how it is drawn (SR-08, SR-21, EU §4)', () => {
  for (const [name, size] of Object.entries({ ...ALL, ...SMALLEST }))
    it(`every corner is as wide as the round says, and the protractor turns all the way round on it: ${name}`, () => {
      for (const s of every)
        for (const steep of s.job === 'build' ? [tilts(s)[0], s.plan, tilts(s)[1]] : [0]) {
          const { ground: g, scene, cart, buttons } = planOf(s, size, steep)
          const all = s.job === 'build' ? [corner('foot', steep, 180)] : s.corners
          all.forEach((c, i) => {
            const [a, v, b] = [g.way[i]!, g.way[i + 1]!, g.way[i + 2]!]
            const want = s.job === 'build' ? 180 - steep : c.deg
            expect(apart(dirOf(v, a), dirOf(v, b)), s.id).toBeCloseTo(want, 5)
            const far = reach(g.r)
            expect(v.x - far, s.id).toBeGreaterThanOrEqual(scene.x)
            expect(v.x + far, s.id).toBeLessThanOrEqual(scene.x + scene.w)
            expect(v.y - far, s.id).toBeGreaterThanOrEqual(scene.y)
            expect(v.y + far, s.id).toBeLessThanOrEqual(scene.y + scene.h)
          })
          // The two ends of what is between two corners never meet.
          if (s.corners.length > 1)
            expect(gap(g.way[1]!, g.way[2]!), s.id).toBeGreaterThan(2 * g.miss)
          // FR-03: the playground is clear of the cart and of every button.
          for (const r of [cart, ...Object.values(buttons)])
            expect(
              r.x >= scene.x + scene.w + 4 ||
                r.y >= scene.y + scene.h + 4 ||
                r.y + r.h <= scene.y - 1,
              `${s.id} ${JSON.stringify(r)}`,
            ).toBe(true)
        }
    })
  it('a piece that fits ends where the slide goes on', () => {
    for (const s of every)
      if (s.job !== 'build')
        for (const c of s.corners) {
          expect(endOf(c, c.deg)).toBe(c.to)
          expect(apart(endOf(c, c.deg - 10), c.from)).toBe(c.deg - 10)
        }
  })
  it('its body is the half circle with its band, whichever way START points', () => {
    const t = { x: 0, y: 0, turn: 90 }
    expect(offBody(t, 100, { x: -50, y: 0 })).toBe(0)
    expect(offBody(t, 100, { x: 50, y: 0 })).toBeCloseTo(27)
    expect(offBody(t, 100, { x: 0, y: -120 })).toBeCloseTo(20)
  })
})

describe('the words (§5)', () => {
  it('names the plan’s own number in the job', () => {
    for (const s of ROUNDS.pool(3)) expect(openingOf(s)).toContain(`${String(s.plan)}° steep`)
  })
  it('SR-27: the foot of For real? has the round’s own numbers', () => {
    expect(spoken(footOf(slideOf(1)))).toContain('4 pieces, from 40° to 160°')
    expect(spoken(footOf(slideOf(3)))).toContain('40°')
    expect(spoken(footOf(slideOf(5)))).toContain('Your corner is 146°')
    // A piece is named by the corner it makes, not by how far it is bent.
    for (const level of LEVELS)
      expect(spoken(footOf(slideOf(level)))).not.toMatch(/bend is|its bend/)
  })
  it('a straight pipe is not a piece', () => {
    expect(STRAIGHT).toBe(180)
  })
})
