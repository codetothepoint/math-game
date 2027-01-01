// specs/stalls/w04-road-crew.md §2: moving roads by drags, taps and keys (specs/stalls/w04-fair-shops.md FR-04), and what shows meanwhile.
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Peg } from '../../src/stalls/road-crew/geo.ts'
import { gripOf, rests, signsOf, type Two } from '../../src/stalls/road-crew/grips.ts'
import { fresh, laid, may, ROUNDS, type Job, type Work } from '../../src/stalls/road-crew/rounds.ts'
import { DARK } from '../../src/stalls/road-crew/pen.ts'
import {
  CARD,
  DRY,
  NAME,
  OPENINGS,
  RAY,
  ruleOf,
  SIGN,
  TAG,
} from '../../src/stalls/road-crew/words.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'
import {
  ALL,
  answer,
  bring,
  jobOf,
  made,
  nameOf,
  onHouses,
  planOf,
  stand,
  type Size,
} from '../road-crew-hands.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
afterAll(putBack)
beforeEach(setUp)
afterEach(tidy)

const svg = (g: Stand): string => g.root.getElementById('art')!.innerHTML
const texts = (g: Stand): string[] =>
  [...g.root.querySelectorAll('#art text')]
    .filter((t) => !t.getAttribute('aria-hidden'))
    .map((t) => t.textContent)
const xy = (p: { readonly x: number; readonly y: number }): Size => [p.x, p.y]
/** Where the grips rest, by the road. */
function restsOf(j: Job, w: Work, window: Size): readonly Two[] {
  const p = planOf(j, window)
  const roads = laid(j, w)
  const ends = roads.flatMap((r) => (r.sort === 'bridge' ? [p.at(r.a), p.at(r.b)] : []))
  return rests(
    j,
    roads,
    p,
    signsOf(j, p, ends).map((s) => s.box),
  )
}
function pull(g: Stand, from: Size, to: Size, touch = false): void {
  const more = touch ? { pointerType: 'touch' } : {}
  g.send('down', from, 'art', more)
  for (let i = 1; i <= 14; i++) {
    const k = i / 14
    g.send('move', [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k], 'art', more)
    run(0.02)
  }
  g.send('up', to, 'art', more)
  run(0.5)
}
const ticks = (g: Stand): number => [...svg(g).matchAll(/fill="#2f9e44"/g)].length
const open = (g: Stand): boolean => !g.key('Open the roads').node.disabled

