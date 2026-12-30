// specs/stalls/w09-fine-print.md: Fine Print as it is played.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { People9 } from '../../src/places/world-09/people.js'
import { answerOf, judge, outcomeOf, partsOf, waysOf } from '../../src/stalls/fine-print/bill.ts'
import { planOf, streetOf } from '../../src/stalls/fine-print/plan.ts'
import { ROUNDS, type Bill, type PartId } from '../../src/stalls/fine-print/rounds.ts'
import { sheetOf } from '../../src/stalls/fine-print/sheet.ts'
import { FINE_PRINT } from '../../src/stalls/fine-print/view.ts'
import * as words from '../../src/stalls/fine-print/words.ts'
import type { Work } from '../../src/stalls/fine-print/work.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { LABEL, openShop, shapeOf } from '../../src/stalls/shop/shop.ts'
import { roundOf } from '../../src/stalls/shop/state.ts'
import { NONE, type Size } from '../culture-stand.ts'
import { keepsTheRules } from '../shop-rules.ts'
import {
  kept,
  open,
  run,
  setUpHollow,
  tidy,
  WINDOWS,
  type Open,
  type Stand,
} from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

const part = {
  open: (box: HTMLElement, host: Parameters<typeof openShop>[1]) => openShop(box, host, FINE_PRINT),
}
const { NAME, RESULT } = words
function first(level: Level): Bill {
  const b = roundOf(ROUNDS, { level, id: ROUNDS.fixed[level] })
  if (!b) throw new Error('no first round')
  return b
}
const at = (b: Bill, more: Open = {}): Stand =>
  open(part, { window: WINDOWS.wide, kept: kept(b.level, b.id), ...more })
const off = (g: Stand): readonly PartId[] => g.work<Work>()?.off ?? []
/** The window these are played in is as big as the drawing: one unit is a dp. */
const plan = ([w, h]: Size = WINDOWS.wide) =>
  planOf({ left: 0, top: 0, right: w, bottom: h, dp: 1, tall: h > w, safe: NONE }, shapeOf(w, h))
const mid = (r: Rect): readonly [number, number] => [r.x + r.w / 2, r.y + r.h / 2]
const chipOf = (b: Bill, p: PartId): Rect => {
  const c = sheetOf(plan(), b).chips.find((q) => q.part === p)
  if (!c) throw new Error(`no chip for ${p}`)
  return c.box
}
const tagsOf = (b: Bill, p: PartId): Rect[] =>
  streetOf(plan(), b)
    .tags.filter((t) => t.part === p)
    .map((t) => t.box)
const cross = (g: Stand, b: Bill, parts: readonly PartId[]): void => {
  for (const p of parts) g.press(NAME.button(b, p, off(g)))
}
const art = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
const inks = (g: Stand): string[] =>
  [...(g.root.getElementById('art')?.querySelectorAll('text') ?? [])].map((t) => t.textContent)

