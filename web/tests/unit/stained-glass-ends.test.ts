// specs/stalls/w04-stained-glass.md SW-23 and §3: half panes, and what a result shows.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Level } from '../../src/stalls/shop/climb.ts'
import { art as lesson } from '../../src/stalls/stained-glass/lessons.ts'
import { ROUNDS, type Work } from '../../src/stalls/stained-glass/rounds.ts'
import { piece } from '../../src/stalls/stained-glass/tray.ts'
import { LABELS, OPENINGS, RESULT } from '../../src/stalls/stained-glass/words.ts'
import { run, setUpHollow, tidy, type Stand } from '../shop-stand.ts'
import {
  answer,
  art,
  at,
  build,
  drag,
  dropOn,
  GO,
  hurried,
  job,
  LEVELS,
  markup,
  middle,
  miss,
  placeAt,
  settle,
  slotAt,
  stand,
  work,
  type Size,
} from '../stained-stand.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

const wide: Size = [927, 400]
const TOUCH = { pointerType: 'touch' } as const

describe('half panes (SW-23)', () => {
  it('have an arrow that goes round the way a tap turns them', () => {
    for (const p of ['y0', 'y1', 'y2', 'y3']) {
      // The arc begins at the arrow's head, and the head's point lies on it.
      const [, x0, y0, sweep] =
        /M([-\d.]+) ([-\d.]+)A7 7 0 1 ([01]) /.exec(piece(p, 0, 0, 54, { loose: true })) ?? []
      const [, x1, y1] =
        /M[-\d.]+ [-\d.]+L([-\d.]+) ([-\d.]+)L/.exec(
          piece(p, 0, 0, 54, { loose: true }).split('A7 7')[1] ?? '',
        ) ?? []
      expect([x0, y0, x1, y1].every((v) => v !== undefined)).toBe(true)
      expect(Math.hypot(Number(x0) - Number(x1), Number(y0) - Number(y1))).toBeLessThan(2)
      // Away from the head it goes back, against the clock: 0 in the drawing's own words.
      expect(sweep).toBe('0')
    }
  })
  it('SW-33: folded shut, the S has a paler back over what sticks out', () => {
    const shut = lesson(1, 2, { x: 0, y: 0, w: 220, h: 200 }, 2400, false)
    const open = lesson(1, 2, { x: 0, y: 0, w: 220, h: 200 }, 0, false)
    const inks = (s: string): number =>
      new Set([...s.matchAll(/<path[^>]*M26 -30[^>]*>/g)].map((m) => m[0])).size
    expect([inks(open), inks(shut)]).toEqual([2, 3])
    // Where nothing moves it is shown shut.
    expect(inks(lesson(1, 2, { x: 0, y: 0, w: 220, h: 200 }, 0, true))).toBe(3)
  })
  it('a tap turns one a quarter round and picks it, on the tray and in the window', () => {
    const j = job(4)
    const g = stand(4, wide)
    g.tap(slotAt(wide, j, 0))
    run(0.5)
    expect(work(g).turns).toEqual([1, 0, 0])
    g.tap(placeAt(wide, j, 2))
    run(0.5)
    expect(work(g).at[0]).toBe(2)
    g.tap(placeAt(wide, j, 2))
    run(0.5)
    expect([work(g).at[0], work(g).turns[0]]).toEqual([2, 2])
    // A tap on its own place on the tray takes it back.
    g.tap(slotAt(wide, j, 0))
    run(0.5)
    expect(work(g).at[0]).toBeNull()
    expect(work(g).turns[0]).toBe(2)
  })
  it.each([wide, [400, 860] as const])(
    'a drag takes it as it is turned, in %d by %d',
    (...window) => {
      const j = job(4)
      const w = answer(j)
      const g = stand(4, window)
      j.hand.forEach((_, i) => {
        for (let n = 0; n < w.turns[i]!; n++) {
          g.tap(slotAt(window, j, i))
          run(0.3)
        }
        drag(g, slotAt(window, j, i), dropOn(window, j, w.at[i]!), TOUCH)
      })
      expect(work(g)).toEqual(w)
      settle(g)
      expect(g.line()).toBe(RESULT.right)
    },
  )
  it('in the right place but turned another way is not yet', () => {
    const j = job(4)
    const w = answer(j)
    const g = stand(4, wide, { ...w, turns: w.turns.map((t, i) => (i ? t : (t + 1) % 4)) })
    settle(g)
    expect(g.line()).toBe(RESULT.pair)
  })
})

