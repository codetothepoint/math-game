// specs/stalls/w09-rumor-mill.md §2 to §6: the Rumor Mill as it is played.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { People9 } from '../../src/places/world-09/people.js'
import { panelIn } from '../../src/stalls/calculator/calculator.ts'
import { chartOf } from '../../src/stalls/rumor-mill/graph.ts'
import { planOf, type Plan } from '../../src/stalls/rumor-mill/plan.ts'
import type { Job } from '../../src/stalls/rumor-mill/rounds.ts'
import { RUMOR } from '../../src/stalls/rumor-mill/view.ts'
import * as words from '../../src/stalls/rumor-mill/words.ts'
import type { Card, Work } from '../../src/stalls/rumor-mill/work.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import { ALL, NONE, NOTCHED, viewOf, type Size } from '../culture-stand.ts'
import {
  ahead,
  answer,
  best,
  DAY,
  first,
  miss,
  part,
  sendAll,
  ticket,
  toDay,
} from '../rumor-stand.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUp)
afterEach(tidy)
const { RESULT } = words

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
const mid = (r: Rect): [number, number] => [r.x + r.w / 2, r.y + r.h / 2]

const start = (level: Level, window: Size = WINDOWS.wide, more: object = {}): Stand =>
  open(part, { window, kept: kept(level, first(level).id), ...more })
/** Where everything is, in the window's own pixels. */
function planFor(
  window: Size,
  level: Level,
  calc = false,
): Plan & { px(q: readonly [number, number]): [number, number] } {
  const view = viewOf(window)
  const plan = planOf(view, shapeOf(...window), first(level), calc)
  return { ...plan, px: ([x, y]) => [x / view.dp, y / view.dp] }
}
const cards = (g: Stand): readonly (readonly number[])[] => {
  const w = g.work<Work>()
  if (w?.kind !== 'send') throw new Error('nothing kept')
  return w.cards
}
const day = (g: Stand): number | null => {
  const w = g.work<Work>()
  return w?.kind === 'day' ? w.day : null
}
const art = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
const text = (g: Stand): string[] =>
  [...(g.root.getElementById('art')?.querySelectorAll('text:not([aria-hidden])') ?? [])].map(
    (t) => t.textContent,
  )
const settle = (g: Stand): void => {
  g.press('Submit')
  run(0.7)
  g.tap([500, 150])
  run(0.1)
}