describe('pulling a grip (RC-03)', () => {
  for (const [name, window] of Object.entries(ALL))
    it(`takes the road to another peg, by a mouse and by a finger, and every level can be finished so (${name})`, () => {
      for (const level of LEVELS) {
        const j = jobOf(level)
        const p = planOf(j, window)
        const g = stand(level, window)
        const want = answer(j)
        expect(open(g)).toBe(false)
        const mine = j.roads.map((r, road) => ({ r, road })).filter(({ r }) => !r.built)
        mine.forEach(({ r, road }, i) => {
          for (let n = 0; n < 4 && String(made(g).at[i]) !== String(want.at[i]); n++)
            for (const end of [0, 1] as const) {
              if (r.sort === 'ray' && end === 0) continue
              const to = want.at[i]![end]
              if (String(made(g).at[i]![end]) === String(to)) continue
              const from = restsOf(j, made(g), window)[road]![end]
              // Taken a little off its middle, and let go a little off the peg.
              const c = p.at(to)
              const [dx, dy] = [p.k * 0.2, p.k * 0.1]
              pull(g, [from.x + dx, from.y + dy], [c.x + dx * 2, c.y + dy], (i + end) % 2 === 1)
            }
          expect(nameOf(laid(j, made(g))[road]!), `${name} ${String(level)} ${r.hue}`).toBe(
            nameOf(laid(j, want)[road]!),
          )
        })
        expect(open(g), `${name} ${String(level)}`).toBe(true)
        g.game.stop()
      }
    })
  for (const window of [WINDOWS.wide, WINDOWS.tall])
    it(`a small touch leaves the road as it is, also where the grip rests beside a house (${String(window)})`, () => {
      let beside = 0
      for (const level of LEVELS)
        for (const j of ROUNDS.pool(level).filter((_, i) => i % 4 === 0)) {
          const work = onHouses(j)
          const g = stand(level, window, work, j.id)
          const p = planOf(j, window)
          const two = restsOf(j, work, window)
          expect(open(g), j.id).toBe(true)
          for (const [road, r] of laid(j, work).entries()) {
            if (r.built) continue
            const mid = {
              x: p.at(r.a).x * 0.6 + two[road]![1].x * 0.4,
              y: p.at(r.a).y * 0.6 + two[road]![1].y * 0.4,
            }
            // A ray is turned by any part of it.
            for (const c of r.sort === 'ray' ? [two[road]![1], mid] : two[road]!) {
              if (Math.hypot(c.x - p.at(r.b).x, c.y - p.at(r.b).y) > p.k * 0.3) beside++
              for (const [dx, dy] of [
                [5, 0],
                [-5, 2],
                [0, -5],
                [1, 5],
              ] as const) {
                pull(g, xy(c), [c.x + dx, c.y + dy], true)
                expect(made(g), `${j.id} ${r.hue}`).toEqual(work)
              }
            }
          }
          g.game.stop()
        }
      expect(beside).toBeGreaterThan(20)
    }, 60_000)
  it('from beside a house the grip comes to the peg that the finger takes it to', () => {
    for (const window of [WINDOWS.wide, WINDOWS.tall])
      for (const level of LEVELS)
        for (const j of ROUNDS.pool(level).filter((_, i) => i % 6 === 1)) {
          const work = onHouses(j)
          const p = planOf(j, window)
          const two = restsOf(j, work, window)
          for (const [road, r] of laid(j, work).entries()) {
            if (r.built || r.sort === 'bridge') continue
            const i = j.roads.slice(0, road).filter((q) => !q.built).length
            for (const [dx, dy] of [
              [2, 0],
              [-2, 0],
              [1, 2],
              [0, -2],
            ] as const) {
              const to: Peg = [r.b[0] + dx, r.b[1] + dy]
              if (!may(j, r, r.a, to)) continue
              const g = stand(level, window, work, j.id, true)
              pull(g, xy(two[road]![1]), [p.at(to).x, p.at(to).y + 4])
              const [a, b] = made(g).at[i]!
              // Along its own road any peg of it is as good.
              expect(nameOf({ ...r, a, b }), `${j.id} ${r.hue} ${String(to)}`).toBe(
                nameOf({ ...r, b: to }),
              )
              g.game.stop()
            }
          }
        }
  }, 60_000)
  it('FR-04: is taken from 16 dp beside it, follows from the first movement, and a cancelled touch takes it back', () => {
    const j = jobOf(1)
    const g = stand(1, WINDOWS.wide)
    const p = planOf(j, WINDOWS.wide)
    const c = restsOf(j, fresh(j), WINDOWS.wide)[1]![1]
    const beside = gripOf(p.s) + 14
    g.send('down', [c.x + beside, c.y])
    const before = svg(g)
    g.send('move', [c.x + beside + 3, c.y - 6])
    run(0.02)
    expect(svg(g)).not.toBe(before)
    g.send('move', [c.x + beside + 2 * p.k, c.y - p.k])
    run(0.1)
    g.send('cancel', [0, 0])
    run(0.5)
    expect(made(g)).toEqual(fresh(j))
    expect(g.work<Work>()).toEqual(fresh(j))
    g.send('down', [c.x + beside, c.y])
    g.send('move', [c.x + beside + p.k, c.y])
    g.send('up', [c.x + beside + p.k, c.y])
    run(0.3)
    expect(made(g).at[0]![1]).toEqual([6, 2])
  })
  it('lights the peg where it would stay, with a click for each, and shows who would be awake', () => {
    const j = jobOf(1)
    const g = stand(1, WINDOWS.wide)
    const p = planOf(j, WINDOWS.wide)
    const c = restsOf(j, fresh(j), WINDOWS.wide)[1]![1]
    g.send('down', xy(c))
    const clicks = (): number =>
      g.played.filter((s) => ['tick', 'pop', 'ding', 'bell'].includes(s)).length
    const was = clicks()
    // Blue through (2, 3) and (4, 1): the house at (5, 0) has none, and the one at (3, 1) neither; then through (3, 1).
    for (const to of [
      [5, 1],
      [3, 1],
    ] as Peg[]) {
      const q = p.at(to)
      g.send('move', [q.x, q.y + 4])
      run(0.05)
      const [x, y] = xy(q).map((v) => String(Math.round(v * 10) / 10))
      expect(svg(g)).toContain(`<circle cx="${x!}" cy="${y!}" r="9`)
    }
    expect(clicks() - was).toBe(2)
    expect(texts(g)).toContain(CARD.count(2, 5))
    expect(g.played).toContain('pop')
    g.send('up', xy(p.at([3, 1])))
    run(0.3)
    expect(made(g).at[0]).toEqual([
      [2, 3],
      [3, 1],
    ])
  })
  it('the road itself slides over without turning, from anywhere on it', () => {
    for (const window of Object.values(ALL)) {
      const j = jobOf(1)
      const g = stand(1, window)
      const p = planOf(j, window)
      const a = p.at([9, 3])
      const b = p.at([10, 3])
      pull(g, [a.x + 3, a.y + 2], [b.x + 3, b.y + 2], true)
      expect(nameOf(laid(j, made(g))[2]!)).toBe(nameOf({ ...j.roads[2]!, a: [8, 4], b: [12, 2] }))
      g.game.stop()
    }
  })
  it('RC-17: the green road turns about the pond, by its grip and by any part of it', () => {
    const j = jobOf(3)
    const g = stand(3, WINDOWS.wide)
    const p = planOf(j, WINDOWS.wide)
    const a = p.at([0, 4])
    const b = p.at([5, 5])
    pull(g, [a.x + 12, a.y - 12], xy(b))
    expect(made(g).at[2]).toEqual([
      [3, 1],
      [5, 5],
    ])
  })
  it('RC-19: an end of the bridge stops where the planks do, and never in the water', () => {
    for (const window of Object.values(ALL)) {
      const j = jobOf(4)
      const g = stand(4, window)
      const p = planOf(j, window)
      const at = (): Two => restsOf(j, made(g), window)[2]!
      pull(g, xy(at()[1]), xy(p.at([12, 0])), true)
      const [a, b] = made(g).at[1]!
      expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeLessThanOrEqual(4)
      expect(b[1]).not.toBe(3)
      pull(g, xy(at()[1]), xy(p.at([7, 3])))
      expect(made(g).at[1]![1][1]).not.toBe(3)
      g.game.stop()
    }
  })
  it('a second finger and a drag that leaves the field do no harm', () => {
    const j = jobOf(1)
    const g = stand(1, WINDOWS.wide)
    const c = restsOf(j, fresh(j), WINDOWS.wide)[1]![1]
    g.send('down', xy(c))
    g.send('move', [c.x + 30, c.y])
    g.send('down', [500, 200], 'art', { pointerId: 2, isPrimary: false })
    g.send('move', [c.x + 30, -60])
    g.send('up', [c.x + 30, -60])
    run(0.4)
    const [, b] = made(g).at[0]!
    expect(b[1]).toBe(0)
  })
})

