// "For real?" (specs/towns-and-stalls.md TS-57, specs/stalls/w09-culture-room.md CR-61): a page about the real world over a
// shop, opened from a button of its own, and what of it can be read in any window.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { FABRIC } from '../../src/stalls/fabric-shop/view.ts'
import { BINS } from '../../src/stalls/bulk-bins/view.ts'
import * as part from '../../src/stalls/culture-room/open.ts'
import { SKIN } from '../../src/stalls/culture-room/skin.ts'
import { CULTURE } from '../../src/stalls/culture-room/view.ts'
import { spoken } from '../../src/stalls/shop/board.ts'
import { footOf } from '../../src/stalls/culture-room/words.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import type { Place, Rect } from '../../src/stalls/shop/kind.ts'
import { CLOSE, LABEL, LESSON_LABEL, openShop } from '../../src/stalls/shop/shop.ts'
import { ART, LOOK as PLAIN, storyPage, told } from '../../src/stalls/shop/story.ts'
import type { StallModule } from '../../src/stalls/types.ts'
import { ALL, first, NONE, roundWith, SIDE, UP } from '../culture-stand.ts'
import { inkOf, kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUp)
afterEach(tidy)

const STORY = CULTURE.story
const LOOK = SKIN.story
if (!STORY || !LOOK) throw new Error('no story')
const FLASK = /when it starts$/
const FRAME: readonly string[] = Object.values(LABEL)
const lesson = (g: Stand): Element | null => g.root.getElementById('lesson')
const closed = (g: Stand): void => {
  expect(g.game.covered()).toBe(false)
  expect(lesson(g)?.childNodes).toHaveLength(0)
  expect(g.bars.at(-1)?.hidden).toBe(false)
  expect(g.root.activeElement).toBe(g.key(LABEL.forReal).node)
  expect(g.labels()).toContain('Submit')
}
const opened = (more: object = {}): Stand => {
  const g = open(part, more)
  g.key(LABEL.forReal).node.focus()
  g.press(LABEL.forReal)
  return g
}

