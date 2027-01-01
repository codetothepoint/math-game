// specs/stalls/w04-stained-glass.md §4 and §5: the pictures, the rounds, and what is right, worked out here on its own.
import { describe, expect, it } from 'vitest'
import { TINT } from '../../src/stalls/stained-glass/glass.ts'
import { EMPTY, type Fold, type Pane } from '../../src/stalls/stained-glass/panes.ts'
import { PICTURES } from '../../src/stalls/stained-glass/pictures.ts'
import {
  apart,
  complete,
  nothing,
  pieceOf,
  put,
  read,
  ROUNDS,
  turned,
  waysToFold,
  windowOf,
  works,
  type Job,
} from '../../src/stalls/stained-glass/rounds.ts'
import {
  footOf,
  lineOf,
  NAME,
  OPENING,
  openingOf,
  OPENINGS,
  SAYS,
  staysEmpty,
  symmetry,
} from '../../src/stalls/stained-glass/words.ts'
import { answer, EVERY, gaps, job, LEVELS, miss } from '../stained-stand.ts'

const WAYS: readonly Fold[] = [0, 45, 90, 135]
/** A place from its row and column, folded by hand. */
const over = (k: number, f: Fold): number => {
  const [r, c] = [Math.floor(k / 6), k % 6]
  return f === 0
    ? r * 6 + 5 - c
    : f === 90
      ? (5 - r) * 6 + c
      : f === 135
        ? c * 6 + r
        : (5 - c) * 6 + 5 - r
}
/** Where the corner of a half pane comes to lie, by its own place in a pane of two by two. */
const CORNERS = [
  [0, 0],
  [0, 1],
  [1, 1],
  [1, 0],
] as const
function seen(p: Pane, f: Fold): Pane {
  if (p.length < 2) return p
  const [r, c] = CORNERS[Number(p[1])]!
  const [a, b] = f === 0 ? [r, 1 - c] : f === 90 ? [1 - r, c] : f === 135 ? [c, r] : [1 - c, 1 - r]
  return `${p[0]!}${String(CORNERS.findIndex(([x, y]) => x === a && y === b))}`
}
const same = (w: readonly Pane[], f: Fold): boolean =>
  w.every((p, k) => seen(w[over(k, f)]!, f) === p)
/** Whether a window can be made to match along a line with all of the glass and no more: every way is tried. */
function possible(win: readonly Pane[], hand: readonly Pane[], f: Fold): boolean {
  const w = [...win]
  const go = (k: number, left: readonly string[]): boolean => {
    if (k === 36) return left.length === 0
    const q = over(k, f)
    if (q < k) return go(k + 1, left)
    const open = [...new Set([k, q])].filter((c) => win[c] === EMPTY)
    const tries = [EMPTY, ...new Set(left)]
    const all =
      open.length === 0
        ? [[]]
        : open.length === 1
          ? tries.map((a) => [a])
          : tries.flatMap((a) => tries.map((b) => [a, b]))
    return all.some((set) => {
      const rest = [...left]
      for (const p of set) {
        if (p === EMPTY) continue
        const i = rest.indexOf(p)
        if (i < 0) return false
        rest.splice(i, 1)
      }
      set.forEach((p, i) => (w[open[i]!] = p))
      const fits = seen(w[k]!, f) === w[q]!
      const ok = fits && go(k + 1, rest)
      for (const c of open) w[c] = EMPTY
      return ok
    })
  }
  return go(0, hand)
}

describe('the pictures', () => {
  it('each matches itself along its own lines, and no two are the same', () => {
    const all = Object.values(PICTURES)
    for (const { name, folds, panes } of all) {
      expect(panes, name).toHaveLength(36)
      for (const f of folds) expect(same(panes, f), `${name} ${String(f)}`).toBe(true)
      for (const p of panes) expect(p).toMatch(/^(\.|[roygbvp][0-3]?)$/)
    }
    expect(new Set(all.map((p) => p.panes.join(' '))).size).toBe(all.length)
    expect(new Set(all.map((p) => p.name)).size).toBe(all.length)
  })
  it('SW-01: every color has a name and a look of its own', () => {
    expect(new Set(Object.values(TINT).map((t) => t.fill)).size).toBe(7)
    expect(
      Object.values(TINT)
        .map((t) => t.name)
        .sort(),
    ).toEqual(['blue', 'green', 'orange', 'pink', 'red', 'violet', 'yellow'].sort())
  })
})

