// specs/stalls/w09-luthier.md §2 to §6: the Luthier as it is played.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { People9 } from '../../src/places/world-09/people.js'
import { worth } from '../../src/stalls/luthier/lengths.ts'
import * as part from '../../src/stalls/luthier/open.ts'
import {
  laidOut,
  planOf,
  whereOf,
  type FretPlan,
  type SlotPlan,
} from '../../src/stalls/luthier/plan.ts'
import type { LuthierRound } from '../../src/stalls/luthier/rounds.ts'
import { LUTHIER } from '../../src/stalls/luthier/view.ts'
import type { Work } from '../../src/stalls/luthier/work.ts'
import * as words from '../../src/stalls/luthier/words.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import { cross, tick } from '../../src/stalls/shop/hollow.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import { ALL, NONE, NOTCHED, viewOf, type Size } from '../culture-stand.ts'
import { lay, pieceKeys, squareKeys, wayOf } from '../luthier-play.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { kept, open, run, setUpHollow, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)
const { RESULT, SIGN } = words

const roundOf = (level: Level, id = LUTHIER.rounds.fixed[level]): LuthierRound => {
  const r = LUTHIER.rounds.pool(level).find((q) => q.id === id)
  if (!r) throw new Error('no such round')
  return r
}
const start = (level: Level, window: Size = WINDOWS.wide, more: object = {}): Stand =>
  open(part, { window, kept: kept(level, roundOf(level).id), ...more })
const slotAt = (level: Level, window: Size = WINDOWS.wide): SlotPlan =>
  whereOf(planOf(viewOf(window), shapeOf(...window)), roundOf(level)) as SlotPlan
const placed = (g: Stand): readonly number[] => g.work<Work>()?.placed ?? []
type P = readonly [number, number]
const pieceAt = (a: SlotPlan, i: number): P => {
  const c = a.cells[i]!.piece
  return [c.x + c.w / 2, c.y + c.h / 2]
}
const inSlot = (a: SlotPlan, cm: number): P => [a.x0 + cm * a.u, a.y]
/** All that is written in the shop's own layers. */
const written = (g: Stand): string =>
  [...(g.root.getElementById('art')?.querySelectorAll('text') ?? [])]
    .map((t) => t.textContent)
    .join('|')
/** One of its layers, from the back: scene.ts has their names. */
const layer = (g: Stand, k: number): Element => g.root.getElementById('art')!.children[k]!
const [PAPER, LENS, HELD] = [7, 8, 9]
const texts = (el: Element): string[] => [...el.querySelectorAll('text')].map((t) => t.textContent)
const dashed = (el: Element): boolean =>
  [...el.querySelectorAll('rect')].some((r) => r.getAttribute('stroke') === '#c4861d')

keepsTheRules(
  'luthier',
  LUTHIER,
  words,
  (g) => {
    const id = (g.state()['unfinished'] as { id: string }).id
    const r = LEVELS.flatMap((l) => LUTHIER.rounds.pool(l)).find((q) => q.id === id)
    if (!r) throw new Error('no round')
    // Start again from nothing where something is in already.
    for (const k of [...pieceKeys(g), ...squareKeys(g)])
      if (k.node.getAttribute('aria-pressed') === 'true') k.node.click()
    lay(g, r, wayOf(r, 1))
  },
  { world: 9, cast: People9.CAST, board: true },
)