describe('TS-57, CR-61: the page about the real world', () => {
  it('opens over everything, and is said aloud from its title to the numbers', () => {
    const g = opened()
    expect(g.game.covered()).toBe(true)
    expect(g.bars.at(-1)?.hidden).toBe(true)
    // Nothing beneath it can be reached.
    expect(g.labels()).toEqual([CLOSE])
    expect(g.root.activeElement).toBe(g.key(CLOSE).node)
    expect(g.said()).toBe(told(STORY))
    expect(told(STORY).startsWith(STORY.title)).toBe(true)
    expect(told(STORY).endsWith(spoken(STORY.foot))).toBe(true)
    for (const p of STORY.panels) expect(told(STORY)).toContain(`${p.head}. ${p.text}`)
    expect(lesson(g)?.innerHTML).not.toMatch(/NaN|undefined|Infinity/)
  })

  it('closes by its cross, by a tap on that, by one beside the page and by a step back, and gives the focus back', () => {
    const { tablet: window } = WINDOWS
    const { card, close } = storyPage(STORY, { W: window[0], H: window[1], safe: NONE }, LOOK)
    const tap = (g: Stand, [x, y]: readonly [number, number]): void => {
      g.send('down', [x, y], 'lesson')
      g.send('up', [x, y], 'lesson')
      run(0.04)
    }
    const ways: Readonly<Record<string, (g: Stand) => void>> = {
      'the key': (g) => {
        g.press(CLOSE)
      },
      'the cross': (g) => {
        tap(g, [close.x + close.w / 2, close.y + close.h / 2])
      },
      'beside it': (g) => {
        tap(g, [card.x - 12, card.y + card.h / 2])
      },
      'under it': (g) => {
        tap(g, [card.x + card.w / 2, card.y + card.h + 12])
      },
      // Escape and the browser's back both ask this (web/src/game/stall-frame.ts).
      'a step back': (g) => {
        expect(g.game.back()).toBe(true)
        expect(g.game.back()).toBe(false)
      },
    }
    for (const way of Object.values(ways)) {
      const g = opened({ window })
      way(g)
      closed(g)
      // And it can be opened again.
      g.press(LABEL.forReal)
      expect(g.game.covered()).toBe(true)
      g.game.stop()
    }
    // A tap on the page itself leaves it open, and so does a finger that slides off it.
    const g = opened({ window })
    tap(g, [card.x + card.w / 2, card.y + card.h / 2])
    g.send('down', [card.x + 40, card.y + 90], 'lesson')
    g.send('up', [card.x - 12, card.y + 90], 'lesson')
    expect(g.game.covered()).toBe(true)
  })

  it('leaves the round as it was, and the round waits under it', () => {
    for (const level of LEVELS) {
      const g = open(part, { kept: kept(level, first(level).id) })
      const flask = g.all(FLASK)[0] ?? g.key(/how much/)
      flask.node.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: first(level).ladder ? 'ArrowDown' : 'ArrowRight',
          bubbles: true,
        }),
      )
      run(1)
      const [work, art, line] = [g.work(), g.root.getElementById('art')?.innerHTML, g.line()]
      const wrote = g.wrote.length
      g.press(LABEL.forReal)
      run(3)
      // A finger or a key does nothing to what is under it.
      g.send('down', [200, 400], 'lesson')
      g.send('up', [120, 400], 'lesson')
      run(0.1)
      expect(g.wrote).toHaveLength(wrote)
      g.press(CLOSE)
      run(1)
      expect(g.work()).toEqual(work)
      expect(g.root.getElementById('art')?.innerHTML).toBe(art)
      expect(g.line()).toBe(line)
      expect(g.key('Submit').node.disabled).toBe(false)
      g.game.stop()
    }
  })

  it('holds what was on its way when it opened, until it closes', () => {
    const g = open(part)
    const art = (): string => g.root.getElementById('art')?.innerHTML ?? ''
    const was = art()
    g.key(FLASK).node.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    )
    run(0.04)
    const going = art()
    expect(going).not.toBe(was)
    g.press(LABEL.forReal)
    run(2)
    expect(art()).toBe(going)
    g.press(CLOSE)
    run(2)
    expect(art()).not.toBe(going)
  })

  it('goes with its round, when that is put away on a later day', () => {
    const g = open(part, { kept: kept(1, roundWith(1, (n) => n.need !== 800).id) })
    g.key(LABEL.forReal).node.focus()
    g.press(LABEL.forReal)
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2999-01-03T12:00:00') })
    g.game.front()
    vi.useRealTimers()
    run(0.1)
    closed(g)
  })

  it('ends with what this round needs, and with 800 as he has it', () => {
    const seen = new Set<string>()
    for (const level of LEVELS)
      for (const n of [first(level), roundWith(level, (n) => n.need !== 800)]) {
        const g = open(part, { kept: kept(level, n.id) })
        g.press(LABEL.forReal)
        const end = spoken(footOf(n))
        seen.add(end)
        expect(g.said()).toBe(told({ ...STORY, foot: footOf(n) }))
        expect(
          inkOf(lesson(g) ?? document.body)
            .filter((t) => t.on)
            .map((t) => t.words),
        ).toEqual(['820', n.need.toLocaleString('en-US')])
        g.game.stop()
      }
    expect([...seen].filter((s) => s === spoken(STORY.foot))).toHaveLength(1)
    expect(seen.size).toBeGreaterThan(2)
    for (const s of seen)
      expect(s).toMatch(
        /^They grew about 820 million cells in each mL\. (That is why you need about 800|This time you need [\d,]+)\.$/,
      )
  })

  it('has no button while the night runs, and has it again with the result', () => {
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window })
      const drawn = (): boolean =>
        [...(g.root.getElementById('ui')?.querySelectorAll('text') ?? [])].some(
          (t) => t.textContent === LABEL.forReal,
        )
      expect([g.labels().includes(LABEL.forReal), drawn()]).toEqual([true, true])
      g.press('Submit')
      expect([g.labels().includes(LABEL.forReal), drawn()]).toEqual([false, false])
      run(12)
      expect([g.labels().includes(LABEL.forReal), drawn()]).toEqual([true, true])
      const said = g.line()
      g.press(LABEL.forReal)
      expect(g.said()).toBe(told(STORY))
      g.press(CLOSE)
      expect(g.line()).toBe(said)
      expect(g.labels()).toContain('Next')
      g.game.stop()
    }
  })

  it('and the lesson keep to themselves: each opens only what it says', () => {
    const g = opened()
    g.press(CLOSE)
    g.press('Learn how')
    expect(g.said()).not.toBe(told(STORY))
    expect(g.labels().sort()).toEqual([LESSON_LABEL.close, LESSON_LABEL.turn].sort())
    g.press(LESSON_LABEL.close)
    g.press(LABEL.forReal)
    expect(g.said()).toBe(told(STORY))
    expect(g.labels()).toEqual([CLOSE])
  })
})

type Spot = readonly [x: number, y: number, w: number, h: number]
/** What only meets, to the tenth that things are drawn to, doesn't clash. */
const clash = (a: Spot, b: Spot, gap = -0.2): boolean =>
  a[0] < b[0] + b[2] + gap &&
  b[0] < a[0] + a[2] + gap &&
  a[1] < b[1] + b[3] + gap &&
  b[1] < a[1] + a[3] + gap
