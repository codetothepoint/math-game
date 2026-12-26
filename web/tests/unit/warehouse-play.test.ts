// specs/stalls/w04-warehouse-floor.md WF-51: a round by taps alone, by drags and by keyboard alone, on the stall as it opens.
// There is no canvas here, so the drawing goes to a stand-in that only takes it; the pictures are looked at by eye.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  readState,
  serializeState,
  startAtLevel,
  freshState,
} from '../../src/stalls/warehouse-floor/logic/index.ts'
import type { FloorState, Level } from '../../src/stalls/warehouse-floor/logic/index.ts'
import { open } from '../../src/stalls/warehouse-floor/open.ts'
import type { StallGame, TopBar } from '../../src/stalls/types.ts'

const DAY = '2000-01-01'
const nothing = (): void => undefined
const Path = function (): object {
  return new Proxy({}, { get: () => nothing })
}
function pen(): CanvasRenderingContext2D {
  let size = 10
  const all: Record<string, unknown> = {
    measureText: (t: string) => ({ width: t.length * size * 0.55 }),
    createLinearGradient: () => ({ addColorStop: () => undefined }),
    globalAlpha: 1,
  }
  return new Proxy(all, {
    get: (o, k: string) => (k in o ? o[k] : () => undefined),
    set: (o, k: string, v: unknown) => {
      if (k === 'font') size = Number(/ ([\d.]+)px/.exec(String(v))?.[1] ?? size)
      o[k] = v
      return true
    },
  }) as unknown as CanvasRenderingContext2D
}

interface Setup {
  readonly game: StallGame
  readonly sounds: string[]
  readonly bars: TopBar[]
  state(): FloorState
  key(name: string | RegExp): HTMLButtonElement
  names(): string[]
  press(name: string | RegExp, key: string, shift?: boolean): void
  click(name: string | RegExp): void
  tap(x: number, y: number): void
  drag(from: readonly [number, number], to: readonly [number, number], done?: boolean): void
  box(name: string | RegExp): { x: number; y: number; w: number; h: number }
  said(): string
}

let W = 850
let H = 880
let games: StallGame[] = []
function setup(level: Level | null = null, text: string | null = null, calm = false): Setup {
  const kept = {
    text: text ?? (level === null ? null : serializeState(startAtLevel(freshState(), level, DAY))),
  }
  const sounds: string[] = []
  const bars: TopBar[] = []
  const host = document.createElement('div')
  document.body.append(host)
  const game = open(host, {
    calm,
    read: () => kept.text,
    write: (s) => {
      kept.text = s
    },
    setAside: () => undefined,
    play: (effect) => {
      sounds.push(effect)
    },
    topBar: (b) => {
      bars.push(b)
    },
  })
  games.push(game)
  const root = host.shadowRoot!
  const canvas = root.getElementById('live')!
  canvas.setPointerCapture = () => undefined
  const all = (): HTMLButtonElement[] => [
    ...root.querySelectorAll<HTMLButtonElement>('#keys button'),
  ]
  const fits = (b: Element, name: string | RegExp): boolean => {
    const label = b.getAttribute('aria-label') ?? ''
    return typeof name === 'string' ? label === name : name.test(label)
  }
  const key = (name: string | RegExp): HTMLButtonElement => {
    const found = all().find((b) => fits(b, name))
    if (!found) throw new Error(`no ${String(name)} among ${names().join(' | ')}`)
    return found
  }
  const names = (): string[] => all().map((b) => b.getAttribute('aria-label') ?? '')
  const send = (type: string, x: number, y: number): void => {
    canvas.dispatchEvent(
      new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, button: 0, bubbles: true }),
    )
  }
  const box = (name: string | RegExp) => {
    const { left, top, width, height } = key(name).style
    return { x: parseFloat(left), y: parseFloat(top), w: parseFloat(width), h: parseFloat(height) }
  }
  return {
    game,
    sounds,
    bars,
    state: () => readState(kept.text!)!,
    key,
    names,
    box,
    said: () => root.getElementById('say')!.textContent.replace('\u00a0', ''),
    press(name, k, shiftKey = false) {
      const b = key(name)
      b.focus()
      b.dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true }))
    },
    click(name) {
      key(name).click()
    },
    tap(x, y) {
      send('pointerdown', x, y)
      send('pointerup', x, y)
    },
    drag([x0, y0], [x1, y1], done = true) {
      send('pointerdown', x0, y0)
      for (let i = 1; i <= 6; i++)
        send('pointermove', x0 + ((x1 - x0) * i) / 6, y0 + ((y1 - y0) * i) / 6)
      if (done) send('pointerup', x1, y1)
    },
  }
}
const middle = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) =>
  [x + w / 2, y + h / 2] as const
/** The upper half of a wheel: one more. */
const more = ({ x, y, w, h }: { x: number; y: number; w: number; h: number }) =>
  [x + w / 2, y + h * 0.25] as const

beforeEach(() => {
  vi.useFakeTimers({
    toFake: [
      'setTimeout',
      'clearTimeout',
      'setInterval',
      'clearInterval',
      'performance',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'Date',
    ],
  })
  vi.setSystemTime(new Date(2000, 0, 1, 12))
  vi.stubGlobal('Path2D', Path)
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => pen() as never)
  W = 850
  H = 880
  // happy-dom trips over a focused element that has been taken away; a browser says that nothing has the focus.
  const focused = Object.getOwnPropertyDescriptor(ShadowRoot.prototype, 'activeElement')!.get!
  vi.spyOn(ShadowRoot.prototype, 'activeElement', 'get').mockImplementation(function (
    this: ShadowRoot,
  ) {
    try {
      return focused.call(this) as Element | null
    } catch {
      return null
    }
  })
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => W)
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => H)
})
afterEach(() => {
  for (const g of games) g.stop()
  games = []
  document.body.replaceChildren()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  vi.useRealTimers()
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
    expect(s.key('Submit').disabled).toBe(true)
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
    expect(s.said()).toContain('Not yet. Spare here, a gap there.')
    expect(s.said()).toContain('20 × 14: 10 tiles missing')
    expect(s.said()).toContain('3 × 14: 2 tiles to spare')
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
      W = w
      H = h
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
})