describe('the slot (LU-01 to LU-05)', () => {
  it('takes a piece by a drag and by a tap, after what is there, and gives it back', () => {
    const g = start(1)
    const a = slotAt(1)
    g.drag(pieceAt(a, 5), inSlot(a, 3))
    expect(placed(g)).toEqual([5])
    g.tap(pieceAt(a, 3))
    expect(placed(g)).toEqual([5, 3])
    run(0.6)
    // A tap on one in the slot takes it out, and the rest close up.
    g.tap(inSlot(a, Math.SQRT2 + (2 - Math.SQRT2) / 2))
    expect(placed(g)).toEqual([3])
    // And a drag away from the guitar.
    run(0.6)
    g.drag(inSlot(a, 3), pieceAt(a, 1))
    expect(placed(g)).toEqual([])
    expect(g.key('Submit').node.disabled).toBe(true)
  })

  it('takes a drop anywhere over the guitar, and gives back what is let go of anywhere else', () => {
    const g = start(1)
    const a = slotAt(1)
    g.drag(pieceAt(a, 3), [a.neck.x + a.neck.w - 20, a.neck.y + 12])
    expect(placed(g)).toEqual([3])
    g.tap(inSlot(a, 3))
    expect(placed(g)).toEqual([])
    g.drag(pieceAt(a, 3), [a.rack.x + 200, a.rack.y + a.rack.h - 6])
    expect(placed(g)).toEqual([])
    run(1)
    // It is back where it was.
    g.tap(pieceAt(a, 3))
    expect(placed(g)).toEqual([3])
  })

  it('LU-03: a finger anywhere on the rack never puts one in, not even along its top', () => {
    for (const window of [WINDOWS.wide, WINDOWS.tall, WINDOWS.square, [568, 320]] as Size[])
      for (const level of [1, 4, 5] as const) {
        const g = start(level, window)
        const a = whereOf(planOf(viewOf(window), shapeOf(...window)), roundOf(level))
        const things = a.kind === 'slot' ? a.cells.map((c) => c.piece) : a.cards
        const c = things[0]!
        const from: P = [c.x + c.w / 2, c.y + c.h / 2]
        for (const down of [1, 10, 30]) {
          g.drag(from, [from[0] + 60, a.rack.y + down])
          expect(placed(g), `${String(window)} ${String(level)} ${String(down)}`).toEqual([])
          run(0.8)
        }
        // Just over the rack it is on the guitar.
        g.drag(from, [from[0] + 60, a.neck.y + a.neck.h - 4])
        expect(placed(g)).toEqual([0])
        g.game.stop()
      }
  })

  it('LU-03: what has no room shows the place it would need for a moment, with reduce motion on as well', () => {
    for (const calm of [true, false]) {
      const g = start(1, WINDOWS.wide, { calm })
      const a = slotAt(1)
      g.tap(pieceAt(a, 0))
      run(0.6)
      const marked = (): SVGElement | undefined =>
        [...layer(g, 2).querySelectorAll('rect')].find(
          (r) => r.getAttribute('stroke') === '#ff9d85',
        )
      expect(marked()).toBeUndefined()
      g.tap(pieceAt(a, 3))
      run(0.3)
      expect(Number(marked()?.getAttribute('width'))).toBeCloseTo(3 * a.u - 2, 0)
      run(1.5)
      expect(marked()).toBeUndefined()
      g.game.stop()
    }
    // At level 5 every place is taken.
    const g = start(5, WINDOWS.wide, { calm: true })
    lay(g, roundOf(5), { square: null, placed: [1, 2] })
    g.press(/^Jump of 3/)
    run(0.1)
    const red = (): number =>
      [...layer(g, 2).querySelectorAll('rect')].filter(
        (r) => r.getAttribute('stroke') === '#d5573f',
      ).length
    expect(red()).toBe(2)
    run(1.5)
    expect(red()).toBe(0)
  })

  it('moves one to the end when it is let go over the guitar again', () => {
    const g = start(1)
    const a = slotAt(1)
    g.press(/^Piece, 1 centimeter/)
    g.press(/^Piece, a half/)
    expect(placed(g)).toEqual([1, 2])
    run(0.6)
    g.drag(inSlot(a, Math.SQRT2 + 0.5), inSlot(a, 4))
    expect(placed(g)).toEqual([2, 1])
  })

  it('LU-03: gives back one that would stick out by more than a centimeter, and says so', () => {
    const g = start(1)
    const a = slotAt(1)
    g.tap(pieceAt(a, 0))
    g.tap(pieceAt(a, 3))
    expect(placed(g)).toEqual([0])
    expect(g.said()).toBe(words.NAME.tooLong)
    expect(g.played.at(-1)).toBe('back')
    run(1)
    g.drag(pieceAt(a, 3), inSlot(a, 3))
    expect(placed(g)).toEqual([0])
    // It may stick out by less.
    g.tap(pieceAt(a, 2))
    expect(placed(g)).toEqual([0, 2])
  })

  it('shows what is held over the finger, a bit bigger, and where it would go', () => {
    const g = start(1)
    const a = slotAt(1)
    const from = pieceAt(a, 3)
    g.send('down', from)
    g.send('move', [from[0] + 30, from[1] - 40])
    run(0.1)
    const held = layer(g, HELD)
    expect(texts(held)).toEqual(['3'])
    const [, y, k] = /translate\(\S+ (\S+)\) scale\((\S+)\)/.exec(held.innerHTML)!.map(Number)
    expect(k).toBeGreaterThan(1.03)
    expect(y! + a.ph).toBeLessThan(from[1] - 40)
    const glow = [...layer(g, 2).querySelectorAll('rect')].find((r) =>
      r.getAttribute('stroke-dasharray'),
    )
    expect(Number(glow?.getAttribute('width'))).toBeCloseTo(3 * a.u - 2, 0)
    // Not where it has no room.
    g.send('up', [from[0] + 30, from[1] + 10])
    g.tap(pieceAt(a, 0))
    g.send('down', from)
    g.send('move', [from[0] + 30, from[1] - 40])
    run(0.1)
    expect(layer(g, 2).innerHTML).not.toContain('stroke-dasharray')
    g.send('cancel', from)
    expect(placed(g)).toEqual([0])
  })

  it('LU-02: what has a root says what it is about while it is held, and in the slot', () => {
    const g = start(1)
    const a = slotAt(1)
    expect(written(g)).not.toContain('about 0.59')
    const from = pieceAt(a, 5)
    g.send('down', from)
    g.send('move', [from[0], from[1] - 30])
    run(0.1)
    expect(texts(layer(g, HELD))).toContain('about 0.59')
    g.send('move', inSlot(a, 2))
    g.send('up', inSlot(a, 2))
    run(0.8)
    expect(texts(layer(g, HELD))).toEqual([])
    expect(written(g)).toContain('about 0.59')
  })

  it('a second finger does nothing, and a finger that is taken away puts it back', () => {
    const g = start(1)
    const a = slotAt(1)
    g.send('down', pieceAt(a, 3))
    g.send('move', inSlot(a, 3))
    g.send('down', pieceAt(a, 1), 'art', { pointerId: 2, isPrimary: false })
    g.send('up', inSlot(a, 3), 'art', { pointerId: 2, isPrimary: false })
    expect(placed(g)).toEqual([])
    g.send('cancel', inSlot(a, 3))
    run(1)
    expect(placed(g)).toEqual([])
    expect(texts(layer(g, HELD))).toEqual([])
    g.tap(pieceAt(a, 3))
    expect(placed(g)).toEqual([3])
  })

  it('takes the shortest piece by its length, and by what is a finger wide round it', () => {
    for (const window of [WINDOWS.wide, WINDOWS.tall, [568, 320] as const]) {
      const g = start(1, window)
      const a = slotAt(1, window)
      const c = a.cells[6]!
      const at: P = [c.whole.x + c.whole.w - 3, c.whole.y + 3]
      expect(c.piece.w).toBeLessThan(48)
      g.tap(at)
      expect(placed(g), String(window)).toEqual([6])
      g.game.stop()
    }
  })

  it('LU-04, TS-58: writes the sum as it stands, with the goal in dashes', () => {
    const g = start(1)
    expect(texts(layer(g, PAPER))).toEqual(['2', '+', '=', '5', 'goal'])
    lay(g, roundOf(1), { square: null, placed: [5, 3] })
    run(0.1)
    expect(texts(layer(g, PAPER)).join('')).toBe('2+(2−2)+3=5goal')
    expect(dashed(layer(g, PAPER))).toBe(true)
  })
})