describe('where everything is (RM-40, HS-06)', () => {
  for (const [size, safe] of [...ALL.map((s) => [s, NONE] as const), ...NOTCHED])
    it(`has room for everything in a window of ${size.join(' by ')}${safe === NONE ? '' : ' with a notch'}`, () => {
      const v = viewOf(size, safe)
      const bad: string[] = []
      for (const level of LEVELS)
        for (const calc of [false, true]) {
          const p = planOf(v, shapeOf(...size), first(level), calc)
          const say = (what: string): void => {
            bad.push(`${String(level)}${calc ? ' with the calculator' : ''}: ${what}`)
          }
          const things: [string, Rect][] = [
            ['first card', p.cards[0].box],
            ['second card', p.cards[1].box],
            ...(p.tray.w ? [['tray', p.tray] as [string, Rect]] : []),
            ...(p.slider ? [['slider', p.slider.box] as [string, Rect]] : []),
            ['submit', p.buttons.submit],
            ['board', p.board],
            ['learn how', p.buttons.learnHow],
          ]
          for (const [name, r] of things) {
            if (!inside(r, p.whole)) say(`${name} is off the window`)
            for (const [other, o] of things)
              if (name < other && !apart(r, o)) say(`${name} is on ${other}`)
          }
          for (const c of p.cards) {
            const own = [c.rule, ...c.slots, ...(c.picture ? [c.picture] : [])]
            for (const r of own) if (!inside(r, c.box)) say('something is off its card')
            own.forEach((r, i) => {
              if (own.slice(i + 1).some((o) => !apart(r, o)))
                say('two things on one place on a card')
            })
            // RM-02: a place for each of the four, big enough for a finger. In the two lowest windows what catches a
            // finger is a little higher than what is drawn.
            const least = size[0] === 480 || (size[1] === 320 && safe !== NONE) ? 43.5 : 47.5
            if (level < 5) {
              // RM-43: beside the calculator there may be only the rules.
              expect(c.slots).toHaveLength(p.reads ? 0 : 4)
              for (const r of c.slots)
                if (r.h / v.dp < least || r.w / v.dp < 47.5)
                  say(`a place is only ${String([r.w, r.h].map(Math.round))}`)
            }
          }
          if (level < 5)
            for (const r of p.homes) {
              if (!inside(r, p.tray)) say('a ticket is off the tray')
              if (!apart(r, p.calc)) say('a ticket is under the calculator’s button')
            }
          // It gives its place to the rules where it was on the tray, and is closed by its own cross then.
          if (!(p.reads && p.inside) && (p.calc.w / v.dp < 48 || p.calc.h / v.dp < 45.5))
            say('the calculator’s button is small')
          if (!apart(p.calc, p.buttons.submit)) say('the calculator’s button is on Submit')
          if (!inside(p.graph, p.whole) || !inside(p.list, p.whole))
            say('the result is off the window')
          if (
            !apart(p.graph, p.list) ||
            !apart(p.list, p.buttons.next) ||
            !apart(p.graph, p.buttons.next)
          )
            say('the result is on something')
          // The knob has a day for a finger to stop at, and is as big as one.
          if (p.slider && (p.slider.to - p.slider.from) / 13 / v.dp < 8)
            say('the days are too close')
        }
      expect([...new Set(bad)]).toEqual([])
    })

  it('RM-43: with the calculator open the cards make way for it, where there is room', () => {
    for (const window of [WINDOWS.wide, WINDOWS.square, WINDOWS.tall, WINDOWS.tablet])
      for (const level of LEVELS) {
        const g = start(level, window)
        g.press('Calculator')
        run(1)
        const p = planFor(window, level, true)
        const panel = panelIn(p.room, viewOf(window).dp)
        for (const c of p.cards)
          expect(apart(c.box, panel), `${window.join()} ${String(level)}`).toBe(true)
        // And they are back when it is closed.
        const small = art(g).length
        g.press('Close the calculator')
        run(1)
        expect(art(g).length).not.toBe(small)
        g.game.stop()
      }
  })
})

describe('beside the calculator there may be only the rules (RM-43)', () => {
  const CLOSE = 'Close the calculator'
  for (const window of [
    [800, 360],
    [667, 375],
    [375, 667],
    [480, 480],
  ] as const) {
    const opened = (level: Level = 1): Stand => {
      const g = start(level, window)
      g.press('Calculator')
      run(1)
      expect(planFor(window, level, true).reads).toBe(true)
      expect(g.all(CLOSE)).toHaveLength(1)
      return g
    }
    const card = (c: Card): readonly [number, number] => {
      const p = planFor(window, 1)
      return p.px(mid(p.cards[c].slots[3]!))
    }
    it(`in ${window.join(' by ')} taking a ticket up puts it away, by a drag, a tap or a key`, () => {
      const g = opened()
      g.press('7')
      g.drag(ticket(g, 0).middle, card(1))
      expect(g.all(CLOSE)).toHaveLength(0)
      expect(cards(g)).toEqual([[], [0]])
      // One that was sent lies on the tray too then, and can be taken from there.
      run(1)
      g.press('Calculator')
      run(1)
      const p = planFor(window, 1, true)
      const { middle } = ticket(g, 0)
      expect(middle[0]).toBeCloseTo(p.px(mid(p.homes[0]!))[0], 0)
      expect(middle[1]).toBeCloseTo(p.px(mid(p.homes[0]!))[1], 0)
      if (p.tags) expect(text(g).filter((t) => t === 'A post')).toHaveLength(2)
      g.tap(middle)
      expect(g.all(CLOSE)).toHaveLength(0)
      expect(cards(g)).toEqual([[], [0]])
      g.tap(card(0))
      expect(cards(g)).toEqual([[0], []])
      g.press('Calculator')
      // What was typed is still in it.
      expect(text(g)).toContain('7')
      ticket(g, 1).node.click()
      run(0.1)
      expect(g.all(CLOSE)).toHaveLength(0)
      expect(cards(g)).toEqual([[0, 1], []])
      g.game.stop()
    })
    it(`in ${window.join(' by ')} the slider is back when it is put away`, () => {
      const g = opened(5)
      expect(g.all(DAY)).toHaveLength(0)
      const p = planFor(window, 5, true)
      // A tap on the calendar does that as well.
      if (p.tray.w) g.tap(p.px(mid(p.tray)))
      else g.press(CLOSE)
      expect(g.all(CLOSE)).toHaveLength(0)
      expect(g.all(DAY)).toHaveLength(1)
      g.game.stop()
    })
  }
  it('where its button makes room for the rules, the keyboard goes on from its cross, and back', () => {
    const g = start(1, [667, 375])
    const { node } = g.key('Calculator')
    node.focus()
    node.click()
    expect(g.all('Calculator')).toHaveLength(0)
    expect(g.root.activeElement).toBe(g.key(CLOSE).node)
    g.press(CLOSE)
    expect(g.root.activeElement).toBe(node)
    expect(g.all('Calculator')).toHaveLength(1)
  })
})

