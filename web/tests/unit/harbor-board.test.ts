// specs/stalls/w04-harbor-board.md
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import * as part from '../../src/stalls/harbor-board/open.ts'
import {
  answer,
  call,
  numbers,
  orders,
  result,
  ROUNDS,
  squares,
  type Line,
} from '../../src/stalls/harbor-board/rounds.ts'
import { HARBOR } from '../../src/stalls/harbor-board/view.ts'
import { differ } from '../../src/stalls/harbor-board/why.ts'
import * as words from '../../src/stalls/harbor-board/words.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { inWords, NAME, RESULT } = words
const L2 = ROUNDS.fixed[2] // 3150 4318 ???? 4902/0247
const L5 = ROUNDS.fixed[5] // 52180 52??? 52??? 52900/023568
type Work = { on: (number | null)[] }
const on = (g: Stand): (number | null)[] | undefined => g.work<Work>()?.on
const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
const at = (level: number, id: string, on: (number | null)[]) => kept(level, id, { work: { on } })
const can = (g: Stand, d: number) => g.key(NAME.can(d)).middle
const square = (g: Stand, name: string) => g.key(new RegExp(`the ${name} on|The ${name} on`)).middle
const line = (level: 1 | 2 | 3 | 4 | 5, id: string): Line =>
  ROUNDS.pool(level).find((l) => l.id === id)!
/** What a line says once it is painted, read here without the shop's own sums. */
const read = (l: Line, digits: readonly number[]): number[] => {
  const left = [...digits]
  return l.id
    .split('/')[0]!
    .split(' ')
    .map((s) =>
      parseInt(
        s.replace(/\?/g, () => String(left.shift())),
        10,
      ),
    )
}

