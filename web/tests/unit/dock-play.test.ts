// specs/stalls/w04-loading-dock.md LD-51: a round by taps alone, by drags and by keyboard alone, on the stall as it opens.
import { describe, expect, it, vi } from 'vitest'
import {
  freshState,
  LEVELS,
  newBoard,
  readState,
  roundFor,
  serializeState,
  share,
  startAtLevel,
  withUnfinished,
  type DockState,
  type Level,
} from '../../src/stalls/loading-dock/logic/index.ts'
import { open } from '../../src/stalls/loading-dock/open.ts'
import { BREATH, END, lifting } from '../../src/stalls/loading-dock/view/beats.js'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { drawn, middle, more, onStand, openOn, size, type Stand } from '../canvas-stand.ts'

const DAY = '2000-01-01'
interface Setup extends Stand {
  state(): DockState
}
function setup(level: Level | null = null, text: string | null = null, calm = false): Setup {
  const s = openOn(
    { open },
    text ?? (level === null ? null : serializeState(startAtLevel(freshState(), level, DAY))),
    calm,
  )
  return { ...s, state: () => readState(s.text()!)! }
}
onStand()

/** What is kept of the round on the dock. */
const board = (s: Setup) => {
  const kept = s.state().unfinished?.written
  return kept && { lifts: kept.lifts, set: kept.set, over: kept.over }
}
const PLACES = [/^ones/, /^tens/, /^hundreds/]
/** Sets the wheels by keys, each to its digit. */
const dial = (s: Setup, n: number): void => {
  String(n)
    .split('')
    .reverse()
    .forEach((d, i) => {
      if (!s.key(PLACES[i]!).disabled) s.press(PLACES[i]!, d)
    })
}
const lift = (s: Setup, n: number, ms = 2200): void => {
  dial(s, n)
  s.click(/^Lift/)
  vi.advanceTimersByTime(ms)
}

/** Whether a button does what it says now. One that only waits keeps the focus. */
const live = (s: Setup, name: string | RegExp): boolean => {
  const b = s.key(name)
  return !b.disabled && b.getAttribute('aria-disabled') !== 'true'
}
const over = (s: Setup): boolean => s.names().includes('Next load')

/** Every number that shows on the dock, frame by frame: on the signs, and on the trucks' plates. */
function watch(trucks: number): { read(): { signs: number[]; plates: number[] } } {
  const spy = vi.mocked(HTMLCanvasElement.prototype.getContext)
  const make = spy.getMockImplementation()!
  const now: string[] = []
  spy.mockImplementation(function (this: HTMLCanvasElement) {
    const pen = make.call(this, '2d') as unknown as object
    if (this.id !== 'live') return pen as never
    return new Proxy(pen, {
      get(o, k, r) {
        if (k === 'clearRect') return () => void (now.length = 0)
        if (k === 'fillText') return (t: string) => void now.push(t)
        return Reflect.get(o, k, r) as unknown
      },
      set: (o, k, v) => Reflect.set(o, k, v),
    }) as never
  })
  return {
    read() {
      // The signs are drawn first, and then the trucks. With nothing left there is no sign.
      const all = now.filter((t) => /^\d+$/.test(t)).map(Number)
      const plates = all.length >= trucks ? all.slice(-trucks) : []
      return { signs: all.slice(0, all.length - plates.length), plates }
    },
  }
}
const timing = (good = true, trucks = 4, opens = true) => lifting({ trucks, opens, good })
/** A save with this load on the dock, that counts. */
const withLoad = (crates: number, trucks: number, level: Level = 3): string => {
  const round = roundFor(level, { crates, trucks })
  const state = { ...startAtLevel(freshState(), level, DAY), met: LEVELS }
  const job = { round, first: false, counts: 'all' as const }
  return serializeState(withUnfinished(state, job, newBoard(round)))
}

