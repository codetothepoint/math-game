// specs/stalls/w04-loading-dock.md LD-51: a round by taps alone, by drags and by keyboard alone, on the stall as it opens.
import { describe, expect, it, vi } from 'vitest'
import {
  CARGO,
  CARGOES,
  FITS,
  freshState,
  LEVELS,
  newBoard,
  readState,
  roundFor,
  serializeState,
  share,
  SIGN,
  startAtLevel,
  WAYS,
  withUnfinished,
  type Cargo,
  type DockState,
  type Level,
} from '../../src/stalls/loading-dock/logic/index.ts'
import { open } from '../../src/stalls/loading-dock/open.ts'
import {
  BREATH,
  COUNT,
  END,
  LEFT,
  lifting,
  over as goneBy,
  SOON,
} from '../../src/stalls/loading-dock/view/beats.js'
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

/** What the stall says to the game, and when it stores something, in turn (GF-28). */
function listen(text: string, calm = false) {
  const log: string[] = []
  const s = openOn(
    {
      open: (box, host) =>
        open(box, {
          ...host,
          write: (kept) => {
            log.push('write')
            host.write(kept)
          },
          doneWell: () => log.push('well'),
          shown: () => log.push('shown'),
        }),
    },
    text,
    calm,
  )
  const count = (what: string): number => log.filter((l) => l === what).length
  return { s: { ...s, state: () => readState(s.text()!)! }, log, count }
}

/** What is kept of the round on the dock. */
const board = (s: Setup) => {
  const kept = s.state().unfinished?.written
  return kept && { lifts: kept.lifts, set: kept.set, over: kept.over }
}
const PLACES = [/^ones/, /^tens/, /^hundreds/, /^thousands/]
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

describe('Loading Dock and the game around it', () => {
  const at = (stars: DockState['stars'], run = 0): string =>
    serializeState({ ...startAtLevel(freshState(), 3, DAY), stars, run })

  it('TS-14: says that the player does well here on opening with the second star, and not with the first', () => {
    expect(listen(at(2)).log[0]).toBe('well')
    expect(listen(at(1, 4)).log).not.toContain('well')
  })

  it.each([false, true])(
    'TS-64: says once that the result is there, after the star it earned (reduce motion: %s)',
    (calm) => {
      const { s, log, count } = listen(at(1, 4), calm)
      lift(s, 30)
      expect(count('well') + count('shown')).toBe(0)
      lift(s, 4, 1000)
      expect(over(s)).toBe(true)
      expect(s.state()).toMatchObject({ stars: 2, run: 5 })
      // The job gets its answer a while after the trucks have begun to toot.
      expect(count('shown')).toBe(calm ? 1 : 0)
      vi.advanceTimersByTime(END.answer)
      expect(log.slice(log.indexOf('well'))).toEqual(['well', 'write', 'shown'])
      vi.advanceTimersByTime(8000)
      s.click('Next load')
      vi.advanceTimersByTime(3000)
      expect(count('shown')).toBe(1)
    },
  )

  it('TS-64: cut short by Next load, the end still counts as shown, before the next round opens', () => {
    const { s, log, count } = listen(at(0))
    lift(s, 30)
    lift(s, 4, 1500)
    expect(count('shown')).toBe(0)
    log.length = 0
    s.click('Next load')
    expect(log[0]).toBe('shown')
    vi.advanceTimersByTime(8000)
    expect(count('shown')).toBe(1)
  })
})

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
    expect(s.said()).toBe('Not enough crates for that. 4 × 40 is 160, and there are 137.')
    expect(board(s)).toEqual({ lifts: [], set: 40, over: 1 })
    vi.advanceTimersByTime(1800)
    expect(drawn).toContain('Not enough crates for that.')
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
    expect(drawn).not.toContain('Not enough crates for that.')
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
      expect(s.state()).toMatchObject({ climb: 0, level: 4, unfinished: null })
    }
    const full = setup(null, old({ ...round, lifts: [40, 30, 3, 1] }))
    expect(live(full, /^ones/)).toBe(false)
    vi.advanceTimersByTime(BREATH + 60)
    expect(full.said()).toMatch(/^Only 1 left/)
    expect(full.state()).toMatchObject({ climb: 0, level: 4, unfinished: null })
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
    expect(drawn).toContain('Not enough crates for that.')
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