const over = ([x, y, w, h]: Spot, r: Rect): number =>
  Math.max(r.x - x, r.y - y, x + w - r.x - r.w, y + h - r.y - r.h)

/** What of the page can't be read or seen: `least` pictures, or in the lowest windows none. */
function faultsOf(page: Element, card: Rect, close: Rect, least: number): string[] {
  const bad: string[] = []
  // The pictures, whole, each beside or over its own words.
  const down = Number(/translate\(0 ([-\d.]+)\)/.exec(page.innerHTML)?.[1])
  const pictures = [...page.querySelectorAll('g[transform*="scale"]')]
    .filter((p) => p.querySelector('g[clip-path^="url(#real"]'))
    .map((p): Spot => {
      const [x = 0, y = 0, k = 0] = [
        ...(p.getAttribute('transform') ?? '').matchAll(/[\d.]+/g),
      ].map(Number)
      return [x, y + down, ART[0] * k, ART[1] * k]
    })
  if (pictures.length < least) bad.push(`only ${String(pictures.length)} pictures`)
  const all = inkOf(page)
  const parts: [string, Spot][] = [
    ...all.map((t): [string, Spot] => {
      const [x, y, w, h] = t.spot
      return [t.words, t.on?.spot ?? [x, y, w, h + (/[gjpqy,]/.test(t.words) ? t.size * 0.2 : 0)]]
    }),
    ...pictures.map((p, i): [string, Spot] => [`picture ${String(i + 1)}`, p]),
    ['the cross', [close.x + 7, close.y + 7, close.w - 14, close.h - 14]],
  ]
  parts.forEach(([name, a], i) => {
    const off = over(a, card)
    if (off > -2)
      bad.push(`${name} is at the edge of the page or over it by ${(off + 2).toFixed(1)}`)
    for (const [other, b] of parts.slice(i + 1)) if (clash(a, b)) bad.push(`${name} on ${other}`)
  })
  for (const t of all) if (t.size < 13.99) bad.push(`${t.words} only ${t.size.toFixed(1)} high`)
  // A picture that is too small shows nothing.
  for (const [i, p] of pictures.entries())
    if (p[2] < 72) bad.push(`picture ${String(i + 1)} only ${p[2].toFixed(0)} wide`)
  return bad
}

describe('CR-61, CR-57: in every window', () => {
  for (const window of ALL)
    it(`${window.join(' by ')} there is room to press it, and all of the page can be read`, () => {
      const bad: string[] = []
      const g = open(part, { window })
      // The button, as a finger has it: under no other, and off none of the window.
      for (const level of LEVELS) {
        const g1 = open(part, { window, kept: kept(level, first(level).id) })
        const look = (when: string): void => {
          const px = (b: { x: number; y: number; w: number; h: number }): Spot => [
            b.x,
            b.y,
            b.w,
            b.h,
          ]
          const real = px(g1.key(LABEL.forReal))
          if (real[2] < 48 || real[3] < 48)
            bad.push(`the button is only ${real.slice(2).join(' by ')} ${when}`)
          if (over(real, { x: 0, y: 0, w: window[0], h: window[1] }) > 0)
            bad.push(`the button is off the window ${when}`)
          for (const b of g1.all(/./)) {
            const name = b.node.getAttribute('aria-label') ?? ''
            if (name !== LABEL.forReal && clash(real, px(b)))
              bad.push(`the button on ${name} ${when}`)
          }
          // Nor is it under the way back or the menu (game.css).
          for (const x of [4, window[0] - 58])
            if (clash(real, [x, 0, 54, 56])) bad.push(`the button under the top bar ${when}`)
        }
        look(`at level ${String(level)}`)
        g1.press('Submit')
        run(0.7)
        g1.tap([window[0] / 2, window[1] / 2])
        run(0.1)
        look(`after level ${String(level)}`)
        g1.game.stop()
      }

      g.press(LABEL.forReal)
      const page = lesson(g)
      if (!page) throw new Error('no page')
      const [W, H] = window
      const { card, close } = storyPage(STORY, { W, H, safe: NONE }, LOOK)
      if (over([card.x, card.y, card.w, card.h], { x: 0, y: 0, w: W, h: H }) > -6)
        bad.push('the page is not in the window')
      const key = g.key(CLOSE)
      expect(Math.min(key.w, key.h)).toBeGreaterThanOrEqual(48)
      const all = inkOf(page)
      // Every word of it is there.
      const words = all.map((t) => t.words).join(' ')
      for (const t of [STORY.title, ...STORY.panels.flatMap((p) => [p.head, p.text])])
        for (const word of t.split(' ')) if (!words.includes(word)) bad.push(`${word} is not there`)
      expect(all.filter((t) => t.on).map((t) => t.words)).toEqual(['820', '800'])

      bad.push(...faultsOf(page, card, close, 3))
      expect([...new Set(bad)]).toEqual([])
    })
})

