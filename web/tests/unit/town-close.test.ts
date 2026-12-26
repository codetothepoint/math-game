// specs/town-games.md §3 and §6, up close: touch, keys, reactions, turning the phone and reduce motion, on the three games
// themselves, with a pretend window and a clock the test turns by hand.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StallGame } from '../../src/stalls/types.ts'
import * as cake from '../../src/town-games/cake-tower/open.ts'
import * as machine from '../../src/town-games/drawing-machine/open.ts'
import * as pizza from '../../src/town-games/pigeon-pizza/open.ts'
import type { TownGameModule } from '../../src/town-games/types.ts'

let frames: FrameRequestCallback[] = []
let clock = 0
let size: [w: number, h: number] = [400, 850]
let games: StallGame[] = []

beforeEach(() => {
  frames = []
  clock = 0
  size = [400, 850]
  games = []
  vi.stubGlobal('requestAnimationFrame', (f: FrameRequestCallback) => frames.push(f))
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 0, ...size),
  )
})
afterEach(() => {
  for (const g of games) g.stop()
  document.body.innerHTML = ''
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function run(seconds: number): void {
  for (let i = 0; i < seconds * 50; i++) {
    clock += 20
    const now = frames
    frames = []
    for (const f of now) f(clock)
  }
}

function open(part: TownGameModule, { calm = false, kept = null as string | null } = {}) {
  const box = document.createElement('div')
  document.body.append(box)
  const played: string[] = []
  const wrote: string[] = []
  const aside: string[] = []
  const game = part.open(box, {
    calm,
    read: () => kept,
    write: (text) => {
      wrote.push(text)
    },
    setAside: (text) => {
      aside.push(text)
    },
    play: (sound) => {
      played.push(sound)
    },
  })
  games.push(game)
  const root = box.shadowRoot as ShadowRoot
  const art = root.getElementById('art') as unknown as SVGSVGElement
  const send = (type: string, x: number, y: number, more: PointerEventInit = {}): void => {
    art.dispatchEvent(
      new PointerEvent(`pointer${type}`, {
        pointerId: 1,
        isPrimary: true,
        clientX: x,
        clientY: y,
        bubbles: true,
        ...more,
      }),
    )
  }
  run(0.1)
  /** A key, and where it lies on the window. */
  const key = (name: string | RegExp) => {
    const node = [...root.querySelectorAll('button')].find((b) => {
      const label = b.getAttribute('aria-label') ?? ''
      return typeof name === 'string' ? label === name : name.test(label)
    })
    if (!node) throw new Error(`no key ${String(name)}`)
    const [x = 0, y = 0] = [...node.style.transform.matchAll(/-?[\d.]+/g)].map(Number)
    const [w, h] = [parseFloat(node.style.width), parseFloat(node.style.height)]
    return { node, w, h, x: x + w / 2, y: y + h / 2 }
  }
  const drag = (a: [number, number], b: [number, number]): void => {
    send('down', ...a)
    send('move', (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
    send('move', ...b)
    send('up', ...b)
  }
  return {
    game,
    root,
    art,
    send,
    key,
    drag,
    played,
    wrote,
    aside,
    tap: (x: number, y: number) => {
      send('down', x, y)
      send('up', x, y)
    },
    said: () => root.getElementById('say')?.textContent ?? '',
    last: () => JSON.parse(wrote.at(-1) ?? 'null') as Record<string, unknown> | null,
  }
}

describe('the cake tower, up close', () => {
  it('HG-1203: is moved with taps, and by dragging', () => {
    const g = open(cake)
    const [left, right] = [g.key(/^Left/), g.key(/^Right/)]
    g.tap(left.x, left.y)
    expect(g.said()).toBe('Holding the smallest layer.')
    expect(g.wrote).toEqual([]) // nothing has moved yet
    g.tap(right.x, right.y)
    expect(g.last()).toMatchObject({ on: [2, 0, 0] })
    expect(g.said()).toBe('The smallest layer is on the right stand.')
    g.drag([left.x, left.y], [g.key(/^Middle/).x, left.y - 200]) // however high above it
    expect(g.last()).toMatchObject({ on: [2, 1, 0] })
  })

  it('HG-1203: a layer let go where it can’t go, or over nothing, wobbles and goes back', () => {
    const g = open(cake, { kept: '{"v":1,"on":[2,0,0],"from":0}' })
    const [left, right] = [g.key(/^Left/), g.key(/^Right/)]
    g.drag([left.x, left.y], [right.x, right.y])
    g.drag([right.x, right.y], [right.x, 845])
    expect(g.played.filter((s) => s === 'wobble')).toHaveLength(2)
    expect(g.wrote).toEqual([])
    expect(g.key('Right stand: smallest, from the top down')).toBeTruthy()
  })

  it('TG-24: a touch the phone takes away, a second finger, and leaving put the layer back', () => {
    const g = open(cake)
    const [left, right] = [g.key(/^Left/), g.key(/^Right/)]
    g.send('down', left.x, left.y)
    g.send('move', right.x, right.y)
    g.send('down', 200, 300, { pointerId: 2, isPrimary: false })
    g.send('up', 200, 300, { pointerId: 2, isPrimary: false })
    g.send('cancel', right.x, right.y)
    expect(g.wrote).toEqual([])
    g.send('down', left.x, left.y)
    g.send('move', right.x, right.y)
    g.game.rest()
    g.send('up', right.x, right.y)
    expect(g.wrote).toEqual([])
    expect(g.key('Left stand: smallest, middle, biggest, from the top down')).toBeTruthy()
  })

  it('TG-26: the finishing move counts at once, and a tap only hurries what follows', () => {
    const g = open(cake, { kept: '{"v":1,"on":[1,2,2],"from":0}' })
    g.tap(g.key(/^Middle/).x, g.key(/^Middle/).y)
    g.tap(g.key(/^Right/).x, g.key(/^Right/).y)
    const settled = g.last()
    expect(settled).toMatchObject({ on: [2, 2, 2, 2], from: 2 })
    run(0.5)
    g.tap(g.key(/^Right/).x, g.key(/^Right/).y) // hurries
    expect(g.wrote).toHaveLength(1)
    expect(g.said()).not.toContain('Holding')
    g.tap(g.key(/^Right/).x, g.key(/^Right/).y) // and this one plays
    expect(g.said()).toBe('Holding the smallest layer.')
  })

  it('TG-04: an empty stand rattles', () => {
    const g = open(cake)
    g.tap(g.key(/^Right/).x, g.key(/^Right/).y)
    expect(g.played).toEqual(['wobble'])
  })
})

describe('pigeon pizza, up close', () => {
  it('HG-702: is cut by a swipe, by two taps on the crust, and not by a swipe that misses it', () => {
    const g = open(pizza)
    const p = g.key(/^The pizza/)
    g.drag([p.x - 60, p.y - 90], [p.x + 60, p.y + 90])
    expect(g.last()?.['cuts']).toHaveLength(1)
    g.tap(p.x - p.w * 0.44, p.y)
    g.tap(p.x + p.w * 0.44, p.y)
    expect(g.last()?.['cuts']).toHaveLength(2)
    expect(g.said()).toBe('4 slices.')
    g.drag([5, 100], [60, 70])
    expect(g.wrote).toHaveLength(2)
    expect(g.played.at(-1)).toBe('coo') // TG-04
  })

  it('TG-24: can be cut from a keyboard, and by a screen reader with no arrow keys', () => {
    const g = open(pizza)
    const crust = g.key(/^The pizza/).node
    const arrow = (key: string): void => {
      crust.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    }
    arrow('ArrowRight')
    expect(g.said()).toBe('half past 12')
    run(0.1)
    expect(g.root.querySelectorAll('ellipse[fill="#e0567a"]')).toHaveLength(1) // the mark shows
    arrow('ArrowLeft')
    crust.click()
    const on = g.key('Move the mark on round the crust').node
    for (let i = 0; i < 12; i++) on.click()
    expect(g.said()).toBe("6 o'clock")
    crust.click()
    expect(g.said()).toBe('2 slices.')
  })

  it('TG-26, HG-707: a new pizza is what is kept from the moment the bell rings', () => {
    const g = open(pizza, { kept: '{"v":1,"cuts":[[0,0]]}' })
    const bell = g.key('Ring the dinner bell')
    g.tap(bell.x, bell.y)
    expect(g.last()).toMatchObject({ cuts: [] })
    run(1)
    g.game.rest() // leaving in the middle is leaving after it
    run(0.2)
    const p = g.key(/^The pizza/)
    g.drag([p.x, p.y - 100], [p.x, p.y + 100])
    expect(g.last()?.['cuts']).toHaveLength(1)
  })

  it('HG-704: dinner comes to an end by itself, in either shape of window, and the phone may turn', () => {
    const g = open(pizza)
    const bell = g.key('Ring the dinner bell')
    g.tap(bell.x, bell.y)
    run(1.5)
    size = [850, 400]
    window.dispatchEvent(new Event('resize'))
    run(8)
    const p = g.key(/^The pizza/)
    g.drag([p.x, p.y - 80], [p.x, p.y + 80])
    expect(g.last()?.['cuts']).toHaveLength(1) // it played at once, so nothing was left to hurry
  })

  it('TG-50: with reduce motion on, a reaction shows its start and its end', () => {
    const g = open(pizza, { calm: true })
    const bell = g.key('Ring the dinner bell')
    g.tap(bell.x, bell.y)
    let crumb = false
    for (let i = 0; i < 120; i++) {
      run(0.05)
      const node = g.root.querySelector('ellipse[rx="9"][ry="7"]')?.parentElement
      crumb ||= node?.getAttribute('visibility') === 'visible'
    }
    expect(crumb).toBe(true)
  })
})

describe('the drawing machine, up close', () => {
  it('HG-804: taps turn the crank on, back, and stop it; keys turn it a little', () => {
    const g = open(machine)
    const [on, back] = [g.key('Turn the crank'), g.key('Turn the crank back')]
    g.tap(on.x, on.y)
    run(0.8)
    g.tap(on.x, on.y)
    expect(g.said()).toBe('It stops.')
    run(1)
    const far = Number(g.last()?.['turn'])
    expect(far).toBeGreaterThan(0)
    g.tap(back.x, back.y)
    expect(g.said()).toBe('The pen rolls back.')
    run(5)
    expect(g.last()).toMatchObject({ turn: 0 })
    expect(Number(g.last()?.['laid'])).toBeCloseTo(far, 5) // the line stays
    on.node.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    run(1)
    expect(Number(g.last()?.['turn'])).toBeGreaterThan(0)
  })

  it('TG-30: is kept while the crank turns, not only when it stops', () => {
    const g = open(machine)
    g.tap(g.key('Turn the crank').x, g.key('Turn the crank').y)
    run(2)
    expect(g.wrote.length).toBeGreaterThan(1)
  })

  it.each([
    [360, 740],
    [740, 360],
    [360, 640],
    [400, 927],
    [891, 924],
  ])('TG-24: at %i by %i, a finger anywhere on a cog’s own 48 dp picks that cog', (...window) => {
    size = window
    const g = open(machine)
    for (const n of [6, 8, 9, 10, 12, 15]) {
      const { x, y } = g.key(`Small cog, ${String(n)} teeth`)
      for (const [dx, dy] of [
        [0, 0],
        [-23, 0],
        [23, 0],
        [0, -23],
        [0, 23],
      ] as const) {
        g.tap(x + dx, y + dy)
        expect(g.key(/^Small cog, 6 /).node.getAttribute('aria-pressed')).toBe(String(n === 6))
        expect(g.key(`Small cog, ${String(n)} teeth`).node.getAttribute('aria-pressed')).toBe(
          'true',
        )
      }
    }
  })

  it('TG-04: a knock on the slate rattles the cogs', () => {
    const g = open(machine)
    g.tap(120, 200)
    expect(g.played).toEqual(['cog'])
    expect(g.wrote).toEqual([])
  })
})

describe('what a game cannot read', () => {
  it.each([
    ['the cake tower', cake],
    ['pigeon pizza', pizza],
    ['the drawing machine', machine],
  ])('TG-31: %s sets it aside and starts fresh', (_, part) => {
    const g = open(part, { kept: 'nonsense' })
    expect(g.aside).toEqual(['nonsense'])
  })
})
