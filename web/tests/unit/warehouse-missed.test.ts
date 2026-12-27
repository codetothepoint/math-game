// specs/stalls/w04-warehouse-floor.md §4, WF-13, WF-41: after a miss, what the player is to look at can be seen: her words, the
// label of a part's rows and Shakuntala herself stay off the bare patch, and her words off the label. Read from the drawing itself.
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { People } from '../../src/places/hearthbake/people.js'
import {
  areaOf,
  bareRows,
  cut,
  gap,
  isQuay,
  judge,
  newBoard,
  PICTURES,
  quayOf,
  roundFor,
  WHEELS,
  type Bay,
  type Board,
  type Level,
  type Part,
} from '../../src/stalls/warehouse-floor/logic/index.ts'
import { SHOW } from '../../src/stalls/warehouse-floor/view/beats.js'
import {
  measure,
  partBox,
  rowBox,
  withLines,
  type Box,
  type Measured,
} from '../../src/stalls/warehouse-floor/view/layout.js'
import { drawLive } from '../../src/stalls/warehouse-floor/view/paint.js'
import { over } from '../../src/stalls/shared/bench.js'
import { baysOf } from '../warehouse-bays.ts'
import { round, wordPen } from '../word-pen.ts'

const nothing = (): void => undefined
beforeAll(() => {
  vi.stubGlobal('Path2D', function (): object {
    return new Proxy({}, { get: () => nothing })
  })
})
afterAll(() => {
  vi.unstubAllGlobals()
})

const WINDOWS = [
  [360, 640],
  [412, 915],
  [740, 360],
  [915, 412],
  [880, 850],
] as const
const NONE = { top: 0, right: 0, bottom: 0, left: 0 }

interface Miss {
  readonly level: Level
  readonly board: Board
}
const boardOf = (level: Level, bay: Bay, across: readonly number[], down: readonly number[]) => {
  let board = newBoard(roundFor(level, bay))
  for (const at of across) board = cut(board, 'across', at)
  for (const at of down) board = cut(board, 'down', at)
  return board
}
/** The ways a player may well have cut a bay: at its tens, not at all, and in more parts. */
function cutsOf(bay: Bay): [number[], number[]][] {
  const { across, down } = bay
  if (isQuay(bay)) {
    const ends = quayOf(across)
      .map((s) => s.at)
      .filter((n) => n)
    return [
      [[], []],
      [ends.slice(-3), []],
      [ends.slice(0, 1), [Math.floor(down / 2)]],
    ]
  }
  const tens = (n: number): number[] => (n > 10 && n % 10 ? [n - (n % 10)] : [])
  return [
    [[], []],
    [tens(across), tens(down)],
    [across > 20 ? [10, 20] : [10], down > 10 ? [10] : []],
  ]
}
/** Every part of it in turn with too few tiles: one short, ten short, a third short, and all but a few; and two parts at once. */
function missesOf(level: Level, bay: Bay): Miss[] {
  return cutsOf(bay).flatMap(([across, down]) => {
    const right = boardOf(level, bay, across, down)
    const areas = right.parts.map(areaOf)
    const put = (numbers: readonly number[]): Miss => ({
      level,
      board: { ...right, numbers, total: right.total === null ? null : 7 },
    })
    const one = areas.flatMap((area, i) =>
      [area - 1, area - 10, Math.round(area * 0.7), Math.round(area * 0.1)]
        .filter((n, j, all) => n > 0 && n < area && all.indexOf(n) === j)
        .map((n) => put(areas.map((a, j) => (i === j ? n : a)))),
    )
    const two =
      areas.length > 1
        ? [
            put(areas.map((a, i) => (i < 2 ? Math.ceil(a * 0.8) - 1 || 1 : a))),
            put(areas.map((a, i) => (i ? a + (i === 1 ? 10 : 0) : Math.ceil(a * 0.8) - 1))),
          ]
        : []
    return [...one, ...two]
  })
}

/** The bare tiles of a part, as few boxes, none over another. */
function bare(M: Measured, part: Part, n: number): Box[] {
  if (M.marks) {
    const [first, ...more] = bareRows(part, n)
    const end = part.x + part.w
    const boxes = more.map((r) => partBox(M, r))
    const all = partBox(M, first!)
    if (first!.w === part.w) return [all, ...boxes]
    const laid = rowBox(M, { ...first!, x: part.x, w: part.w - first!.w, end })
    const x = laid.x + laid.w
    return [{ ...all, x, w: all.x + all.w - x }, ...boxes]
  }
  const rows = new Map<number, { from: number; to: number }>()
  for (const { x, y } of gap(part, n)) {
    const r = rows.get(y)
    rows.set(y, { from: Math.min(r?.from ?? x, x), to: Math.max(r?.to ?? 0, x + 1) })
  }
  return [...rows].map(([y, { from, to }]) => partBox(M, { x: from, y, w: to - from, h: 1 }))
}
/** How much of `boxes` is under any of `on`. */
function covered(boxes: readonly Box[], on: readonly Box[]): number {
  const both = (a: Box, b: Box): Box => {
    const x = Math.max(a.x, b.x)
    const y = Math.max(a.y, b.y)
    return {
      x,
      y,
      w: Math.max(0, Math.min(a.x + a.w, b.x + b.w) - x),
      h: Math.max(0, Math.min(a.y + a.h, b.y + b.h) - y),
    }
  }
  const size = (b: Box): number => b.w * b.h
  let hidden = 0
  for (const g of boxes) {
    // each on its own, less two at a time, and three
    const cut = on.map((b) => both(g, b))
    for (let i = 0; i < cut.length; i++) {
      hidden += size(cut[i]!)
      for (let j = 0; j < i; j++) {
        hidden -= size(both(cut[i]!, cut[j]!))
        for (let k = 0; k < j; k++) hidden += size(both(both(cut[i]!, cut[j]!), cut[k]!))
      }
    }
  }
  return hidden / boxes.reduce((sum, b) => sum + size(b), 0)
}

