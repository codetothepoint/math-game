// "For real?" (specs/towns-and-stalls.md TS-57, specs/stalls/w09-culture-room.md CR-61): a page about the real world over a
// shop, opened from a button of its own, and what of it can be read in any window.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import * as part from '../../src/stalls/culture-room/open.ts'
import { SKIN } from '../../src/stalls/culture-room/skin.ts'
import { CULTURE } from '../../src/stalls/culture-room/view.ts'
import { spoken } from '../../src/stalls/shop/board.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { LABEL, LESSON_LABEL } from '../../src/stalls/shop/shop.ts'
import { ART, storyPage, told } from '../../src/stalls/shop/story.ts'
import { ALL, first, NONE } from '../culture-stand.ts'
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
    expect(g.labels()).toEqual([LESSON_LABEL.close])
    expect(g.root.activeElement).toBe(g.key(LESSON_LABEL.close).node)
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
        g.press(LESSON_LABEL.close)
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
      g.press(LESSON_LABEL.close)
      run(1)
      expect(g.work()).toEqual(work)
      expect(g.root.getElementById('art')?.innerHTML).toBe(art)
      expect(g.line()).toBe(line)
      expect(g.key('Submit').node.disabled).toBe(false)
      g.game.stop()
    }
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
      g.press(LESSON_LABEL.close)
      expect(g.line()).toBe(said)
      expect(g.labels()).toContain('Next')
      g.game.stop()
    }
  })

  it('and the lesson keep to themselves: each opens only what it says', () => {
    const g = opened()
    g.press(LESSON_LABEL.close)
    g.press('Learn how')
    expect(g.said()).not.toBe(told(STORY))
    expect(g.labels().sort()).toEqual([LESSON_LABEL.close, LESSON_LABEL.turn].sort())
    g.press(LESSON_LABEL.close)
    g.press(LABEL.forReal)
    expect(g.said()).toBe(told(STORY))
    expect(g.labels()).toEqual([LESSON_LABEL.close])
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
      const key = g.key(LESSON_LABEL.close)
      expect(Math.min(key.w, key.h)).toBeGreaterThanOrEqual(48)
      const all = inkOf(page)
      // Every word of it is there.
      const words = all.map((t) => t.words).join(' ')
      for (const t of [STORY.title, ...STORY.panels.flatMap((p) => [p.head, p.text])])
        for (const word of t.split(' ')) if (!words.includes(word)) bad.push(`${word} is not there`)
      expect(all.filter((t) => t.on).map((t) => t.words)).toEqual(['820', '800'])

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
      expect(pictures).toHaveLength(3)
      const parts: [string, Spot][] = [
        ...all.map((t): [string, Spot] => {
          const [x, y, w, h] = t.spot
          return [
            t.words,
            t.on?.spot ?? [x, y, w, h + (/[gjpqy,]/.test(t.words) ? t.size * 0.2 : 0)],
          ]
        }),
        ...pictures.map((p, i): [string, Spot] => [`picture ${String(i + 1)}`, p]),
        ['the cross', [close.x + 7, close.y + 7, close.w - 14, close.h - 14]],
      ]
      parts.forEach(([name, a], i) => {
        const off = over(a, card)
        if (off > -2)
          bad.push(`${name} is at the edge of the page or over it by ${(off + 2).toFixed(1)}`)
        for (const [other, b] of parts.slice(i + 1))
          if (clash(a, b)) bad.push(`${name} on ${other}`)
      })
      for (const t of all) if (t.size < 13.99) bad.push(`${t.words} only ${t.size.toFixed(1)} high`)
      // A picture that is too small shows nothing.
      for (const [i, p] of pictures.entries())
        if (p[2] < 72) bad.push(`picture ${String(i + 1)} only ${p[2].toFixed(0)} wide`)
      expect([...new Set(bad)]).toEqual([])
    })
})