describe('TS-57: beside a notch, and in the lowest windows', () => {
  for (const [W, H, safe] of [
    [568, 320, SIDE],
    [568, 320, NONE],
    [667, 375, SIDE],
    [740, 300, SIDE],
    [844, 390, SIDE],
    [932, 430, SIDE],
    [640, 280, NONE],
    [320, 568, UP],
    [375, 667, UP],
    [390, 844, UP],
  ] as const)
    it(`${String(W)} by ${String(H)}, ${safe === NONE ? 'all of it' : 'less its edges'}: every word is there`, () => {
      for (const n of [first(1), roundWith(5, (n) => n.need !== 800)]) {
        const story = { ...STORY, foot: footOf(n) }
        const { svg, card, close } = storyPage(story, { W, H, safe }, LOOK)
        expect(svg).not.toMatch(/NaN|undefined|Infinity/)
        const page = document.createElementNS('http://www.w3.org/2000/svg', 'g')
        page.innerHTML = svg
        const bad = faultsOf(page, card, close, 0)
        const room = {
          x: safe.left,
          y: safe.top,
          w: W - safe.left - safe.right,
          h: H - safe.top - safe.bottom,
        }
        if (over([card.x, card.y, card.w, card.h], room) > 0) bad.push('the page is off the window')
        const words = inkOf(page)
          .map((t) => t.words)
          .join(' ')
        for (const t of [story.title, ...story.panels.flatMap((p) => [p.head, p.text])])
          for (const word of t.split(' '))
            if (!words.includes(word)) bad.push(`${word} is not there`)
        expect([...new Set(bad)]).toEqual([])
      }
    })
})

describe('TS-57: in a shop that has only the words for it', () => {
  it('or has a place of its own and no room in it for the button, which it is told of', () => {
    const { place } = CULTURE
    if (!place) throw new Error('no place')
    const without = (...of: Parameters<typeof place>): Place => {
      const { forReal, ...rest } = place(...of)
      expect(forReal).toBeDefined()
      return rest
    }
    expect(() =>
      open({ open: (box, host) => openShop(box, host, { ...CULTURE, place: without }) }),
    ).toThrow('Place.forReal')
  })
  // The Bulk Bins, as if they had a page: no colors of their own for it, and no place for the button.
  const plain: StallModule = {
    open: (box, host) => openShop(box, host, { ...BINS, story: STORY }),
  }
  it('has the button beside Learn how, in every window, and opens in Tessera’s colors', () => {
    for (const window of [...ALL, [320, 568] as const]) {
      const g = open(plain, { window })
      const real = g.key(LABEL.forReal)
      const bad: string[] = []
      if (real.w < 48 || real.h < 48) bad.push('too small')
      if (over([real.x, real.y, real.w, real.h], { x: 58, y: 0, w: window[0] - 116, h: 58 }) > 0)
        bad.push('under the top bar’s own')
      for (const b of g.all(/./))
        if (b.node !== real.node && clash([real.x, real.y, real.w, real.h], [b.x, b.y, b.w, b.h]))
          bad.push(`on ${b.node.getAttribute('aria-label') ?? ''}`)
      if (!inkOf(g.root.getElementById('ui') ?? document.body).some((t) => t.words === 'For real?'))
        bad.push('not drawn')
      expect(bad, window.join(' by ')).toEqual([])
      g.press(LABEL.forReal)
      expect(g.said()).toBe(told(STORY))
      expect(lesson(g)?.innerHTML).toContain(PLAIN.paper)
      g.game.stop()
    }
  })
  it('is none of the shop’s own keys: the keyboard starts on the first of those', () => {
    // The Fabric Shop makes its keys when a round begins, after the frame's own.
    const fabric = (more: object): StallModule => ({
      open: (box, host) => openShop(box, host, { ...FABRIC, ...more }),
    })
    const at = [fabric({ story: STORY }), fabric({})].map((shop) => {
      const g = open(shop)
      g.key(LABEL.learnHow).node.focus()
      for (let i = 0; i < 9 && g.key('Submit').node.disabled; i++) {
        g.all(/^Sew on/)
          .find((b) => !b.node.disabled)
          ?.node.click()
        run(1)
      }
      expect(g.key('Submit').node.disabled).toBe(false)
      g.key('Submit').node.focus()
      g.press('Submit')
      run(12)
      // Missed or not, the round after is begun from the keyboard.
      const on = g.key(/^(Next|Again)$/)
      on.node.focus()
      on.node.click()
      run(0.2)
      return g.root.activeElement?.getAttribute('aria-label') ?? ''
    })
    expect(at[0]).toBeTruthy()
    for (const name of at) expect(FRAME).not.toContain(name)
  })
})
