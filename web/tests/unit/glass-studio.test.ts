// specs/stalls/w09-glass-studio.md §2 to §6: the Glass Studio as it is played.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { People9 } from '../../src/places/world-09/people.js'
import { hoursAlone, namedAt } from '../../src/stalls/glass-studio/curve.ts'
import {
  coolAt,
  graphOf,
  heatNameAt,
  meets,
  numbered,
  offAt,
  signAt,
  type Graph,
} from '../../src/stalls/glass-studio/graph.ts'
import { art } from '../../src/stalls/glass-studio/lessons.ts'
import * as part from '../../src/stalls/glass-studio/open.ts'
import { pillsOf } from '../../src/stalls/glass-studio/pills.ts'
import { planOf } from '../../src/stalls/glass-studio/plan.ts'
import { ROUNDS } from '../../src/stalls/glass-studio/rounds.ts'
import {
  heatAt,
  judge,
  lastOf,
  moved,
  openingOf,
  spotsOf,
  type Plan,
  type Round,
} from '../../src/stalls/glass-studio/rules.ts'
import { GLASS_STUDIO } from '../../src/stalls/glass-studio/view.ts'
import * as words from '../../src/stalls/glass-studio/words.ts'
import type { Work } from '../../src/stalls/glass-studio/work.ts'
import { LESSON_MS } from '../../src/stalls/bakery/view/lesson.js'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { wide } from '../../src/stalls/shop/pen.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import { calcAt } from '../../src/tools/place.ts'
import { NONE, viewOf } from '../culture-stand.ts'
import {
  AGAIN,
  COOL_IT,
  CRACKED,
  DOT,
  find,
  LATE,
  NEXT,
  planNow,
  RIGHT,
  setPlan,
} from '../glass-play.ts'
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

const first = (level: Level): Round => {
  const r = ROUNDS.pool(level).find((q) => q.id === ROUNDS.fixed[level])
  if (!r) throw new Error('no such round')
  return r
}
const vase = (): Round => {
  const r = ROUNDS.pool(1).find((q) => q.id.startsWith('vase: 50 to 700, 200'))
  if (!r) throw new Error('no vase')
  return r
}
const start = (r: Round, more: Open = {}): Stand =>
  open(part, { window: WINDOWS.wide, kept: kept(r.level, r.id), ...more })
const svg = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
const layer = (g: Stand): string =>
  [...(g.root.getElementById('art')?.querySelectorAll('text:not([aria-hidden])') ?? [])]
    .map((t) => t.textContent)
    .join('|')
const settle = (g: Stand): void => {
  g.press(COOL_IT)
  run(0.7)
  g.tap([400, 300])
  run(0.1)
}
const plain = (s: string): string => s.replaceAll('\u00a0', ' ')
const best = (r: Round): Plan => {
  const p = find(r, 'whole')
  if (!p) throw new Error('it can’t be won')
  return p
}

keepsTheRules(
  'glass-studio',
  GLASS_STUDIO,
  words,
  (g) => {
    const key = (name: string): void => {
      g.key(DOT).node.dispatchEvent(
        new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }),
      )
      run(0.04)
    }
    key('ArrowRight')
  },
  {
    ...{ world: 9, cast: People9.CAST, board: true, live: true, wordy: 13 },
    openings: { 2: words.openingOf(first(2)) },
    called: { submit: COOL_IT, next: NEXT, again: AGAIN },
    goalAlone: [4],
    owned: ['Melt it and try again'],
    says: new RegExp(`${RIGHT.source}|${CRACKED.source}|${LATE.source}`),
  },
)

