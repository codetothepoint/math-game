// specs/stalls/w04-loading-dock.md LD-51: a round by taps alone, by drags and by keyboard alone, on the stall as it opens.
import { describe, expect, it, vi } from 'vitest'
import {
  freshState,
  LEVELS,
  newBoard,
  readState,
  roundFor,
  serializeState,
  startAtLevel,
  withUnfinished,
  type DockState,
  type Level,
} from '../../src/stalls/loading-dock/logic/index.ts'
import { open } from '../../src/stalls/loading-dock/open.ts'
import { BREATH, HOLD, lifting } from '../../src/stalls/loading-dock/view/beats.js'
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

const board = (s: Setup) => s.state().unfinished?.written
/** Sets the wheels by keys and pulls the lever, and waits for the crane. */
const lift = (s: Setup, n: number, ms = 4200): void => {
  const places = ['ones', 'tens', 'hundreds']
  String(n)
    .split('')
    .reverse()
    .forEach((d, i) => {
      s.press(new RegExp(`^${places[i]!}`), d)
    })
  s.click(/^Lift/)
  vi.advanceTimersByTime(ms)
}

/** Whether a button does what it says now. One that only waits keeps the focus. */
const live = (s: Setup, name: string | RegExp): boolean => {
  const b = s.key(name)
  return !b.disabled && b.getAttribute('aria-disabled') !== 'true'
}

/** Every number that shows on the dock, frame by frame: on the sign, and on the trucks' plates. */
function watch(): { read(): { left: number; plates: number[] } } {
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
      const [left = NaN, ...plates] = now.filter((t) => /^\d+$/.test(t)).map(Number)
      return { left, plates }
    },
  }
}
const timing = (through = true, trucks = 4, opens = true) => lifting({ trucks, opens, through })
/** A level 3 save with this load on the dock, that counts. */
const withLoad = (crates: number, trucks: number): string => {
  const round = roundFor(3, { crates, trucks })
  const at3 = { ...startAtLevel(freshState(), 3, DAY), met: LEVELS }
  const job = { round, first: false, counts: 'all' as const, missed: false }
  return serializeState(withUnfinished(at3, job, newBoard(round)))
}

