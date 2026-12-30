// The notepad's page, its lines and the way back, and how both tools are kept (specs/stalls/w09-hollow-shops.md HS-20 to HS-22b).
import { describe, expect, it } from 'vitest'
import {
  BACK,
  BLANK,
  cleared,
  drawn,
  FINE,
  LETTERS,
  padOf,
  PAGE,
  pathOf,
  paused,
  POINTS,
  rubbed,
  rubs,
  simple,
  typed,
  undone,
  type Pad,
} from '../../src/tools/pad.ts'
import { NOTHING, readKept, writeKept } from '../../src/tools/kept.ts'
import { heldIn, LEAST, overKeys, panelAt } from '../../src/tools/place.ts'
import { answerText, CLEAR, press, type Calc, type CalcKey } from '../../src/tools/sums.ts'

const type = (keys: string, from: Calc = CLEAR): Calc =>
  [...keys].reduce((c, k) => press(c, k as CalcKey), from)
const fresh = padOf(BLANK)

describe('the page', () => {
  it('takes lines and letters, and undo takes back the last of either', () => {
    const [a, b] = [
      [1, 1, 9, 9],
      [20, 20],
    ] as const
    let p = drawn(fresh, a)
    p = typed(p, 'h')
    p = typed(p, 'hi')
    p = drawn(p, b)
    expect(p.page).toEqual({ text: 'hi', strokes: [a, b] })
    p = undone(p)
    expect(p.page).toEqual({ text: 'hi', strokes: [a] })
    // All of a stretch of typing goes at once.
    p = undone(p)
    expect(p.page).toEqual({ text: '', strokes: [a] })
    p = undone(p)
    expect(p.page).toEqual(BLANK)
    expect(undone(p)).toBe(p)
  })
  it('what is typed after a pause is another stretch', () => {
    const p = typed(paused(typed(fresh, 'one')), 'one two')
    expect(undone(p).page.text).toBe('one')
  })
  it('a new page is one step, and undo brings the old one back; a blank one is new already', () => {
    const p = typed(drawn(fresh, [1, 1, 5, 5]), 'x')
    const q = cleared(p)
    expect(q.page).toEqual(BLANK)
    expect(undone(q).page).toEqual(p.page)
    expect(cleared(fresh)).toBe(fresh)
  })
  it('rubbing takes the lines that were gone over, all at once', () => {
    const [a, b, c] = [
      [0, 0, 100, 0],
      [0, 40, 100, 40],
      [0, 80, 100, 80],
    ]
    const p = [a, b, c].reduce<Pad>((q, s) => drawn(q, s!), fresh)
    const q = rubbed(p, new Set([a!, b!]))
    expect(q.page.strokes).toEqual([c])
    expect(undone(q).page.strokes).toEqual([a, b, c])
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
    expect(p.page.strokes).toHaveLength(9)
    expect(undone(p)).toBe(p)
  })
  it('keeps so many points at most: what goes past isn’t taken, and nothing on it is lost', () => {
    const long = Array.from({ length: 3000 }, (_, i) => i % 400)
    let p = fresh
    for (let i = 0; i < 6; i++) p = drawn(p, long)
    expect(p.page.strokes.map((s) => s.length)).toEqual([3000, 3000, 2000])
    expect(p.page.strokes.reduce((n, s) => n + s.length / 2, 0)).toBe(POINTS)
    expect(drawn(p, [1, 1])).toBe(p)
    expect(drawn(undone(p), [1, 1]).page.strokes).toHaveLength(3)
    expect(writeKept({ calc: CLEAR, page: p.page })!.length).toBeLessThan(40_000)
  })
})