describe('the lines (HB §4)', () => {
  it('HB-15, HB-16, HB-23: keep every promise of their level', () => {
    for (const level of LEVELS)
      for (const l of ROUNDS.pool(level)) {
        const given = l.ships.flatMap((s) => (s.kind === 'given' ? [s.n] : []))
        const fresh = l.ships.filter((s) => s.kind === 'new').length
        const ways = orders(l.cans)
        const count = { right: 0, big: 0, small: 0 }
        let clash = false
        let zero = false
        for (const o of ways) {
          const all = read(l, o)
          const rises = all.every((n, i) => i === 0 || all[i - 1]! < n)
          const how = result(call(l, all))
          if ((how === 'right') !== rises) clash = true
          count[how] += 1
          if (new Set(all).size !== all.length) clash = true
          if (all.some((n) => [4635, 4652, 4006, 999, 1000].includes(n))) clash = true
          if (rises && level < 5 && o[0] === 0) zero = true
        }
        const bad = [
          clash,
          zero,
          given.some((n, i) => i > 0 && n <= given[i - 1]!),
          l.ships.length !== (level === 1 ? 3 : 4),
          fresh !== (level === 5 ? 2 : 1),
          l.cans.length !== squares(l),
          count.right === 0,
          count.right * 3 > ways.length,
          level === 5 && new Set(l.cans).size !== 6, // so the two new ones are never the same
          level < 5 && (count.big === 0 || count.small === 0),
          level === 5 && count.right < 12,
          l.ships[0]!.kind === 'new' || l.ships.at(-1)!.kind === 'new',
        ]
        expect(bad.indexOf(true), `${String(level)}: ${l.id}`).toBe(-1)
      }
  })

  it('has in each level what is new there', () => {
    const near = (l: Line): [number, number] => {
      const i = l.ships.findIndex((s) => s.kind === 'new')
      const [a, b] = [l.ships[i - 1], l.ships[i + 1]]
      return [a?.kind === 'given' ? a.n : 0, b?.kind === 'given' ? b.n : 0]
    }
    for (const level of LEVELS)
      for (const l of ROUNDS.pool(level)) {
        const [low, high] = near(l)
        const inWord = l.ships.filter((s) => s.kind === 'given' && s.inWords).length
        const th = (n: number): number => Math.floor(n / 1000)
        const ok = {
          1: () => low > 99 && high < 1000 && l.cans.length === 3 && !l.cans.includes(0),
          2: () => low > 999 && high < 10000 && th(low) === th(high) && l.cans.includes(th(low)),
          3: () => low < 1000 && high > 999 && l.cans.includes(0),
          4: () => inWord === 2 && low > 999 && high < 10000,
          5: () => {
            const all = l.id.split('/')[0]!.split(' ')
            const start = all[1]!.slice(0, -3)
            return all.every((s) => s.length === start.length + 3 && s.startsWith(start))
          },
        }[level]()
        expect(ok && (level === 4 || inWord === 0), `${String(level)}: ${l.id}`).toBe(true)
      }
  })

  it('starts each level with the line the spec gives', () => {
    expect(ROUNDS.fixed).toEqual({
      1: '415 ??? 760/258',
      2: '3150 4318 ???? 4902/0247',
      3: '987 ???? 1204 1240/0119',
      4: '6050w ???? 6500w 7210/0167',
      5: '52180 52??? 52??? 52900/023568',
    })
    expect(answer(line(1, ROUNDS.fixed[1]))).toEqual([5, 2, 8])
  })

  it('reads a zero in front as what it is, and is exact one step either side', () => {
    const l = line(2, L2)
    expect(numbers(l, [0, 4, 7, 2])).toEqual([3150, 4318, 472, 4902])
    const how = (n: number) => result(call(l, [3150, 4318, n, 4902]))
    expect(how(4317)).toBe('small')
    expect(how(4319)).toBe('right')
    expect(how(4901)).toBe('right')
    expect(how(4903)).toBe('big')
  })

  it('HB-10, HB-13: calls from the smallest, and says who bumps whom', () => {
    const one = line(2, L2)
    expect(call(one, [3150, 4318, 7024, 4902])).toEqual({
      out: [0, 1],
      miss: { called: 3, bumped: 2, aground: 2 },
    })
    expect(call(one, [3150, 4318, 3500, 4902])).toEqual({
      out: [0],
      miss: { called: 2, bumped: 1, aground: 2 },
    })
    const two = line(5, L5)
    // The two new ones the wrong way round: the second is called first, and it is the one in front that is bigger.
    expect(call(two, [52180, 52608, 52235, 52900])).toEqual({
      out: [0],
      miss: { called: 2, bumped: 1, aground: 2 },
    })
    expect(call(two, [52180, 52235, 52986, 52900])).toEqual({
      out: [0, 1],
      miss: { called: 3, bumped: 2, aground: 2 },
    })
    expect(call(two, [52180, 52023, 52608, 52900]).miss).toEqual({
      called: 1,
      bumped: 0,
      aground: 1,
    })
    // The wrong way round, and both more than the one behind them: that one is called first.
    expect(call(two, [52180, 52986, 52953, 52900]).miss).toEqual({
      called: 3,
      bumped: 2,
      aground: 2,
    })
    // Whatever is painted, what the keeper says of the two that meet is so.
    for (const level of LEVELS)
      for (const l of ROUNDS.pool(level).slice(0, 12))
        for (const o of orders(l.cans)) {
          const all = numbers(l, o)
          const { miss } = call(l, all)
          if (!miss) continue
          expect(all[miss.bumped]!).toBeGreaterThan(all[miss.called]!)
          expect(miss.bumped).toBe(miss.called - 1)
          expect(l.ships[miss.aground]?.kind).toBe('new')
        }
  })

  it('HB-11: finds the first place where two numbers differ', () => {
    expect(differ('4,318', '4,702')).toBe(2)
    expect(differ('987', '1,091')).toBe(3)
    expect(differ('987', '0,911')).toBe(1)
    expect(differ('52,608', '52,609')).toBe(0)
  })

  it('HB-17: says numbers in words, with no "and"', () => {
    expect(inWords(4702)).toBe('four thousand, seven hundred two')
    expect(inWords(4318)).toBe('four thousand, three hundred eighteen')
    expect(inWords(6050)).toBe('six thousand, fifty')
    expect(inWords(6500)).toBe('six thousand, five hundred')
    expect(inWords(7000)).toBe('seven thousand')
    expect(inWords(472)).toBe('four hundred seventy-two')
    expect(inWords(52900)).toBe('fifty-two thousand, nine hundred')
    expect(inWords(317449)).toBe('three hundred seventeen thousand, four hundred forty-nine')
    expect(inWords(20)).toBe('twenty')
    expect(inWords(7)).toBe('seven')
  })
})

