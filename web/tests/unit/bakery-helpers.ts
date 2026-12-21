// Helpers for the Bakery's scripted tests (specs/stalls/w04-bakery.md §16). Not a test file.
import {
  commit,
  exactCount,
  finishRound,
  markTaught,
  pickMeasure,
  seededRandom,
  startRound,
  takeHint,
  tapSource,
  workingMeasures,
  type BakeryState,
  type Board,
  type RandomSource,
  type RoundEnd,
  type RoundStart,
  type Visit,
} from '../../src/stalls/bakery/logic/index.ts'

export type Play = 'proper' | 'miss' | 'hint-proper' | 'hint-miss'
export type Played = RoundEnd & { start: RoundStart }

/** Put `count` measures on the board. */
export function fill(board: Board, count: number): Board {
  let b = board
  for (let i = 0; i < count; i++) {
    const t = tapSource(b)
    if (t.kind !== 'added') throw new Error(`tap ${String(i)} refused: ${t.kind}`)
    b = t.board
  }
  return b
}

/** BK-64: the opening said in full, so every teaching flag it carries is stored. */
export function heard(start: RoundStart): RoundStart {
  let state = start.state
  for (const t of start.opening.teaching) state = markTaught(state, t.key)
  return { ...start, state }
}

/** Play one round to its result: an exact count, or one over it; the opening is heard in full. */
export function play(
  state: BakeryState,
  visit: Visit,
  how: Play,
  random: RandomSource = seededRandom(7),
): Played {
  const start = heard(startRound(state, visit, random))
  let board = start.board
  if (how.startsWith('hint')) {
    if (board.hint !== 'offered') throw new Error('no hint offered')
    board = takeHint(board)
  }
  if (board.round.level === 5) {
    const m = workingMeasures(board.round)[0]
    if (!m) throw new Error('no working measure')
    board = pickMeasure(board, m).board
  }
  const picked = board.picked
  if (!picked) throw new Error('no measure')
  const exact = exactCount(board.round.amount, picked)
  if (exact === null) throw new Error('no exact count')
  board = commit(fill(board, how.endsWith('proper') ? exact : exact + 1))
  return { ...finishRound(start.state, start.visit, board, random), start }
}

/** Play a list of rounds in one visit. */
export function playAll(
  state: BakeryState,
  visit: Visit,
  hows: readonly Play[],
  random: RandomSource = seededRandom(11),
): { state: BakeryState; visit: Visit; ends: Played[] } {
  let s = state
  let v = visit
  const ends: Played[] = []
  for (const how of hows) {
    const end = play(s, v, how, random)
    s = end.state
    v = end.visit
    ends.push(end)
  }
  return { state: s, visit: v, ends }
}
