// specs/stalls/w04-warehouse-floor.md WF-51: a round by taps alone, by drags and by keyboard alone, on the stall as it opens.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { measure, pxOf, totalsOf } from '../../src/stalls/warehouse-floor/view/layout.js'
import {
  FIXED,
  readState,
  serializeState,
  startAtLevel,
  freshState,
} from '../../src/stalls/warehouse-floor/logic/index.ts'
import type { FloorState, Level } from '../../src/stalls/warehouse-floor/logic/index.ts'
import { open } from '../../src/stalls/warehouse-floor/open.ts'
import {
  drawn,
  inks,
  middle,
  more,
  onStand,
  openOn,
  size,
  written,
  type Stand,
} from '../canvas-stand.ts'

const DAY = '2000-01-01'
interface Setup extends Stand {
  state(): FloorState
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
/** Every time the small hand was drawn, by its outline. */
const hands: string[] = []
beforeEach(() => {
  hands.length = 0
  const Path = Path2D
  vi.stubGlobal('Path2D', function (d?: string) {
    if (typeof d === 'string' && d.startsWith('M2 0q8 -8 14 0')) hands.push(d)
    return new Path()
  })
})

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
  return { s, log, shown: () => log.filter((l) => l === 'shown').length }
}

describe('Warehouse Floor and the game around it', () => {
  const at = (stars: FloorState['stars'], run = 0): string =>
    serializeState({ ...startAtLevel(freshState(), 3, DAY), stars, run })

  it('TS-14: says that the player does well here on opening with the second star, and not with the first', () => {
    expect(listen(at(2)).log[0]).toBe('well')
    expect(listen(at(1, 4)).log).not.toContain('well')
  })

  it.each([false, true])(
    'TS-64: says once that a result is there, after the star it earned (reduce motion: %s)',
    (calm) => {
      const { s, log, shown } = listen(at(1, 4), calm)
      s.press(/^hundreds/, '3')
      s.press(/^tens/, '2')
      s.press(/^ones/, '2')
      vi.advanceTimersByTime(500)
      expect(log).not.toContain('shown')
      log.length = 0
      s.click('Submit')
      expect(log).toEqual(['well', 'write'])
      expect(readState(s.text()!)).toMatchObject({ stars: 2, run: 5 })
      vi.advanceTimersByTime(8000)
      expect(s.said()).toContain("That's a floor.")
      expect(shown()).toBe(1)
      s.click('Next floor')
      vi.advanceTimersByTime(3000)
      expect(shown()).toBe(1)
    },
  )

  it('TS-64: left while the crew still lays, it says nothing', () => {
    const { s, shown } = listen(at(0))
    s.press(/^ones/, '2')
    s.click('Submit')
    s.game.stop()
    vi.advanceTimersByTime(8000)
    expect(shown()).toBe(0)
  })
})

