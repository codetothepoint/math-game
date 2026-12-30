// specs/stalls/w04-town-hall-errands.md
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { seededRandom } from '../../src/stalls/shared/random.ts'
import { spoken } from '../../src/stalls/shop/board.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import * as part from '../../src/stalls/town-hall-errands/open.ts'
import { mostLines } from '../../src/stalls/town-hall-errands/plan.ts'
import { REAL_ART } from '../../src/stalls/town-hall-errands/real.ts'
import {
  allOf,
  cameOf,
  fullOf,
  inOrder,
  judge,
  lucky,
  OPS,
  restOf,
  rightOf,
  ROUNDS,
  stepsOf,
  sum,
  type Errand,
} from '../../src/stalls/town-hall-errands/rounds.ts'
import { festival } from '../../src/stalls/town-hall-errands/scene.ts'
import {
  bringIn,
  choose,
  isIn,
  KEEPS,
  NOTHING,
  picked,
  pickOne,
  read,
  rowsOf,
  signsOf,
  takeBack,
  tidy,
  totalOf,
  type Row,
  type Work,
} from '../../src/stalls/town-hall-errands/tally.ts'
import * as words from '../../src/stalls/town-hall-errands/words.ts'
import { backKey, cardKey, first, KEEP, keepOf, needed, solve } from '../errand-hands.ts'
import { kept, open, run, setUp, tidy as tidyUp, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidyUp)
const { NAME, RESULT, cardWords, jobOf, restLine } = words
const work = (g: Stand): Work | null => g.work<Work>()
const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
const markup = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
const some = (level: Level, fits: (e: Errand) => boolean): Errand => {
  const e = ROUNDS.pool(level).find(fits)
  if (!e) throw new Error('no such round')
  return e
}
const numbersOf = (e: Errand): number[] =>
  e.cards.flatMap((c) => (c.each === null ? [c.n] : [c.n, c.each]))
/** The middle of the lawn, in the window's pixels. */
function lawnOf(g: Stand, [w, h]: readonly [number, number]): readonly [number, number] {
  const svg = g.root.getElementById('art')!
  const [x = 0, y = 0, wide = 1, high = 1] = svg.getAttribute('viewBox')!.split(' ').map(Number)
  const r = svg.querySelector('rect[stroke="#f7fcee"]')!
  const [rx = 0, ry = 0, rw = 0, rh = 0] = ['x', 'y', 'width', 'height'].map((a) =>
    Number(r.getAttribute(a)),
  )
  return [((rx + rw / 2 - x) / wide) * w, ((ry + rh / 2 - y) / high) * h]
}
/** Submits, and goes to the end of what it shows at once (SH-04). */
const settle = (g: Stand): void => {
  g.press('Submit')
  run(0.7)
  g.tap([500, 150])
  run(0.1)
}