describe('a round (§2)', () => {
  for (const [shape, window] of Object.entries(WINDOWS)) {
    it(`RM-02: in a ${shape} window a ticket is dragged to a card, to the other, and back`, () => {
      const g = start(1, window)
      const p = planFor(window, 1)
      const at = (r: Rect): [number, number] => p.px(mid(r))
      g.drag(at(p.homes[0]!), at(p.cards[1].slots[3]!))
      expect(cards(g)).toEqual([[], [0]])
      expect(g.played).toEqual(expect.arrayContaining(['lift', 'hover', 'card']))
      // Wherever it was let go, it is in the first place.
      g.drag(at(p.homes[2]!), at(p.cards[1].box))
      expect(cards(g)).toEqual([[], [0, 2]])
      g.drag(at(p.cards[1].slots[0]!), at(p.cards[0].slots[2]!))
      expect(cards(g)).toEqual([[0], [2]])
      g.drag(at(p.cards[0].slots[0]!), at(p.tray))
      expect(cards(g)).toEqual([[], [2]])
      expect(g.key('Submit').node.disabled).toBe(true)
    })

    it(`RM-02: in a ${shape} window a ticket is tapped, and then the card`, () => {
      const g = start(1, window)
      const p = planFor(window, 1)
      const at = (r: Rect): [number, number] => p.px(mid(r))
      g.tap(at(p.homes[1]!))
      g.tap(at(p.cards[1].rule))
      expect(cards(g)).toEqual([[], [1]])
      // Another one, onto a card with a ticket on it: it goes there, and doesn't take that one up.
      g.tap(at(p.homes[2]!))
      g.tap(at(p.cards[1].slots[0]!))
      expect(cards(g)).toEqual([[], [1, 2]])
      g.tap(at(p.cards[1].slots[1]!))
      g.tap(at(p.cards[0].slots[1]!))
      expect(cards(g)).toEqual([[2], [1]])
      // A second tap puts it down where it was; so does one on another ticket, which is up then.
      g.tap(at(p.homes[0]!))
      g.tap(at(p.homes[0]!))
      g.tap(at(p.cards[0].rule))
      expect(cards(g)).toEqual([[2], [1]])
      g.tap(at(p.homes[0]!))
      g.tap(at(p.homes[3]!))
      g.tap(at(p.cards[0].rule))
      expect(cards(g)).toEqual([[2, 3], [1]])
      // From a card to an empty place on the tray.
      g.tap(at(p.cards[0].slots[0]!))
      g.tap(at(p.homes[3]!))
      expect(cards(g)).toEqual([[3], [1]])
    })
  }

  it('lets a ticket go near enough to a card, and brings it back from nowhere', () => {
    const { wide: window } = WINDOWS
    const g = start(1, window)
    const p = planFor(window, 1)
    const from = p.px(mid(p.homes[0]!))
    const { box } = p.cards[0]
    g.drag(from, [box.x + 40, box.y - 12])
    expect(cards(g)).toEqual([[0], []])
    const h = start(1, window)
    h.drag(from, [300, 8])
    expect(cards(h)).toEqual([[], []])
    expect(h.played.at(-1)).toBe('back')
    expect(h.key('Submit').node.disabled).toBe(true)
  })

  it('holds a ticket over the finger, on the window, and shows what would catch it', () => {
    for (const window of [WINDOWS.wide, WINDOWS.tall]) {
      const g = start(1, window)
      const p = planFor(window, 1)
      const [x, y] = p.px(mid(p.homes[0]!))
      g.send('down', [x, y])
      for (const to of [
        p.px(mid(p.cards[0].box)),
        [2, 2],
        [window[0] - 2, window[1] - 2],
      ] as const) {
        g.send('move', to)
        run(1)
        const held = [...(g.root.getElementById('art')?.lastElementChild?.children ?? [])][0]
        const [, cx = 0, cy = 0] =
          /translate\(([-\d.]+) ([-\d.]+)\)/
            .exec(held?.getAttribute('transform') ?? '')
            ?.map(Number) ?? []
        const [w, h] = [p.homes[0]!.w, p.homes[0]!.h]
        const { dp } = viewOf(window)
        expect(cx - w / 2).toBeGreaterThanOrEqual(0)
        expect(cx + w / 2).toBeLessThanOrEqual(window[0] * dp)
        expect(cy - h / 2).toBeGreaterThanOrEqual(0)
        if (to[1] > 200) expect((cy + h / 2) / dp).toBeLessThan(to[1])
      }
      g.send('move', p.px(mid(p.cards[0].box)))
      run(1)
      expect(art(g)).toContain('#fff6dc')
      g.send('up', p.px(mid(p.cards[0].box)))
      run(1)
      expect(art(g)).not.toContain('#fff6dc')
      expect(cards(g)).toEqual([[0], []])
      g.game.stop()
    }
  })

  it('RM-02: a second finger, or one that is taken away, puts it back', () => {
    for (const how of ['second', 'gone'] as const) {
      const g = start(1)
      const p = planFor(WINDOWS.wide, 1)
      const [from, card] = [p.px(mid(p.homes[0]!)), p.px(mid(p.cards[0].box))]
      const where = (): readonly number[] => ticket(g, 0).middle
      const was = where()
      const before = art(g)
      g.send('down', from)
      g.send('move', card)
      run(0.5)
      if (how === 'second') g.send('down', [400, 200], 'art', { pointerId: 2, isPrimary: false })
      else g.send('cancel', card)
      run(1)
      // It is back before the first finger goes, and that one has nothing any more.
      expect(art(g)).toBe(before)
      g.send('move', card)
      g.send('up', card)
      run(1)
      expect(cards(g)).toEqual([[], []])
      expect(where()).toEqual(was)
      g.drag(from, p.px(mid(p.cards[1].box)))
      expect(cards(g)).toEqual([[], [0]])
      g.game.stop()
    }
  })

  it('RM-41: by the keys a ticket goes on from the tray to each way and back, and says so', () => {
    const g = start(1)
    const name = (): string | null => ticket(g, 0).node.getAttribute('aria-label')
    expect(name()).toBe('Movie night, on day 6: not sent yet')
    ticket(g, 0).node.click()
    expect(name()).toBe('Movie night, on day 6: by flyer')
    expect(g.said()).toBe('Movie night, on day 6: by flyer')
    ticket(g, 0).node.click()
    expect(name()).toBe('Movie night, on day 6: by post')
    ticket(g, 0).node.click()
    expect(cards(g)).toEqual([[], []])
    // The key is where the ticket is.
    ticket(g, 0).node.click()
    const p = planFor(WINDOWS.wide, 1)
    const [x, y] = p.px(mid(p.cards[0].slots[0]!))
    expect(ticket(g, 0).middle[0]).toBeCloseTo(x, 0)
    expect(ticket(g, 0).middle[1]).toBeCloseTo(y, 0)
  })

  it('RM-01, RM-22: writes the rules on the cards, and at level 3 only the three days', () => {
    expect(text(start(2)).join(' ')).toMatch(/people = 500 \+ 200 × days/)
    const three = text(start(3))
    expect(three).toEqual(
      expect.arrayContaining(['Way A', '100', '200', '300', 'Way B', '15', '30', '60']),
    )
    expect(three.join(' ')).not.toMatch(/people|flyer|post|doubl/i)
  })

  it('RM-24: the day slides, and a tap on the rail brings it there; until then Submit waits', () => {
    for (const window of Object.values(WINDOWS)) {
      const g = start(5, window)
      const { slider, px } = planFor(window, 5)
      if (!slider) throw new Error('no slider')
      const at = (d: number): [number, number] =>
        px([slider.from + ((slider.to - slider.from) * (d - 1)) / 13, slider.rail])
      expect(day(g)).toBeNull()
      expect(g.key(DAY).node.getAttribute('aria-valuetext')).toBe('not picked yet')
      expect(text(g)).toContain('?')
      expect(g.key('Submit').node.disabled).toBe(true)
      g.drag(at(1), at(9))
      expect(day(g)).toBe(9)
      expect(g.key('Submit').node.disabled).toBe(false)
      g.tap(at(12))
      expect(day(g)).toBe(12)
      g.drag(at(12), [window[0] + 50, at(1)[1]])
      expect(day(g)).toBe(14)
      g.drag(at(14), [-20, at(1)[1]])
      expect(day(g)).toBe(1)
      expect(g.played).toContain('tick')
      g.game.stop()
    }
    // A tap on the knob where it first stands is day 1.
    const g = start(5)
    const { slider, px } = planFor(WINDOWS.wide, 5)
    g.tap(px([slider?.from ?? 0, slider?.rail ?? 0]))
    expect(day(g)).toBe(1)
  })

  it('RM-24: and by the keys', () => {
    const g = start(5)
    const { node } = g.key(DAY)
    toDay(g, 7)
    expect(day(g)).toBe(7)
    expect(node.getAttribute('aria-valuenow')).toBe('7')
    expect(node.getAttribute('aria-valuetext')).toBe('day 7')
    node.click()
    expect(day(g)).toBe(8)
    for (const [key, to] of [
      ['PageDown', 3],
      ['End', 14],
      ['ArrowUp', 14],
      ['Home', 1],
      ['ArrowLeft', 1],
    ] as const) {
      node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
      expect(day(g), key).toBe(to)
    }
  })

  it('HS-20: the calculator opens and closes by a finger, takes what falls on it, and is gone beside a result', () => {
    const g = start(1)
    const p = planFor(WINDOWS.wide, 1)
    const [x, y] = p.px(mid(p.calc))
    g.tap([x, y])
    expect(g.all('Close the calculator')).toHaveLength(1)
    // A tap on a key of it isn't one on the card behind it.
    ticket(g, 0).node.click()
    const before = cards(g)
    const typed: string[] = ['2', '0', '0', 'times', '6', 'equals']
    for (const key of typed) g.press(key)
    expect(g.said()).toContain('1,200')
    // Nor is a drag that starts on it: that one moves the panel.
    const top = planFor(WINDOWS.wide, 1, true).room
    g.drag([top.x + top.w - 180, top.y + 12], [top.x + 170, top.y + 12])
    expect(cards(g)).toEqual(before)
    g.press('Close the calculator')
    expect(cards(g)).toEqual(before)
    g.game.stop()
    const h = start(1)
    h.press('Calculator')
    answer(h, first(1))
    settle(h)
    expect(h.labels()).not.toContain('Calculator')
    expect(h.all('Close the calculator')).toEqual([])
    h.press('Next')
    expect(h.labels()).toContain('Calculator')
  })
})