describe('dragging (GL-03)', () => {
  for (const [shape, window] of Object.entries(WINDOWS)) {
    it(`takes a dot from beside it and lets it go where it snaps, in a ${shape} window`, () => {
      const r = vase()
      const g = start(r, { window })
      const [a, b] = g.all(DOT).map((k) => k.middle)
      if (!a || !b) throw new Error('no dots')
      const view = viewOf(window, NONE)
      const at = planOf(view, shapeOf(window[0], window[1]))
      const q = graphOf(at.graph, at.notch, r)
      const px = (h: number, t: number): readonly [number, number] => [
        (q.x(h) - view.left) / view.dp,
        (q.y(t) - view.top) / view.dp,
      ]
      // Off its middle, as fingers are: the dot keeps so far from the finger.
      const [x, y] = px(4, 700)
      g.drag([a[0] + 7, a[1] - 9], [x + 7, y - 9])
      expect(planNow(g)[0]).toEqual({ h: 4, t: 700 })
      const [ex, ey] = px(7, 100)
      g.drag([b[0] - 6, b[1] + 5], [ex - 6, ey - 60])
      expect(planNow(g)).toEqual([
        { h: 4, t: 700 },
        { h: 7, t: 100 },
      ])
      expect(g.work<Work>()?.plan).toEqual(planNow(g))
      expect(g.played).toEqual(expect.arrayContaining(['lift', 'hover', 'peg']))
    })
  }
  it('says the hour and the heat beside the finger while it is held, and writes nothing until it is let go', () => {
    const g = start(vase())
    const [a] = g.all(DOT).map((k) => k.middle)
    if (!a) throw new Error()
    const wrote = g.wrote.length
    g.send('down', a)
    g.send('move', [a[0] + 60, a[1] - 40])
    run(0.1)
    expect(layer(g)).toMatch(/\|hour \d+½?, \d+°$/)
    expect(g.wrote.length).toBe(wrote)
    g.send('cancel', a)
    run(0.1)
    expect(layer(g)).not.toMatch(/\|hour \d+½?, \d+°$/)
    // It stays where it had got to.
    expect(g.work<Work>()?.plan).toEqual(planNow(g))
  })
  it('takes nothing far from a dot, and the start stays where it is', () => {
    const g = start(vase())
    const was = planNow(g)
    g.drag([400, 110], [500, 200])
    expect(planNow(g)).toEqual(was)
  })
})

