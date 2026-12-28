// specs/stalls/w09-timber-lab.md §2, §3, §5 and §6: the Timber Lab as it is played.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { People9 } from '../../src/places/world-09/people.js'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import { roundOf } from '../../src/stalls/shop/state.ts'
import { endOf, rightOrder, spotsOn } from '../../src/stalls/timber-lab/mold.ts'
import * as part from '../../src/stalls/timber-lab/open.ts'
import { frameOf, planOf, type Plan } from '../../src/stalls/timber-lab/plan.ts'
import { ROUNDS, type Round } from '../../src/stalls/timber-lab/rounds.ts'
import { TIMBER_LAB } from '../../src/stalls/timber-lab/view.ts'
import * as words from '../../src/stalls/timber-lab/words.ts'
import type { Work } from '../../src/stalls/timber-lab/work.ts'
import { viewOf, type Size } from '../culture-stand.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUp)
afterEach(tidy)
const { RESULT } = words

const first = (level: Level): Round => {
  const r = roundOf(ROUNDS, { level, id: ROUNDS.fixed[level] })
  if (!r) throw new Error('no first round')
  return r
}
const begin = (level: Level, shelf?: readonly (number | null)[]): string =>
  kept(level, first(level).id, shelf ? { work: { round: first(level).id, shelf } } : {})

type At = readonly [number, number]
/** Where things are, in the window's own pixels. */
function spots(level: Level, window: Size) {
  const view = viewOf(window)
  const p: Plan = planOf(frameOf(view, shapeOf(...window)), first(level))
  const to = (r: Rect | undefined): At => {
    if (!r) throw new Error('nothing there')
    return [(r.x + r.w / 2 - view.left) / view.dp, (r.y + r.h / 2 - view.top) / view.dp]
  }
  return {
    home: (i: number) => to(p.homes[i]),
    place: (k: number) => to(p.places[k]),
    p,
    dp: view.dp,
  }
}
const shelf = (g: Stand): readonly (number | null)[] | undefined => g.work<Work>()?.shelf
const BOARD = / (?:under the shelf|in \d.. place)$/
const PLACE = /^\d.. place/
const boards = (g: Stand) => g.all(BOARD)
const press = (g: Stand, i: number): void => {
  boards(g)[i]?.node.click()
  run(0.04)
}
const lineUp = (g: Stand, order: readonly number[]): void => {
  order.forEach((b, k) => {
    press(g, b)
    g.press(new RegExp(`^${['1st', '2nd', '3rd', '4th'][k] ?? ''} place`))
  })
}
const settle = (g: Stand): void => {
  g.press('Submit')
  run(0.7)
  g.tap([500, 150])
  run(0.1)
}
const text = (g: Stand): string[] =>
  [...(g.root.getElementById('art')?.querySelectorAll('text:not([aria-hidden])') ?? [])].map(
    (t) => t.textContent,
  )
/** The groups of the four boards, and where each is drawn. */
const drawnAt = (g: Stand): At[] =>
  [...(g.root.getElementById('art')?.querySelectorAll('g[transform*=scale]') ?? [])]
    .filter((n) => n.childElementCount === 5)
    .map((n) => {
      const [x = 0, y = 0] = [...(n.getAttribute('transform') ?? '').matchAll(/-?[\d.]+/g)].map(
        Number,
      )
      return [x, y]
    })

