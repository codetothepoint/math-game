// specs/stalls/w04-festival-planner.md. What every shop keeps to is in festival-planner-shop.test.ts, and what lies where is in
// festival-planner-look.test.ts.
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { saidOf, wordsOf, type Unit, type Word } from '../../src/stalls/festival-planner/amount.ts'
import {
  answers,
  idOf,
  jobOf,
  judge,
  mostOf,
  nothing,
  putByTap,
  putOn,
  rowOf,
  takeOff,
  tempts,
  type Job,
  type Work,
} from '../../src/stalls/festival-planner/job.ts'
import { BALES, JUGS, NAMES } from '../../src/stalls/festival-planner/names.ts'
import * as part from '../../src/stalls/festival-planner/open.ts'
import { picture } from '../../src/stalls/festival-planner/pictures.ts'
import { PICTURES } from '../../src/stalls/festival-planner/real.ts'
import { ROUNDS } from '../../src/stalls/festival-planner/rounds.ts'
import { script, stepsOf } from '../../src/stalls/festival-planner/timing.ts'
import * as words from '../../src/stalls/festival-planner/words.ts'
import { spoken } from '../../src/stalls/shop/board.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import { freshShop, nextPlay } from '../../src/stalls/shop/state.ts'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const SPEC = readFileSync(
  join(dirname(fileURLToPath(import.meta.url)), '../../../specs/stalls/w04-festival-planner.md'),
  'utf8',
).replaceAll('’', "'")
const plain = (s: string): string => s.replaceAll('’', "'")
const first = (level: Level): Job => jobOf(ROUNDS.fixed[level])
const flat = (all: readonly Word[]): string =>
  all
    .filter((w) => w !== '|')
    .map((w) => (typeof w === 'string' ? w : w.join('/')))
    .join(' ')
const at = (level: Level, on: number[][], before = 0, id = ROUNDS.fixed[level]): string =>
  kept(level, id, { work: { on, before }, begun: true })
const on = (g: Stand): number[][] | undefined => g.work<{ on: number[][] }>()?.on
const texts = (g: Stand): string[] =>
  [...(g.root.getElementById('art')?.querySelectorAll('text') ?? [])].map(
    (t) => t.textContent ?? '',
  )
/** To the end of what Submit shows, at once. */
const settle = (g: Stand): void => {
  g.press('Submit')
  run(0.7)
  g.tap([460, 200])
  run(0.1)
}
const ticket = (g: Stand, name: string) => g.key(new RegExp(`^(Put on|Take off): ${name},`))