describe('what comes of it (§3)', () => {
  const play = (level: Level, which: number, window: Size = WINDOWS.wide): Stand => {
    const g = start(level, window)
    lay(g, roundOf(level), wayOf(roundOf(level), which))
    run(0.6)
    g.played.length = 0
    g.press('Submit')
    return g
  }
  it('right: the lens finds no gap, the goal turns gold and the roots are crossed out', () => {
    const g = play(1, 0)
    run(1.2)
    // It doesn't say so before the lens has looked.
    expect(texts(layer(g, LENS)).length).toBe(0)
    expect(dashed(layer(g, PAPER))).toBe(true)
    run(5)
    expect(texts(layer(g, LENS))).toEqual(['exactly', '5 cm'])
    expect(dashed(layer(g, PAPER))).toBe(false)
    expect(g.line()).toBe(RESULT.exact)
    expect(new Set(g.played).size).toBeGreaterThanOrEqual(5)
    expect(g.said()).toContain('comes to exactly 5')
  })
  it('near: it looks right until the lens shows by how much it is out', () => {
    const g = play(1, 1)
    run(6)
    expect(texts(layer(g, LENS))).toEqual(['about 0.014', 'cm too long'])
    expect(g.line()).toBe(RESULT.near)
    expect(texts(layer(g, PAPER))).toEqual(['2', '+', '3', '3', '5', '5.014', 'you need', '5'])
    // Nothing on the screen says which would have been right.
    expect(g.said()).not.toContain('2 minus root 2')
  })
  it('the lens looks as close at a right one as at a near one', () => {
    const lens = (which: number): string => {
      const g = play(1, which)
      run(2.4)
      return layer(g, LENS).innerHTML
    }
    // Half way in the two are alike but for the color of the wood and a hair.
    const strip = (s: string): string => s.replace(/fill="#\w+"/g, '').replace(/[\d.]+/g, '')
    expect(strip(lens(0)).length).toBeGreaterThan(200)
    expect(Math.abs(strip(lens(0)).length - strip(lens(1)).length)).toBeLessThan(60)
  })
  it('short: says so, and HS-12: Again gives it back to put right', () => {
    const g = play(1, 3)
    run(6)
    expect(g.line()).toBe(RESULT.short)
    const was = wayOf(roundOf(1), 3).placed
    g.press('Again')
    expect(placed(g)).toEqual(was)
    expect(g.key('Submit').node.disabled).toBe(false)
  })
  it('long: it sticks out, with the amount', () => {
    const g = start(1)
    lay(g, roundOf(1), { square: null, placed: [0, 2] })
    g.press('Submit')
    run(6)
    expect(g.line()).toBe(RESULT.long)
    expect(texts(layer(g, LENS))).toEqual(['about 0.514', 'cm too long'])
  })
  it('a number that ends is written as a fraction, where no root is left', () => {
    const g = start(1)
    // √2 + (2 − √2) + 1/2 is 2 1/2.
    lay(g, roundOf(1), { square: null, placed: [5, 2] })
    g.press('Submit')
    run(6)
    expect(texts(layer(g, PAPER)).slice(-6)).toEqual(['=', '2', '1', '2', 'you need', '5'])
    expect(texts(layer(g, LENS))).toEqual(['2.5 cm', 'too short'])
  })
  it('for every level, right and missed, in every shape, it all plays out in five seconds', () => {
    for (const window of [WINDOWS.wide, WINDOWS.tall])
      for (const level of LEVELS)
        for (const which of [0, 1, 2, 3]) {
          const g = play(level, which, window)
          run(5.4)
          expect(g.line().startsWith('Yes. '), `${String(level)} ${String(which)}`).toBe(
            which === 0,
          )
          expect(g.root.getElementById('art')?.innerHTML).not.toMatch(/NaN|undefined|Infinity/)
          g.game.stop()
        }
  }, 30_000)
})