/** Sets every wheel that is open, zeros too. */
const write = (s: Setup, n: number): void => {
  PLACES.forEach((name, i) => {
    const there = s.names().some((l) => name.test(l)) && !s.key(name).disabled
    if (there) s.press(name, String(Math.floor(n / 10 ** i) % 10))
  })
}
/** A load of level 4 or 5 at its plates, each truck's in these lifts. */
const atPlates = (
  lifts: readonly number[],
  crates = 415,
  trucks = 4,
  level: Level = 4,
  calm = false,
): Setup => {
  const s = setup(null, withLoad(crates, trucks, level), calm)
  for (const n of lifts) lift(s, n, 1500)
  return s
}

describe('LD-20: the plates, played', () => {
  it('level 4’s first round by taps: three wheels are up, the number goes on every plate, and Send sends them off', () => {
    const s = setup(4)
    lift(s, 100)
    expect(drawn).toContain('Good. Now share 15.')
    for (let i = 0; i < 3; i++) s.tap(...more(s.box(/^ones/)))
    const place = s.box(/^Lift/)
    s.tap(...middle(place))
    expect(s.said()).toBe('3 each')
    vi.advanceTimersByTime(1000)
    // Nothing ends by itself: that last small problem is the player's.
    expect(over(s)).toBe(false)
    expect(s.said()).toBe('3 left. Now write what each truck got. 100 + 3.')
    expect(drawn).toContain('Now write what each truck got.')
    expect(s.names()).toEqual([
      'Learn how',
      'hundreds, stacks: 0',
      'tens, rows: 0',
      'ones, single crates: 0',
      'Send',
    ])
    // Send stands where the lever was, and waits for a number.
    expect(s.box('Send')).toEqual(place)
    expect(live(s, 'Send')).toBe(false)
    s.tap(...middle(place))
    expect(over(s)).toBe(false)
    vi.advanceTimersByTime(700)
    s.tap(...more(s.box(/^hundreds/)))
    for (let i = 0; i < 3; i++) s.tap(...more(s.box(/^ones/)))
    expect(s.said()).toBe('103 on every plate')
    expect(board(s)).toEqual({ lifts: [100, 3], set: 103, over: 0 })
    vi.advanceTimersByTime(300)
    expect(drawn.filter((t) => t === '103').length).toBeGreaterThan(4)
    s.tap(...middle(s.box('Send the trucks with 103 each')))
    expect(over(s)).toBe(true)
    expect(s.said()).toBe("Only 3 left. That can't go round. 100 + 3 = 103. 415 ÷ 4 = 103 R 3.")
    expect(s.state()).toMatchObject({ met: [1, 2, 3, 4], climb: 1, unfinished: null })
  })

  it('nothing drawn, read out or named gives the answer before the player has written it', () => {
    for (const [crates, trucks, level, lifts] of [
      [415, 4, 4, [100, 3]],
      [1326, 6, 5, [100, 100, 20, 1]],
      [9874, 8, 5, [1000, 200, 30, 4]],
      [999, 2, 4, [400, 90, 5, 4]],
    ] as const) {
      const s = setup(null, withLoad(crates, trucks, level))
      const { each } = share({ crates, trucks })
      const secret = [String(each), each.toLocaleString('en-US')]
      drawn.length = 0
      const heard: string[] = []
      const listen = (): void => void heard.push(s.said(), ...s.names())
      for (const n of lifts) {
        dial(s, n)
        listen()
        s.click(/^Lift/)
        for (let i = 0; i < 24; i++) {
          vi.advanceTimersByTime(68)
          listen()
        }
      }
      write(s, 1)
      s.click(/^Send/)
      vi.advanceTimersByTime(4000)
      listen()
      // Opened again it doesn't either.
      const again = setup(null, s.text())
      vi.advanceTimersByTime(3000)
      heard.push(again.said(), ...again.names())
      for (const t of [...drawn, ...heard])
        for (const n of secret) expect(t.split(/[^\d,]+/), t).not.toContain(n)
      s.game.stop()
      again.game.stop()
    }
  })

  it('a number that is off: nothing leaves, a truck is counted until a wheel is touched, and Send waits for another', () => {
    const s = atPlates([100, 3])
    write(s, 13)
    s.click('Send the trucks with 13 each')
    expect(over(s)).toBe(false)
    expect(s.said()).toBe('Not yet. Count a truck. 1 stack, no rows, 3 single crates.')
    expect(s.state().unfinished?.written).toEqual({
      ...{ lifts: [100, 3], set: 13, over: 0, stuck: null, off: 1, last: 13 },
    })
    expect(live(s, /^Send/)).toBe(false)
    vi.advanceTimersByTime(300)
    expect(drawn).toContain('Not yet. Count a truck.')
    // It goes over them again and again, and then it stops.
    const frames = vi.spyOn(globalThis, 'requestAnimationFrame')
    vi.advanceTimersByTime(COUNT.kind * 6 + COUNT.rest * 2)
    expect(frames.mock.calls.length).toBeGreaterThan(300)
    s.press(/^tens/, '0')
    vi.advanceTimersByTime(1500)
    frames.mockClear()
    vi.advanceTimersByTime(3000)
    expect(frames.mock.calls.length).toBeLessThan(8)
    // The same number again waits still, and it is so after a reload too.
    s.press(/^tens/, '1')
    s.press(/^hundreds/, '0')
    expect(live(s, /^Send/)).toBe(false)
    expect(live(setup(null, s.text()), /^Send/)).toBe(false)
    write(s, 301)
    s.click(/^Send/)
    expect(s.state().unfinished?.written).toMatchObject({ off: 2, last: 301 })
    write(s, 103)
    s.click(/^Send/)
    expect(over(s)).toBe(true)
    // LD-08: it is a miss, and nobody is told.
    expect(s.state()).toMatchObject({ climb: 0, fall: 1 })
    expect(s.said()).toMatch(/^Only 3 left/)
  })

  const REASON = 'Not yet. Count a truck. 1 stack, no rows, 3 single crates.'
  /** Whether Mary says it now, and the truck is being counted. */
  const counted = (s: Setup): boolean => {
    // Words that go take a moment to.
    vi.advanceTimersByTime(200)
    drawn.length = 0
    const frames = vi.spyOn(globalThis, 'requestAnimationFrame')
    vi.advanceTimersByTime(1500)
    const many = frames.mock.calls.length > 80
    frames.mockRestore()
    expect(drawn.includes('Not yet. Count a truck.')).toBe(many)
    if (many) expect(s.said()).toBe(REASON)
    return many
  }

  it('a round opened again after a number that was off opens as it was left: it says so, and a truck is counted', () => {
    const s = atPlates([100, 3])
    write(s, 13)
    s.click(/^Send/)
    const again = setup(null, s.text())
    s.game.stop()
    expect(again.said()).toBe(REASON)
    expect(counted(again)).toBe(true)
    expect(drawn).not.toContain('Now write what each truck got.')
    again.press(/^tens/, '0')
    again.press(/^hundreds/, '1')
    expect(again.said()).toBe('103 on every plate')
    // Left with another number on the wheels, it is the sum that is to be written.
    expect(setup(null, again.text()).said()).toBe('3 left. Now write what each truck got. 100 + 3.')
    again.click(/^Send/)
    expect(over(again)).toBe(true)
    // Under reduce motion nothing moves, and it is said all the same.
    const calm = setup(null, s.text(), true)
    vi.advanceTimersByTime(500)
    expect(calm.said()).toBe(REASON)
    expect(drawn).toContain('Not yet. Count a truck.')
  })

  it('whenever the number that was off stands there again, so does the reason, and a press on the grey Send brings it back', () => {
    const s = atPlates([100, 3])
    write(s, 13)
    s.click(/^Send/)
    expect(counted(s)).toBe(true)
    // Turned away and back, by keys and by taps.
    s.press(/^tens/, 'ArrowUp')
    expect(counted(s)).toBe(false)
    s.press(/^tens/, 'ArrowDown')
    expect(counted(s)).toBe(true)
    const { x, y, w, h } = s.box(/^tens/)
    s.tap(...more(s.box(/^tens/)))
    expect(s.said()).toBe('23 on every plate')
    expect(counted(s)).toBe(false)
    s.tap(x + w / 2, y + h * 0.75)
    expect(counted(s)).toBe(true)
    // A finger on a wheel has it to itself. Let go where it was, it is as before.
    const [from, to] = [y + h * 0.3, y + h * 0.95]
    s.send('pointerdown', x + w / 2, from)
    expect(counted(s)).toBe(false)
    s.send('pointermove', x + w / 2, to)
    s.send('pointermove', x + w / 2, from)
    expect(counted(s)).toBe(false)
    s.send('pointerup', x + w / 2, from)
    expect(s.names()).toContain('Send the trucks with 13 each')
    expect(counted(s)).toBe(true)
    // So it is where the finger is taken away.
    s.send('pointerdown', x + w / 2, from)
    window.dispatchEvent(new Event('blur'))
    expect(counted(s)).toBe(true)
    // A touch anywhere else takes nothing away, and a press on Send answers.
    s.tap(...(middle(s.box('Learn how')).map((v, i) => v + (i ? 60 : 0)) as [number, number]))
    expect(counted(s)).toBe(true)
    s.sounds.length = 0
    s.tap(...middle(s.box(/^Send/)))
    expect(s.sounds).toEqual(['wobble'])
    expect(counted(s)).toBe(true)
    s.press(/^ones/, ' ')
    expect(s.sounds).toEqual(['wobble', 'wobble'])
    expect(counted(s)).toBe(true)
    // It is the same number still, and counts once (LD-08).
    expect(s.state().unfinished?.written).toMatchObject({ set: 13, off: 1, last: 13 })
  })

  it('LD-08, LD-23: written at once it is right at first try, with paper bits where no pull was too many', () => {
    const s = atPlates([100, 3])
    write(s, 103)
    s.sounds.length = 0
    s.click(/^Send/)
    expect(s.state()).toMatchObject({ climb: 1, fall: 0 })
    vi.advanceTimersByTime(1500)
    expect(s.sounds).toContain('proper')
    const slow = atPlates([100, 3])
    write(slow, 3)
    slow.click(/^Send/)
    write(slow, 103)
    slow.sounds.length = 0
    slow.click(/^Send/)
    vi.advanceTimersByTime(1500)
    expect(slow.sounds).not.toContain('proper')
  })

  it('a load done by one lift has nothing to add: the plates are written with it, and it ends', () => {
    for (const calm of [false, true]) {
      const s = atPlates([103], 415, 4, 4, calm)
      expect(over(s)).toBe(true)
      expect(s.said()).toBe("Only 3 left. That can't go round. 415 ÷ 4 = 103 R 3.")
      expect(s.state()).toMatchObject({ climb: 1 })
      s.game.stop()
    }
  })

  it('LD-19: what was tapped for the lever while the last crates came down is dropped, and what was for a wheel is not', () => {
    const s = atPlates([100])
    s.press(/^ones/, '3')
    const place = middle(s.box(/^Lift/))
    s.tap(...place)
    vi.advanceTimersByTime(200)
    s.tap(...place)
    s.press(/^hundreds/, '1')
    s.tap(...place)
    vi.advanceTimersByTime(1000)
    expect(board(s)).toEqual({ lifts: [100, 3], set: 100, over: 0 })
    expect(s.state().unfinished?.written).toMatchObject({ off: 0 })
    // A finger that came for the lever, and is still there, sends nothing.
    const t = atPlates([100])
    t.press(/^ones/, '3')
    t.tap(...place)
    vi.advanceTimersByTime(600)
    t.send('pointerdown', ...place)
    vi.advanceTimersByTime(600)
    t.press(/^ones/, '3')
    t.send('pointermove', place[0], place[1] + 90)
    t.send('pointerup', place[0], place[1] + 90)
    expect(t.state().unfinished?.written).toMatchObject({ off: 0, set: 3 })
  })

  it('LD-06, LD-44: by keyboard alone: to the largest wheel, the space bar sends, and after a miss the wheels again', () => {
    const s = setup(5)
    s.key(/^hundreds/).focus()
    s.press(/^hundreds/, '2')
    s.press(/^hundreds/, ' ')
    vi.advanceTimersByTime(1000)
    // 126 for 6: the hundreds are shut now.
    expect(s.focused()).toBe('tens, rows: 0')
    s.press(/^tens/, '2')
    s.press(/^tens/, ' ')
    vi.advanceTimersByTime(1000)
    s.press(/^ones/, '1')
    s.key(/^Lift/).focus()
    s.click(/^Lift/)
    vi.advanceTimersByTime(1000)
    expect(s.said()).toBe('Now write what each truck got. 200 + 20 + 1.')
    expect(s.focused()).toBe('thousands, blocks: 0')
    s.press(/^thousands/, 'ArrowRight')
    s.press(/^hundreds/, '2')
    s.press(/^hundreds/, ' ')
    expect(s.said()).toBe('Not yet. Count a truck. No blocks, 2 stacks, 2 rows, 1 single crate.')
    expect(s.focused()).toBe('hundreds, stacks: 2')
    s.press(/^tens/, '3')
    s.key(/^Send/).focus()
    s.click('Send the trucks with 230 each')
    expect(s.focused()).toBe('thousands, blocks: 0')
    s.press(/^tens/, '2')
    s.press(/^ones/, '1')
    s.press(/^ones/, ' ')
    expect(s.focused()).toBe('Next load')
    expect(s.said()).toBe('Fair and square. 200 + 20 + 1 = 221. 1,326 ÷ 6 = 221.')
    // With none left there is nothing more to see to.
    vi.advanceTimersByTime(9000)
    expect(s.names()).toEqual(['Learn how', 'Next load', 'Load it again'])
  })

  it('GF-10, LD-50: a round left at its plates comes back there, with the number as it was', () => {
    const s = atPlates([100])
    s.press(/^ones/, '3')
    s.click(/^Lift/)
    const early = setup(null, s.text())
    expect(early.said()).toBe('3 left. Now write what each truck got. 100 + 3.')
    vi.advanceTimersByTime(BREATH + 400)
    expect([early, s].map(over)).toEqual([false, false])
    expect(live(early, /^hundreds/)).toBe(true)
    write(s, 200)
    const again = setup(null, s.text())
    expect(again.names()).toContain('Send the trucks with 200 each')
    // And in the middle of the loading, what each truck has is said as the docket has it.
    expect(setup(null, atPlates([50, 50]).text()).said()).toBe(
      '50 + 50 on each truck. Now share 15 between 4 trucks.',
    )
  })

  it('LD-16, LD-22: where nothing is done at the plates something points, and nothing is set or sent', () => {
    for (const first of [true, false]) {
      const s = first ? setup(4) : atPlates([])
      lift(s, 100, 1500)
      lift(s, 3, 1500)
      vi.advanceTimersByTime(500)
      const frames = vi.spyOn(globalThis, 'requestAnimationFrame')
      vi.advanceTimersByTime(2500)
      // The small hand comes at once in the first round, and else a glow after a while.
      expect(frames.mock.calls.length > 60).toBe(first)
      vi.advanceTimersByTime(8000)
      expect(board(s)).toEqual({ lifts: [100, 3], set: 0, over: 0 })
      s.press(/^hundreds/, '1')
      vi.advanceTimersByTime(12_000)
      expect(board(s)).toMatchObject({ set: 100 })
      expect(s.state().unfinished?.written).toMatchObject({ off: 0 })
      frames.mockRestore()
      s.game.stop()
    }
  })

  it.each<[number, number, Level, boolean]>([
    [415, 4, 4, false],
    [998, 2, 4, false],
    [935, 9, 4, true],
    [1326, 6, 5, false],
    [9999, 9, 5, false],
    [9998, 2, 5, true],
  ])(
    'LD-42, LD-45: the signs say what is there at every moment of any game, and the plates nothing till the end: %i for %i',
    (crates, trucks, level, calm) => {
      const random = seededRandom(crates)
      const now: string[] = []
      const spy = vi.mocked(HTMLCanvasElement.prototype.getContext)
      const make = spy.getMockImplementation()!
      spy.mockImplementation(function (this: HTMLCanvasElement) {
        const pen = make.call(this, '2d') as unknown as object
        if (this.id !== 'live') return pen as never
        return new Proxy(pen, {
          get(o, k, r) {
            if (k === 'clearRect') return () => void (now.length = 0)
            if (k === 'fillText') return (t: string) => void now.push(t)
            return Reflect.get(o, k, r) as unknown
          },
        }) as never
      })
      const s = setup(null, withLoad(crates, trucks, level), calm)
      const { each } = share({ crates, trucks })
      let was = crates
      const look = (ms: number): void => {
        for (let t = 0; t < ms; t += 68) {
          vi.advanceTimersByTime(68)
          if (over(s)) return
          const kept = board(s)!
          const left = crates - kept.lifts.reduce((a, b) => a + b, 0) * trucks
          const all = now.filter((v) => /^[\d,]+$/.test(v)).map((v) => Number(v.replace(',', '')))
          // First the sign, with what was there until the crates are down. Then nothing, or what the player writes, on every plate.
          const at = s.names().some((l) => l.startsWith('Send'))
          const sign = left || (was && !at) ? all.shift() : undefined
          if (sign !== undefined) expect([was, left]).toContain(sign)
          if (sign === left) was = left
          if (at && kept.set) expect(all.slice(-trucks)).toEqual(Array(trucks).fill(kept.set))
          else expect(all).toEqual([])
        }
      }
      look(100)
      for (let i = 0; i < 80 && !over(s) && !s.names().some((l) => l.startsWith('Send')); i++) {
        const most = Math.max(1, was / trucks)
        write(s, 1 + Math.floor(random() * (i < 6 ? 1.25 : 0.6) * most))
        if (!live(s, /^Lift/)) s.press(/^ones/, 'ArrowUp')
        if (live(s, /^Lift/)) s.click(/^Lift/)
        look(1900)
      }
      for (let i = 0; i < 2 && !over(s); i++) {
        write(s, 1 + Math.floor(random() * (each - 1)))
        s.click(/^Send/)
        look(900)
      }
      if (!over(s)) {
        write(s, each)
        s.click(/^Send/)
      }
      expect(over(s)).toBe(true)
    },
  )
})