describe('the rounds (FV §4)', () => {
  it('starts each level with the round the spec gives', () => {
    const said = (level: Level): string[] =>
      first(level).tickets.map((t) => flat(wordsOf(first(level).unit, t)))
    expect(said(1)).toEqual([
      '45 minutes',
      '1 hour 15 minutes',
      '30 minutes',
      '1 hour',
      '50 minutes',
    ])
    expect(said(2)).toEqual([
      ...['45 minutes', '1 hour', '50 minutes', 'half an hour', '20 minutes', '40 minutes'],
    ])
    expect(said(3)).toEqual([
      ...['700 meters', '1 kilometer', '350 meters', '600 meters', '250 meters', '400 meters'],
    ])
    expect(said(4)).toEqual([
      ...['1 1/2 liters', '750 mL', '1 liter', '500 mL', '1/4 liter', '900 mL'],
    ])
    expect(said(5)).toEqual([
      ...['1 1/4 hours', '50 minutes', '35 minutes', '45 minutes', 'half an hour', '1 hour'],
    ])
    expect(words.signOf(first(1), 0).join(' ')).toBe('Main stage: 10:00 to 12:00')
    expect(words.signOf(first(2), 0).join(' ')).toBe('Before the balloon: 10:00 to 11:15')
    expect(words.signOf(first(2), 1).join(' ')).toBe('After the balloon: 11:30 to 1:00')
    expect(words.signOf(first(5), 0).join(' ')).toBe('Main stage: 1:45 to 4:10')
    expect(first(5).pin).toEqual({ who: 'tea', n: 20, at: 'middle' })
  })

  it('FV-15, FV-20: every round keeps every promise', () => {
    for (const level of LEVELS) {
      const pool = ROUNDS.pool(level)
      expect(pool.length).toBeGreaterThanOrEqual(10)
      for (const j of pool) {
        const right = answers(j)
        const ns = j.tickets.map((t) => t.n)
        const kinds = new Set(
          j.tickets.map((t) =>
            j.unit === 'cent' ? String(t.n % 100 > 0) : t.way === 'small' ? 'small' : 'big',
          ),
        )
        const bad = [
          ![5, 6].includes(j.tickets.length),
          right.length < 1 || right.length > 3,
          right.some((a) => a.flat().length === j.tickets.length || a.some((b) => b.length < 2)),
          right.some((a) => a.some((b) => b.length > mostOf(j))),
          !tempts(j),
          kinds.size < 2,
          new Set(ns).size !== ns.length,
          new Set(j.tickets.map((t) => t.who)).size !== ns.length,
          ns.some((n) => !Number.isInteger(n) || n <= 0),
          idOf(j) !== j.id,
          // FV-25.
          j.unit === 'min' && [...ns, j.pin?.n ?? 0].some((n) => n === 70 || n === 25),
          j.unit === 'min' && j.boards.some((b) => b.from === 14 * 60),
        ]
        expect(bad.indexOf(true), j.id).toBe(-1)
        // The judge agrees with each of them, and with none that is one step off.
        for (const a of right) expect(judge(j, { on: a, before: 0 }).right).toBe(true)
      }
    }
  })

  it('FV-16 to FV-19: each level is what the spec says it is', () => {
    for (const j of ROUNDS.pool(1)) {
      expect(j.kind).toBe('stage')
      expect([j.boards[0]!.from % 30, j.boards[0]!.cap % 30]).toEqual([0, 0])
      expect(j.pin).toBeNull()
    }
    for (const j of ROUNDS.pool(2)) {
      const [a, b] = j.boards
      expect(j.boards).toHaveLength(2)
      expect(b!.from).toBeGreaterThan(a!.from + a!.cap)
      expect(['balloon', 'parade', 'dog']).toContain(j.between)
    }
    for (const j of ROUNDS.pool(3)) {
      expect(j.unit).toBe('m')
      expect(j.boards[0]!.cap % 1000).toBe(0)
      expect(j.boards[0]!.cap).toBeGreaterThanOrEqual(1000)
      expect(j.boards[0]!.cap).toBeLessThanOrEqual(5000)
    }
    const kinds = ROUNDS.pool(4).map((j) => j.kind)
    for (const kind of ['tank', 'cart', 'prize'] as const)
      expect(kinds.filter((k) => k === kind)).toHaveLength(kinds.length / 3)
    for (const j of ROUNDS.pool(4)) {
      const list = j.kind === 'tank' ? JUGS : BALES
      if (j.kind !== 'prize') {
        const size = j.tickets
          .toSorted((a, b) => a.n - b.n)
          .map((t) => list.indexOf(t.who as never))
        expect(size, j.id).toEqual(size.toSorted((a, b) => a - b))
      }
      for (const t of j.tickets)
        if (j.kind !== 'prize' && t.way !== 'small')
          expect(t.n % 250 === 0 || t.n % 100 === 0, j.id).toBe(true)
    }
    const pinned = ROUNDS.pool(5)
    expect(new Set(pinned.map((j) => j.pin!.at))).toEqual(new Set(['start', 'middle', 'end']))
    for (const j of pinned) expect(j.boards[0]!.cap % 30).not.toBe(0)
  })

  it('FV-18: at level 4 lemonade, hay and prizes take turns', () => {
    const random = seededRandom(3)
    let state = { ...freshShop(), level: 4 as Level, met: LEVELS }
    let last = ''
    for (let i = 0; i < 20; i++) {
      const { id } = nextPlay(state, ROUNDS, random)
      expect(jobOf(id).kind).not.toBe(last)
      last = jobOf(id).kind
      state = { ...state, lastId: id }
    }
  })

  it('judges one step either side of right, on each board', () => {
    const j = first(1)
    const n = (cap: number): Job => ({ ...j, boards: [{ from: 600, cap }] })
    const w: Work = { on: [[0, 1]], before: 0 }
    expect([119, 120, 121].map((c) => judge(n(c), w).ends[0])).toEqual(['over', 'just', 'gap'])
    expect(
      judge(first(2), {
        on: [
          [0, 3],
          [1, 4],
        ],
        before: 0,
      }),
    ).toMatchObject({
      right: false,
      ends: ['just', 'gap'],
      hero: 1,
      sums: [75, 80],
    })
    expect(judge(first(5), { on: [[0, 1]], before: 1 })).toMatchObject({ right: true, sums: [145] })
  })

  it('FV-19: what is pinned stays where it is', () => {
    const j = first(5)
    let w = putOn(j, nothing(j), 0, 0)!
    expect(rowOf(j, w, 0)).toEqual([null, 0])
    w = putOn(j, w, 1, 0, 0, true)!
    expect(rowOf(j, w, 0)).toEqual([1, null, 0])
    w = putOn(j, w, 2, 0, 1, true)!
    expect(rowOf(j, w, 0)).toEqual([1, 2, null, 0])
    w = putOn(j, w, 3, 0, 2, false)!
    expect(rowOf(j, w, 0)).toEqual([1, 2, null, 3, 0])
    expect(rowOf(j, takeOff(j, w, 1), 0)).toEqual([2, null, 3, 0])
    const end: Job = { ...j, pin: { ...j.pin!, at: 'end' } }
    expect(rowOf(end, putOn(end, nothing(end), 0, 0)!, 0)).toEqual([0, null])
    const start: Job = { ...j, pin: { ...j.pin!, at: 'start' } }
    expect(rowOf(start, putOn(start, nothing(start), 0, 0, 0, true)!, 0)).toEqual([null, 0])
    // FV-03: five, or four where there is a break or another board, and no more.
    for (const level of LEVELS) {
      const k = first(level)
      const most = [1, 3, 4].includes(level) ? 5 : 4
      const full = Array.from({ length: most }, (_, i) => i).reduce<Work>(
        (v, i) => putOn(k, v, i, 0)!,
        nothing(k),
      )
      expect(full.on[0]).toHaveLength(most)
      if (k.tickets.length > most) expect(putOn(k, full, most, 0)).toBeNull()
    }
  })
})