describe('crossing off (FP-03)', () => {
  it('by a tap on the paper or on a tag in the scene, and again to bring it back', () => {
    const b = first(1)
    const g = at(b)
    g.tap(mid(chipOf(b, 'glass')))
    expect(off(g)).toEqual(['glass'])
    expect(g.labels()).toContain('glass, 25 dollars at each of 3 windows, crossed off')
    g.tap(mid(chipOf(b, 'glass')))
    expect(off(g)).toEqual([])
    const tags = tagsOf(b, 'labor')
    expect(tags).toHaveLength(3)
    for (const t of tags) {
      g.tap(mid(t))
      expect(off(g)).toEqual(['labor'])
      g.tap(mid(t))
      expect(off(g)).toEqual([])
    }
    // Another one takes its place.
    g.tap(mid(chipOf(b, 'visit')))
    g.tap(mid(chipOf(b, 'labor')))
    expect(off(g)).toEqual(['labor'])
    expect(g.key(LABEL.submit).node.disabled).toBe(false)
  })
  it('leaves the price in front of the stroke, in full, so that it can still be read', () => {
    for (const [level, part] of [
      [1, 'glass'],
      [5, 'late fee'],
    ] as const) {
      const b = first(level)
      const g = at(b)
      cross(g, b, [part])
      run(1)
      const drawn = [...(g.root.getElementById('art')?.querySelectorAll('text, path') ?? [])]
      const strokes = drawn.filter((n) => n.getAttribute('stroke') === '#d23b2f')
      // One on the paper, and one at every place it is charged.
      expect(strokes).toHaveLength(1 + tagsOf(b, part).length)
      for (const s of strokes) {
        const next = drawn.slice(drawn.indexOf(s) + 1).filter((n) => n.tagName === 'text')
        const price = next.find((n) => /\d/.test(n.textContent))
        expect(price?.textContent).toMatch(level === 1 ? /^\$?25$/ : /^(× )?1\.\d$/)
        expect(price?.getAttribute('fill')).not.toBe('#fff')
        expect(price?.closest('g[opacity]')).toBeNull()
      }
      g.game.stop()
    }
  })
  it('by a stroke of the pen across it, from either side, in either place', () => {
    const b = first(1)
    const g = at(b)
    const c = chipOf(b, 'visit')
    g.drag([c.x - 6, c.y + c.h], [c.x + c.w + 10, c.y - 4])
    expect(off(g)).toEqual(['visit'])
    g.drag([c.x + c.w + 12, c.y + 6], [c.x - 4, c.y + c.h - 4])
    expect(off(g)).toEqual([])
    const [t] = tagsOf(b, 'glass')
    if (!t) throw new Error('no tag')
    g.drag([t.x - 4, t.y + t.h - 4], [t.x + t.w + 4, t.y + 4])
    expect(off(g)).toEqual(['glass'])
    // A stroke over nothing does nothing.
    const { paper } = plan()
    g.drag([paper.x + 20, paper.y + paper.h - 12], [paper.x + 80, paper.y + paper.h - 10])
    expect(off(g)).toEqual(['glass'])
  })
  it('shows the pen, and lights what it would cross off in both places, while the finger is down', () => {
    const b = first(1)
    const g = at(b)
    const still = art(g)
    const c = chipOf(b, 'labor')
    g.send('down', [c.x - 8, c.y + c.h])
    g.send('move', [c.x + c.w, c.y])
    run(0.1)
    // The chip and its three tags have gold behind them.
    expect(art(g).split('fill="#f4c75e"').length - still.split('fill="#f4c75e"').length).toBe(4)
    expect(off(g)).toEqual([])
    g.send('cancel', [c.x + c.w, c.y])
    run(0.4)
    expect(off(g)).toEqual([])
    expect(art(g)).toBe(still)
  })
  it('a second finger changes nothing', () => {
    const b = first(1)
    const g = at(b)
    g.send('down', mid(chipOf(b, 'glass')))
    g.send('down', mid(chipOf(b, 'visit')), 'art', { pointerId: 2, isPrimary: false })
    g.send('up', mid(chipOf(b, 'visit')), 'art', { pointerId: 2, isPrimary: false })
    expect(off(g)).toEqual([])
    g.send('up', mid(chipOf(b, 'glass')))
    expect(off(g)).toEqual(['glass'])
  })
  it('FP-04: the number of windows is no button, and a tap on it does nothing', () => {
    const b = first(1)
    const g = at(b)
    const three = sheetOf(plan(), b).set.find((s) => s.token.kind === 'number')
    if (!three) throw new Error('no number')
    g.tap([three.x + three.w / 2, three.y])
    expect(off(g)).toEqual([])
    expect(g.labels().filter((l) => l.endsWith('on the bill'))).toHaveLength(3)
  })
  it('two parts at level 2, and the first comes back for a third', () => {
    const b = first(2)
    const g = at(b)
    g.tap(mid(chipOf(b, 'visit')))
    expect(g.key(LABEL.submit).node.disabled).toBe(true)
    g.tap(mid(chipOf(b, 'labor')))
    expect(g.key(LABEL.submit).node.disabled).toBe(false)
    g.tap(mid(chipOf(b, 'small paint')))
    expect(off(g)).toEqual(['labor', 'small paint'])
  })
  it('FP-24: the repair strikes its late fee too, on the paper, in the scene and to be heard', () => {
    const b = first(5)
    const g = at(b)
    g.press(NAME.button(b, 'repair', []))
    run(1)
    expect(g.labels().filter((l) => l.endsWith('crossed off'))).toHaveLength(2)
    // A red line across the two on the paper and across their two tags.
    expect(art(g).split('stroke="#d23b2f"').length - 1).toBe(4)
    g.press(NAME.button(b, 'late fee', ['repair']))
    expect(off(g)).toEqual(['late fee'])
  })
  it('every part is a key of its own, in the order of the paper (FP-41)', () => {
    for (const level of LEVELS) {
      const b = first(level)
      const g = at(b)
      const mine = g.labels().filter((l) => l.endsWith('on the bill'))
      expect(mine).toEqual(partsOf(b).map((p) => NAME.button(b, p, [])))
      g.game.stop()
    }
  })
  it('takes a tap on every chip in every window', () => {
    for (const window of Object.values(WINDOWS))
      for (const level of LEVELS) {
        const b = first(level)
        for (const p of partsOf(b)) {
          const g = at(b, { window })
          const c = g.key(NAME.button(b, p, []))
          g.tap(c.middle)
          expect(off(g), `${window.join('x')} ${p}`).toEqual([p])
          g.game.stop()
        }
      }
  })
})