describe('what comes of it (§3)', () => {
  it.each(LEVELS.map((l) => [l] as const))(
    'level %i: cracks as it opens, is given back, and comes out whole and onto the shelf',
    (level) => {
      const r = first(level)
      const g = start(r)
      expect(plain(g.goal())).toBe(plain(words.goalOf(r)))
      settle(g)
      expect(g.line()).toMatch(CRACKED)
      expect(plain(g.line())).toBe(plain(words.lineOf(r, openingOf(r))))
      expect(svg(g)).toContain('id="bits-')
      expect(g.labels()).toContain('Melt it and try again')
      g.press('Melt it and try again')
      run(0.6)
      expect(planNow(g)).toEqual(openingOf(r))
      expect(svg(g)).not.toContain('id="bits-')
      const plan = best(r)
      setPlan(g, plan)
      settle(g)
      expect(g.line()).toMatch(RIGHT)
      expect(g.line()).toBe(words.lineOf(r, plan))
      // Every stretch says what it came to, and the pieces are out of the kiln.
      expect(layer(g).match(/° an hour/g)?.length).toBeGreaterThanOrEqual(
        plan.length + r.bands.length,
      )
      g.press('Again')
      expect(planNow(g)).toEqual(openingOf(r))
    },
  )
  it('late: whole, and the plan stays for another go', () => {
    const r = vase()
    const g = start(r)
    const late: Plan = [
      { h: 4, t: 700 },
      { h: 9, t: 100 },
    ]
    setPlan(g, late)
    settle(g)
    expect(g.line()).toBe('It came out whole, but at hour 9. The shop opened at 8.')
    expect(svg(g)).not.toContain('id="bits-')
    g.press('Again')
    expect(planNow(g)).toEqual(late)
  })
  it('level 3: only the piece it is too fast for breaks, and the other is seen whole', () => {
    const g = start(first(3))
    expect(svg(g)).toContain('whole-vase')
    settle(g)
    expect(g.line()).toMatch(/^The vase cracked/)
    expect(svg(g)).toContain('bits-vase')
    expect(svg(g)).not.toContain('bits-bowl')
    g.press(AGAIN)
    setPlan(g, [
      { h: 4, t: 700 },
      { h: 7, t: 100 },
    ])
    settle(g)
    expect(g.line()).toMatch(/^The bowl cracked/)
    expect(svg(g)).toContain('bits-bowl')
    expect(svg(g)).not.toContain('bits-vase')
  })
  it('stops on a tick, where the clock, the heat and the dot all say the same', () => {
    for (const level of LEVELS) {
      const r = first(level)
      const g = start(r)
      settle(g)
      const [, hour = '', half, heat = ''] = /hour (\d*)(½?)\|(\d+)°/.exec(layer(g)) ?? []
      const v = judge(r, openingOf(r))
      const at = Number(hour || 0) + (half ? 0.5 : 0)
      // An hour into the first stretch, or an hour after the gas went off.
      expect(at).toBe(v.kind === 'alone' ? lastOf(openingOf(r)).h + 1 : 1)
      expect(Number(heat)).toBe(Math.round(heatAt(r, openingOf(r), at)))
      g.game.stop()
    }
  })
  it('never says what a stretch comes to an hour before the run, but in the limits', () => {
    for (const level of LEVELS) {
      const r = first(level)
      const g = start(r)
      const limits = r.bands.flatMap((b) => b.each).length
      expect(layer(g).match(/° an hour/g)).toHaveLength(limits)
      expect(g.said()).not.toMatch(/about|= /)
      g.game.stop()
    }
  })
  it('the shelf holds six, and goes on being filled', () => {
    const g = open(part, { window: WINDOWS.wide })
    const shelf = (): number =>
      (g.root.querySelectorAll('#art > g')[1]?.innerHTML.match(/id="whole-/g) ?? []).length
    for (let n = 1; n <= 8; n++) {
      const { level, id } = g.state()['unfinished'] as { level: Level; id: string }
      const r = ROUNDS.pool(level).find((q) => q.id === id)
      if (!r) throw new Error()
      setPlan(g, best(r))
      settle(g)
      expect(g.line()).toMatch(RIGHT)
      expect(shelf()).toBeGreaterThanOrEqual(Math.min(6, n))
      expect(shelf()).toBeLessThanOrEqual(6)
      g.press(NEXT)
      run(0.3)
    }
    expect((g.state() as { level: number }).level).toBe(3)
  })
  it('takes 3 to 8 seconds, and hears every hour', () => {
    for (const level of [1, 2, 3, 4, 5] as const) {
      const g = start(first(level))
      setPlan(g, best(first(level)))
      g.press(COOL_IT)
      let t = 0
      while (!g.labels().some((l) => NEXT.test(l)) && t < 12) {
        run(0.1)
        t += 0.1
      }
      expect(t, `level ${String(level)}`).toBeGreaterThan(3)
      expect(t, `level ${String(level)}`).toBeLessThan(8)
      expect(g.played.filter((s) => s === 'tick').length).toBeGreaterThanOrEqual(5)
      expect(g.played).toEqual(expect.arrayContaining(['steam', 'stone', 'hop', 'shine']))
      g.game.stop()
    }
    const g = start(first(1))
    g.press(COOL_IT)
    run(5)
    expect(g.played).toEqual(expect.arrayContaining(['steam', 'snap', 'tumble']))
  })
})

describe('the gas runs out (GL-22, GL-23)', () => {
  it('level 4 draws what it does on its own, and its heat every hour', () => {
    const g = start(first(4))
    expect(layer(g)).toMatch(/\|700°\|.*\|550°\|438°\|353°\|290°\|cools on its own\|gas off/)
    setPlan(g, [
      { h: 4, t: 700 },
      { h: 6, t: 500 },
    ])
    for (const t of ['500°', '400°', '325°', '269°']) expect(layer(g)).toContain(t)
  })
  it('level 5 draws none of it, has the rule with one live number, and draws it all once it has run', () => {
    const r = first(5)
    const g = start(r)
    expect(layer(g)).toContain('100 + (|700|− 100)|×|(3/4)|hours')
    expect(layer(g)).not.toMatch(/550°|cools on|438°|Gas runs out/)
    setPlan(g, [
      { h: 2, t: 800 },
      { h: 5, t: 600 },
    ])
    expect(layer(g)).toContain('100 + (|600|− 100)|×|(3/4)|hours')
    settle(g)
    expect(plain(g.line())).toBe(
      'It cracked on its own. In the first hour with no gas it dropped from 600° to 475°. That’s 125°, and it can only take 100°.',
    )
    expect(layer(g)).toContain('475°')
    expect(g.said()).toContain('hour by hour: 600°, 475°.')
    // Given back, it is hidden again.
    g.press(AGAIN)
    run(0.7)
    expect(layer(g)).not.toMatch(/475°|cools on/)
    // A crack before the gas goes off shows none of it either, and says none of it.
    setPlan(g, [
      { h: 1, t: 700 },
      { h: 5, t: 500 },
    ])
    settle(g)
    expect(g.line()).toMatch(/^It cracked here/)
    expect(layer(g)).not.toMatch(/400°\|.*400°|325°|cools on/)
    expect(g.said()).not.toMatch(/no gas|325/)
  })
  it('level 5: whole but later than it had to be is no right one, and shows what it did', () => {
    const r = first(5)
    const g = start(r)
    const late: Plan = [
      { h: 2, t: 800 },
      { h: 7, t: 400 },
    ]
    setPlan(g, late)
    settle(g)
    expect(g.line()).toBe(
      'It came out whole, but the gas burned 2 hours longer than it had to. How hot can the bowl be when the gas goes off?',
    )
    for (const t of ['325°', '269°', 'cools on its own']) expect(layer(g)).toContain(t)
    expect(g.state()['fall']).toBe(1)
    g.press('Again')
    expect(planNow(g)).toEqual(late)
  })
  it('the day after, the kiln says how hot the rule has it then', () => {
    for (const level of [4, 5] as const) {
      const r = first(level)
      const g = start(r)
      const plan = best(r)
      setPlan(g, plan)
      settle(g)
      const heat = Math.round(heatAt(r, plan, 24))
      expect(heat).toBeGreaterThan(100)
      expect(layer(g)).toContain(`next day|${String(heat)}°`)
      g.game.stop()
    }
  })
  it('says the rule to a screen reader, and not what it comes to', () => {
    const g = start(first(5))
    expect(g.said()).toContain('is 100 plus (700 minus 100) times 3/4 to the power of the hours')
    expect(g.said()).not.toContain('550')
  })
})

describe('a second tap (SH-04)', () => {
  it.each([
    ['Next', NEXT],
    ['Again', AGAIN],
  ] as const)('on %s doesn’t spend the round that comes', (_, name) => {
    const g = start(vase())
    settle(g)
    g.press(name)
    const id = (g.state()['unfinished'] as { id: string }).id
    for (let n = 0; n < 3; n++) {
      run(0.1)
      g.press(COOL_IT)
      expect(g.state()['unfinished']).toMatchObject({ id })
      expect(g.labels().some((l) => COOL_IT.test(l))).toBe(true)
    }
    // A press after that is one.
    run(0.4)
    g.press(COOL_IT)
    expect(g.state()['unfinished']).toBeNull()
  })
  it('and once a dot has moved nothing is held back', () => {
    const g = start(vase())
    settle(g)
    g.press(NEXT)
    g.key(DOT).node.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }),
    )
    g.press(COOL_IT)
    expect(g.state()['unfinished']).toBeNull()
  })
  it('the first round that is opened can be tried at once', () => {
    const g = start(vase())
    g.press(COOL_IT)
    expect(g.state()['unfinished']).toBeNull()
  })
})

