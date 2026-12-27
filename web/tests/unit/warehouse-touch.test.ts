// specs/stalls/w04-warehouse-floor.md WF-02, WF-05, WF-41: what a finger on the floor means, over every bay a level can draw.
import { describe, expect, it } from 'vitest'
import { over } from '../../src/stalls/shared/bench.js'
import {
  areaOf,
  cut,
  FIXED,
  LEVELS,
  newBoard,
  num,
  quayOf,
  roundFor,
  WHEELS,
  type Bay,
  type Board,
  type Level,
  type Side,
} from '../../src/stalls/warehouse-floor/logic/index.ts'
import { baysOf, QUAYS } from '../warehouse-bays.ts'
import {
  inside,
  lineEnd,
  measure,
  partBox,
  pxOf,
  withLines,
  writingsOf,
  type Measured,
} from '../../src/stalls/warehouse-floor/view/layout.js'
import {
  pullFrom,
  railAt,
  slackOf,
  SLIP,
  TAP,
  tapOn,
  touchAt,
} from '../../src/stalls/warehouse-floor/view/touch.js'

const NONE = { top: 0, right: 0, bottom: 0, left: 0 }
const WINDOWS = [
  [411, 923],
  [360, 780],
  [923, 411],
  [850, 880],
  [1280, 800],
] as const
const width = (text: string, size: number, own: boolean): number =>
  text.length * size * (own ? 0.52 : 0.56)
const BAYS = LEVELS.flatMap((level) => baysOf(level).map((bay) => [level, bay] as const))
const middle = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) => ({
  x: x + w / 2,
  y: y + h / 2,
})
const touch = (M: Measured, board: Board, p: { x: number; y: number }) =>
  touchAt(M, board, width, p)
const boardFor = (level: Level, bay: Bay, across: number[] = [], down: number[] = []): Board => {
  let board = newBoard(roundFor(level, bay))
  for (const at of across) board = cut(board, 'across', at)
  for (const at of down) board = cut(board, 'down', at)
  return board
}
/** Along the middle of each side of the frame: from the bay's edge to the frame's own, and on to a finger's width out. */
const onFrame = (
  M: Measured,
  out: number,
): { side: Side; p: { x: number; y: number }; into: readonly [number, number] }[] => {
  const { x, y, w, h } = M.bay
  return [
    { side: 'across', p: { x: x + w / 2, y: y - out }, into: [0, 40] },
    { side: 'across', p: { x: x + w / 2, y: y + h + out }, into: [0, -40] },
    { side: 'down', p: { x: x - out, y: y + h / 2 }, into: [40, 0] },
    { side: 'down', p: { x: x + w + out, y: y + h / 2 }, into: [-40, 0] },
  ]
}

