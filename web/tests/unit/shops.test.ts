// specs/stalls/w04-octus-shops.md: what every one of the seven shops keeps to.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../../src/data/worlds.ts'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { plain } from '../../src/stalls/bakery/logic/copy.ts'
import { shopBuilder } from '../../src/stalls/shop/builder.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import type { Kind } from '../../src/stalls/shop/kind.ts'
import {
  finish,
  freshShop,
  nextPlay,
  readShop,
  visit,
  withWork,
  writeShop,
  type Round,
  type ShopState,
} from '../../src/stalls/shop/state.ts'
import { openShop } from '../../src/stalls/shop/shop.ts'
import { People } from '../../src/places/hearthbake/people.js'
import { PIZZA } from '../../src/stalls/pizza-counter/view.ts'
import * as pizzaWords from '../../src/stalls/pizza-counter/words.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

interface Shop {
  readonly id: string
  readonly kind: Kind<Round>
  readonly words: object
  /** Makes something of the round, by keys alone. */
  play(g: Stand): void
}
const SHOPS: readonly Shop[] = [
  {
    id: 'pizza-counter',
    kind: PIZZA as unknown as Kind<Round>,
    words: pizzaWords,
    play(g) {
      while (g.all(/^Pizza, .* waiting$/).length > 0) {
        g.press(/^Pizza, .* waiting$/)
        g.press(/no pizza yet$/)
      }
    },
  },
]
const HERE = dirname(fileURLToPath(import.meta.url))
const spec = (id: string): string =>
  readFileSync(join(HERE, `../../../specs/stalls/w04-${id}.md`), 'utf8')
/** Every text in a shop's words, whatever it is kept in. */
function texts(x: unknown): string[] {
  if (typeof x === 'string') return [x]
  if (Array.isArray(x)) return x.flatMap(texts)
  return typeof x === 'object' && x !== null ? Object.values(x).flatMap(texts) : []
}

beforeEach(setUp)
afterEach(tidy)

describe('a shop’s state (SH-10 to SH-12, SH-50)', () => {
  const rounds = SHOPS[0]!.kind.rounds
  const play = (s: ShopState, right: boolean, random = seededRandom(1)): ShopState =>
    finish(s, nextPlay(s, rounds, random), right).state

  it('starts with the teaching round, which counts toward nothing', () => {
    const first = nextPlay(freshShop(), rounds, seededRandom(3))
    expect(first).toMatchObject({ level: 1, id: rounds.fixed[1], fixed: true, counts: 'nothing' })
    const { state, again } = finish(freshShop(), first, true)
    expect(state).toMatchObject({ level: 1, climb: 0, stars: 0, met: [1], lastId: first.id })
    expect(again).toMatchObject({ id: first.id, seed: first.seed, fixed: false, counts: 'nothing' })
  })

  it('climbs after three right in a row, meets the new level’s first round, and falls after three misses', () => {
    let s = play(freshShop(), true)
    for (let i = 0; i < 3; i++) s = play(s, true)
    expect(s).toMatchObject({ level: 2, climb: 0 })
    expect(nextPlay(s, rounds, seededRandom(5)).id).toBe(rounds.fixed[2])
    for (let i = 0; i < 3; i++) s = play(s, false)
    expect(s.level).toBe(1)
    expect(nextPlay(s, rounds, seededRandom(5)).fixed).toBe(false)
  })

  it('never draws the same round twice running', () => {
    const random = seededRandom(9)
    let s: ShopState = { ...freshShop(), met: LEVELS }
    for (let i = 0; i < 300; i++) {
      const next = nextPlay(s, rounds, random)
      expect(next.id).not.toBe(s.lastId)
      s = finish(s, next, i % 3 !== 0).state
    }
  })

  it('comes back from its text as it was, and a round that can’t be read is only put away', () => {
    const s = withWork(
      { ...freshShop(), level: 3, met: [1, 2], lastVisitDay: '2027-01-02' },
      nextPlay({ ...freshShop(), level: 3, met: [1, 2] }, rounds, seededRandom(1)),
      { some: ['work'] },
      true,
    )
    expect(readShop(writeShop(s), rounds)).toEqual(s)
    const lost = JSON.stringify({ ...JSON.parse(writeShop(s)), unfinished: { id: 'what' } })
    expect(readShop(lost, rounds)).toEqual({ ...s, unfinished: null })
    for (const text of ['', '{}', '[]', 'null', writeShop(s).replace('"v":1', '"v":2')])
      expect(readShop(text, rounds), text).toBeNull()
    expect(readShop(writeShop(s).replace('"level":3', '"level":9'), rounds)).toBeNull()
  })

  it('puts an unfinished round away on a later day, one level down (SH-08)', () => {
    const s = withWork(
      { ...freshShop(), level: 3, lastVisitDay: '2027-01-02' },
      nextPlay(freshShop(), rounds, seededRandom(1)),
      null,
      false,
    )
    expect(visit(s, '2027-01-02')).toEqual({ state: s, laterDay: false })
    expect(visit(s, '2027-01-03')).toMatchObject({
      laterDay: true,
      state: { level: 2, unfinished: null },
    })
  })

  it('has the Bakery’s builder controls (SH-14)', () => {
    const store = { text: null as string | null, aside: '' }
    const node = shopBuilder({
      read: () => store.text,
      write: (text) => {
        store.text = text
      },
      setAside: (text) => {
        store.aside = text
      },
    })
    node.querySelector<HTMLElement>('[data-testid="builder-level-4"]')!.click()
    expect(readShop(store.text!, rounds)).toMatchObject({ level: 4, met: [1, 2, 3] })
    store.text = 'what'
    node.querySelector<HTMLElement>('[data-testid="builder-level-2"]')!.click()
    expect(store.aside).toBe('what')
  })
})