describe('Loading Dock, played', () => {
  it('LD-16: the first round ever, by taps: the lever, three on the wheels, the lever, Submit, and the next load', () => {
    const s = setup()
    expect(s.said()).toBe(
      'Help Mary load every truck the same. 52 crates, 4 trucks. 5 lumps of coal',
    )
    expect(s.names()).toEqual([
      'Learn how',
      'tens, rows: 1',
      'ones, single crates: 0',
      'Lift 10 each',
      'Submit',
    ])
    expect(live(s, 'Submit')).toBe(false)
    s.tap(...middle(s.box(/^Lift/)))
    expect(board(s)).toEqual({ lifts: [10], set: 0 })
    expect(s.said()).toBe('10 each, 12 left. 4 lumps of coal')
    vi.advanceTimersByTime(2200)
    // LD-16: here, and only here, Submit waits until there is no more to share.
    expect(s.key('Submit').disabled).toBe(true)
    s.tap(...middle(s.box('Submit')))
    expect(s.names()).toContain('Submit')
    expect(s.key('Lift').disabled).toBe(true)
    const ones = more(s.box(/^ones/))
    for (let i = 0; i < 3; i++) s.tap(...ones)
    expect(s.said()).toBe('3 each')
    expect(board(s)).toEqual({ lifts: [10], set: 3 })
    s.tap(...middle(s.box(/^Lift/)))
    vi.advanceTimersByTime(2200)
    expect(live(s, 'Submit')).toBe(true)
    s.tap(...middle(s.box('Submit')))
    expect(s.state()).toMatchObject({ unfinished: null, met: [1], climb: 0 })
    expect(s.said()).toBe('Fair and square. 13 on each truck, 0 left. 52 ÷ 4 = 13')
    vi.advanceTimersByTime(7000)
    expect(drawn).toEqual(expect.arrayContaining(['4 × 13 = 52', '52 ÷ 4 = 13', '10 + 3 = 13']))
    s.tap(...middle(s.box('Next load')))
    expect(s.state().unfinished).toMatchObject({ round: { level: 1, set: 0 }, counts: 'all' })
    expect(s.sounds).toEqual(expect.arrayContaining(['peg', 'press', 'clack', 'thump', 'jug']))
  })

  it('LD-05, CW-03: level 3 by keyboard alone, with the space bar on the lever', () => {
    const s = setup(3)
    s.key(/^tens/).focus()
    s.press(/^tens/, '3')
    expect(s.names()).toContain('Lift 30 each')
    s.press(/^tens/, ' ')
    expect(board(s)).toEqual({ lifts: [30], set: 0 })
    expect(s.said()).toBe('30 each, 17 left. 3 lumps of coal')
    vi.advanceTimersByTime(1000)
    // The focus stays where it was.
    expect(s.focused()).toBe('tens, rows: 0')
    s.press(/^ones/, 'ArrowUp')
    s.press(/^ones/, '4')
    s.key(/^Lift/).focus()
    s.click('Lift 4 each')
    expect(s.said()).toBe('34 each, 1 left. 2 lumps of coal')
    vi.advanceTimersByTime(1000)
    // The lever has nothing to lift now, so the keys go back to the wheels.
    expect(s.focused()).toMatch(/^hundreds/)
    s.key('Submit').focus()
    s.click('Submit')
    expect(s.focused()).toBe('Next load')
    vi.advanceTimersByTime(500)
    expect(s.said()).toContain('137 ÷ 4 = 34 R 1')
    s.click('Next load')
    expect(s.focused()).toMatch(/^hundreds/)
    expect(s.state()).toMatchObject({ level: 3, climb: 1 })
  })

  it('LD-05: the lever is pulled down by a drag, and let go halfway it lifts nothing', () => {
    const s = setup()
    const [x, y] = middle(s.box(/^Lift/))
    s.drag([x, y - 40], [x, y - 20])
    expect(board(s)).toEqual({ lifts: [], set: 10 })
    s.drag([x, y - 40], [x + 60, y - 36])
    expect(board(s)).toEqual({ lifts: [], set: 10 })
    // It goes off on the way down, once, and lifting the finger does nothing more.
    s.drag([x, y - 40], [x + 6, y + 50])
    expect(board(s)).toEqual({ lifts: [10], set: 0 })
    vi.advanceTimersByTime(2200)
    expect(board(s)).toEqual({ lifts: [10], set: 0 })
    // A tap that slides a little is still a tap.
    s.press(/^ones/, '1')
    s.drag([x, y], [x + 4, y + 9])
    expect(board(s)).toEqual({ lifts: [10, 1], set: 0 })
  })

  it('LD-03: too many: it is said, all of it goes back, a lump is burnt, and it is written and struck', () => {
    const s = setup(3)
    s.press(/^tens/, '4')
    s.click(/^Lift/)
    expect(s.said()).toBe('Not enough for that. 4 × 40 is 160, and there are 137. 3 lumps of coal')
    vi.advanceTimersByTime(1500)
    expect(drawn).toEqual(expect.arrayContaining(['Not enough for that.', '= 160']))
    vi.advanceTimersByTime(300)
    expect(live(s, 'Submit')).toBe(false)
    expect(s.names()).toContain('tens, rows: 0')
    lift(s, 34)
    s.click('Submit')
    // It was no miss.
    expect(s.state()).toMatchObject({ climb: 1, fall: 0 })
  })

  it('LD-08, §4: with the coal gone and more to share, the end comes by itself, and Load it again is the same load', () => {
    const s = setup(3)
    for (const n of [40, 50, 60]) lift(s, n)
    lift(s, 70, 1900)
    // For a breath nothing can be set or sent, and the keys stay where they were.
    expect(live(s, /^tens/)).toBe(false)
    expect(live(s, 'Submit')).toBe(false)
    expect(s.focused()).toBe('tens, rows: 0')
    s.tap(...middle(s.box('Submit')))
    expect(s.names()).toContain('Submit')
    vi.advanceTimersByTime(BREATH)
    expect(s.focused()).toBe('Next load')
    expect(s.said()).toBe(
      'Out of coal. There was more to share. 0 on each truck, 137 left. 4 × 0 + 137 = 137',
    )
    // A tap meant for Submit doesn't skip what it turned into.
    s.tap(...middle(s.box('Next load')))
    expect(s.names()).toContain('Next load')
    vi.advanceTimersByTime(5000)
    expect(drawn.some((t) => t.startsWith('137 ÷ 4 = '))).toBe(false)
    s.click('Load it again')
    expect(s.state()).toMatchObject({
      fall: 1,
      unfinished: { counts: 'all', missed: false, written: { lifts: [] } },
    })
    expect(s.state().unfinished?.round.load).toEqual({ crates: 137, trucks: 4 })
  })

  it('LD-08: with the coal gone and the load well shared, the player still sends the trucks', () => {
    const s = setup(3)
    for (const n of [40, 30, 3]) lift(s, n)
    s.key(/^Lift/).focus()
    lift(s, 1, 1000)
    expect(s.focused()).toBe('Submit')
    expect(s.key(/^tens/).disabled).toBe(true)
    vi.advanceTimersByTime(9000)
    expect(board(s)).toEqual({ lifts: [40, 30, 3, 1], set: 0 })
    s.click('Submit')
    expect(s.said()).toContain('Fair and square.')
  })

  it('LD-07: with a number on the wheels Submit lifts it, by touch and by key, and sends the trucks the next time', () => {
    for (const byKey of [false, true])
      for (const calm of [false, true]) {
        const s = setup(3, null, calm)
        const submit = (): void => {
          if (byKey) s.click('Submit')
          else s.tap(...middle(s.box('Submit')))
        }
        expect(s.key('Submit').disabled).toBe(true)
        s.press(/^tens/, '3')
        expect(live(s, 'Submit')).toBe(true)
        if (byKey) s.key('Submit').focus()
        submit()
        expect(board(s)).toEqual({ lifts: [30], set: 0 })
        expect(s.said()).toBe('Lifted first. 30 each, 17 left. 3 lumps of coal')
        // Tapped twice, it doesn't send them.
        submit()
        vi.advanceTimersByTime(1000)
        expect(board(s)).toEqual({ lifts: [30], set: 0 })
        if (byKey) expect(s.focused()).toBe('Submit')
        s.press(/^ones/, '4')
        if (byKey) s.key('Submit').focus()
        submit()
        vi.advanceTimersByTime(1000)
        expect(s.names()).toContain('Submit')
        submit()
        expect(s.said()).toBe('Fair and square. 34 on each truck, 1 left. 137 ÷ 4 = 34 R 1')
        expect(s.state()).toMatchObject({ climb: 1, fall: 0 })
        s.game.stop()
      }
  })

  it('LD-07: where nothing is loaded and nothing is on the wheels, Submit is grey, and the keys go to the wheels', () => {
    const s = setup(3)
    s.press(/^tens/, '4')
    s.key('Submit').focus()
    s.click('Submit')
    vi.advanceTimersByTime(1900)
    expect(s.key('Submit').disabled).toBe(true)
    expect(s.focused()).toMatch(/^hundreds/)
  })

  it('LD-22: sent too soon, the round goes on from where it is, and it is one miss, whatever comes after', () => {
    const s = setup(null, withLoad(137, 4))
    lift(s, 30, 1000)
    s.sounds.length = 0
    s.tap(...middle(s.box('Submit')))
    expect(s.said()).toBe('Not yet. There is more to share. 30 on each truck, 17 left.')
    expect(s.state()).toMatchObject({ climb: 0, fall: 1, unfinished: { missed: true } })
    expect(board(s)).toEqual({ lifts: [30], set: 0 })
    expect(s.names()).toContain('Submit')
    expect(s.names()).not.toContain('Next load')
    vi.advanceTimersByTime(300)
    expect(drawn).toContain('more to share.')
    // The wheels turn at once, and the first touch takes her words away.
    s.tap(...more(s.box(/^ones/)))
    expect(board(s)).toEqual({ lifts: [30], set: 1 })
    vi.advanceTimersByTime(300)
    drawn.length = 0
    vi.advanceTimersByTime(300)
    expect(drawn).not.toContain('more to share.')
    s.press(/^ones/, '0')
    s.click('Submit')
    expect(s.state()).toMatchObject({ climb: 0, fall: 1 })
    // Left alone they go by themselves.
    vi.advanceTimersByTime(HOLD + 100)
    drawn.length = 0
    s.press(/^ones/, '4')
    vi.advanceTimersByTime(100)
    expect(drawn).not.toContain('more to share.')
    // It comes back so, too.
    const again = setup(null, s.text())
    again.click('Lift 4 each')
    vi.advanceTimersByTime(1000)
    again.click('Submit')
    expect(again.state()).toMatchObject({ climb: 1, fall: 0, unfinished: null })
    vi.advanceTimersByTime(500)
    again.click('Load it again')
    expect(again.state().unfinished).toMatchObject({ counts: 'nothing', missed: false })
  })

  it.each([
    [137, 4],
    [899, 9],
    [998, 2],
    [100, 7],
  ])(
    'LD-42, LD-45: the sign and the plates say what is there at every moment of any game, and add up: %i for %i',
    (crates, trucks) => {
      const random = seededRandom(crates)
      const dock = watch()
      for (const calm of [false, true]) {
        const s = setup(null, withLoad(crates, trucks), calm)
        let was = { each: 0, left: crates }
        const look = (ms: number): void => {
          for (let t = 0; t < ms && s.names().includes('Submit'); t += 34) {
            vi.advanceTimersByTime(34)
            if (!s.names().includes('Submit')) return
            const { left, plates } = dock.read()
            const each = plates[0] ?? 0
            expect(each * trucks + left).toBe(crates)
            expect(plates).toEqual(each ? Array<number>(trucks).fill(each) : [])
            expect(each).toBeGreaterThanOrEqual(was.each)
            was = { each, left }
          }
        }
        look(100)
        while (s.names().includes('Submit') && was.left >= trucks) {
          const n = 1 + Math.floor(random() * 1.25 * Math.min(999, was.left / trucks))
          String(n)
            .split('')
            .reverse()
            .forEach((d, i) => {
              s.press([/^ones/, /^tens/, /^hundreds/][i]!, d)
            })
          s.click(random() < 0.5 ? /^Lift/ : 'Submit')
          look(random() * 1000)
          if (s.names().includes('Submit')) s.press(/^ones/, 'ArrowUp')
          look(1900)
          if (!s.names().includes('Submit')) break
          s.press(/^ones/, '0')
          if (random() < 0.3 && live(s, 'Submit') && was.left >= trucks) {
            s.click('Submit')
            look(300)
          }
        }
        s.game.stop()
      }
    },
  )

  it('GF-10: a save made as the lever is pulled opens with every number as the lift leaves it', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    s.click(/^Lift/)
    const dock = watch()
    setup(null, s.text())
    vi.advanceTimersByTime(60)
    expect(dock.read()).toEqual({ left: 17, plates: [30, 30, 30, 30] })
  })

  it('LD-50: what an older game kept still opens: a round goes on, and one with the coal gone ends by itself', () => {
    const old = (unfinished: object | null, more = {}): string =>
      JSON.stringify({
        ...{ v: 1, level: 3, climb: 2, fall: 0, lastVisitDay: DAY, met: [1, 2, 3] },
        ...{ lastLoad: '137/4', unfinished, ...more },
      })
    const round = { level: 3, load: '137/4', opens: 0, first: false, counts: 'all', set: 0 }
    const s = setup(null, old({ ...round, lifts: [40, 30], set: 4 }))
    expect(s.said()).toBe('30 on each truck, 17 left. 2 lumps of coal')
    s.click('Lift 4 each')
    vi.advanceTimersByTime(1000)
    s.click('Submit')
    expect(s.state()).toMatchObject({ climb: 3, level: 3, unfinished: null })
    const spent = setup(null, old({ ...round, lifts: [40, 30, 50, 1] }))
    expect(live(spent, 'Submit')).toBe(false)
    vi.advanceTimersByTime(BREATH + 60)
    expect(spent.said()).toContain('Out of coal.')
    expect(spent.state()).toMatchObject({ climb: 0, fall: 1 })
    // One that had ended short, with coal left, had nothing on the dock: the next load comes.
    const ended = setup(null, old(null, { climb: 0, fall: 1 }))
    expect(board(ended)).toEqual({ lifts: [], set: 0 })
    expect(ended.state()).toMatchObject({ fall: 1 })
  })

  it('LD-16: on the first round the small hand shows the lever, a wheel, the lever, and Submit when it is time', () => {
    const s = setup()
    // The wheel it shows gives a little and keeps its digit.
    vi.advanceTimersByTime(1500)
    s.click(/^Lift/)
    vi.advanceTimersByTime(3000)
    expect(board(s)).toEqual({ lifts: [10], set: 0 })
    expect(s.names()).toContain('ones, single crates: 0')
    // In that round Submit waits, a number on the wheels or not.
    s.press(/^ones/, '2')
    expect(s.key('Submit').disabled).toBe(true)
    s.press(/^ones/, '3')
    vi.advanceTimersByTime(3000)
    s.click(/^Lift/)
    vi.advanceTimersByTime(3000)
    expect(live(s, 'Submit')).toBe(true)
  })

  it('a press begun before the result shows, or in its first moment, does not skip it', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    s.tap(...middle(s.box(/^Lift/)))
    const go = middle(s.box('Submit'))
    // Begun while the crane works, let go once Submit is live.
    vi.advanceTimersByTime(400)
    s.send('pointerdown', ...go)
    vi.advanceTimersByTime(2500)
    expect(live(s, 'Submit')).toBe(true)
    s.send('pointerup', ...go)
    expect(s.names()).not.toContain('Next load')
    s.press(/^ones/, '4')
    s.click(/^Lift/)
    vi.advanceTimersByTime(1000)
    // Submit tapped twice.
    s.tap(...go)
    s.tap(...go)
    s.tap(...middle(s.box('Next load')))
    s.tap(...middle(s.box('Load it again')))
    s.click('Next load')
    expect(s.names()).toContain('Next load')
    vi.advanceTimersByTime(500)
    s.tap(...middle(s.box('Next load')))
    expect(s.names()).not.toContain('Next load')
  })

  it('GF-10: a round left in the middle of a lift comes back with it done', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    s.click(/^Lift/)
    vi.advanceTimersByTime(400)
    s.game.rest()
    const again = setup(null, s.text())
    expect(again.said()).toBe('30 on each truck, 17 left. 3 lumps of coal')
    expect(live(again, 'Submit')).toBe(true)
    again.press(/^ones/, '4')
    const third = setup(null, again.text())
    expect(third.names()).toContain('Lift 4 each')
  })

  it('BK-81: a later day starts one level down, with the round put away', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    s.click(/^Lift/)
    vi.setSystemTime(new Date(2000, 0, 2, 9))
    s.game.front()
    expect(s.state()).toMatchObject({ level: 2, lastVisitDay: '2000-01-02' })
    expect(board(s)).toEqual({ lifts: [], set: 0 })
    expect(s.names()).toContain('tens, rows: 0')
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
    expect(s.said()).toContain('4 are left')
    expect(s.game.back()).toBe(true)
    expect(s.game.back()).toBe(false)
    // The crane goes on where it was.
    expect(s.key('Submit').getAttribute('aria-disabled')).toBe('true')
    vi.advanceTimersByTime(2200)
    expect(s.key('Submit').getAttribute('aria-disabled')).toBeNull()
    expect(board(s)).toEqual({ lifts: [30], set: 0 })
  })

  it('LD-44: under reduce motion a lift is done at once, and one that ran short is held to be seen', () => {
    const s = setup(3, null, true)
    lift(s, 30, 200)
    expect(live(s, 'Submit')).toBe(true)
    s.press(/^ones/, '9')
    s.click(/^Lift/)
    vi.advanceTimersByTime(500)
    expect(drawn).toContain('Not enough for that.')
    expect(live(s, 'Submit')).toBe(false)
    vi.advanceTimersByTime(150)
    expect(live(s, 'Submit')).toBe(true)
  })

  it('LD-02, LD-05: the wheels, the lever and Submit are all free as soon as the crates are down, while the hooks go home', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    s.click(/^Lift/)
    const { free, total } = timing()
    expect(total).toBeGreaterThan(free + 200)
    vi.advanceTimersByTime(free - 30)
    expect([/^ones/, /^Lift/, 'Submit'].map((n) => live(s, n))).toEqual([false, false, false])
    vi.advanceTimersByTime(60)
    expect(live(s, /^ones/)).toBe(true)
    expect(live(s, 'Submit')).toBe(true)
    drawn.length = 0
    s.tap(...more(s.box(/^ones/)))
    vi.advanceTimersByTime(40)
    // What this lift took is written by now, and the next one under it. What is left is on the sign.
    expect(drawn).toEqual(expect.arrayContaining(['= 120', '1', '17', 'left', '30']))
    s.tap(...middle(s.box('Lift 1 each')))
    expect(board(s)).toEqual({ lifts: [30, 1], set: 0 })
  })

  it('LD-19: what is tapped while the crane works is done as soon as it is free, all of it, in turn', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    const pull = middle(s.box(/^Lift/))
    s.tap(...pull)
    vi.advanceTimersByTime(60)
    s.sounds.length = 0
    // The lever tapped twice lifts nothing more.
    s.tap(...pull)
    for (let i = 0; i < 3; i++) s.tap(...more(s.box(/^ones/)))
    expect(s.sounds).toEqual(['tick', 'tick', 'tick', 'tick'])
    expect(board(s)).toEqual({ lifts: [30], set: 0 })
    // Kept as it is now, it comes back without them.
    expect(setup(null, s.text()).names()).toContain('ones, single crates: 0')
    vi.advanceTimersByTime(timing().free)
    expect(board(s)).toEqual({ lifts: [30], set: 3 })
    expect(s.said()).toBe('3 each')
    // A whole lift, set and pulled while the one before is on its way.
    s.tap(...pull)
    s.press(/^ones/, '1')
    s.tap(...middle(s.box('Submit'))) // but never the trucks
    s.press(/^ones/, ' ')
    expect(board(s)).toEqual({ lifts: [30, 3], set: 0 })
    vi.advanceTimersByTime(timing().free + 60)
    expect(board(s)).toEqual({ lifts: [30, 3, 1], set: 0 })
    vi.advanceTimersByTime(1000)
    expect(live(s, 'Submit')).toBe(true)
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
    const [x, y] = middle(s.box(/^Lift/))
    s.drag([x, y - 40], [x, y + 50])
    vi.advanceTimersByTime(free - jerk!)
    expect(board(s)).toEqual({ lifts: [40, 30], set: 0 })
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
    expect(board(s)).toEqual({ lifts: [30], set: 2 })
  })

  it('LD-40: shrunk to half a folded screen and back, it still plays', () => {
    Object.assign(size, { W: 412, H: 915 })
    const s = setup(3)
    const go = (W: number, H: number): void => {
      Object.assign(size, { W, H })
      window.dispatchEvent(new Event('resize'))
      vi.advanceTimersByTime(60)
    }
    s.press(/^tens/, '1')
    s.click(/^Lift/)
    vi.advanceTimersByTime(300)
    go(412, 450)
    vi.advanceTimersByTime(2200)
    s.tap(...more(s.box(/^tens/)))
    s.tap(...middle(s.box('Lift 10 each')))
    vi.advanceTimersByTime(2200)
    expect(board(s)).toEqual({ lifts: [10, 10], set: 0 })
    go(412, 915)
    s.tap(...more(s.box(/^tens/)))
    s.tap(...middle(s.box('Lift 10 each')))
    vi.advanceTimersByTime(2200)
    s.press(/^ones/, '4')
    s.tap(...middle(s.box('Lift 4 each')))
    vi.advanceTimersByTime(2200)
    s.tap(...middle(s.box('Submit')))
    expect(s.names()).toContain('Next load')
  })

  it.each([
    [320, 568],
    [360, 560],
    [375, 553],
    [412, 450],
    [568, 320],
  ])('opens and lifts in a small window, %i x %i, whatever the boat brought', (W, H) => {
    for (const [crates, trucks] of [
      [999, 9],
      [991, 8],
      [999, 2],
    ] as const) {
      Object.assign(size, { W, H })
      const s = setup(null, withLoad(crates, trucks))
      lift(s, 100, 3400)
      lift(s, 900, 3400)
      expect(live(s, 'Submit')).toBe(true)
      s.click('Submit')
      vi.advanceTimersByTime(3000)
      expect(s.said()).toMatch(/^Not yet/)
      lift(s, 1, 3400)
      lift(s, 900, 3400)
      expect(s.names()).toContain('Load it again')
      s.game.stop()
    }
  })

  it('plays in every shape of window, and in a new one in the middle of a lift', () => {
    const s = setup(3)
    for (const [W, H] of [
      [915, 412],
      [412, 915],
      [1280, 776],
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
    // Four lifts of one each, and the coal is gone.
    expect(s.names()).toContain('Next load')
    expect(s.said()).toContain('4 on each truck, 121 left')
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
