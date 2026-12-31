// specs/stalls/w09-timber-lab.md §6 (TL-40, TL-41): how the Timber Lab looks in every window.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { typeOfCards } from '../../src/stalls/timber-lab/days.ts'
import { countCard } from '../../src/stalls/timber-lab/draw.ts'
import { endOf, rightOrder, whyOf } from '../../src/stalls/timber-lab/mold.ts'
import { frameOf, planOf } from '../../src/stalls/timber-lab/plan.ts'
import { ROUNDS, type Round } from '../../src/stalls/timber-lab/rounds.ts'
import { TIMBER_LAB } from '../../src/stalls/timber-lab/view.ts'
import { SIGN } from '../../src/stalls/timber-lab/words.ts'
import { ALL, NONE, NOTCHED, viewOf, type Size } from '../culture-stand.ts'
import { nothingTouches } from '../hollow-rules.ts'
import { inkOf, setUpHollow, tidy, WINDOWS, type Ink, type Stand } from '../shop-stand.ts'
import type { Edges } from '../../src/town-games/stage.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

const BOARD = / (?:under the shelf|in \d.. place)$/
/** Lines the boards up, by keys: each is taken up and then its place. */
const lineUp = (g: Stand, order: readonly number[]): void => {
  order.forEach((b, k) => {
    const key = g.all(BOARD)[b]
    if (!key) throw new Error('no board')
    key.node.click()
    g.press(new RegExp(`^${['1st', '2nd', '3rd', '4th'][k] ?? ''} place`))
  })
}
const MISSES = [
  [0, 2, 1, 3],
  [3, 2, 1, 0],
  [2, 0, 3, 1],
] as const

nothingTouches(TIMBER_LAB, {
  rounds: 1,
  right: (g, round) => {
    lineUp(g, rightOrder(round))
  },
  miss: (g, round, which) => {
    const right = rightOrder(round)
    lineUp(
      g,
      (MISSES[which % 3] ?? MISSES[0]).map((k) => right[k] ?? 0),
    )
  },
})

const inside = (a: Rect, b: Rect, by = 0.5): boolean =>
  a.x >= b.x - by && a.y >= b.y - by && a.x + a.w <= b.x + b.w + by && a.y + a.h <= b.y + b.h + by
const apart = (a: Rect, b: Rect, by = 0): boolean =>
  a.x + a.w <= b.x - by + 0.5 ||
  b.x + b.w <= a.x - by + 0.5 ||
  a.y + a.h <= b.y - by + 0.5 ||
  b.y + b.h <= a.y - by + 0.5

describe('what is said on the bench (TL-02, TL-25, TL-41)', () => {
  const at = (size: Size) => frameOf(viewOf(size), shapeOf(...size))
  it('what to do with the boards is said at every level, and which way the shelf is', () => {
    for (const size of Object.values(WINDOWS))
      for (const level of LEVELS)
        for (const round of ROUNDS.pool(level).filter((_, i) => i % 6 === 0)) {
          const p = planOf(at(size), round)
          expect(p.hint?.way, `${size.join(' by ')}: ${round.id}`).toBe(
            p.mode === 'column' ? 'over' : 'up',
          )
          // Over the boards and off the shelf.
          for (const h of p.homes) expect((p.hint?.y ?? 0) + 7).toBeLessThanOrEqual(h.y)
          if (p.mode !== 'column')
            expect((p.hint?.y ?? 0) - 7).toBeGreaterThanOrEqual(p.shelf.y + p.shelf.h)
        }
  })
  it('level 5: a board says that it changes twice a day, or every 2 days', () => {
    for (const size of [WINDOWS.wide, WINDOWS.square, WINDOWS.tall, WINDOWS.tablet])
      for (const round of ROUNDS.pool(5).filter((_, i) => i % 6 === 0)) {
        const { labels } = planOf(at(size), round)
        round.boards.forEach((b, i) => {
          const box = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
          box.innerHTML = labels.draw(i, 0, 0)
          const said = [...box.querySelectorAll('text')].map((t) => t.textContent).join(' ')
          if (b.twice > 1) expect(said, round.id).toContain('changes twice a day')
          else if (b.every > 1) expect(said, round.id).toContain('changes every 2 days')
          else expect(said).not.toContain('changes')
        })
      }
  })
})