describe('the errands (TE §4)', () => {
  it('keeps every promise of each level', () => {
    for (const level of LEVELS)
      for (const e of ROUNDS.pool(level)) {
        const [all, full, rest, right] = [allOf(e), fullOf(e), restOf(e), rightOf(e)]
        const numbers = numbersOf(e)
        const steps = stepsOf(e)
        const met = [...numbers, ...steps.flatMap((s) => [s.a, s.b, s.to.n]), right]
        const bad = [
          // TE-15.
          met.some((v) => v < 2 || v > 100),
          level > 1 && (e.size < 3 || e.size > 9),
          level === 2 && rest !== 0,
          level <= 2 && lucky(e).length > 0,
          // TE-16.
          level >= 3 && new Set([full, full + 1, rest]).size !== 3,
          level >= 3 && rest < 2,
          // TE-02: the whole story is on two to four cards.
          e.cards.length < 2 || e.cards.length > (level === 5 ? 4 : 3),
          // No number stands there twice, and the answer isn't one of them (TE-15).
          new Set([...numbers, right]).size !== numbers.length + 1,
          steps.length !== (level === 5 ? 3 : 2),
          // The number is what the steps come to.
          level === 1 && (right !== all || steps.at(-1)?.to.n !== all),
          level > 1 && (steps.at(-1)?.to.n !== full || steps.at(-1)?.to.rest !== rest),
          full * e.size + rest !== all,
          // TE-17: people always need a place for all of them.
          ['plates', 'tables', 'wagons'].includes(e.kind) !== (e.ask === 'all'),
          e.ask === 'all' && (right * e.size < all || (right - 1) * e.size >= all),
          e.ask === 'full' && (right * e.size > all || (right + 1) * e.size <= all),
          // TE-24.
          e.come.way === 'groups' && e.come.many === 3 && e.come.each === 5,
          all === 17 || cameOf(e) === 17,
          // TE-15: they are all there to be counted.
          all > 60 || cameOf(e) > 60 || (e.size > 1 && right > 12),
          // A ride home isn't in what they came in.
          e.kind === 'wagons' && e.cards.some((c) => c.what === 'wagon'),
        ]
        expect(bad.indexOf(true), `${String(level)}: ${e.id}`).toBe(-1)
      }
  })

  it('starts each level with the errand the spec gives', () => {
    const say = (l: Level): string => `${words.openingOf(first(l))} ${NAME.story(first(l))}`
    expect(say(1)).toBe(
      'Everybody who comes gets a plate. How many plates? 4 wagons, 6 people in each. 3 on foot.',
    )
    expect(say(2)).toBe(
      'Everybody who comes gets a seat. How many tables? 19 grown-ups. 13 children. 4 at each table.',
    )
    expect(say(3)).toBe(
      'Everybody gets a ride home. How many wagons? 23 grown-ups. 27 children. 8 fit in a wagon.',
    )
    expect(say(4)).toBe(
      'The pig gets the pumpkins that are left over. How many? 7 rows, 6 pumpkins in each. 8 fit in a crate.',
    )
    expect(say(5)).toBe(
      'Everybody who comes gets a seat. How many tables? 5 wagons, 8 people in each. 6 on foot. 4 at each table.',
    )
    expect(LEVELS.map((l) => rightOf(first(l)))).toEqual([27, 8, 7, 2, 12])
  })

  it('TE-16 to TE-19: has every kind of errand, and each as often as it should be', () => {
    const kinds = (l: Level): Set<string> => new Set(ROUNDS.pool(l).map((e) => e.kind))
    expect(kinds(1)).toEqual(new Set(['plates']))
    for (const l of [2, 4, 5] as const)
      expect(kinds(l)).toEqual(new Set(['tables', 'wagons', 'crates', 'pies']))
    expect(kinds(3)).toEqual(new Set(['tables', 'wagons']))
    const part = (l: Level, f: (e: Errand) => boolean): number =>
      ROUNDS.pool(l).filter(f).length / ROUNDS.pool(l).length
    for (const op of ['+', '-']) expect(part(1, (e) => e.then?.op === op)).toBeCloseTo(0.5, 1)
    for (const l of [4, 5] as const)
      for (const ask of ['all', 'full', 'left'])
        expect(part(l, (e) => e.ask === ask)).toBeCloseTo(1 / 3, 1)
    expect(part(5, (e) => e.spare !== null)).toBeCloseTo(1 / 3, 1)
    for (const l of [1, 2, 3, 4] as const) expect(part(l, (e) => e.spare !== null)).toBe(0)
    // TE-02: what comes in equal groups is one card, and nothing else has a second number.
    for (const l of LEVELS)
      for (const e of ROUNDS.pool(l))
        for (const c of e.cards)
          expect(c.each !== null).toBe(['wagon', 'boat', 'row', 'basket'].includes(c.what))
  })

  it('judges a step either side of what is right, for all three questions (TE-08)', () => {
    for (const level of LEVELS)
      for (const e of ROUNDS.pool(level).slice(0, 30)) {
        const n = rightOf(e)
        expect([n - 1, n, n + 1, 999].map((v) => judge(e, v))).toEqual([
          'few',
          'right',
          'many',
          'many',
        ])
      }
    const pig = first(4)
    expect([5, 6, 2].map((n) => judge(pig, n))).toEqual(['many', 'many', 'right'])
  })

  it('says every card as it is said, the job, and what is left over', () => {
    const jobs = new Set<string>()
    const all = [words.ASKS.left.crates, words.ASKS.left.pies, ...Object.values(words.ASKS)]
    for (const level of LEVELS)
      for (const e of ROUNDS.pool(level)) {
        for (const c of e.cards) {
          const said = cardWords(e, c)
          expect(said).toHaveLength(c.each === null ? 1 : 2)
          for (const row of said) expect(row).toMatch(/^\d+( [a-z-]+){1,4}$/)
          expect(said[0]).toContain(String(c.n))
          if (c.each !== null)
            expect(said[1]).toBe(`${String(c.each)} ${said[1]!.split(' ')[1]!} in each`)
        }
        jobs.add(jobOf(e).join(' '))
        expect(all).toContain(words.openingOf(e))
        expect(restLine(e) === '', e.id).toBe(level <= 2)
      }
    expect(jobs.size).toBe(7)
    // TE-20, TE-21, TE-26: as the spec has them.
    const spec = readFileSync('../specs/stalls/w04-town-hall-errands.md', 'utf8').replaceAll(
      "'",
      '’',
    )
    for (const line of all.flatMap((a) => (typeof a === 'string' ? [a] : [])))
      expect(spec).toContain(`"${line}"`)
    for (const e of LEVELS.flatMap((l) => ROUNDS.pool(l))) {
      const [verb, thing, who] = jobOf(e)
      expect(spec).toContain(`"${verb} ${thing}"`)
      expect(spec).toContain(`"${who}"`)
    }
    for (const said of [words.HERE, words.CHANGE, ...Object.values(words.READ)])
      expect(spec).toContain(said)
    for (const said of ['at each table', 'fit in a wagon', 'fit in a crate', 'fit in a pie'])
      expect(spec).toContain(`"${said}"`)
    expect(restLine(first(5))).toBe('2 people still need a table.')
    expect(restLine(first(3))).toBe('2 people still need a ride.')
    expect(restLine(first(4))).toBe('2 pumpkins are left for the pig.')
  })
})

/** What a line comes to, worked out another way than the tally does. */
function plainly(a: number, op: string, b: number): { n: number; rest: number } {
  const [big, small] = [Math.max(a, b), Math.min(a, b)]
  if (op === '+') return { n: a + b, rest: 0 }
  if (op === 'x') return { n: a * b, rest: 0 }
  if (op === '-') return { n: big - small, rest: 0 }
  let [n, rest] = [0, big]
  while (rest >= small) [n, rest] = [n + 1, rest - small]
  return { n, rest }
}
/** The total of what is in, from the cards up, or null while something is open. */
function recount(e: Errand, w: Work): number | null {
  let total: number | null = null
  for (const [k, it] of w.in.entries()) {
    const c = e.cards[it.card]!
    let mine = c.n
    if (c.each !== null) {
      if (!it.own) return null
      mine = plainly(c.n, it.own, c.each).n
    }
    if (k === 0) {
      total = mine
      continue
    }
    if (!it.op || total === null) return null
    const { n, rest }: { n: number; rest: number } = plainly(total, it.op, mine)
    if (rest && !it.keep) return null
    total = !rest || it.keep === 'full' ? n : it.keep === 'more' ? n + 1 : rest
  }
  return total
}
/** The line that can be settled now, if one is open. */
const openRow = (e: Errand, w: Work): Row | null => {
  const last = rowsOf(e, w).at(-1)
  return last && last.goes === null ? last : null
}