describe('what happens (§3)', () => {
  const LINES: Readonly<Record<Level, readonly [string, string, string, string]>> = {
    1: [RESULT.right, RESULT.late, RESULT.early, RESULT.both],
    2: [RESULT.right, RESULT.late, RESULT.early, RESULT.both],
    3: [RESULT.saw, RESULT.lateWay, RESULT.earlyWay, RESULT.both],
    4: [RESULT.right, RESULT.late, RESULT.early, RESULT.both],
    5: [RESULT.first, RESULT.before, RESULT.after, RESULT.before],
  }
  for (const level of LEVELS)
    it(`plays level ${String(level)} to right and to every not yet`, () => {
      const job = first(level)
      const right = start(level)
      answer(right, job)
      settle(right)
      expect(right.line()).toBe(LINES[level][0])
      expect(right.state()).toMatchObject({ climb: 1, stars: 1 })
      for (const which of [0, 1, 2]) {
        const g = start(level)
        miss(g, job, which)
        settle(g)
        expect(g.line()).toBe(LINES[level][which + 1])
        expect(g.state()).toMatchObject({ climb: 0, fall: 1 })
        for (const id of ['room', 'art', 'board', 'ui'])
          expect(g.root.getElementById(id)?.innerHTML).not.toMatch(/NaN|undefined|Infinity/)
        g.game.stop()
      }
    })

  it('RM-10: the paper has how many each reached, and only at a miss what the other way would have', () => {
    const g = start(1)
    const job = first(1)
    answer(g, job)
    settle(g)
    const right = text(g)
    expect(right).toEqual(
      expect.arrayContaining(['You reached', '600', '1,200', '2,560', '10,240']),
    )
    expect(right.some((t) => t.includes(': '))).toBe(false)
    const m = start(1)
    // The town fair, on day 10, by flyer.
    sendAll(m, job, (_, d) => (d === 10 ? 0 : best(job, d)))
    settle(m)
    expect(m.line()).toBe(RESULT.late)
    expect(text(m)).toEqual(expect.arrayContaining(['2,000', 'by post: 10,240']))
    expect(text(m).filter((t) => t.includes(': '))).toHaveLength(1)
    expect(m.said()).toContain('Town fair, day 10: 2,000 by flyer, and 10,240 by post.')
  })

  it('RM-10: each event lights up on its day, one after another, and then come the bell and why', () => {
    const notes: { effect: string; step: number | undefined; t: number }[] = []
    let t = 0
    const g = open(
      {
        open: (box, host) =>
          part.open(box, {
            ...host,
            play(effect, step) {
              notes.push({ effect, step, t })
              host.play(effect, step)
            },
          }),
      },
      { window: WINDOWS.wide, kept: kept(1, first(1).id) },
    )
    answer(g, first(1))
    notes.length = 0
    g.press('Submit')
    for (; t < 9; t += 0.02) run(0.02)
    const lit = notes.filter((q) => q.effect === 'stone')
    expect(lit.map((q) => q.step)).toEqual([2, 4, 6, 8])
    const gaps = lit.slice(1).map((q, i) => q.t - (lit[i]?.t ?? 0))
    for (const gap of gaps) expect(gap).toBeGreaterThan(0.2)
    expect(notes.map((q) => q.effect).filter((e) => e !== 'stone')).toEqual([
      'press',
      'slide',
      'bell',
      'shine',
    ])
    const end = notes.at(-1)?.t ?? 0
    expect(end).toBeGreaterThan(2)
    expect(end).toBeLessThan(5)
  })

  it('RM-24: after a miss the lines go no farther than the day that was picked', () => {
    const job = first(5)
    const at = (d: number) => {
      const p = planFor(WINDOWS.wide, 5)
      return chartOf(p.graph, job, { kind: 'day', day: d })
    }
    const early = at(ahead(job) - 1)
    expect(early.graph.drawn).toBe(ahead(job) - 1)
    expect(early.crossing).toBeNull()
    const right = at(ahead(job))
    expect(right.graph.drawn).toBe(14)
    expect(right.crossing?.day).toBeGreaterThan(ahead(job) - 1)
    expect(right.crossing?.day).toBeLessThan(ahead(job))
  })

  it('RM-11: the crossing is in sight on every graph, and every dot is on the board', () => {
    const p = planFor(WINDOWS.tall, 1)
    for (const level of LEVELS)
      for (const job of RUMOR.rounds.pool(level) as readonly Job[]) {
        const work: Work =
          job.kind === 'day'
            ? { kind: 'day', day: ahead(job) }
            : {
                kind: 'send',
                cards: [
                  job.events.flatMap((e, i) => (best(job, e.day) === 0 ? [i] : [])),
                  job.events.flatMap((e, i) => (best(job, e.day) === 1 ? [i] : [])),
                ],
              }
        const c = chartOf(p.graph, job, work)
        if (!c.right || !c.crossing) throw new Error(`${job.id} isn't right`)
        if (c.crossing.y < c.top || c.crossing.y > c.base)
          throw new Error(`${job.id}: out of sight`)
        for (const q of c.chips)
          if (q.x < p.graph.x || q.x > p.graph.x + p.graph.w || q.y > p.graph.y + p.graph.h - 6)
            throw new Error(`${job.id}: day ${q.words} is off the board`)
      }
  })

  it('HS-12: Again after a miss gives the tickets back where they were, and after a right one none', () => {
    const job = first(1)
    const g = start(1)
    miss(g, job, 0)
    settle(g)
    g.press('Again')
    expect(cards(g).flat()).toHaveLength(4)
    expect(g.key('Submit').node.disabled).toBe(false)
    // Put right it says so, and counts for nothing.
    if (job.kind === 'send')
      job.events.forEach((e, i) => {
        if (best(job, e.day) === 1) ticket(g, i).node.click()
      })
    settle(g)
    expect(g.line()).toBe(RESULT.right)
    expect(g.state()).toMatchObject({ climb: 0, stars: 0 })
    g.press('Again')
    expect(cards(g)).toEqual([[], []])
    const five = start(5)
    miss(five, first(5), 0)
    settle(five)
    five.press('Again')
    expect(day(five)).toBe(ahead(first(5)) - 1)
  })

  it('once it is sent nothing can be changed any more', () => {
    const g = start(1)
    answer(g, first(1))
    const was = cards(g)
    settle(g)
    const p = planFor(WINDOWS.wide, 1)
    g.drag(p.px(mid(p.cards[0].slots[0]!)), p.px(mid(p.cards[1].box)))
    expect(g.line()).toBe(RESULT.right)
    g.press('Again')
    expect(was.flat()).toHaveLength(4)
  })

  it('SH-34: with reduce motion on a ticket is where it is put, and nothing wobbles', () => {
    const g = start(1, WINDOWS.wide, { calm: true })
    ticket(g, 0).node.click()
    run(0.1)
    const now = art(g)
    run(1)
    expect(art(g)).toBe(now)
  })

  it('HS-13: the first round ever counts toward nothing, and the hand shows where its first ticket goes', () => {
    const g = open(part, { window: WINDOWS.wide })
    run(2.2)
    expect(g.root.getElementById('ghost')?.innerHTML).not.toBe('')
    answer(g, first(1))
    settle(g)
    expect(g.line()).toBe(RESULT.right)
    expect(g.state()).toMatchObject({ level: 1, climb: 0, stars: 0, met: [1] })
  })
})

it('says what the job is, for a screen reader', () => {
  expect(start(1).said()).toMatch(
    /^By flyer, or by online post\? Flyers reach 200 more people every day/,
  )
  expect(start(5).said()).toContain('The days go from 1 to 14.')
})

keepsTheRules(
  'rumor-mill',
  RUMOR,
  words,
  (g) => {
    const w = g.work<Work>()
    if (w?.kind === 'day') g.press(DAY)
    else
      [0, 1, 2, 3].forEach((i) => {
        const on = (w?.kind === 'send' ? w.cards : [[], []]) as readonly (readonly number[])[]
        const at: Card | null = on[0]?.includes(i) ? 0 : on[1]?.includes(i) ? 1 : null
        if (at === null) g.press(ticket(g, i).node.getAttribute('aria-label') ?? '')
      })
    if (w?.kind === 'send') {
      // Something is done in any case.
      const name = (): string => ticket(g, 0).node.getAttribute('aria-label') ?? ''
      g.press(name())
      if (name().endsWith('not sent yet')) g.press(name())
    }
  },
  { world: 9, cast: People9.CAST, board: true },
)