describe('the result (§3)', () => {
  const play = (b: Bill, parts: readonly PartId[], more: Open = {}): Stand => {
    const g = at(b, more)
    cross(g, b, parts)
    g.press(LABEL.submit)
    run(12)
    return g
  }
  it('adds itself up in two and a half to six seconds, whatever the round', () => {
    for (const level of LEVELS)
      for (const b of [first(level), ...ROUNDS.pool(level).slice(-3)]) {
        const g = at(b)
        cross(g, b, answerOf(b))
        g.press(LABEL.submit)
        let t = 0
        while (g.line() === '' && t < 12) {
          run(0.1)
          t += 0.1
        }
        expect(t, b.id).toBeGreaterThan(2.4)
        expect(t, b.id).toBeLessThan(6.1)
        g.game.stop()
      }
  })
  it('right: the goal turns gold, the windows are mended, and why is written', () => {
    const g = play(first(1), ['labor'])
    expect(g.line()).toBe(RESULT.each)
    expect(inks(g)).toEqual(expect.arrayContaining(['the new bill', '3 × 12 = 36 off', '$115']))
    expect(inks(g)).not.toContain('goal')
    expect(g.played).toEqual(
      expect.arrayContaining(['chalk', 'flap', 'slide', 'tick', 'bell', 'shine', 'write']),
    )
    // One tick for each amount: the visit, and the glass at three windows (FP-42).
    expect(g.played.filter((s) => s === 'tick')).toHaveLength(4)
  })
  it('a miss: what it came to, the goal beside it, and by how much it is off', () => {
    const much = play(first(1), ['visit'])
    expect(much.line()).toBe(RESULT.tooMuch)
    expect(inks(much)).toEqual(expect.arrayContaining(['111', '115', '$4 under', '40 off']))
    expect(much.played).toContain('thump')
    expect(much.played).not.toContain('shine')
    const little = play(first(4), ['tax'])
    expect(little.line()).toBe(RESULT.tooLittle)
    expect(inks(little)).toEqual(expect.arrayContaining(['150', '126', '$24 over']))
  })
  it('FP-22: three houses, and how much less each of them pays', () => {
    const b = first(3)
    const g = play(b, ['labor'])
    expect(g.line()).toBe(RESULT.grows)
    expect(inks(g)).toEqual(
      expect.arrayContaining([
        ...['2 windows', '5 windows', '9 windows', '$30 less', '$75 less', '$135 less'],
        ...['$15 less for each window', '$15 less, any n'],
      ]),
    )
    const ok = play(b, ['cleanup'])
    expect(ok.line()).toBe(RESULT.everyHouse)
    expect(inks(ok).filter((t) => t === '$15 less')).toHaveLength(3)
  })
  it('says and shows of every way to cut what it comes to', () => {
    for (const level of LEVELS) {
      const b = first(level)
      for (const way of waysOf(b)) {
        const g = at(b, { calm: true })
        cross(g, b, way)
        g.press(LABEL.submit)
        run(8)
        const it = outcomeOf(b, way)
        expect(g.line()).toBe(words.lineFor(b, { round: b.id, off: way }))
        expect(inks(g), way.join()).toContain(it.came)
        expect(inks(g), way.join()).toContain(it.goal)
        expect(g.said()).toContain(words.cameTo(b, { round: b.id, off: way }))
        expect(art(g)).not.toMatch(/NaN|undefined|Infinity/)
        g.game.stop()
      }
    }
  })
  it('hurried or not, ends the same', () => {
    for (const level of LEVELS) {
      const b = first(level)
      const slow = play(b, answerOf(b))
      const fast = at(b)
      cross(fast, b, answerOf(b))
      fast.press(LABEL.submit)
      run(0.7)
      fast.tap([400, 200])
      run(1)
      expect(art(fast)).toBe(art(slow))
      slow.game.stop()
      fast.game.stop()
    }
  })
  it('HS-12: Again after a miss has the bill as it was left, and after a right one afresh', () => {
    const b = first(2)
    const wrong = waysOf(b).find((w) => judge(b, w) !== 'right') ?? []
    const g = play(b, wrong)
    g.press(LABEL.again)
    expect(off(g)).toEqual(wrong)
    expect(g.key(LABEL.submit).node.disabled).toBe(false)
    const h = play(b, answerOf(b))
    h.press(LABEL.again)
    expect(off(h)).toEqual([])
  })
  it('nothing can be crossed off while it plays out, or after', () => {
    const b = first(1)
    const g = at(b)
    cross(g, b, ['labor'])
    g.press(LABEL.submit)
    run(12)
    g.tap(mid(chipOf(b, 'visit')))
    g.press(NAME.button(b, 'visit', ['labor']))
    expect(inks(g)).toContain('3 × 12 = 36 off')
    expect(g.labels()).toContain(NAME.button(b, 'visit', ['labor']))
  })
})

it('is still when nobody touches it', () => {
  const g = at(first(1))
  run(0.5)
  const was = art(g)
  run(2)
  expect(art(g)).toBe(was)
})

keepsTheRules(
  'fine-print',
  FINE_PRINT,
  words,
  (g) => {
    for (let i = 0; i < 2 && g.key(LABEL.submit).node.disabled; i++) g.press(/on the bill$/)
  },
  { world: 9, cast: People9.CAST, board: true, openings: { 2: words.SECOND.two } },
)
