// The notepad's pages, their lines and the way back, how both tools are kept, and where each is in a window
// (specs/stalls/w09-hollow-shops.md HS-20 to HS-22b).
import { describe, expect, it } from 'vitest'
import {
  BACK,
  BLANK,
  drawn,
  EMPTY,
  FAR,
  FINE,
  hasNext,
  hasPrevious,
  LETTERS,
  next,
  padOf,
  pageIn,
  pageOf,
  PAGES,
  pathOf,
  paused,
  POINTS,
  previous,
  reach,
  rubbed,
  rubs,
  scaleFor,
  simple,
  typed,
  undone,
  type Book,
  type Pad,
} from '../../src/tools/pad.ts'
import { NOTHING, readKept, writeKept } from '../../src/tools/kept.ts'
import { buttonsAt, calcAt, heldIn, overKeys, padAt } from '../../src/tools/place.ts'
import { answerText, CLEAR, press, type Calc, type CalcKey } from '../../src/tools/sums.ts'
import { ALL, NONE, NOTCHED } from '../culture-stand.ts'

const type = (keys: string, from: Calc = CLEAR): Calc =>
  [...keys].reduce((c, k) => press(c, k as CalcKey), from)
const fresh = padOf(EMPTY)
const strokes = (p: Pad): readonly (readonly number[])[] => pageOf(p).strokes

describe('a page', () => {
  it('takes lines and letters, and undo takes back the last of either', () => {
    const [a, b] = [
      [1, 1, 9, 9],
      [20, 20],
    ] as const
    let p = drawn(fresh, a)
    p = typed(p, 'h')
    p = typed(p, 'hi')
    p = drawn(p, b)
    expect(pageOf(p)).toEqual({ text: 'hi', strokes: [a, b] })
    p = undone(p)
    expect(pageOf(p)).toEqual({ text: 'hi', strokes: [a] })
    // All of a stretch of typing goes at once.
    p = undone(p)
    expect(pageOf(p)).toEqual({ text: '', strokes: [a] })
    p = undone(p)
    expect(pageOf(p)).toEqual(BLANK)
    expect(undone(p)).toBe(p)
  })
  it('what is typed after a pause is another stretch', () => {
    const p = typed(paused(typed(fresh, 'one')), 'one two')
    expect(pageOf(undone(p)).text).toBe('one')
  })
  it('rubbing takes the lines that were gone over, all at once', () => {
    const [a, b, c] = [
      [0, 0, 100, 0],
      [0, 40, 100, 40],
      [0, 80, 100, 80],
    ]
    const p = [a, b, c].reduce<Pad>((q, s) => drawn(q, s!), fresh)
    const q = rubbed(p, new Set([a!, b!]))
    expect(strokes(q)).toEqual([c])
    expect(strokes(undone(q))).toEqual([a, b, c])
    expect(rubbed(p, new Set())).toBe(p)
    // A quick finger, whose points are far apart on both sides of the line.
    expect(rubs(a!, [50, -90, 52, 90], 16)).toBe(true)
    expect(rubs(b!, [50, -90, 52, 10], 16)).toBe(false)
    expect(rubs(b!, [50, -90, 52, 26], 16)).toBe(true)
    // A dot.
    expect(rubs([10, 10], [15, 15, 15, 15], 16)).toBe(true)
    expect(rubs([10, 10], [35, 15, 35, 15], 16)).toBe(false)
  })
  it(`goes back ${String(BACK)} steps`, () => {
    let p = fresh
    for (let i = 0; i < BACK + 9; i++) p = drawn(p, [i, 0])
    for (let i = 0; i < BACK; i++) p = undone(p)
    expect(strokes(p)).toHaveLength(9)
    expect(undone(p)).toBe(p)
  })
})