describe('LD-15: the leftovers, played', () => {
  /** 415 for 4, all loaded, with this in the crates that are left, and the signs up. */
  const withCargo = (cargo: Cargo, calm = false, trucks = 4): Setup => {
    vi.spyOn(Math, 'random').mockReturnValue(CARGOES.indexOf(cargo) / 3 + 0.01)
    const s = atPlates([103], 103 * trucks + trucks - 1, trucks, 4, calm)
    vi.advanceTimersByTime(goneBy(trucks, SOON) + 700)
    return s
  }
  const signs = (s: Setup): string[] => s.names().slice(3)
  const SETTLED = LEFT.play + 100

  it('comes once the trucks are gone, says what they are for, and Next load is there all the while', () => {
    const s = atPlates([103])
    expect(signs(s)).toEqual([])
    vi.advanceTimersByTime(SOON.roll)
    expect(signs(s)).toEqual([])
    vi.advanceTimersByTime(2500)
    expect(signs(s)).toEqual(['Next boat', 'One more trip', 'Open and share'])
    expect(CARGOES.map((c) => CARGO[c].asks)).toContain(s.said().replace(/ Next boat.*/, ''))
    // It is over already, and kept so.
    expect(s.state()).toMatchObject({ climb: 1, unfinished: null })
    const kept = s.text()
    s.click('One more trip')
    vi.advanceTimersByTime(3000)
    expect(s.text()).toBe(kept)
    s.tap(...middle(s.box('Next load')))
    expect(over(s)).toBe(false)
    expect(s.names()).not.toContain('Next boat')
  })

  it.each(CARGOES)(
    '%s: the two that are silly play and go, and then the one that fits',
    (cargo) => {
      for (const calm of [false, true]) {
        const s = withCargo(cargo, calm)
        expect(s.said()).toContain(CARGO[cargo].asks)
        const silly = WAYS.filter((w) => w !== FITS[cargo])
        let left = [...WAYS]
        for (const way of silly) {
          drawn.length = 0
          s.tap(...middle(s.box(SIGN[way])))
          expect(s.said()).toBe(CARGO[cargo][way])
          // While it plays no other can be pressed, but the next load can.
          const other = left.find((w) => w !== way)!
          expect(live(s, SIGN[other])).toBe(false)
          s.tap(...middle(s.box(SIGN[other])))
          expect(live(s, 'Next load')).toBe(true)
          vi.advanceTimersByTime(LEFT.says + 100)
          expect(drawn).toContain(CARGO[cargo][way])
          expect(LEFT.play + LEFT.back).toBeLessThanOrEqual(2500)
          vi.advanceTimersByTime(2500 - LEFT.says)
          left = left.filter((w) => w !== way)
          expect(signs(s)).toEqual(left.map((w) => SIGN[w]))
          expect(live(s, SIGN[left[0]!])).toBe(true)
          vi.advanceTimersByTime(600)
        }
        s.tap(...middle(s.box(SIGN[FITS[cargo]])))
        expect(s.said()).toBe(CARGO[cargo][FITS[cargo]])
        vi.advanceTimersByTime(SETTLED)
        expect(drawn).toContain(CARGO[cargo][FITS[cargo]])
        // There is nothing more to see to.
        expect(signs(s)).toEqual([])
        expect(s.names()).toEqual(['Learn how', 'Next load', 'Load it again'])
        // LD-22: and then the next load glows, and it is the one next thing.
        vi.advanceTimersByTime(12_000)
        s.click('Next load')
        expect(over(s)).toBe(false)
        s.game.stop()
      }
    },
  )

  it('none of the nine blocks the next load, at any moment, for two trucks or nine', () => {
    for (const trucks of [2, 9])
      for (const cargo of CARGOES)
        for (const way of WAYS) {
          const s = withCargo(cargo, false, trucks)
          s.click(SIGN[way])
          vi.advanceTimersByTime(200 + CARGOES.indexOf(cargo) * 500 + WAYS.indexOf(way) * 210)
          s.tap(...middle(s.box(way === 'wait' ? 'Load it again' : 'Next load')))
          expect(over(s)).toBe(false)
          vi.advanceTimersByTime(2600)
          expect(s.names().at(-1)).toMatch(/^Lift/)
          s.game.stop()
        }
  })

  it('LD-44: the signs are buttons after the others, and the focus goes on to the next one that stands', () => {
    const s = withCargo('letters')
    s.key('Next boat').focus()
    s.click('Next boat')
    expect(s.focused()).toBe('Next boat')
    vi.advanceTimersByTime(2600)
    expect(s.focused()).toBe('One more trip')
    s.click('One more trip')
    // It fits, so every sign is down.
    expect(s.names()).toEqual(['Learn how', 'Next load', 'Load it again'])
    expect(s.focused()).toBe('Next load')
  })

  it('LD-22: where no sign is chosen for a while, all that stand glow, together', () => {
    for (const calm of [false, true]) {
      const glows: number[] = []
      const spy = vi.mocked(HTMLCanvasElement.prototype.getContext)
      const make = spy.getMockImplementation()!
      spy.mockImplementation(function (this: HTMLCanvasElement) {
        const pen = make.call(this, '2d') as unknown as object
        if (this.id !== 'live') return pen as never
        return new Proxy(pen, {
          get(o, k, r) {
            if (k === 'clearRect') return () => void glows.push(0)
            return Reflect.get(o, k, r) as unknown
          },
          set(o, k, v) {
            if (k === 'fillStyle' && String(v).startsWith('rgba(255,214,84,'))
              glows.push(glows.pop()! + 1)
            return Reflect.set(o, k, v)
          },
        }) as never
      })
      const s = withCargo('bricks', calm)
      vi.advanceTimersByTime(4000)
      expect(Math.max(...glows)).toBe(0)
      vi.advanceTimersByTime(6000)
      expect(new Set(glows)).toEqual(new Set([0, 3]))
      // One that was silly is gone, and after a while the two that stand glow.
      s.click(SIGN.trip)
      vi.advanceTimersByTime(2600)
      glows.length = 0
      vi.advanceTimersByTime(7000)
      expect(Math.max(0, ...glows)).toBe(0)
      vi.advanceTimersByTime(3000)
      expect(Math.max(...glows)).toBe(2)
      s.game.stop()
      spy.mockImplementation(make)
    }
  })

  it('within a visit a different cargo comes each time', () => {
    const s = atPlates([103])
    let last = ''
    for (let i = 0; i < 6; i++) {
      vi.advanceTimersByTime(goneBy(4, SOON) + 700)
      const asks = s.said().replace(/ Next boat.*/, '')
      expect(asks).not.toBe(last)
      last = asks
      s.click('Load it again')
      lift(s, 103, 1500)
    }
  })

  it('below level 4 none of it comes', () => {
    const s = setup(3)
    lift(s, 30)
    lift(s, 4)
    vi.advanceTimersByTime(20_000)
    expect(s.names()).toEqual(['Learn how', 'Next load', 'Load it again'])
  })
})