describe('putting a board on the shelf (TL-02)', () => {
  for (const [shape, window] of Object.entries(WINDOWS)) {
    it(`in a ${shape} window a finger drags them up, trades two, and brings one back down`, () => {
      const g = open(part, { window, kept: begin(1) })
      const s = spots(1, window)
      g.drag(s.home(2), s.place(0))
      expect(shelf(g)).toEqual([2, null, null, null])
      g.drag(s.home(0), s.place(2))
      expect(shelf(g)).toEqual([2, null, 0, null])
      // On a place that is taken, the two change places: from the shelf, and from under it.
      g.drag(s.place(0), s.place(2))
      expect(shelf(g)).toEqual([0, null, 2, null])
      g.drag(s.home(1), s.place(0))
      expect(shelf(g)).toEqual([1, null, 2, null])
      g.drag(s.place(2), s.home(2))
      expect(shelf(g)).toEqual([1, null, null, null])
      expect(g.key('Submit').node.disabled).toBe(true)
    })

    it(`in a ${shape} window a tap takes one up, and a tap on a place puts it there`, () => {
      const g = open(part, { window, kept: begin(1) })
      const s = spots(1, window)
      g.tap(s.home(2))
      expect(boards(g)[2]?.node.getAttribute('aria-pressed')).toBe('true')
      expect(shelf(g)).toEqual([null, null, null, null])
      g.tap(s.place(1))
      expect(shelf(g)).toEqual([null, 2, null, null])
      // Another one, and first one that isn't meant after all.
      g.tap(s.home(0))
      g.tap(s.home(1))
      g.tap(s.place(1))
      expect(shelf(g)).toEqual([null, 1, null, null])
      // Tapped twice it stays where it was, and tapped where it lay it goes back.
      g.tap(s.place(1))
      g.tap(s.place(1))
      expect(shelf(g)).toEqual([null, 1, null, null])
      g.tap(s.place(1))
      g.tap(s.home(1))
      expect(shelf(g)).toEqual([null, null, null, null])
    })
  }

  it('catches a board that is let go near a place, and gives back one that is let go nowhere', () => {
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window, kept: begin(1) })
      const { home, place, p, dp } = spots(1, window)
      const [w, h] = [p.w / dp, p.h / dp]
      const [x, y] = place(1)
      // Held a little under its middle, as a finger does, and well off to a side.
      g.drag(home(3), [x + w * 0.3, y + h * 0.3])
      expect(shelf(g)).toEqual([null, 3, null, null])
      g.drag(place(1), [x - w * 0.2, y + h * 0.6])
      expect(shelf(g)?.[1]).toBe(3)
      g.drag(home(0), [home(0)[0] + 14, home(0)[1] - 12])
      expect(shelf(g)).toEqual([null, 3, null, null])
      // Up on the goal's card it is over nothing.
      const was = g.wrote.length
      g.drag(home(0), [window[0] / 2, 4])
      expect(shelf(g)?.filter((b) => b === 0).length ?? 0).toBeLessThanOrEqual(1)
      expect(g.wrote.length).toBeGreaterThanOrEqual(was)
      g.game.stop()
    }
  })

  it('holds a board over the finger, inside the window, and shows what would catch it', () => {
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window, kept: begin(1) })
      const { home, place, p, dp } = spots(1, window)
      g.send('down', home(1))
      g.send('move', [home(1)[0], home(1)[1] - 20])
      g.send('move', place(2))
      run(1)
      const at = drawnAt(g).at(-1)
      expect(at?.[1]).toBeLessThan(place(2)[1] * dp - p.h * 0.7)
      expect(g.played).toContain('hover')
      for (const corner of [
        [1, 1],
        [window[0] - 1, window[1] - 1],
      ] as const) {
        g.send('move', corner)
        run(1)
        const [x = 0, y = 0] = drawnAt(g).at(-1) ?? []
        expect(Math.min(x, y)).toBeGreaterThanOrEqual(0)
        expect(x + p.w).toBeLessThanOrEqual(window[0] * dp + 1)
        expect(y + p.h).toBeLessThanOrEqual(window[1] * dp + 1)
      }
      g.game.stop()
    }
  })

  it('puts back what is held when another finger comes down, or the finger is taken away', () => {
    const { tall: window } = WINDOWS
    for (const end of ['second', 'cancel'] as const) {
      const g = open(part, { window, kept: begin(1, [2, null, null, null]) })
      const s = spots(1, window)
      run(0.5)
      const before = drawnAt(g)
      g.send('down', s.place(0))
      g.send('move', s.place(2))
      run(0.3)
      if (end === 'second') g.send('down', s.home(0), 'art', { pointerId: 2, isPrimary: false })
      else g.send('cancel', s.place(2))
      run(1)
      g.send('move', s.place(3))
      g.send('up', s.place(3))
      run(1)
      expect([...drawnAt(g)].sort()).toEqual([...before].sort())
      expect(g.work<Work>()?.shelf ?? [2, null, null, null]).toEqual([2, null, null, null])
      g.game.stop()
    }
  })
})

