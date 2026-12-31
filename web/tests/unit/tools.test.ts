// The notepad and the calculator over every shop that has them (specs/towns-and-stalls.md TS-59, TS-60,
// specs/stalls/w09-hollow-shops.md §4): the same buttons in the same place, that nothing of a stall ever moves for them, and what is kept.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import * as bakery from '../../src/stalls/bakery/logic/index.ts'
import * as dock from '../../src/stalls/loading-dock/logic/index.ts'
import * as warehouse from '../../src/stalls/warehouse-floor/logic/index.ts'
import { BUILT_STALLS, type BuiltStall } from '../../src/stalls/registry.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { LABEL } from '../../src/stalls/shop/shop.ts'
import {
  createSaveStore,
  createSession,
  newSave,
  readSave,
  writeSave,
} from '../../src/game/save.ts'
import { buttonsAt, calcAt, footOf, marginOf } from '../../src/tools/place.ts'
import { withTools } from '../../src/tools/open.ts'
import { makeTools, NAME } from '../../src/tools/tools.ts'
import { calculatorOf, toolsOf } from '../../src/tools/set.ts'
import type { Edges } from '../../src/town-games/stage.ts'
import { ALL, NONE, NOTCHED, type Size } from '../culture-stand.ts'
import { clash, faults, seen, type Seen, type Spot } from '../hollow-rules.ts'
import { open, run, setUpHollow, tidy, type Open, type Stand } from '../shop-stand.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

const CSS_OF_TOOLS = readFileSync(join(HERE, '../../src/tools/tools.css'), 'utf8')
const [CALC, PAD] = ['Calculator', 'Notepad']
const SHOPS = BUILT_STALLS.filter((b) => b.world === 9)
/** A shop at a level, which begins with that level's first round. */
const at = (level: number): string =>
  JSON.stringify({
    ...{ v: 1, level, climb: 0, fall: 0, run: 0, stars: 0, reachedLevel4: false },
    ...{ lastVisitDay: '2999-01-01', dayCheck: null, met: [], lastId: null, unfinished: null },
  })
const shop = async ({ load }: BuiltStall, level: number, how: Open): Promise<Stand> => {
  const g = open(await load(), { calm: true, kept: at(level), ...how })
  run(0.3)
  return g
}
/** Any stall at a level: the three that aren't built on the shops' frame keep their round in a way of their own. */
const FIRST: Readonly<Record<string, { serializeState(s: never): string; freshState(): object }>> =
  {
    bakery,
    'loading-dock': dock,
    'warehouse-floor': warehouse,
  }
const stand = async (stall: BuiltStall, level: number, how: Open): Promise<Stand> => {
  const own = FIRST[stall.stall]
  const kept = own ? own.serializeState({ ...own.freshState(), level } as never) : at(level)
  const g = open(await stall.load(), { calm: true, world: stall.world, kept, ...how })
  run(0.3)
  return g
}
/** Where a stall's words are drawn. */
const LAYERS = ['art', 'ui', 'board', 'game', 'back'] as const
const spotOf = (r: {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}): Spot => [r.x, r.y, r.w, r.h]
const WINDOWS: readonly (readonly [Size, Edges])[] = [
  ...ALL.map((w) => [w, NONE] as const),
  ...NOTCHED,
]
const titled = ([w, h]: Size, safe: Edges): string =>
  `${String(w)} by ${String(h)}${safe === NONE ? '' : ' with a notch'}`
/** The lowest phone on its side, less its edges: there the calculator lies over a little of the paper as well. */
const lowest = ([w]: Size, safe: Edges): boolean => w === 568 && safe !== NONE

describe('which tools a stall has (TS-60)', () => {
  it('goes by the world alone: the notepad always, and the calculator from grade 6', () => {
    const all = Array.from({ length: 12 }, (_, i) => i + 1)
    for (const world of all) expect(toolsOf(world).at(-1)).toBe('pad')
    expect(all.filter((w) => toolsOf(w).includes('calc'))).toEqual([6, 7, 8, 9, 10, 11, 12])
    expect(all.map(calculatorOf)).toEqual([
      ...[null, null, null, null, null, 'basic', 'scientific', 'scientific'],
      ...['graphing', 'graphing', 'graphing', 'graphing'],
    ])
  })
})

