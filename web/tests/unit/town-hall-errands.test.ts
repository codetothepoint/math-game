// specs/stalls/w04-town-hall-errands.md
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { spoken } from '../../src/stalls/shop/board.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import * as part from '../../src/stalls/town-hall-errands/open.ts'
import { REAL_ART } from '../../src/stalls/town-hall-errands/real.ts'
import {
  allOf,
  cameOf,
  fullOf,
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
import * as words from '../../src/stalls/town-hall-errands/words.ts'
import { done, read, type Work } from '../../src/stalls/town-hall-errands/work.ts'
import { first, needed, solve, tagKey } from '../errand-hands.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

beforeEach(setUp)
afterEach(tidy)
const { NAME, RESULT, orderOf, restLine, tagWords } = words
const work = (g: Stand): Work | null => g.work<Work>()
const art = (g: Stand): string => g.root.getElementById('art')?.textContent ?? ''
const markup = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
const some = (level: Level, fits: (e: Errand) => boolean): Errand => {
  const e = ROUNDS.pool(level).find(fits)
  if (!e) throw new Error('no such round')
  return e
}
const at = (level: Level, e: Errand, more: Partial<Work> = {}): string =>
  kept(level, e.id, {
    work: { first: null, steps: [], left: null, right: null, hung: null, ...more },
  })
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
        const numbers = e.tags.map((t) => t.n)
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
          // TE-01: the whole story is on the tags, and nothing else.
          numbers.length < 3 || numbers.length > (level === 5 ? 5 : 4),
          // No number stands there twice, and the answer isn't one of them (TE-06).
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
          e.kind === 'wagons' && e.tags.some((t) => t.what === 'wagon'),
        ]
        expect(bad.indexOf(true), `${String(level)}: ${e.id}`).toBe(-1)
      }
  })

  it('starts each level with the errand the spec gives', () => {
    const say = (l: Level): string => NAME.job(first(l))
    expect(say(1)).toBe('4 wagons, 6 people in each and 3 on foot. Plates for everyone: how many?')
    expect(say(2)).toBe(
      '19 grown-ups, 13 children and 4 at each table. Tables for everyone: how many?',
    )
    expect(say(3)).toBe(
      '23 grown-ups, 27 children and 8 fit in a wagon. Wagons for everyone: how many?',
    )
    expect(say(4)).toBe(
      '7 rows, 6 pumpkins in each and 8 fit in a crate. Left for the pig: how many?',
    )
    expect(say(5)).toBe(
      '5 wagons, 8 people in each, 6 on foot and 4 at each table. Tables for everyone: how many?',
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
    // A number of wagons and how many are in each stand side by side.
    for (const l of LEVELS)
      for (const e of ROUNDS.pool(l))
        if (e.come.way === 'groups') {
          const i = e.tags.findIndex((t) => t.what === 'each')
          expect(['wagon', 'boat', 'row', 'basket']).toContain(e.tags[i - 1]?.what)
        }
  })

  it('judges a step either side of what is right, for all three questions (TE-06)', () => {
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

  it('says every tag as it is said, and the reason under it', () => {
    for (const level of LEVELS)
      for (const e of ROUNDS.pool(level)) {
        for (const t of e.tags) {
          const said = tagWords(e, t)
          expect(said.split(' ').length, said).toBeLessThanOrEqual(4)
          expect(said).toMatch(/^[a-z- ]+$/)
        }
        expect(Object.values(words.ORDER)).toContain(orderOf(e))
        expect(restLine(e) === '', e.id).toBe(level <= 2)
      }
    expect(restLine(first(5))).toBe('2 people still need a table.')
    expect(restLine(first(3))).toBe('2 people still need a ride.')
    expect(restLine(first(4))).toBe('2 pumpkins are left for the pig.')
  })
})

describe('the adding machine (TE-02 to TE-05)', () => {
  it('TE-04: does one sum, keeps what is left over, and coughs at what it can’t do', () => {
    const a = (n: number, rest = 0) => ({ n, rest })
    for (let x = 0; x < 60; x++)
      for (let y = 1; y < 12; y++) {
        expect(sum(a(x), '+', y)).toEqual(a(x + y))
        expect(sum(a(x), 'x', y)).toEqual(a(x * y))
        expect(sum(a(x), '-', y)).toEqual(x < y ? null : a(x - y))
        const shared = sum(a(x), '/', y)
        if (x < y) expect(shared).toBeNull()
        else {
          expect(shared!.n * y + shared!.rest).toBe(x)
          expect(shared!.rest).toBeLessThan(y)
        }
      }
    expect(sum(a(9999), '+', 1)).toBeNull()
    expect(sum(a(9998), '+', 1)).toEqual(a(9999))
    for (const op of OPS) expect(sum(a(11, 2), op, 3)).toBeNull()
  })

  for (const [shape, window] of Object.entries({ ...WINDOWS, low: [667, 375] as const }))
    it(`TE-02 to TE-06: a whole errand by drags, and by taps (${shape})`, () => {
      const e = first(5)
      const g = open(part, { window, kept: kept(5, e.id) })
      const tag = (i: number) => g.key(tagKey(e, i)).middle
      const order = () => g.key(/^(Put .* on the order|Tables for everyone)/).middle
      // The slots are where a tag's own key goes once it is in one.
      g.tap(tag(0))
      const left = g.key('Take out 5 wagons').middle
      g.tap(tag(1))
      const right = g.key('Take out 8 people in each').middle
      expect(left[0]).toBeLessThan(right[0])
      expect(work(g)).toMatchObject({ left: 0, right: 1 })
      // Out again, one by a tap and one by a drag.
      g.tap(left)
      g.drag(right, tag(3))
      expect(work(g)).toMatchObject({ left: null, right: null })
      expect(g.key('Plus').node.disabled).toBe(true)
      // Dragged in, the second first; changed over; and one put on another.
      g.drag(tag(1), right)
      g.drag(tag(0), left)
      expect(work(g)).toMatchObject({ left: 0, right: 1 })
      g.drag(left, right)
      expect(work(g)).toMatchObject({ left: 1, right: 0 })
      g.drag(tag(2), right)
      expect(work(g)).toMatchObject({ left: 1, right: 2 })
      g.drag(tag(0), right)
      expect(work(g)).toMatchObject({ left: 1, right: 0 })
      // A tag of the story can't be the answer.
      g.drag(tag(2), order())
      expect(work(g)).toMatchObject({ left: 1, right: 0, hung: null })
      g.tap(g.key('Times').middle)
      expect(g.said()).toBe('8 times 5 is 40. It is in the left slot.')
      run(1.4)
      expect(art(g)).toContain('8 × 5 =40')
      expect(work(g)).toEqual({ first: 1, steps: [['x', 0]], left: null, right: null, hung: null })
      expect(g.key('Submit').node.disabled).toBe(true)
      // With the answer on the left, a tag goes to the right wherever it is put.
      g.drag(tag(2), left)
      expect(work(g)).toMatchObject({ left: null, right: 2 })
      g.tap(g.key('Plus').middle)
      g.tap(tag(3))
      g.tap(g.key('Divide').middle)
      expect(g.said()).toBe('46 divided by 4 is 11, and 2 left over. It is in the left slot.')
      // TE-06: it opens in three.
      g.drag(left, order())
      expect(work(g)?.hung).toBe('open')
      expect(g.key('Submit').node.disabled).toBe(true)
      expect(art(g)).toContain('11full')
      g.tap(g.key('11, only the full ones').middle)
      expect(work(g)?.hung).toBe('full')
      g.tap(g.key('12, one more').middle)
      expect(work(g)?.hung).toBe('more')
      expect(g.key('Submit').node.disabled).toBe(false)
      settle(g)
      expect(g.line()).toBe(RESULT.right)
      g.game.stop()
    })

  it('TE-03: the answer comes up in the left slot and is written down, and the keys light only for two', () => {
    const e = first(1)
    const g = open(part, { window: WINDOWS.wide, kept: kept(1, e.id) })
    const lit = (): boolean => markup(g).includes('#f0702e')
    expect(lit()).toBe(false)
    g.press(tagKey(e, 0))
    expect(lit()).toBe(false)
    g.press(tagKey(e, 1))
    expect(lit()).toBe(true)
    g.press('Times')
    expect(lit()).toBe(false)
    run(1.4)
    expect(g.played).toEqual(expect.arrayContaining(['card', 'cog', 'bell']))
    expect(art(g)).toContain('4 × 6 =24')
    expect(g.labels()).toContain('Put 24 on the order')
    // The tags that went in are gone, but for what they leave on the string.
    expect(g.labels()).not.toContain('4 wagons')
    expect(art(g)).toContain('wagons')
  })

  it('TE-04: a cough gives the tags back, and says nothing else', () => {
    const e = first(5)
    const g = open(part, { window: WINDOWS.wide, kept: at(5, e, { left: 3, right: 1 }) })
    g.press('Divide') // 4 ÷ 8
    expect(g.played).toContain('sneeze')
    expect(g.said()).toBe(NAME.cough)
    expect(work(g)).toEqual({ first: null, steps: [], left: null, right: null, hung: null })
    run(1)
    // An answer stays where it is.
    const h = open(part, {
      window: WINDOWS.wide,
      kept: at(5, e, { first: 1, steps: [['/', 3]], right: 0 }),
    })
    h.press('Minus') // 2 − 5
    expect(work(h)).toEqual({ first: 1, steps: [['/', 3]], left: null, right: null, hung: null })
    // What has something left over goes no further.
    const r = open(part, {
      window: WINDOWS.wide,
      kept: at(5, e, { first: 1, steps: [['/', 0]], right: 3 }),
    })
    r.press('Plus')
    expect(r.said()).toBe(NAME.cough)
    expect(work(r)?.steps).toHaveLength(1)
  })

  it('TE-05: the arrow takes the last step back, and its tags are in the machine again', () => {
    const e = first(5)
    const g = open(part, { window: WINDOWS.wide, kept: kept(5, e.id) })
    solve(g, e)
    g.press('Take back 46 ÷ 4 = 11 R 2')
    expect(work(g)).toEqual({
      first: 0,
      steps: [
        ['x', 1],
        ['+', 2],
      ],
      left: null,
      right: 3,
      hung: null,
    })
    expect(g.key('Submit').node.disabled).toBe(true)
    const undo = g.key('Take back 40 + 6 = 46')
    g.tap(undo.middle)
    expect(work(g)).toMatchObject({ steps: [['x', 1]], right: 2 })
    g.press('Take back 5 × 8 = 40')
    expect(work(g)).toEqual({ first: null, steps: [], left: 0, right: 1, hung: null })
  })

  it('TE-05: all of the arrow can be tapped, also past the paper’s edge', () => {
    for (const window of [...Object.values(WINDOWS), [568, 320]] as const)
      for (const steps of [1, 2]) {
        const e = first(5)
        const made = { first: 0, steps: [['x', 1] as const, ['+', 2] as const].slice(0, steps) }
        const g = open(part, { window, kept: at(5, e, made) })
        const art = g.root.getElementById('art')!
        const [x0, y0, wide] = art.getAttribute('viewBox')!.split(' ').map(Number)
        const k = window[0] / wide!
        const arrow = art.querySelector('ellipse[fill="#ffe07a"][stroke="#8a5a08"]')!.parentElement!
        const [x, y, s] = [...arrow.getAttribute('transform')!.matchAll(/-?[\d.]+/g)].map(Number)
        const mid = [(x! - x0!) * k, (y! - y0!) * k] as const
        const r = Math.max(23, 22 * s! * k)
        for (let i = 0; i < 8; i++) {
          const way = (i / 8) * Math.PI * 2
          g.tap([mid[0] + Math.cos(way) * r, mid[1] + Math.sin(way) * r])
          expect(work(g)?.steps, `${String(window)} ${String(steps)} ${String(i)}`).toHaveLength(
            steps - 1,
          )
          expect(work(g)?.hung).toBeNull()
          // And the step once more.
          g.press(steps === 1 ? 'Times' : 'Plus')
          expect(work(g)?.steps).toHaveLength(steps)
        }
        g.game.stop()
      }
  })

  it('TE-06: an answer that comes out even stands there at once, and comes off again; a new step takes it off', () => {
    const e = first(5)
    const g = open(part, { window: WINDOWS.wide, kept: at(5, e, { first: 0, steps: [['x', 1]] }) })
    g.tap(g.key('Put 40 on the order').middle)
    expect(work(g)?.hung).toBe('full')
    expect(g.key('Submit').node.disabled).toBe(false)
    g.press('Tables for everyone: 40')
    expect(work(g)?.hung).toBeNull()
    // A tap on the answer itself puts it there too.
    const other = open(part, { window: WINDOWS.wide, kept: at(5, e, { left: 2 }) })
    g.tap(other.key('Take out 6 on foot').middle)
    expect(work(g)?.hung).toBe('full')
    g.press(tagKey(e, 2))
    expect(work(g)?.hung).toBe('full')
    g.press('Plus')
    expect(work(g)?.hung).toBeNull()
  })

  it('SH-02: a tag comes back when the finger is taken away from it, or lets go of it over nothing', () => {
    const e = first(1)
    const g = open(part, { window: WINDOWS.wide, kept: kept(1, e.id) })
    const [x, y] = g.key(tagKey(e, 0)).middle
    g.send('down', [x, y])
    g.send('move', [x + 90, y + 120])
    run(0.1)
    expect(markup(g)).toContain('rotate(-4)')
    g.send('cancel', [x, y])
    run(0.5)
    expect(markup(g)).not.toContain('rotate(-4)')
    g.drag([x, y], [30, 380])
    expect(work(g)).toMatchObject({ left: null, right: null })
    g.drag([x, y], g.key('Times').middle) // anywhere on the machine
    expect(work(g)).toMatchObject({ left: 0, right: null })
  })
})

describe('what is kept (SH-50)', () => {
  it('reads back only what can have been made', () => {
    const e = first(5)
    const w: Work = { first: 0, steps: [['x', 1]], left: null, right: 2, hung: 'full' }
    expect(read(w, e)).toEqual(w)
    expect(done(e, w)?.answer).toEqual({ n: 40, rest: 0 })
    for (const odd of [
      { ...w, right: 1 },
      { ...w, left: 3 },
      { ...w, first: null },
      { ...w, first: 9 },
      { ...w, steps: [['x', 9]] },
      { ...w, steps: [['?', 1]] },
      { ...w, steps: 'x' },
      { ...w, hung: 'more' },
      { ...w, steps: [], first: null, hung: 'full' },
      { ...w, first: 3, steps: [['-', 1]] },
    ])
      expect(read(odd, e)).toBeNull()
  })

  it('comes back in the middle, with an answer standing there and its three readings open', () => {
    const e = first(3)
    const g = open(part, { window: WINDOWS.square, kept: kept(3, e.id) })
    g.press(tagKey(e, 0))
    g.press(tagKey(e, 1))
    g.press('Plus')
    g.press(tagKey(e, 2))
    g.press('Divide')
    g.press('Put 6 R 2 on the order')
    const back = open(part, { window: WINDOWS.square, kept: g.wrote.at(-1)! })
    expect(back.work()).toEqual(g.work())
    expect(back.labels()).toContain('7, one more')
    back.press('7, one more')
    settle(back)
    expect(back.line()).toBe(RESULT.right)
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
      for (const [level, pick] of [
        [1, ''],
        [3, 'only the full'],
        [5, 'one more'],
      ] as const) {
        const e = first(level)
        const g = open(part, { window, calm: true, kept: kept(level, e.id) })
        solve(g, e, { pick })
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
    const tries: readonly (readonly [Level, Errand, object, string])[] = [
      [1, first(1), { steps: 1 }, RESULT.few],
      [3, first(3), { pick: 'only the full' }, RESULT.few],
      [3, first(3), { steps: 1 }, RESULT.many],
      [4, first(4), {}, RESULT.right],
      [4, first(4), { pick: 'one more' }, RESULT.many],
      [
        4,
        some(4, (e) => e.kind === 'crates' && e.ask === 'full'),
        { pick: 'one more' },
        RESULT.many,
      ],
      [4, some(4, (e) => e.kind === 'pies' && e.ask === 'full'), { pick: 'one more' }, RESULT.many],
      [
        4,
        some(4, (e) => e.ask === 'full' && restOf(e) < fullOf(e)),
        { pick: 'just what' },
        RESULT.few,
      ],
      [
        4,
        some(4, (e) => e.ask === 'left' && restOf(e) > fullOf(e) + 1),
        { pick: 'only the full' },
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
      // TE-10: the math of every step, the order's number, and the player's where it was another.
      for (const s of stepsOf(e)) {
        const [a, b] = words.written(s).split('= ')
        expect(art(g)).toContain(`${a ?? ''}=${b ?? ''}`)
      }
      expect(art(g)).toContain(String(rightOf(e)))
      expect(art(g).includes('You had')).toBe(line !== RESULT.right)
      if (level > 2) expect(art(g).replaceAll(' ', '')).toContain(restLine(e).replaceAll(' ', ''))
      expect(g.labels()).toEqual(expect.arrayContaining(['Next', 'Again']))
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
      solve(g, e, { pick: 'only the full' })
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

  it('TE-18: the steps in another order are as good', () => {
    const e = first(1)
    const g = open(part, { kept: kept(1, e.id) })
    g.press(tagKey(e, 1))
    g.press(tagKey(e, 0))
    g.press('Times')
    g.press(tagKey(e, 2))
    g.press('Plus')
    g.press('Put 27 on the order')
    settle(g)
    expect(g.line()).toBe(RESULT.right)
  })

  it('TE-18: a tag that nobody needs can stay where it is', () => {
    const e = some(5, (r) => r.spare !== null)
    const g = open(part, { window: WINDOWS.wide, kept: kept(5, e.id) })
    solve(g, e)
    settle(g)
    expect(g.line()).toBe(RESULT.right)
    expect(e.tags).toHaveLength(5)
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
  it('nothing on the screen lies on anything else, in any window, for three tags to five', () => {
    const five = some(5, (r) => r.spare !== null)
    for (const window of [...Object.values(WINDOWS), [667, 375], [1024, 768]] as const)
      for (const [level, e] of [
        [1, first(1)],
        [5, first(5)],
        [5, five],
      ] as const) {
        const g = open(part, { window, kept: kept(level, e.id) })
        const keys = g.all(/./).filter((k) => k.node.getAttribute('aria-label') !== 'Learn how')
        keys.forEach((a, i) => {
          for (const b of keys.slice(i + 1)) {
            const over =
              Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1.5 &&
              Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1.5
            const names = [a, b].map((k) => k.node.getAttribute('aria-label')).join(' on ')
            expect(over, `${String(window)}: ${names}`).toBe(false)
          }
        })
        g.game.stop()
      }
  })

  it('SH-31: no letters are too small, at any time', () => {
    for (const window of Object.values(WINDOWS))
      for (const [level, e] of [
        [1, first(1)],
        [4, first(4)],
        [5, some(5, (r) => r.spare !== null && r.kind === 'crates')],
        [5, some(5, (r) => r.then?.op === '-' && r.kind === 'wagons')],
      ] as const) {
        const g = open(part, { window, kept: kept(level, e.id) })
        const small = (): void => {
          const svg = g.root.getElementById('art')!
          const units = Number(svg.getAttribute('viewBox')?.split(' ')[2]) / window[0]
          for (const t of svg.querySelectorAll('text')) {
            // Things are drawn at a size of their own, and then made to fit.
            let k = 1
            for (let n: Element | null = t; n && n !== svg; n = n.parentElement)
              k *= Number(/scale\((-?[\d.]+)/.exec(n.getAttribute('transform') ?? '')?.[1] ?? 1)
            const size = (Number(t.getAttribute('font-size')) * k) / units
            expect(size, `${String(window)} ${e.id} ${t.textContent}`).toBeGreaterThan(12.9)
          }
        }
        small()
        g.press(tagKey(e, needed(e)[0]!))
        run(0.6)
        small()
        g.press('Take out ' + tagKey(e, needed(e)[0]!))
        solve(g, e)
        run(1.5)
        small()
        settle(g)
        small()
        g.game.stop()
      }
  }, 20_000)

  it('SH-33: a screen reader hears the story, what is wanted and what became of it', () => {
    const e = first(5)
    const g = open(part, { kept: kept(5, e.id) })
    expect(g.said()).toBe(`Plan it one step at a time. ${NAME.job(e)}`)
    solve(g, e, { pick: 'only the full' })
    expect(g.said()).toBe('The order says 11.')
    settle(g)
    expect(g.said()).toBe(
      'There are 46 people, and 11 tables. 4 to a table makes 11 tables full. 2 people still need a table. The number is 12 tables. Not yet. That isn’t enough.',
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
        expect(e.tags.map((t) => String(t.n))).toContain(told[1])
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
    expect(sum({ n: 1128, rest: 0 }, '/', 36)).toEqual({ n: 31, rest: 12 })
    const all = JSON.stringify(words.REAL)
    expect(all).toContain('31, and 12 left over')
    expect(all).toContain('said 32')
  })
})