describe.each(SHOPS)('$id', ({ id, kind, words, play }) => {
  const part = {
    open: (box: HTMLElement, host: Parameters<typeof openShop>[1]) => openShop(box, host, kind),
  }

  it('is a stall of Octus Valley, with a keeper from its cast', () => {
    const town = WORLDS.worlds
      .find((w) => w.world === 4)
      ?.map?.towns.find((t) => t.id === 'hearthbake')
    const stall = town?.stalls.find((s) => s.id === id)
    expect(stall?.name).toBe(kind.name)
    expect(People.CAST[kind.keeper[0]]?.name).toBe(kind.keeper[1])
  })

  it('SH-10: has more than enough rounds at every level, each once, and the first of each among them', () => {
    for (const level of LEVELS) {
      const ids = kind.rounds.pool(level).map((r) => r.id)
      expect(ids.length, `level ${String(level)}`).toBeGreaterThan(8)
      expect(new Set(ids).size).toBe(ids.length)
      expect(ids).toContain(kind.rounds.fixed[level])
      expect(kind.rounds.pool(level)).toBe(kind.rounds.pool(level)) // worked out once
    }
  })

  it('keeps to the words’ rules (BK-63), and to the spec’s own words', () => {
    const all = texts(words)
    expect(all.length).toBeGreaterThan(10)
    for (const s of all) {
      expect(s).not.toMatch(
        /!|\bwrong\b|incorrect|try again|\bround \d|\blevel\b|\bscore\b|\btest\b/i,
      )
      expect(s).not.toMatch(/^\s|\s$/)
    }
    const written = spec(id).replaceAll('’', "'")
    expect(written).toContain(kind.opening.replaceAll('’', "'"))
    expect(kind.opening.split(' ').length).toBeLessThanOrEqual(8)
    for (const page of kind.learn.lessons.flat()) {
      expect(written, page.head).toContain(page.head.replaceAll('’', "'"))
      expect(written, page.text).toContain(page.text.replaceAll('’', "'"))
    }
    const { RESULT } = words as { RESULT: Record<string, string> }
    for (const line of Object.values(RESULT)) {
      expect(written).toContain(line.replaceAll('’', "'"))
      if (line !== RESULT['right']) expect(line).toMatch(/^Not yet/)
    }
  })

  it('SH-20: opens its lessons from the big button, by swipes, keys and buttons, and closes them', () => {
    const g = open(part)
    g.press('Learn how')
    expect(g.bars.at(-1)?.hidden).toBe(true)
    expect(g.game.covered()).toBe(true)
    const [how, more] = kind.learn.lessons as [
      { head: string; text: string }[],
      { head: string; text: string }[],
    ]
    expect(g.said()).toBe(plain(how[0]!))
    g.send('down', [300, 300], 'lesson')
    g.send('up', [100, 310], 'lesson')
    expect(g.said()).toBe(plain(how[1]!))
    g.press('Back')
    expect(g.said()).toBe(plain(how[0]!))
    for (let i = 1; i < how.length; i++) g.press('Next')
    g.press('Learn more')
    for (const [i, page] of more.entries()) {
      expect(g.said()).toBe(plain(page))
      run(0.5)
      expect(g.root.getElementById('lesson')?.innerHTML).not.toMatch(/NaN|undefined/)
      if (i < more.length - 1) g.press('Next')
    }
    g.press('Next') // it says Play
    expect(g.game.covered()).toBe(false)
    g.press('Learn how')
    expect(g.game.back()).toBe(true)
    expect(g.game.back()).toBe(false)
  })

  for (const [shape, window] of Object.entries(WINDOWS))
    it(`plays every level through in a ${shape} window, with room for a finger (SH-31)`, () => {
      for (const level of LEVELS) {
        const g = open(part, { window, kept: kept(level, kind.rounds.fixed[level]) })
        expect(g.key('Submit').node.disabled).toBe(true)
        expect(g.line()).toBe(kind.opening)
        const clear = (): void => {
          for (const b of g.all(/./)) {
            const name = b.node.getAttribute('aria-label') ?? ''
            expect(b.w, name).toBeGreaterThanOrEqual(48)
            expect(b.h, name).toBeGreaterThanOrEqual(48)
            expect(Math.min(b.x, b.y), name).toBeGreaterThanOrEqual(0)
            expect(b.x + b.w, name).toBeLessThanOrEqual(window[0] + 0.1)
            expect(b.y + b.h, name).toBeLessThanOrEqual(window[1] + 0.1)
          }
        }
        clear()
        play(g)
        expect(g.root.getElementById('line')?.style.opacity).toBe('0') // the line has done its work
        clear()
        g.press('Submit')
        expect(g.state()['unfinished']).toBeNull() // SH-04: settled at once
        expect(g.labels()).not.toContain('Next')
        run(12)
        const { RESULT } = words as { RESULT: Record<string, string> }
        expect(Object.values(RESULT)).toContain(g.line())
        expect(g.said()).toContain(g.line())
        for (const layer of ['room', 'art', 'ui'])
          expect(g.root.getElementById(layer)?.innerHTML).not.toMatch(/NaN|undefined/)
        clear()
        g.press('Again')
        expect(g.state()['unfinished']).toMatchObject({ id: kind.rounds.fixed[level] })
        play(g)
        g.press('Submit')
        g.tap([window[0] / 2, window[1] / 2]) // a tap hurries it
        g.press('Next')
        expect(g.key('Submit').node.disabled).toBe(true)
        g.game.stop()
      }
    }, 20_000)

  it('SH-08: comes back to what was made, and to a round that isn’t only what fits today’s build', () => {
    const g = open(part, { kept: kept(1, kind.rounds.fixed[1]) })
    play(g)
    const text = g.wrote.at(-1)!
    g.game.rest()
    const back = open(part, { kept: text })
    expect(back.key('Submit').node.disabled).toBe(false)
    expect(back.work()).toEqual(g.work())
    for (const work of [undefined, 0, 'x', [], {}, [null], { on: [9, 9], cut: [5, 5] }]) {
      const odd = open(part, { kept: kept(2, kind.rounds.fixed[2], { work }) })
      expect(odd.aside).toEqual([])
      expect(odd.line()).toBe(kind.opening)
    }
    const lost = open(part, { kept: 'whatever was there' })
    expect(lost.aside).toEqual(['whatever was there'])
    expect(lost.state()).toMatchObject({ level: 1, unfinished: { fixed: true } })
  })

  it('SH-34: with reduce motion on, plays through all the same', () => {
    const g = open(part, { calm: true, kept: kept(3, kind.rounds.fixed[3]) })
    play(g)
    g.press('Submit')
    run(12)
    g.press('Next')
    expect(g.key('Submit').node.disabled).toBe(true)
  })

  it('SH-01: shows a right first move in the first round ever, until the player makes one', () => {
    const g = open(part)
    run(2)
    const ghost = (on = g): string => on.root.getElementById('ghost')?.innerHTML ?? ''
    expect(ghost()).not.toBe('')
    play(g)
    run(0.1)
    expect(ghost()).toBe('')
    // Not when they come back to it either.
    const back = open(part, { kept: g.wrote.at(-1)! })
    run(2)
    expect(ghost(back)).toBe('')
    expect(back.root.getElementById('line')?.style.opacity).toBe('0')
    const later = open(part, { kept: kept(1, kind.rounds.fixed[1]) })
    run(2)
    expect(ghost(later)).toBe('')
    // With reduce motion on it is a still arrow.
    const still = open(part, { calm: true })
    run(2)
    expect(ghost(still)).toMatch(/^<path/)
  })

  it('TS-34: nothing under an open lesson can be reached, and closing it gives the round back', () => {
    const g = open(part)
    g.key('Learn how').node.focus()
    g.press('Learn how')
    expect(g.labels().sort()).toEqual(['Close the lesson', 'Next'])
    expect(g.root.activeElement).toBe(g.key('Next').node)
    g.press('Close the lesson')
    expect(g.root.activeElement).toBe(g.key('Learn how').node)
    expect(g.labels().length).toBeGreaterThan(3)
  })

  it('SH-33: the keyboard goes on from Submit to Next, and from Next to the new round', () => {
    const g = open(part)
    play(g)
    g.key('Submit').node.focus()
    g.press('Submit')
    run(12)
    expect(g.root.activeElement).toBe(g.key('Next').node)
    g.press('Next')
    const at = g.root.activeElement as HTMLButtonElement
    expect(at.disabled).toBe(false)
    expect(['Submit', 'Learn how']).not.toContain(at.getAttribute('aria-label'))
  })

  it('SH-07, BK-141: on a later day both buttons start its first round', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 0, 1, 20) })
    const g = open(part, {
      kept: kept(3, kind.rounds.fixed[3], {}, { lastVisitDay: '2027-01-01' }),
    })
    play(g)
    g.press('Submit')
    run(12)
    vi.setSystemTime(new Date(2027, 0, 2, 9))
    g.game.front()
    g.press('Again')
    expect(g.state()).toMatchObject({
      level: 2,
      lastVisitDay: '2027-01-02',
      unfinished: { level: 2 },
    })
    vi.useRealTimers()
  })

  it('SH-30: what the keeper says never lies under the buttons', () => {
    for (const window of [...Object.values(WINDOWS), [320, 568], [360, 640], [600, 500]] as const) {
      const g = open(part, { window })
      const box = g.root.querySelector('#line rect')!
      const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((a) => Number(box.getAttribute(a)))
      const submit = g.key('Submit')
      const clear = x! + w! <= submit.x || y! + h! <= submit.y + 0.5 || x! >= submit.x + submit.w
      expect(clear, String(window)).toBe(true)
      g.game.stop()
    }
  })
})
