// specs/stalls/w09-seed-bank.md §2 to §6: the Seed Bank as it is played.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { People9 } from '../../src/places/world-09/people.js'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import * as part from '../../src/stalls/seed-bank/open.ts'
import { labelOf } from '../../src/stalls/seed-bank/paper.ts'
import { LEAF } from '../../src/stalls/seed-bank/plants.ts'
import { benchOf, middle, planOf } from '../../src/stalls/seed-bank/plan.ts'
import { ROUNDS, type Fix, type Seed } from '../../src/stalls/seed-bank/rounds.ts'
import { SEED_BANK } from '../../src/stalls/seed-bank/view.ts'
import * as words from '../../src/stalls/seed-bank/words.ts'
import type { FixWork, GrowWork } from '../../src/stalls/seed-bank/work.ts'
import { viewOf, type Size } from '../culture-stand.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { kept, open, run, setUpHollow, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)
const { RESULT } = words

const FIRST = /^First number/
const SECOND = /^Second number/
const BED = 'Planted at the start'
/** By keys alone: something planted and a card, or a number on the label. */
const play = (g: Stand): void => {
  if (g.labels().includes(BED)) {
    g.press(BED)
    g.press(/^(Each|The whole|Mice)/)
  } else {
    g.press(FIRST)
    g.press('One more')
  }
}
keepsTheRules('seed-bank', SEED_BANK, words, play, {
  world: 9,
  cast: People9.CAST,
  board: true,
})

const first = (level: Level): Seed => {
  const r = ROUNDS.pool(level).find((s) => s.id === ROUNDS.fixed[level])
  if (!r) throw new Error('no first round')
  return r
}
const start = (level: Level, work: object | null = null, window: Size = WINDOWS.wide): Stand =>
  open(part, { window, kept: kept(level, ROUNDS.fixed[level], { work }) })
const grow = (n: number, card: number | null = null): GrowWork => ({ kind: 'grow', start: n, card })
/** Where things are, in the window's own pixels. */
function spots(level: Level, window: Size = WINDOWS.wide) {
  const view = viewOf(window)
  const p = planOf(view, shapeOf(...window))
  const px = (r: Rect): [number, number] => {
    const m = middle(r)
    return [m.x / view.dp, m.y / view.dp]
  }
  const r = first(level)
  const b = benchOf(p, r.kind === 'grow' ? r.bed : 'holes')
  return {
    hole: (n: number) => px(b.holes[n - 1] as Rect),
    card: (i: number) => px(b.cards[i] as Rect),
    bag: (i: number) => px((b.bags[i] as { at: Rect }).at),
    soil: px(b.soil),
    /** Left of the bed's first hole, and out of it. */
    off: [(b.soil.x - 8) / view.dp, middle(b.soil).y / view.dp] as [number, number],
    paper: px(p.paper),
    label: () => {
      const l = labelOf(p, r as Fix)
      return {
        start: px(l.numbers.start),
        by: px(l.numbers.by),
        less: px(l.less),
        more: px(l.more),
      }
    },
  }
}
const settle = (g: Stand): void => {
  g.press('Submit')
  run(0.7)
  g.tap([400, 200])
  run(0.1)
}
const text = (g: Stand): string =>
  [...(g.root.getElementById('art')?.querySelectorAll('text') ?? [])]
    .map((t) => t.textContent)
    .join('|')
const submit = (g: Stand): boolean => !g.key('Submit').node.disabled
const key = (g: Stand, name: string | RegExp, k: string): void => {
  g.key(name).node.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }))
  run(0.04)
}