describe('a line', () => {
  it('is kept with only the points it needs, within half a dp of where the finger went', () => {
    const [w, h] = [PAGE.w * FINE, PAGE.h * FINE]
    const wave = Array.from({ length: 300 }, (_, i) => [
      40 + i * 1.7 + 0.13,
      200 + Math.sin(i / 14) * 90,
    ])
    const it1 = simple(wave.flat())
    expect(it1.length).toBeLessThan(wave.length * 0.5)
    expect(it1.every((v) => Number.isInteger(v))).toBe(true)
    for (const [x = 0, y = 0] of wave) expect(rubs(it1, [x, y, x, y], 1.6)).toBe(true)
    // A straight one is two points, and a tap is one.
    expect(simple([0, 0, 10, 10, 20, 20, 30, 30])).toEqual([0, 0, 30, 30])
    expect(simple([5, 5, 5.1, 5.2])).toEqual([5, 5])
    expect(pathOf([5, 5])).toBe('M5 5h0')
    expect(pathOf([5, 5, 9, 1])).toBe('M5 5L9 1')
    // Never off the page.
    expect(simple([-20, 5, w + 40, h + 9])).toEqual([0, 5, w, h])
    expect(simple([])).toEqual([])
  })
})

describe('kept', () => {
  it('nothing is written for two empty tools', () => {
    expect(writeKept(NOTHING)).toBeNull()
    expect(readKept(null)).toEqual(NOTHING)
  })
  it('what is on the page comes back', () => {
    const page = {
      text: 'a < b "c"\n3',
      strokes: [
        [1, 2, 3, 4],
        [9, 9],
      ],
    }
    expect(readKept(writeKept({ calc: CLEAR, page })).page).toEqual(page)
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
    const now = readKept(writeKept({ calc: was, page: BLANK })).calc
    expect(now.typed).toEqual(was.typed)
    const out = (c: Calc): string | null => c.out && answerText(c.out)
    for (const more of ['', '=', '+1=', '×3=', '2='])
      expect(out(type(more, now)), more).toBe(
        out(type(more, { ...was, barred: undefined } as never)),
      )
  })
  it('what can’t be read is dropped, and only that', () => {
    const page = { text: 'mine', strokes: [] }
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
        page,
      })
    expect(readKept('{"typed":["1","+"],"from":["1","0"]}').calc).toEqual(CLEAR)
    for (const lines of [[[1]], [[1, 'a']], [[1, 99999]], [[-1, 2]], 'x', [[1, null]]])
      expect(readKept(JSON.stringify({ lines, typed: ['4'] }))).toEqual({
        calc: type('4'),
        page: BLANK,
      })
    expect(readKept(JSON.stringify({ text: 'x'.repeat(999) })).page.text).toHaveLength(LETTERS)
  })
})

describe('where the panel is', () => {
  const none = { top: 0, right: 0, bottom: 0, left: 0 }
  it('is in the top corner of its room at the right, and never smaller than its least', () => {
    expect(panelAt({ x: 14, y: 76, w: 610, h: 310 }, 927, 400, none)).toEqual({
      ...{ x: 304, y: 76, w: 320, h: 275 },
    })
    const small = panelAt({ x: 8, y: 82, w: 200, h: 190 }, 474, 299, none)
    expect([small.w, small.h]).toEqual([LEAST.w, LEAST.h])
    expect(small.x).toBeGreaterThanOrEqual(0)
  })
  it('stays in the window wherever it is dragged', () => {
    const p = heldIn({ x: 900, y: -40, w: 320, h: 275 }, 927, 400, none)
    expect(p).toEqual({ x: 605, y: 2, w: 320, h: 275 })
  })
  it('HS-22: stands over the phone’s keyboard, all of it or the line that is typed', () => {
    const p = { x: 0, y: 300, w: 320, h: 275 }
    expect(overKeys(p, { top: 0, bottom: 540 }, 90)).toBe(261)
    expect(overKeys({ ...p, y: 100 }, { top: 0, bottom: 540 }, 90)).toBe(100)
    // Too little for all of it: from its head on, or as far down as the line is.
    expect(overKeys(p, { top: 0, bottom: 180 }, 90)).toBe(4)
    expect(overKeys(p, { top: 0, bottom: 180 }, 240)).toBe(-64)
    // The browser has moved what is in view.
    expect(overKeys(p, { top: 120, bottom: 300 }, 90)).toBe(124)
  })
})
