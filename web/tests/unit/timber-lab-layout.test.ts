// specs/stalls/w09-timber-lab.md §6 (TL-40, TL-41): how the Timber Lab looks in every window.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { panelIn } from '../../src/stalls/calculator/calculator.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { openShop, shapeOf } from '../../src/stalls/shop/shop.ts'
import type { Kind, Rect } from '../../src/stalls/shop/kind.ts'
import type { Round as AnyRound } from '../../src/stalls/shop/state.ts'
import { typeOfCards } from '../../src/stalls/timber-lab/days.ts'
import { countCard } from '../../src/stalls/timber-lab/draw.ts'
import { endOf, rightOrder, ruleOf, whyOf } from '../../src/stalls/timber-lab/mold.ts'
import { frameOf, planOf } from '../../src/stalls/timber-lab/plan.ts'
import { ROUNDS, type Round } from '../../src/stalls/timber-lab/rounds.ts'
import { TIMBER_LAB } from '../../src/stalls/timber-lab/view.ts'
import { SIGN } from '../../src/stalls/timber-lab/words.ts'
import { ALL, NONE, NOTCHED, viewOf, type Size } from '../culture-stand.ts'
import { clash, nothingTouches, seen } from '../hollow-rules.ts'
import { inkOf, kept, open, run, setUp, tidy, type Ink, type Stand } from '../shop-stand.ts'
import type { Edges } from '../../src/town-games/stage.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUp)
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
        ['calculator', frame.calc],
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
      // The calculator never lies over a button that is there for a finger.
      for (const [name, r] of playing)
        if (!apart(frame.room, r)) wrong.add(`its panel over ${name}`)
      if (frame.room.w / v.dp < 270 || frame.room.h / v.dp < 200) wrong.add('no room for its panel')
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

/** What is written, for a rule to be looked for in: its signs and its numbers, and no spaces. */
const drawnOn = (svg: string): readonly Ink[] => {
  const box = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  box.innerHTML = svg
  return inkOf(box)
}
/** The lowest window with a notch is the only one where the calculator lies over the boards. */
const over = ([w]: Size, safe: Edges): boolean => w === 568 && safe !== NONE

describe('beside the open calculator (TL-44)', () => {
  const windows = [...ALL.map((w) => [w, NONE] as const), ...NOTCHED]
  for (const [size, safe] of windows.filter(([w, s]) => !over(w, s)))
    it(`every rule can be read in ${size.join(' by ')}${safe === NONE ? '' : ' with a notch'}`, () => {
      const v = viewOf(size, safe)
      const frame = frameOf(v, shapeOf(...size))
      const wrong = new Set<string>()
      for (const level of LEVELS)
        for (const round of ROUNDS.pool(level).filter((_, i) => i % 4 === 0)) {
          const say = (what: string): void => void wrong.add(`${what}, level ${String(level)}`)
          const p = planOf(frame, round, true)
          const panel = panelIn(p.room, v.dp)
          if (!inside(panel, frame.area)) say('the calculator is off its room')
          // Its keys are as big as a finger from 800 by 360, 375 by 667 and 400 by 860 up.
          const [w, h] = size
          if ((w >= 740 || h >= 640) && (w >= 375 || safe === NONE))
            if (panel.w < 319 * v.dp || panel.h < (safe === NONE ? 270 : 255) * v.dp)
              say('the calculator is small')
          for (const [name, q] of [
            ['Submit', p.buttons.submit],
            ['its own button', p.calc],
          ] as const) {
            if (!apart(panel, q)) say(`the calculator is on ${name}`)
            for (const r of [...p.homes, ...p.places])
              if (!apart(r, q)) say(`a board is on ${name}`)
          }
          const all = [...p.homes, ...p.places]
          for (const [i, r] of all.entries()) {
            if (!apart(r, panel)) say('a board is under the calculator')
            if (!inside(r, frame.area)) say('a board is off its room')
            for (const q of all.slice(i + 1)) if (!apart(r, q)) say('two boards on each other')
            if (r.h / v.dp < 40 || r.w / v.dp < 48) say('a board too small for a finger')
          }
          if (!p.reads && !inside(p.shelf, frame.area)) say('the shelf is off its room')
          if (p.labels.size / v.dp < (p.w < 157 ? 12 : 13)) say('a rule too small')
          round.boards.forEach((b, i) => {
            const label = { x: 0, y: 0, w: p.w, h: p.labels.h }
            const its = drawnOn(p.labels.draw(i, 0, 0))
            for (const it of its) {
              const [x, y, w, h] = it.spot
              if (!inside({ x, y, w, h }, label, -1)) say(`"${it.words}" off its label`)
            }
            // All of its power, or all of its words.
            const said = its
              .map((it) => it.words)
              .join('')
              .replaceAll(/\s/g, '')
            const { start, by, power, words } = ruleOf(b, round.day)
            const has = (t: string): boolean => said.includes(t.replaceAll(/\s/g, ''))
            const raised = power?.pieces.map((q) => q.text).filter((t) => t !== 'days') ?? []
            if (!has(start)) say(`no ${start}`)
            if (!(by && has(by) && raised.every(has)) && !(words && has(words)))
              say(`neither the power nor the words of ${start} × ${by ?? ''}`)
          })
        }
      expect([...wrong]).toEqual([])
    })

  const part = {
    open: (box: HTMLElement, host: Parameters<typeof openShop>[1]) =>
      openShop(box, host, TIMBER_LAB as unknown as Kind<AnyRound>),
  }
  for (const [size, safe] of windows.filter(
    ([[w, h], s]) => s === NONE && [930, 927, 800, 667, 375, 400, 830, 600].includes(w) && h < 900,
  ))
    it(`and is, once it is opened in ${size.join(' by ')}, until it is closed`, () => {
      const v = viewOf(size, safe)
      for (const level of LEVELS) {
        const g = open(part, { window: size, safe, kept: kept(level, ROUNDS.fixed[level]) })
        const first = g.all(BOARD).map((k) => [k.x, k.y])
        g.press('Calculator')
        run(1)
        const round = ROUNDS.pool(level).find((r) => r.id === ROUNDS.fixed[level])
        if (!round) throw new Error('no round')
        const p = planOf(frameOf(v, shapeOf(...size)), round, true)
        const r = panelIn(p.room, v.dp)
        const at = [(r.x - v.left) / v.dp, (r.y - v.top) / v.dp, r.w / v.dp, r.h / v.dp] as const
        const [head = '', close = ''] = ['7', 'Close the calculator']
        expect(g.key(head).x).toBeGreaterThan(at[0])
        expect(g.key(close).y).toBeGreaterThanOrEqual(at[1] - 1)
        // Nothing of what is written on the boards lies under it.
        const starts = round.boards.map((b) => b.start.toLocaleString('en-US'))
        const art = seen(g, 'art')
        for (const start of starts) {
          const its = art.filter((s) => s.words === start && !clash(s.spot, at))
          expect(its.length, `${start} at level ${String(level)}`).toBeGreaterThan(0)
        }
        for (const k of g.all(BOARD)) expect(clash([k.x, k.y, k.w, k.h], at)).toBe(false)
        g.press('Close the calculator')
        run(1)
        expect(g.all(BOARD).map((k) => [k.x, k.y])).toEqual(first)
        g.game.stop()
      }
    })
})