describe('the rounds (§4)', () => {
  const size = { 1: [3, 6], 2: [4, 6], 3: [3, 6], 4: [2, 4], 5: [4, 8] } as const
  it('SW-25: 14 to a level, each a picture of its own, from less glass to more after the first', () => {
    for (const level of LEVELS) {
      const pool = ROUNDS.pool(level)
      expect(pool).toHaveLength(14)
      expect(new Set(pool.map((j) => j.name)).size).toBe(14)
      const many = pool.map((j) => j.hand.length)
      expect([Math.min(...many), Math.max(...many)]).toEqual(size[level])
      expect(many.slice(1)).toEqual(many.slice(1).sort((a, b) => a - b))
      expect(pool[0]?.id).toBe(ROUNDS.fixed[level])
      const [low, high] = [ROUNDS.among!(level, 0, null), ROUNDS.among!(level, 1, null)]
      expect(low.length).toBe(10)
      expect(low[0]).toBe(pool[0])
      expect(high.at(-1)).toBe(pool.at(-1))
      expect(high).not.toContain(pool[0])
    }
  })
  it('the glass is just what is missing, and with it in place the window matches', () => {
    for (const [, j] of EVERY) {
      expect(
        gaps(j)
          .map((k) => j.full[k]![0])
          .sort(),
        j.id,
      ).toEqual(j.hand.map((p) => p[0]).sort())
      const w = answer(j)
      expect(windowOf(j, w), j.id).toEqual(j.full)
      expect(apart(j, w), j.id).toEqual([])
      expect(lineOf(j, w)).toMatch(/^Yes\./)
    }
  })
  it('SW-20, SW-24: what goes in has its match there already, and nothing on the line is missing', () => {
    for (const [level, j] of EVERY)
      for (const k of gaps(j)) {
        const set = new Set([k])
        for (const q of set) for (const f of j.folds) set.add(over(q, f))
        expect(set.size, j.id).toBe(level === 5 ? 4 : 2)
        expect(
          [...set].some((q) => j.win[q] !== EMPTY),
          j.id,
        ).toBe(true)
      }
  })
  it('SW-23: at level 4 no empty place is on the line, so what doesn’t match is always a pair', () => {
    for (const j of ROUNDS.pool(4)) {
      for (const [k, p] of j.win.entries())
        if (p === EMPTY) for (const f of j.folds) expect(over(k, f), j.id).not.toBe(k)
      const empty = [...j.win.keys()].filter((k) => j.win[k] === EMPTY)
      for (const k of empty)
        for (const set of apart(j, put(answer(j), 0, k))) expect(set, j.id).toHaveLength(2)
    }
  })
  it('one piece in any other place, or turned any other way, is a miss', () => {
    for (const [, j] of EVERY) {
      const w = answer(j)
      for (const i of j.hand.keys()) {
        for (let k = 0; k < 36; k++) {
          if (j.win[k] !== EMPTY || w.at.includes(k)) continue
          expect(
            apart(j, put(w, i, k)).length,
            `${j.id} ${String(i)} ${String(k)}`,
          ).toBeGreaterThan(0)
        }
        if (pieceOf(j, w, i).length > 1)
          for (let n = 1, t = turned(w, i); n < 4; n++, t = turned(t, i))
            expect(apart(j, t), j.id).toHaveLength(1)
      }
    }
  })
  it('levels 1 and 2: the line stands at the first, and lies any other way at the second', () => {
    for (const j of ROUNDS.pool(1)) expect([j.folds, j.start]).toEqual([[0], null])
    const ways = ROUNDS.pool(2).map((j) => j.folds[0])
    expect(ROUNDS.pool(2).every((j) => j.start === null && j.folds.length === 1)).toBe(true)
    expect(new Set(ways)).toEqual(new Set([45, 90, 135]))
    expect(ways.filter((f) => f === 90)).toHaveLength(8)
    // SW-20: pieces are missing on both sides.
    for (const j of ROUNDS.pool(1)) {
      const left = gaps(j).filter((k) => k % 6 < 3).length
      expect(left, j.id).toBeGreaterThan(0)
      expect(left, j.id).toBeLessThan(gaps(j).length)
    }
  })
  it('SW-22: at level 3 one way of folding works and no other, whatever goes where', () => {
    for (const j of ROUNDS.pool(3)) {
      const can = WAYS.filter((f) => possible(j.win, j.hand, f))
      expect(can, j.id).toEqual(j.folds)
      expect(waysToFold(j), j.id).toEqual(j.folds)
      expect(j.start, j.id).not.toBe(j.folds[0])
      expect(j.start).not.toBeNull()
    }
    expect(new Set(ROUNDS.pool(3).map((j) => j.folds[0]))).toEqual(new Set(WAYS))
  })
  it('the quick way to tell which folds work agrees with trying them all', () => {
    for (const [level, j] of EVERY)
      if (level < 4)
        for (const f of WAYS)
          expect(works(j.win, j.hand, f), `${j.id} ${String(f)}`).toBe(possible(j.win, j.hand, f))
  })
  it('SW-23: at level 4 all the glass is half panes, with the top left corner filled', () => {
    for (const j of ROUNDS.pool(4)) for (const p of j.hand) expect(p).toMatch(/^[roygbvp]0$/)
    for (const level of [1, 2, 3, 5] as const)
      for (const j of ROUNDS.pool(level)) for (const p of j.hand) expect(p).toHaveLength(1)
    const ways = new Set(ROUNDS.pool(4).map((j) => j.folds[0]))
    expect(ways).toEqual(new Set([0, 45, 90, 135]))
  })
  it('SW-24: at level 5 both lines hold, and some windows have four lines and some two', () => {
    const many = ROUNDS.pool(5).map((j) => {
      expect(j.folds).toEqual([0, 90])
      return WAYS.filter((f) => same(j.full, f)).length
    })
    expect(new Set(many)).toEqual(new Set([2, 4]))
    expect(many.filter((n) => n === 2).length).toBeGreaterThan(3)
  })
})

