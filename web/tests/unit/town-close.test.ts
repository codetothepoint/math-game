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
import * as quilt from '../../src/town-games/quilt-animals/open.ts'
import * as cloth from '../../src/town-games/quilt-animals/quilt.ts'
import * as seesaw from '../../src/town-games/silly-seesaw/open.ts'
import * as picture from '../../src/town-games/sliding-picture/open.ts'
import * as pots from '../../src/town-games/thirsty-pots/open.ts'
import { untilBegun } from '../../src/town-games/opening.ts'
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
  let shows = true // its opening line
  const line = untilBegun(
    {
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
    },
    () => {
      shows = false
    },
  )
  const game = part.open(box, line.host)
  shows = line.opened()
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
    line: () => shows,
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

describe('the quilt, up close', () => {
  /** The cat, all but its tail (the slanted piece), which lies at the bottom of the cloth. */
  const almost = cloth.write({
    ...cloth.NEW,
    pattern: 1,
    lies: cloth.PATTERNS[1]!.lies.map((l, i) => (i === 6 ? cloth.NEW.lies[6]! : l)),
  })
  /** Where a place on the cloth is in this window: the square's key lies on the square's middle. */
  const spot = (g: ReturnType<typeof open>, x: number, y: number): [number, number] => {
    const [a, b] = [g.key('Big red triangle'), g.key('Big blue triangle')]
    const q = cloth.read(g.wrote.at(-1) ?? almost)!
    const [p, r] = [q.lies[0]!, q.lies[1]!]
    const unit = Math.hypot(b.x - a.x, b.y - a.y) / Math.hypot(r.x - p.x, r.y - p.y)
    return [a.x + (x - p.x) * unit, a.y + (y - p.y) * unit]
  }

  it('HG-1302, HG-1304: the last scrap dragged near its place meets its corners, and the cat comes alive', () => {
    const g = open(quilt, { kept: almost })
    const tail = g.key('Slanted piece')
    const goal = cloth.PATTERNS[1]!.lies[6]!
    // it lies its other way round: over it goes, and round, until it lies as the cat's tail does
    g.tap(tail.x, tail.y)
    expect(g.said()).toContain('Holding the slanted piece')
    const lie = () => cloth.read(g.wrote.at(-1) ?? almost)!.lies[6]!
    if (lie().flip !== goal.flip) g.key('Flip it over').node.click()
    for (let k = 0; k < 8 && (lie().turn - goal.turn) % 4 !== 0; k++) g.key('Turn it').node.click()
    run(1)
    const from = g.key('Slanted piece')
    const [x, y] = spot(g, goal.x + 0.2, goal.y + 0.4) // it rides a quarter over the finger
    g.drag([from.x, from.y], [x, y])
    expect(g.said()).toBe('Finished: a cat, with two button eyes.')
    expect(cloth.finished(cloth.read(g.wrote.at(-1)!)!)).toBe(true)
    run(4)
    expect(g.played).toEqual(expect.arrayContaining(['stitch', 'star', 'meow']))
    // moved again, it is a cat no more
    g.tap(...spot(g, 1, 13))
    g.key('Big red triangle').node.click()
    g.key('Move it down').node.click()
    expect(cloth.finished(cloth.read(g.wrote.at(-1)!)!)).toBe(false)
  })

  it('TG-24, HG-1303: works with keys: hold, move, turn, put down, and the next pattern', () => {
    const g = open(quilt)
    expect(g.key('The pattern: a square. Next one')).toBeTruthy()
    g.key('Square').node.click()
    expect(g.wrote).toEqual([]) // nothing has moved yet
    g.key('Move it left').node.click()
    g.key('Move it up').node.click()
    g.key('Turn it').node.click()
    const q = cloth.read(g.wrote.at(-1)!)!
    const was = cloth.NEW.lies[5]!
    expect(q.lies[5]!.turn).toBe(2)
    expect(q.lies[5]!.x).toBeLessThan(was.x)
    expect(q.lies[5]!.y).toBeLessThan(was.y)
    for (const name of [
      'a cat',
      'a duck',
      'a boat',
      'a house',
      'a fish',
      'none, make up your own',
      'a square',
    ]) {
      g.key(/^The pattern/).node.click()
      expect(g.key(`The pattern: ${name}. Next one`)).toBeTruthy()
    }
    expect(cloth.read(g.wrote.at(-1)!)!.lies).toEqual(q.lies) // the scraps stay as they lie
  })

  it('HG-1302: a tap on the picked scrap turns it, and a tap on bare cloth moves it there, even beside another', () => {
    const g = open(quilt, { kept: almost })
    const lie = (i: number) => cloth.read(g.wrote.at(-1) ?? almost)!.lies[i]!
    const tail = g.key('Slanted piece')
    g.tap(tail.x, tail.y)
    expect(g.wrote).toEqual([]) // it is only picked
    const was = lie(6).turn
    run(0.5)
    g.tap(tail.x, tail.y)
    expect(lie(6).turn).toBe((was + 1) % 8)
    g.tap(...spot(g, 3, 9))
    expect(Math.hypot(lie(6).x - 3, lie(6).y - 9)).toBeLessThan(cloth.NEAR + 1e-3)
    // right beside the red triangle, but not on it: still the picked one that moves
    const red = cloth.shapesOf(cloth.read(almost)!.lies)[0]!
    const left = Math.min(...red.map(([x]) => x))
    const high = Math.min(...red.map(([, y]) => y)) + 0.8
    g.tap(...spot(g, left - 0.25, high))
    expect(Math.hypot(lie(6).x - left, lie(6).y - high)).toBeLessThan(1)
    expect(g.key('Slanted piece').node.getAttribute('aria-pressed')).toBe('true')
  })

  it('HG-1304, TG-24: arrow keys move it, and it is finished when it is put down, not before', () => {
    const g = open(quilt, {
      kept: cloth.write({ ...cloth.NEW, pattern: 1, lies: cloth.PATTERNS[1]!.lies }),
    })
    g.key('Slanted piece').node.click()
    const x = () => cloth.read(g.wrote.at(-1)!)!.lies[6]!.x
    const press = (key: string) =>
      g.art.ownerDocument.defaultView!.dispatchEvent(new KeyboardEvent('keydown', { key }))
    press('ArrowLeft')
    const one = x()
    press('ArrowLeft')
    expect(x()).toBeCloseTo(one - 0.5)
    press('ArrowRight')
    press('ArrowRight')
    expect(cloth.finished(cloth.read(g.wrote.at(-1)!)!)).toBe(true)
    expect(g.said()).not.toContain('Finished')
    g.key('Put it down').node.click()
    expect(g.said()).toBe('Finished: a cat, with two button eyes.')
  })

  it('TG-24: what is said is enough to play: where the corners are, of the chalk and of what is held', () => {
    const g = open(quilt, { kept: almost })
    for (let k = 0; k < 7; k++) g.key(/^The pattern/).node.click()
    expect(g.said()).toMatch(
      /^In chalk: a cat\. Its corners: [\d., ;]+ The numbers are across and down/,
    )
    g.key('Slanted piece').node.click()
    g.key('Turn it').node.click()
    const turned = g.said()
    expect(turned).toMatch(/^The slanted piece: corners at [\d.]+ [\d.]+, /)
    g.key('Flip it over').node.click()
    expect(g.said()).not.toBe(turned)
  })

  it('HG-1305: a button moves with its scrap, however far it is pushed, and can be picked up again', () => {
    const g = open(quilt, {
      kept: cloth.write({
        ...cloth.NEW,
        buttons: [
          [2.4, 12.5],
          [12, 5],
        ],
      }),
    })
    g.key('Big red triangle').node.click()
    for (let k = 0; k < 12; k++) g.key('Move it up').node.click()
    for (let k = 0; k < 30; k++) g.key('Move it left').node.click()
    const q = cloth.read(g.wrote.at(-1)!)!
    expect(q.buttons[0][1]).toBeCloseTo(12.5 - 6)
    expect(cloth.holds(cloth.shapesOf(q.lies)[0]!, q.buttons[0])).toBe(true)
    // everything lies on the cloth, and the card beside it
    const card = g.key(/^The pattern/)
    for (const name of ['Button 1', 'Button 2']) {
      const b = g.key(name)
      expect(Math.hypot(b.x - card.x, b.y - card.y)).toBeGreaterThan(48)
    }
  })

  it('HG-1305: two buttons on scraps are eyes, on whatever has been made', () => {
    const g = open(quilt)
    g.key('Button 1').node.click()
    g.tap(...spotOfNew(g, 2.4, 12.4))
    expect(g.said()).toBe('The button is on the big red triangle.')
    g.key('Button 2').node.click()
    g.tap(...spotOfNew(g, 11.6, 12.4))
    expect(g.said()).toContain('two eyes')
    expect(g.played).toContain('boing')
  })
  const spotOfNew = (g: ReturnType<typeof open>, x: number, y: number): [number, number] => {
    const [a, b] = [g.key('Big red triangle'), g.key('Big blue triangle')]
    const unit = (b.x - a.x) / (11.6 - 2.4)
    return [a.x + (x - 2.4) * unit, a.y + (y - 12.2) * unit]
  }

  it('TG-50: with reduce motion on, a finished one is sewn at once, and then it rests', () => {
    const g = open(quilt, { calm: true, kept: almost })
    g.key('Button 1').node.click()
    run(1)
    expect(frames).toHaveLength(0)
  })
})