describe('turning the page', () => {
  it('goes back to the first and no further, and on to a new one after the last, up to so many', () => {
    expect(hasPrevious(fresh)).toBe(false)
    expect(previous(fresh)).toBe(fresh)
    let p = typed(fresh, 'one')
    p = next(p)
    expect([p.at, p.pages.length, pageOf(p)]).toEqual([1, 2, BLANK])
    p = previous(typed(p, 'two'))
    expect(pageOf(p).text).toBe('one')
    // There is one already.
    p = next(p)
    expect([p.at, p.pages.length, pageOf(p).text]).toEqual([1, 2, 'two'])
    while (hasNext(p)) p = next(p)
    expect([p.at, p.pages.length]).toEqual([PAGES - 1, PAGES])
    expect(next(p)).toBe(p)
  })
  it('is no step to undo, which goes to the page that it changes', () => {
    let p = typed(fresh, 'one')
    p = drawn(next(p), [5, 5])
    p = next(p)
    expect(p.past).toHaveLength(2)
    p = undone(p)
    expect([p.at, strokes(p)]).toEqual([1, []])
    p = undone(p)
    expect([p.at, pageOf(p).text]).toEqual([0, ''])
    expect(p.pages).toHaveLength(3)
    expect(undone(p)).toBe(p)
  })
  it('ends a stretch of typing', () => {
    const p = previous(next(typed(fresh, 'one')))
    expect(pageOf(undone(typed(p, 'one more'))).text).toBe('one')
  })
  it('all of them together keep so many points: what goes past isn’t taken, and nothing on them is lost', () => {
    const long = Array.from({ length: 5000 }, (_, i) => i % 400)
    let p = fresh
    for (let i = 0; i < 6; i++) p = next(drawn(p, long))
    expect(p.pages.map((q) => q.strokes[0]?.length ?? 0)).toEqual([
      ...[5000, 5000, 5000, 5000, 4000, 0, 0],
    ])
    expect(drawn(p, [1, 1])).toBe(p)
    expect(strokes(drawn(undone(p), [1, 1]))).toHaveLength(1)
    const kept = p.pages.flatMap((q) => q.strokes).reduce((n, q) => n + q.length / 2, 0)
    expect(kept).toBe(POINTS)
    expect(writeKept({ calc: CLEAR, book: p })!.length).toBeLessThan(120_000)
  })
})

describe('how big a page is shown', () => {
  const room = { w: 900, h: 250 }
  const none = (): number => 0
  it('as big as it goes where all that is on it has room, and else as much smaller as it needs', () => {
    expect(scaleFor(room, { w: 0, h: 0 }, none)).toBe(1)
    expect(scaleFor(room, { w: 300, h: 200 }, none)).toBe(1)
    expect(scaleFor(room, { w: 300, h: 500 }, none)).toBe(0.5)
    expect(scaleFor(room, { w: 1800, h: 500 }, none)).toBe(0.5)
    // Turned upright.
    expect(scaleFor({ w: 390, h: 760 }, { w: 780, h: 250 }, none)).toBe(0.5)
  })
  it('words wrap to the width there is, so that a wider page has fewer rows of them', () => {
    // 6,000 dp of words in one row.
    const tall = (w: number): number => Math.ceil(6000 / w) * 22
    const k = scaleFor(room, { w: 0, h: 0 }, tall)
    expect(k).toBe(1)
    const upright = scaleFor({ w: 300, h: 300 }, { w: 0, h: 0 }, tall)
    expect(upright).toBeLessThan(1)
    expect(upright).toBeGreaterThan(0.7)
    expect(tall(300 / upright) * upright).toBeLessThanOrEqual(300)
    // Rows of their own don't get fewer.
    const rows = scaleFor(room, { w: 0, h: 0 }, () => 500)
    expect(rows).toBeLessThanOrEqual(0.5)
    expect(rows).toBeGreaterThan(0.48)
  })
  it('it has all the room there is at that size, but never more than so much', () => {
    expect(pageIn(room, 0.5)).toEqual({ w: 1800, h: 500 })
    expect(pageIn(room, 0.1)).toEqual({ w: FAR, h: FAR })
    // However often the phone is turned, and drawn on to the edge each time.
    let far = { w: 0, h: 0 }
    for (let i = 0; i < 40; i++) {
      const at = i % 2 ? room : { w: 390, h: 760 }
      const k = scaleFor(at, far, none)
      far = pageIn(at, k)
      expect(k).toBeGreaterThan(0.1)
    }
  })
  it('a line reaches as far as its edge', () => {
    expect(reach([10, 40, 200, 6])).toEqual({ w: 101.25, h: 21.25 })
  })
})

describe('a line', () => {
  it('is kept with only the points it needs, within half a dp of where the finger went', () => {
    const on = { w: 308, h: 214 }
    const [w, h] = [on.w * FINE, on.h * FINE]
    const wave = Array.from({ length: 300 }, (_, i) => [
      40 + i * 1.7 + 0.13,
      200 + Math.sin(i / 14) * 90,
    ])
    const it1 = simple(wave.flat(), on)
    expect(it1.length).toBeLessThan(wave.length * 0.5)
    expect(it1.every((v) => Number.isInteger(v))).toBe(true)
    for (const [x = 0, y = 0] of wave) expect(rubs(it1, [x, y, x, y], 1.6)).toBe(true)
    // A straight one is two points, and a tap is one.
    expect(simple([0, 0, 10, 10, 20, 20, 30, 30], on)).toEqual([0, 0, 30, 30])
    expect(simple([5, 5, 5.1, 5.2], on)).toEqual([5, 5])
    expect(pathOf([5, 5])).toBe('M5 5h0')
    expect(pathOf([5, 5, 9, 1])).toBe('M5 5L9 1')
    // Never off the page.
    expect(simple([-20, 5, w + 40, h + 9], on)).toEqual([0, 5, w, h])
    expect(simple([], on)).toEqual([])
  })
})

