// The notepad and the calculator over every shop that has them (specs/towns-and-stalls.md TS-59, TS-60,
// specs/stalls/w09-hollow-shops.md §4): the same buttons in the same place, what an open one leaves in view, and what is kept.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import * as bakery from '../../src/stalls/bakery/logic/index.ts'
import * as dock from '../../src/stalls/loading-dock/logic/index.ts'
import * as warehouse from '../../src/stalls/warehouse-floor/logic/index.ts'
import { BUILT_STALLS, type BuiltStall } from '../../src/stalls/registry.ts'
import { ROUNDS as NIGHTS } from '../../src/stalls/culture-room/rounds.ts'
import { ROUNDS as OFFERS } from '../../src/stalls/savings-office/rounds.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import { LABEL, shapeOf } from '../../src/stalls/shop/shop.ts'
import { splitOf } from '../../src/stalls/shop/split.ts'
import { ROUNDS as VINES } from '../../src/stalls/vine-wall/rounds.ts'
import {
  createSaveStore,
  createSession,
  newSave,
  readSave,
  writeSave,
} from '../../src/game/save.ts'
import { buttonsAt, footOf, marginOf } from '../../src/tools/place.ts'
import { withTools } from '../../src/tools/open.ts'
import { makeTools, NAME } from '../../src/tools/tools.ts'
import { calculatorOf, toolsOf } from '../../src/tools/set.ts'
import type { Edges } from '../../src/town-games/stage.ts'
import { ALL, NONE, NOTCHED, viewOf, type Size } from '../culture-stand.ts'
import { clash, faults, seen, type Seen, type Spot } from '../hollow-rules.ts'
import { open, run, setUpHollow, tidy, type Open, type Stand } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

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
/** The lowest phone on its side, less its edges: there an open tool lies over a little of the paper as well. */
const lowest = ([w]: Size, safe: Edges): boolean => w === 568 && safe !== NONE

/**
 * The two first stalls of the port have their scene and their bench side by side or one over the other, each as small as it goes:
 * on the smaller phones, and in half of an unfolded one, Warehouse Floor's floor has no room to make way (WF-40a), and in the
 * lowest half Loading Dock's docket hasn't either (LD-40a). In Fourfair's four nothing ever moves for it (FR-06).
 */
const tight = (stall: string, [W, H]: Size): boolean =>
  (stall === 'warehouse-floor' && (W > H * 1.2 ? W <= 800 : H < 700)) ||
  (stall === 'loading-dock' && H === 480) ||
  /^(paddock-builder|rope-and-tailor|science-fair|festival-planner)$/.test(stall)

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
    it(`the buttons are in the corner, and an open tool hides nothing that is needed, in ${titled(window, safe)}`, async () => {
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
        const big = [...Object.values(LABEL), 'Lift'].flatMap((name) => g.all(name))
        for (const b of row)
          for (const it of [
            ...big.map((q) => ({ words: 'a big button', spot: spotOf(q) })),
            ...words(false),
          ])
            if (clash(it.spot, spotOf(b))) say(`"${it.words}" is under a button`)
        for (const f of stall.world === 9 ? faults(g, window, safe) : [])
          if (/Calculator|Notepad|Submit|off the window/.test(f)) say(f)
        for (const name of names) {
          g.press(name)
          run(0.5)
          const p = spotOf(g.panel())
          if (p[0] < safe.left || p[1] < safe.top) say('the panel is off the window')
          if (p[0] + p[2] > W - safe.right || p[1] + p[3] > H - safe.bottom)
            say('the panel is off the window')
          if (p[2] < 283.9 || p[3] < 199.9)
            say(`the panel is only ${p[2].toFixed()} by ${p[3].toFixed()}`)
          // There it lies over Submit as well, and is dragged or put away.
          if (lowest(window, safe)) continue
          for (const b of [...Object.values(LABEL), ...names].flatMap((it) => g.all(it)))
            if (clash(spotOf(b), p))
              say(`the panel is on ${String(b.node.getAttribute('aria-label'))}`)
          if (stall.world !== 9) {
            // Every number of the round can be read somewhere.
            if (Math.min(W, H) > 320 && !tight(stall.stall, window)) {
              // The names on the Warehouse Floor's piles are not the round's: the wheels have the same.
              const piles =
                stall.stall === 'warehouse-floor' ? ['100 each', '10 each', '1 each'] : []
              const all = words().filter((it) => /\d/.test(it.words) && !piles.includes(it.words))
              const free = all.filter((it) => !clash(it.spot, p, 2)).map((it) => it.words)
              for (const { words: it } of all)
                if (!free.some((one) => ` ${one} `.includes(` ${it} `)))
                  say(`the panel is on "${it}"`)
            }
            continue
          }
          for (const it of [...seen(g, 'ui'), ...seen(g, 'board')])
            if (clash(it.spot, p)) say(`the panel is on "${it.words}"`)
          // Two shops have their paper in the scene, and another moves it (their own tests).
          const { paper } = splitOf(viewOf(window, safe), shapeOf(W, H))
          if (!/timber|rumor|luthier/.test(stall.stall) && !lowest(window, safe))
            for (const it of seen(g, 'art')) {
              const on =
                it.spot[0] > paper.x + 30 && it.spot[1] > paper.y && it.spot[1] < paper.y + paper.h
              const wide = shapeOf(W, H) === 'wide'
              if (wide && on && it.spot[0] > W - safe.right - 200 && clash(it.spot, p))
                say(`the panel is on the paper's "${it.words}"`)
            }
        }
        g.game.stop()
      }
      expect([...bad]).toEqual([])
    }, 60_000)
  })
})