describe('planting (SB-02)', () => {
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`a tap plants up to a hole and takes the last one out, and a slide goes along, in a ${shape} window`, () => {
      const g = start(1, null, window)
      const s = spots(1, window)
      g.tap(s.hole(3))
      expect(g.work<GrowWork>()).toEqual(grow(3))
      g.tap(s.hole(6))
      expect(g.work<GrowWork>()?.start).toBe(6)
      g.tap(s.hole(6))
      expect(g.work<GrowWork>()?.start).toBe(5)
      g.tap(s.hole(2)) // back to two: a change of mind
      expect(g.work<GrowWork>()?.start).toBe(2)
      g.drag(s.hole(2), s.hole(4))
      expect(g.work<GrowWork>()?.start).toBe(4)
      // Out over its left end there is nothing in it, and it is no loss.
      g.drag(s.hole(4), s.off)
      expect(g.work<GrowWork>()?.start).toBe(0)
      expect(g.played).toContain('dig')
      expect(g.played).toContain('back')
      expect(submit(g)).toBe(false)
    })

  it('a finger that is taken away, or a round that rests, leaves the bed as it was', () => {
    const g = start(1, grow(2))
    const s = spots(1)
    g.send('down', s.hole(2))
    g.send('move', s.hole(7))
    run(0.1)
    expect(g.work<GrowWork>()?.start).toBe(7)
    g.send('cancel', s.hole(7))
    run(0.1)
    expect(g.work<GrowWork>()?.start).toBe(2)
    g.send('up', s.hole(7))
    expect(g.work<GrowWork>()?.start).toBe(2)
  })

  it('a second finger changes nothing', () => {
    const g = start(1, grow(2))
    const s = spots(1)
    g.send('down', s.card(1))
    g.send('down', s.hole(7), 'art', { pointerId: 2, isPrimary: false })
    g.send('up', s.hole(7), 'art', { pointerId: 2, isPrimary: false })
    g.send('up', s.card(1))
    run(0.1)
    expect(g.work<GrowWork>()).toEqual(grow(2, 1))
  })

  it('SB-24: from the bags, ten or one, in and out, by a tap or carried to the bed', () => {
    const g = start(4)
    const s = spots(4)
    expect(g.key('Take out one bean').node.disabled).toBe(true)
    for (let i = 0; i < 5; i++) g.tap(s.bag(0))
    g.tap(s.bag(1))
    expect(g.work<GrowWork>()?.start).toBe(51)
    g.tap(s.bag(3))
    g.tap(s.bag(2))
    expect(g.work<GrowWork>()?.start).toBe(40)
    g.drag(s.bag(0), s.soil)
    expect(g.work<GrowWork>()?.start).toBe(50)
    expect(g.played).toContain('pour')
    // Let go over nothing, it goes back with all that is in it.
    g.drag(s.bag(0), s.paper)
    expect(g.work<GrowWork>()?.start).toBe(50)
    // Taking out can't be carried anywhere: where the finger lifts, it is back.
    g.drag(s.bag(2), s.paper)
    expect(g.work<GrowWork>()?.start).toBe(50)
    // A tap on the earth itself does nothing.
    g.tap(s.soil)
    expect(g.work<GrowWork>()?.start).toBe(50)
    // A hundred is all there is room for.
    for (let i = 0; i < 9; i++) g.tap(s.bag(0))
    expect(g.work<GrowWork>()?.start).toBe(100)
    expect(g.key('Plant one bean').node.disabled).toBe(true)
  })
})