describe.each(WINDOWS)('a finger on the floor, %i by %i', (W, H) => {
  const at = (level: Level, bay: Bay): Measured => measure({ W, H, safe: NONE }, bay, WHEELS[level])

  it('WF-02, WF-05: the whole of the frame is a rail, on every bay: a pull and a tap there each add a line', () => {
    for (const [level, bay] of BAYS) {
      const M = at(level, bay)
      const board = boardFor(level, bay)
      for (const out of [0.5, M.rail / 2, M.rail - 0.5])
        for (const { side, p, into } of onFrame(M, out)) {
          const where = `${String(bay.across)}x${String(bay.down)} ${side} ${String(out)}`
          const hit = touch(M, board, p)
          const pull = pullFrom(M, board, hit, p, ...into)
          const tap = tapOn(M, board, hit, p)
          if (level === 1) {
            // The line at ten stays put, so the frame adds nothing.
            expect(pull, where).toBeNull()
            expect(tap?.add, where).toBeUndefined()
            continue
          }
          expect(pull, where).toEqual({ side, from: null })
          expect(tap?.add, where).toBe(side)
          expect(tap?.at, where).toBeGreaterThan(0)
        }
    }
  })

  it('WF-02: a pull starts anywhere from the middle of the bay to the frame, the way the finger goes', () => {
    for (const [level, bay] of BAYS.filter(([l]) => l > 1)) {
      const M = at(level, bay)
      const board = boardFor(level, bay)
      const { x, y, w, h } = M.bay
      for (let k = 0; k <= 1; k += 0.05) {
        const over = { x: x + w / 2, y: y + h / 2 - k * (h / 2 + M.rail) }
        const beyond = { x: x + w / 2 - k * (w / 2 + M.rail), y: y + h / 2 }
        expect(pullFrom(M, board, touch(M, board, over), over, 0, 30)?.side).toBe('across')
        expect(pullFrom(M, board, touch(M, board, beyond), beyond, 30, 0)?.side).toBe('down')
      }
      // From a corner of the frame, either.
      const corner = { x: x - M.rail / 2, y: y - M.rail / 2 }
      const hit = touch(M, board, corner)
      expect(pullFrom(M, board, hit, corner, 4, 30)).toEqual({ side: 'across', from: null })
      expect(pullFrom(M, board, hit, corner, 30, 4)).toEqual({ side: 'down', from: null })
    }
  })

  it('WF-41: a tag beside the bay is always its part, over a line’s end too, for a tap and for a drag', () => {
    let tags = 0
    for (const [level, bay] of BAYS.filter(([l]) => l > 1)) {
      const start = at(level, bay)
      const ten = bay.across - (bay.across % 10)
      for (const [across, down] of [
        [[ten], []],
        [[ten], bay.down > 10 ? [10] : [1]],
        [[1, bay.across - 1], [bay.down - 1]],
        [[10, ten].filter((n, i, all) => all.indexOf(n) === i), [1, bay.down - 1]],
      ] as const) {
        const board = boardFor(level, bay, [...across], [...down])
        const M = withLines(start, board.lines)
        const texts = board.parts.map(() => '')
        for (const t of writingsOf(M, board.parts, texts, width).tags) {
          tags++
          for (const p of [middle(t), { x: t.x + 1, y: t.y + 1 }]) {
            const hit = touch(M, board, p)
            expect(tapOn(M, board, hit, p)).toEqual({ part: board.parts.indexOf(t.part) })
            expect(pullFrom(M, board, hit, p, 0, -30)).toBeNull()
          }
          // Just under it is still a tag, not a new line.
          const under = { x: t.x + t.w / 2, y: t.y + t.h + Math.min(8, (48 - t.h) / 2 - 1) }
          if (inside(under, M.scene) && !inside(under, M.frame))
            expect(tapOn(M, board, touch(M, board, under), under)?.part).toBeTypeOf('number')
        }
      }
    }
    if (W < 1000) expect(tags).toBeGreaterThan(100)
  })

  it('WF-04: a line is taken by its end on the frame, and only a line that ends on that side', () => {
    for (const [level, bay] of BAYS.filter(([l]) => l > 1)) {
      const board = boardFor(level, bay, [bay.across - 1], [1])
      const M = withLines(at(level, bay), board.lines)
      const end = middle(lineEnd(M, 'across', bay.across - 1))
      expect(pullFrom(M, board, touch(M, board, end), end, -30, 0)).toEqual({
        side: 'across',
        from: bay.across - 1,
      })
      // Far from that end, the top of the frame pulls a new string, though the line at 1 down is close below.
      const top = { x: M.bay.x + M.U * 2, y: M.bay.y - M.rail / 2 }
      if (M.U * (bay.across - 3) > 30)
        expect(pullFrom(M, board, touch(M, board, top), top, 0, 30)).toEqual({
          side: 'across',
          from: null,
        })
    }
  })
})