describe('can’t be done (LU-23)', () => {
  it('empties the slot and lights up, and goes out again when a piece goes in', () => {
    const g = start(3)
    const a = slotAt(3)
    g.tap(pieceAt(a, 1))
    const at: P = [a.cant!.x + a.cant!.w / 2, a.cant!.y + a.cant!.h / 2]
    g.tap(at)
    expect(g.work()).toMatchObject({ placed: [], cant: true })
    expect(g.key(SIGN.cant).node.getAttribute('aria-pressed')).toBe('true')
    expect(g.key('Submit').node.disabled).toBe(false)
    run(0.6)
    g.tap(pieceAt(a, 1))
    expect(g.work()).toMatchObject({ placed: [1], cant: false })
    g.tap(at)
    g.tap(at)
    expect(g.work()).toMatchObject({ cant: false })
    expect(g.key('Submit').node.disabled).toBe(true)
  })
  it('is right where it is true, and else says there is a way, without showing it', () => {
    const g = start(3)
    g.press(SIGN.cant)
    g.press('Submit')
    run(8)
    expect(g.line()).toBe(RESULT.cant)
    const can = LUTHIER.rounds.pool(3).find((r) => !wayOf(r, 0).cant)!
    const h = open(part, { window: WINDOWS.wide, kept: kept(3, can.id) })
    h.press(SIGN.cant)
    h.press('Submit')
    run(8)
    expect(h.line()).toBe(RESULT.can)
    expect(h.said()).toBe(`The slot is still open. ${RESULT.can}`)
    // Every piece with a root is lit, and not only those that would do.
    const roots = can.kind === 'slot' ? can.rack.filter((p) => p.r).length : 0
    const lit = [...layer(h, 5).querySelectorAll('rect')].filter(
      (r) => r.getAttribute('stroke') === '#f9b59b',
    )
    expect(lit.length).toBe(roots)
  })
  it('SH-05: is lit when it is said, has its tick only where it is right, and goes out after a miss with no cross', () => {
    // The tag and what is on it: a tick is a green dot, a cross was a red one.
    const tag = (g: Stand): { gold: boolean; green: boolean; red: boolean } => {
      const html = layer(g, 5).innerHTML
      return {
        gold: html.includes('rgba(244,199,94,.35)'),
        green: html.includes(tick(0, 0).match(/fill="(#\w+)"/)![1]!),
        red: html.includes(cross(0, 0).match(/(?:fill|stroke)="(#(?!fff)\w+)"/)![1]!),
      }
    }
    const can = LUTHIER.rounds.pool(3).find((r) => !wayOf(r, 0).cant)!
    for (const [id, end] of [
      [LUTHIER.rounds.fixed[3], { gold: true, green: true, red: false }],
      [can.id, { gold: false, green: false, red: false }],
    ] as const) {
      const g = open(part, { window: WINDOWS.wide, kept: kept(3, id) })
      expect(tag(g)).toEqual({ gold: false, green: false, red: false })
      g.press(SIGN.cant)
      run(0.3)
      expect(tag(g)).toEqual({ gold: true, green: false, red: false })
      g.press('Submit')
      run(8)
      expect(tag(g)).toEqual(end)
      g.game.stop()
    }
  })
  it('is only there at that level', () => {
    for (const level of LEVELS) expect(start(level).labels().includes(SIGN.cant)).toBe(level === 3)
  })
})