describe('what happens every season (SB-03, SB-04)', () => {
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`a tap picks a card, and so does carrying it to the patch, in a ${shape} window`, () => {
      const g = start(1, grow(3), window)
      const s = spots(1, window)
      expect(submit(g)).toBe(false)
      g.tap(s.card(2))
      expect(g.work<GrowWork>()).toEqual(grow(3, 2))
      expect(submit(g)).toBe(true)
      g.drag(s.card(0), s.paper)
      expect(g.work<GrowWork>()?.card).toBe(0)
      // A small slip of the finger is still a tap.
      const [x, y] = s.card(3)
      g.drag([x, y], [x + 14, y + 4])
      expect(g.work<GrowWork>()?.card).toBe(3)
      // Let go over nothing it goes back, and what was picked stays picked.
      g.drag(s.card(1), s.hole(1))
      expect(g.work<GrowWork>()?.card).toBe(3)
      run(1)
      expect(g.key('Each plant turns into 2').node.getAttribute('aria-pressed')).toBe('false')
      expect(g.key('The whole patch gets 3 more').node.getAttribute('aria-pressed')).toBe('true')
    })

  it('a card in hand is over the finger and on the window, and the patch is lit', () => {
    for (const window of Object.values(WINDOWS)) {
      const g = start(1, grow(3), window)
      const s = spots(1, window)
      const glow = (): number =>
        g.root.querySelectorAll('#art rect[stroke-dasharray="10 8"]').length
      expect(glow()).toBe(0)
      g.send('down', s.card(1))
      for (const at of [
        [2, 2],
        [window[0] - 2, 2],
        [window[0] - 2, window[1] - 2],
        s.paper,
      ] as const) {
        g.send('move', at)
        run(0.06)
        expect(glow()).toBe(1)
        const held = [...g.root.querySelectorAll('#art > g')].at(-1)?.firstElementChild
        const [cx = NaN, cy = NaN] = (
          /translate\(([-\d.]+) ([-\d.]+)/.exec(held?.getAttribute('transform') ?? '') ?? []
        )
          .slice(1)
          .map(Number)
        const { dp } = viewOf(window)
        expect(cx / dp).toBeGreaterThan(30)
        expect(cx / dp).toBeLessThan(window[0] - 30)
        expect(cy / dp).toBeGreaterThan(20)
        expect(cy / dp).toBeLessThan(window[1] - 20)
      }
      g.send('cancel', s.paper)
      run(1)
      expect(glow()).toBe(0)
      expect(g.work<GrowWork>()).toEqual(grow(3))
      g.game.stop()
    }
  })

  it('SB-05: the goal is on the banner and over the patch from the first second, in every window', () => {
    for (const window of Object.values(WINDOWS))
      for (const level of [1, 2, 3, 4] as const) {
        const g = start(level, null, window)
        const r = first(level)
        const banner = [...(g.root.getElementById('goal')?.querySelectorAll('text') ?? [])]
        for (const all of [banner.map((t) => t.textContent), text(g).split('|')]) {
          expect(all.filter((t) => t === 'goal')).toHaveLength(1)
          expect(all.join('')).toContain('seasons')
        }
        if (r.kind === 'grow') expect(g.said()).toContain(words.told(r))
        g.game.stop()
      }
  })

  it('SB-04: the beds to come stay empty until Submit, and say nothing of what is right', () => {
    const g = start(1, grow(3, 2))
    expect(text(g)).not.toMatch(/\b(5|6|7|9|12|24)\b/)
    g.press('Submit')
    run(7)
    for (const n of [3, 5, 7, 9, 6, 12, 24]) expect(text(g).split('|')).toContain(String(n))
  })
})

