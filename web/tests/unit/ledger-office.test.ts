// specs/stalls/w04-ledger-office.md
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import * as part from '../../src/stalls/ledger-office/open.ts'
import {
  breakOpen,
  freshRack,
  helper,
  judge,
  kept as left,
  readRack,
  ready,
  ROOM,
  rope,
  sent,
  stays,
  strap,
  tied,
  turn,
  write,
  worth,
  type Rack,
} from '../../src/stalls/ledger-office/rack.ts'
import {
  adding,
  all,
  digits,
  left as answer,
  ROUNDS,
  shelves,
  taking,
  type Job,
} from '../../src/stalls/ledger-office/rounds.ts'
import { OFFICE } from '../../src/stalls/ledger-office/view.ts'
import * as words from '../../src/stalls/ledger-office/words.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import type { Layout } from '../../src/stalls/shop/kind.ts'
import { openShop } from '../../src/stalls/shop/shop.ts'
import { clear } from '../labels.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUp)
afterEach(tidy)
const { NAME, RESULT } = words
const FIRST = '253-127'
const jobOf = (level: Level, id: string): Job => {
  const j = ROUNDS.pool(level).find((r) => r.id === id)
  if (!j) throw new Error(`no ${id}`)
  return j
}
const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
const at = (level: number, id: string, n: number[], goes: number[], page: (number | null)[]) =>
  kept(level, id, { work: { n, goes, page }, begun: true })
const more = (g: Stand, shelf: string) => g.key(new RegExp(`^Rope one more of the ${shelf}`))
/** Everything a player can do to a rack, so that a round is played as it would be. */
function solve(j: Job): Rack {
  let r = freshRack(j)
  const many = shelves(j)
  const must = (next: Rack | null): void => {
    if (!next) throw new Error(`stuck at ${j.id}`)
    r = next
    expect(Math.max(...r.n)).toBeLessThanOrEqual(ROOM)
    expect(r.n.reduce((sum, n, i) => sum + n * worth(many, i), 0)).toBe(all(j)) // LO §7: the invariant
  }
  for (let i = many - 1; i > 0; i--) if ((r.n[i] ?? 0) > 9) must(strap(r, i))
  const want = digits(j.want, many)
  // From the ones up.
  for (let at = many - 1; at >= 0; at--) {
    const need = want[at] ?? 0
    while ((r.n[at] ?? 0) < need) {
      let from = at - 1
      while (r.n[from] === 0) from--
      for (let k = from; k < at; k++) must(breakOpen(r, k))
    }
    if (need) must(rope(r, at, need))
  }
  // A shelf that lent one after it was roped has fewer that stay, and never fewer than go.
  expect(Math.min(...stays(r))).toBeGreaterThanOrEqual(0)
  digits(left(r), many).forEach((d, i) => {
    r = write(r, i, d)
  })
  return r
}