describe('an open notepad changes nothing but where things are', () => {
  it.each([
    [[927, 400], NONE],
    [[830, 830], NONE],
    [[412, 915], NONE],
    [[360, 640], NONE],
  ] as const)('in %j, over every stall that is built', async (window, safe) => {
    const bad: string[] = []
    for (const stall of BUILT_STALLS) {
      const g = await stand(stall, 1, { window, safe })
      const all = (): string => JSON.stringify(g.all(/./).map((k) => [k.x, k.y, k.w, k.h]))
      const [was, wrote] = [all(), g.wrote.at(-1)]
      g.press('Notepad')
      run(0.5)
      if (g.game.covered() !== 1) bad.push(`${stall.stall}: no step back`)
      // GF-22: back puts it away, and everything goes back to its place.
      if (!g.game.back()) bad.push(`${stall.stall}: back goes past it`)
      run(0.5)
      if (all() !== was) bad.push(`${stall.stall}: something is elsewhere`)
      if (g.wrote.at(-1) !== wrote) bad.push(`${stall.stall}: the round has changed`)
      g.game.stop()
    }
    expect(bad).toEqual([])
  })
  it('WF-40a: a string in the hand is let go as the floor makes way', async () => {
    const stall = BUILT_STALLS.find((b) => b.stall === 'warehouse-floor')!
    for (const open of [false, true]) {
      const g = await stand(stall, 2, { window: [927, 400] })
      const lines = (): number => g.all(/^Chalk line at/).length
      const was = lines()
      const bay = g.all(/^Part /).map((k) => [k.x, k.y, k.w, k.h] as const)
      const [x, y, w, h] = bay[0]!
      const from = [x + w * 0.4, y + 14] as const
      g.send('down', from, 'live')
      g.send('move', [from[0] + 2, y + h * 0.5], 'live')
      g.send('move', [from[0] + 3, y + h * 0.8], 'live')
      if (open) g.press('Notepad')
      // The finger goes on over the floor, wherever that is now.
      const now = open ? g.all(/^Part /)[0]! : { x, y, w, h }
      const to = [now.x + now.w * 0.4, now.y + now.h * 0.8] as const
      g.send('move', to, 'live')
      g.send('up', to, 'live')
      run(0.5)
      expect(lines() - was, String(open)).toBe(open ? 0 : 1)
      g.game.stop()
    }
  })
  it('goes with Submit in a stall without the shops’ frame too', async () => {
    const stall = BUILT_STALLS.find((b) => b.stall === 'bakery')!
    const g = await stand(stall, 1, { window: [927, 400] })
    for (let i = 0; i < 2; i++) {
      g.press('Card: one eighth of a cup')
      g.press('Empty space')
    }
    g.press('Notepad')
    g.press(LABEL.submit)
    expect(g.labels()).not.toContain('Notepad')
    expect(g.labels()).not.toContain('Close the notepad')
  })
})

