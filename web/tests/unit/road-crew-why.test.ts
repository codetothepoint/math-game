// specs/stalls/w04-road-crew.md RC-11: what shows that each rule is kept, when the roads are open.
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { laid, ROUNDS, type Job } from '../../src/stalls/road-crew/rounds.ts'
import { CARD, ruleOf, TAG } from '../../src/stalls/road-crew/words.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { inkOf, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'
import { shown, strays } from '../road-crew-words.ts'
import { ALL, answer, jobOf, LOW, planOf, stand } from '../road-crew-hands.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
afterAll(putBack)
beforeEach(setUp)
afterEach(tidy)

const svg = (g: Stand): string => g.root.getElementById('art')!.innerHTML
const texts = (g: Stand): string[] =>
  [...g.root.querySelectorAll('#art text')]
    .filter((t) => !t.getAttribute('aria-hidden'))
    .map((t) => t.textContent)
/** The same without the card, which comes after them. */
const onField = (g: Stand, j: Job): string[] => {
  const all = texts(g)
  const first = ruleOf(j, j.rules[0]!).text
  return all.slice(
    0,
    all.findIndex((t) => t === CARD.head || (t.length > 3 && first.startsWith(t))),
  )
}
/** The proper words that a round's result has beside its rules. */
const wanted = (j: Job): string[] => {
  const out = new Set<string>()
  for (const r of j.rules) {
    const { term } = ruleOf(j, r)
    out.add(term.replace(' angle', ''))
    if (j.roads[r.who]!.sort === 'ray' && j.roads[r.to]!.sort !== 'ray') out.add(TAG.ray)
  }
  return [...out].sort()
}

describe('why (RC-11)', () => {
  Object.entries(ALL).forEach(([name, window], nth) => {
    // A third of the rounds in each window, and each of them in two windows or three.
    it(`has the proper word of every rule in every round (${name})`, () => {
      const lacks: string[] = []
      for (const level of LEVELS)
        for (const j of ROUNDS.pool(level).filter((_, i) => (i + nth) % 3 === 0)) {
          const g = shown(level, window, j.id)
          const all = texts(g)
          const on = onField(g, j).filter((t) => Object.values<string>(TAG).includes(t))
          const plain = wanted(j)
          for (const t of plain)
            if (!on.some((o) => o === t)) lacks.push(`${t}: ${j.id} (${String(level)})`)
          expect(strays(g, j, window), `${name}: ${j.id}`).toEqual([])
          for (const o of on) expect(plain, `${o}: ${j.id}`).toContain(o)
          expect(
            all.some((t) => /built|starts here/.test(t)),
            j.id,
          ).toBe(false)
          expect(all).toContain(CARD.count(j.homes.length, j.homes.length))
          if (level === 4) expect(all).toEqual(expect.arrayContaining(['A', 'B', 'River']))
          g.game.stop()
        }
      expect(lacks).toEqual([])
    }, 60_000)
  })
  it('has the name of each corner at the pond in its slice, and the bridge’s right at the bridge, on the smallest phones as well', () => {
    for (const window of [...Object.values(ALL), ...LOW])
      for (const level of [4, 5] as const)
        for (const j of ROUNDS.pool(level)) {
          const g = shown(level, window, j.id)
          const bad = strays(g, j, window).filter((t) => !/^(perpendicular|parallel|ray)/.test(t))
          expect(bad, `${String(window)}: ${j.id}`).toEqual([])
          g.game.stop()
        }
  }, 90_000)
  it('RC-20: so has each corner while the player works', () => {
    for (const [name, window] of Object.entries(ALL))
      for (const j of ROUNDS.pool(5)) {
        const g = stand(5, window, answer(j), j.id, true)
        const bad = strays(g, j, window).filter(
          (t) => !/^(no )?(perpendicular|parallel|ray)/.test(t),
        )
        expect(bad, `${name}: ${j.id}`).toEqual([])
        g.game.stop()
      }
  }, 60_000)
  it('leaves every square corner in sight', () => {
    for (const window of [WINDOWS.wide, WINDOWS.tall])
      for (const level of LEVELS)
        for (const j of ROUNDS.pool(level)) {
          const g = shown(level, window, j.id)
          const corners = [
            ...svg(g).matchAll(
              /d="M([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)" fill="none" stroke="#fffdf4"/g,
            ),
          ].map((m) => m.slice(1).map(Number))
          const roads = laid(j, answer(j))
          const many = j.rules.filter(
            (r) =>
              r.is === 'square' && !(roads[r.who]!.sort === 'ray' && roads[r.to]!.sort === 'ray'),
          ).length
          expect(corners.length, j.id).toBe(many)
          const tags = inkOf(g.root.getElementById('art')!).filter(
            (t) => t.on && Object.values<string>(TAG).includes(t.words),
          )
          for (const [x0 = 0, y0 = 0, x1 = 0, y1 = 0, x2 = 0, y2 = 0] of corners)
            for (const [x, y] of [
              [x0, y0],
              [x1, y1],
              [x2, y2],
            ] as const)
              for (const { words, on } of tags) {
                const [X, Y, w, h] = on!.spot
                const over = x > X && x < X + w && y > Y && y < Y + h
                expect(over, `${words}: ${j.id}`).toBe(false)
              }
          g.game.stop()
        }
  })
  it('draws the arrows between two parallel roads straight across, and all of one length', () => {
    for (const level of [1, 2, 3, 4] as const)
      for (const j of ROUNDS.pool(level)) {
        const g = shown(level, WINDOWS.wide, j.id)
        const arrows = [
          ...svg(g).matchAll(
            /translate\(([-\d.]+) ([-\d.]+)\)(?: rotate\(([-\d.]+)\))?"><path d="M0 0H([\d.]+)M/g,
          ),
        ].map((m) => m.slice(1).map((v) => Number(v ?? 0)))
        const beside = j.rules.filter((r) => r.is === 'beside')
        expect(arrows.length, j.id).toBeGreaterThanOrEqual(beside.length)
        expect(arrows.length, j.id).toBeLessThanOrEqual(2 * beside.length)
        // Each is square to two of the roads.
        const roads = laid(j, answer(j))
        const p = planOf(j, WINDOWS.wide)
        for (const [, , deg = 0] of arrows) {
          const square = beside.some((r) => {
            const q = roads[r.who]!
            const [a, b] = [p.at(q.a), p.at(q.b)]
            const to = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
            const d = Math.abs((((deg - to) % 180) + 180) % 180)
            return Math.abs(d - 90) < 0.5
          })
          expect(square, j.id).toBe(true)
        }
        if (beside.length === 1 && arrows[1])
          expect(Math.abs(arrows[0]![3]! - arrows[1][3]!), j.id).toBeLessThan(0.3)
        g.game.stop()
      }
  })
  it('stays as it is when the phone is turned or folded', () => {
    for (const level of LEVELS) {
      const g = shown(level, WINDOWS.wide)
      const j = jobOf(level)
      const want = wanted(j)
      for (const size of [WINDOWS.tall, WINDOWS.square, WINDOWS.wide]) {
        for (const of of [HTMLElement.prototype, SVGElement.prototype])
          vi.spyOn(of, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, ...size))
        window.dispatchEvent(new Event('resize'))
        run(0.2)
        for (const t of want) expect(onField(g, j), String(level)).toContain(t)
      }
      g.game.stop()
    }
  })
})
