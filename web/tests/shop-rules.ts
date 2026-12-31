// What every shop keeps to (specs/stalls/w04-octus-shops.md, specs/stalls/w04-port-shops.md). Each shop's own test runs these on it.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it, vi } from 'vitest'
import { WORLDS } from '../src/data/worlds.ts'
import { People } from '../src/places/hearthbake/people.js'
import { CAST as WHEEL } from '../src/places/cogsworth/cast.js'
import { CAST as FAIR } from '../src/places/fairgrounds/cast.js'
import { CAST as PORT } from '../src/places/port-ledger/cast.js'
import { plain } from '../src/stalls/bakery/logic/copy.ts'
import { spoken, type Bit } from '../src/stalls/shop/board.ts'
import { LEVELS, type Level } from '../src/stalls/shop/climb.ts'
import type { Kind } from '../src/stalls/shop/kind.ts'
import { LABEL, openShop } from '../src/stalls/shop/shop.ts'
import type { Round } from '../src/stalls/shop/state.ts'
import { kept, open, run, underLine, WINDOWS, type Stand } from './shop-stand.ts'

const HERE = dirname(fileURLToPath(import.meta.url))
const spec = (id: string, world: number): string =>
  readFileSync(join(HERE, `../../specs/stalls/w${String(world).padStart(2, '0')}-${id}.md`), 'utf8')
/** Every text in a shop's words, whatever it is kept in. */
function texts(x: unknown): string[] {
  if (typeof x === 'string') return [x]
  // A row of words with numbers on chips among them is one text.
  if (Array.isArray(x))
    return x.some((b) => typeof b === 'object' && b !== null && 'chip' in b)
      ? [spoken(x as Bit[])]
      : x.flatMap(texts)
  return typeof x === 'object' && x !== null ? Object.values(x).flatMap(texts) : []
}

const exactly = (s = ''): RegExp => new RegExp(`^${s.replace(/[.?]/g, '\\$&')}$`)