describe('Loading Dock, played', () => {
  it('LD-16: the first round ever, by taps: the lever, three on the wheel that is open, the lever, and it is done', () => {
    const s = setup()
    expect(s.said()).toBe(
      'Help Mary load every truck the same. 52 crates, 4 trucks. They stand as 40 and 12. First share 40 between 4 trucks.',
    )
    expect(s.names()).toEqual([
      'Learn how',
      'tens, rows: 1',
      'ones, single crates: 0',
      'Lift 10 each',
    ])
    s.tap(...middle(s.box(/^Lift/)))
    expect(board(s)).toEqual({ lifts: [10], set: 0, over: 0 })
    expect(s.said()).toBe('Good. 10 each. Now share 12 between 4 trucks.')
    vi.advanceTimersByTime(1300)
    expect(drawn).toContain('Good. Now share 12.')
    // LD-05: 12 for 4 trucks: not one row of ten goes round, so only the ones are open.
    expect(s.key('tens, rows: shut').disabled).toBe(true)
    s.tap(...more(s.box(/^tens/)))
    expect(board(s)).toMatchObject({ set: 0 })
    expect(live(s, 'Lift')).toBe(false)
    const ones = more(s.box(/^ones/))
    for (let i = 0; i < 3; i++) s.tap(...ones)
    expect(s.said()).toBe('3 each')
    s.tap(...middle(s.box(/^Lift/)))
    expect(over(s)).toBe(false)
    vi.advanceTimersByTime(1000)
    // LD-07: nobody has to say so.
    expect(over(s)).toBe(true)
    expect(s.names()).toEqual(['Learn how', 'Next load', 'Load it again'])
    expect(s.state()).toMatchObject({ unfinished: null, met: [1], climb: 0 })
    expect(s.said()).toBe('Fair and square. 10 + 3 = 13. 52 ÷ 4 = 13.')
    vi.advanceTimersByTime(7000)
    s.tap(...middle(s.box('Next load')))
    expect(s.state().unfinished).toMatchObject({ round: { level: 1, set: 0 }, counts: 'all' })
    expect(s.sounds).toEqual(
      expect.arrayContaining(['peg', 'press', 'clack', 'thump', 'jug', 'write', 'proper']),
    )
  })

  it('LD-06, CW-03: level 3 by keyboard alone, with the space bar on the lever', () => {
    const s = setup(3)
    expect(s.names()).toContain('hundreds, stacks: shut')
    s.key(/^tens/).focus()
    s.press(/^tens/, '3')
    expect(s.names()).toContain('Lift 30 each')
    s.press(/^tens/, ' ')
    expect(board(s)).toEqual({ lifts: [30], set: 0, over: 0 })
    expect(s.said()).toBe('Good. 30 each. Now share 17 between 4 trucks.')
    // The focus stays where it was, until that wheel is shut.
    expect(s.focused()).toBe('tens, rows: 3')
    vi.advanceTimersByTime(1000)
    expect(s.focused()).toBe('ones, single crates: 0')
    // The keys go past the wheels that are shut.
    s.press(/^ones/, 'ArrowLeft')
    expect(s.focused()).toBe('ones, single crates: 0')
    s.press(/^ones/, 'ArrowUp')
    s.press(/^ones/, '4')
    s.key(/^Lift/).focus()
    s.click('Lift 4 each')
    expect(s.said()).toBe('4 each')
    vi.advanceTimersByTime(1000)
    expect(s.focused()).toBe('Next load')
    expect(s.said()).toBe("Only 1 left. That can't go round. 30 + 4 = 34. 137 ÷ 4 = 34 R 1.")
    vi.advanceTimersByTime(500)
    s.click('Next load')
    expect(s.focused()).toMatch(/^(hundreds|tens)/)
    expect(s.state()).toMatchObject({ level: 3, climb: 1 })
  })

  it('LD-06: the lever is pulled down by a drag, and let go halfway it lifts nothing', () => {
    const s = setup()
    const { x: left, y: top, w, h } = s.box(/^Lift/)
    const [x, y] = [left + w / 2, top + h * 0.2]
    s.drag([x, y], [x, y + 20])
    expect(board(s)).toEqual({ lifts: [], set: 10, over: 0 })
    s.drag([x, y], [x + 60, y + 4])
    expect(board(s)).toEqual({ lifts: [], set: 10, over: 0 })
    // It goes off on the way down, once, and lifting the finger does nothing more.
    s.drag([x, y], [x + 6, y + h * 0.5])
    expect(board(s)).toEqual({ lifts: [10], set: 0, over: 0 })
    vi.advanceTimersByTime(2200)
    expect(board(s)).toEqual({ lifts: [10], set: 0, over: 0 })
    // A tap that slides a little is still a tap.
    s.press(/^ones/, '1')
    s.drag([x, y], [x + 4, y + 9])
    expect(board(s)).toEqual({ lifts: [10, 1], set: 0, over: 0 })
  })

  it('LD-03: too many: it is said, it all goes back, and the wheels stay, one tap from fewer', () => {
    const s = setup(3)
    s.press(/^tens/, '4')
    s.click(/^Lift/)
    expect(s.said()).toBe('Not enough for that. 4 × 40 is 160, and there are 137.')
    expect(board(s)).toEqual({ lifts: [], set: 40, over: 1 })
    vi.advanceTimersByTime(1800)
    expect(drawn).toContain('Not enough for that.')
    // The lever waits for another number, so there is one thing to do next: turn a wheel.
    expect(live(s, /^Lift/)).toBe(false)
    s.tap(...middle(s.box(/^Lift/)))
    s.press(/^tens/, ' ')
    expect(board(s)).toEqual({ lifts: [], set: 40, over: 1 })
    // It is so after a reload too.
    expect(live(setup(null, s.text()), /^Lift/)).toBe(false)
    const { x, y, w, h } = s.box(/^tens/)
    s.tap(x + w / 2, y + h * 0.75)
    expect(s.names()).toContain('Lift 30 each')
    s.click('Lift 30 each')
    vi.advanceTimersByTime(1000)
    lift(s, 4)
    expect(s.state()).toMatchObject({ climb: 1, fall: 0 })
  })

  it('LD-13: at level 1 the whole answer at once is no mistake: the pile that comes first is named', () => {
    const s = setup()
    s.press(/^ones/, '3')
    s.click('Lift 13 each')
    expect(s.said()).toBe('First share 40. Between 4 trucks.')
    expect(board(s)).toEqual({ lifts: [], set: 13, over: 0 })
    vi.advanceTimersByTime(1900)
    expect(drawn).toContain('First share 40.')
    expect(drawn).not.toContain('Not enough for that.')
    s.press(/^ones/, '0')
    s.click('Lift 10 each')
    vi.advanceTimersByTime(1100)
    lift(s, 3)
    expect(over(s)).toBe(true)
  })

  it('LD-03: from the lever the keys go to the wheel that made it too many', () => {
    const s = setup(3)
    s.press(/^ones/, '9')
    s.press(/^tens/, '9')
    s.key(/^Lift/).focus()
    s.click(/^Lift/)
    vi.advanceTimersByTime(1900)
    expect(s.focused()).toBe('tens, rows: 9')
  })

  it('LD-08: four pulls for two digits are right at first try, five are a miss, and nobody is told', () => {
    for (const [all, right] of [
      [[10, 10, 10, 4], true],
      [[40, 50, 30, 4], true],
      [[10, 10, 10, 2, 2], false],
      [[40, 50, 60, 30, 4], false],
    ] as const) {
      const s = setup(null, withLoad(137, 4))
      for (const n of all) lift(s, n)
      expect(over(s)).toBe(true)
      expect(s.said()).toMatch(/^Only 1 left/)
      expect(s.state()).toMatchObject(right ? { climb: 1, fall: 0 } : { climb: 0, fall: 1 })
      vi.advanceTimersByTime(500)
      s.click('Load it again')
      expect(s.state().unfinished).toMatchObject({ counts: right ? 'nothing' : 'all' })
      expect(s.state().unfinished?.round.load).toEqual({ crates: 137, trucks: 4 })
      s.game.stop()
    }
  })

  it('LD-02, LD-06: the wheels and the lever are free as soon as the crates are down, while the hooks go home', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    s.click(/^Lift/)
    const { free, total } = timing()
    expect(total).toBeGreaterThan(free + 200)
    vi.advanceTimersByTime(free - 30)
    expect([/^ones/, /^Lift/].map((n) => live(s, n))).toEqual([false, false])
    vi.advanceTimersByTime(60)
    expect(live(s, /^ones/)).toBe(true)
    // The docket is still telling how 137 split, and the player is already on.
    s.tap(...more(s.box(/^ones/)))
    s.tap(...middle(s.box('Lift 1 each')))
    expect(board(s)).toEqual({ lifts: [30, 1], set: 0, over: 0 })
  })

  it('LD-19: what is tapped while the crane works is done as soon as it is free, all of it, in turn', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    const pull = middle(s.box(/^Lift/))
    s.tap(...pull)
    vi.advanceTimersByTime(60)
    s.sounds.length = 0
    // The lever tapped twice lifts nothing more, and a wheel that will be shut takes nothing.
    s.tap(...pull)
    s.tap(...more(s.box(/^tens/)))
    for (let i = 0; i < 3; i++) s.tap(...more(s.box(/^ones/)))
    expect(s.sounds).toEqual(Array(5).fill('tick'))
    expect(board(s)).toEqual({ lifts: [30], set: 0, over: 0 })
    // Kept as it is now, it comes back without them.
    expect(setup(null, s.text()).names()).toContain('ones, single crates: 0')
    vi.advanceTimersByTime(timing().free)
    expect(board(s)).toEqual({ lifts: [30], set: 3, over: 0 })
    expect(s.said()).toBe('3 each')
    // A whole lift, set and pulled while the one before is on its way: 17, then 5, then 1.
    s.tap(...pull)
    s.press(/^ones/, '1')
    s.press(/^ones/, ' ')
    expect(board(s)).toEqual({ lifts: [30, 3], set: 0, over: 0 })
    vi.advanceTimersByTime(timing().free + 60)
    expect(board(s)).toEqual({ lifts: [30, 3, 1], set: 0, over: 0 })
    vi.advanceTimersByTime(1000)
    expect(over(s)).toBe(true)
  })

  it('LD-19: a pull of the lever counts then too, and what was tapped before a lift was seen to run short doesn’t', () => {
    const s = setup(3)
    s.press(/^tens/, '4')
    s.click(/^Lift/)
    const { jerk, free } = timing(false)
    vi.advanceTimersByTime(300)
    s.tap(...more(s.box(/^ones/)))
    s.press(/^ones/, ' ')
    vi.advanceTimersByTime(jerk! - 300 + 60)
    s.press(/^tens/, '3')
    const { x, y, w, h } = s.box(/^Lift/)
    s.drag([x + w / 2, y + 20], [x + w / 2, y + 20 + h * 0.5])
    vi.advanceTimersByTime(free - jerk!)
    expect(board(s)).toEqual({ lifts: [30], set: 0, over: 1 })
  })

  it('CW-03: a finger that takes a wheel a moment too soon turns it from where it is once it is free', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    s.click(/^Lift/)
    const { free } = timing()
    const wheel = s.box(/^ones/)
    const [x, y] = middle(wheel)
    vi.advanceTimersByTime(free - 200)
    s.send('pointerdown', x, y - 40)
    s.send('pointermove', x, y - 20)
    vi.advanceTimersByTime(300)
    s.send('pointermove', x, y - 20)
    s.send('pointermove', x, y - 20 + wheel.h * 0.6 * 2)
    s.send('pointerup', x, y - 20 + wheel.h * 0.6 * 2)
    expect(board(s)).toEqual({ lifts: [30], set: 2, over: 0 })
  })

  it('LD-19: a swipe on a wheel while the crane works is kept like a tap, once a lift is seen to run short too', () => {
    const s = setup(3)
    const swipe = (name: RegExp, by: number) => {
      const wheel = s.box(name),
        [x, y] = middle(wheel)
      s.drag([x, y], [x, y + by])
    }
    s.press(/^tens/, '3')
    s.click(/^Lift/)
    vi.advanceTimersByTime(150)
    swipe(/^ones/, s.box(/^ones/).h * 0.4)
    swipe(/^tens/, s.box(/^tens/).h * 0.4)
    expect(s.sounds.slice(-2)).toEqual(['tick', 'tick'])
    vi.advanceTimersByTime(timing().free)
    const once = board(s)?.set ?? 0
    expect(once).toBeGreaterThan(0)
    s.press(/^ones/, '9')
    s.click('Lift 9 each')
    const { jerk, free } = timing(false)
    // Too soon to have seen it: not taken, and no click.
    s.sounds.length = 0
    swipe(/^ones/, -s.box(/^ones/).h * 0.4)
    expect(s.sounds).toEqual([])
    vi.advanceTimersByTime(jerk! + 60)
    swipe(/^ones/, -s.box(/^ones/).h * 0.4)
    vi.advanceTimersByTime(free - jerk!)
    expect(board(s)).toEqual({ lifts: [30], set: 9 - once, over: 1 })
  })

  it('LD-05: a finger on a wheel as it is shut turns nothing', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    s.click(/^Lift/)
    const [x, y] = middle(s.box(/^tens/))
    s.send('pointerdown', x, y - 40)
    vi.advanceTimersByTime(1400)
    s.send('pointermove', x, y + 60)
    s.send('pointerup', x, y + 60)
    expect(board(s)).toEqual({ lifts: [30], set: 0, over: 0 })
    expect(s.key(/^tens/).disabled).toBe(true)
  })

  it.each<[number, number, Level, boolean[]]>([
    [137, 4, 3, [false, true]],
    [899, 9, 3, [false]],
    [998, 2, 3, [false]],
    [75, 6, 2, [false, true]],
    [52, 4, 1, [false, true]],
    [90, 5, 1, [false]],
  ])(
    'LD-42, LD-45: the signs and the plates say what is there at every moment of any game, and add up: %i for %i',
    (crates, trucks, level, ways) => {
      const random = seededRandom(crates)
      const dock = watch(trucks)
      for (const calm of ways) {
        const s = setup(null, withLoad(crates, trucks, level), calm)
        let was = { each: 0, left: crates }
        const look = (ms: number): void => {
          for (let t = 0; t < ms; t += 68) {
            vi.advanceTimersByTime(68)
            const { signs, plates } = dock.read()
            const each = plates[0] ?? 0
            const left = signs.reduce((a, b) => a + b, 0)
            // The trucks roll off in the end.
            if (over(s)) return
            expect(each * trucks + left).toBe(crates)
            expect(plates).toEqual(each ? Array<number>(trucks).fill(each) : [])
            expect(each).toBeGreaterThanOrEqual(was.each)
            was = { each, left }
          }
        }
        look(100)
        for (let i = 0; i < 60 && !over(s); i++) {
          const most = Math.max(1, was.left / trucks)
          dial(s, 1 + Math.floor(random() * (i < 6 ? 1.25 : 0.6) * most))
          if (!live(s, /^Lift/)) s.press(/^ones/, 'ArrowUp')
          if (live(s, /^Lift/)) s.click(/^Lift/)
          look(random() * 1000)
          if (!over(s) && random() < 0.3) s.press(/^ones/, 'ArrowUp')
          look(1900)
        }
        expect(over(s)).toBe(true)
        const { left } = share({ crates, trucks })
        expect(s.said()).toMatch(left ? new RegExp(`^Only ${String(left)} left`) : /^Fair and/)
        s.game.stop()
      }
    },
  )

  it('GF-10: a round left in the middle of a lift comes back with it done, and every number so', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    s.click(/^Lift/)
    vi.advanceTimersByTime(400)
    s.game.rest()
    const dock = watch(4)
    const again = setup(null, s.text())
    vi.advanceTimersByTime(60)
    expect(dock.read()).toEqual({ signs: [17], plates: [30, 30, 30, 30] })
    expect(again.said()).toBe('30 on each truck. Now share 17 between 4 trucks.')
    again.press(/^ones/, '4')
    expect(setup(null, again.text()).names()).toContain('Lift 4 each')
  })

  it('LD-50: what an older game kept still opens: the good lifts count, and one with no more to share ends by itself', () => {
    const old = (unfinished: object | null, more = {}): string =>
      JSON.stringify({
        ...{ v: 1, level: 3, climb: 2, fall: 0, lastVisitDay: DAY, met: [1, 2, 3] },
        ...{ lastLoad: '137/4', unfinished, ...more },
      })
    const round = { level: 3, load: '137/4', opens: 0, first: false, counts: 'all', set: 0 }
    // With a lift that ran short among them, and with the coal all burnt.
    for (const lifts of [
      [40, 30],
      [40, 30, 50, 60],
    ]) {
      const s = setup(null, old({ ...round, lifts, set: 4, missed: false }))
      expect(s.said()).toBe('30 on each truck. Now share 17 between 4 trucks.')
      s.click('Lift 4 each')
      vi.advanceTimersByTime(1000)
      expect(s.state()).toMatchObject({ climb: 3, level: 3, unfinished: null })
    }
    const full = setup(null, old({ ...round, lifts: [40, 30, 3, 1] }))
    expect(live(full, /^ones/)).toBe(false)
    vi.advanceTimersByTime(BREATH + 60)
    expect(full.said()).toMatch(/^Only 1 left/)
    expect(full.state()).toMatchObject({ climb: 3, unfinished: null })
    // Level 1 had one pile, and lifts could take from both of what are two now.
    const first = setup(
      null,
      old({ ...round, level: 1, load: '52/4', opens: 10, lifts: [12] }, { level: 1 }),
    )
    expect(first.said()).toBe('12 on each truck. Now share 4 between 4 trucks.')
    lift(first, 1)
    expect(first.said()).toBe('Fair and square. 12 + 1 = 13. 52 ÷ 4 = 13.')
  })

  it('LD-50: closed as the last lift is pulled, it ends when it is opened', () => {
    const s = setup(3)
    lift(s, 30)
    s.press(/^ones/, '4')
    s.click(/^Lift/)
    const again = setup(null, s.text())
    expect(over(again)).toBe(false)
    vi.advanceTimersByTime(BREATH + 60)
    expect(over(again)).toBe(true)
    expect(again.state()).toMatchObject({ climb: 1, unfinished: null })
  })

  it('LD-16: on the first round the small hand shows the lever, then the wheel, and comes back after a while', () => {
    const s = setup()
    // The hand's own lever goes down with it, and nothing is lifted. The wheel it shows keeps its digit.
    vi.advanceTimersByTime(4000)
    expect(board(s)).toEqual({ lifts: [], set: 10, over: 0 })
    s.click(/^Lift/)
    vi.advanceTimersByTime(9000)
    expect(board(s)).toEqual({ lifts: [10], set: 0, over: 0 })
    expect(s.names()).toContain('ones, single crates: 0')
  })

  it('LD-22: where nothing is done it goes on by itself, without a frame it doesn’t need, and nothing is set or lifted', () => {
    const s = setup(3)
    vi.advanceTimersByTime(3000)
    const frames = vi.spyOn(globalThis, 'requestAnimationFrame')
    vi.advanceTimersByTime(3000)
    // But for a blink there is nothing to draw.
    expect(frames.mock.calls.length).toBeLessThan(8)
    vi.advanceTimersByTime(3000)
    expect(frames.mock.calls.length).toBeGreaterThan(20)
    expect(board(s)).toEqual({ lifts: [], set: 0, over: 0 })
  })

  it('WF-11: a press begun before the end shows, or in its first moment, does not skip it', () => {
    const s = setup(3)
    lift(s, 30)
    s.press(/^ones/, '4')
    const pull = middle(s.box(/^Lift/))
    s.tap(...pull)
    vi.advanceTimersByTime(400)
    s.send('pointerdown', ...pull)
    vi.advanceTimersByTime(700)
    expect(over(s)).toBe(true)
    s.send('pointerup', ...pull)
    s.tap(...pull)
    s.click('Next load')
    s.tap(...middle(s.box('Next load')))
    s.tap(...middle(s.box('Load it again')))
    expect(over(s)).toBe(true)
    vi.advanceTimersByTime(500)
    // It works while the trucks still toot.
    expect(END.answer).toBeGreaterThan(1200)
    s.tap(...middle(s.box('Next load')))
    expect(over(s)).toBe(false)
  })

  it('BK-81: a later day starts one level down, with the round put away', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    s.click(/^Lift/)
    vi.setSystemTime(new Date(2000, 0, 2, 9))
    s.game.front()
    expect(s.state()).toMatchObject({ level: 2, lastVisitDay: '2000-01-02' })
    expect(board(s)).toEqual({ lifts: [], set: 0, over: 0 })
  })

  it('TS-34, GF-22: the lesson opens over a round, holds the crane, and back closes it', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    s.click(/^Lift/)
    vi.advanceTimersByTime(300)
    s.tap(...middle(s.box('Learn how')))
    expect(s.game.covered()).toBe(true)
    expect(s.names()).toEqual(['Close the lesson', 'Next'])
    vi.advanceTimersByTime(9000)
    for (let i = 0; i < 3; i++) s.click('Next')
    expect(s.said()).toContain('Only 4 are left')
    expect(s.game.back()).toBe(true)
    expect(s.game.back()).toBe(false)
    // The crane goes on where it was.
    expect(live(s, /^ones/)).toBe(false)
    vi.advanceTimersByTime(2200)
    expect(live(s, /^ones/)).toBe(true)
    expect(board(s)).toEqual({ lifts: [30], set: 0, over: 0 })
  })

  it('LD-44: under reduce motion a lift is done at once, and one that ran short is held to be seen', () => {
    const s = setup(3, null, true)
    lift(s, 30, 200)
    expect(live(s, /^ones/)).toBe(true)
    expect(drawn).toEqual(expect.arrayContaining(['120', '17']))
    s.press(/^ones/, '9')
    s.click(/^Lift/)
    vi.advanceTimersByTime(500)
    expect(drawn).toContain('Not enough for that.')
    expect(live(s, /^ones/)).toBe(false)
    vi.advanceTimersByTime(150)
    expect(live(s, /^ones/)).toBe(true)
    lift(s, 4, 200)
    expect(over(s)).toBe(true)
    expect(drawn).toEqual(expect.arrayContaining(['R 1']))
    vi.advanceTimersByTime(500)
    s.click('Next load')
    expect(over(s)).toBe(false)
  })

  it.each([
    [320, 568],
    [360, 560],
    [412, 450],
    [568, 320],
    [1920, 1080],
  ])('opens and plays in a window of %i x %i, whatever the boat brought', (W, H) => {
    for (const [crates, trucks] of [
      [999, 9],
      [991, 8],
      [999, 2],
    ] as const) {
      Object.assign(size, { W, H })
      const s = setup(null, withLoad(crates, trucks))
      lift(s, 100)
      lift(s, 99)
      while (!over(s)) {
        const { each } = share({ crates, trucks })
        const so = s.state().unfinished!.written.lifts.reduce((a, b) => a + b, 0)
        const n = each - so
        lift(s, n > 9 ? Math.floor(n / 10) * 10 : n)
      }
      expect(s.names()).toContain('Load it again')
      s.game.stop()
    }
  })

  it('LD-40: in a new window in the middle of a lift, small and big again, it still plays', () => {
    Object.assign(size, { W: 915, H: 412 })
    const s = setup(3)
    for (const [W, H] of [
      [412, 915],
      [412, 450],
      [1280, 800],
      [360, 640],
    ] as const) {
      s.tap(...more(s.box(/^ones/)))
      s.tap(...middle(s.box(/^Lift/)))
      vi.advanceTimersByTime(300)
      Object.assign(size, { W, H })
      window.dispatchEvent(new Event('resize'))
      vi.advanceTimersByTime(2200)
      const box = s.box(/^Learn/)
      expect(box.x + box.w).toBeLessThanOrEqual(W)
    }
    expect(board(s)).toEqual({ lifts: [1, 1, 1, 1], set: 0, over: 0 })
  })

  it('a thumb resting on the bench doesn’t stop another finger', () => {
    const s = setup(3)
    s.send('pointerdown', 2, size.H - 4, 7)
    s.tap(...more(s.box(/^tens/)))
    s.send('pointerup', 2, size.H - 4, 7)
    expect(s.names()).toContain('tens, rows: 1')
  })

  it('no two sounds of a lift start on top of each other, and those due while the game was away are left out', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    s.sounds.length = 0
    s.click(/^Lift/)
    vi.advanceTimersByTime(2200)
    expect(s.sounds.length).toBeLessThanOrEqual(11)
    // LD-04: the trucks' one short toot.
    expect(s.sounds.filter((e) => e === 'jug')).toHaveLength(1)
    s.press(/^ones/, '4')
    s.click(/^Lift/)
    const waiting: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => waiting.push(f))
    vi.advanceTimersByTime(20)
    s.sounds.length = 0
    vi.advanceTimersByTime(20_000)
    waiting.splice(0).forEach((f) => {
      f(performance.now())
    })
    expect(s.sounds).toEqual([])
  })
})