describe('the thirsty pots, up close', () => {
  it('HG-1402, HG-1403: a jug dragged to the barrel fills, and to the pot pours; on the line it blooms', () => {
    const g = open(pots)
    const [three, barrel, pot] = [
      g.key('Jug of 3, empty'),
      g.key('Rain barrel'),
      g.key('Pot, 0 of 3 cups'),
    ]
    g.drag([three.x, three.y], [barrel.x, barrel.y])
    expect(g.last()).toMatchObject({ water: [3, 0], pot: 0 })
    run(3)
    g.drag([three.x, three.y], [pot.x, pot.y])
    expect(g.said()).toContain('the plant blooms')
    // what is kept is the next pot already
    expect(g.last()).toMatchObject({ water: [0, 0], pot: 0, line: 2, shelf: [0], first: 1 })
    run(6)
    expect(g.played).toEqual(expect.arrayContaining(['fill', 'stream', 'bloom', 'star']))
    expect(g.key('Pot, 0 of 2 cups')).toBeTruthy()
  })

  it('HG-1402: works with taps, a jug and then where it goes, and says what each jug holds', () => {
    const g = open(pots)
    const at = (name: string | RegExp) => {
      const { x, y } = g.key(name)
      g.tap(x, y)
      run(2)
    }
    at('Pot, 0 of 3 cups') // nothing in hand
    expect(g.wrote).toEqual([])
    at(/^Jug of 5/)
    at('Rain barrel')
    at(/^Jug of 5/)
    at(/^Jug of 3/)
    expect(g.said()).toBe('Jug of 3: 3 cups. Jug of 5: 2 cups.')
    at(/^Jug of 3/)
    at('Drain')
    expect(g.last()).toMatchObject({ water: [0, 2] })
    at(/^Jug of 5/)
    at(/^Pot/)
    expect(g.said()).toBe('2 of 3 cups in the pot.')
    at(/^Jug of 3/)
    at('Rain barrel')
    at(/^Jug of 3/)
    at(/^Pot/)
    expect(g.said()).toContain('sneezes')
    expect(g.played).toContain('sneeze')
    expect(g.last()).toMatchObject({ water: [0, 0], pot: 0 })
  })

  it('TG-26: turning the phone while it blooms leaves the plant in its pot until it goes to the shelf', () => {
    const g = open(pots, {
      kept: '{"v":1,"jugs":[3,5],"line":3,"water":[3,0],"pot":0,"plant":0,"shelf":[],"first":0}',
    })
    const shelved = () => g.art.innerHTML.split('scale(.62)').length - 1
    g.key(/^Jug of 3/).node.click()
    g.key(/^Pot/).node.click()
    run(1.2)
    size = [850, 400]
    dispatchEvent(new Event('resize'))
    run(0.2)
    expect(shelved()).toBe(0)
    run(4)
    expect(shelved()).toBe(1)
  })

  it('TG-26: leaving in the middle of a bloom loses nothing, and the next pot is there', () => {
    const g = open(pots, {
      kept: '{"v":1,"jugs":[3,5],"line":3,"water":[3,0],"pot":0,"plant":0,"shelf":[],"first":0}',
    })
    g.key(/^Jug of 3/).node.click()
    g.key(/^Pot/).node.click()
    g.game.rest()
    expect(g.key('Pot, 0 of 2 cups')).toBeTruthy()
    size = [850, 400]
    dispatchEvent(new Event('resize'))
    run(0.2)
    expect(g.key('Jug of 5, empty')).toBeTruthy()
  })
})

