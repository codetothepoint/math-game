// specs/stalls/w09-fine-print.md: Fine Print as it is played.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { People9 } from '../../src/places/world-09/people.js'
import {
  answerOf,
  judge,
  outcomeOf,
  partsOf,
  staysOf,
  total,
  waysOf,
} from '../../src/stalls/fine-print/bill.ts'
import { barsOf } from '../../src/stalls/fine-print/draw.ts'
import { planOf, streetOf } from '../../src/stalls/fine-print/plan.ts'
import { ROUNDS, type Bill, type ExtraId, type PartId } from '../../src/stalls/fine-print/rounds.ts'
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
const off = (g: Stand): readonly ExtraId[] => g.work<Work>()?.off ?? []
/** The window these are played in is as big as the drawing: one unit is a dp. */
const plan = ([w, h]: Size = WINDOWS.wide) =>
  planOf({ left: 0, top: 0, right: w, bottom: h, dp: 1, tall: h > w, safe: NONE }, shapeOf(w, h))
const mid = (r: Rect): readonly [number, number] => [r.x + r.w / 2, r.y + r.h / 2]
const chipOf = (b: Bill, p: ExtraId): Rect => {
  const c = sheetOf(plan(), b).chips.find((q) => q.part === p)
  if (!c) throw new Error(`no chip for ${p}`)
  return c.box
}
const tagsOf = (b: Bill, p: PartId): Rect[] =>
  streetOf(plan(), b)
    .tags.filter((t) => t.part === p)
    .map((t) => t.box)
const cross = (g: Stand, b: Bill, parts: readonly ExtraId[]): void => {
  for (const p of parts) g.press(NAME.button(b, p, off(g)))
}
const art = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
const inks = (g: Stand): string[] =>
  [...(g.root.getElementById('art')?.querySelectorAll('text') ?? [])].map((t) => t.textContent)