describe('by taps (SH-33)', () => {
  it('a tap lights a grip, and the next takes it to a peg; the road itself goes over', () => {
    for (const window of Object.values(ALL)) {
      const j = jobOf(1)
      const g = stand(1, window)
      const p = planOf(j, window)
      const at = (road: number, end: 0 | 1): Size => xy(restsOf(j, made(g), window)[road]![end])
      g.tap(at(1, 1))
      run(0.2)
      expect(made(g)).toEqual(fresh(j))
      g.tap(xy(p.at([6, 1])))
      run(0.4)
      expect(made(g).at[0]![1]).toEqual([6, 1])
      g.tap(at(1, 0))
      g.tap(xy(p.at([1, 1])))
      run(0.4)
      expect(nameOf(laid(j, made(g))[1]!)).toBe(nameOf({ ...j.roads[1]!, a: [0, 1], b: [9, 1] }))
      // And all of Yellow.
      g.tap(xy(p.at([9, 3])))
      g.tap(xy(p.at([10, 3])))
      run(0.4)
      expect(nameOf(laid(j, made(g))[2]!)).toBe(nameOf({ ...j.roads[2]!, a: [8, 4], b: [12, 2] }))
      // A second tap on the same grip puts it out.
      const was = made(g)
      g.tap(at(1, 1))
      g.tap(at(1, 1))
      g.tap(xy(p.at([12, 6])))
      run(0.3)
      expect(made(g), String(window)).toEqual(was)
      g.game.stop()
    }
  })
  it('RC-02: Red can’t be moved, and its sign hops', () => {
    const j = jobOf(1)
    const g = stand(1, WINDOWS.wide)
    const p = planOf(j, WINDOWS.wide)
    expect(texts(g)).toContain(SIGN.built)
    pull(g, xy(p.at([3, 5])), xy(p.at([3, 2])))
    expect(made(g)).toEqual(fresh(j))
    g.tap(xy(p.at([3, 5])))
    expect(g.played.at(-1)).toBe('boing')
  })
})