it('GL-30, GL-31: a page has drawn all of it before it stands still', () => {
  const at = { x: 0, y: 0, w: 400, h: 300 }
  for (const [book, pages] of words.LESSONS.entries())
    for (const page of pages.keys())
      expect(art(book, page, at, LESSON_MS, false), `${String(book)}, ${String(page)}`).toBe(
        art(book, page, at, 0, true),
      )
})

describe('by keys and by ear (GL-41)', () => {
  it('has a button for each dot, which the arrow keys move', () => {
    const g = start(first(2))
    expect(g.labels().filter((l) => DOT.test(l))).toEqual([
      'Bend 1: hour 2½, 650°. The arrow keys move it',
      'Bend 2: hour 4½, 350°. The arrow keys move it',
      'Cool enough to hold: hour 7, 100°. The arrow keys move it',
    ])
    const key = (k: string): void => {
      g.key(/^Bend 1/).node.dispatchEvent(
        new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }),
      )
    }
    key('ArrowUp')
    expect(g.said()).toBe('hour 2½, 700°. 200° in 2½ hours, then 350° in 2 hours')
    key('ArrowLeft')
    expect(planNow(g)[0]).toEqual({ h: 2, t: 700 })
    // The end only goes along.
    g.key(/^Cool enough/).node.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }),
    )
    expect(planNow(g)[2]).toEqual({ h: 7, t: 100 })
  })
  it('hears the job, the limits and the plan, and then every stretch and what it came to', () => {
    const g = start(vase())
    const heard = plain(g.said())
    expect(heard).toContain('Above 700° it cracks if it cools faster than 50° an hour.')
    expect(heard).toContain('The shop opens at hour 8.')
    expect(heard).toContain('The plan now: 400° in 4 hours, then 400° in 4 hours.')
    settle(g)
    expect(g.said()).toContain('The plan was 400° in 4 hours, 100° an hour, then')
    expect(g.said()).toContain('It cracked here.')
  })
  it('with reduce motion on nothing shakes, and all of it is there at once', () => {
    const g = start(vase(), { calm: true })
    g.press(COOL_IT)
    run(9)
    expect(g.line()).toMatch(CRACKED)
    const now = svg(g)
    run(1)
    expect(svg(g)).toBe(now)
  })
  it('the keeper is glad only once all of it has been shown, whatever the window does meanwhile', () => {
    // The people have a canvas to be drawn on here.
    const pen = new Proxy({}, { get: () => () => undefined, set: () => true })
    const real = HTMLCanvasElement.prototype.getContext
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
      this: HTMLCanvasElement,
      ...of: unknown[]
    ) {
      return /people|keeper/.test(this.id)
        ? pen
        : (real as (...a: unknown[]) => null).apply(this, of)
    } as unknown as typeof real)
    const seen = vi.spyOn(People9, 'draw').mockImplementation(() => undefined)
    const g = start(vase())
    setPlan(g, best(vase()))
    const moods = (): (string | undefined)[] => {
      seen.mockClear()
      window.dispatchEvent(new Event('resize'))
      run(0.1)
      return [...new Set(seen.mock.calls.map(([, , pose]) => pose?.mood))]
    }
    g.press(COOL_IT)
    run(1.5)
    expect(moods()).toEqual(['calm'])
    run(9)
    expect(moods()).toContain('glad')
  })
  it('its buttons say what they do now', () => {
    const g = start(first(3))
    expect(g.labels()).toContain('Cool them')
    g.press('Cool them')
    expect(g.labels()).not.toContain('Cool them')
    expect(g.root.getElementById('ui')?.textContent).toContain('Cooling')
    run(9)
    expect(g.labels()).toContain('Next two')
  })
})