describe('the squares (LU-24)', () => {
  it('say their side times √2 the same way for each, and only the result says how wide that is', () => {
    const g = start(4)
    run(0.5)
    ;['1', '√2', '2'].forEach((_, i) => {
      squareKeys(g)[i]!.node.click()
      run(1.2)
      expect(texts(layer(g, 1)).length, 'a side, a sign and √2').toBe(3)
      expect(written(g)).not.toContain('about')
    })
    pieceKeys(g)[2]!.node.click()
    g.press('Submit')
    run(6)
    expect(texts(layer(g, 1))).toEqual(['2', '2', 'about 2.83'])
  })
  it('turn into a diamond by a tap or a drag, one in place of another, and go back', () => {
    const g = start(4)
    const a = slotAt(4)
    const mid = (i: number): P => {
      const c = a.tray!.cells[i]!
      return [c.x, c.y]
    }
    g.tap(mid(0))
    expect(g.work()).toMatchObject({ square: 0 })
    g.drag(mid(1), inSlot(a, 1))
    expect(g.work()).toMatchObject({ square: 1 })
    expect(g.key(/^Diamond/).node.getAttribute('aria-label')).toContain('side root 2')
    run(1)
    g.tap(inSlot(a, 1))
    expect(g.work()).toMatchObject({ square: null })
    g.press(/^Square with side 2,/)
    expect(g.work()).toMatchObject({ square: 2 })
  })
  it('pieces may go in first, and Submit waits for both', () => {
    const g = start(4)
    g.press(/^Piece, 3 centimeters/)
    expect(g.key('Submit').node.disabled).toBe(true)
    expect(texts(layer(g, PAPER))).toEqual(['+', '3', '=', '5', 'goal'])
    g.press(/^Square with side root 2/)
    expect(g.key('Submit').node.disabled).toBe(false)
    g.press('Submit')
    run(6)
    expect(g.line()).toBe(RESULT.rootTwo)
  })
})