describe('kept', () => {
  it('nothing is written for two empty tools', () => {
    expect(writeKept(NOTHING)).toBeNull()
    expect(readKept(null)).toEqual(NOTHING)
  })
  it('what is on the pages comes back, and which is open', () => {
    const book: Book = {
      at: 1,
      pages: [
        {
          text: 'a < b "c"\n3',
          strokes: [
            [1, 2, 3, 4],
            [9, 9],
          ],
        },
        BLANK,
        { text: '', strokes: [[5, 6]] },
      ],
    }
    expect(readKept(writeKept({ calc: CLEAR, book })).book).toEqual(book)
  })
  it('from when there was one page, it is the first', () => {
    const old = '{"typed":["4"],"done":false,"text":"mine","lines":[[1,2,3,4]]}'
    expect(readKept(old).book).toEqual({
      at: 0,
      pages: [{ text: 'mine', strokes: [[1, 2, 3, 4]] }],
    })
  })
  it.each([
    '12',
    '12.',
    '1.5×(2+3',
    '1.1^(2×4)=',
    '2^3^',
    '1÷3=',
    '1÷3=×3',
    '4−6=',
    '4−6=^2',
    '1÷0=',
    '99999999×99999=',
    '99999999×99999=−1',
    '2^(1÷2)=×2',
    '9^9^9',
    '1.05^400=×2',
  ])('the calculator goes on after %s as if it had never been closed', (keys) => {
    const was = type(keys)
    const now = readKept(writeKept({ calc: was, book: EMPTY })).calc
    expect(now.typed).toEqual(was.typed)
    const out = (c: Calc): string | null => c.out && answerText(c.out)
    for (const more of ['', '=', '+1=', '×3=', '2='])
      expect(out(type(more, now)), more).toBe(
        out(type(more, { ...was, barred: undefined } as never)),
      )
  })
  it('what can’t be read is dropped, and only that', () => {
    const book = { at: 0, pages: [{ text: 'mine', strokes: [] }] }
    for (const text of ['', 'x', '7', 'null', '[]', '{"typed":4}'])
      expect(readKept(text)).toEqual(NOTHING)
    for (const typed1 of [
      ['<b>'],
      ['1', 2],
      ['('.repeat(40)],
      Array.from({ length: 99 }, () => '1'),
    ])
      expect(readKept(JSON.stringify({ typed: typed1, done: true, text: 'mine' }))).toEqual({
        calc: CLEAR,
        book,
      })
    expect(readKept('{"typed":["1","+"],"from":["1","0"]}').calc).toEqual(CLEAR)
    for (const lines of [[[1]], [[1, 'a']], [[1, 99999]], [[-1, 2]], 'x', [[1, null]]])
      expect(readKept(JSON.stringify({ lines, typed: ['4'] }))).toEqual({
        calc: type('4'),
        book: EMPTY,
      })
    const long = readKept(JSON.stringify({ pages: [{ text: 'x'.repeat(LETTERS + 9) }] })).book
    expect(pageOf(long).text).toHaveLength(LETTERS)
  })
  it('a page that can’t be read is blank, and the others are where they were', () => {
    const read = (pages: unknown, open: unknown = 2): Book =>
      readKept(JSON.stringify({ pages, open })).book
    const [a, b] = [{ text: 'a' }, { text: 'b' }]
    const texts = ({ pages }: Book): string[] => pages.map((p) => p.text)
    for (const bad of [null, 7, 'x', { text: 4 }, { lines: [[1]] }, { lines: 3 }])
      expect(texts(read([a, bad, b]))).toEqual(['a', '', 'b'])
    expect(read([a, a, b]).at).toBe(2)
    for (const [open, at] of [
      [9, 2],
      [-1, 0],
      ['x', 0],
      [1.5, 0],
      [null, 0],
    ])
      expect(read([a, a, b], open).at).toBe(at)
    for (const pages of [[], 'x', 4, {}]) expect(read(pages)).toEqual(EMPTY)
    expect(read(Array.from({ length: PAGES + 5 }, () => a)).pages).toHaveLength(PAGES)
    // More points than they may have together: the page that goes past is blank.
    const lines = [Array.from({ length: POINTS }, () => 5)]
    expect(read([{ lines }, { lines }, { lines }]).pages.map((p) => p.strokes.length)).toEqual([
      ...[1, 1, 0],
    ])
  })
})