describe('the rounds (LO §4)', () => {
  it('LO-15, LO-16: keep every promise of their level', () => {
    for (const level of LEVELS)
      for (const j of ROUNDS.pool(level)) {
        const many = shelves(j)
        const [start, came] = [digits(j.start, many), digits(j.came, many)]
        const down = taking(all(j), j.want, many)
        const up = adding(j.start, j.came, many)
        // Counted again, column by column, with nothing of the round's own.
        let [borrows, carries, owe, over] = [0, 0, 0, 0]
        for (let k = 0; k < many; k++) {
          const p = 10 ** k
          const d = (v: number): number => Math.floor(v / p) % 10
          owe = d(all(j)) - owe < d(j.want) ? 1 : 0
          over = d(j.start) + d(j.came) + over > 9 ? 1 : 0
          borrows += owe
          carries += over
        }
        const bad = [
          many !== (level === 1 ? 3 : 4),
          String(answer(j)).length !== many,
          answer(j) <= 0,
          String(all(j)).length !== many,
          j.start + j.came - j.want !== answer(j),
          start.some((d, i) => d + (came[i] ?? 0) > ROOM - 1),
          down.trades !== borrows,
          up.trades !== carries,
          level < 4 && j.came !== 0,
          level === 4 && (j.want !== 0 || j.came < 1000 || carries < 1 || carries > 3),
          level !== 4 && String(j.want).length !== many,
          level === 1 && borrows !== 1,
          level === 2 && (borrows < 2 || borrows > 3),
          level < 3 && /0/.test(`${String(j.start)}${String(j.want)}${String(answer(j))}`),
          // An empty shelf where a stack is needed: it lends, and has nothing to lend.
          level === 3 && !start.some((d, i) => d === 0 && i < many - 1 && down.small[i] === 9),
          level === 5 && (carries < 1 || borrows < 1),
        ]
        expect(bad.indexOf(true), `${String(level)}: ${j.id}`).toBe(-1)
      }
  })

  it('SH §9: every round can be done with what the rack does, and no shelf overflows', () => {
    for (const level of LEVELS)
      for (const j of ROUNDS.pool(level)) {
        const r = solve(j)
        expect(ready(j, r), j.id).toBe(true)
        expect(judge(j, r), j.id).toBe('right')
      }
  })

  it('starts each level with the round the spec gives', () => {
    expect(ROUNDS.fixed).toEqual({
      1: FIRST,
      2: '4352-1728',
      3: '3004-1258',
      4: '2467+1358',
      5: '2346+1875-2650',
    })
  })

  it('writes a sum as it is on paper, zeros and all', () => {
    expect(taking(3004, 1258, 4)).toMatchObject({
      result: [1, 7, 4, 6],
      small: [2, 9, 9, 14],
      trades: 3,
    })
    expect(taking(253, 127, 3).small).toEqual([null, 4, 13])
    expect(adding(2467, 1358, 4)).toMatchObject({ result: [3, 8, 2, 5], small: [null, 1, 1, null] })
    // Without a trade nothing is written over it.
    expect(taking(999, 111, 3)).toMatchObject({ small: [null, null, null], trades: 0 })
  })

  it('SH-21: no lesson uses a round’s numbers', () => {
    const taught = JSON.stringify(words.LESSONS).match(/\d+/g)?.map(Number) ?? []
    expect(taught.length).toBeGreaterThan(10)
    expect(Math.max(...taught)).toBeLessThan(100)
    for (const level of LEVELS)
      for (const j of ROUNDS.pool(level))
        expect(Math.min(j.start, ...[j.came, j.want].filter(Boolean))).toBeGreaterThan(99)
  })
})