describe('Warehouse Floor, played', () => {
  it('WF-16: the first round ever, by taps: ten and two on the wheels, Submit, and the next floor', () => {
    const s = setup()
    expect(s.said()).toBe('Help Shakuntala order tiles for this floor. The bay: 13 across, 4 down')
    expect(s.names()).toEqual([
      'Learn how',
      'Part 10 × 4: 40 tiles',
      'Part 3 × 4: blank',
      'tens, strips: 0',
      'ones, single tiles: 0',
      'Submit',
    ])
    expect(s.key('Submit').getAttribute('aria-disabled')).toBe('true')
    s.tap(...more(s.box(/^tens/)))
    const ones = more(s.box(/^ones/))
    s.tap(...ones)
    s.tap(...ones)
    expect(s.said()).toBe('12 tiles')
    expect(s.state().unfinished?.written.numbers).toEqual([40, 12])
    s.tap(...middle(s.box('Submit')))
    expect(s.state()).toMatchObject({ unfinished: null, met: [1], climb: 0 })
    vi.advanceTimersByTime(3000)
    expect(s.said()).toContain("That's a floor.")
    expect(s.said()).toContain('52 tiles')
    s.tap(...middle(s.box('Next floor')))
    expect(s.state().unfinished?.round).toMatchObject({ level: 1, given: 0 })
    expect(s.sounds).toEqual(expect.arrayContaining(['peg', 'press', 'clack', 'proper']))
  })

  it('WF-05, CW-03: level 2 by keyboard alone', () => {
    const s = setup(2)
    s.press('Add a chalk line: 24 across', 'Enter')
    s.click('Add a chalk line: 24 across')
    expect(s.state().unfinished?.written.lines.across).toEqual([20])
    const active = (): string | null | undefined =>
      document.body.querySelector('div')?.shadowRoot?.activeElement?.getAttribute('aria-label')
    expect(active()).toBe('Chalk line at 20 across, between 20 and 4')
    s.press(/^Chalk line/, 'ArrowLeft', true)
    expect(s.state().unfinished?.written.lines.across).toEqual([10])
    s.press(/^Chalk line/, 'ArrowRight')
    expect(active()).toBe('Chalk line at 11 across, between 11 and 13')
    s.press(/^Chalk line/, 'Delete')
    expect(s.state().unfinished?.written.lines.across).toEqual([])
    s.click('Add a chalk line: 24 across')
    s.press(/^hundreds/, '1')
    s.press(/^tens/, 'ArrowUp')
    s.press(/^tens/, 'ArrowUp')
    s.click('Part 4 × 6: blank')
    s.press(/^tens/, '2')
    s.press(/^ones/, '4')
    expect(s.state().unfinished?.written.numbers).toEqual([120, 24])
    s.click('Submit')
    vi.advanceTimersByTime(3000)
    expect(s.said()).toContain('144 tiles')
    s.click('Next floor')
    expect(s.state().unfinished?.round.level).toBe(2)
  })

  it('WF-02, WF-04: a string pulled from the frame snaps on a whole tile, moves, and is wiped off past the frame', () => {
    const s = setup(3)
    const top = s.box(/across$/)
    const tile = top.w / 23
    s.drag([top.x + tile * 17.3, top.y + 30], [top.x + tile * 20.2, top.y + 150])
    expect(s.state().unfinished?.written.lines.across).toEqual([20])
    const left = s.box(/down$/)
    s.drag([left.x + 24, left.y + tile * 9], [left.x + 200, left.y + tile * 10.1])
    expect(s.state().unfinished?.written.lines).toEqual({ across: [20], down: [10] })
    // Moved by its own end, two tiles back.
    const end = middle(s.box(/^Chalk line at 20/))
    s.drag(end, [end[0] - tile * 2, end[1]])
    expect(s.state().unfinished?.written.lines.across).toEqual([18])
    // Out past the frame, it is gone.
    s.drag(middle(s.box(/^Chalk line at 18/)), [2, top.y + 120])
    expect(s.state().unfinished?.written.lines).toEqual({ across: [], down: [10] })
    expect(s.sounds).toEqual(expect.arrayContaining(['boing', 'sponge', 'tick']))
  })

  /** The words drawn in the next two frames. */
  const now = (): string[] => {
    drawn.length = 0
    vi.advanceTimersByTime(40)
    return [...drawn]
  }

  it('WF-01, WF-02: the numbers on the string follow a pull, and the whole width stays', () => {
    const s = setup(3)
    /** The two numbers on the string's own tag are drawn over everything else. */
    const pair = (words: string[]): string[] => words.filter((w) => /^\d+$/.test(w)).slice(-2)
    vi.advanceTimersByTime(400)
    const top = s.box(/across$/)
    const left = s.box(/down$/)
    const tile = top.w / 23
    const at = (n: number, y: number) => [top.x + tile * n, left.y + y] as const
    s.send('pointerdown', ...at(17, -8))
    s.send('pointermove', ...at(17, 90))
    let words = now()
    expect(pair(words)).toEqual(['17', '6'])
    expect(words).toEqual(expect.arrayContaining(['23', '14', '17 × 14', '6 × 14']))
    s.send('pointermove', ...at(20, 90))
    words = now()
    expect(pair(words)).toEqual(['20', '3'])
    expect(words).toEqual(expect.arrayContaining(['23', '14']))
    s.send('pointermove', ...at(22, 90))
    expect(pair(now())).toEqual(['22', '1'])
    s.send('pointermove', ...at(20, 90))
    s.send('pointerup', ...at(20, 90))
    vi.advanceTimersByTime(900)
    // Let go, the parts say it and the string is still; chosen, it says it again.
    s.tap(...middle(s.box(/^Part 20/)))
    words = now()
    expect(words).not.toContain('20')
    expect(words).toEqual(expect.arrayContaining(['23', '14', '20 × 14']))
    s.tap(...middle(s.box(/^Chalk line at 20/)))
    words = now()
    expect(pair(words)).toEqual(['20', '3'])
    s.click('Move the line one tile on')
    words = now()
    expect(pair(words)).toEqual(['21', '2'])
    expect(words).toEqual(expect.arrayContaining(['23', '14']))
  })

  it('WF-02: off the frame, or where no more lines can go, a string has no numbers', () => {
    const s = setup(3)
    const top = s.box(/across$/)
    const tile = top.w / 23
    const y = s.box(/down$/).y
    s.drag([top.x + tile * 20, y - 8], [top.x + tile * 20, y + 90])
    s.drag([top.x + tile * 10, y - 8], [top.x + tile * 10, y + 90])
    expect(lines(s)?.across).toEqual([10, 20])
    vi.advanceTimersByTime(900)
    s.drag([top.x + tile * 5, y - 8], [top.x + tile * 5, y + 90], false)
    expect(now()).not.toContain('5')
    s.send('pointerup', top.x + tile * 5, y + 90)
    s.drag([top.x + tile * 10, y - 8], [top.x + tile * 7, y - 8], false)
    // The stretch on its other side ends at the line at 20.
    expect(now()).toEqual(expect.arrayContaining(['7', '13', '23']))
    s.send('pointermove', 2, y - 8)
    const words = now()
    expect(words).not.toContain('13')
    expect(words).toEqual(expect.arrayContaining(['23', '14']))
  })

  it('WF-02, WF-43: a line that the keyboard is on has its numbers too', () => {
    const s = setup(3)
    s.click(/across$/)
    drawn.length = 0
    s.press(/^Chalk line at 20/, 'ArrowRight')
    vi.advanceTimersByTime(900)
    expect(drawn).toEqual(expect.arrayContaining(['21', '2']))
    s.key('Submit').blur()
    ;(s.key(/^Chalk line at 21/) as HTMLElement).blur()
    vi.advanceTimersByTime(50)
    drawn.length = 0
    s.click(/^Part 21/)
    vi.advanceTimersByTime(50)
    expect(drawn).toContain('23')
    expect(drawn).not.toContain('21')
  })

  it('WF-02, WF-05: with one line chosen, another moved by the arrow keys has the numbers', () => {
    const s = setup(3)
    s.click(/across$/)
    s.click(/down$/)
    s.click(/^Chalk line at 20 across/)
    const pair = (): string[] =>
      now()
        .filter((w) => /^\d+$/.test(w))
        .slice(-2)
    expect(pair()).toEqual(['20', '3'])
    s.press(/^Chalk line at 10 down/, 'ArrowDown')
    expect(pair()).toEqual(['11', '3'])
    expect(s.names()).not.toContain('Wipe the line off')
  })

  it('WF-05: a chosen line is let go when a wheel or a part is touched, or a wheel turned from the keyboard', () => {
    const s = setup(3)
    s.click(/across$/)
    const choose = (): void => {
      s.click(/^Chalk line at 20/)
      expect(s.names()).toContain('Wipe the line off')
    }
    for (const spot of [
      more(s.box(/^tens/)),
      middle(s.box(/^Part 3 × 14/)),
      middle(s.box(/^Part 20 × 14/)),
    ]) {
      choose()
      s.send('pointerdown', ...spot)
      expect(s.names()).not.toContain('Wipe the line off')
      s.send('pointerup', ...spot)
    }
    choose()
    s.press(/^ones/, '4')
    expect(s.names()).not.toContain('Wipe the line off')
    // A tap on the line itself still lets it go, and doesn't choose it again.
    choose()
    s.tap(...middle(s.box(/^Chalk line at 20/)))
    expect(s.names()).not.toContain('Wipe the line off')
  })

  it('WF-41: a tap or a pull on the bay’s own tags adds a line, where they stand furthest off too', () => {
    for (const [W, H] of [
      [850, 880],
      [1920, 1080],
      [667, 375],
    ] as const) {
      Object.assign(size, { W, H })
      const s = setup(3)
      const M = measure({ W, H, safe: { top: 0, right: 0, bottom: 0, left: 0 } }, FIXED[3].bay, 3)
      const [over, before] = totalsOf(M).map((t) => middle(t.box))
      s.tap(...over!)
      expect(lines(s)).toEqual({ across: [10], down: [] })
      const [x, y] = [before![0] - 12, before![1]]
      s.drag([x, y], [M.bay.x + M.bay.w / 2, y + M.U * 2])
      expect(lines(s)?.down).toHaveLength(1)
    }
  })

  it('a swipe across the bay itself pulls a string its own way', () => {
    const s = setup(3)
    const b = s.box('Part 23 × 14: blank')
    s.drag([b.x + (b.w * 10) / 23, b.y + 40], [b.x + (b.w * 10) / 23 + 4, b.y + b.h - 30])
    expect(s.state().unfinished?.written.lines).toEqual({ across: [10], down: [] })
  })

  it('WF-05: by taps, a line at the nearest ten, then its three buttons', () => {
    const s = setup(3)
    const top = s.box(/across$/)
    s.tap(top.x + top.w - 4, top.y + 20)
    expect(s.state().unfinished?.written.lines.across).toEqual([20])
    s.tap(...middle(s.box(/^Chalk line at 20/)))
    s.tap(...middle(s.box('Move the line one tile on')))
    s.tap(...middle(s.box('Move the line one tile on')))
    s.tap(...middle(s.box('Move the line one tile back')))
    expect(s.state().unfinished?.written.lines.across).toEqual([21])
    s.tap(...middle(s.box('Wipe the line off')))
    expect(s.state().unfinished?.written.lines.across).toEqual([])
  })

  it('CW-03: a wheel under a finger follows it, one digit at a time, and settles on what it shows', () => {
    const s = setup(2)
    const wheel = s.box(/^tens/)
    const [x, y] = middle(wheel)
    s.drag([x, y - 40], [x, y - 40 + wheel.h * 0.6 * 3], false)
    expect(s.state().unfinished?.written.numbers).toEqual([30])
    s.game.rest() // the finger is taken away
    expect(s.names()).toContain('tens, strips: 3')
  })

  it('WF-06, §4: any cut goes; short and over are said part by part, and Lay it again is the same bay', () => {
    const s = setup(3)
    s.click(/across$/)
    s.click(/^Part 20/)
    s.press(/^hundreds/, '2')
    s.press(/^tens/, '7')
    s.click(/^Part 3/)
    s.press(/^tens/, '4')
    s.press(/^ones/, '4')
    s.click('Submit')
    vi.advanceTimersByTime(4000)
    expect(s.said()).toContain('Not yet. Too many here, too few there.')
    expect(s.said()).toContain('20 × 14: 10 tiles short')
    expect(s.said()).toContain('3 × 14: 2 tiles too many')
    expect(s.said()).not.toContain('322')
    s.click('Lay it again')
    expect(s.state().unfinished).toMatchObject({
      round: { bay: { across: 23, down: 14 } },
      written: { numbers: [0], lines: { across: [], down: [] } },
    })
  })

  it('GF-10: an unfinished round comes back as it was', () => {
    const s = setup(3)
    s.click(/across$/)
    s.press(/^hundreds/, '2')
    const text = serializeState(s.state())
    s.game.rest()
    const again = setup(null, text)
    expect(again.names()).toEqual(
      expect.arrayContaining(['Part 20 × 14: 200 tiles', 'Part 3 × 14: blank']),
    )
  })

  it('BK-81: a later day starts one level down, with the round put away', () => {
    const s = setup(3)
    s.click(/across$/)
    vi.setSystemTime(new Date(2000, 0, 2, 9))
    s.game.front()
    expect(s.state()).toMatchObject({ level: 2, lastVisitDay: '2000-01-02' })
    expect(s.state().unfinished?.round.level).toBe(2)
  })

  it('TS-34, GF-22: the lesson opens over a round, holds it, and back closes it', () => {
    const s = setup(3)
    s.click(/across$/)
    s.press(/^hundreds/, '2')
    const before = s.state()
    s.tap(...middle(s.box('Learn how')))
    expect(s.game.covered()).toBe(true)
    expect(s.bars.at(-1)?.hidden).toBe(true)
    expect(s.names()).toEqual(['Close the lesson', 'Next'])
    s.tap(...middle(s.box('Next')))
    s.click('Next')
    s.click('Next')
    expect(s.names()).toEqual(['Close the lesson', 'Back', 'Play'])
    expect(s.game.back()).toBe(true)
    expect(s.game.back()).toBe(false)
    expect(s.state()).toEqual(before)
    // While the crew lays, the lesson stops them.
    s.click(/^Part 3/)
    s.press(/^tens/, '4')
    s.click('Submit')
    vi.advanceTimersByTime(300)
    s.click('Learn how')
    vi.advanceTimersByTime(9000)
    s.click('Close the lesson')
    expect(s.names()).toEqual(['Learn how', 'Submit'])
    vi.advanceTimersByTime(3000)
    expect(s.names()).toEqual(['Learn how', 'Next floor', 'Lay it again'])
  })

  it('WF-44: under reduce motion the result comes at once', () => {
    const s = setup(1, null, true)
    s.press(/^tens/, '1')
    s.press(/^ones/, '2')
    s.click('Submit')
    vi.advanceTimersByTime(200)
    expect(s.names()).toContain('Next floor')
  })

  it('plays in every shape of window, and in a new one mid-round', () => {
    const s = setup(3)
    s.click(/across$/)
    s.click(/down$/)
    for (const [w, h] of [
      [927, 411],
      [411, 927],
      [1280, 776],
      [360, 640],
    ] as const) {
      Object.assign(size, { W: w, H: h })
      window.dispatchEvent(new Event('resize'))
      vi.advanceTimersByTime(50)
      const part = s.box(/^Part 20 × 10/)
      expect(part.x + part.w).toBeLessThanOrEqual(w)
      s.tap(...middle(s.box(/^Part 3 × 4/)))
      expect(s.key(/^Part 3 × 4/).getAttribute('aria-pressed')).toBe('true')
      s.tap(...middle(part))
      expect(s.key(/^Part 20 × 10/).getAttribute('aria-pressed')).toBe('true')
    }
  })

  /** A level 2 or 3 round on another bay than its fixed one. */
  const onBay = (level: Level, bay: string, calm = false): Setup => {
    const saved = JSON.parse(serializeState(startAtLevel(freshState(), level, DAY))) as Record<
      string,
      unknown
    >
    const lines = { across: [], down: [] }
    saved['unfinished'] = {
      level,
      bay,
      given: 0,
      first: false,
      counts: 'all',
      lines,
      numbers: [0],
      chosen: 0,
      ...(level > 3 ? { total: 0 } : {}),
    }
    return setup(null, JSON.stringify(saved), calm)
  }
  const lines = (s: Setup) => s.state().unfinished?.written.lines

  it('WF-02, WF-05: on a shallow bay the frame itself takes a pull and a tap', () => {
    for (const [w, h] of [
      [411, 923],
      [360, 780],
      [923, 411],
      [850, 880],
      [1280, 800],
    ] as const) {
      Object.assign(size, { W: w, H: h })
      const s = onBay(2, '99x3')
      const [x, y] = middle(s.box('Part 99 × 3: blank'))
      const frame = s.box('Add a chalk line: 99 across')
      const edge = frame.y + frame.h // the bay's top
      s.drag([x, edge - 6], [x, edge + 40])
      expect(lines(s)?.across).toHaveLength(1)
      s.click(/^Chalk line/)
      s.click('Wipe the line off')
      s.tap(x, edge - 6)
      expect(lines(s)).toEqual({ across: [50], down: [] })
      expect(y).toBeGreaterThan(edge)
      const left = s.box('Add a chalk line: 3 down')
      const side = frame.x - 6 // just off the bay's left edge
      s.drag([side, y - 1], [side + 60, y - 1])
      expect(lines(s)?.down, String(left.y)).toHaveLength(1)
    }
  })

  it('WF-41: a tap on a thin part’s tag chooses the part, over a line’s end too', () => {
    Object.assign(size, { W: 411, H: 923 })
    const s = onBay(2, '99x3')
    s.click('Add a chalk line: 99 across')
    expect(lines(s)?.across).toEqual([90])
    const part = s.box(/^Part 9 × 3/)
    // The tags are in a row under the frame, each under its part; the last is against the window's edge.
    const y = part.y + part.h / 2 + 5 + 12 + 8 + 13 + 4
    s.tap(size.W - 6 - 44, y)
    expect(s.key(/^Part 9 × 3/).getAttribute('aria-pressed')).toBe('true')
    s.tap(middle(s.box(/^Part 90 × 3/))[0], y)
    expect(s.key(/^Part 90 × 3/).getAttribute('aria-pressed')).toBe('true')
    expect(lines(s)?.across).toEqual([90])
    expect(s.names()).not.toContain('Wipe the line off')
  })

  it('WF-05: after a step the chosen line is still the chosen one, and its buttons stand by it', () => {
    const s = setup(3)
    s.click(/across$/)
    s.click(/^Chalk line at 20/)
    const at = s.box('Wipe the line off').x
    s.click('Move the line one tile on')
    expect(s.key(/^Chalk line at 21/).getAttribute('aria-pressed')).toBe('true')
    const tile = s.box(/across$/).w / 23
    expect(s.box('Wipe the line off').x).toBeCloseTo(at + tile)
  })

  it('WF-04: a line taken a little off its middle doesn’t jump, and holds its tile as the finger lifts', () => {
    const s = setup(3)
    s.click(/across$/)
    const [x, y] = middle(s.box(/^Chalk line at 20/))
    const tile = s.box(/across$/).w / 23
    s.drag([x + 15, y], [x + 15 - tile * 3, y])
    expect(lines(s)?.across).toEqual([17])
    const [x2] = middle(s.box(/^Chalk line at 17/))
    s.drag([x2, y], [x2 - tile, y], false)
    s.send('pointermove', x2 - tile * 1.5 - 2, y)
    s.send('pointerup', x2 - tile * 1.5 - 2, y)
    expect(lines(s)?.across).toEqual([16])
  })

  it('a tap that slides a little is still a tap: on a part it cuts nothing, and on a wheel it turns it', () => {
    const s = setup(3)
    s.click(/across$/)
    const [x, y] = middle(s.box(/^Part 3 × 14/))
    s.drag([x, y], [x + 2, y + 10])
    expect(s.key(/^Part 3 × 14/).getAttribute('aria-pressed')).toBe('true')
    expect(lines(s)).toEqual({ across: [20], down: [] })
    const [wx, wy] = more(s.box(/^tens/))
    s.drag([wx, wy], [wx + 2, wy - 11])
    expect(s.names()).toContain('tens, strips: 1')
  })

  it('a thumb resting on the bench doesn’t stop another finger', () => {
    const s = setup(3)
    s.send('pointerdown', 2, size.H - 4, 7)
    s.tap(...more(s.box(/^tens/)))
    s.send('pointerup', 2, size.H - 4, 7)
    expect(s.names()).toContain('tens, strips: 1')
  })

  /** Level 2's 24 × 6 in one part, with this many tiles written. */
  const send = (digits: string, calm = false): Setup => {
    const s = setup(2, null, calm)
    ;['hundreds', 'tens', 'ones'].forEach((place, i) => {
      s.press(new RegExp(`^${place}`), digits[i]!)
    })
    return s
  }

  it('WF-44, WF-13: under reduce motion a single missed part shows its rows', () => {
    const s = send('140', true)
    s.click('Submit')
    vi.advanceTimersByTime(300)
    expect(s.said()).toContain('Four tiles short.')
    expect(drawn).toContain('6 rows of 24')
  })

  it('WF-11: a press begun while the crew works, or just as they finish, is not Next floor', () => {
    const s = send('140')
    const go = middle(s.box('Submit'))
    s.tap(...go)
    vi.advanceTimersByTime(200)
    s.send('pointerdown', ...go)
    vi.advanceTimersByTime(1500)
    expect(s.names()).toContain('Next floor')
    s.send('pointerup', ...go)
    expect(s.names()).toContain('Next floor')
    s.tap(...middle(s.box('Next floor')))
    expect(s.names()).not.toContain('Next floor')
    // Tapped again and again until it shows, it still shows.
    const more = send('140')
    more.tap(...go)
    while (!more.names().includes('Next floor')) vi.advanceTimersByTime(16)
    more.tap(...middle(more.box('Next floor')))
    expect(more.names()).toContain('Next floor')
    vi.advanceTimersByTime(500)
    more.tap(...middle(more.box('Next floor')))
    expect(more.names()).not.toContain('Next floor')
  })

  it('WF-11: held sideways, one more tap on Submit isn’t Lay it again either, nor is a key', () => {
    Object.assign(size, { W: 915, H: 412 })
    const s = send('140')
    const go = s.box('Submit')
    const left = [go.x + 30, go.y + go.h / 2] as const
    s.tap(...left)
    while (!s.names().includes('Next floor')) vi.advanceTimersByTime(16)
    const again = s.box('Lay it again')
    expect(left[0]).toBeGreaterThan(again.x)
    expect(left[0]).toBeLessThan(again.x + again.w)
    s.tap(...left)
    s.click('Lay it again')
    s.click('Next floor')
    expect(s.names()).toContain('Lay it again')
    vi.advanceTimersByTime(500)
    s.tap(...left)
    expect(s.names()).not.toContain('Lay it again')
  })

  it('WF-43: from the keyboard, the focus goes from Submit to Next floor, and on to the next round', () => {
    const s = send('144')
    s.key('Submit').focus()
    s.click('Submit')
    // A browser takes the focus from a button that is greyed.
    s.key('Submit').blur()
    vi.advanceTimersByTime(1500)
    expect(s.focused()).toBe('Next floor')
    const held = new KeyboardEvent('keydown', {
      key: 'Enter',
      repeat: true,
      bubbles: true,
      cancelable: true,
    })
    s.key('Next floor').dispatchEvent(held)
    expect(held.defaultPrevented).toBe(true)
    s.click('Next floor')
    expect(s.focused()).toMatch(/^Add a chalk line: \d+ across$/)
    // By a finger, it goes nowhere.
    const by = send('144')
    ;(document.activeElement as HTMLElement | null)?.blur()
    by.key(/^ones/).blur()
    by.tap(...middle(by.box('Submit')))
    vi.advanceTimersByTime(1500)
    expect(by.focused()).not.toBe('Next floor')
  })

  it('the sounds that fell due while the game was away are left out', () => {
    const s = send('144')
    s.click('Submit')
    vi.advanceTimersByTime(900)
    expect(s.names()).toContain('Next floor')
    s.sounds.length = 0
    // Away: time goes on and no frame comes.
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

  /** Level 4's 36 × 25 cut at its tens, by the keyboard. */
  const cutFour = (calm = false): Setup => {
    const s = setup(4, null, calm)
    s.click(/^Add a chalk line: 36 across/)
    s.click(/^Add a chalk line: 25 down/)
    ;(s.key(/^Chalk line at 20 down/) as HTMLElement).blur()
    return s
  }
  const dial = (s: Setup, n: number): void => {
    const all = ['ten thousands', 'thousands', 'hundreds', 'tens', 'ones']
    const have = s.names().filter((name) => /: \d$/.test(name)).length
    const digits = String(n).padStart(have, '0')
    all.slice(-have).forEach((place, i) => {
      s.press(new RegExp(`^${place}`), digits[i]!)
    })
  }
  const PARTS = { 'Part 30 × 20': 600, 'Part 6 × 20': 120, 'Part 30 × 5': 150, 'Part 6 × 5': 30 }
  const count = (s: Setup, parts: Record<string, number>): void => {
    for (const [name, n] of Object.entries(parts)) {
      s.click(new RegExp(`^${name}`))
      dial(s, n)
    }
  }
  const total = (s: Setup) => s.state().unfinished?.written.total

  it('WF-12: level 4 by taps: the parts, then the total on the docket, which Submit waits for', () => {
    const s = cutFour()
    expect(s.names().filter((n) => /^(Part|The total|thousands)/.test(n))).toEqual([
      'Part 30 × 20: blank',
      'Part 6 × 20: blank',
      'Part 30 × 5: blank',
      'Part 6 × 5: blank',
      'The total: blank',
      'thousands, stacks of ten slabs: 0',
    ])
    count(s, PARTS)
    expect(s.key('Submit').getAttribute('aria-disabled')).toBe('true')
    // Anywhere on its place is it, and so is just beside it.
    const at = s.box('The total: blank')
    s.tap(at.x + at.w / 2, at.y + at.h / 2)
    expect(s.key('The total: blank').getAttribute('aria-pressed')).toBe('true')
    expect(
      s
        .names()
        .some((n) => n.startsWith('Part') && s.key(n).getAttribute('aria-pressed') === 'true'),
    ).toBe(false)
    expect(s.said()).toBe('The total: blank')
    s.tap(...more(s.box(/^hundreds/)))
    expect(total(s)).toBe(100)
    expect(s.names()).toContain('Part 6 × 5: 30 tiles')
    dial(s, 900)
    expect(s.names()).toContain('The total: 900 tiles')
    s.tap(...middle(s.box('Submit')))
    vi.advanceTimersByTime(3500)
    expect(s.said()).toContain("That's a floor.")
    expect(s.said()).toContain('900 tiles')
    // WF-13: it counts up in the total's place, and ends on the player's own.
    drawn.length = 0
    vi.advanceTimersByTime(4000)
    expect(drawn).toEqual(expect.arrayContaining(['600', '720', '870', '900']))
    s.tap(...middle(s.box('Next floor')))
    expect(s.state()).toMatchObject({ level: 4, climb: 1 })
    expect(total(s)).toBe(0)
  })

  it('WF-12: a tap a finger’s width from the total’s place is a tap on it, and one on a part’s number is that part’s', () => {
    for (const [W, H] of [
      [850, 880],
      [412, 915],
      [915, 412],
      [360, 640],
    ] as const) {
      Object.assign(size, { W, H })
      const s = cutFour()
      count(s, PARTS)
      const { counter, docket } = measure(
        { W, H, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
        FIXED[4].bay,
        4,
      )
      const [x, y] = middle(s.box('The total: blank'))
      for (const [dx, dy] of [
        [0, 0],
        [30, 0],
        [0, 22],
        [40, 14],
      ] as const) {
        const p = { x: x + dx, y: y + dy }
        if (p.y > docket.y + docket.h || p.x > docket.x + docket.w + 20 || p.x > counter.x + 999)
          continue
        s.click(/^Part 6 × 5/)
        s.tap(p.x, p.y)
        expect(
          s.key(/^The total/).getAttribute('aria-pressed'),
          `${String(W)} ${String([dx, dy])}`,
        ).toBe('true')
      }
    }
  })

  /** Whether a place is lit, in what is drawn in the next moment. */
  const glows = (ms = 300): boolean => {
    inks.clear()
    vi.advanceTimersByTime(ms)
    return inks.has('#e8930c')
  }

  it('WF-12: the total’s place glows once every part has a number and nothing was done for 1.5 seconds, until it is tapped', () => {
    for (const calm of [false, true]) {
      const s = cutFour(calm)
      count(s, { ...PARTS, 'Part 6 × 5': 0 })
      expect(glows(5000), 'a part is still blank').toBe(false)
      count(s, { 'Part 6 × 5': 30 })
      expect(glows(1300), 'too soon').toBe(false)
      s.tap(...more(s.box(/^ones/))) // something is done, so it waits again
      expect(glows(1300), 'too soon again').toBe(false)
      expect(glows(500), 'its turn').toBe(true)
      // On and on, but still under reduce motion.
      expect(glows(400)).toBe(!calm)
      s.tap(...middle(s.box('The total: blank')))
      expect(glows(5000), 'tapped').toBe(false)
      s.game.stop()
    }
  })

  it('WF-09: a tap on grey Submit lights the first place still to be written, once', () => {
    const s = cutFour()
    const go = middle(s.box('Submit'))
    expect(glows(900)).toBe(false)
    s.tap(...go)
    expect(glows()).toBe(true)
    vi.advanceTimersByTime(1200)
    expect(glows()).toBe(false)
    expect(s.key(/^Part 30 × 20/).getAttribute('aria-pressed')).toBe('true')
    count(s, PARTS)
    s.tap(...go)
    expect(glows()).toBe(true) // the total is what is left
    expect(s.state().unfinished).not.toBeNull()
  })

  it('WF-12, WF-13: a missed total alone: the parts light with their own numbers, and Lay it again asks only for the total', () => {
    const s = cutFour()
    count(s, PARTS)
    s.click('The total: blank')
    dial(s, 890)
    s.click('Submit')
    vi.advanceTimersByTime(2500)
    expect(s.said()).toBe(
      'Not yet. Add the parts again. 30 × 20: full 6 × 20: full 30 × 5: full 6 × 5: full The total: 890 tiles',
    )
    drawn.length = 0
    vi.advanceTimersByTime(6000)
    expect(drawn).toEqual(expect.arrayContaining(['6 × 20', '150', '890']))
    expect(drawn).not.toContain('900')
    s.click('Lay it again')
    expect(s.state().unfinished?.written).toEqual({
      lines: { across: [30], down: [20] },
      numbers: [600, 120, 150, 30],
      chosen: 'total',
      total: 0,
    })
    expect(s.key('The total: blank').getAttribute('aria-pressed')).toBe('true')
    dial(s, 900)
    s.click('Submit')
    vi.advanceTimersByTime(4000)
    expect(s.said()).toContain("That's a floor.")
  })

  it('WF-12: Lay it again after a missed total says what is left to do, and its place glows until a wheel is turned', () => {
    for (const calm of [false, true]) {
      const s = cutFour(calm)
      count(s, PARTS)
      s.click('The total: blank')
      dial(s, 890)
      s.click('Submit')
      vi.advanceTimersByTime(3500)
      drawn.length = 0
      s.click('Lay it again')
      expect(s.said()).toBe('Add the parts again. The total: blank')
      expect(glows(1300), 'too soon').toBe(false)
      // Drawn once, on as many lines as it takes, and nobody says it.
      const all = drawn.join(' ')
      expect(all).toContain('Add the parts again.')
      expect(all).not.toContain('Help')
      expect(all).not.toContain('Not yet')
      expect(glows(400), 'its turn').toBe(true)
      if (!calm) expect(glows(3000), 'on and on').toBe(true)
      s.tap(...more(s.box(/^hundreds/)))
      vi.advanceTimersByTime(400)
      drawn.length = 0
      expect(glows(5000), 'a wheel was turned').toBe(false)
      // TS-31: what is to be done stays until Submit.
      if (!calm) expect(drawn.join(' ')).toContain('Add the parts')
      s.game.stop()
    }
  })

  it('WF-12, WF-16: the glow and the small hand show while a thumb only rests on the screen', () => {
    const s = cutFour()
    count(s, { ...PARTS, 'Part 6 × 5': 0 })
    s.send('pointerdown', 2, size.H - 4, 7)
    count(s, { 'Part 6 × 5': 30 })
    const hand = (ms: number): boolean => {
      hands.length = 0
      vi.advanceTimersByTime(ms)
      return hands.length > 0
    }
    expect(glows(1200), 'too soon').toBe(false)
    expect(hand(100)).toBe(false)
    vi.advanceTimersByTime(400)
    expect(glows(1000)).toBe(true)
    expect(hand(200)).toBe(true)
    // A finger that is on something is doing something.
    s.send('pointerdown', ...middle(s.box(/^ones/)), 8)
    expect(glows(5000)).toBe(false)
    expect(hand(200)).toBe(false)
  })

  it('WF-16: level 2’s small hand moves while a thumb rests, too', () => {
    const s = setup(2)
    s.send('pointerdown', 2, size.H - 4, 7)
    vi.advanceTimersByTime(100)
    hands.length = 0
    vi.advanceTimersByTime(300)
    expect(hands.length).toBeGreaterThan(5)
  })

  it('WF-13: the docket lights the number of each missed part in turn, with its rows', () => {
    for (const [W, H] of [
      [850, 880],
      [360, 640],
    ] as const) {
      Object.assign(size, { W, H })
      const s = cutFour()
      count(s, { ...PARTS, 'Part 6 × 20': 110, 'Part 30 × 5': 160 })
      s.click(/^The total/)
      dial(s, 900)
      s.click('Submit')
      while (!s.names().includes('Next floor')) vi.advanceTimersByTime(16)
      const lit = (ms: number): string[] => {
        written.length = drawn.length = 0
        vi.advanceTimersByTime(ms)
        const on = written.filter((w) => w.on === '#ffe07a').map((w) => w.text)
        return [...new Set(on)].filter((t) => /^\d+$/.test(t))
      }
      expect(lit(1400)).toEqual([])
      expect(lit(2500)).toEqual(['110'])
      expect(drawn).toContain('20 rows of 6')
      expect(lit(2500)).toEqual(['160'])
      expect(drawn).toContain('5 rows of 30')
      expect(lit(2500)).toEqual(['110'])
      s.game.stop()
    }
  })

  it('WF-09: grey Submit can be reached and pressed from the keyboard, and names the first place still to be written', () => {
    const s = cutFour()
    const go = s.key('Submit')
    expect([go.disabled, go.getAttribute('aria-disabled')]).toEqual([false, 'true'])
    go.focus()
    s.click('Submit')
    expect(s.said()).toBe('Part 30 × 20: blank')
    expect(glows()).toBe(true)
    expect(s.focused()).toBe('Submit')
    count(s, PARTS)
    s.click('Submit')
    expect(s.said()).toBe('The total: blank')
    s.click('The total: blank')
    dial(s, 900)
    expect(s.key('Submit').hasAttribute('aria-disabled')).toBe(false)
    s.click('Submit')
    // While the crew works it is not a button.
    expect(s.key('Submit').disabled).toBe(true)
  })

  it('WF-18: on a short quay, once its marks are taken, Enter, a tap and a pull each add a line at the nearest free tile', () => {
    for (const [across, down] of [
      [101, 3],
      [110, 9],
      [1010, 4],
    ] as const) {
      const bay = `${String(across)}x${String(down)}`
      const none = { top: 0, right: 0, bottom: 0, left: 0 }
      const M = measure({ W: 850, H: 880, safe: none }, { across, down }, 5)
      const y = M.bay.y - 6
      const x = M.bay.x + M.bay.w * 0.3
      const ways: ((s: Setup) => void)[] = [
        (s) => {
          s.click(/^Add a chalk line: .* across$/)
        },
        (s) => {
          s.tap(x, y)
        },
        (s) => {
          s.drag([x - 30, y], [x, M.bay.y + M.bay.h * 0.8])
        },
      ]
      for (const way of ways) {
        const s = onBay(5, bay)
        // The one mark there is.
        s.click(/^Add a chalk line: .* across$/)
        const before = lines(s)!.across
        expect(s.key(/^Add a chalk line: .* across$/).disabled).toBe(false)
        way(s)
        const added = lines(s)!.across.filter((n) => !before.includes(n))
        expect(added, `${bay} ${String(ways.indexOf(way))}`).toHaveLength(1)
        // The nearest to the finger, or from the keyboard the largest.
        if (way === ways[0])
          expect(added[0]).toBe(before.includes(across - 1) ? across - 2 : across - 1)
        else expect(Math.abs(pxOf(M, 'across', added[0]!) - x)).toBeLessThan(7)
        way(s)
        // Three in all, and then no more.
        if (way === ways[0]) {
          expect(lines(s)!.across).toHaveLength(3)
          expect(s.key(/^Add a chalk line: .* across$/).disabled).toBe(true)
        }
        s.game.stop()
      }
    }
  })

  it('WF-12: a line moved after the total is written clears it', () => {
    const s = cutFour()
    count(s, PARTS)
    s.click('The total: blank')
    dial(s, 900)
    s.press(/^Chalk line at 30/, 'ArrowLeft')
    expect(s.names()).toContain('The total: blank')
    expect(s.key(/^Part 29 × 20/).getAttribute('aria-pressed')).toBe('true')
    expect(s.names()).toContain('hundreds, slabs: 0')
  })

  it('WF-18: level 5’s first round, a quay, by taps alone', () => {
    for (const [W, H] of [
      [850, 880],
      [412, 915],
      [915, 412],
      [360, 640],
    ] as const) {
      Object.assign(size, { W, H })
      const s = setup(5)
      expect(s.said()).toBe(
        'Help Shakuntala order tiles for this dock. The dock: 213 across, 4 down',
      )
      expect(s.names()).toContain('ten thousands, wagons of ten stacks: 0')
      const frame = s.box('Add a chalk line: 213 across')
      const y = frame.y + frame.h - 6
      // Anywhere near the end of a stretch is that end.
      s.tap(frame.x + frame.w * 0.33, y)
      s.tap(frame.x + frame.w * 0.75, y)
      expect(lines(s)).toEqual({ across: [200, 210], down: [] })
      s.click('Part 200 × 4: blank')
      dial(s, 800)
      s.tap(...middle(s.box('Part 10 × 4: blank')))
      dial(s, 40)
      s.tap(...middle(s.box('Part 3 × 4: blank')))
      dial(s, 12)
      s.tap(...middle(s.box('The total: blank')))
      dial(s, 852)
      s.tap(...middle(s.box('Submit')))
      vi.advanceTimersByTime(4000)
      expect(s.said()).toContain("That's a floor.")
      expect(s.said()).toContain('852 tiles')
      s.game.stop()
    }
  })

  it('WF-18: a string pulled along a quay stops only at its marks, and the buttons move it by one tile from there', () => {
    const s = onBay(5, '7346x4')
    const M = measure(
      { W: 850, H: 880, safe: { top: 0, right: 0, bottom: 0, left: 0 } },
      { across: 7346, down: 4 },
      5,
    )
    const marks = M.marks!.map(([n]) => n)
    const y = M.bay.y - 6
    const spot = (x: number) => [x, M.bay.y + M.bay.h * 0.8] as const
    for (const part of [0.07, 0.23, 0.41, 0.66, 0.93]) {
      const x = M.bay.x + M.bay.w * part
      s.drag([x - 20, y], spot(x))
      const [at] = lines(s)!.across
      expect(marks).toContain(at)
      // The one that looks nearest to where the finger left it, give or take what holds it there.
      const far = (n: number): number => Math.abs(pxOf(M, 'across', n) - x)
      expect(far(at!)).toBeLessThanOrEqual(Math.min(...marks.map(far)) + 6)
      s.click(/^Chalk line/)
      s.click('Wipe the line off')
    }
    s.drag([pxOf(M, 'across', 6000), y], spot(pxOf(M, 'across', 7000)))
    expect(s.said()).toBe('Chalk line at 7,000 across, between 7,000 and 346')
    s.click(/^Chalk line/)
    s.click('Move the line one tile back')
    expect(s.said()).toBe('Chalk line at 6,999 across, between 6,999 and 347')
    s.click('Move the line one tile on')
    s.click('Move the line one tile on')
    expect(lines(s)?.across).toEqual([7001])
    // Taken up again, it goes on from where it stands, without a jump, and then to the marks.
    const end = middle(s.box(/^Chalk line/))
    s.drag(end, [end[0] + 9, end[1]])
    expect(lines(s)?.across).toEqual([7001])
    s.drag(end, [pxOf(M, 'across', 7200) + 2, end[1]])
    expect(lines(s)?.across).toEqual([7200])
  })

  it('WF-18, WF-05: a quay by keyboard alone, with a missed part and the bare patch it leaves', () => {
    const s = onBay(5, '7346x4')
    for (const at of [7340, 7300, 7000]) {
      s.click('Add a chalk line: 7,346 across')
      expect(s.names().some((n) => n.startsWith(`Chalk line at ${at.toLocaleString('en')} `))).toBe(
        true,
      )
    }
    expect(s.key('Add a chalk line: 7,346 across').disabled).toBe(true)
    count(s, {
      'Part 7,000 × 4': 27000,
      'Part 300 × 4': 1200,
      'Part 40 × 4': 160,
      'Part 6 × 4': 24,
    })
    s.click('The total: blank')
    dial(s, 28384)
    s.click('Submit')
    vi.advanceTimersByTime(7000)
    expect(s.said()).toContain('Not yet. More than twenty tiles short.')
    expect(s.said()).toContain('7,000 × 4: 1,000 tiles short')
    expect(drawn).toContain('4 rows of 7,000')
    s.click('Lay it again')
    // A missed part is counted again from the start.
    expect(lines(s)).toEqual({ across: [], down: [] })
  })
})