describe('the tally (TE-04 to TE-08)', () => {
  it('TE-05: a sign makes a number, the bigger one first, or isn’t there', () => {
    for (let a = 1; a < 70; a++)
      for (let b = 1; b < 70; b++)
        for (const op of OPS) {
          const want = plainly(a, op, b)
          expect(sum(a, op, b)).toEqual(want.n < 1 || want.n > 999 ? null : want)
        }
    expect(sum(6, '-', 6)).toBeNull()
    expect(sum(4, '-', 6)).toEqual({ n: 2, rest: 0 })
    expect(sum(4, '/', 46)).toEqual({ n: 11, rest: 2 })
    expect([sum(990, '+', 9), sum(990, '+', 10), sum(500, 'x', 2)]).toEqual([
      { n: 999, rest: 0 },
      null,
      null,
    ])
    expect(inOrder(3, '-', 24)).toEqual([24, 3])
    expect(inOrder(3, '+', 24)).toEqual([3, 24])
    // Within one card nothing may be left over; between two it may.
    const row = { k: 0, a: 4, b: 6, op: null, out: null, keep: null, goes: null } as const
    expect(signsOf({ ...row, part: 'own' })).toEqual(['+', '-', 'x'])
    expect(signsOf({ ...row, part: 'op' })).toEqual(['+', '-', 'x', '/'])
    expect(signsOf({ ...row, part: 'own', a: 6, b: 6 })).toEqual(['+', 'x', '/'])
    expect(signsOf({ ...row, part: 'only' })).toEqual([])
  })

  it('TE-04: every round of every level comes to its right answer by the errand’s own steps', () => {
    for (const level of LEVELS)
      for (const e of ROUNDS.pool(level)) {
        let w = NOTHING
        for (const i of needed(e)) {
          w = bringIn(e, w, i)
          for (let row = openRow(e, w); row; row = openRow(e, w)) {
            const { what } = e.cards[i]!
            const op =
              row.part === 'own' ? 'x' : what === 'size' ? '/' : what === 'fewer' ? '-' : '+'
            expect(signsOf(row), e.id).toContain(op)
            w = row.op ? pickOne(e, w, row, keepOf(e)) : choose(e, w, row, op)
          }
        }
        expect(judge(e, totalOf(e, w)!), e.id).toBe('right')
        // Every line is one of the errand's own steps.
        const steps = stepsOf(e).map((s) => [s.a, s.op, s.b].join(' '))
        expect(rowsOf(e, w).flatMap((r) => (r.op ? [[r.a, r.op, r.b].join(' ')] : []))).toEqual(
          steps,
        )
        expect(read(JSON.parse(JSON.stringify(w)), e)).toEqual(w)
      }
  })

  it('TE-03: every order of the cards it needs comes to the right number, at every round there is', () => {
    const orders = (all: readonly number[]): number[][] =>
      all.length < 2
        ? [[...all]]
        : all.flatMap((c) => orders(all.filter((x) => x !== c)).map((rest) => [c, ...rest]))
    /** How many are wanted, from the story alone. */
    const wantedOf = (e: Errand): number => {
      let all = 0
      let holds = 1
      for (const c of e.cards) {
        if (c.what === 'size') holds = c.n
        else if (c.what === 'fewer') all -= c.n
        else if (!['songs', 'flags', 'kites'].includes(c.what)) all += c.n * (c.each ?? 1)
      }
      let full = 0
      for (; all >= holds; all -= holds) full++
      return e.ask === 'left' ? all : e.ask === 'full' ? full : full + (all ? 1 : 0)
    }
    for (const level of LEVELS)
      for (const e of ROUNDS.pool(level))
        for (const order of orders(needed(e)))
          // Each line as soon as it is there, or all of them when every card is in.
          for (const early of [true, false]) {
            let w = NOTHING
            const work = (): void => {
              for (let row = openRow(e, w); row; row = openRow(e, w)) {
                const { what } = e.cards[w.in[row.k]!.card]!
                const fewer = w.in
                  .slice(0, row.k + 1)
                  .some((it) => e.cards[it.card]!.what === 'fewer')
                const op = row.part === 'own' ? 'x' : what === 'size' ? '/' : fewer ? '-' : '+'
                expect(signsOf(row), e.id).toContain(op)
                w = row.op ? pickOne(e, w, row, keepOf(e)) : choose(e, w, row, op)
              }
            }
            for (const card of order) {
              w = bringIn(e, w, card)
              if (early) work()
            }
            work()
            const name = `${e.id} ${order.join()} ${String(early)}`
            expect(recount(e, w), name).toBe(wantedOf(e))
            expect(totalOf(e, w), name).toBe(wantedOf(e))
          }
  })

  it('TE-03: what holds them keeps the last line, its sign too while it works, and what was picked is asked again', () => {
    const e = first(5)
    const it = (
      card: number,
      own: 'x' | null,
      op: '+' | '/' | null,
      keep: 'more' | null = null,
    ) => ({
      card,
      own,
      op,
      keep,
    })
    let w = bringIn(e, NOTHING, 2)
    expect(rowsOf(e, w).map((r) => r.part)).toEqual(['only'])
    w = bringIn(e, w, 0)
    expect(w.in.map((i) => i.card)).toEqual([0, 2])
    w = choose(e, w, openRow(e, w)!, 'x')
    w = choose(e, w, openRow(e, w)!, '-')
    expect(totalOf(e, w)).toBe(36)
    w = choose(e, w, rowsOf(e, w)[0]!, '+') // 13 ÷ 4 = 3 R 1
    w = choose(e, w, rowsOf(e, w)[1]!, '/')
    w = pickOne(e, w, openRow(e, w)!, 'more')
    expect(totalOf(e, w)).toBe(4)
    // One more card goes in above it, and it waits.
    w = bringIn(e, w, 1)
    expect(w.in.map((i) => [i.card, i.op, i.keep])).toEqual([
      [0, null, null],
      [1, null, null],
      [2, '/', null],
    ])
    expect(rowsOf(e, w)).toHaveLength(2)
    w = choose(e, w, openRow(e, w)!, '+')
    // Its sign is still there, and the three to pick from.
    expect(rowsOf(e, w).at(-1)).toMatchObject({ a: 19, op: '/', b: 4, keep: null, goes: null })
    // A round that was kept the other way round is read into this order.
    expect(read({ in: [it(2, null, null), it(0, 'x', '+'), it(1, null, '+')] }, e)).toEqual({
      in: [it(0, 'x', null), it(1, null, '+'), it(2, null, null)],
    })
    expect(read({ in: [it(0, 'x', null), it(2, null, '/'), it(1, null, '+')] }, e)).toEqual({
      in: [it(0, 'x', null), it(1, null, '+'), it(2, null, '/')],
    })
    // 6 ÷ 4 = 1 R 2, and then the wagons: what was picked of it says nothing of 46 ÷ 4.
    expect(read({ in: [it(1, null, null), it(2, null, '/', 'more'), it(0, 'x', '+')] }, e)).toEqual(
      {
        in: [it(1, null, null), it(0, 'x', '+'), it(2, null, '/')],
      },
    )
  })

  for (const [shape, window] of Object.entries(WINDOWS))
    it(`TE-03: every card dragged straight down comes in, wherever the finger is on it (${shape})`, () => {
      for (const [level, e] of [
        ...LEVELS.map((l) => [l, first(l)] as const),
        [5, some(5, (r) => r.spare !== null)] as const,
      ]) {
        const g = open(part, { window, calm: true, kept: kept(level, e.id) })
        const last = lawnOf(g, window)[1]
        e.cards.forEach((_, i) => {
          for (const across of [1 / 4, 1 / 2, 3 / 4]) {
            const { x, y, w, h } = g.key(cardKey(e, i))
            g.drag([x + w * across, y + h / 2], [x + w * across, last])
            expect(work(g)?.in, `${String(window)} ${e.id} ${String(i)} ${String(across)}`).toEqual(
              [{ card: i, own: null, op: null, keep: null }],
            )
            g.press(backKey(e, i))
          }
        })
        g.game.stop()
      }
    })

  it('whatever is done, in thousands of moves: nothing sticks, no sign does nothing, and the total is what a plain count makes it', () => {
    const random = seededRandom(11)
    const pick = <T>(all: readonly T[]): T => all[Math.floor(random() * all.length)]!
    for (let game = 0; game < 260; game++) {
      const e = pick(ROUNDS.pool(pick(LEVELS)))
      let w = NOTHING
      for (let move = 0; move < 40; move++) {
        const rows = rowsOf(e, w)
        const out = e.cards.flatMap((_, i) => (isIn(w, i) ? [] : [i]))
        // Any line can be opened again, and any sign of it pressed.
        const signs = rows.flatMap((r) =>
          signsOf(r).flatMap((op) => (op === r.op ? [] : [{ r, op }])),
        )
        const keeps = rows.flatMap((r) =>
          r.part === 'op' && r.out?.rest
            ? KEEPS.flatMap((k) => (k === r.keep ? [] : [{ r, k }]))
            : [],
        )
        const dice = random()
        const was = w
        if (dice < 0.4 && signs.length) {
          const { r, op } = pick(signs)
          const to = plainly(r.a, op, r.b)
          expect(to.n).toBeGreaterThan(0)
          expect(to.n).toBeLessThan(1000)
          w = choose(e, w, r, op)
          expect(rowsOf(e, w).find((q) => q.k === r.k && q.part === r.part)?.out).toEqual(to)
        } else if (dice < 0.6 && keeps.length) {
          const { r, k } = pick(keeps)
          w = pickOne(e, w, r, k)
          // A line under it keeps what was picked of it only where all of it is as it was.
          for (const q of rowsOf(e, w)) if (q.k > r.k && q.keep) expect(rows).toContainEqual(q)
          expect(rowsOf(e, w).find((q) => q.k === r.k && q.part === 'op')?.goes).toBe(
            picked(r.out!, k),
          )
        } else if (dice < 0.88 && out.length) w = bringIn(e, w, pick(out))
        else if (w.in.length) w = takeBack(e, w, pick(w.in).card)
        else continue
        expect(w).not.toEqual(was)
        expect(totalOf(e, w)).toBe(recount(e, w))
        expect(tidy(e, w)).toEqual(w)
        expect(read(JSON.parse(JSON.stringify(w)), e)).toEqual(w)
        // What is open has signs to choose from, or three numbers.
        const row = openRow(e, w)
        if (row && !row.op) expect(signsOf(row).length).toBeGreaterThan(0)
        else if (row) expect(row.out?.rest).toBeGreaterThan(0)
        // Never more lines than there is room for.
        expect(rowsOf(e, w).length).toBeLessThanOrEqual(mostLines(e))
      }
      // From wherever that came to, the errand can still be done.
      for (const { card } of w.in) w = takeBack(e, w, card)
      expect(w).toEqual(NOTHING)
    }
  })

  for (const [shape, window] of Object.entries({ ...WINDOWS, low: [667, 375] as const }))
    it(`TE-03 to TE-08: a whole errand by drags and by taps (${shape})`, () => {
      const e = first(5)
      const g = open(part, { window, kept: kept(5, e.id) })
      const spot = (i: number) => g.key(cardKey(e, i)).middle
      const lawn = lawnOf(g, window)
      const live = (): boolean => !g.key('Submit').node.disabled
      expect(art(g)).toContain(words.HERE)
      // Let go of over the other cards, it comes to nothing.
      g.drag(spot(0), spot(1))
      expect(work(g)?.in ?? []).toEqual([])
      g.drag(spot(0), lawn)
      expect(work(g)?.in).toEqual([{ card: 0, own: null, op: null, keep: null }])
      expect(art(g)).not.toContain(words.HERE)
      expect(live()).toBe(false)
      // Back, by a tap on what stayed behind, and in again by a tap.
      g.tap(g.key(backKey(e, 0)).middle)
      expect(work(g)?.in).toEqual([])
      g.tap(spot(0))
      g.tap(g.key('Times').middle)
      expect(g.said()).toBe('5 times 8 is 40. The total is 40.')
      // TE-07: the total stands in the box at once, with cards still to come.
      expect(live()).toBe(true)
      expect(art(g).replaceAll(' ', '')).toContain('5×8=40')
      g.drag(spot(1), lawn)
      expect(live()).toBe(false)
      g.tap(g.key('Plus').middle)
      g.drag(spot(2), lawn)
      expect(g.labels()).toEqual(expect.arrayContaining(['Plus', 'Minus', 'Times', 'Divide']))
      g.tap(g.key('Divide').middle)
      expect(g.said()).toBe('46 divided by 4 is 11, and 2 left over. Which number goes on?')
      expect(live()).toBe(false)
      expect(g.labels()).not.toContain('Plus')
      g.tap(g.key(KEEP.full).middle)
      expect(live()).toBe(true)
      expect(g.key(KEEP.full).node.getAttribute('aria-pressed')).toBe('true')
      g.tap(g.key(KEEP.more).middle)
      expect(g.said()).toContain('The total is 12.')
      // A card that is in can't be dragged about.
      g.drag(g.key(backKey(e, 1)).middle, lawn)
      expect(work(g)?.in).toHaveLength(3)
      settle(g)
      expect(g.line()).toBe(RESULT.right)
    })

  it('TE-03, TE-18: the cards can come in any order, and a later one in groups writes two lines', () => {
    const e = first(1)
    const g = open(part, { window: WINDOWS.wide, kept: kept(1, e.id) })
    g.press(cardKey(e, 1))
    expect(g.said()).toBe('The total is 3.')
    expect(g.key('Submit').node.disabled).toBe(false)
    expect(g.labels().filter((l) => l.startsWith('Line'))).toEqual([])
    g.press(cardKey(e, 0))
    g.press('Times')
    expect(g.said()).toBe('3 and 24. Which sign goes between them?')
    g.press('Plus')
    expect(rowsOf(e, work(g)!).map((r) => r.part)).toEqual(['only', 'own', 'op'])
    settle(g)
    expect(g.line()).toBe(RESULT.right)
  })

  it('TE-06: a line opens again, only one at a time, and what comes after it is worked out anew', () => {
    const e = first(5)
    const g = open(part, { window: WINDOWS.wide, kept: kept(5, e.id) })
    solve(g, e)
    g.tap(g.key(/^Line 1/).middle)
    expect(g.key('Times').node.getAttribute('aria-pressed')).toBe('true')
    expect(g.labels().some((l) => KEEP.more.test(l))).toBe(false)
    // Nothing has changed yet, and the total stands.
    expect(g.key('Submit').node.disabled).toBe(false)
    // Its own sign closes it again.
    g.press('Times')
    expect(g.labels()).not.toContain('Times')
    expect(g.labels().some((l) => KEEP.more.test(l))).toBe(true)
    // Another one: 13 people, 19 with those on foot, 4 at a table: 4 R 3.
    g.press(/^Line 1/)
    g.press('Plus')
    expect(rowsOf(e, work(g)!).map((r) => [r.a, r.op, r.b, r.goes])).toEqual([
      [5, '+', 8, 13],
      [13, '+', 6, 19],
      [19, '/', 4, null],
    ])
    // It was picked of 11 R 2, and this is another remainder.
    g.press(KEEP.more)
    expect(totalOf(e, work(g)!)).toBe(5)
    // The line with three numbers has its signs too, and by its own sign the three again.
    g.press(/^Line 3/)
    expect(g.labels()).toContain('Minus')
    g.press('Divide')
    g.press(KEEP.rest)
    expect(totalOf(e, work(g)!)).toBe(3)
    // The bigger number goes first, whichever came first.
    g.press(/^Line 1/)
    g.press('Minus')
    g.press(/^Line 2/)
    g.press('Minus')
    expect(rowsOf(e, work(g)!).map((r) => [r.a, r.op, r.b])).toEqual([
      [8, '-', 5],
      [6, '-', 3],
      [4, '/', 3],
    ])
  })

  it('TE-06: a line that no longer works is open again, and what comes after it waits', () => {
    const e = first(5)
    // Made to come out as the same number twice: a minus that made something makes nothing.
    const twin: Errand = {
      ...e,
      cards: [
        { n: 9, what: 'wagon', each: 4 },
        { n: 5, what: 'more', each: null },
        { n: 3, what: 'size', each: null },
      ],
    }
    let t: Work = NOTHING
    for (const [card, op] of [
      [0, 'x'],
      [1, '-'],
      [2, '-'],
    ] as const) {
      t = bringIn(twin, t, card)
      t = choose(twin, t, openRow(twin, t)!, op)
    }
    expect(totalOf(twin, t)).toBe(28)
    t = choose(twin, t, rowsOf(twin, t)[0]!, '-') // 9 − 4 = 5, and 5 − 5 is nothing
    expect(t.in.map((it) => it.op)).toEqual([null, null, '-'])
    expect(totalOf(twin, t)).toBeNull()
    expect(rowsOf(twin, t)).toHaveLength(2)
    // The last card's sign waits, and works again with the next one.
    t = choose(twin, t, openRow(twin, t)!, '+')
    expect(rowsOf(twin, t).map((r) => r.goes)).toEqual([5, 10, 7])
  })

  it('TE-08: a card after a sharing out goes on from the number that was picked', () => {
    const e = first(5)
    for (const [keep, all] of [
      ['full', 6],
      ['more', 7],
      ['rest', 4],
    ] as const) {
      const g = open(part, { window: WINDOWS.wide, kept: kept(5, e.id) })
      g.press(cardKey(e, 0))
      g.press('Times')
      g.press(cardKey(e, 1))
      g.press('Divide') // 40 ÷ 6 = 6 R 4
      expect(totalOf(e, work(g)!)).toBeNull()
      g.press(KEEP[keep])
      expect(g.labels()).toContain('Line 2: 40 divided by 6 is 6, and 4 left over')
      expect(totalOf(e, work(g)!)).toBe(all)
      g.press(cardKey(e, 2))
      // The three are put away while the next line is open, and the line says which of them went on.
      expect(g.labels().some((l) => KEEP[keep].test(l))).toBe(false)
      expect(g.labels()).toContain(
        `Line 2: 40 divided by 6 is 6, and 4 left over, and ${String(all)} goes on`,
      )
      expect(art(g)).toContain('6 R 4')
      const line = [...g.root.querySelectorAll('#art text')].map((t) => t.textContent)
      expect(line[line.indexOf('6 R 4') + 1]).toBe(String(all))
      g.press('Plus')
      expect(totalOf(e, work(g)!)).toBe(all + 4)
      g.game.stop()
    }
  })

  it('SH-02: a card comes back when the finger is taken away from it, or lets go of it beside the lawn', () => {
    const e = first(1)
    const g = open(part, { window: WINDOWS.wide, kept: kept(1, e.id) })
    const [x, y] = g.key(cardKey(e, 0)).middle
    g.send('down', [x, y])
    g.send('move', [x + 30, y + 90])
    run(0.1)
    expect(markup(g)).toContain('rotate(-2')
    g.send('cancel', [x, y])
    run(0.2)
    expect(work(g)?.in ?? []).toEqual([])
    // Beside both of them: over the keeper.
    g.drag([x, y], [90, 300])
    expect(work(g)?.in ?? []).toEqual([])
    expect(g.labels()).toContain(cardKey(e, 0))
  })

  it('SH-33: a sign that goes when it is pressed hands the keyboard on', () => {
    const e = first(5)
    const g = open(part, { window: WINDOWS.wide, kept: kept(5, e.id) })
    const by = (name: string | RegExp): void => {
      g.key(name).node.focus()
      g.press(name)
      const at = g.root.activeElement as HTMLButtonElement
      expect(at.hidden || at.disabled, String(name)).toBe(false)
    }
    for (const name of [
      cardKey(e, 0),
      'Times',
      cardKey(e, 1),
      'Plus',
      cardKey(e, 2),
      'Divide',
      KEEP.more,
      /^Line 3/,
      'Minus',
    ])
      by(name)
    expect(totalOf(e, work(g)!)).toBe(42)
  })
})