describe('in every window, over every stall that is built', () => {
  WINDOWS.forEach(([window, safe], nth) => {
    it(`the buttons are in the corner, and what they open is where it is in every other stall, in ${titled(window, safe)}`, async () => {
      const [W, H] = window
      const bad = new Set<string>()
      for (const [k, stall] of BUILT_STALLS.entries()) {
        const level = LEVELS[(nth + k) % 5] ?? 1
        const g = await stand(stall, level, { window, safe })
        const say = (what: string): void => void bad.add(`${stall.stall} ${String(level)}: ${what}`)
        const names = toolsOf(stall.world).map((id) => NAME[id][0])
        // From the corner of the window's safe part, the same in every stall.
        const m = marginOf(W, H, safe)
        const row = names.map((name) => g.key(name))
        for (const [i, b] of row.toReversed().entries()) {
          if (Math.abs(W - safe.right - b.x - b.w - m - 54 * i) > 0.11) say('a button is elsewhere')
          if (Math.abs(H - safe.bottom - b.y - b.h - footOf(W, H, safe)) > 0.11)
            say('a button is elsewhere')
          if (b.w !== 48 || b.h < 48 || b.h > 58) say('a button is another size')
        }
        const words = (all = true): readonly Seen[] => [
          ...g.drawn().filter((it) => all || !it.faint),
          ...LAYERS.flatMap((id) => seen(g, id, true)),
        ]
        const big = [
          ...g.big(),
          ...[...Object.values(LABEL), 'Lift'].flatMap((name) => g.all(name)),
        ]
        for (const b of row)
          for (const it of [
            ...big.map((q) => ({ words: 'a big button', spot: spotOf(q) })),
            ...words(false),
          ])
            if (clash(it.spot, spotOf(b))) say(`"${it.words}" is under a button`)
        for (const f of stall.world === 9 ? faults(g, window, safe) : [])
          if (/Calculator|Notepad|Submit|off the window/.test(f)) say(f)
        const tools = row.map(spotOf)
        if (stall.world === 9) {
          g.press(CALC)
          const p = spotOf(g.panel())
          const at = spotOf(calcAt(W, H, safe))
          if (at.some((v, i) => Math.abs(v - (p[i] ?? 0)) > 0.11))
            say('the calculator is elsewhere')
          // There it lies over Submit as well, and is dragged or put away.
          if (!lowest(window, safe)) {
            for (const b of [
              ...g.big(),
              ...[...Object.values(LABEL), ...names].flatMap((it) => g.all(it)),
            ])
              if (clash(spotOf(b), p))
                say(`the calculator is on ${String(b.node.getAttribute('aria-label'))}`)
            for (const it of [...seen(g, 'ui'), ...seen(g, 'board')])
              if (clash(it.spot, p)) say(`the calculator is on "${it.words}"`)
          }
        }
        g.press(PAD)
        const { head, body, page, foot } = g.pad()
        for (const [x, y, w, h] of [head, body])
          if (x < safe.left || y < safe.top || x + w > W - safe.right || y + h > H - safe.bottom)
            say('the notepad is off the window')
        // One tap still puts it away, or goes to the calculator.
        if (names.some((name, i) => spotOf(g.key(name)).join() !== tools[i]?.join()))
          say('the tools’ buttons have moved')
        for (const b of tools)
          for (const part of [page, foot, head])
            if (clash(part, b)) say('the notepad is on a button')
        g.game.stop()
      }
      expect([...bad]).toEqual([])
    }, 60_000)
  })
})