describe('by keys (SH-33)', () => {
  it('each grip and each whole road has one, and arrows do the same', () => {
    const j = jobOf(1)
    const g = stand(1, WINDOWS.wide)
    const [, blue, yellow] = j.roads
    for (const r of [blue!, yellow!])
      for (const name of [NAME.grip(r, 0), NAME.grip(r, 1), NAME.slide(r)])
        expect(g.labels()).toContain(name)
    expect(g.labels().some((l) => l.includes('Red'))).toBe(false)
    expect(g.labels()).not.toContain(NAME.move('up'))
    g.press(NAME.grip(blue!, 1))
    g.press(NAME.move('up'))
    expect(made(g).at[0]![1]).toEqual([5, 1])
    expect(g.said()).toContain('Blue runs through 2 across, 3 down and 5 across, 1 down.')
    expect(g.said()).toContain('2 of 5 houses on a road.')
    g.key(NAME.grip(blue!, 1)).node.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, composed: true }),
    )
    run(0.1)
    expect(made(g).at[0]![1]).toEqual([6, 1])
    g.press(NAME.slide(yellow!))
    g.press(NAME.move('left'))
    expect(made(g).at[1]).toEqual([
      [6, 4],
      [10, 2],
    ])
  })
  it('left is left on the screen on a field on its side', () => {
    const j = jobOf(1)
    const p = planOf(j, WINDOWS.tall)
    expect(p.turned).toBe(true)
    const g = stand(1, WINDOWS.tall)
    g.press(NAME.grip(j.roads[1]!, 1))
    const x = p.at(made(g).at[0]![1]).x
    g.press(NAME.move('left'))
    expect(p.at(made(g).at[0]![1]).x).toBeLessThan(x)
  })
  it('every round of every level can be finished so', () => {
    for (const level of LEVELS)
      for (const j of ROUNDS.pool(level).filter((_, i) => i % 4 === level % 4)) {
        const g = stand(level, WINDOWS.wide, null, j.id, true)
        bring(g, j, answer(j), WINDOWS.wide)
        expect(open(g), j.id).toBe(true)
        expect(g.said(), j.id).toContain(NAME.ready)
        g.game.stop()
      }
  })
})