describe.each([[360, 640], [740, 360], ...WINDOWS] as const)(
  'WF-41: what a part has written, %i by %i',
  (W, H) => {
    it('is in the part and off every tag, or on a tag of its own, and a tap there chooses the part', () => {
      const bad: string[] = []
      for (const [level, bay] of [
        ...BAYS,
        [4, { across: 64, down: 29 }],
        [4, { across: 29, down: 35 }],
      ] as const) {
        const { across: a, down: d } = bay
        const cuts = [
          [[], []],
          [[a > 20 ? a - (a % 10) || 20 : 10], d > 10 ? [10] : [1]],
          [[Math.floor(a * 0.65)], [1, Math.min(6, d - 1)]],
          [[10, 20].filter((n) => n < a), [10, 30].filter((n) => n < d)],
          [[1, a - 1], [d - 1]],
        ]
        for (const [across, down] of level > 1 ? cuts : cuts.slice(0, 1))
          for (const right of [false, true]) {
            const blank = boardFor(level, bay, across, down)
            const board = { ...blank, numbers: blank.parts.map((p) => (right ? areaOf(p) : 0)) }
            const M = withLines(measure({ W, H, safe: NONE }, bay, WHEELS[level]), board.lines)
            const texts = board.numbers.map((n) => (n ? num(n) : ''))
            const { tags, writing } = writingsOf(M, board.parts, texts, width)
            board.parts.forEach((part, i) => {
              const put = writing[i]
              const own = tags.find((t) => t.i === i)
              const spot = put ?? own
              const where = `${String(a)}x${String(d)} ${String(across)}/${String(down)} ${String(i)}`
              if (!spot || (put && own)) return void bad.push(`one of the two ${where}`)
              const b = partBox(M, part)
              if (put && tags.some((t) => over(put, t))) bad.push(`covered ${where}`)
              if (put && !(over(put, b) > put.w * put.h * 0.99)) bad.push(`outside ${where}`)
              const p = middle(spot)
              if (tapOn(M, board, touch(M, board, p), p)?.part !== i) bad.push(`tap ${where}`)
            })
          }
      }
      expect(bad).toEqual([])
    })
  },
)

describe.each(WINDOWS)('WF-18: a finger on a quay, %i by %i', (W, H) => {
  it('a tap on the frame puts a line at the end of a stretch that looks nearest, and every end can be tapped', () => {
    for (const bay of QUAYS) {
      const M = measure({ W, H, safe: NONE }, bay, 5)
      const board = newBoard(roundFor(5, bay))
      const ends = quayOf(bay.across)
        .map((s) => s.at)
        .filter((n) => n > 0)
      const hit = new Set<number>()
      for (let x = M.bay.x + 1; x < M.bay.x + M.bay.w; x += 3) {
        const p = { x, y: M.bay.y - M.rail / 2 }
        const tap = tapOn(M, board, touch(M, board, p), p)
        expect(tap?.add).toBe('across')
        const far = (n: number): number => Math.abs(pxOf(M, 'across', n) - x)
        expect(ends).toContain(tap?.at)
        expect(far(tap!.at!)).toBeCloseTo(Math.min(...ends.map(far)))
        hit.add(tap!.at!)
      }
      expect([...hit].sort((a, b) => a - b)).toEqual(ends)
    }
  })
})

describe('small slips', () => {
  const M = measure({ W: 850, H: 880, safe: NONE }, FIXED[3].bay, 3)
  const board = boardFor(3, FIXED[3].bay, [20])
  it('a tap may slide further where going on would add a line than where it moves one', () => {
    const inBay = middle(partBox(M, { x: 0, y: 0, w: 20, h: 14 }))
    expect(slackOf(touch(M, board, inBay))).toBe(SLIP)
    expect(slackOf(touch(M, board, middle(lineEnd(M, 'across', 20))))).toBe(TAP)
  })
  it('near a line in the bay, a finger takes it by going across it, and pulls its own string going along it', () => {
    const p = { x: M.bay.x + 20 * M.U - 15, y: M.bay.y + 100 }
    const hit = touch(M, board, p)
    expect(pullFrom(M, board, hit, p, -20, 3)).toEqual({ side: 'across', from: 20 })
    expect(pullFrom(M, board, hit, p, 3, 20)).toEqual({ side: 'across', from: null })
    const on = { ...p, x: p.x + 13 }
    expect(pullFrom(M, board, touch(M, board, on), on, 3, 20)?.from).toBe(20)
  })
  it('nothing far from the bay is a rail', () => {
    expect(railAt(M, { x: M.bay.x + 50, y: M.bay.y - 60 })).toBeNull()
    expect(railAt(M, middle(M.bay))).toBeNull()
  })
})
