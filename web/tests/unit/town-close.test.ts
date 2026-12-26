// specs/town-games.md §3 and §6, up close: touch, keys, reactions, turning the phone and reduce motion, on the games
// themselves, with a pretend window and a clock the test turns by hand.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { StallGame } from '../../src/stalls/types.ts'
import * as bottles from '../../src/town-games/bottle-band/open.ts'
import * as cake from '../../src/town-games/cake-tower/open.ts'
import * as machine from '../../src/town-games/drawing-machine/open.ts'
import * as peas from '../../src/town-games/pea-drop/open.ts'
import * as frog from '../../src/town-games/penny-frog/open.ts'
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
  const steps: (number | undefined)[] = []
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
    play: (sound, step) => {
      played.push(sound)
      steps.push(step)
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
    steps,
    seen: (nodes: Iterable<Element>) =>
      [...nodes].filter((n) => n.getAttribute('visibility') !== 'hidden').length,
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

describe('the penny frog, up close', () => {
  const PURSE = 'Toss a penny to the frog'
  it('HG-902, HG-903: every toss counts at once, however quickly the next one follows', () => {
    const g = open(frog)
    const purse = g.key(PURSE)
    for (let n = 1; n <= 100; n++) {
      g.tap(purse.x, purse.y)
      if (n % 7 === 0) run(0.06)
    }
    expect(g.wrote).toHaveLength(100)
    expect(g.wrote.at(-1)).toBe('00$')
    run(6)
    // what is seen and heard has caught up: a coin for each toss, a dime for each ten and one dollar
    const heard = (sound: string) => g.played.filter((s) => s === sound).length
    expect([heard('coin'), heard('gulp'), heard('hiccup'), heard('dime'), heard('dollar')]).toEqual(
      [100, 100, 10, 10, 1],
    )
  })

  it('HG-902: a penny can be dragged to the frog, and one let go anywhere else goes back', () => {
    const g = open(frog)
    const [purse, him] = [g.key(PURSE), g.key(/^Frog/)]
    g.drag([purse.x, purse.y], [purse.x + 100, purse.y + 60])
    expect(g.wrote).toEqual([])
    g.drag([purse.x, purse.y], [him.x, him.y - 60])
    expect(g.wrote).toEqual(['01'])
  })

  it('HG-903: two thumbs count twice, and a tap that slips on the purse still counts', () => {
    const g = open(frog)
    const { x, y } = g.key(PURSE)
    g.send('down', x, y)
    g.send('down', x + 20, y, { pointerId: 2, isPrimary: false })
    g.send('up', x + 20, y, { pointerId: 2, isPrimary: false })
    g.send('up', x, y)
    expect(g.wrote).toEqual(['01', '02'])
    g.drag([x, y], [x + 14, y])
    expect(g.wrote).toHaveLength(3)
  })

  it('HG-901, HG-905: shows and says what was kept', () => {
    const g = open(frog, { kept: '73$' })
    const drawn = (fill: string, r: string) =>
      g.seen(
        [...g.art.querySelectorAll('g')].filter(
          (n) =>
            n.firstElementChild?.getAttribute('fill') === fill &&
            n.firstElementChild.getAttribute('rx') === r &&
            !n.innerHTML.includes('<g'),
        ),
      )
    expect(drawn('#d98046', '21')).toBe(3 + 2) // two look out of the purse
    expect(drawn('#dfe6ee', '16.5')).toBe(7)
    expect(drawn('#dfe6ee', '58')).toBe(1)
    expect(g.key('Frog, its belly: 3 pennies')).toBeTruthy()
    g.key('Dish: 7 dimes and a dollar').node.click()
    expect(g.said()).toBe('Dish: 7 dimes and a dollar.')
  })

  it('TG-24, TG-26: leaving or turning the phone in the middle of it loses nothing', () => {
    const g = open(frog, { kept: '99' })
    g.key(PURSE).node.click()
    size = [850, 400]
    dispatchEvent(new Event('resize'))
    run(0.2)
    g.game.rest()
    expect(g.wrote).toEqual(['00$'])
    g.key(PURSE).node.click()
    run(2)
    expect(g.wrote.at(-1)).toBe('01$')
    expect(g.said()).toBe('In the frog: 1 penny.')
    expect(g.key('Dish: a dollar')).toBeTruthy()
  })

  it('TG-50: with reduce motion on, a penny is in the belly at once', () => {
    const g = open(frog, { calm: true, kept: '09' })
    g.key(PURSE).node.click()
    run(0.2)
    expect(g.played).toEqual(['coin', 'gulp', 'hiccup', 'dime'])
    const mouth = () => g.art.querySelectorAll('[fill="#7d2435"]').length
    expect(mouth()).toBe(1)
    run(2)
    expect(mouth()).toBe(0) // it closes again
    expect(frames).toHaveLength(0)
  })
})

describe('the bottle band, up close', () => {
  it('HG-1001, HG-1002: a tap plays a bottle, a drag moves its juice, a tap and a cork do it by one', () => {
    const g = open(bottles)
    const third = g.key('Bottle 3, 6 eighths full')
    g.tap(third.x, third.y)
    expect(g.played).toEqual(['bottle'])
    expect(g.steps).toEqual([2])
    expect(g.wrote).toEqual([])
    const [more, less] = [g.key('Fill bottle 3 by one mark'), g.key('Let one mark out of bottle 3')]
    g.tap(more.x, more.y)
    expect(g.wrote.at(-1)).toBe('87754321')
    g.tap(less.x, less.y)
    g.tap(less.x, less.y)
    expect(g.wrote.at(-1)).toBe('87554321')
    expect(g.said()).toBe('Bottle 3 is 5 eighths full.')
    g.drag([third.x, third.y], [third.x, third.y + third.h])
    expect(g.wrote.at(-1)).toBe('87154321')
    expect(g.steps.at(-1)).toBe(7) // its new note
    g.drag([third.x, third.y], [third.x, 1])
    expect(g.wrote.at(-1)).toBe('87854321')
    g.tap(more.x, more.y) // it is full
    expect(g.wrote.at(-1)).toBe('87854321')
    expect(g.said()).toContain('Bottle 3 is full.')
  })

  it.each([
    ['tall', [400, 850]],
    ['wide', [850, 400]],
    ['taller than wide, and big', [768, 1024]],
    ['nearly square', [852, 883]],
  ] as const)(
    'HG-1001: in a %s window every bottle, tap and cork has room for a finger',
    (_, shape) => {
      size = [...shape]
      const g = open(bottles)
      const keys = [...g.root.querySelectorAll('button')].map((b) =>
        g.key(b.getAttribute('aria-label')!),
      )
      expect(keys).toHaveLength(8 * 3 + 1)
      for (const { x, y, w, h } of keys) {
        expect(Math.min(w, h)).toBeGreaterThanOrEqual(48)
        expect(x - w / 2).toBeGreaterThanOrEqual(-0.5)
        expect(x + w / 2).toBeLessThanOrEqual(shape[0] + 0.5)
        expect(y + h / 2).toBeLessThanOrEqual(shape[1] + 0.5)
      }
      // no two of them on top of each other
      keys.forEach((a, i) => {
        for (const b of keys.slice(i + 1))
          expect(
            Math.abs(a.x - b.x) >= (a.w + b.w) / 2 - 1 ||
              Math.abs(a.y - b.y) >= (a.h + b.h) / 2 - 1,
            `${a.node.getAttribute('aria-label')!} and ${b.node.getAttribute('aria-label')!}`,
          ).toBe(true)
      })
    },
  )

  it('HG-1003: the mouse plays them all in turn, around and around, until it is tapped again', () => {
    const g = open(bottles, { kept: '87654321' })
    g.key('Wind up the mouse').node.click()
    run(8)
    const rung = g.steps.filter((_, i) => g.played[i] === 'bottle')
    expect(rung.length).toBeGreaterThan(16)
    expect(rung).toEqual(rung.map((_, i) => i % 8))
    g.key('Fill bottle 8 by one mark').node.click() // juice can be moved while it runs
    expect(g.wrote.at(-1)).toBe('87654322')
    g.key('Stop the mouse').node.click()
    g.played.length = 0
    run(2)
    expect(g.played).toEqual([])
    // HG-1004: and it has stopped when the player comes back
    g.key('Wind up the mouse').node.click()
    g.game.rest()
    expect(g.key('Wind up the mouse')).toBeTruthy()
  })
})

describe('the bottle band and reduce motion', () => {
  it('TG-50: a tap still shows, and then everything rests', () => {
    const g = open(bottles, { calm: true })
    const first = g.key(/^Bottle 1,/)
    g.tap(first.x, first.y)
    run(0.1)
    const marks = [...g.art.querySelectorAll('g[visibility="visible"]')]
    expect(marks).toHaveLength(1)
    run(2)
    expect(g.seen(marks)).toBe(0)
    expect(frames).toHaveLength(0)
    g.key('Wind up the mouse').node.click()
    run(2)
    expect(g.steps.filter((s) => s !== undefined)).toEqual(
      [0, 0, 1, 2, 3, 4].slice(0, g.steps.length - 1),
    )
  })
})

describe('the pea drop, up close', () => {
  const SACK = 'Drop a pea'
  const chalk = (g: ReturnType<typeof open>) => g.art.querySelectorAll('[stroke-dasharray]')
  const total = (g: ReturnType<typeof open>) =>
    (g.last()?.jars as number[]).reduce((a, b) => a + b, 0)
  it('HG-1102: a tap drops one pea, and holding the sack pours them', () => {
    const g = open(peas)
    const sack = g.key(SACK)
    g.tap(sack.x, sack.y)
    run(0.5)
    expect(g.wrote).toHaveLength(1)
    g.send('down', sack.x, sack.y)
    run(2)
    g.send('up', sack.x, sack.y)
    const poured = g.wrote.length
    expect(poured).toBeGreaterThan(12)
    run(2)
    expect(g.wrote).toHaveLength(poured)
    expect(total(g)).toBe(poured)
    sack.node.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', repeat: true }))
    expect(g.wrote).toHaveLength(poured + 1)
  })

  it('HG-1103: the sack stops at a full jar, the hen comes, and the next pile starts from nothing', () => {
    const kept = '{"v":1,"jars":[35,35,35,35,35,35,35,35,35],"line":null}'
    const g = open(peas, { kept })
    const sack = g.key(SACK)
    sack.node.click()
    sack.node.click() // the jar is full whichever it is, so this one stays in the sack
    expect(g.wrote).toHaveLength(1)
    expect(total(g)).toBe(0)
    expect((g.last()?.line as number[]).filter((n) => n === 36)).toHaveLength(1)
    run(9)
    expect(g.played).toContain('chalk')
    expect(g.played).toContain('cluck')
    expect(g.said()).toContain('The chalk line stays.')
    expect(chalk(g)).toHaveLength(1)
    sack.node.click()
    expect(total(g)).toBe(1)
    run(3)
    expect(g.said()).toMatch(/^The pea lands in jar [1-9]\. 1 in all\.$/)
    expect(chalk(g)).toHaveLength(1)
    run(3)
    expect(frames).toHaveLength(0)
  })

  it('TG-26: a tap hurries the hen, and leaving in the middle leaves it as it will be', () => {
    const kept = '{"v":1,"jars":[35,35,35,35,35,35,35,35,35],"line":null}'
    const g = open(peas, { kept })
    const sack = g.key(SACK)
    sack.node.click()
    run(1.6)
    g.tap(sack.x, sack.y) // too soon: the line is still being drawn
    expect(g.wrote).toHaveLength(1)
    expect(g.said()).toContain('is full')
    run(1.4)
    g.tap(sack.x, sack.y)
    expect(g.said()).toContain('The chalk line stays.')
    expect(g.wrote).toHaveLength(1)
    g.tap(sack.x, sack.y)
    expect(g.wrote).toHaveLength(2)
    const other = open(peas, { kept })
    other.key(SACK).node.click()
    other.game.rest()
    other.key(SACK).node.click()
    expect(total(other)).toBe(1)
    run(3)
    expect(other.said()).toContain('1 in all')
  })

  it('HG-1102, HG-1103: a sack held through a full jar stops by itself, and a key held down waits for the hen', () => {
    const kept = '{"v":1,"jars":[35,35,35,35,35,35,35,35,35],"line":null}'
    const g = open(peas, { kept })
    const sack = g.key(SACK)
    g.send('down', sack.x, sack.y)
    run(4)
    g.send('up', sack.x, sack.y)
    expect(g.wrote).toHaveLength(1)
    expect(g.played.filter((s) => s === 'tick').length).toBeLessThan(2)
    expect(g.played.filter((s) => s === 'cluck')).toHaveLength(1)
    const held = new KeyboardEvent('keydown', { key: 'Enter', repeat: true, cancelable: true })
    sack.node.dispatchEvent(held)
    expect(held.defaultPrevented).toBe(true)
  })

  it('HG-1104: shows the piles and the line that were kept', () => {
    const g = open(peas, {
      kept: '{"v":1,"jars":[0,2,5,0,0,0,0,0,0],"line":[1,8,20,33,36,30,22,9,1]}',
    })
    expect(chalk(g)).toHaveLength(1)
    g.key('Tap the hen').node.click()
    expect(g.said()).toBe('Peas in the jars, from the left: 0, 2, 5, 0, 0, 0, 0, 0, 0.')
    const green = [...g.art.querySelectorAll('ellipse')].filter(
      (n) => n.getAttribute('rx') === '9.5',
    )
    expect(green).toHaveLength(7)
  })

  it('TG-50: with reduce motion on, a pea is in its jar at once, and then it rests', () => {
    const g = open(peas, { calm: true })
    g.key(SACK).node.click()
    expect(g.said()).toContain('1 in all')
    run(2)
    expect(frames).toHaveLength(0)
  })
})

describe('what a game cannot read', () => {
  it.each([
    ['the cake tower', cake],
    ['pigeon pizza', pizza],
    ['the drawing machine', machine],
    ['the penny frog', frog],
    ['the bottle band', bottles],
    ['the pea drop', peas],
  ])('TG-31: %s sets it aside and starts fresh', (_, part) => {
    const g = open(part, { kept: 'nonsense' })
    expect(g.aside).toEqual(['nonsense'])
  })
})