/** All that a stall has drawn: its elements, and what is written on its canvases. */
const drawing = (g: Stand): string => g.root.innerHTML + JSON.stringify(g.drawn())
describe('TS-59: nothing in a stall moves, goes or comes for an open tool', () => {
  it.each([
    [[927, 400], NONE],
    [[830, 830], NONE],
    [[412, 915], NONE],
    [[360, 640], NONE],
    [[568, 320], NONE],
    ...NOTCHED.slice(1, 2),
  ] as const)(
    'in %j, in every stall that is built',
    async (window, safe) => {
      const bad: string[] = []
      for (const [k, stall] of BUILT_STALLS.entries()) {
        const g = await stand(stall, LEVELS[(k + window[0]) % 5] ?? 1, { window, safe })
        run(1)
        const [was, wrote, bars] = [drawing(g), g.wrote.length, g.bars.length]
        const same = (when: string): void => {
          run(1)
          if (drawing(g) !== was) bad.push(`${stall.stall}: something else is drawn ${when}`)
        }
        for (const id of toolsOf(stall.world)) {
          g.press(NAME[id][0])
          same(`with the ${id} open`)
          if (g.game.covered() !== 1) bad.push(`${stall.stall}: no step back`)
          // GF-22: back puts it away.
          if (!g.game.back()) bad.push(`${stall.stall}: back goes past it`)
          same(`after the ${id}`)
        }
        if (g.wrote.length !== wrote) bad.push(`${stall.stall}: the round was written`)
        if (g.bars.length !== bars) bad.push(`${stall.stall}: the top bar was placed anew`)
        g.game.stop()
      }
      expect(bad).toEqual([])
    },
    60_000,
  )
  it('and in the middle of a round it is the same', async () => {
    const stall = BUILT_STALLS.find((b) => b.stall === 'timber-lab')!
    const g = await stand(stall, 1, { window: [360, 640] })
    g.all(/under the shelf$/)[1]?.node.click()
    run(1)
    const was = drawing(g)
    for (const name of [CALC, PAD, PAD]) {
      g.press(name)
      run(1)
      expect(drawing(g)).toBe(was)
    }
  })
  it('nothing under the notepad can be reached, and all of it once that is put away', async () => {
    const g = await stand(BUILT_STALLS[0]!, 1, { window: [927, 400] })
    const { host } = g.root
    expect((host as HTMLElement).inert).toBeFalsy()
    g.press(PAD)
    expect((host as HTMLElement).inert).toBe(true)
    g.press('Close the notepad')
    expect((host as HTMLElement).inert).toBe(false)
  })
  it('its button goes with Submit in a stall without the shops’ frame too', async () => {
    const stall = BUILT_STALLS.find((b) => b.stall === 'bakery')!
    const g = await stand(stall, 1, { window: [927, 400] })
    for (let i = 0; i < 2; i++) {
      g.press('Card: one eighth of a cup')
      g.press('Empty space')
    }
    g.press(PAD)
    g.press('Close the notepad')
    // The keyboard goes from the notepad's button to Submit, in another root, which happy-dom can't say.
    ;(g.layer?.activeElement as HTMLElement | null)?.blur()
    g.press(LABEL.submit)
    expect(g.labels()).not.toContain('Notepad')
    expect(g.labels()).not.toContain('Close the notepad')
  })
})

