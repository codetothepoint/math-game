// specs/stalls/w04-warehouse-floor.md WF-01, WF-13, WF-30, WF-41: what is drawn stays off what has to be read. The pen here only
// keeps the words, and where they go.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import {
  areaOf,
  cut,
  isQuay,
  judge,
  LEVELS,
  newBoard,
  num,
  openingOf,
  PICTURES,
  quayOf,
  roundFor,
  WHEELS,
  type Bay,
  type Board,
  type Level,
} from '../../src/stalls/warehouse-floor/logic/index.ts'
import { baysOf, QUAYS } from '../warehouse-bays.ts'
import { SHOW } from '../../src/stalls/warehouse-floor/view/beats.js'
import {
  measure,
  totalsOf,
  type Box,
  type Measured,
} from '../../src/stalls/warehouse-floor/view/layout.js'
import { lineTools } from '../../src/stalls/warehouse-floor/view/layout.js'
import { gapsOf } from '../../src/stalls/warehouse-floor/view/missed.js'
import {
  docketOf,
  drawLive,
  drawWork,
  notesOf,
  openingAt,
} from '../../src/stalls/warehouse-floor/view/paint.js'
import { over } from '../../src/stalls/shared/bench.js'
import { drawDocket } from '../../src/stalls/shared/docket.js'
import { round, wordPen, type Word } from '../word-pen.ts'

const WINDOWS = [
  [320, 568],
  [360, 640],
  [412, 915],
  [667, 375],
  [915, 412],
  [850, 880],
  [1280, 800],
  [1920, 1080],
] as const
const nothing = (): void => undefined
beforeAll(() => {
  vi.stubGlobal('Path2D', function (): object {
    return new Proxy({}, { get: () => nothing })
  })
})
afterAll(() => {
  vi.unstubAllGlobals()
})

const at = ([W, H]: readonly [number, number], level: Level, bay: Bay, after: boolean): Measured =>
  measure({ W, H, safe: { top: 0, right: 0, bottom: 0, left: 0 } }, bay, WHEELS[level], after)
/** Some of every level's bays, its first one among them, each cut at its tens. */
const BOARDS = LEVELS.flatMap((level) =>
  baysOf(level, 311)
    .filter((_, i) => level > 3 || i === 0 || i % (level === 2 ? 40 : 11) === 0)
    .map((bay): readonly [Level, Board] => {
      let board = newBoard(roundFor(level, bay))
      if (isQuay(bay)) for (const { at } of quayOf(bay.across)) board = cut(board, 'across', at)
      else {
        if (level > 1) board = cut(board, 'across', bay.across - (bay.across % 10))
        if (level > 2) board = cut(board, 'down', bay.down - (bay.down % 10))
      }
      return [level, board]
    }),
)
const shown = (board: Board, t: number) => {
  const result = judge(board)
  return {
    phase: 'show',
    t,
    calm: false,
    board,
    result,
    pieces: [],
    pictures: PICTURES,
    said: { text: result.line },
  }
}
/** CW-21: what the player wrote. */
const OWN_INK = '#d1491f'
/** A round before Submit, as ./paint.js is given it. */
const cutting = (level: Level, board: Board) => ({
  phase: 'cut',
  board,
  chosen: null,
  counter: { at: Array.from({ length: WHEELS[level] }, () => 0), held: null },
  lit: null,
  sum: null,
})
const clearOf = (a: Box, b: Box): boolean =>
  a.x + a.w <= b.x + 0.01 ||
  b.x + b.w <= a.x + 0.01 ||
  a.y + a.h <= b.y + 0.01 ||
  b.y + b.h <= a.y + 0.01
