// specs/stalls/w04-ledger-office.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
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
import { keepsTheRules } from '../shop-rules.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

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
          level < 3 && /0/.test(`${String(j.start)}${String(j.want)}`),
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
      expect(label()).toBe(calm)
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
  })

  it('LO-03, LO-15: where crates only come in there is no ship, no rope and no crowbar', () => {
    const g = open(part, { kept: kept(4, '2467+1358') })
    expect(g.line()).toBe(words.OPENINGS.came)
    expect(g.all(/^(Break|Rope)/)).toHaveLength(0)
    expect(g.all(/^Strap/)).toHaveLength(2)
    expect(art(g)).toContain('Came in+1,358')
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
    ['short', [1, 2, 3], [1, 3, 0], RESULT.short, /You sent.*Wanted/],
    ['over', [1, 3, 7], [1, 1, 6], RESULT.over, /You sent.*Wanted/],
    ['more', GO, [1, 3, 6], RESULT.more, /You wrote.*Left/],
    ['fewer', GO, [1, 2, 4], RESULT.fewer, /You wrote.*Left/],
  ] as const)
    it(`${name}: says so, and shows the sum in columns`, () => {
      for (const window of [WINDOWS.wide, WINDOWS.tall, [568, 320]] as const) {
        const g = open(part, { window, kept: at(1, FIRST, N, [...goes], [...wrote]) })
        g.press('Submit')
        run(3)
        expect(g.root.getElementById('art')?.innerHTML).not.toMatch(/NaN|undefined/)
        run(9)
        expect(g.line()).toBe(line)
        expect(art(g)).toMatch(/hundreds|100/)
        if (why) expect(art(g)).toMatch(why)
        else expect(art(g)).not.toMatch(/You (sent|wrote)/)
        g.game.stop()
      }
    }, 20_000)

  it('says the ship was short though the page is what’s really left (PT-04)', () => {
    const g = open(part, { kept: at(1, FIRST, N, [1, 2, 3], [1, 3, 0]) })
    g.press('Submit')
    run(12)
    expect(g.said()).toBe(
      `The ship wanted 127 and got 123. 130 are on the shelves, and the page says so. ${RESULT.short}`,
    )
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
        run(12)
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