describe('what is kept (SH-50, TE-11)', () => {
  it('reads back only what can have been made', () => {
    const e = first(5)
    const it = { card: 0, own: 'x', op: null, keep: null } as const
    const w: Work = { in: [it, { card: 2, own: null, op: '/', keep: null }] }
    expect(read(w, e)).toEqual(w)
    for (const odd of [
      { in: 'x' },
      { in: [null] },
      { in: [{ ...it, card: 9 }] },
      { in: [{ ...it, card: '0' }] },
      { in: [it, it] },
      { in: [{ ...it, own: '?' }] },
      { in: [{ ...it, card: 1 }] },
      { in: [it, { card: 2, own: null, op: 'and', keep: null }] },
      [],
      7,
      null,
    ])
      expect(read(odd, e), JSON.stringify(odd)).toBeNull()
    // What makes no sense there is let go of, and the rest stays.
    expect(read({ in: [{ ...it, own: '/' }] }, e)).toEqual({ in: [{ ...it, own: null }] })
    expect(read({ in: [{ ...it, op: '+', keep: 'more' }] }, e)).toEqual({ in: [it] })
    expect(read({ in: [it, { ...w.in[1], keep: 'more' }] }, e)).toEqual(w)
    expect(read({ in: [it, { ...w.in[1], keep: 'some' }] }, e)).toEqual(w)
  })

  it('comes back in the middle, with a line open and with its three numbers out', () => {
    const e = first(3)
    const g = open(part, { window: WINDOWS.square, kept: kept(3, e.id) })
    g.press(cardKey(e, 0))
    g.press(cardKey(e, 1))
    const early = open(part, { window: WINDOWS.square, kept: g.wrote.at(-1)! })
    expect(early.work()).toEqual(g.work())
    expect(early.labels()).toContain('Plus')
    g.press('Plus')
    g.press(cardKey(e, 2))
    g.press('Divide')
    const back = open(part, { window: WINDOWS.square, kept: g.wrote.at(-1)! })
    expect(back.work()).toEqual(g.work())
    back.press('7, one more')
    settle(back)
    expect(back.line()).toBe(RESULT.right)
  })

  it('TE-11: a round of the first version, whatever was made in it, opens with nothing brought in', () => {
    for (const level of LEVELS) {
      const e = first(level)
      for (const old of [
        { first: null, steps: [], left: null, right: null, hung: null },
        { first: null, steps: [], left: 0, right: 1, hung: null },
        { first: 0, steps: [['x', 1]], left: null, right: null, hung: 'full' },
      ]) {
        const text = kept(level, e.id, { work: old, begun: true }, { level, stars: 2, climb: 1 })
        const g = open(part, { window: WINDOWS.wide, kept: text })
        expect(g.aside).toEqual([])
        expect(g.work<Work>()).toEqual(NOTHING)
        expect(g.state()).toMatchObject({
          level,
          stars: 2,
          climb: 1,
          unfinished: { id: e.id, begun: false },
        })
        expect(art(g)).toContain(words.HERE)
        if (old.hung) {
          solve(g, e)
          settle(g)
          expect(g.line()).toBe(RESULT.right)
        }
        g.game.stop()
      }
    }
    // One of the first version's that isn't among the errands any more is put away, and another one is there.
    for (const [level, id] of [
      [1, 'plates:all:w5x7+2'],
      [2, 'tables:all:b2x6/4'],
    ] as const) {
      expect(ROUNDS.pool(level).map((e) => e.id)).not.toContain(id)
      const text = kept(level, id, { work: { first: 0 }, begun: true }, { stars: 2, climb: 1 })
      const gone = open(part, { kept: text })
      expect(gone.aside).toEqual([])
      expect(gone.work<Work>()).toEqual(NOTHING)
      expect(gone.state()).toMatchObject({ level, stars: 2, climb: 1 })
      const now = gone.state()['unfinished'] as { id: string }
      expect(ROUNDS.pool(level).map((e) => e.id)).toContain(now.id)
    }
  })

  it('TE-13: after a miss the same errand opens with its tally to put right, and counts for nothing', () => {
    const e = first(5)
    const start = kept(5, e.id, {}, { run: 1, climb: 1 })
    const g = open(part, { window: WINDOWS.wide, kept: start })
    solve(g, e, { keep: 'full' })
    const made = g.work()
    settle(g)
    const missed = g.state()
    expect(g.line()).toBe(RESULT.few)
    expect(g.labels()).not.toContain('Again')
    g.press('Change it')
    expect(g.work()).toEqual(made)
    // The same errand, and nothing else has moved.
    const { unfinished, ...rest } = g.state() as { unfinished: Record<string, unknown> }
    expect({ ...rest, unfinished: null }).toEqual(missed)
    expect(unfinished).toMatchObject({ id: e.id, level: 5, fixed: false, counts: 'nothing' })
    expect(g.line()).toContain('How many tables?')
    expect(g.key('Submit').node.disabled).toBe(false)
    // It is kept like any other.
    const back = open(part, { window: WINDOWS.wide, kept: g.wrote.at(-1)! })
    expect(back.work()).toEqual(made)
    g.press(KEEP.more)
    settle(g)
    expect(g.line()).toBe(RESULT.right)
    // The picture of why had the right number in it, so this one earns nothing: no star, no run, no step up.
    expect(g.state()).toEqual(missed)
    // After a right one it is Again, from nothing.
    expect(g.labels()).not.toContain('Change it')
    g.press('Again')
    expect(g.work<Work>()).toEqual(NOTHING)
  })

  it('TE-13, BK-141: on a later day it is Again once more, and starts the level’s first round', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 0, 1, 20) })
    const e = first(3)
    const g = open(part, { kept: kept(3, e.id, {}, { lastVisitDay: '2027-01-01' }) })
    solve(g, e, { keep: 'full' })
    settle(g)
    expect(g.labels()).toContain('Change it')
    vi.setSystemTime(new Date(2027, 0, 2, 9))
    g.game.front()
    expect(g.labels()).not.toContain('Change it')
    g.press('Again')
    expect(g.work<Work>()).toEqual(NOTHING)
    vi.useRealTimers()
  })
})