describe('level 5, in every window', () => {
  it.each([
    [320, 568],
    [360, 560],
    [360, 640],
    [412, 450],
    [412, 915],
    [568, 320],
    [600, 960],
    [880, 850],
    [915, 412],
    [1920, 1080],
  ])('opens and plays at %i x %i, whatever the boat brought', (W, H) => {
    for (const [crates, trucks] of [
      [9999, 9],
      [9999, 2],
      [1000 + 8 * 7, 8],
    ] as const) {
      Object.assign(size, { W, H })
      const { each, left } = share({ crates, trucks })
      const s = setup(null, withLoad(crates, trucks, 5))
      // Far too many hangs there and goes back.
      lift(s, 9999)
      expect(board(s)).toMatchObject({ lifts: [], over: 1 })
      for (const n of [4, 3, 2, 1]) {
        const part = Math.floor(each / 10 ** (n - 1)) % 10
        if (part) lift(s, part * 10 ** (n - 1), 1200)
      }
      window.dispatchEvent(new Event('resize'))
      if (!over(s)) {
        write(s, each)
        s.tap(...middle(s.box(/^Send/)))
      }
      expect(over(s)).toBe(true)
      vi.advanceTimersByTime(6000)
      if (left) {
        s.tap(...middle(s.box('Open and share')))
        vi.advanceTimersByTime(2600)
      }
      expect(s.names()).toContain('Load it again')
      s.game.stop()
    }
  })
})
