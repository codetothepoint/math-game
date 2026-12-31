// specs/stalls/w09-culture-room.md §2 to §5, §10 and §11: the Culture Room as it is played.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { People9 } from '../../src/places/world-09/people.js'
import type { Setting } from '../../src/stalls/culture-room/growth.ts'
import { markAt } from '../../src/stalls/culture-room/marks.ts'
import * as part from '../../src/stalls/culture-room/open.ts'
import { glassOf, planOf, RAIL, type Plan } from '../../src/stalls/culture-room/plan.ts'
import { DOUBLE, GOLD, MINUTES, START } from '../../src/stalls/culture-room/skin.ts'
import { CULTURE } from '../../src/stalls/culture-room/view.ts'
import * as words from '../../src/stalls/culture-room/words.ts'
import { fresh, type Work } from '../../src/stalls/culture-room/work.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import {
  answer,
  first,
  named,
  NONE,
  outcome,
  rule,
  signs,
  sumOf,
  viewOf,
  type Size,
} from '../culture-stand.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { kept, open, run, setUpHollow, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)
const { RESULT } = words

// ── where everything is ──
const SIZES: readonly Size[] = [
  ...Object.values(WINDOWS),
  [1200, 560],
  [2100, 980],
  [1920, 1080],
  [1366, 768],
  [1180, 820],
  [915, 412],
  [800, 360],
  [667, 375],
  [640, 360],
  [850, 860],
  [600, 500],
  [768, 700],
  [412, 915],
  [344, 882],
  [360, 640],
  [320, 568],
  [768, 1024],
]
const inside = (a: Rect, b: Rect): boolean =>
  a.x >= b.x - 0.5 &&
  a.y >= b.y - 0.5 &&
  a.x + a.w <= b.x + b.w + 0.5 &&
  a.y + a.h <= b.y + b.h + 0.5
const apart = (a: Rect, b: Rect): boolean =>
  a.x + a.w <= b.x + 0.5 ||
  b.x + b.w <= a.x + 0.5 ||
  a.y + a.h <= b.y + 0.5 ||
  b.y + b.h <= a.y + 0.5