describe('under the open notepad (TS-59, HS-22)', () => {
  const windows = [
    [927, 400],
    [568, 320],
    [360, 640],
  ] as const
  it.each(windows)('a shade covers the whole stall, in %i by %i', async (W, H) => {
    const g = await stand(BUILT_STALLS[0]!, 1, { window: [W, H] })
    g.press(PAD)
    const veil = g.layer?.getElementById('veil')
    expect(veil?.parentElement?.id).toBe('pad')
    // Under every other part of the notepad.
    expect(veil?.previousElementSibling).toBeNull()
    expect(CSS_OF_TOOLS).toMatch(/#veil \{\s*inset: 0;\s*pointer-events: auto;/)
  })
  it('the space bar pulls no lever', async () => {
    const stall = BUILT_STALLS.find((b) => b.stall === 'loading-dock')!
    const g = await stand(stall, 1, { window: [927, 400] })
    const space = (): Event => {
      const e = new KeyboardEvent('keydown', { key: ' ', cancelable: true })
      window.dispatchEvent(e)
      return e
    }
    g.press(PAD)
    ;(g.layer?.activeElement as HTMLElement | null)?.blur()
    const was = drawing(g)
    expect(space().defaultPrevented).toBe(false)
    run(1)
    expect(drawing(g)).toBe(was)
    g.press('Close the notepad')
    ;(g.layer?.activeElement as HTMLElement | null)?.blur()
    expect(space().defaultPrevented).toBe(true)
  })
  it('a result that comes by itself leaves it open, and the buttons go as it is put away', () => {
    const box = document.createElement('div')
    document.body.append(box)
    const layer = makeTools(box, {
      tools: ['calc', 'pad'],
      read: () => null,
      write: () => undefined,
      play: () => undefined,
      changed: () => undefined,
    })
    const root = box.nextElementSibling?.shadowRoot
    const press = (name: string): void =>
      root?.querySelector<HTMLElement>(`button[aria-label="${name}"]`)?.click()
    const hidden = (): boolean => Boolean((root?.host as HTMLElement).hidden)
    press(PAD)
    layer.stall.show(false)
    expect(layer.open).toBe('pad')
    expect(hidden()).toBe(false)
    // One tap goes to the calculator in a round, and now puts the notepad away.
    press(CALC)
    expect(layer.open).toBeNull()
    expect(hidden()).toBe(true)
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    layer.stall.show(true)
    expect(hidden()).toBe(false)
    // SH-04: a second tap on Again, which was there a moment ago, opens nothing.
    press(CALC)
    expect(layer.open).toBeNull()
    vi.advanceTimersByTime(700)
    vi.useRealTimers()
    press(CALC)
    expect(layer.open).toBe('calc')
    layer.stall.show(false)
    expect(layer.open).toBeNull()
    layer.stop()
    box.remove()
  })
})
describe('a lesson', () => {
  it.each(BUILT_STALLS.map((b) => [b.stall, b] as const))(
    'opens and closes in %s',
    async (_, stall) => {
      const g = await stand(stall, 2, { window: [863, 360] })
      const was = g.labels()
      g.press(/^Learn how/)
      run(1)
      g.press(/^Close/)
      run(1)
      expect(g.labels()).toEqual(was)
    },
  )
})

describe('what a tool does', () => {
  const [first] = SHOPS
  const WINDOW = { window: [927, 400] as const }
  const digits = (g: Stand, ...keys: string[]): void => {
    for (const k of keys) g.press(k)
  }
  const display = (g: Stand): string => g.layer?.getElementById('display')?.textContent ?? ''
  const notes = (g: Stand): HTMLTextAreaElement => {
    const node = g.layer?.getElementById('notes')
    if (!(node instanceof HTMLTextAreaElement)) throw new Error('no notes')
    return node
  }
  const write = (g: Stand, words: string): void => {
    notes(g).value = words
    notes(g).dispatchEvent(new Event('input', { bubbles: true }))
  }
  const lines = (g: Stand): number => g.layer?.querySelectorAll('#lines path').length ?? 0
  /** On the page, in the window. */
  const pencil = (g: Stand, ...points: readonly (readonly [number, number])[]): void => {
    const [left, top] = g.pad().page
    const node = g.layer?.getElementById('lines')
    const send = (type: string, [x, y]: readonly [number, number]): void => {
      node?.dispatchEvent(
        new PointerEvent(`pointer${type}`, {
          pointerId: 4,
          clientX: left + x,
          clientY: top + y,
          bubbles: true,
        }),
      )
    }
    const [from = [0, 0] as const, ...on] = points
    send('down', from)
    for (const q of on) send('move', q)
    send('up', on.at(-1) ?? from)
  }
  it.each(SHOPS.map((b) => [b.stall, b] as const))(
    '%s: one at a time, by its button or its cross, and what is in it stays',
    async (_, stall) => {
      const g = await shop(stall, 1, WINDOW)
      expect(g.game.covered()).toBe(false)
      g.press(CALC)
      expect(g.game.covered()).toBe(1)
      expect(g.key(CALC).node.getAttribute('aria-expanded')).toBe('true')
      digits(g, '1', '2', 'times', '3', 'equals')
      expect(display(g)).toContain('= 36')
      g.press(PAD)
      expect(g.key(CALC).node.getAttribute('aria-expanded')).toBe('false')
      expect(g.labels()).not.toContain('Close the calculator')
      write(g, 'twelve')
      pencil(g, [10, 40], [30, 60], [50, 40])
      expect(lines(g)).toBe(1)
      g.press('Close the notepad')
      expect(g.game.covered()).toBe(false)
      g.press(PAD)
      expect(notes(g).value).toBe('twelve')
      expect(lines(g)).toBe(1)
      // GF-22: back puts it away, and goes nowhere.
      expect(g.game.back()).toBe(true)
      expect(g.game.covered()).toBe(false)
      expect(g.game.back()).toBe(false)
      g.press(CALC)
      expect(display(g)).toContain('= 36')
    },
  )
  it('they lie under a lesson, which goes first', async () => {
    const g = await shop(first!, 1, WINDOW)
    g.press(CALC)
    digits(g, '7')
    g.press(LABEL.learnHow)
    expect(g.labels()).not.toContain(CALC)
    // Two steps back, each there since a touch.
    expect(g.game.covered()).toBe(2)
    // What is typed meanwhile goes nowhere.
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '5' }))
    expect(display(g)).toBe('7')
    expect(g.game.back()).toBe(true)
    expect(g.labels()).toContain('Close the calculator')
    expect(g.game.covered()).toBe(1)
    expect(g.game.back()).toBe(true)
    expect(g.game.covered()).toBe(false)
  })
  it('they go with Submit, and are back in the next round with what was in them', async () => {
    // Its first round is ready as it opens.
    const g = await shop(
      SHOPS.find((b) => b.stall === 'culture-room')!,
      1,
      WINDOW,
    )
    g.press(CALC)
    digits(g, '7')
    g.press(LABEL.submit)
    expect(g.labels()).not.toContain(CALC)
    expect(g.labels()).not.toContain('Close the calculator')
    run(30)
    expect(g.labels()).toContain(LABEL.next)
    expect(g.labels()).not.toContain(PAD)
    g.press(LABEL.next)
    run(0.5)
    expect(g.labels()).toContain(PAD)
    g.press(CALC)
    expect(display(g)).toContain('7')
  })
  it('HS-21: a key that something else of the stall’s used isn’t the calculator’s as well', async () => {
    const g = await shop(first!, 1, WINDOW)
    g.press(CALC)
    digits(g, '7')
    const send = (used: boolean): void => {
      const e = new KeyboardEvent('keydown', { key: 'Delete', cancelable: true })
      if (used) e.preventDefault()
      window.dispatchEvent(e)
    }
    send(true)
    expect(display(g)).toBe('7')
    send(false)
    expect(display(g)).toBe('0')
  })
  it('a stall that fails to open leaves none behind', () => {
    const box = document.createElement('div')
    document.body.append(box)
    const part = {
      open() {
        throw new Error('no')
      },
    }
    const around = { read: () => null, write: () => undefined, changed: () => undefined }
    expect(() =>
      withTools(part, makeTools, 9)(box, { play: () => undefined } as never, around),
    ).toThrow('no')
    expect(document.querySelector('.tools')).toBeNull()
  })
  it('HS-22: a touch that the phone takes back leaves no line, and a pen’s does', async () => {
    const g = await shop(first!, 1, WINDOW)
    g.press(PAD)
    const [left, top] = g.pad().page
    const send = (type: string, x: number, pointerType: string): void => {
      g.layer?.getElementById('lines')?.dispatchEvent(
        new PointerEvent(`pointer${type}`, {
          ...{ pointerId: 4, pointerType, clientX: left + x, clientY: top + 60, bubbles: true },
        }),
      )
    }
    for (const [kind, all] of [
      ['touch', 0],
      ['pen', 1],
    ] as const) {
      send('down', 40, kind)
      send('move', 90, kind)
      expect(lines(g)).toBe(1)
      send('cancel', 90, kind)
      expect(lines(g)).toBe(all)
    }
  })
  it('HS-22: Type brings the phone’s keyboard back after its own back has put that away', async () => {
    const g = await shop(first!, 1, WINDOW)
    g.press(PAD)
    let came = 0
    notes(g).addEventListener('focus', () => came++)
    g.press('Type')
    g.press('Type')
    expect(came).toBe(2)
    expect(g.layer?.activeElement).toBe(notes(g))
    // While it is up it isn't sent away.
    vi.stubGlobal('visualViewport', { scale: 1, height: 180, offsetTop: 0, width: 927 })
    g.press('Type')
    expect(came).toBe(2)
  })
  it('HS-22: a full page takes no more letters, by any keyboard, and gives them back', async () => {
    const g = await shop(first!, 1, WINDOW)
    g.press(PAD)
    const its = notes(g)
    vi.spyOn(its, 'clientHeight', 'get').mockReturnValue(214)
    vi.spyOn(its, 'scrollHeight', 'get').mockImplementation(() =>
      its.value.length > 5 ? 236 : 214,
    )
    write(g, 'abcde')
    write(g, 'abcdef')
    expect(its.value).toBe('abcde')
    // A phone's keyboard makes a word first, and is not stopped in the middle of it.
    its.dispatchEvent(new Event('compositionstart'))
    write(g, 'abcdefg')
    expect(its.value).toBe('abcdefg')
    its.dispatchEvent(new Event('compositionend'))
    expect(its.value).toBe('abcde')
    expect(g.notes.at(-1)).toBe('{"open":0,"pages":[{"text":"abcde"}]}')
    write(g, 'abcd')
    expect(its.value).toBe('abcd')
  })
  it('HS-22: Next goes on to a new page and Previous back to the first, and both say so', async () => {
    const g = await shop(first!, 1, WINDOW)
    g.press(PAD)
    const [back, on] = ['Previous page', 'Next page'] as const
    const grey = (name: string): boolean =>
      g.key(name).node.getAttribute('aria-disabled') === 'true'
    const number = (): string => g.layer?.getElementById('number')?.textContent ?? ''
    expect([number(), grey(back), grey(on)]).toEqual(['Page 1', true, false])
    g.press(back)
    expect(number()).toBe('Page 1')
    write(g, 'one')
    pencil(g, [10, 40], [30, 60])
    g.press(on)
    expect([number(), grey(back), notes(g).value, lines(g)]).toEqual(['Page 2', false, '', 0])
    expect(g.toolSaid()).toBe('Page 2.')
    expect(notes(g).getAttribute('aria-label')).toBe('Notes, page 2')
    pencil(g, [10, 40], [30, 60])
    pencil(g, [50, 40], [90, 60])
    g.press(back)
    expect([number(), notes(g).value, lines(g)]).toEqual(['Page 1', 'one', 1])
    // The page that is open is there when it is opened again; undo shows the page that it changes.
    g.press(PAD)
    g.press(PAD)
    expect(number()).toBe('Page 1')
    g.press('Undo')
    expect([number(), lines(g)]).toEqual(['Page 2', 1])
    g.press('Undo')
    g.press('Undo')
    expect([number(), notes(g).value, lines(g)]).toEqual(['Page 1', 'one', 0])
    for (let i = 0; i < 25; i++) g.press(on)
    expect([number(), grey(on)]).toEqual(['Page 20', true])
  })
  it('HS-22: its buttons say what they are, in words of 12 dp or more, each as big as a finger', async () => {
    const g = await shop(first!, 1, WINDOW)
    g.press(PAD)
    const all = [...(g.layer?.querySelectorAll('#pad button') ?? [])]
    expect(all.map((b) => b.querySelector('span')?.textContent)).toEqual([
      ...['Draw', 'Type', 'Erase', 'Undo', 'Close', 'Previous', 'Next'],
    ])
    for (const b of all) {
      expect(b.querySelector('svg')).not.toBeNull()
      expect(b.getAttribute('aria-label')).toContain(b.querySelector('span')?.textContent)
    }
    const css = readFileSync(join(HERE, '../../src/tools/tools.css'), 'utf8')
    for (const [what, least] of [
      [/\.way \{[^}]*min-width: (\d+)px/, 48],
      [/\.way \{[^}]*height: (\d+)px/, 48],
      [/\.way > span \{[^}]*font-size: (\d+)px/, 12],
    ] as const)
      expect(Number(what.exec(css)?.[1])).toBeGreaterThanOrEqual(least)
  })
  it('HS-22: turned, a page shows all that is on it, smaller, and a line goes on where the finger is', async () => {
    const book = { open: 0, pages: [{ lines: [[20, 20, 1780, 400]] }] }
    const tools = { read: () => JSON.stringify(book), write: vi.fn() }
    const g = await shop(first!, 1, { window: [412, 915], tools })
    g.press(PAD)
    const [left, top, w] = g.pad().page
    const k = w / (1780 / 2 + 1.25)
    expect(g.pad().scale).toBeCloseTo(k, 3)
    pencil(g, [100, 300], [100, 340])
    const drawn = g.layer?.querySelectorAll('#lines path')[1]?.getAttribute('d') ?? ''
    const [x = 0, y = 0] = (/M(\d+) (\d+)/.exec(drawn) ?? []).slice(1).map(Number)
    expect(x / 2).toBeCloseTo(100 / k, 0)
    expect(y / 2).toBeCloseTo(300 / k, 0)
    expect([left, top].every((v) => v > 0)).toBe(true)
    // Another page has little on it, and isn't shrunk; nor is this one, once the long line is gone.
    g.press('Next page')
    expect(g.pad().scale).toBe(1)
    g.press('Previous page')
    g.press('Erase')
    pencil(g, [20, 5], [20, 60])
    expect(lines(g)).toBe(1)
    expect(g.pad().scale).toBeCloseTo(k, 3)
    g.press(PAD)
    g.press(PAD)
    expect(g.pad().scale).toBeGreaterThan(k)
    // Undo brings it back, and all of it is seen.
    g.press('Undo')
    expect(g.pad().scale).toBeCloseTo(k, 3)
  })
  it('HS-22: a page of thousands of points is only drawn once, and nothing else is as it is opened', async () => {
    const line = (i: number): number[] =>
      Array.from({ length: 40 }, (_, k) => (k % 2 ? 20 + (i % 9) * 40 : 10 + k * 9))
    const pages = [{ lines: Array.from({ length: 590 }, (_, i) => line(i)) }]
    const tools = { read: () => JSON.stringify({ open: 0, pages }), write: () => undefined }
    const g = await shop(first!, 1, { ...WINDOW, tools })
    const all = [...(g.layer?.querySelectorAll('#lines path') ?? [])]
    expect(all).toHaveLength(590)
    const set = vi.spyOn(SVGElement.prototype, 'setAttribute')
    const moved = vi.spyOn(SVGElement.prototype, 'insertBefore')
    g.press(PAD)
    expect(set.mock.calls.filter(([name]) => name === 'd')).toHaveLength(0)
    pencil(g, [10, 10], [30, 30])
    // The one line, as it is drawn and as it is kept.
    expect(set.mock.calls.filter(([name]) => name === 'd').length).toBeLessThan(5)
    expect(moved).toHaveBeenCalledTimes(1)
  })
  it('a tap on its panel is nobody else’s', async () => {
    const g = await shop(first!, 1, WINDOW)
    g.press(PAD)
    let heard = 0
    g.root.addEventListener('pointerdown', () => heard++)
    pencil(g, [10, 10])
    expect(heard).toBe(0)
    // Nor is what is typed.
    const typed = new KeyboardEvent('keydown', { key: 'a', bubbles: true, composed: true })
    const heardKey = vi.fn()
    window.addEventListener('keydown', heardKey)
    notes(g).dispatchEvent(typed)
    expect(heardKey).not.toHaveBeenCalled()
    notes(g).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }),
    )
    expect(heardKey).toHaveBeenCalledOnce()
    window.removeEventListener('keydown', heardKey)
  })

  describe('and the saved game (HS-22b)', () => {
    const inShop = (stall: string) => ({ place: 'town', town: 'growth', stall }) as const
    const storage = (): Storage => {
      localStorage.clear()
      return localStorage
    }
    it('has them through a closed game, for the shop the player is in, and drops them as the player leaves', async () => {
      const store = createSaveStore(storage())
      const id = first!.stall
      const session = createSession('game', newSave(), store)
      session.update({ where: inShop(id) })
      const g = await shop(first!, 1, { ...WINDOW, tools: session.tools(id) })
      g.press(CALC)
      digits(g, '2', 'to the power of', '1', '0', 'equals', 'divided by')
      g.press(PAD)
      write(g, 'so far')
      pencil(g, [10, 40], [30, 60], [50, 40])
      g.game.stop()
      // The page is opened again.
      const back = createSession('game', store.load() ?? newSave(), store)
      const h = await shop(first!, 1, { ...WINDOW, tools: back.tools(id) })
      h.press(PAD)
      expect(notes(h).value).toBe('so far')
      expect(lines(h)).toBe(1)
      h.press(CALC)
      digits(h, '4', 'equals')
      expect(display(h)).toContain('= 256')
      h.game.stop()
      back.update({ where: { ...inShop(id), stall: null } })
      expect(store.load()?.tools).toBeUndefined()
      back.update({ where: inShop(id) })
      expect(back.tools(id).read()).toBeNull()
    })
    it('has none of another shop’s, and Explore writes none', () => {
      const store = createSaveStore(storage())
      const session = createSession('game', newSave(), store)
      session.update({ where: inShop('luthier') })
      session.tools('luthier').write('{"text":"a"}')
      expect(session.tools('seed-bank').read()).toBeNull()
      // As from the harness, where the player isn't there.
      session.tools('seed-bank').write('{"text":"b"}')
      expect(store.load()?.tools).toBeUndefined()
      const look = createSession('explore', newSave(), store)
      look.update({ where: inShop('luthier') })
      look.tools('luthier').write('{"text":"c"}')
      expect(look.tools('luthier').read()).toBe('{"text":"c"}')
      expect(store.load()?.tools).toBeUndefined()
      look.update({ where: { place: 'stars' } })
      expect(look.tools('luthier').read()).toBeNull()
    })
    it('from before there were any opens, and so does one whose notes can’t be read', async () => {
      const save = { ...newSave(), where: inShop('luthier') }
      const old = JSON.parse(writeSave(save)) as Record<string, unknown>
      expect(readSave(JSON.stringify(old))).toEqual(save)
      for (const tools of [null, 7, [], {}, { stall: 'luthier' }, { stall: 3, text: 'x' }])
        expect(readSave(JSON.stringify({ ...old, tools }))).toEqual(save)
      const g = await shop(first!, 1, {
        ...WINDOW,
        tools: { read: () => 'not json', write: () => undefined },
      })
      g.press(PAD)
      expect(notes(g).value).toBe('')
    })
  })
})

it('the corner is worked out from the window, the same for one button as for two', () => {
  const two = buttonsAt(927, 400, NONE, 2, 58)
  const one = buttonsAt(927, 400, NONE, 1, 58)
  expect(one).toEqual([two[1]])
  expect(two.map((r) => r.x)).toEqual([813, 867])
})