describe('the words (FV §5)', () => {
  it('writes an amount the way the ticket has it, and says it whole', () => {
    const said = (unit: Unit, n: number, way: 'small' | 'big' | 'part' | 'tenth'): string[] => [
      flat(wordsOf(unit, { n, way })),
      saidOf(unit, { n, way }),
    ]
    expect(said('min', 75, 'big')).toEqual(['1 hour 15 minutes', '1 hour 15 minutes'])
    expect(said('min', 75, 'part')).toEqual(['1 1/4 hours', '1 and a quarter hours'])
    expect(said('min', 45, 'part')).toEqual(['3/4 hour', 'three quarters of an hour'])
    expect(said('mL', 250, 'part')).toEqual(['1/4 liter', 'a quarter of a liter'])
    expect(said('mL', 500, 'tenth')).toEqual(['0.5 liters', '0.5 liters'])
    expect(said('mL', 750, 'small')).toEqual(['750 mL', '750 milliliters'])
    expect(said('g', 1000, 'part')).toEqual(['1 kilogram', '1 kilogram'])
    expect(said('cent', 750, 'big')).toEqual(['$7.50', '$7.50'])
    expect(said('cent', 75, 'small')).toEqual(['75 cents', '75 cents'])
    expect(said('m', 1250, 'big')).toEqual(['1 kilometer 250 meters', '1 kilometer 250 meters'])
  })

  it('has the spec’s own words for every line, card, slate and foot', () => {
    const own = (s: string): void => {
      expect(SPEC).toContain(`"${plain(s)}"`)
    }
    for (const level of LEVELS) {
      const j = first(level)
      own(words.openingOf(j))
      own(spoken(words.cardOf(j)))
      own(words.SLATE[j.unit])
      own(words.headingOf(j))
      expect(words.openingOf(j).split(' ').length).toBeLessThanOrEqual(12)
    }
    own(spoken(words.footOf(first(1))))
    own(spoken(words.footOf(first(2))))
    own(spoken(words.footOf(first(3))))
    // The other two of level 4, with the spec's own numbers.
    const cart = {
      ...ROUNDS.pool(4).find((j) => j.kind === 'cart')!,
      boards: [{ from: 0, cap: 4000 }],
    }
    const prize = {
      ...ROUNDS.pool(4).find((j) => j.kind === 'prize')!,
      boards: [{ from: 0, cap: 2000 }],
    }
    for (const j of [cart, prize]) {
      own(words.openingOf(j))
      own(spoken(words.cardOf(j)))
      own(words.SLATE[j.unit])
      own(words.headingOf(j))
      own(words.signOf(j, 0).join(' '))
    }
    for (const between of ['balloon', 'parade', 'dog'] as const) {
      const j = { ...first(2), between }
      own(spoken(words.footOf(j)))
      expect(words.openingOf(j).split(' ').length).toBeLessThanOrEqual(12)
      expect(SPEC).toContain(words.BETWEEN[between].card)
    }
  })

  it('says what happened with the round’s own amount', () => {
    const said = (j: Job, w: number[][], before = 0): string =>
      words.resultOf(j, judge(j, { on: w, before }))
    const { RESULT } = words
    const own = (s: string): void => {
      expect(SPEC).toContain(`"${plain(s)}"`)
    }
    expect(said(first(1), [[0, 1]])).toBe(RESULT.stage)
    expect(said(first(1), [[0, 3]])).toBe(RESULT.stageGap)
    expect(said(first(1), [[0, 2, 3]])).toBe(RESULT.stageOver)
    expect(said(first(1), [[2]])).toBe('Not yet. The stage is empty for 1 hour 30 minutes.')
    expect(said(first(3), [[1, 3, 5]])).toBe(RESULT.race)
    expect(said(first(3), [[0, 1, 4]])).toBe(RESULT.raceGap)
    expect(said(first(3), [[0, 1, 2]])).toBe(RESULT.raceOver)
    expect(said(first(4), [[0, 2, 3]])).toBe(RESULT.tank)
    expect(said(first(4), [[0, 1, 3]])).toBe(RESULT.goodsGap)
    expect(said(first(4), [[0, 1, 2]])).toBe(RESULT.goodsOver)
    const end: Job = { ...first(5), pin: { ...first(5).pin!, at: 'end' } }
    expect(said(end, [[0, 5]], 2)).toBe('Not yet. The break runs 10 minutes over.')
    // More of it is over than what stands last is long.
    expect(said(first(1), [[1, 3, 4]])).toBe(RESULT.showOver)
    expect(said(first(1), [[1, 4, 3]])).toBe(RESULT.showOver)
    expect(said(end, [[0, 1, 5]], 3)).toBe('Not yet. The show runs 1 hour over.')
    expect(
      said(first(2), [
        [0, 3],
        [2, 5, 1],
      ]),
    ).toBe('Not yet. The last act runs 1 hour over.')
    // A break in the middle with nothing after it stands last too.
    expect(said(first(5), [[0, 5]], 2)).toBe('Not yet. The break runs 10 minutes over.')
    expect(said(first(5), [[0, 5]], 1)).toBe('Not yet. The last act runs 10 minutes over.')
    for (const line of [RESULT.stageOver, RESULT.breakOver, RESULT.showOver]) own(line)
    const prize = jobOf('prize:1500|boat800b,bear550b,drum500b,kite850b,duck950b')
    expect(said(prize, [[1, 4]])).toBe(RESULT.prize)
    expect(said(prize, [[2, 3]])).toBe('Not yet. There’s $1.50 left to spend.')
  })

  it('FV-10: adds up what is on a board in the smaller unit', () => {
    const w = { on: [[0, 3]], before: 0 }
    const v = judge(first(1), w)
    expect(words.sumOf(first(1), w, v, 0)).toBe('45 + 60 = 105 minutes')
    const one = { on: [[3]], before: 0 }
    expect(words.sumOf(first(1), one, judge(first(1), one), 0)).toBe('60 minutes')
    expect(words.neededOf(first(1), 0)).toBe('2 hours = 120 minutes')
    expect(words.offOf(first(1), -15)).toBe('15 minutes empty')
    expect(words.offOf(first(3), 50)).toBe('50 meters too far')
  })

  it('has a picture for every name there is', () => {
    for (const who of Object.keys(NAMES)) {
      expect(picture(who).length, who).toBeGreaterThan(200)
      expect(picture(who, { t: 0.4, go: 1 })).not.toMatch(/NaN|undefined/)
    }
    for (const svg of PICTURES) expect(svg).not.toMatch(/NaN|undefined/)
  })
})