describe('painting (HB §2)', () => {
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`HB-02: a can is dragged to a square, and tapped to another (${shape})`, () => {
      const g = open(part, { window, kept: kept(2, L2) })
      expect(g.key('Submit').node.disabled).toBe(true)
      g.drag(can(g, 4), square(g, 'thousands'))
      expect(on(g)).toEqual([2, null, null, null])
      expect(g.said()).toBe('On the new boat: 4, empty, empty, empty.')
      g.tap(can(g, 7))
      expect(on(g)).toEqual([2, null, null, null]) // it stands out, and waits
      expect(g.said()).toBe(NAME.held(7))
      g.tap(square(g, 'hundreds'))
      expect(on(g)).toEqual([2, 3, null, null])
      g.tap(square(g, 'ones')) // a square first, and then a can
      g.tap(can(g, 0))
      expect(on(g)).toEqual([2, 3, null, 0])
      g.drag(can(g, 2), square(g, 'tens'))
      expect(on(g)).toEqual([2, 3, 1, 0])
      expect(g.key('Submit').node.disabled).toBe(false)
    })

  it('HB-02: a digit changes places with another, and goes back to its can', () => {
    const g = open(part, { kept: at(2, L2, [2, 3, 1, 0]) })
    g.drag(square(g, 'hundreds'), square(g, 'ones'))
    expect(on(g)).toEqual([2, 0, 1, 3])
    g.tap(square(g, 'thousands'))
    g.tap(square(g, 'tens'))
    expect(on(g)).toEqual([1, 0, 2, 3])
    // Down to the quay where the cans are.
    const [x, y] = g.key(NAME.off(4)).middle
    g.drag(square(g, 'tens'), [x + 60, y])
    expect(on(g)).toEqual([1, 0, null, 3])
    expect(g.key('Submit').node.disabled).toBe(true)
    // A tap on its empty can does it too.
    g.tap(g.key(NAME.off(7)).middle)
    expect(on(g)).toEqual([1, 0, null, null])
    // One let go over the water stays where it was.
    g.drag(square(g, 'hundreds'), [380, 110])
    expect(on(g)).toEqual([1, 0, null, null])
  })

  it('HB-02: another can’s paint over a digit sends that one back', () => {
    const g = open(part, { kept: at(2, L2, [2, null, null, null]) })
    g.drag(can(g, 7), square(g, 'thousands'))
    expect(on(g)).toEqual([3, null, null, null])
    expect(g.labels()).toContain(NAME.can(4))
    expect(g.labels()).toContain(NAME.off(7))
  })

  it('SH-02: a can let go beside the ship, or taken away from the finger, is back in its place', () => {
    const g = open(part, { kept: kept(2, L2) })
    g.drag(can(g, 7), [200, 120])
    expect(on(g)).toEqual([null, null, null, null])
    g.send('down', can(g, 7))
    g.send('move', square(g, 'ones'))
    g.send('cancel', square(g, 'ones'))
    expect(on(g)).toEqual([null, null, null, null])
    const seven = can(g, 7)
    g.tap(seven)
    g.tap(seven) // and put down
    expect(g.said()).toBe(NAME.dropped)
    g.tap(square(g, 'ones'))
    expect(on(g)).toEqual([null, null, null, null])
  })

  it('SH-31: the nearest square and the nearest can have the finger, in the lowest window and the narrowest too', () => {
    for (const window of [
      [568, 320],
      [640, 360],
      [600, 500],
      [320, 568],
      [360, 640],
      WINDOWS.wide,
      WINDOWS.small,
    ] as const) {
      const g = open(part, { window, kept: kept(5, L5) })
      const cans = g.all(/^Can of paint/).map((k) => k.middle)
      const spots = g.all(/^The .* new boat, empty$/).map((k) => k.middle)
      expect(cans).toHaveLength(6)
      expect(spots).toHaveLength(6)
      cans.forEach(([x, y], i) => {
        const [sx, sy] = spots[i]!
        g.tap([x + 5, y + 6])
        g.tap([sx + (i % 2 ? 4 : -4), sy + 7])
      })
      expect(on(g), String(window)).toEqual([0, 1, 2, 3, 4, 5])
      g.game.stop()
    }
  }, 20_000)

  it('HB-20: asks for numbers where two ships are new, and for a number where one is', () => {
    for (const level of LEVELS) {
      const g = open(part, { kept: kept(level, ROUNDS.fixed[level]) })
      expect(g.line(), String(level)).toBe(level === 5 ? words.OPENING_TWO : words.OPENING)
      g.game.stop()
    }
  })

  it('SH-33: every move can be made with the keys, which say what is where', () => {
    const g = open(part, { kept: kept(5, L5) })
    expect(g.said()).toBe(
      'Smallest goes first. Paint numbers that fit. In line, from the way out: 52,180, a boat with no number, a boat with no number and 52,900. The cans: 0, 2, 3, 5, 6 and 8.',
    )
    expect(g.labels()).toContain('The hundreds on the first new boat, empty')
    g.press(NAME.can(2))
    expect(g.labels()).toContain(NAME.down(2))
    g.press('Paint 2 in the tens on the second new boat')
    expect(on(g)).toEqual([null, null, null, null, 1, null])
    expect(g.said()).toBe(
      'On the first new boat: 5, 2, empty, empty, empty. On the second new boat: 5, 2, empty, 2, empty.',
    )
    g.press('The tens on the second new boat, 2')
    expect(g.labels()).toContain(NAME.leave(1))
    g.press('Change places with the hundreds on the first new boat')
    expect(on(g)).toEqual([1, null, null, null, null, null])
    g.press(NAME.off(2))
    expect(on(g)).toEqual([null, null, null, null, null, null])
  })

  it('PT-02: nothing before Submit says whether it fits', () => {
    for (const o of [
      [2, 3, 1, 0],
      [3, 0, 1, 2],
    ]) {
      const g = open(part, { kept: at(2, L2, o) })
      run(1)
      expect(art(g)).not.toMatch(/[<>=]/)
      g.game.stop()
    }
  })

  it('HB §4: at level 4 the neighbors’ numbers are in words only', () => {
    const g = open(part, { window: WINDOWS.wide, kept: kept(4, ROUNDS.fixed[4]) })
    expect(art(g).replaceAll(' ', '')).toContain('sixthousand,fifty')
    expect(art(g)).not.toContain('6,050')
    expect(art(g)).toContain('7,210')
    g.game.stop()
    // Nor once it is painted, as HB-07 has it. The result writes them.
    const done = open(part, {
      window: WINDOWS.wide,
      kept: at(4, ROUNDS.fixed[4], [2, 1, 0, 3]),
    })
    run(1)
    expect(art(done)).not.toMatch(/6,050|6,500|[<>]/)
    done.press('Submit')
    run(12)
    expect(art(done)).toContain('6,050<6,107<6,500')
  })

  it('HB-02: a can is let go by where it hangs or by the finger under it', () => {
    for (const window of [WINDOWS.wide, WINDOWS.square, WINDOWS.tall] as const)
      for (const down of [0, 40]) {
        const g = open(part, { window, kept: kept(5, L5) })
        const spots = g.all(/^The .* new boat, empty$/).map((k) => k.middle)
        // The second square of each ship: 40 dp lower, the picture of the can is on it.
        for (const [d, q] of [
          [5, 1],
          [8, 4],
        ] as const)
          g.drag(can(g, d), [spots[q]![0], spots[q]![1] + down])
        expect(on(g), `${String(window)} ${String(down)}`).toEqual([null, 3, null, null, 5, null])
        g.game.stop()
      }
  })

  it('SH-02: a can that is only lifted and put back paints nothing', () => {
    for (const window of [WINDOWS.wide, WINDOWS.square, WINDOWS.tall, [568, 320]] as const) {
      const g = open(part, { window, kept: kept(2, L2) })
      const [x, y] = can(g, 7)
      g.drag([x, y], [x + 12, y - 4])
      expect(on(g), String(window)).toEqual([null, null, null, null])
      g.game.stop()
    }
  })

  it('HB-06: the squares are as big as four ships in a row let them be', () => {
    for (const [window, wide] of [
      [WINDOWS.wide, 32],
      [WINDOWS.square, 34],
      [WINDOWS.tablet, 40],
    ] as const) {
      const g = open(part, { window, kept: kept(5, L5) })
      const box = g.root.querySelector('#art rect[stroke-dasharray]')!
      const [, , w] = g.root.getElementById('art')!.getAttribute('viewBox')!.split(' ').map(Number)
      const dp = window[0] / w!
      expect(Number(box.getAttribute('width')) * dp, String(window)).toBeGreaterThan(wide)
      expect(Number(box.getAttribute('height')) * dp, String(window)).toBeGreaterThan(48)
      g.game.stop()
    }
  })

  it('draws only the hand while something is on its way', () => {
    const g = open(part, { window: WINDOWS.wide, kept: kept(2, L2) })
    const [x, y] = can(g, 7)
    g.send('down', [x, y])
    g.send('move', [x, y - 20])
    run(0.1)
    const parts = [...g.root.querySelectorAll('#art path')]
    for (let i = 0; i < 8; i++) g.send('move', [x + i * 2, y - 24])
    run(0.2)
    expect(parts.every((n) => n.isConnected)).toBe(true)
    // Over a square the new boat lights up, and the others stay as they were.
    g.send('move', square(g, 'ones'))
    expect(parts.filter((n) => !n.isConnected).length).toBeLessThan(parts.length / 2)
    // A second finger changes nothing, and neither does a window that turns meanwhile.
    g.send('down', can(g, 0), 'art', { pointerId: 2, isPrimary: false })
    g.send('up', square(g, 'tens'), 'art', { pointerId: 2, isPrimary: false })
    window.dispatchEvent(new Event('resize'))
    g.send('up', square(g, 'ones'))
    expect(on(g)).toEqual([null, null, null, 3])
  })
})