describe('the label (SB-25)', () => {
  const fix = (n: number, by: number, picked: 'start' | 'by' | null = null): FixWork => ({
    kind: 'fix',
    start: n,
    by,
    picked,
  })
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`a tap picks a number and the arrows change it, or a drag does, in a ${shape} window`, () => {
      const g = start(5, null, window)
      const l = spots(5, window).label()
      g.tap(l.more) // no number yet: nothing to change
      expect(g.work<FixWork>()).toEqual(fix(4, 2))
      expect(submit(g)).toBe(false)
      g.tap(l.by)
      expect(submit(g)).toBe(false)
      g.tap(l.more)
      expect(g.work<FixWork>()).toEqual(fix(4, 3, 'by'))
      expect(submit(g)).toBe(true)
      g.tap(l.less) // as it was printed: there is nothing to submit
      expect(submit(g)).toBe(false)
      g.tap(l.start)
      g.tap(l.less)
      expect(g.work<FixWork>()).toEqual(fix(3, 2, 'start'))
      // Up is more. It ends at nine, and at one.
      const [x, y] = l.by
      g.drag([x, y], [x, y - 60])
      expect(g.work<FixWork>()?.by).toBeGreaterThan(2)
      expect(g.work<FixWork>()?.picked).toBe('by')
      g.drag([x, y], [x, y - 600])
      expect(g.work<FixWork>()?.by).toBe(9)
      expect(g.key('One more').node.disabled).toBe(true)
      g.drag([x, y], [x, y + 600])
      expect(g.work<FixWork>()?.by).toBe(1)
      // Taken away in the middle it is what it was.
      g.send('down', [x, y])
      g.send('move', [x, y - 200])
      g.send('cancel', [x, y - 200])
      run(0.1)
      expect(g.work<FixWork>()?.by).toBe(1)
    })

  it('what was printed stands crossed out by what is there now', () => {
    const g = start(5, fix(4, 3, 'by'))
    expect(
      text(g)
        .split('|')
        .filter((t) => t === '2'),
    ).toHaveLength(1)
    const as = start(5)
    expect(
      text(as)
        .split('|')
        .filter((t) => t === '2'),
    ).toHaveLength(1) // only the number itself
    expect(text(as)).toContain('Tap a number')
  })

  it('while the first bed is under straw all plants are one green, and nothing tells which came from it', () => {
    const greens = (g: Stand): number =>
      new Set(
        [...g.root.querySelectorAll('#art path')]
          .map((n) => n.getAttribute('fill') ?? '')
          .filter((f) => ([...LEAF.old, ...LEAF.young] as string[]).includes(f)),
      ).size
    const covered = ROUNDS.pool(5).filter((s): s is Fix => s.kind === 'fix' && s.covered)
    expect(covered.length).toBeGreaterThan(90)
    for (const r of covered.filter((_, i) => i % 6 === 0)) {
      const g = open(part, { window: WINDOWS.wide, kept: kept(5, r.id) })
      expect(greens(g), r.id).toBe(1)
      g.press(FIRST)
      g.press('One less')
      settle(g)
      expect(greens(g), r.id).toBe(2)
      g.game.stop()
    }
  })

  it('a miss lights the first season that isn’t alike, and no number on the label', () => {
    const lit = (g: Stand): Element[] => [
      ...g.root.querySelectorAll('#art rect[stroke-dasharray="9 7"]'),
    ]
    const at = (work: object): number => {
      const g = start(5, work)
      settle(g)
      expect(lit(g)).toHaveLength(1)
      expect(g.root.querySelectorAll('#art rect[stroke-dasharray="7 5"]')).toHaveLength(0)
      const y = Number(lit(g)[0]?.getAttribute('y'))
      g.game.stop()
      return y
    }
    // Another start is off from the start on, and another number from the first season on.
    expect(at(fix(5, 2, 'start'))).toBeLessThan(at(fix(4, 4, 'by')))
    const right = start(5, fix(4, 3, 'by'))
    settle(right)
    expect(lit(right)).toHaveLength(0)
  })

  it('the first bed under straw is only seen, and only said, once the round is over', () => {
    const r = ROUNDS.pool(5).find((s) => s.kind === 'fix' && s.covered) as Fix
    const g = open(part, { window: WINDOWS.wide, kept: kept(5, r.id) })
    expect(text(g).split('|')).toContain('?')
    expect(g.said()).toContain('under straw')
    g.press(FIRST)
    g.press('One more')
    settle(g)
    expect(text(g).split('|')).not.toContain('?')
  })
})