describe('crossing off (FP-03)', () => {
  it('by a tap on the paper or on a tag in the scene, and again to bring it back', () => {
    const b = first(1)
    const g = at(b)
    g.tap(mid(chipOf(b, 'UV filter')))
    expect(off(g)).toEqual(['UV filter'])
    expect(g.labels()).toContain('UV filter, 35 dollars at each of 3 windows, crossed off')
    g.tap(mid(chipOf(b, 'UV filter')))
    expect(off(g)).toEqual([])
    const tags = tagsOf(b, 'screen')
    expect(tags).toHaveLength(3)
    for (const t of tags) {
      g.tap(mid(t))
      expect(off(g)).toEqual(['screen'])
      g.tap(mid(t))
      expect(off(g)).toEqual([])
    }
    // Another one takes its place.
    g.tap(mid(chipOf(b, 'haul-away')))
    g.tap(mid(chipOf(b, 'screen')))
    expect(off(g)).toEqual(['screen'])
    expect(g.key(LABEL.submit).node.disabled).toBe(false)
  })
  it('leaves the price in front of the stroke, in full, so that it can still be read', () => {
    for (const [level, part] of [
      [1, 'UV filter'],
      [5, 'pay later'],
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
        const price = next.find((n) => /^[^a-z]*\d/.test(n.textContent))
        expect(price?.textContent).toMatch(level === 1 ? /^\$?35$/ : /^(× )?1\.\d$/)
        expect(price?.getAttribute('fill')).not.toBe('#fff')
        expect(price?.closest('g[opacity]')).toBeNull()
        // No red shows through over a decimal point, where it would be a second one.
        const paper = price?.closest('g')?.previousElementSibling
        if (level === 5) {
          expect(paper?.tagName.toLowerCase()).toBe('rect')
          const [x, y] = ['x', 'y'].map((a) => Number(price?.getAttribute(a)))
          const at = Number(paper?.getAttribute('x'))
          expect(at).toBeGreaterThan(x ?? NaN)
          expect(Number(paper?.getAttribute('y'))).toBeLessThan((y ?? NaN) - 8)
        }
      }
      g.game.stop()
    }
  })
  it('by a stroke of the pen across it, from either side, in either place', () => {
    const b = first(1)
    const g = at(b)
    const c = chipOf(b, 'haul-away')
    g.drag([c.x - 6, c.y + c.h], [c.x + c.w + 10, c.y - 4])
    expect(off(g)).toEqual(['haul-away'])
    g.drag([c.x + c.w + 12, c.y + 6], [c.x - 4, c.y + c.h - 4])
    expect(off(g)).toEqual([])
    const [t] = tagsOf(b, 'UV filter')
    if (!t) throw new Error('no tag')
    g.drag([t.x - 4, t.y + t.h - 4], [t.x + t.w + 4, t.y + 4])
    expect(off(g)).toEqual(['UV filter'])
    // A stroke over nothing does nothing.
    const { paper } = plan()
    g.drag([paper.x + 20, paper.y + paper.h - 12], [paper.x + 80, paper.y + paper.h - 10])
    expect(off(g)).toEqual(['UV filter'])
  })
  it('shows the pen, and lights what it would cross off in both places, while the finger is down', () => {
    const b = first(1)
    const g = at(b)
    const still = art(g)
    const c = chipOf(b, 'screen')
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
    g.send('down', mid(chipOf(b, 'UV filter')))
    g.send('down', mid(chipOf(b, 'haul-away')), 'art', { pointerId: 2, isPrimary: false })
    g.send('up', mid(chipOf(b, 'haul-away')), 'art', { pointerId: 2, isPrimary: false })
    expect(off(g)).toEqual([])
    g.send('up', mid(chipOf(b, 'UV filter')))
    expect(off(g)).toEqual(['UV filter'])
  })
  it('FP-04: what stays is no button: a tap or a stroke on it has a soft sound, says so, and does nothing', () => {
    const discount = ROUNDS.pool(4).find((x) => x.whole?.id === 'discount')
    if (!discount) throw new Error('no discount')
    for (const b of [...LEVELS.map(first), discount]) {
      const g = at(b)
      expect(g.labels().filter((l) => l.endsWith('on the bill'))).toHaveLength(partsOf(b).length)
      expect(g.labels().filter((l) => /glass and labor, \d|discount/i.test(l))).toEqual([])
      const { set, fixed } = sheetOf(plan(), b)
      expect(fixed.map((q) => q.part)).toEqual(staysOf(b))
      const boxes: [PartId, Rect][] = [
        ...fixed.map((q): [PartId, Rect] => [q.part, q.box]),
        ...staysOf(b).flatMap((p) => tagsOf(b, p).map((t): [PartId, Rect] => [p, t])),
      ]
      expect(boxes.length).toBeGreaterThan(fixed.length)
      for (const [p, r] of boxes) {
        const had = g.played.length
        g.tap(mid(r))
        g.drag([r.x + 1, r.y + r.h - 1], [r.x + r.w - 1, r.y + 1])
        expect(off(g)).toEqual([])
        expect(g.said().trim()).toBe(NAME.stays(b, p as 'discount'))
        expect(g.played.slice(had).filter((x) => x !== 'lift')).toEqual(['hover', 'hover'])
      }
      // The number of windows or years hasn't even that.
      const had = g.played.length
      const many = set.find((q) => q.token.kind === 'number' && q.token.stays === null)
      if (!many) throw new Error('no number')
      g.tap([many.x + many.w / 2, many.y])
      expect([off(g), g.played.length]).toEqual([[], had])
      g.game.stop()
    }
  })
  it('two extras at level 2, and the first comes back for a third', () => {
    const b = first(2)
    const g = at(b)
    g.tap(mid(chipOf(b, 'cleanup')))
    expect(g.key(LABEL.submit).node.disabled).toBe(true)
    g.tap(mid(chipOf(b, 'screen')))
    expect(g.key(LABEL.submit).node.disabled).toBe(false)
    g.tap(mid(chipOf(b, 'small tint')))
    expect(off(g)).toEqual(['screen', 'small tint'])
  })
  it('FP-24: paying now leaves the glass and labor, on the paper and in the scene', () => {
    const b = first(5)
    const g = at(b)
    g.press(NAME.button(b, 'pay later', []))
    run(1)
    expect(g.labels().filter((l) => l.endsWith('crossed off'))).toHaveLength(1)
    // A red line across it on the paper and across its tag.
    expect(art(g).split('stroke="#d23b2f"').length - 1).toBe(2)
  })
  it('every extra is a key of its own, in the order of the paper (FP-41)', () => {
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
  const play = (b: Bill, parts: readonly ExtraId[], more: Open = {}): Stand => {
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
  }, 60_000)
  it('right: the goal turns gold, the windows are mended, and why is written', () => {
    const g = play(first(1), ['screen'])
    expect(g.line()).toBe(RESULT.each)
    expect(inks(g)).toEqual(expect.arrayContaining(['the new bill', '3 × 20 = 60 off', '$595']))
    // What is needed is there in gold, and "goal" is only on the strip's flag.
    expect(inks(g).filter((t) => t === 'goal')).toHaveLength(1)
    expect(g.played).toEqual(
      expect.arrayContaining(['chalk', 'flap', 'slide', 'tick', 'bell', 'shine', 'write']),
    )
    // One tick for each amount: glass and labor, haul-away, and the UV filter at three windows (FP-42).
    expect(g.played.filter((s) => s === 'tick')).toHaveLength(5)
  })
  it('a miss: what it came to, the goal beside it, and by how much it is off', () => {
    const much = play(first(1), ['UV filter'])
    expect(much.line()).toBe(RESULT.tooMuch)
    expect(inks(much)).toEqual(
      expect.arrayContaining(['550', '595', '$45 under', '3 × 35 = 105 off']),
    )
    expect(much.played).toContain('thump')
    expect(much.played).not.toContain('shine')
    const little = play(first(1), ['haul-away'])
    expect(little.line()).toBe(RESULT.tooLittle)
    expect(inks(little)).toEqual(expect.arrayContaining(['615', '595', '$20 over', '40 off']))
  })
  it('the bar of glass and labor is cut short, and all else on the strip is to one scale', () => {
    for (const level of [1, 2, 4, 5] as const)
      for (const b of [first(level), ...ROUNDS.pool(level).slice(-4)])
        for (const way of waysOf(b).slice(0, 4)) {
          const it = outcomeOf(b, way)
          const times = it.steps.some((s) => s.place === 'whole') ? (b.whole?.tenths ?? 10) / 10 : 1
          const { bars, flag, cut, unit, room } = barsOf(plan().strip, {
            ...{ steps: it.steps, times, at: it.steps.length },
            goal: b.ask.kind === 'total' ? b.ask.to : 0,
          })
          const adds = it.steps.filter((s) => s.place !== 'whole').map((s) => s.adds * times)
          expect(it.steps[0]?.part).toBe('glass and labor')
          expect(bars).toHaveLength(adds.length)
          bars.forEach((w, i) => {
            expect(w.w, b.id).toBeCloseTo(((adds[i] ?? 0) - (i === 0 ? cut : 0)) * unit, 6)
          })
          // Much of it is left out, some of it is still there, and nothing of the others is.
          expect(cut).toBeGreaterThan(0.4 * (adds[0] ?? 0))
          expect(bars[0]?.w).toBeGreaterThan(20)
          const last = bars.at(-1)
          const now = total(b, way)
          const goal = b.ask.kind === 'total' ? b.ask.to : 0
          expect((last?.x ?? 0) + (last?.w ?? 0) - flag).toBeCloseTo((now - goal) * unit, 6)
          for (const r of bars) {
            expect(r.x).toBeGreaterThanOrEqual(room.x - 1e-6)
            expect(r.x + r.w).toBeLessThanOrEqual(room.x + room.w + 1e-6)
          }
        }
  })
  it('FP-22: three houses, and how much less each of them pays', () => {
    const b = first(3)
    const g = play(b, ['screen'])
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
    cross(g, b, ['screen'])
    g.press(LABEL.submit)
    run(12)
    g.tap(mid(chipOf(b, 'haul-away')))
    g.press(NAME.button(b, 'haul-away', ['screen']))
    expect(inks(g)).toContain('3 × 20 = 60 off')
    expect(g.labels()).toContain(NAME.button(b, 'haul-away', ['screen']))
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
