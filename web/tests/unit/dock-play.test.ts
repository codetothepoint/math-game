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
import { lifting } from '../../src/stalls/loading-dock/view/beats.js'
import { RING } from '../../src/stalls/loading-dock/view/paint.js'
import { drawn, filled, middle, more, onStand, openOn, size, type Stand } from '../canvas-stand.ts'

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
    // While the crane works, the keys do nothing and the focus stays.
    s.press(/^tens/, '9')
    expect(board(s)).toEqual({ lifts: [30], set: 0 })
    vi.advanceTimersByTime(2200)
    expect(s.focused()).toBe('tens, rows: 0')
    s.press(/^ones/, 'ArrowUp')
    s.press(/^ones/, '4')
    s.key(/^Lift/).focus()
    s.click('Lift 4 each')
    vi.advanceTimersByTime(2200)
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
    expect(drawn).not.toContain('= 120,')
    vi.advanceTimersByTime(2500)
    expect(live(s, 'Submit')).toBe(false)
    expect(s.names()).toContain('tens, rows: 0')
    lift(s, 34)
    s.click('Submit')
    // It was no miss.
    expect(s.state()).toMatchObject({ climb: 1, fall: 0 })
  })

  it('LD-08, §4: with the coal gone the trucks can go, short, and Load it again is the same load', () => {
    const s = setup(3)
    for (const n of [40, 50, 60]) lift(s, n)
    s.key(/^Lift/).focus()
    lift(s, 70)
    expect(s.key(/^tens/).disabled).toBe(true)
    expect(live(s, 'Submit')).toBe(true)
    expect(s.focused()).toBe('Submit')
    s.click('Submit')
    expect(s.said()).toBe(
      'Out of coal. There was more to share. 0 on each truck, 137 left. 4 × 0 + 137 = 137',
    )
    vi.advanceTimersByTime(5000)
    expect(drawn.some((t) => t.startsWith('137 ÷ 4 = '))).toBe(false)
    s.click('Load it again')
    expect(s.state()).toMatchObject({
      fall: 1,
      unfinished: { counts: 'all', written: { lifts: [] } },
    })
    expect(s.state().unfinished?.round.load).toEqual({ crates: 137, trucks: 4 })
  })

  it('LD-07: Submit waits while a number is on the wheels, and pressing it then sends nothing', () => {
    const s = setup(3)
    lift(s, 30)
    s.key('Submit').focus()
    s.tap(...more(s.box(/^ones/)))
    expect(live(s, 'Submit')).toBe(false)
    // It only waits, so whoever is on it with the keyboard stays there.
    expect(s.focused()).toBe('Submit')
    const go = middle(s.box('Submit'))
    s.tap(...go)
    expect(board(s)).toEqual({ lifts: [30], set: 1 })
    expect(s.said()).toBe('Lift 1 each')
    s.press(/^ones/, '0')
    s.tap(...go)
    expect(s.names()).toContain('Next load')
  })

  it('a press begun before the result shows, or in its first moment, does not skip it', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    s.tap(...middle(s.box(/^Lift/)))
    const go = middle(s.box('Submit'))
    // Begun while the crane works, let go once Submit is live.
    vi.advanceTimersByTime(500)
    s.send('pointerdown', ...go)
    vi.advanceTimersByTime(2500)
    expect(live(s, 'Submit')).toBe(true)
    s.send('pointerup', ...go)
    expect(s.names()).not.toContain('Next load')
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
    vi.advanceTimersByTime(700)
    expect(drawn).toContain('Not enough for that.')
    expect(live(s, 'Submit')).toBe(false)
    vi.advanceTimersByTime(300)
    expect(live(s, 'Submit')).toBe(true)
  })

  it('LD-07, LD-44: Submit with a number on the wheels points at the lever, in words too, and under reduce motion by its ring', () => {
    for (const calm of [false, true]) {
      const s = setup(3, null, calm)
      lift(s, 30, 2200)
      s.press(/^ones/, '4')
      vi.advanceTimersByTime(300)
      s.sounds.length = 0
      filled.clear()
      s.click('Submit')
      vi.advanceTimersByTime(100)
      expect(s.said()).toBe('Lift 4 each')
      expect(s.sounds).toEqual(['tick'])
      expect(filled.has(RING)).toBe(calm)
      vi.advanceTimersByTime(600)
      expect(board(s)).toEqual({ lifts: [30], set: 4 })
    }
  })

  it('LD-02: the wheels are free as soon as the crates are down, and the lever once the hooks are home', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    s.click(/^Lift/)
    const { free, total } = lifting({ trucks: 4, opens: true, through: true })
    vi.advanceTimersByTime(free - 40)
    expect(live(s, /^ones/)).toBe(false)
    vi.advanceTimersByTime(80)
    expect(live(s, /^ones/)).toBe(true)
    expect(live(s, 'Submit')).toBe(false)
    drawn.length = 0
    s.tap(...more(s.box(/^ones/)))
    expect(s.names()).toContain('ones, single crates: 1')
    expect(board(s)).toEqual({ lifts: [30], set: 1 })
    // What this lift came to is written by now, and the next one under it.
    vi.advanceTimersByTime(60)
    expect(drawn).toEqual(expect.arrayContaining(['= 120,', '17 left', '1']))
    // The lever still waits. Pulled now, it goes off by itself when the hooks are home.
    expect(live(s, 'Lift 1 each')).toBe(false)
    s.tap(...middle(s.box('Lift 1 each')))
    expect(board(s)).toEqual({ lifts: [30], set: 1 })
    vi.advanceTimersByTime(total - free)
    expect(board(s)).toEqual({ lifts: [30, 1], set: 0 })
  })

  it('LD-02: a tap on a wheel just before it is free counts then, and one long before only makes it give', () => {
    for (const [each, through] of [
      [30, true],
      [40, false],
    ] as const) {
      const s = setup(3)
      s.press(/^tens/, String(each / 10))
      s.click(/^Lift/)
      const ones = more(s.box(/^ones/))
      const { free } = lifting({ trucks: 4, opens: true, through })
      vi.advanceTimersByTime(200)
      s.sounds.length = 0
      s.tap(...ones)
      s.press(/^tens/, '7')
      expect(s.sounds).toEqual(['tick', 'tick'])
      vi.advanceTimersByTime(free - 200 - 250)
      s.tap(...ones)
      s.press(/^ones/, 'ArrowUp')
      s.tap(...middle(s.box('Submit')))
      expect(board(s)).toEqual({ lifts: [each], set: 0 })
      // Kept as it is now, it comes back without them.
      expect(setup(null, s.text()).names()).toContain('ones, single crates: 0')
      vi.advanceTimersByTime(300)
      expect(board(s)).toEqual({ lifts: [each], set: 2 })
      expect(s.names()).toContain('Lift 2 each')
      expect(s.said()).toBe('2 each')
    }
  })

  it('CW-03: a finger that takes a wheel a moment too soon turns it from where it is once it is free', () => {
    const s = setup(3)
    s.press(/^tens/, '3')
    s.click(/^Lift/)
    const { free } = lifting({ trucks: 4, opens: true, through: true })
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
    s.tap(...middle(s.box('Submit')))
    expect(s.names()).toContain('Next load')
  })

  it('opens and lifts in the smallest windows, whatever the boat brought', () => {
    for (const [W, H] of [
      [320, 568],
      [360, 560],
      [375, 553],
      [412, 450],
      [568, 320],
    ] as const)
      for (const load of [
        { crates: 999, trucks: 9 },
        { crates: 991, trucks: 8 },
        { crates: 999, trucks: 2 },
      ]) {
        Object.assign(size, { W, H })
        const round = roundFor(3, load)
        const at3 = { ...startAtLevel(freshState(), 3, DAY), met: LEVELS }
        const job = { round, first: false, counts: 'all' as const }
        const s = setup(null, serializeState(withUnfinished(at3, job, newBoard(round))))
        lift(s, 100, 3400)
        lift(s, 900, 3400)
        expect(live(s, 'Submit')).toBe(true)
        s.click('Submit')
        vi.advanceTimersByTime(3000)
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
      const box = s.box(/^Lift/)
      expect(box.x + box.w).toBeLessThanOrEqual(W)
    }
    expect(board(s)).toEqual({ lifts: [1, 1, 1, 1], set: 0 })
    s.tap(...middle(s.box('Submit')))
    expect(s.names()).toContain('Next load')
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