interface Seen {
  /** The most of any bare patch that is hidden, and how much of the label her words hide. */
  readonly hidden: number
  readonly label: number
}
/** What a miss looks like once she has come and the rows of each missed part have shown in turn. */
function look([W, H]: readonly [number, number], { level, board }: Miss): Seen {
  const M = measure({ W, H, safe: NONE }, board.bay, WHEELS[level], true)
  const N = withLines(M, board.lines)
  const result = judge(board)
  const missed = result.parts.filter((r) => r.missing || r.spare)
  const gaps = result.parts.filter((r) => r.missing).map((r) => bare(N, r.part, r.written))
  let feet = { x: 0, y: 0, k: 1 }
  const spy = vi.spyOn(People, 'draw').mockImplementation(nothing as never)
  const all = missed.map((_, i) => {
    const { c, words } = wordPen()
    const moved: number[][] = []
    ;(c as unknown as Record<string, unknown>)['translate'] = (x: number, y: number) =>
      moved.push([x, y])
    ;(c as unknown as Record<string, unknown>)['scale'] = (k: number) => {
      if (spy.mock.calls.length === i) feet = { x: moved.at(-1)![0]!, y: moved.at(-1)![1]!, k }
    }
    drawLive(c, M, {
      phase: 'show',
      t: SHOW['rowsAt']! + SHOW['rowsEach']! * i + 1500,
      calm: false,
      board,
      result,
      pieces: [],
      pictures: PICTURES,
      said: { text: result.line },
    })
    const label = words.filter((w) => / rows? of /.test(w.text))
    const said = words.filter((w) => /[a-z]/i.test(w.text) && !label.includes(w))
    const pill = round(label, label[0]!.size * 0.55, label[0]!.size * 0.4)
    const bubble = round(said, 15, 10)
    const { x, y, k } = feet
    const her = { x: x - 30 * k, y: y - 118 * k, w: 60 * k, h: 118 * k }
    const most = (...on: Box[]): number => Math.max(...gaps.map((g) => covered(g, on)))
    return {
      hidden: most(pill, bubble, her),
      label: over(bubble, pill) / (pill.w * pill.h),
    }
  })
  spy.mockRestore()
  return {
    hidden: Math.max(...all.map((s) => s.hidden)),
    label: Math.max(...all.map((s) => s.label)),
  }
}
/** The bays looked at here: a few of each level's, and those where the patch was lost before. */
const SOME: readonly Miss[] = [
  ...([2, 3, 4, 5] as const).flatMap((level) =>
    baysOf(level, 1900)
      .filter((_, i) => level === 4 || i % { 2: 130, 3: 40, 5: 3 }[level] === 0)
      .flatMap((bay) => missesOf(level, bay)),
  ),
  ...(
    [
      [4, [64, 73], [60], [70], [4190, 280, 180, 12]],
      [4, [36, 25], [30], [20], [610, 120, 150, 29]],
      [5, [213, 4], [200, 201, 210], [], [800, 3, 36, 13]],
      [4, [84, 62], [80], [60], [4790, 250, 160, 8]],
      [4, [84, 62], [80], [60], [4799, 240, 160, 8]],
      [4, [48, 79], [40], [70], [2790, 560, 360, 72]],
    ] as const
  ).map(([level, [across, down], a, d, numbers]) => ({
    level,
    board: { ...boardOf(level, { across, down }, a, d), numbers, total: 7 },
  })),
]

describe.each(WINDOWS)('WF-13, WF-41: after a miss, %i by %i', (...window) => {
  it('the bare patch can be seen past the label, her words and Shakuntala, and the label past her words', () => {
    const bad: string[] = []
    for (const miss of SOME) {
      const { hidden, label } = look(window, miss)
      const { bay, lines, numbers } = miss.board
      if (hidden > 1 / 3 || label > 0.01)
        bad.push(
          `${JSON.stringify([bay, lines, numbers])} ${hidden.toFixed(2)} ${label.toFixed(2)}`,
        )
    }
    expect(SOME.length).toBeGreaterThan(60)
    expect(bad).toEqual([])
  })
})