describe('the rack (LO §2)', () => {
  const rack = (n: number[], goes = n.map(() => 0)): Rack => ({ n, goes, page: n.map(() => null) })
  it('LO-03, LO-05: breaks one that stays, and never onto ten or more', () => {
    expect(breakOpen(rack([2, 5, 3]), 1)?.n).toEqual([2, 4, 13])
    expect(breakOpen(rack([2, 5, 9]), 1)?.n).toEqual([2, 4, 19])
    expect(breakOpen(rack([2, 5, 10]), 1)).toBeNull()
    expect(breakOpen(rack([2, 5, 3]), 2)).toBeNull() // a crate is a crate
    expect(breakOpen(rack([2, 0, 3]), 1)).toBeNull()
    expect(breakOpen(rack([2, 5, 3], [0, 5, 0]), 1)).toBeNull() // all of them go
    expect(breakOpen(rack([2, 5, 3], [0, 4, 3]), 1)).toMatchObject({
      n: [2, 4, 13],
      goes: [0, 4, 3],
    })
  })
  it('LO-04: straps ten that stay, where the shelf over it has room', () => {
    expect(strap(rack([2, 4, 13]), 2)?.n).toEqual([2, 5, 3])
    expect(strap(rack([2, 4, 13], [0, 0, 4]), 2)).toBeNull()
    expect(strap(rack([2, 4, 10]), 2)?.n).toEqual([2, 5, 0])
    expect(strap(rack([2, 4, 9]), 2)).toBeNull()
    expect(strap(rack([12, 4, 3]), 0)).toBeNull()
    expect(strap(rack([2, 19, 10]), 2)).toBeNull()
  })
  it('LO-06: a blank wheel is before 0 and after 9, and a set one goes round', () => {
    const r = rack([2, 5, 3])
    expect(turn(r, 1, 1).page).toEqual([null, 0, null])
    expect(turn(r, 1, -1).page).toEqual([null, 9, null])
    expect(turn(write(r, 0, 9), 0, 1).page[0]).toBe(0)
    expect(turn(write(r, 0, 0), 0, -1).page[0]).toBe(9)
  })
  it('LO-09: what helps an empty shelf is the nearest over it that can be broken', () => {
    expect(helper(rack([2, 5, 3]), 2)).toBe(1)
    expect(helper(rack([3, 0, 0, 4]), 3)).toBe(0)
    expect(helper(rack([3, 2, 5], [0, 2, 0]), 2)).toBe(0)
    expect(helper(rack([2, 5, 3]), 0)).toBeNull()
  })
  it('LO-15: ties what is loose from the ones up, and it is still as many', () => {
    const r = rack([3, 8, 19, 15], [0, 0, 1, 0])
    const { racks, from } = tied(r)
    expect(racks.map((k) => k.n)).toEqual([
      [3, 8, 18, 15],
      [3, 8, 19, 5],
      [3, 9, 9, 5],
    ])
    expect(from).toEqual([3, 2])
    expect(racks.map(left)).toEqual([3995, 3995, 3995])
    // One ten can make the next: nineteen and one is twenty, and that is two.
    expect(tied(rack([1, 0, 19, 10])).racks.at(-1)?.n).toEqual([1, 2, 0, 0])
    expect(tied(rack([2, 5, 3])).from).toEqual([])
    for (const level of LEVELS)
      for (const j of ROUNDS.pool(level))
        expect(tied(freshRack(j)).racks.at(-1)?.n).toEqual(digits(all(j), shelves(j)))
  })
  it('judges the ship first and then the page, one either side', () => {
    const j = jobOf(1, FIRST)
    const page = (v: number): number[] => digits(v, 3)
    const go = (n: number[], goes: number[], v: number) => judge(j, { n, goes, page: page(v) })
    expect(go([2, 4, 13], [1, 2, 7], 126)).toBe('right')
    expect(go([2, 4, 13], [1, 2, 7], 127)).toBe('more')
    expect(go([2, 4, 13], [1, 2, 7], 125)).toBe('fewer')
    expect(go([2, 4, 13], [1, 2, 6], 126)).toBe('short')
    expect(go([2, 4, 13], [1, 2, 6], 127)).toBe('short')
    expect(go([2, 4, 13], [1, 2, 8], 126)).toBe('over')
    // LO-12: the page is held to its sum, and never to what a wrong ship left behind.
    expect(go([2, 4, 13], [1, 2, 6], 126)).toBe('short')
    // The same crates another way are the same crates.
    expect(go([1, 14, 13], [0, 12, 7], 126)).toBe('right')
    expect(sent({ n: [], goes: [0, 12, 7], page: [] })).toBe(127)
  })
})

/** The first round by keys alone, to `wrote`. */
function first(g: Stand, wrote: readonly number[] = [1, 2, 6]): void {
  g.press(/^Rope one more of the hundreds/)
  g.press(/^Rope one more of the tens/)
  g.press(/^Rope one more of the tens/)
  g.press('Break a row of ten into ten crates')
  for (let i = 0; i < 7; i++) g.press(/^Rope one more of the ones/)
  ;['hundreds', 'tens', 'ones'].forEach((s, i) => {
    for (let k = 0; k <= (wrote[i] ?? 0); k++) g.press(new RegExp(`^The page’s ${s}, one up`))
  })
}