describe('what shows meanwhile', () => {
  it('RC-05, RC-08: a tick for each rule as it holds, the count, and then the bell, the green edge and the button', () => {
    const j = jobOf(1)
    const g = stand(1, WINDOWS.wide)
    expect(ticks(g)).toBe(0)
    expect(texts(g)).toContain(CARD.count(1, 5))
    const want = answer(j)
    bring(g, j, { at: [want.at[0]!, fresh(j).at[1]!] }, WINDOWS.wide)
    run(0.3)
    expect(ticks(g)).toBe(1)
    expect(g.played).toContain('ding')
    expect(texts(g)).toContain(CARD.count(3, 5))
    expect(svg(g)).not.toContain('stroke="#2f9e44"')
    expect(g.played).not.toContain('bell')
    bring(g, j, want, WINDOWS.wide)
    run(0.3)
    expect(ticks(g)).toBe(3)
    expect(svg(g)).toContain('stroke="#2f9e44"')
    expect(g.played).toContain('bell')
    expect(open(g)).toBe(true)
  })
  it('RC-26: every rule of every round is on its card, with its proper word', () => {
    for (const level of LEVELS)
      for (const j of ROUNDS.pool(level)) {
        const g = stand(level, WINDOWS.wide, null, j.id, true)
        const all = texts(g).join(' ')
        for (const r of j.rules) {
          const { text, plain, term } = ruleOf(j, r)
          expect(all, j.id).toContain(text)
          expect(all, j.id).toContain(plain)
          expect(all, j.id).toContain(term)
        }
        if (level === 4) expect(all).toContain(CARD.most(j.most))
        expect(all.includes(DRY), j.id).toBe(level === 4)
        expect(all.includes(RAY.text) && all.includes(RAY.plain), j.id).toBe(level === 3)
        const rays = j.roads.filter((r) => r.sort === 'ray').length
        expect(all.includes(SIGN.starts('Green')), j.id).toBe(rays === 1)
        expect(all.includes(SIGN.pond), j.id).toBe(rays > 1)
        expect(all.includes(SIGN.river), j.id).toBe(level === 4)
        expect(all.includes(SIGN.built), j.id).toBe(j.roads[0]!.built)
        g.game.stop()
      }
  })
  it('RC-20: each corner at the pond is a slice of its own, in its road’s color, and has its name while it is right', () => {
    const names = Object.values<string>(TAG)
    for (const j of ROUNDS.pool(5)) {
      const mine = j.rules.filter(
        (r) => j.roads[r.who]!.sort === 'ray' && j.roads[r.to]!.sort === 'ray',
      )
      /** The rims of the slices, by their inks. */
      const rims = (g: Stand): string[] =>
        [
          ...svg(g).matchAll(
            /<path d="M[-\d. ]+(?:A|L[-\d. ]+L)[^"]*" fill="none" stroke="(#\w+)"/g,
          ),
        ]
          .map((m) => m[1]!)
          .filter((c) => c === DARK.Blue || c === DARK.Green)
          .sort()
      const inks = mine.map((r) => DARK[j.roads[r.who]!.hue]).sort()
      const first = stand(5, WINDOWS.wide, null, j.id, true)
      expect(rims(first), j.id).toEqual(inks)
      const said = (g: Stand): string[] => texts(g).filter((t) => names.includes(t))
      const onCard = said(first)
      first.game.stop()
      const g = stand(5, WINDOWS.wide, answer(j), j.id, true)
      expect(rims(g), j.id).toEqual(inks)
      // Besides what stands on the card.
      expect(said(g).length - onCard.length, j.id).toBe(mine.length)
      g.game.stop()
    }
  })
  it('RC-03: says how to move a road, by a handle, until the first move', () => {
    for (const level of LEVELS) {
      const j = jobOf(level)
      const g = stand(level, WINDOWS.wide)
      expect(texts(g)).toContain(SIGN.drag)
      const r = j.roads.find((q) => !q.built)!
      g.press(NAME.grip(r, 1))
      expect(texts(g)).toContain(SIGN.drag)
      for (const turn of ['up', 'left'] as const) g.press(NAME.move(turn))
      run(0.1)
      expect(texts(g)).not.toContain(SIGN.drag)
      const now = made(g)
      g.game.stop()
      const again = stand(level, WINDOWS.wide, now)
      expect(texts(again)).not.toContain(SIGN.drag)
      again.game.stop()
    }
  })
  it('RC-18: a road in the river has the sign on it, and the card its tick only without one', () => {
    const wet = stand(4, WINDOWS.wide)
    const j = jobOf(4)
    const many = (g: Stand): number => svg(g).split('M-6.8 -6.8L6.8 6.8').length - 1
    // One is on the card.
    expect(many(wet)).toBe(2)
    expect(ticks(wet)).toBe(0)
    const dry = stand(4, WINDOWS.wide, { at: [answer(j).at[0]!, fresh(j).at[1]!] })
    expect(many(dry)).toBe(1)
    expect(ticks(dry)).toBe(2)
  })
  it('RC-25, FR-02: the job stays as it is until the roads are opened', () => {
    for (const level of LEVELS) {
      const g = stand(level, WINDOWS.wide, answer(jobOf(level)))
      expect(g.line()).toBe(OPENINGS[level])
      expect(g.root.getElementById('line')?.style.opacity).toBe('1')
      g.game.stop()
    }
  })
})

describe('what is kept (SH-08, SH-50)', () => {
  it('comes back as it was in any window, and puts away what the round can’t have', () => {
    for (const level of LEVELS) {
      const j = jobOf(level)
      for (const window of [WINDOWS.wide, WINDOWS.tall]) {
        const g = stand(level, window, answer(j))
        expect(made(g)).toEqual(answer(j))
        expect(open(g)).toBe(true)
        g.game.stop()
      }
      const odd = stand(level, WINDOWS.wide, {
        at: [
          [
            [0, 0],
            [0, 0],
          ],
        ],
      })
      expect(made(odd)).toEqual(fresh(j))
      odd.game.stop()
    }
  })
  it('RC-08: an opened round counts as right, and three of them go up a level', () => {
    const j = jobOf(1)
    const g = stand(1, WINDOWS.wide, answer(j))
    g.press('Open the roads')
    expect(g.state()).toMatchObject({ level: 1, climb: 1, fall: 0, unfinished: null })
  })
})