describe('the jumps (LU-25)', () => {
  const at = (): FretPlan => {
    const window = WINDOWS.wide
    return whereOf(planOf(viewOf(window), shapeOf(...window)), roundOf(5)) as FretPlan
  }
  const middle = (r: { x: number; y: number; w: number; h: number }): P => [
    r.x + r.w / 2,
    r.y + r.h / 2,
  ]
  it('are picked by a tap or a drag, in order, and given back', () => {
    const g = start(5)
    const a = at()
    g.tap(middle(a.cards[2]!))
    g.drag(middle(a.cards[4]!), middle(a.places[1]!))
    expect(placed(g)).toEqual([2, 4])
    // No more than there are places.
    g.tap(middle(a.cards[0]!))
    expect(placed(g)).toEqual([2, 4])
    expect(g.said()).toBe(words.NAME.full)
    run(1)
    g.tap(middle(a.places[0]!))
    expect(placed(g)).toEqual([4])
  })
  it('are made one after the other, each with its own note, and land where they add up to', () => {
    const g = start(5)
    lay(g, roundOf(5), { square: null, placed: [2, 4] })
    // Where they would land isn't shown before.
    expect(layer(g, 6).innerHTML).toBe('')
    g.played.length = 0
    g.press('Submit')
    run(6)
    expect(g.played.filter((s) => s === 'stone').length).toBe(2)
    expect(g.line()).toBe(RESULT.lands)
    expect(texts(layer(g, PAPER)).join('')).toBe('25/12×27/12=212/12=2')
    expect(texts(layer(g, LENS))).toEqual(['exactly', 'halfway'])
  })
  it('to a quarter: the banner and the mark say how much is left', () => {
    const r = LUTHIER.rounds.pool(5).find((q) => q.kind === 'frets' && q.goal === 'quarter')!
    const g = open(part, { window: WINDOWS.wide, kept: kept(5, r.id) })
    expect(words.openingOf(r)).toBe('Which jumps leave exactly a quarter?')
    expect(written(g)).toContain('a quarter left')
  })
  it('in the lowest window what is found is said right beside the mark', () => {
    const window = [568, 320] as const
    for (const goal of ['half', 'quarter']) {
      const r = LUTHIER.rounds.pool(5).find((q) => q.kind === 'frets' && q.goal === goal)!
      const a = whereOf(planOf(viewOf(window), shapeOf(...window)), r) as FretPlan
      const mark = a.x0 + (a.x1 - a.x0) * (goal === 'half' ? 0.5 : 0.75)
      const x = Math.max(a.note.x, Math.min(a.note.x + a.note.w, mark))
      if (!a.lens) expect(Math.abs(x - mark), goal).toBeLessThan(80)
      else expect(goal).toBe('half')
    }
  })
  it('a fret too few is seen in the lens', () => {
    const g = start(5)
    lay(g, roundOf(5), { square: null, placed: [2, 3] })
    g.press('Submit')
    run(6)
    expect(g.line()).toBe(RESULT.before)
    expect(texts(layer(g, LENS))).toEqual(['1 fret', 'short'])
  })
})