describe('where everything is (TL-40, TL-41)', () => {
  const windows: readonly (readonly [Size, Edges])[] = [
    ...ALL.map((w) => [w, NONE] as const),
    ...NOTCHED,
  ]
  for (const [size, safe] of windows)
    it(`has room for it all in ${size.join(' by ')}${safe === NONE ? '' : ' with a notch'}`, () => {
      const v = viewOf(size, safe)
      const frame = frameOf(v, shapeOf(...size))
      const wrong = new Set<string>()
      const { buttons: b } = frame
      const playing: [string, Rect][] = [
        ['submit', b.submit],
        ['learn', b.learnHow],
        ['real', frame.forReal],
        ['tools', frame.tools],
      ]
      const after: [string, Rect][] = [
        ['again', b.again],
        ['next', b.next],
        ['learn', b.learnHow],
        ['real', frame.forReal],
      ]
      for (const all of [playing, after])
        for (const [name, r] of all) {
          if (!inside(r, frame.whole)) wrong.add(`${name} is off the window`)
          if (r.w / v.dp < 48 || r.h / v.dp < 38) wrong.add(`${name} is small`)
          for (const [other, q] of all)
            if (name < other && !apart(r, q)) wrong.add(`${name} on ${other}`)
        }
      const rounds: Round[] = LEVELS.flatMap((level) => {
        const pool = ROUNDS.pool(level)
        return [0, 7, 19, 41, 66, 93, 118].flatMap((i) => pool.slice(i, i + 1))
      })
      for (const round of rounds) {
        const p = planOf(frame, round)
        const say = (what: string): void => void wrong.add(`${what}, level ${String(round.level)}`)
        if (!inside(p.shelf, p.area) || !inside(p.grown, p.area)) say('the shelf is off its room')
        const boards = [...p.places, ...p.homes]
        for (const [i, r] of boards.entries()) {
          if (r.w / v.dp < 48 || r.h / v.dp < 48) say('a board too small for a finger')
          for (const q of boards.slice(i + 1)) if (!apart(r, q)) say('two boards on each other')
          for (const [name, q] of playing) if (!apart(r, q)) say(`a board on ${name}`)
        }
        for (const r of p.places) if (!inside(r, p.shelf)) say('a place off the shelf')
        for (const r of p.homes) if (!inside(r, p.area, 8)) say('a board off its room')
        for (const [i, r] of p.cards.entries()) {
          if (!inside(r, p.mode === 'column' ? p.area : p.grown)) say('a count off the shelf')
          if (r.h / v.dp < 52) say('a count too low')
          for (const q of p.places) if (!apart(r, q)) say('a count on a board')
          for (const q of p.cards.slice(i + 1)) if (!apart(r, q)) say('two counts on each other')
          for (const [name, q] of after) if (!apart(r, q)) say(`a count on ${name}`)
        }
        // What is written is all on its card, and on its label.
        const drawn = (svg: string): readonly Ink[] => {
          const box = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
          box.innerHTML = svg
          return inkOf(box)
        }
        const on = (r: Rect, svg: string, what: string): void => {
          for (const it of drawn(svg)) {
            const [x, y, w, h] = it.spot
            if (!inside({ x, y, w, h }, r, -1.5)) say(`"${it.words}" off its ${what}`)
          }
        }
        const type = typeOfCards(p, round)
        round.boards.forEach((b, i) => {
          const label = { x: 0, y: 0, w: p.w, h: p.labels.h }
          on(label, p.labels.draw(i, 0, 0), 'label')
          const r = p.cards[i] ?? p.shelf
          for (const count of [b.start, endOf(round, i)]) {
            const it = {
              count,
              when: SIGN.spots(round.day),
              why: whyOf(b),
              known: 1,
              good: 0,
              bad: 0,
            }
            on(r, countCard(r, type(it.why), { ...it, part: count / 400 }), 'card')
          }
        })
        // A rule is at least 14 dp, and 13 on the narrowest boards.
        if (p.labels.size / v.dp < (p.w < 150 ? 13 : 14)) say('a rule too small')
        if (p.wood / v.dp < 17) say('too little wood')
        if (p.wood + p.labels.h > p.h) say('a label off its board')
      }
      expect([...wrong]).toEqual([])
    })
})