describe('what is kept', () => {
  it('is read back, and anything else is not', () => {
    for (const [, j] of EVERY) {
      for (const w of [nothing(j), answer(j), miss(j)])
        expect(read(JSON.parse(JSON.stringify(w)), j)).toEqual(w)
      expect(complete(nothing(j))).toBe(false)
      expect(complete(answer(j))).toBe(true)
    }
    const j = job(1)
    const w = answer(j)
    for (const bad of [
      null,
      7,
      {},
      [],
      { ...w, at: [1] },
      { ...w, at: [0, 0, 0, 0] },
      { ...w, at: [w.at[0], w.at[0], w.at[2], w.at[3]] },
      { ...w, at: [99, ...w.at.slice(1)] },
      { ...w, at: ['6', ...w.at.slice(1)] },
      { ...w, turns: [0, 0, 0, 4] },
      { ...w, fold: 90 },
    ])
      expect(read(bad, j), JSON.stringify(bad)).toBeNull()
    expect(read({ ...answer(job(3)), fold: 30 }, job(3))).toBeNull()
  })
})

describe('the words (§5)', () => {
  it('SW-30: each level has its own line', () => {
    const lines = LEVELS.map((l) => new Set(ROUNDS.pool(l).map(openingOf)))
    expect(lines.map((s) => [...s])).toEqual([
      [OPENING],
      [OPENINGS[2]],
      [OPENINGS[3]],
      [OPENINGS[4]],
      [OPENINGS[5]],
    ])
  })
  it('says how many pairs or sets of four don’t match, for every number there can be', () => {
    const seenLines = new Set<string>()
    for (const [, j] of EVERY) {
      let w = answer(j)
      for (const i of j.hand.keys()) {
        const k = j.win.findIndex((p, c) => p === EMPTY && !w.at.includes(c) && j.full[c] === EMPTY)
        if (k < 0) continue
        w = put(w, i, k)
        const line = lineOf(j, w)
        seenLines.add(line)
        expect(line).toMatch(SAYS)
        const n = Number(/\d+/.exec(line)?.[0])
        expect(n).toBe(apart(j, w).length)
        expect(/doesn’t/.test(line)).toBe(n === 1)
      }
    }
    expect([...seenLines].some((l) => l.includes('sets of four'))).toBe(true)
    // With two lines one set alone is never off.
    for (const j of ROUNDS.pool(5)) {
      const all = new Map<string, number>()
      for (const p of j.full) all.set(p, (all.get(p) ?? 0) + 1)
      for (const n of all.values()) expect(n % 4, j.id).toBe(0)
    }
  })
  it('SW-15, SW-34: lines are counted in the right number', () => {
    expect([symmetry(1), symmetry(4)]).toEqual(['1 line of symmetry', '4 lines of symmetry'])
    const chip = (j: Job): unknown => footOf(j)[1]
    expect(chip(job(1))).toMatchObject({ chip: '1 fold line' })
    expect(chip(job(5))).toMatchObject({ chip: '2 fold lines' })
  })
  it('SH-33: a screen reader hears the line, the window and the glass', () => {
    const j = job(1)
    const said = NAME.job(j, nothing(j))
    expect(said).toContain('The fold line is upright.')
    expect(said).toContain('Row 1: pink, pink, empty, empty, pink, pink.')
    expect(said).toContain('orange piece')
    expect(NAME.job(job(4), nothing(job(4)))).toContain('half red, bottom left')
    expect(NAME.job(job(5), nothing(job(5)))).toContain('The fold lines are upright and level.')
    expect(NAME.end(j, answer(j))).toBe('It is a butterfly, with 1 line of symmetry.')
    expect(NAME.end(j, miss(j))).toContain('These don’t match.')
    expect(said).toContain('Some places stay empty.')
    // SW-16: as on the card, no more than four, and how many more.
    const told = NAME.end(job(3), { ...answer(job(3)), fold: 45 })
    expect(told.split('These don’t match.')).toHaveLength(5)
    expect(told).toMatch(/And 7 more\.$/)
  })
  it('SW-03: it says that some places stay empty only where more than one does', () => {
    for (const [, j] of EVERY)
      expect(staysEmpty(j), j.id).toBe(j.full.filter((p) => p === EMPTY).length > 1)
    expect(EVERY.some(([, j]) => !staysEmpty(j))).toBe(true)
  })
})