export function keepsTheRules<R extends Round>(
  id: string,
  shop: Kind<R>,
  words: object,
  /** Makes something of the round, by keys alone. */
  play: (g: Stand) => void,
  {
    world = 4,
    cast = null,
    live = false,
    openings = {},
    board = false,
    wordy = 8,
    arrow = false,
    called = {},
    says = null,
    owned = [],
    goalAlone = [],
  }: {
    readonly world?: number
    /** Its town's cast, where the town isn't one of Tessera's. */
    readonly cast?: object | null
    /** Submit is live from the start, where the work always stands somewhere (CR-05). */
    readonly live?: boolean
    /** The opening line of a level that has its own. */
    readonly openings?: Readonly<Record<number, string>>
    /** The goal is on a board with what the keeper says under it, under the goal itself (CR-45). */
    readonly board?: boolean
    /** How many words the opening line may have, where it is the job itself, in a sentence or two (TE-20), or the owner has played it so (GL-01). */
    readonly wordy?: number
    /** The shop draws the arrow of the first move itself, so the still hand has none (TE-20). */
    readonly arrow?: boolean
    /** What the big buttons are called in a shop with words of its own for them (SH-36). */
    readonly called?: Partial<Record<'submit' | 'next' | 'again', RegExp>>
    /** A shop whose result has the round's own numbers in it has no fixed lines: what they all look like (GL-10). */
    readonly says?: RegExp | null
    /** Words the owner played and chose himself, whatever BK-63 says of them (GL-06). */
    readonly owned?: readonly string[]
    /** The levels whose goal has the whole of its card in a small upright window, so that what to do isn't there (GL-40). */
    readonly goalAlone?: readonly Level[]
  } = {},
): void {
  const kind = shop as unknown as Kind<Round>
  const send = called.submit ?? 'Submit'
  const next = called.next ?? /^Next$/
  const again = called.again ?? 'Again'
  /** SH-01: once the player has started the line is still there, and covers nothing that is read or pressed. */
  const started = (g: Stand, line: string): void => {
    expect(g.root.getElementById('line')?.style.opacity).toBe('1')
    expect(g.line()).toBe(line)
    if (!board) expect(underLine(g)).toEqual([])
    expect(g.goal() !== '').toBe(board)
  }
  describe(`${id}, as every shop`, () => {
    const part = {
      open: (box: HTMLElement, host: Parameters<typeof openShop>[1]) => openShop(box, host, kind),
    }

    const town = WORLDS.worlds
      .find((w) => w.world === world)
      ?.map?.towns.find((t) => t.stalls.some((s) => s.id === id))?.id

    it('is a stall of its town, with a keeper from the town’s cast', () => {
      const stall = WORLDS.worlds
        .find((w) => w.world === world)
        ?.map?.towns.find((t) => t.id === town)
        ?.stalls.find((s) => s.id === id)
      expect(stall?.name).toBe(kind.name)
      const all =
        {
          hearthbake: People.CAST,
          'port-ledger': PORT,
          cogsworth: WHEEL,
          fairgrounds: FAIR,
        }[town ?? ''] ?? cast
      expect(kind.cast ?? People.CAST).toBe(all)
      expect((all as Record<string, { name: string }> | null)?.[kind.keeper[0]]?.name).toBe(
        kind.keeper[1],
      )
    })

    it('SH-10: has more than enough rounds at every level, each once, and the first of each among them', () => {
      for (const level of LEVELS) {
        const ids = kind.rounds.pool(level).map((r) => r.id)
        expect(ids.length, `level ${String(level)}`).toBeGreaterThan(6)
        expect(new Set(ids).size).toBe(ids.length)
        expect(ids).toContain(kind.rounds.fixed[level])
        expect(kind.rounds.pool(level)).toBe(kind.rounds.pool(level)) // worked out once
      }
    })

    it('keeps to the words’ rules (BK-63), and to the spec’s own words', () => {
      const all = texts(words).filter((s) => !owned.includes(s))
      expect(all.length).toBeGreaterThan(10)
      for (const s of all) {
        expect(s).not.toMatch(
          /!|\bwrong\b|incorrect|try again|\bround \d|\blevel\b|\bscore\b|\btest\b/i,
        )
        expect(s).not.toMatch(/^\s|\s$/)
      }
      const written = spec(id, world).replaceAll('’', "'")
      expect(written).toContain(kind.opening.replaceAll('’', "'"))
      expect(kind.opening.split(' ').length).toBeLessThanOrEqual(wordy)
      for (const page of kind.learn.lessons.flat()) {
        expect(written, page.head).toContain(page.head.replaceAll('’', "'"))
        expect(written, page.text).toContain(page.text.replaceAll('’', "'"))
      }
      if (kind.story)
        for (const line of texts([
          kind.story.title,
          kind.story.panels.map((p) => [p.head, p.text]),
          kind.story.foot,
        ]))
          expect(written, 'the real world').toContain(line.replaceAll('’', "'"))
      const { RESULT = {} } = words as { RESULT?: Record<string, string> }
      if (!says) expect(Object.keys(RESULT)).not.toEqual([])
      for (const line of Object.values(RESULT)) {
        expect(written).toContain(line.replaceAll('’', "'"))
        // PT-02: in Port Myriad and Evenwheel a right one says so too. A shop may have more than one line for it.
        if (!line.startsWith('Not yet'))
          expect(line, 'right').toMatch(
            town !== 'hearthbake' || world !== 4 ? /^Yes\. / : exactly(RESULT['right']),
          )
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
          expect(g.key(send).node.disabled).toBe(!live)
          // The shop's opening line, or this round's own: the spec has it, and it is short.
          if (shape === 'small' && goalAlone.includes(level)) expect(g.line()).toBe('')
          else
            expect(spec(id, world).replaceAll('’', "'")).toContain(
              `"${g.line().replaceAll('’', "'")}"`,
            )
          expect(g.line().split(' ').length).toBeLessThanOrEqual(wordy)
          if (level === 1) expect(g.line()).toBe(kind.opening)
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
          const asked = g.line()
          play(g)
          started(g, asked)
          clear()
          g.press(send)
          expect(g.state()['unfinished']).toBeNull() // SH-04: settled at once
          expect(g.labels().some((l) => next.test(l))).toBe(false)
          run(12)
          const { RESULT } = words as { RESULT?: Record<string, string> }
          if (says) expect(g.line()).toMatch(says)
          else expect(Object.values(RESULT ?? {})).toContain(g.line())
          expect(g.said()).toContain(g.line())
          expect(g.goal()).toBe('') // on a board the result has the place of both
          for (const layer of ['room', 'art', 'board', 'ui'])
            expect(g.root.getElementById(layer)?.innerHTML).not.toMatch(/NaN|undefined/)
          clear()
          g.press(again)
          expect(g.state()['unfinished']).toMatchObject({ id: kind.rounds.fixed[level] })
          play(g)
          run(0.7) // so that it is no second tap (SH-04)
          g.press(send)
          run(0.7)
          g.tap([window[0] / 2, window[1] / 2]) // a tap hurries it
          g.press(next)
          expect(g.key(send).node.disabled).toBe(!live)
          g.game.stop()
        }
      }, 20_000)

    it('SH-08: comes back to what was made, and to a round that isn’t only what fits today’s build', () => {
      const g = open(part, { kept: kept(1, kind.rounds.fixed[1]) })
      play(g)
      const text = g.wrote.at(-1)!
      g.game.rest()
      const back = open(part, { kept: text })
      expect(back.key(send).node.disabled).toBe(false)
      expect(back.work()).toEqual(g.work())
      for (const work of [undefined, 0, 'x', [], {}, [null], { on: [9, 9], cut: [5, 5] }]) {
        const odd = open(part, { kept: kept(2, kind.rounds.fixed[2], { work }) })
        expect(odd.aside).toEqual([])
        expect(odd.line()).toBe(openings[2] ?? kind.opening)
      }
      const lost = open(part, { kept: 'whatever was there' })
      expect(lost.aside).toEqual(['whatever was there'])
      expect(lost.state()).toMatchObject({ level: 1, unfinished: { fixed: true } })
    })

    it('SH-34: with reduce motion on, plays through all the same', () => {
      const g = open(part, { calm: true, kept: kept(3, kind.rounds.fixed[3]) })
      play(g)
      g.press(send)
      run(12)
      g.press(next)
      expect(g.key(send).node.disabled).toBe(!live)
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
      started(back, kind.opening)
      const later = open(part, { kept: kept(1, kind.rounds.fixed[1]) })
      run(2)
      expect(ghost(later)).toBe('')
      // With reduce motion on it is a still arrow, or a still hand beside the shop's own.
      const still = open(part, { calm: true })
      run(2)
      expect(ghost(still)).toMatch(arrow ? /^<g/ : /^<path/)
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

    it('TS-57: has the button to the real world where it has a page on that, and only there', () => {
      for (const window of Object.values(WINDOWS)) {
        const g = open(part, { window })
        expect(g.labels().includes(LABEL.forReal)).toBe(kind.story !== undefined)
        g.game.stop()
      }
    })

    it('SH-33: the keyboard goes on from Submit to Next, and from Next to the new round', () => {
      const g = open(part)
      play(g)
      g.key(send).node.focus()
      g.press(send)
      run(12)
      expect(g.root.activeElement).toBe(g.key(next).node)
      g.press(next)
      const at = g.root.activeElement as HTMLButtonElement
      expect(at.disabled).toBe(false)
      expect(at).not.toBe(g.key(send).node)
      expect(at).not.toBe(g.key('Learn how').node)
    })

    it('SH-07, BK-141: on a later day both buttons start its first round', () => {
      vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 0, 1, 20) })
      const g = open(part, {
        kept: kept(3, kind.rounds.fixed[3], {}, { lastVisitDay: '2027-01-01' }),
      })
      play(g)
      g.press(send)
      run(12)
      vi.setSystemTime(new Date(2027, 0, 2, 9))
      g.game.front()
      g.press(again)
      expect(g.state()).toMatchObject({
        level: 2,
        lastVisitDay: '2027-01-02',
        unfinished: { level: 2 },
      })
      vi.useRealTimers()
    })

    it('SH-30: what the keeper says never lies under the buttons', () => {
      const none = { top: 0, right: 0, bottom: 0, left: 0 }
      // Also over the bar for going home, which moves the buttons up.
      for (const [window, bottom] of [
        ...Object.values(WINDOWS).map((w) => [w, 0] as const),
        [[320, 568], 0],
        [[360, 640], 0],
        [[600, 500], 0],
        [[440, 460], 0],
        [[390, 844], 34],
        [[375, 812], 34],
        [[360, 640], 24],
        [[420, 560], 24],
      ] as const) {
        const g = open(part, { window, safe: { ...none, bottom } })
        const box = g.root.querySelector('#line rect')!
        const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((a) => Number(box.getAttribute(a)))
        const submit = g.key(send)
        const clear = x! + w! <= submit.x || y! + h! <= submit.y + 0.5 || x! >= submit.x + submit.w
        expect(clear, `${String(window)} ${String(bottom)}`).toBe(true)
        g.game.stop()
      }
    }, 60_000)
  })
}