describe('where everything is (CR-55 to CR-57)', () => {
  const things = (p: Plan): [string, Rect][] => {
    return [
      ['wall', p.wall],
      ['equation', p.sum],
      ['board', p.board],
      ['again', p.buttons.again],
      ['next', p.buttons.next],
      ['learn', p.buttons.learnHow],
      ['real', p.forReal],
    ]
  }
  for (const size of SIZES)
    for (const safe of [NONE, { top: 24, right: 30, bottom: 16, left: 40 }])
      it(`has everything in a window of ${size.join(' by ')}${safe === NONE ? '' : ' with safe edges'}, and nothing over anything`, () => {
        const v = viewOf(size, safe)
        const p = planOf(v, shapeOf(...size))
        const list = things(p)
        const wrong: string[] = []
        // CR-61: the way to the real world may be on the goal's card, and then all of it is.
        const own = (a: string, b: string): boolean =>
          a === 'board' && b === 'real' && inside(p.forReal, p.board)
        for (const [name, b] of list) {
          if (!inside(b, p.whole)) wrong.push(`${name} is off the window`)
          for (const [other, c] of list)
            if (name < other && !own(name, other) && !apart(b, c))
              wrong.push(`${name} over ${other}`)
          // What she says lies over nothing that has to be read, nor over a button.
          if (name !== 'board' && !apart(p.say, b)) wrong.push(`her words over ${name}`)
        }
        // CR-45: the goal and her words are on their card, beside her face.
        if (!inside(p.say, p.board)) wrong.push('her words are off the board')
        const { x, y, r } = p.board.face
        const ring = { x: x - r, y: y - r, w: 2 * r, h: 2 * r }
        if (!inside(ring, p.whole)) wrong.push('her face is off the window')
        for (const [name, b] of [['her words', p.say], ...list] as [string, Rect][])
          if (name !== 'board' && !apart(ring, b)) wrong.push(`her face over ${name}`)
        if (x < p.board.x || y > p.board.y + p.board.h) wrong.push('her face is off the board')
        // The top bar's own two buttons (game.css): nothing is under them.
        for (const x of [4 * v.dp, p.whole.w - 58 * v.dp])
          for (const [name, c] of list)
            if (!apart({ x: p.whole.x + x, y: p.whole.y, w: 54 * v.dp, h: 56 * v.dp }, c))
              wrong.push(`${name} under the bar`)
        expect(p.say.h).toBeGreaterThanOrEqual(48)
        for (const b of Object.values(p.buttons)) expect(b.h / v.dp).toBeGreaterThanOrEqual(46)
        for (const level of LEVELS) {
          const n = first(level)
          const g = glassOf(p, n)
          const high = p.whole.h / v.dp
          const least = p.whole.w / v.dp < 280 ? 25 : high < 335 ? 35 : high < 660 ? 55 : 110
          const graph = (g.axis - g.top) / v.dp
          // Two flasks have two rails, and the graph gives them some of its height.
          if (graph <= least * (n.cultures.length > 1 ? 0.65 : 1))
            wrong.push(`level ${String(level)}: a graph only ${graph.toFixed(1)} dp high`)
          expect(g.times + 8).toBeLessThanOrEqual(p.wall.y + p.wall.h + 1)
          expect(g.right).toBeLessThan(g.box.x + g.box.w)
          expect(g.left - g.box.x).toBeGreaterThan(38)
          expect(inside(g.box, p.wall)).toBe(true)
          // A finger has 44 dp for each rail, as the drawing shares it out: from the bottom line down over the times.
          g.rails.forEach((y, i) => {
            const from = i === 0 ? g.axis + 7 : (g.rails[i - 1] ?? 0) + RAIL + 5
            const to = i === g.rails.length - 1 ? g.times + 14 : y + RAIL + 5
            expect((to - from) / v.dp, 'a rail for a finger').toBeGreaterThanOrEqual(44)
          })
        }
        expect(wrong).toEqual([])
      })
})

// ── playing it ──
const at = (level: Level, set: Setting, more: object = {}, state: object = {}): string => {
  const n = first(level)
  return kept(level, n.id, { work: { ...fresh(n), ...set, ...more } }, state)
}
const settle = (g: Stand): void => {
  g.press('Submit')
  run(0.7)
  g.tap([500, 150])
  run(0.1)
}
const FLASK = /when it starts$/
/** Where a notch is on the rail, a number of millions over it, and a rung, in the window's pixels. */
function spots(level: Level, window: Size) {
  const view = viewOf(window)
  const g = glassOf(planOf(view, shapeOf(...window)), first(level))
  const to = (x: number, y: number): [number, number] => [x / view.dp, y / view.dp]
  const { x = 0, top = 0, bottom = 0 } = g.ladder ?? {}
  return {
    rail: (k: number, i = 0) => to(g.x(k), (g.rails[i] ?? 0) + 2),
    over: (k: number, v: number) => to(g.x(k), g.y(v)),
    rung: (k: number) => to(x, top + ((bottom - top) * k) / 4),
  }
}
const work = (g: Stand): Work => {
  const w = g.work<Work>()
  if (!w) throw new Error('nothing kept')
  return w
}
const text = (g: Stand): string =>
  [...(g.root.getElementById('art')?.querySelectorAll('text:not([aria-hidden])') ?? [])]
    .map((t) => t.textContent)
    .join('|')
const value = (g: Stand, name: string | RegExp): string | null =>
  g.key(name).node.getAttribute('aria-valuetext')
const press = (g: Stand, name: string | RegExp, key: string, times = 1): void => {
  for (let i = 0; i < times; i++)
    g.key(name).node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  run(0.04)
}