type Box = { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
const WINDOWS = [...ALL.map((w) => [w, NONE] as const), ...NOTCHED]
const inside = (a: Box, b: Box): boolean =>
  a.x > b.x - 0.01 &&
  a.y > b.y - 0.01 &&
  a.x + a.w < b.x + b.w + 0.01 &&
  a.y + a.h < b.y + b.h + 0.01
const apart = (a: Box, b: Box): boolean =>
  a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y

describe('where the calculator is', () => {
  it('HS-20a: is of its full size but in the lowest windows, and never out of the window', () => {
    for (const [[W, H], safe] of WINDOWS) {
      const p = calcAt(W, H, safe)
      const all = {
        x: safe.left,
        y: safe.top,
        w: W - safe.left - safe.right,
        h: H - safe.top - safe.bottom,
      }
      const where = `${String(W)} by ${String(H)}`
      expect(inside(p, all), where).toBe(true)
      expect(p.w, where).toBeGreaterThanOrEqual(284)
      expect(p.h, where).toBeGreaterThanOrEqual(200)
      if (H >= 390 && W > H * 1.25) expect([p.w, p.h], where).toEqual([320, 275])
      if (W >= 360 && H >= 640) expect([p.w, p.h], where).toEqual([320, 275])
    }
    expect(calcAt(927, 400, NONE)).toMatchObject({ y: 76, w: 320, h: 275 })
  })
  it('stays in the window wherever it is dragged', () => {
    const p = heldIn({ x: 900, y: -40, w: 320, h: 275 }, 927, 400, NONE)
    expect(p).toEqual({ x: 605, y: 2, w: 320, h: 275 })
  })
})

describe('where the notepad is (HS-22)', () => {
  for (const [[W, H], safe] of WINDOWS)
    for (const count of [1, 2])
      // The Bakery has Submit in the top corner of a low window, and the menu button at its left.
      for (const menu of H < 480 && count === 1 ? [4, 124] : [4])
        it(`fills ${String(W)} by ${String(H)}${safe === NONE ? '' : ' with a notch'}, menu ${String(menu)}, ${String(count)} tools`, () => {
          const buttons = buttonsAt(W, H, safe, count, 54)
          const at = padAt(W, H, safe, menu, buttons)
          expect(at.body.x - safe.left).toBeLessThanOrEqual(8)
          expect(at.body.x - safe.left).toBeGreaterThanOrEqual(4)
          expect(W - safe.right - at.body.x - at.body.w).toBeCloseTo(at.body.x - safe.left)
          expect(H - safe.bottom - at.body.y - at.body.h).toBeCloseTo(at.body.x - safe.left)
          // Nothing of it is under the game's own two buttons.
          const round = [safe.left + 4, W - safe.right - menu - 54].map((x) => ({
            ...{ x, y: safe.top + 2, w: 54, h: 54 },
          }))
          for (const r of round) {
            expect(apart(r, at.head)).toBe(true)
            expect(apart(r, at.body)).toBe(true)
          }
          // Five buttons of 48 dp in the head, and three things in the foot.
          expect(at.head.w).toBeGreaterThanOrEqual(265)
          expect(at.foot.w).toBeGreaterThanOrEqual(48 + 60 + 48 + 16)
          expect(at.foot.h).toBeGreaterThanOrEqual(48)
          for (const part of [at.page, at.foot]) {
            expect(inside(part, at.body)).toBe(true)
            for (const b of buttons) expect(apart(part, b)).toBe(true)
          }
          expect(apart(at.page, at.foot)).toBe(true)
          expect(apart(at.page, at.head)).toBe(true)
          expect(at.page.h).toBeGreaterThan(H - safe.top - safe.bottom < 330 ? 100 : 210)
        })
  it('with the phone’s keyboard up the line that is typed is in view, and the buttons over it', () => {
    const at = padAt(927, 400, NONE, 4, buttonsAt(927, 400, NONE, 1, 54))
    const seen = { top: 0, bottom: 190 }
    expect(overKeys(at, seen, 26)).toEqual({ pad: 0, page: 0 })
    const down = overKeys(at, seen, 200)
    expect(down.pad).toBe(0)
    expect(at.page.y + down.page + 200).toBeCloseTo(186)
    // The browser has moved what is in view.
    expect(overKeys(at, { top: 90, bottom: 280 }, 26)).toEqual({ pad: 90, page: 0 })
    // No room for both: as much as the line needs goes out of view.
    const low = overKeys(at, { top: 0, bottom: 60 }, 200)
    expect(low.pad).toBeLessThan(0)
    expect(low.pad + at.page.y + low.page + 200).toBeCloseTo(56)
    expect(low.pad + at.page.y).toBeGreaterThanOrEqual(0)
  })
})