describe('by keyboard and by ear (TL-42)', () => {
  it('each board says what it is and where, and the keys go on from one to the next', () => {
    const g = open(part, { kept: begin(1) })
    expect(boards(g).map((b) => b.node.getAttribute('aria-label'))).toEqual([
      '200 spots of mold today, times 0.9, to the power of 3, under the shelf',
      '10 spots of mold today, times 2, to the power of 3, under the shelf',
      '320 spots of mold today, times 0.5, to the power of 3, under the shelf',
      '120 spots of mold today, times 1.2, to the power of 3, under the shelf',
    ])
    expect(g.all(PLACE)).toHaveLength(0)
    boards(g)[2]?.node.focus()
    press(g, 2)
    expect(g.said()).toBe(words.NAME.taken)
    expect(g.all(PLACE)).toHaveLength(4)
    g.key(/^1st place, least mold: empty/).node.focus()
    g.press(/^1st place/)
    expect(g.said()).toContain('in 1st place')
    // On to the first that still lies under the shelf.
    expect(g.root.activeElement).toBe(boards(g)[0]?.node)
    press(g, 2)
    g.press(words.NAME.under)
    expect(shelf(g)).toEqual([null, null, null, null])
    expect(g.all(words.NAME.under)).toHaveLength(0)
    lineUp(g, [2, 1, 0, 3])
    expect(g.key('Submit').node.disabled).toBe(false)
  })

  it('says every count from left to right', () => {
    const g = open(part, { kept: begin(1) })
    lineUp(g, [2, 0, 1, 3])
    settle(g)
    expect(g.said()).toContain(
      '1st: 40, loses 50% a day. 2nd: 146, loses 10% a day, out of order. 3rd: 80, doubles every day, out of order. 4th: 207, gains 20% a day.',
    )
    expect(g.said()).toContain(RESULT.swap)
  })

  it('tells the job once, with what is asked and every board', () => {
    const g = open(part, { kept: begin(1) })
    expect(g.said()).toMatch(
      /^Least first\. The pictures show today\. Line them up by mold on day 3\. Board 1: 200 spots/,
    )
  })
})