describe('a round (§2)', () => {
  for (const [shape, window] of Object.entries(WINDOWS)) {
    it(`CR-02: in a ${shape} window the flask slides along its rail, and goes to a notch that is tapped`, () => {
      const g = open(part, { window, kept: at(1, { at: [8], rung: 0 }) })
      const s = spots(1, window)
      g.drag(s.rail(8), s.rail(4))
      expect(work(g).at).toEqual([4])
      expect(g.played).toContain('tick')
      g.tap(s.rail(6))
      expect(work(g).at).toEqual([6])
      // Between two notches it goes to the nearer one; on itself a tap does nothing.
      g.drag(s.rail(6), s.rail(2.4))
      expect(work(g).at).toEqual([2])
      g.tap(s.rail(2))
      expect(work(g).at).toEqual([2])
      // Never past when they are due, nor off the other end.
      g.drag(s.rail(2), s.rail(10))
      expect(work(g).at).toEqual([8])
      g.drag(s.rail(8), s.rail(-1))
      expect(work(g).at).toEqual([0])
    })

    it(`CR-03, CR-40: in a ${shape} window a mark is put, moved and rubbed out by a finger`, () => {
      const g = open(part, { window, kept: at(1, { at: [8], rung: 0 }, { marks: [[]] }) })
      const s = spots(1, window)
      const marks = () => work(g).marks[0] ?? []
      g.tap(s.over(7, 400))
      g.tap(s.over(6, 200))
      g.tap(s.over(5, 100))
      expect(marks()).toEqual([
        { notch: 5, value: 100 },
        { notch: 6, value: 200 },
        { notch: 7, value: 400 },
      ])
      expect(work(g).at).toEqual([8]) // and the flask stands where it stood
      g.tap(s.over(7, 1200)) // elsewhere on the same notch: it goes there
      expect(markAt(marks(), 7)?.value).toBe(1200)
      g.drag(s.over(7, 1200), s.over(3, 800))
      expect(marks().map((m) => m.notch)).toEqual([3, 5, 6])
      g.tap(s.over(3, 800))
      expect(marks().map((m) => m.notch)).toEqual([5, 6])
      // On the last notch there is what is needed, and nothing else.
      g.tap(s.over(8, 400))
      expect(marks()).toHaveLength(2)
      // Dragged on down it goes on halving, under the bottom line.
      const [x, y] = s.over(5, 100)
      g.drag([x, y], [x, y + 60])
      expect(markAt(marks(), 5)?.value).toBe(12.5)
    })
  }

  it('CR-04, CR-05: the equation follows the flask and never works it out, and Submit is live from the start', () => {
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window, kept: at(1, { at: [8], rung: 0 }) })
      expect(g.key('Submit').node.disabled).toBe(false)
      expect(rule(g)).toBe('50|×|2|0|30|=|800')
      const s = spots(1, window)
      g.drag(s.rail(8), s.rail(6))
      // What it has to come to is there all along, and never what it does.
      expect(rule(g)).toBe('50|×|2|60|30|=|800')
      expect(signs(g)).toEqual({ about: false, not: false })
      expect(named(g)).toContain('million to start')
      g.game.stop()
    }
  })

  it('CR-04, CR-02: the bar says how long it has, in the color the equation has it in', () => {
    const g = open(part, { window: WINDOWS.tablet, kept: at(1, { at: [0], rung: 0 }) })
    const art = g.root.getElementById('art')
    const bars = () =>
      [...(art?.querySelectorAll('text') ?? [])].filter((t) =>
        /^\d+ min(utes)?( before 8:00)?$/.test(t.textContent),
      )
    const paint = (t: Element | undefined) => t?.previousElementSibling?.getAttribute('fill')
    expect(bars().map((t) => t.textContent)).toEqual(['240 minutes before 8:00'])
    expect(paint(bars()[0])).toBe(MINUTES)
    press(g, FLASK, 'ArrowRight', 6)
    run(1)
    expect(bars()[0]?.textContent).toMatch(/^60 min/)
    const over = [...sumOf(g).querySelectorAll('text')].find((t) => t.textContent === '60')
    expect(paint(over)).toBe(MINUTES)
    // Each number is in the same color as in what there is to know, and in the goal.
    const fills = (from: Element | null | undefined, words: string) =>
      [...(from?.querySelectorAll('text') ?? [])]
        .filter((t) => t.textContent === words && t.previousElementSibling?.tagName === 'rect')
        .map(paint)
    for (const [words, fill] of [
      ['50', START],
      ['30', DOUBLE],
    ] as const) {
      expect(fills(art, words).length, words).toBeGreaterThan(1)
      expect(new Set(fills(art, words)), words).toEqual(new Set([fill]))
    }
    expect(fills(g.root.getElementById('goal'), '50')).toEqual([START])
    expect(fills(g.root.getElementById('goal'), '800')).toEqual([GOLD])
    // TS-58: on the equation it is only an outline yet.
    expect(outcome(g)).toEqual({ words: '800', dashed: true, fill: '#fff3d6' })
    expect(named(g)).toContain('goal')
  })

  it('CR-45: the goal and what is asked stay until the result, which takes their place, and are back with Again', () => {
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window, kept: at(1, { at: [0], rung: 0 }) })
      const goal = 'Grow 50 million cells into 800 million by 8:00.'
      const asks = (): void => {
        expect(g.goal()).toBe(goal)
        expect(g.line()).toBe(words.OPENING)
        expect(g.root.getElementById('line')?.style.opacity).toBe('1')
      }
      asks()
      press(g, FLASK, 'ArrowRight', 2)
      asks()
      g.press('Submit')
      run(0.3)
      expect(g.line()).toBe('') // the night has nothing to ask
      expect(g.goal()).toBe(goal)
      run(12)
      expect([g.goal(), g.line()]).toEqual(['', RESULT.more])
      g.press('Again')
      asks()
      g.game.stop()
    }
    const goals = LEVELS.map((level) => open(part, { kept: at(level, fresh(first(level))) }).goal())
    expect(goals[1]).toBe('Reach 800 million cells by 8:00, starting at 5:00.')
    expect(goals[3]).toBe('Grow A and B into 800 million cells each by 8:00.')
  })

  it('CR-50: what is known about a flask goes when the night begins, where it is on a tag beside it', () => {
    const { tablet: window } = WINDOWS
    for (const level of LEVELS) {
      const g = open(part, { window, kept: at(level, answer(first(level))) })
      const tags = () => text(g).match(/doubles every/g)?.length ?? 0
      expect(tags()).toBe(first(level).cultures.length)
      settle(g)
      expect(tags()).toBe(0)
      g.press('Again')
      expect(tags()).toBe(first(level).cultures.length)
      g.game.stop()
    }
    // In rows under the times they have a place of their own, and stay.
    const g = open(part, { window: WINDOWS.small, kept: at(1, { at: [4], rung: 0 }) })
    settle(g)
    expect(text(g)).toContain('million to start, doubles every')
  })

  it('CR-23: at level 2 the drop slides between amounts, and the flask stays where it is', () => {
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window, kept: at(2, { at: [0], rung: 0 }) })
      const s = spots(2, window)
      g.drag(s.rung(0), s.rung(2))
      expect(work(g)).toMatchObject({ at: [0], rung: 2 })
      expect(rule(g)).toBe('25|×|2|180|30|=|800')
      g.tap(s.rung(4))
      expect(work(g).rung).toBe(4)
      g.drag(s.rail(0), s.rail(3))
      expect(work(g)).toMatchObject({ at: [0], rung: 4 })
      expect(g.all(FLASK)).toEqual([])
      g.game.stop()
    }
  })

  it('CR-37: at level 4 each flask has its rail and its marks, and the equation is of the one last touched', () => {
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window, kept: at(4, { at: [8, 8], rung: 0 }) })
      const s = spots(4, window)
      g.drag(s.rail(8, 0), s.rail(5, 0))
      expect(work(g).at).toEqual([5, 8])
      expect(rule(g)).toBe('50|×|2|90|30|=|800')
      expect(named(g)).toContain('flask A')
      g.tap(s.over(7, 400))
      g.drag(s.rail(8, 1), s.rail(3, 1))
      expect(work(g).at).toEqual([5, 3])
      expect(rule(g)).toBe('100|×|2|150|60|=|800')
      expect(named(g)).toContain('flask B')
      g.tap(s.over(4, 800))
      expect(work(g).marks).toEqual([[{ notch: 7, value: 400 }], [{ notch: 4, value: 800 }]])
      g.game.stop()
    }
  })

  it('CR-58: plays by keys alone, and says what it did', () => {
    const g = open(part, { kept: at(1, { at: [8], rung: 0 }, { marks: [[]] }) })
    expect(g.key(FLASK).node.getAttribute('role')).toBe('slider')
    press(g, FLASK, 'ArrowLeft', 3)
    expect(value(g, FLASK)).toBe('6:30, 90 minutes to grow')
    press(g, FLASK, 'ArrowRight')
    expect(work(g).at).toEqual([6])
    press(g, FLASK, 'PageDown')
    expect(work(g).at).toEqual([4])
    press(g, FLASK, 'ArrowRight', 20)
    expect(work(g).at).toEqual([8])
    press(g, FLASK, 'ArrowLeft', 20)
    expect(work(g).at).toEqual([0])
    g.press(FLASK) // round again, for a screen reader that can only press
    expect(work(g).at).toEqual([8])
    expect(value(g, 'Mark at 7:30')).toBe('none')
    press(g, 'Mark at 7:30', 'ArrowDown')
    expect(value(g, 'Mark at 7:30')).toBe('800 million')
    press(g, 'Mark at 7:30', 'PageDown')
    press(g, 'Mark at 7:30', 'ArrowUp')
    expect(value(g, 'Mark at 7:30')).toBe('450 million')
    press(g, 'Mark at 7:30', 'Delete')
    expect(work(g).marks).toEqual([[]])
    for (let i = 0; i < 7; i++) g.press('Mark at 7:00')
    expect(value(g, 'Mark at 7:00')).toBe('12.5 million')
    g.press('Mark at 7:00')
    expect(value(g, 'Mark at 7:00')).toBe('none')
    expect(g.all(/^Mark at/)).toHaveLength(8)

    // Where some of it goes on waking up, how long it is warm is said as well, as the equation has it (CR-38).
    const five = open(part, { kept: at(5, { at: [2], rung: 0 }) })
    expect(value(five, FLASK)).toBe('5:00, 180 minutes warm, 120 minutes to grow')
    press(five, FLASK, 'ArrowRight', 5)
    expect(value(five, FLASK)).toBe('7:30, 30 minutes warm, 0 minutes to grow')

    const two = open(part, { kept: at(2, { at: [0], rung: 0 }) })
    press(two, words.NAME.amount, 'ArrowDown', 3)
    expect(value(two, words.NAME.amount)).toBe('12.5 million')
    press(two, words.NAME.amount, 'ArrowUp')
    expect(work(two).rung).toBe(2)
    settle(two)
    expect(two.line()).toBe(RESULT.moreIn)
    press(two, words.NAME.amount, 'ArrowUp') // over: nothing can be changed
    expect(rule(two)).toBe('25|×|2|180|30|=|1,600')
  })

  it('says what the job is, for a screen reader', () => {
    const said = (level: Level): string =>
      open(part, { kept: at(level, fresh(first(level))) }).said()
    expect(said(1)).toBe(
      'When should they start? At 8:00 there have to be 800 million cells in every milliliter. The flask holds 50 million. Once it is warm it doubles every 30 minutes.',
    )
    expect(said(2)).toContain('It starts at 5:00.')
    expect(said(3)).toContain(
      'Nobody wrote down how fast it doubles. Yesterday’s readings of the same cells were 60 at 4:00, 85 at 4:30',
    )
    expect(said(4)).toContain('Flask B holds 100 million. It doubles every 60 minutes.')
    expect(said(5)).toContain('60 minutes to wake up, and then doubles every 30 minutes')
  })
})