describe('on the graph (GL-02, GL-04, GL-40)', () => {
  const PLAYED = [
    [927, 400],
    [830, 830],
    [1000, 900],
    [412, 915],
  ] as const
  const at = (window: readonly [number, number], r: Round): Graph => {
    const p = planOf(viewOf(window, NONE), shapeOf(window[0], window[1]))
    return graphOf(p.graph, p.notch, r)
  }
  it('HS-20a: an open calculator hides none of it in the windows it is played in', () => {
    for (const window of PLAYED) {
      const view = viewOf(window, NONE)
      const p = planOf(view, shapeOf(window[0], window[1]))
      const { x, y, w, h } = calcAt(window[0], window[1], NONE)
      const calc = { x: x * view.dp, y: y * view.dp, w: w * view.dp, h: h * view.dp }
      expect(meets(calc, p.graph), window.join(' by ')).toBe(false)
      expect(meets(calc, p.buttons.submit)).toBe(false)
    }
  })
  it.each([568, 630, 692, 754, 816, 878, 940])(
    'there is room for the limits and the rule in every low window, with a notch or none: %i wide',
    (w) => {
      const notch = { top: 0, right: 47, bottom: 21, left: 47 }
      for (let h = 320; h <= 420; h += 3)
        for (const safe of [NONE, notch]) {
          const p = planOf(viewOf([w, h], safe), shapeOf(w, h))
          for (const level of [2, 3, 5] as const) {
            const [r] = ROUNDS.pool(level)
            if (!r) throw new Error('no round')
            expect(() => graphOf(p.graph, p.notch, r), [w, h].join(' by ')).not.toThrow()
          }
        }
    },
  )
  it('HS-20a: in small windows too it leaves the rule of level 5 to be copied', () => {
    for (const window of [...PLAYED, [640, 360], [360, 640]] as const) {
      const view = viewOf(window, NONE)
      const { x, y, w, h } = calcAt(window[0], window[1], NONE)
      const calc = { x: x * view.dp, y: y * view.dp, w: w * view.dp, h: h * view.dp }
      for (const r of ROUNDS.pool(5)) {
        const { rule } = at(window, r)
        if (!rule) throw new Error('no rule')
        // All but the words over it, which an open calculator lies on in a low upright window.
        const head = 3 + rule.of * 1.15 * rule.head.length
        const own = { ...rule, y: rule.y + head, h: rule.h - head }
        expect(meets(calc, own), `${window.join(' by ')}: ${r.id}`).toBe(false)
      }
    }
  })
  it('a heat by the gas going off very hot is on neither the graph’s name nor its sign', () => {
    for (const window of [...PLAYED, [640, 360], [667, 375], [360, 640]] as const)
      for (const level of [4, 5] as const)
        for (const r of ROUNDS.pool(level))
          for (const [h, t] of [
            [1, 900],
            [1, 850],
            [3, 900],
            [4, 850],
          ] as const) {
            const g = at(window, r)
            const plan = [
              { h: 0.5, t: 900 },
              { h, t },
            ]
            const over = [heatNameAt(g, r), signAt(g, r)].filter((q) => q !== null)
            for (const { word } of hoursAlone(g, r, plan))
              for (const q of over)
                if (word) expect(meets(word, q), `${window.join(' by ')}: ${r.id}`).toBe(false)
          }
  })
  it('the limits and the rule stand the same after a run as before it', () => {
    for (const window of PLAYED)
      for (const level of [3, 5] as const) {
        const r = first(level)
        const g = start(r, { window })
        const column = (): string | undefined => g.root.querySelectorAll('#art > g')[2]?.innerHTML
        const was = column()
        setPlan(g, best(r))
        settle(g)
        expect(column()).toBe(was)
        g.game.stop()
      }
  })
  it('GL-02: the numbers of the hours never touch', () => {
    for (const window of [...PLAYED, [320, 568], [360, 640], [568, 320], [640, 360]] as const)
      for (const r of LEVELS.flatMap((l) => ROUNDS.pool(l))) {
        const g = at(window, r)
        const shown = numbered(g, r)
        const gap = g.x(shown[1] ?? 0) - g.x(shown[0] ?? 0)
        expect(
          gap - wide(String(shown.at(-1)), g.size),
          `${window.join(' by ')}: ${r.id}`,
        ).toBeGreaterThan(3)
      }
  })
  it('each limit says that it cracks, in its own band, past the last hour, in letters big enough', () => {
    for (const window of PLAYED)
      for (const r of LEVELS.flatMap((l) => ROUNDS.pool(l))) {
        const g = at(window, r)
        g.words.forEach((q, i) => {
          expect(q.lines.map((l) => l.words).join(' ')).toMatch(
            /cracks if it cools faster than \d+° an hour/,
          )
          for (const l of q.lines) expect(l.size).toBeGreaterThanOrEqual(12)
          expect(q.rect.x, r.id).toBeGreaterThan(g.x(r.end) + g.r * 0.4)
          expect(q.rect.y).toBeGreaterThanOrEqual((g.deep[i - 1] ?? g.top) + 2)
          expect(q.rect.y + q.rect.h).toBeLessThanOrEqual((g.deep[i] ?? g.floor) - 2)
        })
      }
  })
  it.each(PLAYED.map((w) => [w.join(' by '), w] as const))(
    'nothing lies on anything, whatever the plan is: %s',
    (_, window) => {
      let s = 7
      const rnd = (): number => (s = (s * 16807) % 2147483647) / 2147483647
      const bad = new Map<string, number>()
      let all = 0
      for (const r of LEVELS.flatMap((l) => ROUNDS.pool(l)))
        for (let n = 0; n < 4; n++) {
          let p = openingOf(r)
          if (n)
            for (let k = 0; k < 8; k++)
              p = moved(r, p, Math.floor(rnd() * p.length), {
                h: rnd() * r.end,
                t: 100 + rnd() * 800,
              })
          const g = at(window, r)
          const curve = r.gas !== null && (!r.gas.ruled || n % 2 === 0)
          const pills = pillsOf(g, r, p, {
            rates: n % 3 ? [] : [...p.keys()],
            curve: curve ? r.end : 0,
          })
          const cool = coolAt(g, p)
          const named = curve ? namedAt(g, r, p) : null
          const other: (readonly [string, Rect])[] = [
            ...(cool ? [['cool', cool.rect] as const] : []),
            ...(named ? [['its name', named.rect] as const] : []),
            ...(r.gas ? [['gas off', offAt(g, p)] as const] : []),
            ...(g.rule ? [['the rule', g.rule] as const] : []),
            ...g.words.map((q) => ['a limit', q.rect] as const),
            ...spotsOf(p).map((q) => {
              const k = g.r * 0.8
              return ['a dot', { x: g.x(q.h) - k, y: g.y(q.t) - k, w: 2 * k, h: 2 * k }] as const
            }),
            ...(curve ? hoursAlone(g, r, p) : []).flatMap((q) =>
              q.word ? [['an hour', q.word] as const] : [],
            ),
          ]
          pills.forEach((q, i) => {
            all++
            const on = [
              ...pills.slice(i + 1).map((o) => ['a pill', o.rect] as const),
              ...other,
            ].find(([, o]) => meets(q.rect, o))
            if (on) bad.set(on[0], (bad.get(on[0]) ?? 0) + 1)
            expect(on?.[0], r.id).not.toBe('a limit')
          })
        }
      const n = [...bad.values()].reduce((a, b) => a + b, 0)
      expect(n / all, JSON.stringify([...bad])).toBeLessThan(0.03)
    },
  )
  it('the hand of the first move covers no pill and no limit', () => {
    const g = open(part, { window: WINDOWS.wide })
    run(2)
    expect(g.root.getElementById('ghost')?.innerHTML).toMatch(/^<g/)
    const [end] = g.all(DOT)
    expect(lastOf(planNow(g))).toEqual({ h: 4, t: 100 })
    if (!end) throw new Error()
    g.tap(end.middle)
    run(0.1)
    expect(g.root.getElementById('ghost')?.innerHTML).toBe('')
  })
})
