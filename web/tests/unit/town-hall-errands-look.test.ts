// What is seen of Town Hall Errands before Submit: its tags, its machine and its order (specs/stalls/w04-town-hall-errands.md §2).
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import * as part from '../../src/stalls/town-hall-errands/open.ts'
import { picture, ROOM, wantedPic } from '../../src/stalls/town-hall-errands/pictures.ts'
import { TAG } from '../../src/stalls/town-hall-errands/plan.ts'
import { ROUNDS, type Errand } from '../../src/stalls/town-hall-errands/rounds.ts'
import { tag } from '../../src/stalls/town-hall-errands/tags.ts'
import * as words from '../../src/stalls/town-hall-errands/words.ts'
import type { Work } from '../../src/stalls/town-hall-errands/work.ts'
import { first, solve, tagKey } from '../errand-hands.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const work = (g: Stand): Work | null => g.work<Work>()
const markup = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
const at = (level: Level, e: Errand, more: Partial<Work> = {}): string =>
  kept(level, e.id, {
    work: { first: null, steps: [], left: null, right: null, hung: null, ...more },
  })

describe('what is seen of it', () => {
  const drawing = (svg: string): Element => {
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g')
    g.innerHTML = svg
    return g
  }
  const waits = (g: Stand): boolean => markup(g).includes('stroke-dasharray="1 11"')

  it('TE-08: every tag of every round has as many drawn on it as its number says, and room for them', () => {
    const seen = new Set<string>()
    for (const level of LEVELS)
      for (const e of ROUNDS.pool(level))
        for (const t of e.tags) {
          const key = [t.n, t.what, e.kind, e.come.way === 'groups' ? e.come.by : ''].join()
          if (seen.has(key)) continue
          seen.add(key)
          const p = picture(e, t)
          expect(drawing(p.svg).querySelectorAll('[data-one]').length, key).toBe(t.n)
          expect(p.svg).not.toMatch(/NaN|undefined|Infinity/)
          expect(Math.min(p.w, p.h)).toBeGreaterThan(10)
          // The number is written bigger than anything else on it.
          const [n, ...rest] = [...drawing(tag(e, t)).querySelectorAll('text')].map((x) =>
            Number(x.getAttribute('font-size')),
          )
          expect(n, key).toBeGreaterThan(1.8 * Math.max(...rest))
        }
    expect(ROOM.w * ROOM.h).toBeGreaterThan((TAG.w * TAG.h) / 2.1)
  })

  it('TE-08: each row of the patch has all of its pumpkins', () => {
    const e = first(4)
    const row = drawing(picture(e, e.tags[0]!).svg).querySelector('[data-one]')
    expect(row?.querySelectorAll('ellipse')).toHaveLength(6)
  })

  it('TE-08: the order shows one of a thing with as many places as it has, and the pig’s dish is empty', () => {
    for (const level of [2, 3, 4, 5] as const)
      for (const e of ROUNDS.pool(level)) {
        const drawn = drawing(wantedPic(e).svg).querySelectorAll('[data-one]')
        expect(drawn.length, e.id).toBe(e.ask === 'left' || e.kind === 'wagons' ? 0 : e.size)
        if (e.ask === 'left') expect(wantedPic(e).svg).not.toMatch(/#f58a2c|#e8423a/)
      }
  })

  it('TE-02: nothing on the machine but the keys can be pressed', () => {
    const e = first(1)
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window, kept: at(1, e, { left: 0, right: 1 }) })
      const [plus, over, times] = ['Plus', 'Minus', 'Times'].map((k) => g.key(k)) as [
        ReturnType<Stand['key']>,
        ReturnType<Stand['key']>,
        ReturnType<Stand['key']>,
      ]
      const was = work(g)
      // The "=" is under the keys, and the wheel at the machine's side.
      g.tap([(plus.x + over.x + over.w) / 2, times.y + times.h + 14])
      g.tap([Math.max(2, g.key('Take out 4 wagons').x - 22), times.y + 6])
      expect(work(g)).toEqual(was)
      g.game.stop()
    }
  })

  it('TE-03: with two tags in, the keys bob one after another; with reduce motion on they only light up', () => {
    const e = first(1)
    const keysOf = (g: Stand): number[] =>
      [...drawing(markup(g)).querySelectorAll('rect[fill="#f0702e"]')].map((r) =>
        Number(r.getAttribute('y')),
      )
    const g = open(part, { window: WINDOWS.wide, kept: at(1, e, { left: 0 }) })
    expect(keysOf(g)).toHaveLength(0)
    g.press(tagKey(e, 1))
    const tops = Array.from({ length: 12 }, () => {
      run(0.09)
      return keysOf(g)
    })
    for (const i of [0, 1, 2, 3])
      expect(new Set(tops.map((t) => t[i])).size, String(i)).toBeGreaterThan(3)
    expect(tops.some((t) => t[2]! - t[0]! !== tops[0]![2]! - tops[0]![0]!)).toBe(true)
    // Where a key is pressed doesn't move with it.
    const { y } = g.key('Plus')
    run(0.2)
    expect(g.key('Plus').y).toBe(y)
    const calm = open(part, {
      window: WINDOWS.wide,
      calm: true,
      kept: at(1, e, { left: 0, right: 1 }),
    })
    const still = keysOf(calm)
    expect(still).toHaveLength(4)
    run(0.5)
    expect(keysOf(calm)).toEqual(still)
  })

  it('TE-09: an answer by itself is invited to the order after every step, right or not, and by nothing else', () => {
    const e = first(5)
    const g = open(part, { window: WINDOWS.wide, kept: kept(5, e.id) })
    const during = (): boolean =>
      Array.from({ length: 10 }, () => {
        run(0.3)
        return waits(g)
      }).some(Boolean)
    expect(during()).toBe(false)
    for (const [i, op] of [
      [1, 'Times'],
      [2, 'Plus'],
      [3, 'Divide'],
    ] as const) {
      if (i === 1) g.press(tagKey(e, 0))
      g.press(tagKey(e, i))
      expect(during()).toBe(false)
      g.press(op)
      run(1)
      expect(during()).toBe(true)
    }
    g.press('Put 11 R 2 on the order')
    expect(during()).toBe(false)
  })

  it('TE-09: with reduce motion on the arrow stands at the tag', () => {
    const e = first(5)
    const g = open(part, {
      window: WINDOWS.wide,
      calm: true,
      kept: at(5, e, { first: 0, steps: [['x', 1]] }),
    })
    const was = markup(g)
    expect(waits(g)).toBe(true)
    run(2)
    expect(markup(g)).toBe(was)
  })

  it('TE-05: a line with something left over is as big as the others', () => {
    for (const window of Object.values(WINDOWS)) {
      const e = first(5)
      const g = open(part, { window, kept: kept(5, e.id) })
      solve(g, e)
      run(1.4)
      const sizes = [...g.root.getElementById('art')!.querySelectorAll('text')]
        .filter((t) => /=$|^(40|46|11 R 2)$/.test(t.textContent ?? ''))
        .filter(
          (t) => t.previousElementSibling?.tagName === 'text' || /=$/.test(t.textContent ?? ''),
        )
        .map((t) => t.getAttribute('font-size'))
      expect(sizes.length).toBeGreaterThanOrEqual(6)
      expect(new Set(sizes).size, String(window)).toBe(1)
      g.game.stop()
    }
  })

  it('TE-20: an order for the full ones or for what is left has its own opening line', () => {
    const lines = new Map<string, string>()
    for (const level of LEVELS)
      for (const e of ROUNDS.pool(level)) {
        const line = words.openingOf(e)
        expect(line === words.OPENING, e.id).toBe(e.ask === 'all')
        expect(line.split(' ').length).toBeLessThanOrEqual(8)
        lines.set(`${e.kind} ${e.ask}`, line)
        if (e.ask !== 'all') expect(line).toContain(e.kind === 'crates' ? 'crate' : 'pie')
      }
    expect(new Set(lines.values()).size).toBe(5)
    const spec = readFileSync('../specs/stalls/w04-town-hall-errands.md', 'utf8')
    for (const line of lines.values()) expect(spec).toContain(`"${line.replace('’', "'")}"`)
    for (const said of ['at each table', 'fit in a wagon', 'fit in a crate', 'fit in a pie'])
      expect(spec).toContain(`"${said}"`)
    expect(open(part, { kept: kept(4, first(4).id) }).line()).toBe(
      'The pig gets what won’t fill a crate',
    )
  })
})