describe('a round', () => {
  it('SH-33: by keys, each of which says what is there', () => {
    const g = open(part)
    expect(g.said()).toBe(
      'Send the crates. Write how many stay. There are 253 crates. The ship wants 127. On the shelves: 2 layers of a hundred, 5 rows of ten, 3 crates.',
    )
    expect(g.labels()).toContain(NAME.more(2, 0, 2))
    expect(g.all(/^Strap/)).toHaveLength(0) // LO-04: only where there are ten
    first(g)
    expect(g.work()).toEqual({ n: [2, 4, 13], goes: [1, 2, 7], page: [1, 2, 6] })
    expect(g.said()).toBe('The page says 1 2 6.')
    g.press('Submit')
    run(12)
    expect(g.line()).toBe(RESULT.right)
    expect(g.said()).toBe(
      `The ship wanted 127 and got them. 126 are on the shelves, and the page says so. ${RESULT.right}`,
    )
    expect(g.all(/crate|page|Rope/)).toHaveLength(0)
  })

  for (const [shape, window] of Object.entries({
    ...WINDOWS,
    low: [568, 320] as const,
    tiny: [360, 640] as const,
  }))
    it(`by drags and by taps, a finger on the rope, a stack and a wheel (${shape})`, () => {
      const g = open(part, { window })
      const row = (shelf: string) => {
        const k = more(g, shelf)
        return { x: k.x, y: k.middle[1], w: k.w * 2 }
      }
      const { x, y, w } = row('hundreds')
      // Far to the left takes them all in, and back to the right lets them go.
      g.drag([x + w - 4, y], [x + 2, y])
      expect(g.work<Rack>()?.goes).toEqual([2, 0, 0])
      g.drag([x + 4, y], [x + w - 6, y])
      expect(g.work<Rack>()?.goes).toEqual([0, 0, 0])
      run(1)
      // A tap on the first crate: that one and all to its right.
      g.tap([x + 6, y])
      expect(g.work<Rack>()?.goes).toEqual([2, 0, 0])
      // A stack that stays, dragged down a shelf.
      const tens = row('tens')
      const ones = row('ones')
      const low = window[1] * 0.02 + (ones.y - tens.y)
      g.drag([tens.x + 5, tens.y], [tens.x + 30, tens.y + low])
      expect(g.work<Rack>()?.n).toEqual([2, 4, 13])
      expect(g.said()).toBe('A row of ten breaks into ten crates. The shelf has 13 crates.')
      run(1.5)
      // Ten crates back into one, on its button.
      g.tap(g.key('Strap ten crates into a row of ten').middle)
      expect(g.work<Rack>()?.n).toEqual([2, 5, 3])
      run(1.5)
      g.tap(g.key('Break a row of ten into ten crates').middle)
      expect(g.work<Rack>()?.n).toEqual([2, 4, 13])
      // The wheels: over the middle one more, under it one less, and a drag goes with the finger.
      const up = g.key(/^The page’s hundreds, one up/)
      const down = g.key(/^The page’s hundreds, one down/)
      const top = [up.middle[0], up.y + 10] as const
      const foot = [up.middle[0], down.y + down.h - 10] as const
      g.tap(top)
      g.tap(top)
      expect(g.work<Rack>()?.page).toEqual([1, null, null])
      g.tap(foot)
      expect(g.work<Rack>()?.page).toEqual([0, null, null])
      g.drag(top, [top[0], top[1] + 160])
      const dragged = g.work<Rack>()?.page[0] ?? 0
      expect(dragged).toBeGreaterThan(0)
      g.press(/^The page’s hundreds, one up/)
      expect(g.work<Rack>()?.page[0]).toBe((dragged + 1) % 10)
    })

  it('LO-02: a tap on the knob sends none', () => {
    const g = open(part, {
      window: WINDOWS.wide,
      kept: at(1, FIRST, [2, 5, 3], [2, 0, 0], [null, null, null]),
    })
    const { x, middle } = more(g, 'hundreds')
    g.tap([x + 12, middle[1]])
    expect(g.work<Rack>()?.goes).toEqual([0, 0, 0])
  })

  it('LO-09: past the last crate the shelf rattles, and Break over it wiggles, wanted or not', () => {
    for (const goes of [
      [0, 0, 3],
      [2, 5, 3],
    ]) {
      const g = open(part, { kept: at(1, FIRST, [2, 5, 3], goes, [null, null, null]) })
      const was = g.wrote.length
      const label = (): string => g.root.getElementById('art')?.innerHTML ?? ''
      const calm = label()
      g.press(/^Rope one more of the ones/)
      expect(g.said()).toBe(goes[1] === 5 ? NAME.last : NAME.empty)
      expect(label()).not.toBe(calm)
      if (goes[1] !== 5) expect(label()).toContain('#fbc84a"') // the wiggling one has a bright edge
      expect(g.wrote.length).toBe(was) // nothing was made
      run(2)
      expect(label()).not.toContain('#fbc84a"')
      // What helps stays red until something on the rack changes.
      expect(label() === calm).toBe(goes[1] === 5)
      if (goes[1] !== 5) {
        expect(label()).toContain('fill="#d9562f"')
        g.press(/^Rope one fewer of the ones/)
        expect(label()).not.toContain('fill="#d9562f"')
      }
      g.game.stop()
    }
    // By a finger: on past the first one.
    const g = open(part, {
      window: WINDOWS.wide,
      kept: at(1, FIRST, [2, 5, 3], [0, 0, 3], [null, null, null]),
    })
    const { x, middle } = more(g, 'ones')
    g.drag([x + 16, middle[1]], [x - 40, middle[1]])
    expect(g.said()).not.toBe('')
    expect(g.played).toContain('wobble')
  })

  it('LO-05: Break is dead where the shelf under it is full, and all that go can’t be broken', () => {
    const g = open(part, { kept: at(1, FIRST, [2, 4, 13], [2, 0, 0], [null, null, null]) })
    expect(g.key('Break a row of ten into ten crates').node.disabled).toBe(true)
    expect(g.key('Break a layer of a hundred into ten rows of ten').node.disabled).toBe(true)
    // LO-04: with ten to tie on it as well, the shelf has only the strap.
    const both = open(part, { kept: at(1, FIRST, [1, 14, 13], [0, 0, 0], [null, null, null]) })
    expect(both.all('Break a row of ten into ten crates')).toHaveLength(0)
    expect(both.key('Strap ten rows of ten into a layer of a hundred').node.disabled).toBe(false)
  })

  it('LO-05: asked for what there is no room for, a shelf rattles and nothing moves', () => {
    const j = ROUNDS.pool(4).find((q) => Math.floor(all(q) / 10) % 10 === 0 && all(q) % 1000 > 199)
    if (!j) throw new Error('no such round')
    const [a = 0, b = 0, , d = 0] = digits(all(j), 4)
    const n = [a, b - 2, 19, 10 + d]
    const blank = [null, null, null, null]
    const g = open(part, { window: WINDOWS.wide, kept: at(4, j.id, n, [0, 0, 0, 0], blank) })
    const ones = g.key('Strap ten crates into a row of ten')
    expect(ones.node.disabled).toBe(true)
    g.tap(ones.middle)
    expect(g.work<Rack>()?.n).toEqual(n)
    expect(g.said()).toBe(NAME.full(1))
    // With the tens tied there is room.
    run(1)
    g.tap(g.key('Strap ten rows of ten into a layer of a hundred').middle)
    run(1)
    g.tap(g.key('Strap ten crates into a row of ten').middle)
    expect(g.work<Rack>()?.n).toEqual([a, b - 1, 10, d])
  })

  it('a window that turns in the middle of a lift puts the stack back', () => {
    const g = open(part, { window: WINDOWS.wide })
    const { x, middle } = more(g, 'tens')
    g.send('down', [x + 5, middle[1]])
    g.send('move', [x + 8, middle[1] + 20])
    g.send('move', [x + 20, middle[1] + 60])
    const html = (): string => g.root.getElementById('art')?.innerHTML ?? ''
    expect(html()).toContain('opacity=".25"')
    window.dispatchEvent(new Event('resize'))
    run(0.2)
    expect(html()).not.toContain('opacity=".25"')
    g.send('up', [x + 20, middle[1] + 60])
    expect(g.work<Rack>()?.n).toEqual([2, 5, 3])
  })

  it('LO-03, LO-15: where crates only come in there is no ship, no rope and no crowbar', () => {
    const g = open(part, { kept: kept(4, '2467+1358') })
    expect(g.line()).toBe(words.OPENINGS.came)
    expect(g.all(/^(Break|Rope)/)).toHaveLength(0)
    expect(g.all(/^Strap/)).toHaveLength(2)
    expect(art(g)).toContain('Came in+1,358on the shelves now')
    run(2)
    g.press('Strap ten crates into a row of ten')
    g.press('Strap ten rows of ten into a layer of a hundred')
    expect(g.work<Rack>()?.n).toEqual([3, 8, 2, 5])
    expect(g.all(/^Strap/)).toHaveLength(0)
    ;[3, 8, 2, 5].forEach((d, i) => {
      const { node } = g.all(/one up/)[i]!
      node.dispatchEvent(new KeyboardEvent('keydown', { key: String(d), bubbles: true })) // CW-03
    })
    expect(g.work<Rack>()?.page).toEqual([3, 8, 2, 5])
    g.press('Submit')
    run(12)
    expect(g.line()).toBe(RESULT.all)
  })

  it('LO-07, LO-08: Submit waits for every wheel and the ship, and nothing counts what stays', () => {
    const page = [1, 2, 6]
    for (const [goes, wrote, live] of [
      [[0, 0, 0], page, false],
      [[1, 0, 0], [1, 2, null], false],
      [[1, 0, 0], page, true],
    ] as const) {
      const g = open(part, { kept: at(1, FIRST, [2, 4, 13], [...goes], [...wrote]) })
      expect(g.key('Submit').node.disabled).toBe(!live)
      run(1)
      expect(art(g)).not.toMatch(/13|You|Wanted|Left/)
      g.game.stop()
    }
  })
})