describe('the festival (TE §3)', () => {
  it('has everybody and everything in it, truly counted, whatever number was given', () => {
    for (const level of LEVELS)
      for (const e of ROUNDS.pool(level).slice(0, 40)) {
        const right = rightOf(e)
        for (const n of [0, 1, right - 1, right, right + 1, right + 9, allOf(e), 400]) {
          const f = festival(e, n)
          expect(f.from).toHaveLength(Math.max(cameOf(e), 0) + (e.then?.op === '+' ? e.then.n : 0))
          expect(f.to, `${e.id} ${String(n)}`).toHaveLength(allOf(e))
          const holders = f.blocks.filter((b) => b.what === 'holder')
          const heap = f.blocks.find((b) => b.what === 'heap')
          const heaped = heap?.what === 'heap' ? heap.n : 0
          expect(holders.length + heaped).toBe(e.ask === 'left' ? fullOf(e) : n)
          // No more in one than it holds, and all of them somewhere.
          holders.forEach((b) => {
            expect(b.guests).toBeLessThanOrEqual(e.size)
          })
          if (e.come.way === 'groups')
            expect(f.arrive.filter((b) => b.what === 'holder')).toHaveLength(e.come.many)
          if (e.ask === 'left') {
            const pig = f.blocks.findIndex((b) => b.what === 'pig')
            expect(f.to.filter((s) => s.block === pig).length).toBe(
              Math.max(restOf(e), Math.min(n, allOf(e))),
            )
          }
        }
      }
  })

  it('draws each of them on the screen, in every window, and nobody under the buttons or off the window', () => {
    for (const window of Object.values(WINDOWS))
      for (const [level, keep] of [
        [1, 'more'],
        [3, 'full'],
        [5, 'more'],
      ] as const) {
        const e = first(level)
        const g = open(part, { window, calm: true, kept: kept(level, e.id) })
        solve(g, e, { keep })
        const submit = g.key('Submit')
        g.press('Submit')
        // With reduce motion on each part shows its end: here everybody has a place.
        run(e.then ? 4.6 : 3.5)
        const svg = g.root.getElementById('art')!
        const [x = 0, y = 0, w = 0, h = 0] = svg.getAttribute('viewBox')!.split(' ').map(Number)
        const folk = [...svg.querySelectorAll('g[data-who]')].filter(
          (n) => (n as SVGGElement).style.display !== 'none',
        )
        expect(folk).toHaveLength(allOf(e))
        for (const n of folk) {
          const [fx = 0, fy = 0] = [
            ...(n.getAttribute('transform') ?? '').matchAll(/-?[\d.]+/g),
          ].map(Number)
          const [px, py] = [((fx - x) / w) * window[0], ((fy - y) / h) * window[1]]
          expect(px).toBeGreaterThan(4)
          expect(px).toBeLessThan(window[0] - 4)
          expect(py).toBeGreaterThan(60)
          expect(py).toBeLessThan(window[1])
          // Clear of the Submit button's corner.
          expect(px > submit.x - 2 && py > submit.y + 26, `${String(window)} ${e.id}`).toBe(false)
        }
        g.game.stop()
      }
  })

  it('tells few, right and many apart in words, for all three questions', () => {
    const tries: readonly (readonly [Level, Errand, Parameters<typeof solve>[2], string])[] = [
      [1, first(1), { steps: 1 }, RESULT.few],
      [3, first(3), { keep: 'full' }, RESULT.few],
      [3, first(3), { steps: 1 }, RESULT.many],
      [4, first(4), {}, RESULT.right],
      [4, first(4), { keep: 'more' }, RESULT.many],
      [4, some(4, (e) => e.kind === 'crates' && e.ask === 'full'), { keep: 'more' }, RESULT.many],
      [4, some(4, (e) => e.kind === 'pies' && e.ask === 'full'), { keep: 'more' }, RESULT.many],
      [4, some(4, (e) => e.ask === 'full' && restOf(e) < fullOf(e)), { keep: 'rest' }, RESULT.few],
      [
        4,
        some(4, (e) => e.ask === 'left' && restOf(e) > fullOf(e) + 1),
        { keep: 'full' },
        RESULT.few,
      ],
      [5, first(5), { steps: 2 }, RESULT.many],
      [5, some(5, (e) => e.kind === 'crates' && e.then?.op === '-'), {}, RESULT.right],
      [5, some(5, (e) => e.kind === 'pies' && e.then?.op === '-'), {}, RESULT.right],
      [5, some(5, (e) => e.kind === 'wagons'), { steps: 2 }, RESULT.many],
    ]
    for (const [level, e, how, line] of tries) {
      const g = open(part, { window: WINDOWS.wide, kept: kept(level, e.id) })
      solve(g, e, how)
      g.press('Submit')
      for (let i = 0; i < 24; i++) {
        run(0.5)
        expect(markup(g), e.id).not.toMatch(/NaN|undefined|Infinity/)
      }
      expect(g.line(), e.id).toBe(line)
      // TE-12: the math of every step, the right number, and the player's where it was another.
      for (const s of stepsOf(e)) {
        const [a, b] = words.written(s).split('= ')
        expect(art(g)).toContain(`${a ?? ''}=${b ?? ''}`)
      }
      expect(art(g)).toContain(String(rightOf(e)))
      expect(art(g).includes('You had')).toBe(line !== RESULT.right)
      if (level > 2) expect(art(g).replaceAll(' ', '')).toContain(restLine(e).replaceAll(' ', ''))
      // TE-13.
      expect(g.labels()).toContain(line === RESULT.right ? 'Again' : 'Change it')
      expect(g.labels()).toContain('Next')
      g.game.stop()
    }
  }, 30_000)

  it('tries the number out in the corner, and piles up what is far too many under a sign', () => {
    const e = first(5)
    const g = open(part, { window: WINDOWS.wide, kept: kept(5, e.id) })
    solve(g, e, { steps: 2 }) // 46 tables, where 12 are right
    g.press('Submit')
    run(6)
    expect(art(g)).toContain('46')
    expect(art(g)).toContain('30 more')
    // Geese at the four that are drawn, with their napkins on.
    expect(markup(g).split('#e8862a').length - 1).toBeGreaterThanOrEqual(4 * 4 * 2)
  })

  it('SH-04: hurried, it ends as it does when it is watched', () => {
    const e = first(5)
    const end = (quick: boolean): string => {
      const g = open(part, { window: WINDOWS.wide, kept: kept(5, e.id) })
      solve(g, e, { keep: 'full' })
      if (quick) settle(g)
      else {
        g.press('Submit')
        run(12)
      }
      const [why] = [...g.root.querySelectorAll('#art > g > g')].slice(-1)
      return why?.innerHTML ?? ''
    }
    expect(end(true)).toBe(end(false))
    expect(end(true)).toContain('46')
  })

  it('TE-18: a card that nobody needs can stay where it is', () => {
    const e = some(5, (r) => r.spare !== null)
    const g = open(part, { window: WINDOWS.wide, kept: kept(5, e.id) })
    solve(g, e)
    expect(work(g)?.in).toHaveLength(3)
    settle(g)
    expect(g.line()).toBe(RESULT.right)
    expect(e.cards).toHaveLength(4)
  })

  it('a window that changes in the middle of it, or after it, is filled again', () => {
    const e = first(5)
    const g = open(part, { window: WINDOWS.wide, kept: kept(5, e.id) })
    solve(g, e)
    g.press('Submit')
    run(3)
    window.dispatchEvent(new Event('resize'))
    run(9)
    window.dispatchEvent(new Event('resize'))
    run(0.1)
    expect(g.line()).toBe(RESULT.right)
    expect(art(g)).toContain('46 ÷ 4 =')
  })
})