describe('what comes of it (§3)', () => {
  const RIGHT: Record<Level, object> = {
    1: grow(3, 0),
    2: grow(2, 3),
    3: grow(3, 2),
    4: grow(50, 1),
    5: { kind: 'fix', start: 4, by: 3, picked: 'by' },
  }
  for (const level of LEVELS)
    it(`level ${String(level)}: right is gold, with the sum written out, and Again starts afresh`, () => {
      const g = start(level, RIGHT[level])
      g.press('Submit')
      run(7)
      expect(g.line()).toBe(level === 5 ? RESULT.labelRight : RESULT.right)
      const total = { 1: '24', 2: '11', 3: '24', 4: '32', 5: '36' }[level]
      // Gold in the last bed and on the paper.
      const gold = [...g.root.querySelectorAll('#art text')].filter(
        (t) =>
          t.textContent === total && t.previousElementSibling?.getAttribute('fill') === '#f4c75e',
      )
      expect(gold.length).toBeGreaterThanOrEqual(2)
      expect(text(g)).not.toContain('you need')
      expect(text(g).split('|')).not.toContain('goal')
      // SB-06: and so is the rule.
      const rules = [...g.root.querySelectorAll('#art rect')].filter(
        (b) =>
          b.getAttribute('fill') === '#f4c75e' && b.nextElementSibling?.textContent === 'plants =',
      )
      expect(rules).toHaveLength(level === 5 ? 0 : 1)
      expect(new Set(g.played).size).toBeGreaterThanOrEqual(5)
      expect(g.played).toContain('bell')
      g.press('Again')
      expect(submit(g)).toBe(false)
    })

  const MISS: readonly [Level, object, string][] = [
    [1, grow(4, 0), RESULT.start],
    [1, grow(3, 1), RESULT.seasons],
    [1, grow(5, 3), RESULT.both],
    [2, grow(3, 1), RESULT.both],
    [2, grow(2, 0), RESULT.seasons],
    [3, grow(3, 1), RESULT.old],
    [3, grow(3, 3), RESULT.seasons],
    [4, grow(37, 1), RESULT.start],
    [4, grow(50, 0), RESULT.seasons],
    [4, grow(5, 3), RESULT.both],
    [5, { kind: 'fix', start: 5, by: 2, picked: 'start' }, RESULT.labelOff],
  ]
  it('a miss shows both rows and by how much it is off, says the reason, and never which is right', () => {
    for (const [level, work, line] of MISS) {
      const g = start(level, work)
      g.press('Submit')
      run(7)
      expect(g.line(), JSON.stringify(work)).toBe(line)
      const r = first(level)
      const all = text(g).split('|')
      const counts = r.kind === 'grow' ? words.cameTo(r, work as GrowWork) : ''
      for (const n of counts.match(/\d+/g) ?? []) expect(all.join(' ')).toContain(n)
      expect(all).toContain('you need')
      // SB-06: the goal stays in dashes, over what the patch really follows.
      expect(all.filter((t) => t === 'goal')).toHaveLength(level === 5 ? 0 : 1)
      expect(all.filter((t) => t === 'yours')).toHaveLength(level === 5 ? 0 : 1)
      expect(g.played).toContain('thump')
      // Its place in the rule is lit, and no card is.
      expect(g.labels().filter((l) => /^(Each|Mice|The whole|One|First)/.test(l))).toEqual([])
      expect(g.said()).toContain(line)
      g.game.stop()
    }
  })

  it('SB-06: where the mice have had them all, no rule is written that isn’t true', () => {
    const g = start(4, grow(10, 0))
    settle(g)
    expect(text(g).split('|')).toContain('goal')
    expect(text(g).split('|')).not.toContain('yours')
    expect(g.said()).toContain('Your patch: 10, 0, 0. By the rule')
  })

  it('HS-12: Again after a miss has the work back, to put right', () => {
    for (const [level, work] of MISS) {
      const g = start(level, work)
      settle(g)
      g.press('Again')
      expect(g.work()).toEqual(work)
      expect(submit(g)).toBe(true)
      g.game.stop()
    }
    const g = start(1, grow(3, 2))
    settle(g)
    g.press('Again')
    g.press('Each plant turns into 2')
    settle(g)
    expect(g.line()).toBe(RESULT.right)
  })

  it('takes between two and a half and five and a half seconds, and still says it all when hurried', () => {
    for (const [level, work] of MISS.filter((_, i) => i % 4 === 1)) {
      const g = start(level, work)
      g.press('Submit')
      run(2.4)
      expect(g.line()).toBe('')
      run(3.2)
      expect(g.line()).not.toBe('')
      const end = text(g)
      const h = start(level, work)
      settle(h)
      expect(text(h)).toBe(end)
      g.game.stop()
      h.game.stop()
    }
  })

  it('with less motion no mouse runs about, and all of it is there', () => {
    const g = open(part, {
      window: WINDOWS.wide,
      calm: true,
      kept: kept(4, ROUNDS.fixed[4], { work: grow(50, 1) }),
    })
    g.press('Submit')
    run(1.6)
    expect(g.root.querySelectorAll('#art g[transform*="scale(-"]')).toHaveLength(0)
    run(5)
    expect(g.line()).toBe(RESULT.right)
  })

  it('SB-03: a card that is picked has no green tick, which would say that it is right', () => {
    const green = '#3f8a72'
    const g = start(1, grow(3, 1))
    expect(g.root.getElementById('art')?.innerHTML).not.toContain(green)
    expect(g.root.getElementById('art')?.innerHTML).toContain('stroke="#fff"')
    g.game.stop()
    // The two rows that are the same have it.
    const h = start(5, { kind: 'fix', start: 4, by: 3, picked: 'by' })
    settle(h)
    expect(h.root.getElementById('art')?.innerHTML).toContain(green)
  })

  it('SB-10: what is written is true, about or not', () => {
    const g = start(4, grow(37, 1))
    settle(g)
    expect(text(g)).toContain('about 24')
    // The wavy sign, and not the straight one.
    expect(text(g).split('|')).not.toContain('=')
    const h = start(1, grow(3, 2))
    settle(h)
    expect(text(h)).toContain('=')
  })
})