describe('the result (LO §3)', () => {
  const N = [2, 4, 13]
  const GO = [1, 2, 7]
  for (const [name, goes, wrote, line, why] of [
    ['right', GO, [1, 2, 6], RESULT.right, null],
    ['short', [1, 2, 3], [1, 3, 0], RESULT.short, /You sent.*Wanted.*Should stay/],
    ['over', [1, 3, 7], [1, 1, 6], RESULT.over, /You sent.*Wanted.*Should stay/],
    ['more', GO, [1, 3, 6], RESULT.more, /You wrote.*Left/],
    ['fewer', GO, [1, 2, 4], RESULT.fewer, /You wrote.*Left/],
  ] as const)
    it(`${name}: says so, and shows the sum in columns`, () => {
      for (const window of [WINDOWS.wide, WINDOWS.tall, [568, 320]] as const) {
        const g = open(part, { window, kept: at(1, FIRST, N, [...goes], [...wrote]) })
        g.press('Submit')
        run(3)
        expect(g.root.getElementById('art')?.innerHTML).not.toMatch(/NaN|undefined/)
        g.tap([200, 200])
        run(0.5)
        expect(g.line()).toBe(line)
        expect(art(g)).toMatch(/hundreds|100/)
        if (why) expect(art(g)).toMatch(why)
        else expect(art(g)).not.toMatch(/You (sent|wrote)/)
        g.game.stop()
      }
    }, 20_000)

  it('LO-10: at level 4 nothing is left: the row is all there are, and so is the line', () => {
    for (const [page, line] of [
      [[3, 8, 1, 5], RESULT.allFewer],
      [[3, 9, 2, 5], RESULT.allMore],
    ] as const) {
      const g = open(part, {
        calm: true,
        kept: at(4, '2467+1358', [3, 7, 11, 15], [0, 0, 0, 0], [...page]),
      })
      g.press('Submit')
      run(12)
      expect(g.line()).toBe(line)
      expect(line).not.toContain('left')
      expect(art(g)).toMatch(/You wrote.*In all/)
      expect(art(g)).not.toContain(words.LABEL.left)
      g.game.stop()
    }
  })

  it('LO-12: a wheel that is still turning at Submit shows the digit that is judged', () => {
    for (const window of Object.values(WINDOWS)) {
      const g = open(part, { window, kept: at(1, FIRST, [2, 4, 13], [1, 2, 7], [1, 2, 5]) })
      const shows = (): (string | null)[] =>
        [...g.root.querySelectorAll('[data-wheel]')].map((w) => {
          // The digit in the middle of the wheel is the one that isn't faded or squeezed.
          const [now] = [...w.querySelectorAll('g[opacity]')].toSorted(
            (a, b) => Number(b.getAttribute('opacity')) - Number(a.getAttribute('opacity')),
          )
          expect(now?.getAttribute('opacity')).toBe('1.00')
          return now?.textContent ?? null
        })
      expect(shows()).toEqual(['1', '2', '5'])
      const ones = g.key(/^The page’s ones, one up/).node
      ones.click()
      g.key('Submit').node.click()
      run(0.1)
      expect(shows()).toEqual(['1', '2', '6'])
      run(12)
      expect(shows()).toEqual(['1', '2', '6'])
      expect(g.line()).toBe(RESULT.right)
      g.game.stop()
    }
  })

  it('LO-12: when the ship is wrong the page is ticked by its sum, and no shelf is counted', () => {
    // 123 went, so 130 are really there. The page says 253 − 127 =.
    for (const [wrote, ticks, told] of [
      [[1, 2, 6], 3, 'The sum on the page is right.'],
      [[1, 3, 0], 1, 'The sum on the page comes to 126, and the page says 130.'],
    ] as const) {
      const g = open(part, {
        window: WINDOWS.wide,
        kept: at(1, FIRST, N, [1, 2, 3], [...wrote]),
      })
      g.press('Submit')
      const html = (): string => g.root.getElementById('art')?.innerHTML ?? ''
      for (let t = 0; t < 8; t += 0.25) {
        run(0.25)
        // Each count stands on a disc of its own.
        expect(html()).not.toMatch(/<ellipse[^>]*fill="#fffaf0"[^>]*stroke="#6e4a1c"/)
      }
      expect(html().match(/fill="#2f9e44"/g)).toHaveLength(ticks)
      expect(g.said()).toBe(`The ship wanted 127 and got 123. ${told} ${RESULT.short}`)
      g.game.stop()
    }
  })

  it('LO-15: a page that is right without strapping is right, and what is loose is strapped first', () => {
    for (const [level, id, n, goes, wrote, line] of [
      [4, '2467+1358', [3, 7, 11, 15], [0, 0, 0, 0], [3, 8, 2, 5], RESULT.all],
      [5, '2346+1875-2650', [3, 11, 11, 11], [2, 6, 5, 0], [1, 5, 7, 1], RESULT.right],
    ] as const) {
      const g = open(part, { kept: at(level, id, [...n], [...goes], [...wrote]) })
      g.press('Submit')
      let banded = 0
      for (let t = 0; t < 7; t += 0.1) {
        run(0.1)
        banded += g.root.getElementById('art')?.innerHTML.includes('stroke="#7fd0c6"') ? 1 : 0
      }
      expect(banded).toBeGreaterThan(2)
      g.tap([200, 200])
      run(0.5)
      expect(g.line()).toBe(line)
      g.game.stop()
    }
  })

  it('SH-04, SH-34: comes to the same end hurried, or with reduce motion on', () => {
    for (const [level, id, n, goes, wrote] of [
      [1, FIRST, N, GO, [1, 2, 6]],
      [1, FIRST, N, GO, [1, 2, 4]],
      [1, FIRST, N, GO, [1, 5, 6]],
      [1, FIRST, N, [2, 2, 7], [0, 2, 6]],
      [5, '2346+1875-2650', [3, 11, 11, 11], [2, 6, 5, 0], [1, 5, 7, 1]],
    ] as const) {
      const end = (calm: boolean, hurried: boolean): string => {
        const g = open(part, { calm, kept: at(level, id, [...n], [...goes], [...wrote]) })
        g.press('Submit')
        if (hurried) {
          run(0.8)
          g.tap([200, 300])
        }
        run(hurried ? 1 : 12)
        const html = g.root.getElementById('art')?.innerHTML ?? ''
        g.game.stop()
        return html
      }
      const whole = end(false, false)
      expect(end(false, true)).toBe(whole)
      expect(end(true, false)).toBe(whole)
    }
  }, 20_000)
})