describe('by keys and by ear (LU-41)', () => {
  it('every piece is a button that says its length, where it is, and is pressed when it is in', () => {
    const g = start(1)
    expect(pieceKeys(g).map((k) => k.node.getAttribute('aria-label'))).toEqual([
      'Piece, 3 and 3 fifths centimeters, on the rack',
      'Piece, 1 centimeter, on the rack',
      'Piece, a half of a centimeter, on the rack',
      'Piece, 3 centimeters, on the rack',
      'Piece, 3 and a half centimeters, on the rack',
      'Piece, 2 minus root 2 centimeters, about 0.59, on the rack',
      'Piece, root 2 minus 1 centimeters, about 0.41, on the rack',
    ])
    pieceKeys(g)[5]!.node.focus()
    pieceKeys(g)[5]!.node.click()
    expect(g.root.activeElement?.getAttribute('aria-label')).toContain('in the slot')
    expect(pieceKeys(g)[5]!.node.getAttribute('aria-pressed')).toBe('true')
    // Its key is where it is now.
    const a = slotAt(1)
    const [x] = pieceKeys(g)[5]!.middle
    expect(x).toBeCloseTo(a.x0 + (Math.SQRT2 + worth({ a: 120, r: -60 }) / 2) * a.u, 0)
  })
  it('says the job when a round opens, with the rack', () => {
    expect(start(1).said()).toContain('The slot is 5 centimeters long.')
    expect(start(5).said()).toContain('Pick 2 jumps')
    // The line before it ends as it is written: no full stop after a question, nor a second one.
    expect(start(1).said()).toContain('What else do you need? The slot is')
    expect(start(5).said()).toContain('shorter. Pick')
  })
  it('SH-34: with reduce motion on nothing glides or shakes', () => {
    const g = start(1, WINDOWS.wide, { calm: true })
    const a = slotAt(1)
    g.tap(pieceAt(a, 5))
    run(0.04)
    const once = g.root.getElementById('art')!.innerHTML
    run(0.5)
    expect(g.root.getElementById('art')!.innerHTML).toBe(once)
  })
})

describe('the first move (SH-01)', () => {
  it('is the piece that takes the root away, into its place', () => {
    const window = WINDOWS.wide
    const g = open(part, { window, calm: true })
    run(2)
    const d = g.root.querySelector('#ghost path')?.getAttribute('d') ?? ''
    const [x0, y0, x1, y1] = [...d.matchAll(/-?[\d.]+/g)].map(Number) as [
      number,
      number,
      number,
      number,
    ]
    const a = slotAt(1)
    const c = a.cells[5]!.piece
    expect(x0 > c.x && x0 < c.x + c.w && y0 > c.y && y0 < c.y + c.h).toBe(true)
    expect(x1).toBeGreaterThan(a.x0 + Math.SQRT2 * a.u)
    expect(x1).toBeLessThan(a.x0 + 2 * a.u)
    expect(Math.abs(y1 - a.y)).toBeLessThan(a.ph / 2)
  })
})