describe('the days go by (§3)', () => {
  const miss = (r: Round): number[] => {
    const [a = 0, b = 0, c = 0, d = 0] = rightOrder(r)
    return [d, a, c, b]
  }
  for (const level of LEVELS)
    it(`level ${String(level)}: a right one climbs in gold, and each kind of miss is marked`, () => {
      const r = first(level)
      const right = rightOrder(r)
      const [a = 0, b = 0, c = 0, d = 0] = right
      for (const [order, says] of [
        [right, level === 1 || level === 2 || level === 4 ? RESULT.worstFirst : null],
        [[a, c, b, d], RESULT.swap],
        [miss(r), RESULT.other],
      ] as const) {
        const g = open(part, { window: WINDOWS.wide, kept: begin(level) })
        lineUp(g, order)
        settle(g)
        if (says) expect(g.line()).toBe(says)
        else expect([RESULT.right, RESULT.worstFirst]).toContain(g.line())
        const all = text(g)
        for (const i of order) expect(all).toContain(String(endOf(r, i)))
        const art = g.root.getElementById('art')?.innerHTML ?? ''
        // Gold cards for a right one, and red edges for a miss.
        expect(art.includes('#ffeebd')).toBe(order === right)
        expect(art.includes('stroke="#c0392b"')).toBe(order !== right)
        g.press('Next')
        g.game.stop()
      }
    })

  it('shows as many spots as there are on every day, in between too', () => {
    const r = first(1)
    const g = open(part, { window: WINDOWS.wide, kept: begin(1) })
    const many = (): number[] =>
      [...(g.root.getElementById('art')?.querySelectorAll('g[transform*=scale]') ?? [])]
        .filter((n) => n.childElementCount === 5)
        .map(
          (n) =>
            // Every spot is drawn twice: its edge, and itself on that.
            (n.innerHTML.match(/h\.01/g)?.length ?? 0) / 2,
        )
    expect(many().sort()).toEqual(r.boards.map((b) => b.start).sort())
    lineUp(g, rightOrder(r))
    g.press('Submit')
    run(0.62)
    const seen = new Set<string>()
    for (let i = 0; i < 40; i++) {
      run(0.1)
      seen.add(many().join())
    }
    expect(seen.size).toBeGreaterThan(8)
    expect(many().sort()).toEqual([0, 1, 2, 3].map((i) => endOf(r, i)).sort())
    expect(spotsOn(r, 2, 1)).toBe(160)
  })

  it('TL-40: in a wide window the counts have the place of Submit and of the calculator', () => {
    const g = open(part, { window: WINDOWS.wide, kept: begin(1) })
    const drawn = (): string => g.root.getElementById('ui')?.textContent ?? ''
    lineUp(g, [2, 1, 0, 3])
    expect(drawn()).toContain('Submit')
    g.press('Submit')
    run(1)
    expect(drawn()).not.toContain('Submit')
    expect(g.all('Calculator')).toHaveLength(0)
    run(9)
    expect(drawn()).toMatch(/Again.*Next/)
  })

  it('takes from two and a half to five and a half seconds, with five sounds and more', () => {
    for (const level of LEVELS) {
      const g = open(part, { kept: begin(level) })
      const s = spots(level, WINDOWS.tall)
      const [a = 0, ...rest] = rightOrder(first(level))
      g.drag(s.home(a), s.place(0))
      rest.forEach((b, k) => {
        press(g, b)
        g.press(new RegExp(`^${['2nd', '3rd', '4th'][k] ?? ''} place`))
      })
      g.press('Submit')
      let t = 0
      while (g.line() === '' && t < 9) {
        run(0.1)
        t += 0.1
      }
      expect(t).toBeGreaterThan(2.5)
      expect(t).toBeLessThan(5.6)
      expect(new Set(g.played).size).toBeGreaterThanOrEqual(5)
      g.game.stop()
    }
  })

  it('HS-12: Again after a miss has the boards on the shelf, and after a right one none', () => {
    const g = open(part, { kept: begin(1) })
    lineUp(g, [2, 0, 1, 3])
    settle(g)
    g.press('Again')
    expect(shelf(g)).toEqual([2, 0, 1, 3])
    expect(g.key('Submit').node.disabled).toBe(false)
    press(g, 0)
    g.press(/^3rd place/)
    expect(shelf(g)).toEqual([2, 1, 0, 3])
    settle(g)
    expect(g.line()).toBe(RESULT.worstFirst)
    g.press('Again')
    expect(shelf(g)).toEqual([null, null, null, null])
  })

  it('HS-13: the first round ever counts toward nothing', () => {
    const g = open(part)
    lineUp(g, [2, 1, 0, 3])
    settle(g)
    expect(g.line()).toBe(RESULT.worstFirst)
    expect(g.state()).toMatchObject({ level: 1, climb: 0, stars: 0, met: [1] })
  })
})

describe('the calculator (HS-20 to HS-22)', () => {
  const NAME = 'Calculator'
  const CLOSE = 'Close the calculator'
  const shown = (g: Stand): boolean => g.all(CLOSE).length > 0
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`in a ${shape} window opens, works, is dragged and closes, and leaves the boards alone`, () => {
      const g = open(part, { window, kept: begin(1) })
      expect(shown(g)).toBe(false)
      g.tap(g.key(NAME).middle)
      expect(shown(g)).toBe(true)
      for (const k of ['3', '2', '0', 'times', '0', 'point', '5', 'to the power of', '3', 'equals'])
        g.tap(g.key(k).middle)
      expect(g.said()).toBe('320 times 0.5 to the power of 3 equals 40')
      expect(text(g)).toContain('= 40')
      // Every key of its is on it, and none has less than a finger's width of its own.
      const seven = g.key('7')
      const eight = g.key('8')
      expect(eight.middle[0] - seven.middle[0]).toBeGreaterThanOrEqual(48)
      expect(g.key('4').middle[1] - seven.middle[1]).toBeGreaterThanOrEqual(48)
      const x = seven.middle[0]
      g.drag([x + 60, g.key(CLOSE).middle[1] - 8], [x + 20, g.key(CLOSE).middle[1] + 20])
      expect(g.key('7').middle[0]).toBeLessThan(x)
      expect(shelf(g) ?? [null, null, null, null]).toEqual([null, null, null, null])
      g.tap(g.key(CLOSE).middle)
      expect(shown(g)).toBe(false)
      g.tap(g.key(NAME).middle)
      // What was typed is still there, and Submit closes it.
      expect(text(g)).toContain('= 40')
      lineUp(g, [2, 1, 0, 3])
      expect(shown(g)).toBe(true)
      g.press('Submit')
      expect(shown(g)).toBe(false)
      expect(g.all(NAME)).toHaveLength(0)
      run(9)
      g.press('Next')
      expect(g.all(NAME)).toHaveLength(1)
    })
})