describe('what things are called (TS-61)', () => {
  const { LABEL } = words
  const windows = [...Object.values(WINDOWS), [568, 320], [360, 640]] as const
  function layoutOf(window: readonly [number, number]): Layout {
    let got: Layout | null = null
    const spy = { ...OFFICE, room: (l: Layout) => ((got = l), '') }
    open({ open: (box, host) => openShop(box, host, spy) }, { window }).game.stop()
    if (!got) throw new Error('no layout')
    return got
  }
  const blank = [null, null, null, null]
  const LONG = '2346+1875-2650'

  it('LO-02, LO-03, LO-04, LO-15: the ropes, the buttons and the slip', () => {
    for (const window of windows) {
      const l = layoutOf(window)
      let g = open(part, { window, kept: at(1, FIRST, [2, 5, 3], [0, 0, 0], [null, null, null]) })
      clear(g, l, LABEL.pull, 3)
      clear(g, l, LABEL.break, 2)
      g.press(/^Rope one more of the tens/)
      run(1)
      clear(g, l, LABEL.pull, 2) // once some go it says how many
      g.game.stop()
      g = open(part, { window, kept: at(4, '2467+1358', [3, 7, 11, 15], [0, 0, 0, 0], blank) })
      expect(art(g)).not.toContain(LABEL.pull)
      clear(g, l, LABEL.strap, 2)
      clear(g, l, LABEL.here)
      clear(g, l, LABEL.came)
      clear(g, l, '+1,358')
      g.game.stop()
      // The strap and the crowbar on one shelf, and all three rows on the slip.
      g = open(part, { window, kept: at(5, LONG, [4, 1, 11, 11], [0, 0, 0, 0], blank) })
      clear(g, l, LABEL.pull, 4)
      clear(g, l, LABEL.strap, 2)
      clear(g, l, LABEL.break, 2)
      clear(g, l, LABEL.here)
      clear(g, l, LABEL.send)
      clear(g, l, '2,650')
      g.game.stop()
    }
  })

  it('LO-11: every row of the sum after a miss, in every window and with two sums', () => {
    for (const window of windows) {
      const l = layoutOf(window)
      for (const [level, id, n, goes, page, names] of [
        [1, FIRST, [2, 4, 13], [1, 2, 3], [1, 3, 0], [LABEL.wanted, LABEL.keeps, LABEL.sent]],
        [1, FIRST, [2, 4, 13], [1, 2, 7], [1, 2, 4], [LABEL.left, LABEL.wrote]],
        [4, '2467+1358', [3, 7, 11, 15], [0, 0, 0, 0], [3, 8, 1, 5], [LABEL.total, LABEL.wrote]],
        [
          5,
          LONG,
          [3, 11, 11, 11],
          [2, 6, 4, 0],
          [1, 5, 7, 1],
          [LABEL.wanted, LABEL.keeps, LABEL.sent],
        ],
        [5, LONG, [3, 11, 11, 11], [2, 6, 5, 0], [1, 5, 6, 1], [LABEL.left, LABEL.wrote]],
      ] as const) {
        const g = open(part, {
          window,
          calm: true,
          kept: at(level, id, [...n], [...goes], [...page]),
        })
        g.press('Submit')
        run(12)
        for (const name of names) clear(g, l, name)
        g.game.stop()
      }
    }
  })
})

