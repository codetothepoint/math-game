// specs/stalls/w04-loading-dock.md LD-51: a round by taps alone, by drags and by keyboard alone, on the stall as it opens.
import { describe, expect, it, vi } from 'vitest'
import {
  freshState,
  readState,
  serializeState,
  startAtLevel,
  type DockState,
  type Level,
} from '../../src/stalls/loading-dock/logic/index.ts'
import { open } from '../../src/stalls/loading-dock/open.ts'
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
    expect(s.key('Submit').disabled).toBe(true)
    s.tap(...middle(s.box(/^Lift/)))
    expect(board(s)).toEqual({ lifts: [10], set: 0 })
    expect(s.said()).toBe('10 each, 12 left. 4 lumps of coal')
    vi.advanceTimersByTime(2200)
    expect(s.key('Submit').disabled).toBe(false)
    expect(s.key('Lift').disabled).toBe(true)
    const ones = more(s.box(/^ones/))
    for (let i = 0; i < 3; i++) s.tap(...ones)
    expect(s.said()).toBe('3 each')
    expect(board(s)).toEqual({ lifts: [10], set: 3 })
    s.tap(...middle(s.box(/^Lift/)))
    vi.advanceTimersByTime(2200)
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
    expect(s.key('Submit').disabled).toBe(true)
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
    expect(s.key('Submit').disabled).toBe(false)
    expect(s.focused()).toBe('Submit')
    s.click('Submit')
    expect(s.said()).toBe(
      'Not yet. There is more to share. 0 on each truck, 137 left. 4 × 0 + 137 = 137',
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
    s.press(/^ones/, '4')
    expect(s.key('Submit').disabled).toBe(true)
    const go = middle(s.box('Submit'))
    s.tap(...go)
    expect(board(s)).toEqual({ lifts: [30], set: 4 })
    s.press(/^ones/, '0')
    s.tap(...go)
    expect(s.names()).toContain('Next load')
  })

  it('a press begun before the result shows, or in its first moment, does not skip it', () => {
    const s = setup(1)
    const lever = middle(s.box(/^Lift/))
    s.tap(...lever)
    const go = middle(s.box('Submit'))
    // Begun while the crane works, let go once Submit is live.
    vi.advanceTimersByTime(500)
    s.send('pointerdown', ...go)
    vi.advanceTimersByTime(2500)
    expect(s.key('Submit').disabled).toBe(false)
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
    expect(again.key('Submit').disabled).toBe(false)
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
    expect(s.key('Submit').disabled).toBe(false)
    s.press(/^ones/, '9')
    s.click(/^Lift/)
    vi.advanceTimersByTime(700)
    expect(drawn).toContain('Not enough for that.')
    expect(s.key('Submit').getAttribute('aria-disabled')).toBe('true')
    vi.advanceTimersByTime(900)
    expect(s.key('Submit').disabled).toBe(false)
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