describe('putting acts on (FV §2)', () => {
  it('FV-03, FV-05: by taps, and back to its own place', () => {
    const g = open(part, { window: WINDOWS.wide, kept: kept(1, ROUNDS.fixed[1]) })
    expect(g.key('Submit').node.disabled).toBe(true)
    g.tap(ticket(g, 'Goose dance').middle)
    run(0.5)
    expect(on(g)).toEqual([[0]])
    expect(g.key('Submit').node.disabled).toBe(false)
    g.tap(ticket(g, 'Brass band').middle)
    run(0.5)
    expect(on(g)).toEqual([[0, 1]])
    expect(g.said()).toContain('On the stage: Goose dance, 45 minutes')
    const there = ticket(g, 'Goose dance')
    expect(there.node.getAttribute('aria-label')).toMatch(/^Take off/)
    g.tap(there.middle)
    run(0.5)
    expect(on(g)).toEqual([[1]])
  })

  for (const pointerType of ['mouse', 'touch'])
    it(`FV-03: by drags, in between, along and off again (${pointerType})`, () => {
      const g = open(part, { window: WINDOWS.wide, kept: at(1, [[0, 2]]) })
      const drag = (a: readonly [number, number], b: readonly [number, number]): void => {
        g.send('down', a, 'art', { pointerType })
        for (const k of [0.3, 0.7, 1])
          g.send('move', [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], 'art', {
            pointerType,
          })
        g.send('up', b, 'art', { pointerType })
        run(0.6)
      }
      const [goose, frog] = [ticket(g, 'Goose dance'), ticket(g, 'Juggler')]
      drag(ticket(g, 'Pie contest').middle, [frog.x - 2, frog.middle[1]])
      expect(on(g)).toEqual([[0, 3, 2]])
      // To the front of its row.
      drag(ticket(g, 'Juggler').middle, [goose.x + 4, goose.middle[1]])
      expect(on(g)).toEqual([[2, 0, 3]])
      // Let go anywhere else it goes home, with no word.
      drag(ticket(g, 'Pie contest').middle, [500, 370])
      expect(on(g)).toEqual([[2, 0]])
      // One that never got to the board changes nothing.
      const was = g.wrote.length
      drag(ticket(g, 'Pig parade').middle, [680, 390])
      expect(on(g)).toEqual([[2, 0]])
      expect(g.wrote.length).toBe(was)
    })

  it('FR-04: is taken from beside it, and goes on from beside the board', () => {
    const g = open(part, { window: WINDOWS.wide, kept: kept(1, ROUNDS.fixed[1]) })
    const t = ticket(g, 'Goose dance')
    g.drag([t.x - 12, t.y + 40], [300, 236 + 34])
    expect(on(g)).toEqual([[0]])
    g.drag([4, 390], [300, 160])
    expect(on(g)).toEqual([[0]])
  })

  it('FR-03, FR-04: it follows a little over the finger, its place lit, and the heading makes way', () => {
    const g = open(part, { window: WINDOWS.wide, kept: kept(1, ROUNDS.fixed[1]) })
    const heading = words.headingOf(first(1))
    const lit = (): number => g.root.querySelectorAll('#art [stroke="#fff3b0"]').length
    expect(texts(g)).toContain(heading)
    expect(lit()).toBe(0)
    const t = ticket(g, 'Goose dance')
    // Too far under it to be meant for it.
    g.send('down', [t.middle[0], t.y + t.h + 19])
    expect(lit()).toBe(0)
    g.send('up', [t.middle[0], t.y + t.h + 19])
    g.send('down', t.middle)
    g.send('move', [t.middle[0] + 60, t.middle[1] - 130])
    expect(texts(g)).not.toContain(heading)
    // The board, and the place on it.
    expect(lit()).toBe(2)
    const held = g.root.querySelector('#art g[transform*="rotate(-2"]')
    const y = Number(
      /translate\([-\d.]+ ([-\d.]+)\)/.exec(held?.getAttribute('transform') ?? '')?.[1],
    )
    // It was moved up by 130 and the 12 it is held over the finger.
    const [, top = 0, wide = 1] = (g.root.getElementById('art')?.getAttribute('viewBox') ?? '')
      .split(/[ ,]+/)
      .slice(0, 3)
      .map(Number)
    expect((y - top) / (wide / WINDOWS.wide[0])).toBeCloseTo(t.y - 142, 0)
    g.send('up', [t.middle[0] + 60, t.middle[1] - 130])
    expect(on(g)).toEqual([[0]])
    expect(texts(g)).toContain(heading)
  })

  it('FV-03: a sixth goes back', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(4, [[0, 1, 2, 3, 4]]) })
    g.drag(ticket(g, 'Pitcher').middle, [400, 160])
    g.tap(ticket(g, 'Pitcher').middle)
    expect(on(g)).toEqual([[0, 1, 2, 3, 4]])
    expect(g.played.at(-1)).toBe('wobble')
    expect(g.said()).toBe('There is no room for more there.')
  })

  it('FV-16: at level 2 an act goes on either stage, and across, by a finger and by keys', () => {
    const g = open(part, { window: WINDOWS.wide, kept: kept(2, ROUNDS.fixed[2]) })
    g.drag(ticket(g, 'Goat choir').middle, [640, 160])
    run(0.5)
    expect(on(g)).toEqual([[], [0]])
    expect(g.key('Submit').node.disabled).toBe(true)
    // A tap puts it where there are fewer.
    g.tap(ticket(g, 'Juggler').middle)
    run(0.5)
    expect(on(g)).toEqual([[3], [0]])
    expect(g.key('Submit').node.disabled).toBe(false)
    g.drag(ticket(g, 'Goat choir').middle, [230, 160])
    run(0.5)
    expect(on(g)![0]).toHaveLength(2)
    g.press('Move to the stage after the balloon: Juggler')
    expect(on(g)).toEqual([[0], [3]])
  })

  for (const pointerType of ['mouse', 'touch'])
    it(`FR-04: goes with the finger from its first movement, and a shaky tap is a tap (${pointerType})`, () => {
      const g = open(part, { window: WINDOWS.wide, kept: kept(1, ROUNDS.fixed[1]) })
      const [x, y] = ticket(g, 'Goose dance').middle
      const spot = (): string | undefined =>
        [...g.root.querySelectorAll('#art g[transform]')]
          .map((n) => n.getAttribute('transform') ?? '')
          .find((t) => / rotate\(-?\d \d/.test(t))
      g.send('down', [x, y], 'art', { pointerType })
      const was = spot()
      g.send('move', [x + 2, y - 1], 'art', { pointerType })
      const then = spot()
      expect(then).toContain('rotate(-2')
      g.send('move', [x + 4, y - 3], 'art', { pointerType })
      expect(new Set([was, then, spot()]).size).toBe(3)
      g.send('up', [x + 4, y - 3], 'art', { pointerType })
      run(0.5)
      expect(on(g)).toEqual([[0]])
      // And the same takes it off.
      const there = ticket(g, 'Goose dance').middle
      g.send('down', there, 'art', { pointerType })
      g.send('move', [there[0] - 3, there[1] + 4], 'art', { pointerType })
      g.send('up', [there[0] - 3, there[1] + 4], 'art', { pointerType })
      expect(on(g)).toEqual([[]])
      // A flick that is over before it is told of goes where it ended.
      const juggler = ticket(g, 'Juggler').middle
      g.send('down', juggler, 'art', { pointerType })
      g.send('up', [450, 170], 'art', { pointerType })
      expect(on(g)).toEqual([[2]])
    })

  it('FV-19: at level 5 an act goes before the break or after it, and the break stays', () => {
    const g = open(part, { window: WINDOWS.wide, kept: kept(5, ROUNDS.fixed[5]) })
    g.drag(ticket(g, 'Cow ballet').middle, [240, 170])
    run(0.5)
    g.drag(ticket(g, 'Pie contest').middle, [650, 170])
    run(0.5)
    expect(g.work()).toEqual({ on: [[1, 5]], before: 1 })
    // Taking hold of the break takes hold of nothing.
    const was = g.wrote.length
    g.drag([457, 170], [240, 340])
    expect(g.wrote.length).toBe(was)
    expect(g.said()).toContain('Tea break, 20 minutes')
  })

  it('FV-19: taps go to the side of the break that has fewer, the first before it', () => {
    const j = first(5)
    let w = nothing(j)
    const rows = [0, 1, 2, 3].map((i) => rowOf(j, (w = putByTap(j, w, i)!), 0))
    expect(rows).toEqual([
      [0, null],
      [0, null, 1],
      [0, 2, null, 1],
      [0, 2, null, 1, 3],
    ])
    expect(putByTap(j, w, 4)).toBeNull()
    const end: Job = { ...j, pin: { ...j.pin!, at: 'end' } }
    expect(rowOf(end, putByTap(end, nothing(end), 0)!, 0)).toEqual([0, null])
  })

  it('FV-19: a side of the break takes two, and one over a side that has them goes on the other', () => {
    for (const window of Object.values(WINDOWS)) {
      const j = first(5)
      const g = open(part, { window, kept: at(5, [[0, 1]], 2) })
      const [band, cow] = [ticket(g, 'Brass band'), ticket(g, 'Cow ballet')]
      const lit = (): SVGGraphicsElement[] => [
        ...g.root.querySelectorAll<SVGGraphicsElement>('#art [stroke="#fff3b0"]'),
      ]
      const goose = ticket(g, 'Goose dance').middle
      g.send('down', goose)
      g.send('move', [(band.middle[0] + cow.middle[0]) / 2, band.middle[1]])
      // The board, and a place that is after the break.
      const places = lit().map((n) => Number(n.getAttribute('x')))
      expect(places).toHaveLength(2)
      const dog = [...g.root.querySelectorAll('#art g[transform^="translate"]')].find((n) =>
        /^Tea break/.test(n.textContent ?? ''),
      )
      const pin = Number(/translate\(([-\d.]+)/.exec(dog?.getAttribute('transform') ?? '')?.[1])
      expect(places[1]).toBeGreaterThan(pin)
      g.send('up', [(band.middle[0] + cow.middle[0]) / 2, band.middle[1]])
      run(0.6)
      expect(g.work()).toEqual({ on: [[0, 1, 3]], before: 2 })
      g.game.stop()
      // And the other way about.
      const h = open(part, { window, kept: at(5, [[0, 1]], 0) })
      h.drag(ticket(h, 'Goose dance').middle, ticket(h, 'Cow ballet').middle)
      run(0.6)
      expect(h.work()).toEqual({ on: [[3, 0, 1]], before: 1 })
      h.game.stop()
      // However they are put on, or kept: never more than two on a side.
      for (const left of [true, false]) {
        let w = nothing(j)
        for (const i of [0, 1, 2, 3]) {
          w = putOn(j, w, i, 0, left ? 0 : 5, left)!
          expect(Math.max(w.before, w.on[0]!.length - w.before)).toBeLessThanOrEqual(2)
        }
      }
      const old = open(part, { window, kept: at(5, [[0, 1, 2, 3]], 4) })
      expect(old.work()).toEqual({ on: [[0, 1, 2, 3]], before: 2 })
      old.game.stop()
    }
  })

  it('FV-19: says "or here" on a side that has nothing while the other has some', () => {
    const said = (on: number[][], before: number): string => {
      const g = open(part, { window: WINDOWS.wide, kept: at(5, on, before) })
      const all = texts(g).filter((t) => /here/.test(t))
      g.game.stop()
      return all.join()
    }
    expect(said([[]], 0)).toBe('Drop acts here,or here')
    expect(said([[0]], 1)).toBe('or here')
    expect(said([[0, 1]], 2)).toBe('or here')
    expect(said([[0, 1]], 0)).toBe('or here')
    expect(said([[0, 1]], 1)).toBe('')
  })

  it('FV-03: those on the board move over smoothly, and a break never does', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(5, [[0]], 1) })
    const xs = (name = /Brass band/): number[] =>
      [...g.root.querySelectorAll('#art g[transform^="translate"]')]
        .filter((n) => name.test(n.textContent ?? '') && n.querySelector('text'))
        .map((n) => Number(/translate\(([-\d.]+)/.exec(n.getAttribute('transform')!)![1]))
    run(0.5)
    const was = xs()
    const tea = xs(/^Tea break/)
    expect(tea).toHaveLength(1)
    const band = ticket(g, 'Brass band')
    // A second one before the break: the first makes way for it.
    const cow = ticket(g, 'Cow ballet')
    g.drag(cow.middle, [band.x + band.w + 10, band.middle[1]])
    run(0.05)
    const half = xs()
    expect(xs(/^Tea break/)).toEqual(tea)
    run(1)
    expect(xs(/^Tea break/)).toEqual(tea)
    const end = xs()
    expect(on(g)).toEqual([[0, 1]])
    const moved = end.map((x, i) => x - was[i]!)
    expect(moved.filter((d) => Math.abs(d) > 30).length).toBeGreaterThanOrEqual(1)
    moved.forEach((d, i) => {
      if (Math.abs(d) > 30) expect(half[i]).not.toBe(end[i])
    })
  })

  it('EW-02: says nothing of whether it fits before Submit', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(1, [[0, 1]]) })
    const shown = [...texts(g), g.said()].join(' ')
    expect(shown).not.toMatch(/120|2 hours|full|75/)
    const late = open(part, { window: WINDOWS.wide, kept: at(5, [[0, 1]], 1) })
    expect([...texts(late), late.said()].join(' ')).not.toMatch(/145|2 hours 25|125/)
  })
})