describe('an open tool on the bench (LU-43)', () => {
  const HELD_UP: Size = [360, 640]
  const kindIn = (window: Size, level: Level): string =>
    laidOut(viewOf(window), shapeOf(...window), roundOf(level), true).where.kind
  it('lies over the guitar where that has room for it, and else the bench makes way', () => {
    // On the unfolded phone nothing moves.
    const open = laidOut(viewOf(WINDOWS.square), 'square', roundOf(1), true)
    expect(open.where).toEqual(slotAt(1, WINDOWS.square))
    expect(kindIn(HELD_UP, 1)).toBe('reads')
    expect(kindIn(HELD_UP, 5)).toBe('reads')
  })
  it('leaves every length, jump and square to be read, in every window', () => {
    const bad = new Set<string>()
    const windows = [...ALL.map((w) => [w, NONE] as const), ...NOTCHED]
    for (const [nth, [window, safe]] of windows.entries()) {
      const [view, shape] = [viewOf(window, safe), shapeOf(...window)]
      for (const level of LEVELS)
        // Others of them in every window.
        for (const r of LUTHIER.rounds.pool(level).filter((_, i) => i % 11 === nth % 11)) {
          const { where, room } = laidOut(view, shape, r, true)
          const at = `${window.join('x')}${safe === NONE ? '' : ' notched'} level ${String(level)}`
          if (where.kind !== 'reads') continue
          const all = [...where.pieces, ...where.squares]
          const many = r.kind === 'frets' ? r.cards.length : r.rack.length
          if (all.length !== many + (r.kind === 'tray' ? r.squares.length : 0))
            bad.add(`${at}: few`)
          for (const c of all) {
            if (c.w < 34 * view.dp || c.h < 19 * view.dp)
              bad.add(`${at}: ${c.w.toFixed()} by ${c.h.toFixed()}`)
            const over =
              c.x < room.x + room.w - 1 &&
              room.x < c.x + c.w - 1 &&
              c.y < room.y + room.h - 1 &&
              room.y < c.y + c.h - 1
            if (over) bad.add(`${at}: under the tool`)
          }
        }
    }
    expect([...bad]).toEqual([])
  }, 90_000)
  it('says what each of them is, and what is in the slot', () => {
    const g = start(1, HELD_UP)
    pieceKeys(g)[1]?.node.click()
    run(0.5)
    g.press('Calculator')
    run(0.5)
    const list = laidOut(viewOf(HELD_UP), shapeOf(...HELD_UP), roundOf(1), true).where
    expect(list.kind).toBe('reads')
    expect(pieceKeys(g)).toHaveLength(list.kind === 'reads' ? list.pieces.length : 0)
    expect(texts(g.root.getElementById('art')!).filter((t) => t === SIGN.in)).toHaveLength(1)
    // Put away, the slot is there again with the piece in it.
    g.press('Close the calculator')
    run(0.5)
    expect(texts(g.root.getElementById('art')!)).not.toContain(SIGN.in)
    expect(placed(g)).toEqual([1])
  })
  it('goes when a piece is taken up, by a tap, by a drag and by keys', () => {
    const list = laidOut(viewOf(HELD_UP), shapeOf(...HELD_UP), roundOf(1), true).where
    if (list.kind !== 'reads') throw new Error(list.kind)
    const c = list.pieces[2]!
    const at = [c.x + c.w / 2, c.y + c.h / 2] as const
    const a = slotAt(1, HELD_UP)
    for (const way of [
      (g: Stand) => {
        g.tap(at)
      },
      (g: Stand) => {
        g.drag(at, inSlot(a, 2))
      },
      (g: Stand) => pieceKeys(g)[2]?.node.click(),
    ]) {
      const g = start(1, HELD_UP)
      g.press('Notepad')
      run(0.5)
      way(g)
      run(0.5)
      expect(g.labels()).not.toContain('Close the notepad')
      expect(placed(g)).toEqual([2])
      g.game.stop()
    }
  })
})
