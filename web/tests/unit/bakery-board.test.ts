// specs/stalls/w04-bakery.md §4: one round's board (BK-30 to BK-35, BK-87's take).
import { describe, expect, it } from 'vitest'
import {
  canCommit,
  commit,
  frac,
  inPlay,
  JUG_FULL_LINE,
  newBoard,
  pickMeasure,
  POOL,
  takeHint,
  tapSlot,
  tapSource,
  TRAY_FULL_LINE,
  type Board,
  type PoolRound,
  type Round,
} from '../../src/stalls/bakery/logic/index.ts'
import { fill } from './bakery-helpers.ts'

function round(level: 1 | 2 | 3 | 4 | 5, i: number): Round {
  const p: PoolRound | undefined = POOL[level][i]
  if (!p) throw new Error('no such round')
  return { ...p, batch: p.unit === 'dozen' ? 'cake' : 'rolls' }
}

describe('the board (BK-30 to BK-35)', () => {
  it('BK-30: levels 1 to 4 have their one measure in play; level 3 takes eggs; slots per level', () => {
    expect(newBoard(round(1, 0), false)).toMatchObject({ picked: 'half', slots: 6, count: 0 })
    expect(newBoard(round(2, 0), false)).toMatchObject({ picked: 'eighth', slots: 10 })
    expect(newBoard(round(3, 0), false)).toMatchObject({ picked: 'egg', slots: 12 })
    expect(newBoard(round(4, 2), false)).toMatchObject({ picked: 'half', slots: 6 })
    expect(newBoard(round(5, 0), false)).toMatchObject({ picked: null, slots: 8 })
  })

  it('BK-32: each tap on the source fills the leftmost empty slot', () => {
    let b = newBoard(round(2, 1), false)
    for (let i = 0; i < 3; i++) {
      const t = tapSource(b)
      expect(t.kind).toBe('added')
      if (t.kind === 'added') expect(t.slot).toBe(i)
      b = t.board
    }
    expect(b.count).toBe(3)
  })

  it('BK-32: a full board refuses silently', () => {
    const b = fill(newBoard(round(2, 2), false), 10) // 1 cup with the eighth: 10 slots, jug 16
    const t = tapSource(b)
    expect(t.kind).toBe('board-full')
    expect('line' in t).toBe(false)
    expect(t.board).toBe(b)
  })

  it("BK-32: past the jug's limit Ada says so", () => {
    const b = fill(newBoard(round(1, 0), false), 4) // 1 cup with the half: jug holds 4, 6 slots
    const t = tapSource(b)
    expect(t).toMatchObject({ kind: 'limit', line: JUG_FULL_LINE })
    expect(t.board.count).toBe(4)
    expect(JUG_FULL_LINE).toBe("That's all the jug holds.")
    // Level 4, 4/8 with the half: the jug again.
    expect(tapSource(fill(newBoard(round(4, 2), false), 4)).kind).toBe('limit')
  })

  it('BK-32: eggs: 12 fill the board and the egg tray together; the full board wins (QUESTION)', () => {
    const b = fill(newBoard(round(3, 4), false), 12)
    expect(tapSource(b).kind).toBe('board-full')
    expect(TRAY_FULL_LINE).toBe("That's all the tray holds.")
  })

  it('BK-33: a slot tap tips that measure back and the rest shift left', () => {
    const b = fill(newBoard(round(2, 1), false), 5)
    const t = tapSlot(b, 1)
    expect(t).toMatchObject({ kind: 'removed', slot: 1 })
    expect(t.board.count).toBe(4)
    expect(tapSlot(t.board, 4).kind).toBe('empty') // beyond the filled slots
    expect(tapSlot(t.board, -1).kind).toBe('empty')
    expect(tapSlot(t.board, 0.5).kind).toBe('empty')
  })

  it('BK-31: level 5: the sack does nothing until a measure is picked', () => {
    let b: Board = newBoard(round(5, 5), false) // 1/2 cup with third, quarter, eighth
    expect(tapSource(b).kind).toBe('no-measure')
    const p = pickMeasure(b, 'quarter')
    expect(p.kind).toBe('picked')
    b = fill(p.board, 3)
    // The picked measure again: the board is the very same (BK-31).
    expect(pickMeasure(b, 'quarter')).toEqual({ kind: 'ignored', board: b })
    expect(pickMeasure(b, 'half')).toMatchObject({ kind: 'ignored' }) // not on this tray
    const switched = pickMeasure(b, 'eighth')
    expect(switched).toMatchObject({ kind: 'tipped-back', tipped: 3 })
    expect(switched.board).toMatchObject({ picked: 'eighth', count: 0 })
    // Picking another with an empty board just picks it.
    expect(pickMeasure(switched.board, 'third').kind).toBe('picked')
  })

  it('BK-31: measures cannot be picked below level 5', () => {
    expect(pickMeasure(newBoard(round(1, 0), false), 'quarter').kind).toBe('ignored')
  })

  it('BK-31: the jug limit follows the picked measure at level 5', () => {
    let b = pickMeasure(newBoard(round(5, 0), false), 'half').board // 1/4 cup with half, eighth
    b = fill(b, 4)
    expect(tapSource(b).kind).toBe('limit')
  })

  it('BK-35: Into the bowl is disabled on an empty board, then locks the board', () => {
    const empty = newBoard(round(1, 1), false)
    expect(canCommit(empty)).toBe(false)
    expect(commit(empty)).toBe(empty)
    const b = fill(empty, 2)
    expect(canCommit(b)).toBe(true)
    expect(inPlay(b)).toBe(true)
    const locked = commit(b)
    expect(locked.locked).toBe(true)
    expect(inPlay(locked)).toBe(false)
    expect(canCommit(locked)).toBe(false)
    expect(tapSource(locked).kind).toBe('locked')
    expect(tapSlot(locked, 0).kind).toBe('locked')
    expect(commit(locked)).toBe(locked)
  })

  it('BK-35: level 5 cannot commit before a measure is picked', () => {
    expect(canCommit(newBoard(round(5, 0), false))).toBe(false)
    const locked = commit(fill(pickMeasure(newBoard(round(5, 0), false), 'eighth').board, 2))
    expect(pickMeasure(locked, 'half').kind).toBe('ignored')
  })

  it('BK-87: the hint can be taken only when offered and before the commit', () => {
    const plain = newBoard(round(1, 1), false)
    expect(takeHint(plain).hint).toBe('none')
    const offered = newBoard(round(1, 1), true)
    expect(offered.hint).toBe('offered')
    expect(takeHint(offered).hint).toBe('taken')
    const locked = commit(fill(offered, 1))
    expect(takeHint(locked).hint).toBe('offered')
  })

  it('BK-34: the board carries no total in the target unit', () => {
    const b = fill(newBoard(round(2, 1), false), 6)
    expect(Object.keys(b).sort()).toEqual(['count', 'hint', 'locked', 'picked', 'round', 'slots'])
    expect(b.round.amount).toEqual(frac(3, 4))
  })
})