/** What the round asks the player to use, and only the scene says (HS-20a). */
const NEEDED: readonly (readonly [stall: string, level: Level, words: readonly string[]])[] = [
  ...([1, 2, 3] as const).map((level) => {
    const r = VINES.pool(level).find((q) => q.id === VINES.fixed[level])
    const photos = r && 'photos' in r ? r.photos : []
    return [
      'vine-wall',
      level,
      photos.flatMap(({ cm, day }) => [String(cm), `day ${String(day)}`]),
    ] as const
  }),
  ['vine-wall', 4, ['A/A to B', 'B/A to B', 'C/C to D', 'D/D to E', 'E/D to E']],
  ...(() => {
    const night = NIGHTS.pool(3).find((q) => q.id === NIGHTS.fixed[3])
    return [['culture-room', 3, (night?.yesterday?.readings ?? []).map(String)] as const]
  })(),
  ...(() => {
    const r = OFFERS.pool(4).find((q) => q.id === OFFERS.fixed[4])
    return r?.kind === 'offers' ? [['savings-office', 4, ['every month']] as const] : []
  })(),
]
const THIN = ['360 by 640', '667 by 375 with a notch']
describe('what only the scene says can be read beside an open tool (HS-20a)', () => {
  it('there is something to look for in each', () => {
    expect(NEEDED).toHaveLength(6)
    for (const [stall, , words] of NEEDED) expect(words.length, stall).toBeGreaterThan(0)
  })
  // The lowest phone on its side has no room for it, nor has the smallest one held up.
  for (const [window, safe] of WINDOWS.filter(([[w, h]]) => Math.min(w, h) > 320))
    it(`in ${titled(window, safe)}`, async () => {
      const bad: string[] = []
      for (const [id, level, words] of NEEDED) {
        const stall = SHOPS.find((b) => b.stall === id)
        if (!stall) throw new Error(id)
        // And in these there is none for the curve's squares, which take three rows.
        if (level === 4 && id === 'vine-wall' && THIN.includes(titled(window, safe))) continue
        const g = await shop(stall, level, { window, safe })
        g.press(CALC)
        run(0.3)
        const p = spotOf(g.panel())
        const all = [...seen(g, 'art'), ...seen(g, 'ui')]
        // On the scene, where no card lies over it, or on the card.
        const free = all.filter((it) => !clash(it.spot, p, 0))
        for (const w of words)
          if (
            !w
              .split('/')
              .some((one) =>
                free.some((it) => it.words === one || it.words.startsWith(`${one} cm`)),
              )
          )
            bad.push(`${id} ${String(level)}: ${w}`)
        for (const it of seen(g, 'ui')) if (it.size < 11.9) bad.push(`${it.words} is small`)
        g.game.stop()
      }
      expect(bad).toEqual([])
    })
})

it('HS-20a: at the Culture Room’s level 4 an open tool hides neither flask’s tag, wherever a flask is taken', async () => {
  const stall = SHOPS.find((b) => b.stall === 'culture-room')!
  const bad: string[] = []
  for (const [window, safe] of WINDOWS.filter(([[w, h]]) => Math.min(w, h) > 320)) {
    const g = await shop(stall, 4, { window, safe })
    const tags = (): number => {
      const p = g.labels().includes('Close the calculator') ? spotOf(g.panel()) : [0, 0, 0, 0]
      return [...seen(g, 'art'), ...seen(g, 'ui')].filter(
        (it) => it.words.includes('doubles every') && !clash(it.spot, p as Spot, 0),
      ).length
    }
    const all = tags()
    if (all === 0) bad.push(`${titled(window, safe)}: no tag at all`)
    g.press(CALC)
    run(0.3)
    for (const letter of ['A', 'B'])
      for (let i = 0; i < 9; i++) {
        const node = g.key(new RegExp(`^(Flask )?${letter}\\b`)).node
        node.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
        run(0.4)
        if (tags() < all) bad.push(`${titled(window, safe)}: ${letter} at ${String(i)}`)
      }
    g.game.stop()
  }
  expect(bad).toEqual([])
}, 120_000)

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
    const p = g.panel()
    const node = g.layer?.getElementById('lines')
    const send = (type: string, [x, y]: readonly [number, number]): void => {
      node?.dispatchEvent(
        new PointerEvent(`pointer${type}`, {
          pointerId: 4,
          clientX: p.x + 10 + x,
          clientY: p.y + 60 + y,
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
    const p = g.panel()
    const send = (type: string, x: number, pointerType: string): void => {
      g.layer?.getElementById('lines')?.dispatchEvent(
        new PointerEvent(`pointer${type}`, {
          ...{ pointerId: 4, pointerType, clientX: p.x + x, clientY: p.y + 100, bubbles: true },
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
  it('HS-22: Aa brings the phone’s keyboard back after its own back has put that away', async () => {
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
    expect(g.notes.at(-1)).toBe('{"text":"abcde"}')
    write(g, 'abcd')
    expect(its.value).toBe('abcd')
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