describe('beside the calculator (TL-44)', () => {
  const CLOSE = 'Close the calculator'
  const beside = (window: Size): Plan =>
    planOf(frameOf(viewOf(window), shapeOf(...window)), first(1), true)
  for (const [name, window] of Object.entries({ wide: WINDOWS.wide, tall: WINDOWS.tall }))
    it(`the shelf and the boards are still played with in a ${name} window`, () => {
      const g = open(part, { window, kept: begin(1) })
      g.press('Calculator')
      run(1)
      expect(beside(window).reads).toBe(false)
      const view = viewOf(window)
      const { homes, places } = beside(window)
      const to = (r: Rect | undefined): At => [
        ((r?.x ?? 0) + (r?.w ?? 0) / 2 - view.left) / view.dp,
        ((r?.y ?? 0) + (r?.h ?? 0) / 2 - view.top) / view.dp,
      ]
      g.drag(to(homes[2]), to(places[0]))
      expect(shelf(g)).toEqual([2, null, null, null])
      g.tap(to(homes[1]))
      g.tap(to(places[3]))
      expect(shelf(g)).toEqual([2, null, null, 1])
      expect(g.all(CLOSE)).toHaveLength(1)
    })
  for (const window of [
    [375, 667],
    [667, 375],
    [320, 568],
  ] as const)
    it(`where there are only the rules, in ${window.join(' by ')}, taking a board up puts it away`, () => {
      expect(beside(window).reads).toBe(true)
      const g = open(part, { window, kept: begin(1) })
      const s = spots(1, window)
      const opened = (): At => {
        g.press('Calculator')
        run(1)
        expect(g.all(CLOSE)).toHaveLength(1)
        expect(text(g)).toContain('320')
        return boards(g)[2]?.middle ?? [0, 0]
      }
      // By a drag, which goes on into the place,
      g.drag(opened(), s.place(0))
      expect(shelf(g)).toEqual([2, null, null, null])
      expect(g.all(CLOSE)).toHaveLength(0)
      // by a tap, which takes it up for a tap on a place,
      g.tap(opened())
      expect(g.all(CLOSE)).toHaveLength(0)
      expect(boards(g)[2]?.node.getAttribute('aria-pressed')).toBe('true')
      g.tap(s.place(3))
      expect(shelf(g)).toEqual([null, null, null, 2])
      // and by its key.
      opened()
      press(g, 0)
      expect(g.all(CLOSE)).toHaveLength(0)
      expect(g.all(PLACE).length).toBeGreaterThan(2)
      // What was typed is there when it is opened again.
      press(g, 0)
      g.press('Calculator')
      g.press('7')
      g.press(CLOSE)
      g.press('Calculator')
      expect(text(g)).toContain('7')
    })
})

it('SH-34: under reduce motion a board is where it is put', () => {
  const g = open(part, { calm: true, kept: begin(1) })
  const s = spots(1, WINDOWS.tall)
  g.drag(s.home(1), s.place(1))
  run(0.1)
  const was = g.root.getElementById('art')?.innerHTML
  run(1)
  expect(g.root.getElementById('art')?.innerHTML).toBe(was)
})

keepsTheRules(
  'timber-lab',
  TIMBER_LAB,
  words,
  (g) => {
    const free = boards(g).findIndex((b) =>
      (b.node.getAttribute('aria-label') ?? '').endsWith('under the shelf'),
    )
    if (free >= 0) lineUp(g, [0, 1, 2, 3])
  },
  { world: 9, cast: People9.CAST, board: true, openings: { 4: words.OPENINGS.spots } },
)