describe('what happens (§3)', () => {
  const miss: Readonly<Record<Level, readonly (readonly [Setting, string])[]>> = {
    1: [
      [{ at: [6], rung: 0 }, RESULT.less],
      [{ at: [3], rung: 0 }, RESULT.more],
      [{ at: [8], rung: 0 }, RESULT.less],
      [{ at: [0], rung: 0 }, RESULT.more],
    ],
    2: [
      [{ at: [0], rung: 4 }, RESULT.lessIn],
      [{ at: [0], rung: 0 }, RESULT.moreIn],
    ],
    3: [
      [{ at: [5], rung: 0 }, RESULT.less],
      [{ at: [1], rung: 0 }, RESULT.more],
    ],
    4: [
      [{ at: [4, 3], rung: 0 }, RESULT.rightLess],
      [{ at: [4, 0], rung: 0 }, RESULT.rightMore],
      [{ at: [5, 2], rung: 0 }, RESULT.lessRight],
      [{ at: [2, 2], rung: 0 }, RESULT.moreRight],
      [{ at: [5, 5], rung: 0 }, RESULT.bothLess],
      [{ at: [0, 0], rung: 0 }, RESULT.bothMore],
      [{ at: [5, 1], rung: 0 }, RESULT.lessMore],
      [{ at: [3, 3], rung: 0 }, RESULT.moreLess],
    ],
    5: [
      [{ at: [4], rung: 0 }, RESULT.less],
      [{ at: [0], rung: 0 }, RESULT.more],
    ],
  }
  for (const level of LEVELS)
    it(`plays level ${String(level)} to right and to every not yet`, () => {
      const g = open(part, { kept: at(level, answer(first(level))) })
      settle(g)
      expect(g.line()).toBe(level === 4 ? RESULT.both : RESULT.right)
      expect(g.state()).toMatchObject({ climb: 1, stars: 1 })
      for (const [set, line] of miss[level]) {
        const m = open(part, { kept: at(level, set) })
        settle(m)
        expect(m.line()).toBe(line)
        expect(m.state()).toMatchObject({ climb: 0, fall: 1 })
        for (const id of ['room', 'art', 'board', 'ui'])
          expect(m.root.getElementById(id)?.innerHTML).not.toMatch(/NaN|undefined|Infinity/)
        m.game.stop()
      }
    })

  it('CR-04, CR-47: shows what it came to, on the graph and in the equation', () => {
    const { square: window } = WINDOWS
    const late = open(part, { window, kept: at(1, { at: [6], rung: 0 }) })
    settle(late)
    expect(late.said()).toBe(`At 8:00 there were 200 million. ${RESULT.less}`)
    // What the rule comes to is where what is needed was.
    expect(rule(late)).toBe('50|×|2|60|30|=|200')
    expect(outcome(late)).toEqual({ words: '200', dashed: false, fill: '#fff' })
    expect(named(late)).toContain('you need')
    expect(named(late)).not.toContain('goal')
    const early = open(part, { window, kept: at(1, { at: [3], rung: 0 }) })
    settle(early)
    expect(early.said()).toContain('At 8:00 there were 1,280 million.')
    // The rule goes on doubling, and the flask didn't.
    expect(rule(early)).toBe('50|×|2|150|30|=|1,600')
    expect(named(early)).toContain('the food ran low: 1,280')
    expect(signs(early).about).toBe(false)
    const right = open(part, { window, kept: at(1, { at: [4], rung: 0 }) })
    settle(right)
    expect(text(right).match(/×2/g)).toHaveLength(4)
    expect(rule(right)).toBe('50|×|2|120|30|=|800')
    // TS-58: now it is so, and turns gold.
    expect(outcome(right)).toEqual({ words: '800', dashed: false, fill: GOLD })
    expect(named(right)).not.toContain('goal')
    const three = open(part, { window, kept: at(3, { at: [2], rung: 0 }) })
    expect(rule(three)).toBe('100|×|2|180|?|=|800')
    settle(three)
    expect(rule(three)).toBe('100|×|2|180|60|=|800')
    // CR-47: what doesn't come out has a ≈ before it.
    const about = open(part, { window, kept: at(3, { at: [3], rung: 0 }) })
    expect(signs(about).about).toBe(false)
    settle(about)
    expect(rule(about)).toBe('100|×|2|150|60|570')
    expect(signs(about)).toEqual({ about: true, not: false })
  })

  it('CR-38: at level 5 the wait comes off the minutes, and one that never woke is not what is needed', () => {
    for (const window of Object.values(WINDOWS)) {
      const five = (k: number): Stand => open(part, { window, kept: at(5, { at: [k], rung: 0 }) })
      const right = five(2)
      expect(rule(right)).toBe('50|×|2|180|−|60|30|=|800')
      settle(right)
      expect(rule(right)).toBe('50|×|2|180|−|60|30|=|800')
      for (const [k, minutes] of [
        [8, 0],
        [7, 30],
      ] as const) {
        const g = five(k)
        expect(rule(g)).toBe(`50|×|2|${String(minutes)}|−|60|30|=|800`)
        expect(signs(g)).toEqual({ about: false, not: false })
        settle(g)
        expect(rule(g)).toBe(`50|×|2|${String(minutes)}|−|60|30|=|800`)
        expect(signs(g)).toEqual({ about: false, not: true })
        expect(named(g)).toContain('still asleep: 50')
        expect(outcome(g).dashed).toBe(true)
        g.game.stop()
      }
      // Just awake it has grown for no time at all, which the rule can say.
      const just = five(6)
      settle(just)
      expect(rule(just)).toBe('50|×|2|60|−|60|30|=|50')
      expect(signs(just)).toEqual({ about: false, not: false })
      just.game.stop()
      right.game.stop()
    }
  })

  it('CR-59: the readings land one by one, higher as it climbs, and the last one takes its time', () => {
    const notes: { step: number; t: number }[] = []
    let t = 0
    const g = open(
      {
        open: (box, host) =>
          part.open(box, {
            ...host,
            play(effect, pitch) {
              if (effect === 'stone') notes.push({ step: pitch ?? -1, t })
              host.play(effect, pitch)
            },
          }),
      },
      { kept: at(1, { at: [4], rung: 0 }) },
    )
    g.press('Submit')
    for (; t < 9; t += 0.02) run(0.02)
    expect(notes).toHaveLength(5)
    const pitches = notes.map((n) => n.step)
    expect(pitches).toEqual(pitches.toSorted((a, b) => a - b))
    expect(new Set(pitches).size).toBeGreaterThan(3)
    const gaps = notes.slice(1).map((n, i) => n.t - (notes[i]?.t ?? 0))
    expect(Math.min(...gaps)).toBeGreaterThan(0.3)
    expect(gaps.at(-1)).toBeGreaterThan(1.5 * (gaps.at(-2) ?? 9))
    expect(g.line()).toBe(RESULT.right)
  })

  it('SH-04: hurried or not, it ends the same', () => {
    for (const level of LEVELS) {
      const set = answer(first(level))
      const [slow, fast] = [
        open(part, { kept: at(level, set) }),
        open(part, { kept: at(level, set) }),
      ]
      slow.press('Submit')
      run(12)
      fast.press('Submit')
      run(0.7)
      fast.tap([200, 200])
      run(0.6)
      const art = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
      expect(art(fast)).toBe(art(slow))
    }
  })

  it('CR-11, CR-39: after a miss the last try is there to see, and the same round counts for nothing', () => {
    const g = open(part, { kept: at(1, { at: [6], rung: 0 }, {}, { climb: 2 }) })
    settle(g)
    expect(g.state()).toMatchObject({ climb: 0, fall: 1 })
    g.press('Again')
    expect(work(g)).toMatchObject({ at: [6], last: { at: [6], rung: 0 } })
    expect(g.state()['unfinished']).toMatchObject({ counts: 'nothing' })
    expect(g.line()).toBe(words.OPENING)
    press(g, FLASK, 'ArrowLeft', 2)
    expect(g.root.getElementById('art')?.innerHTML).toContain('last0') // the flask that missed
    // Left in the middle, it comes back with the miss, and still counts for nothing.
    const back = open(part, { kept: g.wrote.at(-1) ?? null })
    expect(work(back)).toEqual(work(g))
    settle(back)
    expect(back.line()).toBe(RESULT.right)
    expect(back.state()).toMatchObject({ climb: 0, fall: 1, stars: 0 })
    back.press('Again')
    expect(work(back)).toMatchObject({ at: [0], last: null }) // once right, from the start
  })

  it('CR-39: at level 4 Again is about the flask that missed', () => {
    for (const [set, its, whose] of [
      [[4, 4], '100|×|2|120|60|=|800', 'flask B'],
      [[6, 2], '50|×|2|60|30|=|800', 'flask A'],
      [[6, 4], '50|×|2|60|30|=|800', 'flask A'],
    ] as const) {
      const g = open(part, { kept: at(4, { at: set, rung: 0 }) })
      settle(g)
      g.press('Again')
      expect(rule(g), set.join()).toBe(its)
      expect(named(g)).toContain(whose)
      g.game.stop()
    }
  })

  it('CR-39: and what that one came to is what stands on the equation, in red', () => {
    // A is right and was touched last, and B is late.
    const g = open(part, { kept: at(4, { at: [4, 4], rung: 0 }) })
    press(g, 'Flask A: when it starts', 'ArrowLeft')
    press(g, 'Flask A: when it starts', 'ArrowRight')
    expect(named(g)).toContain('flask A')
    settle(g)
    expect(rule(g)).toBe('100|×|2|120|60|=|400')
    expect(named(g)).toContain('flask B')
    expect(outcome(g)).toEqual({ words: '400', dashed: false, fill: '#fff' })
    expect(named(g)).toContain('you need')
  })

  it('CR-58: what nobody had written down is said once it is known', () => {
    const g = open(part, { kept: at(3, answer(first(3))) })
    settle(g)
    expect(g.said()).toMatch(/^It doubled every 60 minutes\. At 8:00 there were 800 million/)
    const other = open(part, { kept: at(1, answer(first(1))) })
    settle(other)
    expect(other.said()).not.toContain('It doubled')
  })

  it('CR-33: the first round ever counts toward nothing', () => {
    const g = open(part)
    expect(work(g)).toEqual({ at: [0], rung: 0, marks: [[]], last: null })
    press(g, FLASK, 'ArrowRight', 4)
    settle(g)
    expect(g.line()).toBe(RESULT.right)
    expect(g.state()).toMatchObject({ level: 1, climb: 0, stars: 0, met: [1] })
  })

  it('SH-34: under reduce motion the flask is where it is put, and the night plays through', () => {
    const g = open(part, { calm: true, kept: at(1, { at: [8], rung: 0 }) })
    const s = spots(1, WINDOWS.tall)
    g.drag(s.rail(8), s.rail(3))
    run(0.1)
    const art = (): string => g.root.getElementById('art')?.innerHTML ?? ''
    const was = art()
    run(1)
    expect(art()).toBe(was)
    g.press('Submit')
    run(12)
    expect(g.line()).toBe(RESULT.more)
  })
})

keepsTheRules(
  'culture-room',
  CULTURE,
  words,
  (g) => {
    const flask = g.all(FLASK).length > 0
    press(g, flask ? FLASK : words.NAME.amount, flask ? 'ArrowRight' : 'ArrowDown', 2)
  },
  {
    world: 9,
    cast: People9.CAST,
    live: true,
    board: true,
    openings: { 2: words.OPENINGS.amount, 4: words.OPENINGS.both },
  },
)