describe('the silly seesaw, up close', () => {
  const at = (load: number) =>
    `{"v":1,"load":${String(load)},"look":0,"on":[false,false,false,false],"first":3}`
  it('HG-1502, HG-1503: taps and drags put the four on and off, and 4 over flings the load', () => {
    const g = open(seesaw, { kept: at(5) })
    const goat = g.key('Goat, waiting')
    g.drag([goat.x, goat.y], [goat.x, goat.y + 30]) // let go on the ground: it stays there
    expect(g.wrote).toEqual([])
    const beam = g.key(/^The trunk is/)
    g.drag([goat.x, goat.y], [400 - beam.x, beam.y])
    expect(g.last()).toMatchObject({ on: [false, false, false, true] })
    expect(g.said()).toBe('The goat gets on. The friends are a little heavier.')
    run(3)
    g.key('Hen, waiting').node.click()
    expect(g.said()).toContain('Up it flies')
    expect(g.played).toContain('fling')
    run(3)
    expect(g.played).toContain('thump')
    g.key('Goat, on the seesaw').node.click()
    expect(g.last()).toMatchObject({ on: [true, false, false, false], load: 5 })
  })

  it('HG-1504: balanced, everyone bounces in time, and the next load comes', () => {
    const g = open(seesaw, { kept: at(3) })
    g.key('Hen, waiting').node.click()
    g.key('Cat, waiting').node.click()
    expect(g.said()).toContain('Balanced!')
    expect(g.last()).toMatchObject({ on: [false, false, false, false] })
    expect(g.last()?.['load']).not.toBe(3)
    run(6)
    expect(g.played.filter((s) => s === 'boing')).toHaveLength(5)
    expect(g.key('Hen, waiting')).toBeTruthy()
  })

  it('HG-1502: the beam tilts further the bigger the difference', () => {
    const beam = (load: number) => {
      const g = open(seesaw, { calm: true, kept: at(load) })
      const turned = [...g.art.querySelectorAll('g')].map((n) =>
        /rotate\((-?[\d.]+)\)$/.exec(n.getAttribute('transform') ?? ''),
      )
      return Math.max(...turned.map((m) => Math.abs(Number(m?.[1] ?? 0))))
    }
    const all = [1, 2, 4, 8, 15].map(beam)
    expect(all).toEqual([...all].sort((a, b) => a - b))
    expect(new Set(all).size).toBe(5)
  })

  it('HG-1506: the first load is written down when it comes, so it is there the next time', () => {
    const g = open(seesaw)
    expect(g.wrote).toHaveLength(1)
    expect(g.last()?.['load']).toBeLessThanOrEqual(3)
    expect(open(seesaw, { kept: g.wrote[0]! }).wrote).toEqual([])
  })

  it('TG-50: with reduce motion on the beam is where it goes at once, and then it rests', () => {
    const g = open(seesaw, { calm: true, kept: at(9) })
    g.key('Goat, waiting').node.click()
    run(1)
    expect(g.said()).toBe('The goat gets on. The trunk is a touch heavier.')
    expect(frames).toHaveLength(0)
  })
})