describe('by keys and by ear (SB-41)', () => {
  it('the bed is a slider', () => {
    const g = start(1)
    const { node } = g.key(BED)
    expect(node.getAttribute('role')).toBe('slider')
    expect(node.getAttribute('aria-valuetext')).toBe('nothing yet')
    for (const [k, n] of [
      ['ArrowRight', 1],
      ['ArrowUp', 2],
      ['PageUp', 4],
      ['ArrowLeft', 3],
      ['End', 8],
      ['ArrowRight', 8],
      ['Home', 0],
      ['ArrowDown', 0],
    ] as const) {
      key(g, BED, k)
      expect(node.getAttribute('aria-valuenow'), k).toBe(String(n))
    }
    key(g, BED, 'ArrowRight')
    expect(node.getAttribute('aria-valuetext')).toBe('1 bean')
    const h = start(4)
    for (const k of ['PageUp', 'PageUp', 'ArrowRight']) key(h, BED, k)
    expect(h.work<GrowWork>()?.start).toBe(21)
    expect(h.key(BED).node.getAttribute('aria-valuemax')).toBe('100')
  })

  it('the bed, the bags and then the cards, in the order they are read', () => {
    const g = start(4)
    const own = g.labels().filter((l) => !/^(Submit|Learn how|For real|Calculator|Notepad)/.test(l))
    expect(own).toEqual([
      BED,
      'Plant ten beans',
      'Plant one bean',
      'Take out ten beans',
      'Take out one bean',
      'Mice eat 10 of them',
      'Mice eat a fifth of them',
      'Mice eat 8 of them',
      'Mice leave a fifth',
    ])
  })

  it('level 5’s numbers are the first and the second, and never "the start"', () => {
    const g = start(5)
    const own = g.labels().filter((l) => !/^(Submit|Learn how|For real|Calculator|Notepad)/.test(l))
    expect(own).toEqual([
      'First number on the label: 4',
      'Second number on the label: 2',
      'One less',
      'One more',
    ])
    g.press(SECOND)
    g.press('One more')
    expect(g.labels()).toContain('Second number on the label: 3')
    expect(g.key(SECOND).node.getAttribute('aria-pressed')).toBe('true')
  })
})

describe('the first round ever (HS-13)', () => {
  it('the hand goes to the hole that is right', () => {
    const g = open(part, { window: WINDOWS.wide })
    run(3.2)
    const at = /translate\(([\d.]+) ([\d.]+)/.exec(g.root.getElementById('ghost')?.innerHTML ?? '')
    const [x] = spots(1).hole(3)
    expect(Number(at?.[1])).toBeGreaterThan(spots(1).hole(1)[0] - 1)
    expect(Number(at?.[1])).toBeLessThanOrEqual(x + 1)
  })
})