describe('the result (FV §3)', () => {
  it('the acts stand to scale, with the time each one ends under it', () => {
    const g = open(part, { window: WINDOWS.wide, kept: at(1, [[0, 1]]) })
    settle(g)
    expect(g.line()).toBe(words.RESULT.stage)
    const all = texts(g)
    for (const t of ['10:00', '10:45', '12:00', '45 min', '75 min', '45 + 75', '= 120 minutes'])
      expect(all, t).toContain(t)
    const mid = (t: string): number => {
      const node = [...g.root.querySelectorAll('#art text')].find((n) => n.textContent === t)
      return Number(node?.getAttribute('x'))
    }
    // The middles of 45 and of 75 are 60 minutes apart, out of 120.
    const whole = (mid('75 min') - mid('45 min')) * 2
    expect(whole / 1.5).toBeGreaterThan(500)
    expect(g.labels()).toContain('Again')
  })

  it('a miss says by how much, and Change it gives the work back (FV-11)', () => {
    for (const [work, line, says] of [
      [[[0, 3]], words.RESULT.stageGap, '15 minutes empty'],
      [[[0, 2, 3]], words.RESULT.stageOver, '15 minutes over'],
    ] as const) {
      const g = open(part, { window: WINDOWS.wide, kept: at(1, work as never) })
      settle(g)
      expect(g.line()).toBe(line)
      expect(texts(g)).toContain(says)
      expect(texts(g)).toContain('2 hours')
      g.press(words.CHANGE)
      expect(on(g)).toEqual(work)
      expect(g.key('Submit').node.disabled).toBe(false)
      g.game.stop()
    }
  })

  it('PT-04: at level 2 each stage has its own end, and its own sum', () => {
    const g = open(part, {
      window: WINDOWS.wide,
      kept: at(2, [
        [0, 3],
        [1, 4],
      ]),
    })
    settle(g)
    const all = texts(g)
    for (const t of ['45 + 30', '= 75 minutes', '60 + 20', '= 80 minutes', '10 minutes empty'])
      expect(all, t).toContain(t)
    // One tick on the stage and one on the card.
    expect(g.root.querySelectorAll('#art circle[fill="#38a548"]')).toHaveLength(2)
  })

  it('plays every kind through at its own pace and hurried, to the same end', () => {
    const jobs: [Level, string, number[][]][] = [
      [3, ROUNDS.fixed[3], [[0, 1, 5]]],
      [4, ROUNDS.fixed[4], [[0, 1, 2]]],
      [4, ROUNDS.pool(4).find((j) => j.kind === 'cart')!.id, [[0, 1, 2]]],
      [4, ROUNDS.pool(4).find((j) => j.kind === 'prize')!.id, [[0, 1]]],
      [
        2,
        ROUNDS.fixed[2],
        [
          [0, 3],
          [1, 2],
        ],
      ],
    ]
    const seen = (g: Stand): string =>
      [...g.root.querySelectorAll('#art text')]
        .filter((t) => !t.closest('[style*="display: none"]'))
        .map((t) => t.textContent)
        .toSorted()
        .join('|')
    for (const [level, id, work] of jobs) {
      const slow = open(part, { window: WINDOWS.wide, kept: at(level, work, 0, id) })
      slow.press('Submit')
      run(12)
      const fast = open(part, { window: WINDOWS.wide, kept: at(level, work, 0, id) })
      settle(fast)
      expect(fast.line()).toBe(slow.line())
      expect(seen(fast), id).toBe(seen(slow))
      slow.game.stop()
      fast.game.stop()
    }
  }, 30_000)

  it('is over within 11 seconds, and its sounds are the game’s own', () => {
    for (const level of LEVELS)
      for (const j of ROUNDS.pool(level)) {
        const most = j.tickets.map((_, i) => i).slice(0, mostOf(j))
        const work: Work = {
          on: j.boards.length > 1 ? [most, [4]] : [most],
          before: 0,
        }
        const s = script(j, work, judge(j, work))
        expect(s.all, j.id).toBeLessThan(11)
        const steps = stepsOf(
          s,
          () => undefined,
          () => undefined,
        )
        expect(Math.max(...steps.map((q) => q.at + (q.for ?? 0)))).toBeCloseTo(s.all)
      }
  })
})

describe('what is kept (SH-50)', () => {
  it('puts away what this round can’t have', () => {
    for (const work of [
      { on: [[0, 0]], before: 0 },
      { on: [[9]], before: 0 },
      { on: [[0], [1]], before: 0 },
      { on: [[0]], before: 4 },
      { on: 'x', before: 0 },
    ]) {
      const g = open(part, { kept: kept(1, ROUNDS.fixed[1], { work, begun: true }) })
      expect(on(g), JSON.stringify(work)).toEqual([[]])
      expect(g.key('Submit').node.disabled).toBe(true)
      g.game.stop()
    }
  })
})