describe('leaving and coming back', () => {
  it('SH-08: finds the rack, the ropes and the page as they were, and the boat doesn’t come again', () => {
    const work = { n: [4, 1, 11, 11], goes: [2, 0, 5, 0], page: [1, null, null, 1] }
    const g = open(part, { kept: kept(5, '2346+1875-2650', { work, begun: true }) })
    expect(g.work()).toEqual(work)
    expect(g.said()).toContain('There were 2,346 crates and 1,875 came. The ship wants 2,650.')
    const still = g.root.getElementById('art')?.innerHTML
    run(2)
    expect(g.root.getElementById('art')?.innerHTML).toBe(still)
  })

  it('starts again from what nobody can have made', () => {
    const j = jobOf(1, FIRST)
    const page = [null, null, null]
    for (const work of [
      { n: [2, 5, 4], goes: [0, 0, 0], page }, // one too many
      { n: [2, 5], goes: [0, 0], page: [null, null] },
      { n: [2, 3, 23], goes: [0, 0, 0], page },
      { n: [2, 5, 3], goes: [3, 0, 0], page },
      { n: [2, 5, 3], goes: [0, 0, 0], page: [10, null, null] },
      { n: [2.5, 0, 3], goes: [0, 0, 0], page },
      { n: 'all', goes: [0, 0, 0], page },
    ]) {
      expect(readRack(j, work)).toBeNull()
      const g = open(part, { kept: kept(1, FIRST, { work }) })
      expect(g.work()).toEqual(freshRack(j))
      expect(g.aside).toEqual([])
      g.game.stop()
    }
    // Where no ship is waiting nothing is roped.
    expect(
      readRack(jobOf(4, '2467+1358'), { n: [3, 8, 2, 5], goes: [1, 0, 0, 0], page: [1, 1, 1, 1] }),
    ).toBeNull()
  })
})

keepsTheRules('ledger-office', OFFICE, words, (g) => {
  g.all(/^Rope one more/)[0]?.node.click()
  for (const { node } of g.all(/one up/)) node.click()
})