describe('the result (§3)', () => {
  const end = (level: Level, w: Work, window: Size = wide, id?: string): Stand => {
    const g = stand(level, window, w, {}, id)
    settle(g)
    return g
  }
  it('every level can be won by keys alone', () => {
    for (const level of LEVELS) {
      const j = job(level)
      const g = stand(level, wide)
      build(g, j)
      expect(work(g), String(level)).toEqual(answer(j))
      hurried(g, wide)
      expect(g.line()).toBe(level === 5 ? RESULT.both : RESULT.right)
      g.game.stop()
    }
  })
  it('SW-15: right, it says what it is and how many lines it has, as many as there are', () => {
    for (const [level, id, name, many] of [
      [1, ROUNDS.fixed[1], 'A butterfly', '1 line of symmetry'],
      [5, ROUNDS.fixed[5], 'A red flower', '4 lines of symmetry'],
      [5, 'bowtie:5.13.21.23.25', 'A bow tie', '2 lines of symmetry'],
      [2, 'candy:6.13.16.26.28.30', 'A candy', '2 lines of symmetry'],
    ] as const) {
      const g = end(level, answer(job(level, id)), wide, id)
      expect(art(g)).toContain(name)
      expect(art(g)).toContain(many)
      // Over the big window, each from side to side or from corner to corner.
      expect(g.root.querySelectorAll('#art path[stroke-dasharray="8 7"]')).toHaveLength(
        Number(many[0]),
      )
      expect(art(g)).not.toContain(LABELS.miss)
      expect(g.labels()).toContain('Again')
      for (const s of ['creak', 'clack', 'shine', 'star']) expect(g.played).toContain(s)
      g.game.stop()
    }
  })
  it('the whole picture falls on the floor, and the chameleon takes its colors', () => {
    const g = end(1, answer(job(1)))
    const floor = [...g.root.querySelectorAll('#art g[transform^="matrix"]')]
    expect(floor).toHaveLength(1)
    expect(floor[0]!.querySelectorAll('path[fill="#3a86d8"]').length).toBe(6)
    expect(g.root.querySelector('#art #lizard')?.parentElement?.innerHTML).toContain('#f283b4')
  })
  it('SW-16: a miss gives each pair a letter, in the window and on the card, and no answer', () => {
    const j = job(1)
    const g = end(1, miss(j))
    expect(g.line()).toBe('Not yet. 2 pairs don’t match across the line.')
    const letters = [...g.root.querySelectorAll('#art text')]
      .map((t) => t.textContent)
      .filter((t) => /^[A-Z]$/.test(t))
    expect(letters.sort()).toEqual(['A', 'A', 'A', 'B', 'B', 'B'])
    expect(art(g)).toContain(LABELS.miss)
    expect(art(g)).not.toContain('symmetry')
    expect(art(g)).not.toContain(j.name)
    expect(g.played).toContain('wobble')
    g.game.stop()
    const four = end(5, miss(job(5)))
    expect(four.line()).toBe('Not yet. 2 sets of four don’t match.')
    expect(
      [...four.root.querySelectorAll('#art text')].filter((t) => t.textContent === 'A'),
    ).toHaveLength(5)
  })
  it('SW-17: "Change it" gives it back as it was, the line as well', () => {
    for (const level of LEVELS) {
      const w: Work = level === 3 ? { ...answer(job(3)), fold: 45 } : miss(job(level))
      const g = stand(level, wide, w)
      hurried(g, wide)
      expect(g.line()).toMatch(/^Not yet\./)
      g.press('Change it')
      run(0.5)
      expect(work(g)).toEqual(w)
      expect(g.key(GO).node.disabled).toBe(false)
      g.game.stop()
    }
  })
  it('SH-34: with reduce motion on it shows how it ends, and nothing slides', () => {
    for (const level of LEVELS)
      for (const w of [answer(job(level)), miss(job(level))]) {
        const g = stand(level, wide, w, { calm: true })
        settle(g)
        expect(g.line()).not.toBe('')
        expect(markup(g)).not.toMatch(/NaN|undefined/)
        g.game.stop()
      }
    const g = stand(3, wide, null, { calm: true })
    g.press(/^Turn the fold line/)
    const now = markup(g)
    run(1)
    expect(markup(g)).toBe(now)
  })
  it('FR-02: the job stays until the button, whatever is done', () => {
    const g = stand(3, wide)
    expect(g.line()).toBe(OPENINGS[3])
    build(g, job(3))
    expect(g.line()).toBe(OPENINGS[3])
    expect(g.root.getElementById('line')?.style.opacity).toBe('1')
  })
  it('the first round ever shows a first move that is right', () => {
    const g = stand(1, wide, null, { kept: null })
    run(3)
    expect(g.root.getElementById('ghost')?.innerHTML).not.toBe('')
    expect(at(1)).toContain('butterfly')
    expect(middle({ x: 0, y: 0, w: 2, h: 2 })).toEqual([1, 1])
  })
})