describe('the sliding picture, up close', () => {
  const near = '{"v":1,"tiles":[0,1,2,3,4,5,8,6,7],"mended":0}'
  it('HG-1601, HG-1604: a tap slides a whole row, the last tile drops in, and a tap mixes the next', () => {
    const g = open(picture, { kept: near })
    const stuck = g.key('top row, middle: tile 2')
    g.tap(stuck.x, stuck.y)
    expect(g.wrote).toEqual([])
    const far = g.key('bottom row, right: tile 8')
    g.tap(far.x, far.y)
    expect(g.last()).toEqual({ v: 1, tiles: [0, 1, 2, 3, 4, 5, 6, 7, 8], mended: 1 })
    expect(g.said()).toBe('Mended: AST-3R.')
    run(5)
    expect(g.played).toEqual(expect.arrayContaining(['slide', 'clack', 'star']))
    g.key(/^The picture is mended: AST-3R/).node.click()
    expect(g.last()).toMatchObject({ mended: 1 })
    expect(g.last()?.['tiles']).not.toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('HG-1604: mended, the picture stays whole, with no blink, and a keyboard stays where it is', () => {
    const g = open(picture, { kept: near })
    const whole = () => g.art.querySelector('[clip-path="url(#all)"]')!.getAttribute('visibility')
    const last = g.key('bottom row, right: tile 8').node
    last.focus()
    last.click()
    const seen: (string | null)[] = []
    for (let k = 0; k < 60; k++) {
      run(0.1)
      if (seen.at(-1) !== whole()) seen.push(whole())
    }
    expect(seen).toEqual(['hidden', 'visible'])
    expect(last.disabled).toBe(false)
    last.click()
    expect(g.said()).toContain('The next picture')
  })

  it('TG-25: the first tile leans until one has been slid, on every visit', () => {
    const first = open(picture)
    const again = (kept: string) => {
      const g = open(picture, { kept })
      run(6)
      return frames.length > 0 && g
    }
    const untouched = first.wrote.at(-1)!
    first.game.stop()
    games = []
    frames = []
    const g = again(untouched)
    expect(g).toBeTruthy()
    for (const b of g ? [...g.root.querySelectorAll('button')] : [])
      if (g && !g.wrote.length) b.click()
    const slid = g ? g.wrote.at(-1)! : ''
    if (g) g.game.stop()
    games = []
    frames = []
    expect(again(slid)).toBe(false)
  })

  it('HG-1601: a push slides a tile, and one that goes back again doesn’t', () => {
    const g = open(picture, { kept: near })
    const [tile, gap] = [g.key('bottom row, middle: tile 7'), g.key('bottom row, left: the gap')]
    g.drag([tile.x, tile.y], [tile.x + 60, tile.y])
    expect(g.wrote).toEqual([])
    g.drag([tile.x, tile.y], [gap.x, gap.y])
    expect(g.last()).toMatchObject({ tiles: [0, 1, 2, 3, 4, 5, 6, 8, 7] })
  })

  it('HG-1603: after four pictures it has fifteen tiles, and the first mix is written down', () => {
    const g = open(picture, { kept: '{"v":1,"tiles":[0,1,2,3,4,5,6,7,8],"mended":4}' })
    g.key(/^The picture is mended: a loaf of bread/).node.click()
    expect(g.said()).toBe('The next picture has 15 tiles.')
    expect(g.root.querySelectorAll('button')).toHaveLength(16)
    expect(open(picture).wrote).toHaveLength(1)
  })

  it('TG-50: with reduce motion on, tiles are where they go at once, and then it rests', () => {
    const g = open(picture, { calm: true, kept: near })
    g.key('bottom row, middle: tile 7').node.click()
    run(1)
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
    ['the quilt', quilt],
    ['the thirsty pots', pots],
    ['the silly seesaw', seesaw],
    ['the sliding picture', picture],
  ])('TG-31: %s sets it aside and starts fresh', (_, part) => {
    const g = open(part, { kept: 'nonsense' })
    expect(g.aside).toEqual(['nonsense'])
  })
})

describe('the opening line', () => {
  // each with the first thing its line asks for, and a tap on nothing where it has a nothing
  const FIRST: [string, TownGameModule, (g: ReturnType<typeof open>) => void][] = [
    [
      'the cake tower',
      cake,
      (g) => {
        g.key(/^Left/).node.click()
      },
    ],
    [
      'pigeon pizza',
      pizza,
      (g) => {
        const p = g.key(/^The pizza/)
        g.drag([p.x, p.y - p.h], [p.x, p.y + p.h])
      },
    ],
    [
      'the drawing machine',
      machine,
      (g) => {
        g.key('Turn the crank').node.click()
      },
    ],
    [
      'the penny frog',
      frog,
      (g) => {
        g.key(/^Toss a penny/).node.click()
      },
    ],
    [
      'the bottle band',
      bottles,
      (g) => {
        g.key(/^Bottle 3,/).node.click()
      },
    ],
    [
      'the pea drop',
      peas,
      (g) => {
        g.key(/^Drop a pea/).node.click()
      },
    ],
    [
      'the quilt',
      quilt,
      (g) => {
        g.key('Big red triangle').node.click()
      },
    ],
    [
      'the thirsty pots',
      pots,
      (g) => {
        g.key(/^Jug of 3/).node.click()
      },
    ],
    [
      'the silly seesaw',
      seesaw,
      (g) => {
        g.key(/^Goat/).node.click()
      },
    ],
    [
      'the sliding picture',
      picture,
      (g) => {
        const all = [...g.root.querySelectorAll('button')]
        for (const b of all) if (g.line()) b.click()
      },
    ],
  ]
  it.each(FIRST)(
    'TG-27: %s keeps it until the player starts, however long that is',
    (_, part, start) => {
      for (const calm of [false, true]) {
        const g = open(part, { calm })
        run(3)
        expect(g.line()).toBe(true)
        g.tap(398, 848) // which gets an answer, and starts nothing
        run(0.5)
        g.game.rest() // the phone is put down
        expect(g.line()).toBe(true)
        start(g)
        run(0.1)
        expect(g.line()).toBe(false)
      }
    },
  )

  it.each([
    ['a layer', cake, /^Left/],
    ['the knife', pizza, /^The pizza/],
    ['the crank', machine, 'Turn the crank'],
    ['a penny', frog, /^Toss a penny/],
    ['the juice', bottles, /^Bottle 3,/],
    ['a scrap', quilt, 'Big red triangle'],
    ['a jug', pots, /^Jug of 3/],
    ['a friend', seesaw, /^Goat/],
  ] as const)('TG-27: it goes with %s in hand, before it is let go', (_, part, what) => {
    const g = open(part)
    const { x, y } = g.key(what)
    expect(g.line()).toBe(true)
    g.send('down', x, y)
    g.send('move', x + 30, y - 40)
    g.send('move', x + 60, y - 80)
    run(0.1)
    expect(g.line()).toBe(false)
  })

  it('TG-27: none where it wouldn’t be true: a cloth sewn or with no pattern, a picture mended, a pizza all cut', () => {
    const g = open(quilt)
    for (let k = 0; k < cloth.PATTERNS.length; k++) g.key(/^The pattern/).node.click()
    expect(g.said()).toContain('An empty cloth')
    expect(open(quilt, { kept: g.wrote.at(-1) ?? '' }).line()).toBe(false)
    expect(open(quilt, { kept: g.wrote.at(-2) ?? '' }).line()).toBe(true)
    const sewn = cloth.write({ ...cloth.NEW, pattern: 1, lies: cloth.PATTERNS[1]!.lies })
    expect(open(quilt, { kept: sewn }).line()).toBe(false)
    const cuts = (n: number) =>
      JSON.stringify({
        v: 1,
        cuts: [
          [0, 0],
          [0.8, 0],
          [1.6, 0],
          [2.4, 0],
        ].slice(0, n),
      })
    expect(open(pizza, { kept: cuts(3) }).line()).toBe(true)
    expect(open(pizza, { kept: cuts(4) }).line()).toBe(false)
    const tiles = (last: string) => `{"v":1,"tiles":[0,1,2,3,4,5,${last}],"mended":1}`
    expect(open(picture, { kept: tiles('6,7,8') }).line()).toBe(false)
    expect(open(picture, { kept: tiles('8,6,7') }).line()).toBe(true)
  })
})

describe('what is behind it', () => {
  it.each([
    ['the cake tower', cake],
    ['pigeon pizza', pizza],
    ['the drawing machine', machine],
    ['the penny frog', frog],
    ['the bottle band', bottles],
    ['the pea drop', peas],
    ['the quilt', quilt],
    ['the pots', pots],
    ['the seesaw', seesaw],
    ['the picture', picture],
  ] as const)('TG-28, GF-30: %s is drawn right to the edges in every window shape', (_, part) => {
    for (const shape of [
      [400, 850],
      [850, 380],
      [863, 360],
      [720, 780],
      [780, 720],
      [320, 480],
      [1300, 620],
    ] as const) {
      size = [...shape]
      const { root } = open(part)
      // something is behind every corner and the middle of every side: a background is made of rects that aren't moved or turned
      const [l = 0, t = 0, w = 0, h = 0] = (
        root.querySelector('#art')?.getAttribute('viewBox') ?? ''
      )
        .split(' ')
        .map(Number)
      const rects = [...root.querySelectorAll('#art rect')]
        .filter((e) => !e.closest('[transform]'))
        .map((e) => ['x', 'y', 'width', 'height'].map((k) => Number(e.getAttribute(k) ?? 0)))
      for (const u of [0.002, 0.5, 0.998])
        for (const v of [0.002, 0.5, 0.998]) {
          const [x, y] = [l + u * w, t + v * h]
          const under = rects.some(
            ([a = 0, b = 0, c = 0, d = 0]) => x >= a && x <= a + c && y >= b && y <= b + d,
          )
          expect(under, `${shape.join(' by ')}: something at ${u}, ${v}`).toBe(true)
        }
      for (const e of root.querySelectorAll('#art *'))
        for (const { name, value } of e.attributes) {
          const what = `${shape.join(' by ')}: ${e.tagName} ${name}="${value}"`
          expect(value, what).not.toMatch(/NaN|undefined|Infinity/)
          if (['width', 'height', 'r', 'rx', 'ry'].includes(name))
            expect(parseFloat(value), what).toBeGreaterThanOrEqual(0)
        }
    }
  })
})