describe.each(WINDOWS)('Warehouse Floor as it is drawn, %i by %i', (...window) => {
  it('WF-13: after a miss the label of a part’s rows hides neither of the bay’s own tags', () => {
    const bad: string[] = []
    for (const [level, right] of BOARDS)
      right.parts.forEach((_, missed) => {
        const areas = right.parts.map(areaOf)
        for (const less of [1, Math.ceil(areas[missed]! * 0.9)]) {
          if (less >= areas[missed]!) continue
          const board = { ...right, numbers: areas.map((n, i) => (i === missed ? n - less : n)) }
          const M = at(window, level, board.bay, true)
          const { c, words } = wordPen()
          drawLive(c, M, shown(board, SHOW['rowsAt']! + 1500))
          const label = words.filter((w) => / rows? of /.test(w.text))
          expect(label).toHaveLength(1)
          const { size } = label[0]!
          const b = round(label, size * 0.55, size * 0.4)
          for (const { n, box } of totalsOf(M))
            // its border aside
            if (over(b, { x: box.x + 3, y: box.y + 3, w: box.w - 6, h: box.h - 6 }) > 0)
              bad.push(`${JSON.stringify(board.bay)} ${String(n)}`)
        }
      })
    expect(bad).toEqual([])
  })

  it('WF-13: each part lights with its sides and its number, and her words are off them and the bay’s own tags', () => {
    const bad: string[] = []
    for (const [level, blank] of BOARDS) {
      const numbers = blank.parts.map(areaOf)
      const total = blank.total === null ? null : numbers.reduce((sum, n) => sum + n, 0)
      const board = { ...blank, numbers, total }
      const M = at(window, level, board.bay, true)
      board.parts.forEach((part, i) => {
        const { c, words } = wordPen()
        drawLive(c, M, shown(board, SHOW['countAt']! + SHOW['countEach']! * i + 100))
        const where = `${JSON.stringify(board.bay)} ${String(i)}`
        const sides = words.find(
          (w) => w.text.replaceAll(' ', '') === `${num(part.w)}×${num(part.h)}`,
        )
        const number = words.find((w) => w.text === num(areaOf(part)))
        if (!sides || !number) {
          bad.push(`no sides or number ${where}`)
          return
        }
        const said = words.filter((w) => /[a-z]/i.test(w.text))
        const bubble = round(said, 15, 10)
        for (const b of [sides, number, ...totalsOf(M).map((t) => t.box)])
          // a sliver of an edge is no loss
          if (over(bubble, b) > b.w * b.h * 0.06) bad.push(`${JSON.stringify(b)} ${where}`)
      })
    }
    expect(bad).toEqual([])
  })

  it('WF-13: after a missed total each part lights with the player’s own number, and her words are off them', () => {
    const bad: string[] = []
    for (const [level, blank] of BOARDS.filter(([l]) => l > 3)) {
      const board = { ...blank, numbers: blank.parts.map(areaOf), total: 7 }
      const M = at(window, level, board.bay, true)
      const drawn = (t: number): Word[] => {
        const { c, words } = wordPen()
        drawLive(c, M, shown(board, t))
        return words
      }
      const start = SHOW['turnsAt']!
      const each = SHOW['turnEach']!
      const n = board.parts.length
      // Twice round, with a rest between.
      for (const i of [...board.parts.keys(), ...board.parts.keys()].map((i, j) =>
        j < n ? i : i + n + 1,
      )) {
        const part = board.parts[i % (n + 1)]!
        const words = drawn(start + each * i + 100)
        const number = words.find((w) => w.text === num(areaOf(part)))
        const said = words.filter((w) => /[a-z]/i.test(w.text))
        expect(said.map((w) => w.text).join(' ')).toBe('Not yet. Add the parts again.')
        // CW-21: in the player's own ink.
        if (number?.fill !== OWN_INK)
          bad.push(`no number ${JSON.stringify(board.bay)} ${String(i)}`)
        else
          for (const b of [number!, ...totalsOf(M).map((t) => t.box)])
            if (over(round(said, 15, 10), b) > b.w * b.h * 0.06)
              bad.push(`${JSON.stringify(b)} ${JSON.stringify(board.bay)} ${String(i)}`)
      }
      // No sum, whatever the moment, and nothing lit before it starts or in the rest.
      for (const t of [0, start - 1, start + each * n + 100])
        expect(drawn(t).filter((w) => /\d/.test(w.text))).toEqual([])
    }
    expect(bad).toEqual([])
  })

  it('WF-40: the docket’s writing is 13 dp or more and stays on its paper, however much a level can write', () => {
    const full = (level: Level, bay: Bay, across: number[], down: number[], n: number): Board => {
      let board = newBoard(roundFor(level, bay))
      for (const at of across) board = cut(board, 'across', at)
      for (const at of down) board = cut(board, 'down', at)
      return { ...board, numbers: board.parts.map(() => n), total: board.total === null ? null : n }
    }
    const quay = full(5, { across: 9999, down: 9 }, [9000, 9900, 9990], [3, 6], 0)
    const right = { ...quay, numbers: quay.parts.map(areaOf), total: 89_991 }
    expect(
      docketOf(wordPen().c, at(window, 5, quay.bay, false), { board: right, sum: null }).size,
    ).toBeGreaterThanOrEqual(13)
    for (const [level, board] of [
      [3, full(3, { across: 23, down: 14 }, [10, 20], [5, 10], 999)],
      [4, full(4, { across: 99, down: 98 }, [30, 60], [30, 60], 9999)],
      [5, full(5, { across: 9999, down: 9 }, [9000, 9900, 9990], [3, 6], 99_999)],
      [5, full(5, { across: 99, down: 98 }, [30, 60], [30, 60], 99_999)],
    ] as const) {
      const M = at(window, level, board.bay, false)
      const { size, pieces } = docketOf(wordPen().c, M, { board, sum: null })
      const where = `${String(level)} ${String(size)}`
      // The narrowest phone has less room than twelve numbers of five digits each would need.
      if (level > 3)
        expect(size, where).toBeGreaterThanOrEqual(window[0] < 340 && level > 4 ? 11 : 13)
      if (level === 3) continue
      const { x, y, w, h } = M.docket
      for (const p of pieces) {
        expect(p.x + p.w, where).toBeLessThanOrEqual(x + w - 8)
        expect(p.y + size * 0.5, where).toBeLessThanOrEqual(y + h - 8)
      }
    }
  })

  it('WF-01: each of the two tags says "tiles" under or beside its number, both whole on it', () => {
    for (const [level, { bay }] of BOARDS) {
      const M = at(window, level, bay, false)
      const { c, words } = wordPen()
      drawWork(c, M, cutting(level, newBoard(roundFor(level, bay))))
      for (const { n, box: b } of totalsOf(M)) {
        const on = words.filter((w) => over(w, b) > 0).map((w) => w.text)
        expect(on, JSON.stringify(bay)).toEqual([num(n), 'tiles'])
        const [figure, unit] = words.filter((w) => over(w, b) > 0)
        expect(unit!.size).toBeGreaterThanOrEqual(13)
        expect(clearOf(figure!, unit!)).toBe(true)
        for (const w of [figure!, unit!])
          expect(over(w, b), JSON.stringify(bay)).toBeCloseTo(w.w * w.h)
      }
    }
  })

  it('WF-02, WF-18: the notes at the bay are there, and touch nothing that is to be read or pressed', () => {
    const [W] = window
    for (const [level, cutBoard] of BOARDS)
      for (const board of [newBoard(roundFor(level, cutBoard.bay)), cutBoard]) {
        const { bay } = board
        const M = at(window, level, bay, false)
        const { c } = wordPen()
        const where = `${JSON.stringify(bay)} ${String(board.parts.length)}`
        const k = M.whoScale
        const line = board.lines.across[0]
        const tool = line === undefined || level === 1 ? null : { side: 'across', at: line }
        const keep = [
          ...totalsOf(M).map((t) => t.box),
          M.desk,
          M.learn,
          { x: 4, y: 4, w: 50, h: 50 },
          { x: W - 54, y: 4, w: 50, h: 50 },
          { x: M.who.x - 28 * k, y: M.who.y - 118 * k, w: 56 * k, h: 118 * k },
          ...(M.store ? [M.store] : []),
          ...(tool ? lineTools(M, 'across', tool.at) : []),
        ]
        const { c: pen, words } = wordPen()
        drawWork(pen, M, { ...cutting(level, board), tool })
        const drawn = words.filter(
          (w) => !/^(pull|to split|drawn)/.test(w.text) && !over(w, M.docket),
        )
        const early = notesOf(c, M, { board, tool })
        const late = notesOf(c, M, { board, tool, touched: true })
        // WF-02: it stands there from the first touch at the latest, and goes with the first line.
        expect(late.pull !== null, where).toBe(level > 1 && board.parts.length === 1)
        if (isQuay(bay) && board.parts.length === 1) expect(late.shorter, where).not.toBeNull()
        if (!isQuay(bay)) expect(late.shorter).toBeNull()
        const opening = openingAt(c, M, openingOf(bay))
        for (const { pull, shorter } of [early, late])
          for (const b of [pull, shorter]) {
            if (!b) continue
            for (const q of [...keep, ...drawn])
              expect(clearOf(b, q), `${JSON.stringify(b)} ${JSON.stringify(q)} ${where}`).toBe(true)
            expect(b.x).toBeGreaterThanOrEqual(0)
            expect(b.y + b.h).toBeLessThanOrEqual(M.floor)
          }
        for (const { pull, shorter, over: hidden } of [early, late])
          for (const b of [pull, shorter])
            if (b && !hidden) expect(clearOf(b, opening), where).toBe(true)
        expect(early.over).toBe(false)
        // TS-31: once the player is at work the line is over nothing that is read or pressed there, or it isn't there.
        const tools = tool ? lineTools(M, 'across', tool.at) : []
        if (!late.over)
          for (const q of [...drawn, ...tools])
            expect(
              clearOf(opening, q),
              `${JSON.stringify(q)} ${JSON.stringify(opening)} ${where}`,
            ).toBe(true)
        if (late.pull && late.shorter) expect(clearOf(late.pull, late.shorter)).toBe(true)
      }
  })

  it('WF-18: the bare patch of a part on a quay is where its tiles run out, and can be seen', () => {
    for (const bay of QUAYS) {
      const M = at(window, 5, bay, true)
      const board = newBoard(roundFor(5, bay))
      const area = bay.across * bay.down
      const patch = (n: number): Box =>
        gapsOf(M, judge({ ...board, numbers: [n], total: n }))[0]!.box
      const { x, y, w, h } = M.bay
      const one = patch(area - 1)
      expect(one.w).toBeGreaterThanOrEqual(6 - 0.01)
      expect([one.x + one.w, one.y + one.h]).toEqual([x + w, y + h].map((v) => expect.closeTo(v)))
      expect(one.h).toBeCloseTo(h / bay.down)
      const row = patch(area - bay.across)
      expect([row.x, row.w, row.h]).toEqual([x, w, h / bay.down].map((v) => expect.closeTo(v)))
      expect(patch(1).h).toBeCloseTo(h)
      expect(gapsOf(M, judge({ ...board, numbers: [area + 1], total: 1 }))).toEqual([])
    }
  })

  it('WF-30: the opening line is on the screen, off the width’s tag and the top bar', () => {
    const [W] = window
    const { c } = wordPen()
    for (const [level, { bay }] of BOARDS) {
      const M = at(window, level, bay, false)
      const b = openingAt(c, M, openingOf(bay))
      const where = `${JSON.stringify(bay)} ${JSON.stringify(b)}`
      expect(b.x, where).toBeGreaterThanOrEqual(0)
      expect(b.x + b.w, where).toBeLessThanOrEqual(M.scene.x + M.scene.w)
      expect(b.y + b.h, where).toBeLessThanOrEqual(M.floor)
      const bar = [{ x: 4, y: 4, w: 50, h: 50 }, { x: W - 54, y: 4, w: 50, h: 50 }, M.learn]
      for (const q of [...bar, ...totalsOf(M).map((t) => t.box)])
        expect(over(b, q), `${JSON.stringify(q)} ${where}`).toBe(0)
    }
  })
})