describe('the result (HB §3)', () => {
  /** Played to its end. */
  const end = (level: number, id: string, o: number[]): Stand => {
    const g = open(part, { kept: at(level, id, o) })
    g.press('Submit')
    run(12)
    return g
  }

  it('right: they all go out, and the line is written as math', () => {
    const g = end(2, L2, [2, 3, 1, 0])
    expect(g.line()).toBe(RESULT.right)
    expect(g.said()).toBe(`Out they go: 3,150, 4,318, 4,720 and 4,902. ${RESULT.right}`)
    expect(art(g)).toContain('4,318<4,720<4,902')
    expect(g.all(/paint|Paint|ship/)).toHaveLength(0)
  })

  it('HB §3: a miss names the boat whose number it is about, so that no digit is meant', () => {
    expect(RESULT.big).toBe('Not yet. The boat behind has a smaller number.')
    expect(RESULT.small).toBe('Not yet. The boat in front has a bigger number.')
  })

  it('too big: the ship behind bumps it', () => {
    const g = end(2, L2, [3, 0, 1, 2])
    expect(g.line()).toBe(RESULT.big)
    expect(g.said()).toBe(
      `Out they go: 3,150 and 4,318. 4,902 is called, and bumps into 7,024, still in front of it. ${RESULT.big}`,
    )
    expect(art(g)).toContain('4,318<7,024>4,902')
  })

  it('too small: it bumps the ship in front, and its zero in front isn’t read', () => {
    const g = end(2, L2, [0, 2, 3, 1])
    expect(g.line()).toBe(RESULT.small)
    expect(g.said()).toBe(
      `472 is called, and bumps into 4,318, still in front of it. ${RESULT.small}`,
    )
    expect(art(g)).toContain('4,318>472<4,902')
  })

  it('HB-16: two new boats have to be in order with each other too', () => {
    const right = end(5, L5, [1, 2, 3, 4, 0, 5])
    expect(right.line()).toBe(RESULT.right)
    expect(art(right)).toContain('52,180<52,235<52,608<52,900')
    const round = end(5, L5, [4, 0, 5, 1, 2, 3])
    expect(round.line()).toBe(RESULT.small)
    expect(art(round)).toContain('52,180<52,608>52,235<52,900')
    expect(round.said()).toBe(
      `Out they go: 52,180. 52,235 is called, and bumps into 52,608, still in front of it. ${RESULT.small}`,
    )
  }, 20_000)

  it('PT-04: what got out in its turn has a tick with its number, also before a miss', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(2, L2, [3, 0, 1, 2]) })
    g.press('Submit')
    run(3.4)
    // On its tick alone: the ships themselves are gone.
    const ticks = [...(g.root.getElementById('art')?.querySelectorAll('g') ?? [])].filter(
      (n) => n.children.length === 4 && /^\d,\d{3}$/.test(n.textContent ?? ''),
    )
    expect(ticks.map((n) => n.textContent)).toEqual(['3,150', '4,318'])
    run(1)
    expect(art(g)).toContain('7,024>4,902') // HB-12
  })

  it('SH-04: a second press of Submit and quick taps neither play it twice nor take it away', () => {
    const g = open(part, { kept: at(2, L2, [3, 0, 1, 2]) })
    const submit = g.key('Submit')
    submit.node.click()
    submit.node.click()
    g.tap(submit.middle)
    run(0.1)
    expect(g.labels()).not.toContain('Next')
    expect(g.state()).toMatchObject({ unfinished: null, fall: 1 })
    // Left in the middle of it, the round is settled all the same.
    g.game.rest()
    g.game.stop()
    expect(open(part, { kept: g.wrote.at(-1)! }).state()).toMatchObject({ fall: 1 })
  })

  it('HB-11: a flag’s words stand beside its digits, on the narrowest board too', () => {
    for (const window of [[568, 320], [360, 640], WINDOWS.wide] as const) {
      const g = open(part, { window, kept: at(4, ROUNDS.fixed[4], [2, 3, 0, 1]) })
      g.press('Submit')
      run(12)
      expect(art(g).replaceAll(' ', ''), String(window)).toMatch(/sixthousand,fivehundred/)
      g.game.stop()
    }
  })

  it('SH-04, SH-34: comes to the same end hurried, or with reduce motion on', () => {
    for (const o of [
      [2, 3, 1, 0],
      [3, 0, 1, 2],
      [0, 1, 2, 3],
    ]) {
      const last = (calm: boolean, hurried: boolean): string => {
        const g = open(part, { calm, kept: at(2, L2, o) })
        g.press('Submit')
        run(0.7)
        if (hurried) g.tap([200, 200])
        run(12)
        return g.root.getElementById('art')?.innerHTML ?? ''
      }
      const slow = last(false, false)
      expect(last(false, true)).toBe(slow)
      expect(last(true, false)).toBe(slow)
    }
  }, 20_000)

  it('shows every end in every window, with nothing that can’t be drawn', () => {
    for (const window of [...Object.values(WINDOWS), [568, 320], [360, 640]] as const)
      for (const [level, o] of [
        [1, [2, 1, 0]],
        [3, [1, 0, 3, 2]],
        [4, [0, 1, 2, 3]],
        [5, [5, 4, 3, 0, 1, 2]],
      ] as const) {
        const g = open(part, { window, kept: at(level, ROUNDS.fixed[level], [...o]) })
        g.press('Submit')
        run(0.7)
        g.tap([window[0] / 2, window[1] / 2])
        run(0.1)
        expect(art(g)).toMatch(/[<>]/)
        expect(g.root.getElementById('art')?.innerHTML).not.toMatch(/NaN|undefined/)
        g.game.stop()
      }
  }, 30_000)
})

describe('what was kept (SH-08, SH-50)', () => {
  it('comes back to the same ships with the same paint on', () => {
    const g = open(part, { kept: kept(2, L2) })
    g.drag(can(g, 4), square(g, 'thousands'))
    run(1)
    const back = open(part, { kept: g.wrote.at(-1)! })
    run(1)
    expect(back.work()).toEqual({ on: [2, null, null, null] })
    expect(back.labels()).toEqual(g.labels())
  })

  it('starts again from what can’t have been painted', () => {
    for (const work of [
      { on: [0, 1, 2] },
      { on: [0, 0, null, null] },
      { on: [0, 1, 2, 4] },
      { on: [0, 1.5, null, null] },
      { on: ['0', null, null, null] },
      { on: 'all' },
    ])
      expect(open(part, { kept: kept(2, L2, { work }) }).work()).toEqual({
        on: [null, null, null, null],
      })
  })
})

keepsTheRules('harbor-board', HARBOR, words, (g) => {
  const all = g.all(/^Can of paint/).length
  for (let i = 0; i < all; i++) {
    g.all(/^Can of paint/)[0]?.node.click()
    g.all(/^Paint/)[i]?.node.click()
  }
})