describe('what is read', () => {
  it('SH-33: a screen reader hears the story, the total after each change, and what became of it', () => {
    const e = first(5)
    const g = open(part, { kept: kept(5, e.id) })
    expect(g.said()).toBe(
      'Everybody who comes gets a seat. How many tables? 5 wagons, 8 people in each. 6 on foot. 4 at each table.',
    )
    g.press(cardKey(e, 0))
    expect(g.said()).toBe('5 and 8. Which sign goes between them?')
    g.press(backKey(e, 0))
    expect(g.said()).toBe('Nobody is on the lawn.')
    solve(g, e, { keep: 'full' })
    expect(g.said()).toBe('46 divided by 4 is 11, and 2 left over. The total is 11.')
    expect(g.labels()).toEqual(
      expect.arrayContaining([
        'Take back 5 wagons, 8 people in each',
        'Line 1: 5 times 8 is 40',
        'Line 3: 46 divided by 4 is 11, and 2 left over',
        '11, only the full ones',
        '2, just what is left over',
      ]),
    )
    g.press(/^Line 2/)
    expect(g.said()).toBe('40 plus 6 is 46. Which sign goes between them?')
    settle(g)
    expect(g.said()).toBe(
      'There are 46 people, and 11 tables. 4 to a table makes 11 tables full. 2 people still need a table. The number is 12 tables. Not yet. That isn’t enough.',
    )
  })

  it('TE-13, SH-08: it hears what the tally holds when a round is there again', () => {
    const e = first(5)
    const story = `Everybody who comes gets a seat. How many tables? ${NAME.story(e)}`
    const g = open(part, { window: WINDOWS.wide, kept: kept(5, e.id) })
    solve(g, e, { keep: 'full' })
    const holds =
      'On the tally: 5 times 8 is 40. 40 plus 6 is 46. 46 divided by 4 is 11, and 2 left over. The total is 11.'
    expect(open(part, { window: WINDOWS.wide, kept: g.wrote.at(-1)! }).said()).toBe(
      `${story} ${holds}`,
    )
    settle(g)
    g.press('Change it')
    expect(g.said()).toBe(`${story} ${holds}`)
    // With a line open, and a number that went on.
    g.press(/^Line 2/)
    g.press('Divide')
    g.press(KEEP.more)
    expect(open(part, { window: WINDOWS.wide, kept: g.wrote.at(-1)! }).said()).toBe(
      `${story} On the tally: 5 times 8 is 40. 40 divided by 6 is 6, and 4 left over, and 7 goes on. ` +
        '7 divided by 4 is 1, and 3 left over. Which number goes on?',
    )
  })

  it('TE-25: For real? ends with what one of these holds in this round, and gives no step away', () => {
    const last = 'A number is only an answer once it fits the story.'
    const end = (e: Errand): string => spoken(words.footOf(e))
    expect(end(first(4))).toBe(`36 fit on a bus, and 8 in a crate here. ${last}`)
    expect(end(first(2))).toBe(`36 fit on a bus, and 4 at a table here. ${last}`)
    expect(end(first(1))).toBe(`36 fit on a bus, and 6 in a wagon here. ${last}`)
    const spec = readFileSync('../specs/stalls/w04-town-hall-errands.md', 'utf8')
    expect(spec).toContain(`"${end(first(4))}"`)
    for (const level of LEVELS)
      for (const e of ROUNDS.pool(level)) {
        const told = words.footOf(e).flatMap((b) => (typeof b === 'string' ? [] : [b.chip]))
        expect(told[0]).toBe('36')
        expect(numbersOf(e).map(String)).toContain(told[1])
      }
  })

  it('TS-57: For real? has its button in every window, on nothing, and its page has every word', () => {
    for (const window of [...Object.values(WINDOWS), [667, 375]] as const)
      for (const level of [1, 4, 5] as const) {
        const e = first(level)
        const g = open(part, { window, kept: kept(level, e.id) })
        const b = g.key('For real?')
        expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(48)
        for (const o of g.all(/./))
          if (o.node !== b.node)
            expect(
              b.x < o.x + o.w && o.x < b.x + b.w && b.y < o.y + o.h - 0.5 && o.y < b.y + b.h - 0.5,
              `${String(window)} ${o.node.getAttribute('aria-label') ?? ''}`,
            ).toBe(false)
        g.press('For real?')
        const page = g.root.getElementById('lesson')!
        const said = page.textContent.replaceAll(/\s/g, '')
        for (const text of [
          words.REAL.title,
          ...words.REAL.cards.flatMap((c) => [c.head, c.text]),
          ...words.footOf(e).map((x) => (typeof x === 'string' ? x : x.chip)),
        ])
          expect(said, text).toContain(text.replaceAll(/\s/g, ''))
        expect(page.querySelectorAll('g[clip-path^="url(#real"]')).toHaveLength(3)
        expect(page.innerHTML).not.toMatch(/NaN|undefined|Infinity/)
        g.press('Close')
        expect(g.key('Submit').node.disabled).toBe(true)
        g.game.stop()
      }
  })

  it('TE-25: For real? has a drawing for each of its cards, and the numbers on them are true', () => {
    expect(REAL_ART).toHaveLength(words.REAL.cards.length)
    for (const draw of REAL_ART)
      for (const box of [
        { x: 0, y: 0, w: 460, h: 340 },
        { x: 5, y: 9, w: 240, h: 180 },
      ])
        for (const t of [0, 900, 9999])
          expect(draw(0, 0, box, t, false)).not.toMatch(/NaN|undefined|Infinity/)
    expect(sum(1128, '/', 36)).toEqual({ n: 31, rest: 12 })
    const all = JSON.stringify(words.REAL)
    expect(all).toContain('31, and 12 left over')
    expect(all).toContain('said 32')
  })
})