describe('WF-13: the light on the docket', () => {
  it('is green on a total that came out right, and yellow on whatever else is looked at', () => {
    const M = at([915, 412], 4, { across: 36, down: 25 }, true)
    const blank = newBoard(roundFor(4, { across: 36, down: 25 }))
    const board = { ...blank, numbers: [900], total: 900 }
    const fills = (how: object): unknown[] => {
      const { c } = wordPen()
      const all: unknown[] = []
      const pen = new Proxy(c, {
        get: (o, k) =>
          k === 'fill' ? () => all.push(o.fillStyle) : (Reflect.get(o, k) as unknown),
        set: (o, k, v) => Reflect.set(o, k, v),
      })
      drawDocket(pen, docketOf(c, M, { board, sum: null }), how)
      return all
    }
    expect(fills({ lit: 'total', right: true })).toContain('#bfe6c4')
    expect(fills({ lit: 'total', right: true })).not.toContain('#ffe07a')
    expect(fills({ lit: 'total' })).toContain('#ffe07a')
  })
})

it.each([...WINDOWS, [568, 320]] as const)(
  'WF-02, WF-18: %i by %i has room for the notes on every bay that can be cut',
  (...window) => {
    const { c } = wordPen()
    const bad = LEVELS.filter((level) => level > 1).flatMap((level) =>
      baysOf(level).filter((bay) => {
        const board = newBoard(roundFor(level, bay))
        const { pull, shorter } = notesOf(c, at(window, level, bay, false), {
          board,
          touched: true,
        })
        return !pull || isQuay(bay) !== !!shorter
      }),
    )
    expect(bad).toEqual([])
  },
)
