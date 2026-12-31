// What a result shows in Paddock Builder (specs/stalls/w04-paddock-builder.md §3, PB-10, PB-11, PB-19, PB-20).
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { colorOf } from '../../src/stalls/paddock-builder/cards.ts'
import { rightHalves, ROUNDS, type Work } from '../../src/stalls/paddock-builder/rounds.ts'
import { along } from '../../src/stalls/paddock-builder/show.ts'
import {
  CHANGE,
  fenceMath,
  grassMath,
  HEAD,
  MID,
  MORE,
  needMath,
  OTHER,
  RESULT,
  roundAsk,
  roundMath,
  sizeAsk,
  sizeMath,
} from '../../src/stalls/paddock-builder/words.ts'
import type { Level } from '../../src/stalls/shop/climb.ts'
import { ALL, answer, made, penOf, stand } from '../paddock-hands.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'
import * as part from '../../src/stalls/paddock-builder/open.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUp)
afterEach(tidy)

const art = (g: Stand): string => g.root.getElementById('art')!.innerHTML
const texts = (g: Stand): string[] =>
  [...g.root.querySelectorAll('#art > g:not([style*="none"]) text')].map((t) => t.textContent)
const TICK = '#2f9e44'
const ticks = (g: Stand): number => art(g).split(`fill="${TICK}"`).length - 1
/** The patches of a color: each is an area of its own, and a neckerchief is not. */
const patches = (g: Stand): number =>
  [...g.root.querySelectorAll('#art path')].filter(
    (e) =>
      Array.from({ length: 14 }, (_, i) => colorOf(i)).includes(e.getAttribute('fill') ?? '') &&
      !e.getAttribute('stroke') &&
      /^M[^A-Z]*Z/.test(e.getAttribute('d') ?? ''),
  ).length
/** The layer in front of Wangari. */
const beforeHer = (g: Stand): string =>
  g.root.querySelector('#ui > g:last-child')!.innerHTML.replace('<g></g>', '')
const done = (
  level: Level,
  work: Partial<Work>,
  window = WINDOWS.wide as readonly [number, number],
  id?: string,
): Stand => {
  const g = stand(level, window, work, id)
  g.press('Submit')
  run(11.5)
  return g
}

describe('a patch for each (§3)', () => {
  it('everybody goes in and lies on a patch of its own; the squares to spare bloom; the math has both numbers and the fence', () => {
    const p = penOf(1)
    const g = done(1, { w: 5, h: 5 })
    expect(g.line()).toBe(RESULT.right)
    expect(patches(g)).toBe(6)
    expect(art(g)).toContain('#ff8fb3') // a flower on the one that is over
    const all = texts(g)
    for (const t of [
      HEAD.grass,
      grassMath(5, 5),
      HEAD.need,
      needMath(p.herds[0]!),
      HEAD.fence,
      fenceMath(p, 5, 5),
    ])
      expect(all).toContain(t)
    expect(ticks(g)).toBe(2)
    expect(all).not.toContain(MORE)
    // PB-10: the rows are counted.
    for (const n of ['5', '10', '15', '20', '25']) expect(all).toContain(n)
    expect(g.labels()).toContain('Again')
    expect(beforeHer(g)).toBe('')
    for (const sound of ['creak', 'pop', 'clack', 'bleat', 'star'])
      expect(g.played).toContain(sound)
    expect(g.said()).toContain('5 rows of 5 is 25 squares. 6 of 6 goats have enough grass.')
  })
  it('they come in one after another, and nothing says how it went before that', () => {
    const g = stand(1, WINDOWS.wide, { w: 6, h: 4 })
    g.press('Submit')
    const seen: number[] = []
    for (let i = 0; i < 40; i++) {
      run(0.1)
      seen.push(patches(g))
      if (patches(g) < 6) expect(ticks(g)).toBe(0)
    }
    expect(new Set(seen).size).toBe(7)
    expect(seen).toEqual(seen.toSorted((a, b) => a - b))
  })
  it('a result with fourteen of them is over in time, and a tap hurries it to the same end', () => {
    const id = ROUNDS.pool(2).find((p) => p.herds[0]?.n === 14)?.id ?? ''
    const g = stand(2, WINDOWS.wide, answer(penOf(2, id)), id)
    g.press('Submit')
    run(9.5)
    expect(g.labels()).toContain('Next')
    const end = texts(g)
    const quick = stand(2, WINDOWS.wide, answer(penOf(2, id)), id)
    quick.press('Submit')
    run(0.8)
    quick.tap([400, 200])
    run(0.1)
    expect(quick.labels()).toContain('Next')
    expect(texts(quick)).toEqual(end)
    expect(patches(quick)).toBe(14)
  })
})

describe('too little (§3)', () => {
  it('those without a patch stay outside, one chews the headwrap, and the answer isn’t given', () => {
    const p = penOf(1)
    const g = done(1, { w: 8, h: 2 })
    expect(g.line()).toBe(RESULT.some)
    expect(patches(g)).toBe(4)
    expect(beforeHer(g)).toContain('#f2bd35') // the end of her headwrap
    const all = texts(g)
    expect(all).toContain(grassMath(2, 8))
    expect(all).toContain(needMath(p.herds[0]!))
    expect(all.join(' ')).toContain(MORE)
    expect(all).not.toContain(HEAD.fence)
    expect(ticks(g)).toBe(0)
    expect(g.played).toContain('munch')
    expect(done(1, { w: 7, h: 3 }).line()).toBe(RESULT.one)
  })
  it('says so when there isn’t enough for even one of them, in every window', () => {
    for (const window of Object.values(ALL)) {
      const g = done(1, { w: 3, h: 2 }, window, '28: 6 pony')
      expect(g.line(), String(window)).toBe('Not yet. Nobody has enough grass.')
      expect(patches(g)).toBe(0)
      expect(g.said()).toContain('0 of 6 ponies have enough grass.')
      g.game.stop()
    }
  })
  it('PB-11: Change it gives the paddock back as it was, and the second try counts for nothing', () => {
    const g = done(1, { w: 8, h: 2 })
    const { climb, stars } = g.state() as { climb: number; stars: number }
    expect(g.labels()).toContain(CHANGE)
    expect(g.labels()).not.toContain('Again')
    g.press(CHANGE)
    run(0.4)
    expect(made(g)).toMatchObject({ w: 8, h: 2 })
    expect(g.key('Submit').node.disabled).toBe(false)
    expect(beforeHer(g)).toBe('')
    expect(texts(g)).toContain('0 of 20 yards')
    for (const name of ['narrower', 'narrower']) g.press(`One yard ${name}`)
    g.press('One yard deeper')
    g.press('One yard deeper')
    expect(made(g)).toMatchObject({ w: 6, h: 4 })
    g.press('Submit')
    run(11.5)
    expect(g.line()).toBe(RESULT.right)
    expect(g.state()).toMatchObject({ climb, stars })
  })
  it('comes out the same in every window, with nothing off it, and when the window changes meanwhile', () => {
    for (const window of Object.values(ALL)) {
      const g = done(1, { w: 7, h: 1 }, window)
      expect(patches(g), String(window)).toBe(1)
      for (const t of g.root.querySelectorAll('#art > g:not([style*="none"]) text')) {
        const b = t.getBoundingClientRect()
        expect(b.x, t.textContent).toBeGreaterThanOrEqual(0)
        expect(b.x + b.width, `${t.textContent} ${String(window)}`).toBeLessThanOrEqual(window[0])
      }
      g.game.stop()
    }
    const g = stand(1, WINDOWS.wide, { w: 7, h: 1 })
    g.press('Submit')
    run(1)
    window.dispatchEvent(new Event('resize'))
    run(10)
    expect(patches(g)).toBe(1)
    expect(g.line()).toBe(RESULT.some)
  })
  it('the barn’s wall is not in the fence’s math', () => {
    const all = texts(done(3, { w: 8, h: 4 }))
    expect(all).toContain('4 + 8 + 4 = 16 yards')
    expect(all).toContain('4 × 8 = 32 squares')
  })
})

describe('two kinds (PB-20)', () => {
  it('each side is counted for itself, and has a tick of its own', () => {
    const p = penOf(5)
    const g = done(5, { w: 10, h: 4, mid: 4 })
    expect(g.line()).toBe(RESULT.right)
    const all = texts(g)
    for (const t of [
      HEAD.of('goats'),
      '4 × 4 = 16 squares',
      HEAD.of('sheep'),
      '4 × 6 = 24 squares',
      '4 goats × 4 = 16 squares',
      '4 sheep × 5 = 20 squares',
      fenceMath(p, 4, 10),
    ])
      expect(all).toContain(t)
    expect(ticks(g)).toBe(3)
    expect(patches(g)).toBe(8)
  })
  it('names the kind that needs more, and says that the middle fence can move only where that would do', () => {
    const first = done(5, { w: 9, h: 4, mid: 3 })
    expect(first.line()).toBe('Not yet. The goats need more grass.')
    expect(texts(first).join(' ')).toContain(MID)
    expect(ticks(first)).toBe(1)
    expect(done(5, { w: 9, h: 4, mid: 5 }).line()).toBe('Not yet. The sheep need more grass.')
    const both = done(5, { w: 4, h: 4, mid: 2 })
    expect(both.line()).toBe(RESULT.both)
    expect(texts(both).join(' ')).toContain(OTHER)
    expect(rightHalves(penOf(5)).some(([w, h]) => w === 4 && h === 4)).toBe(false)
  })
})

describe('the size and the roll (PB-19)', () => {
  const p = penOf(4)
  const of = (far: number, yards: number): Stand => done(4, { far, pick: p.rolls.indexOf(yards) })
  /** The sides that have their yards on them. */
  const sides = (g: Stand): string[] => texts(g).filter((t) => t.endsWith(' yd'))
  it('both right: it closes, with both lines of the math and a tick at each', () => {
    const g = of(12, 40)
    expect(g.line()).toBe(RESULT.rightSized)
    expect(texts(g)).toContain(sizeMath(p))
    expect(texts(g)).toContain(roundMath(p, 12))
    expect(ticks(g)).toBe(2)
    expect(sides(g)).toEqual(['8 yd', '12 yd', '8 yd', '12 yd'])
    expect(art(g)).not.toContain('#d9402f" stroke-width="4.4')
    expect(g.said()).toContain('8 by 12 yards is 96 square yards.')
  })
  it('too short a roll leaves a gap, marked, and asks how far it is round', () => {
    const g = of(12, 20)
    expect(g.line()).toBe(RESULT.short)
    expect(sides(g)).toEqual(['8 yd', '12 yd'])
    expect(art(g)).toMatch(/stroke="#d9402f"[^>]*stroke-dasharray="10 8"/)
    expect(texts(g)).toContain(roundAsk(p, 12))
    expect(texts(g).join(' ')).not.toContain('40 yards')
    expect(ticks(g)).toBe(1)
    expect(beforeHer(g)).not.toContain('#f6cf94')
  })
  it('too long a roll winds up round Wangari', () => {
    const g = of(12, 96)
    expect(g.line()).toBe(RESULT.over)
    expect(beforeHer(g)).toContain('#f6cf94')
    expect(texts(g)).toContain(roundAsk(p, 12))
  })
  it('a wrong size is asked about first, and a roll that fits what was made has its tick all the same', () => {
    const small = of(11, 96)
    expect(small.line()).toBe(RESULT.small)
    expect(texts(small)).toContain(sizeAsk(p))
    expect(texts(small).join(' ')).not.toMatch(/96 ÷ 8|= \?$/)
    expect(ticks(small)).toBe(0)
    expect(of(13, 40).line()).toBe(RESULT.big)
    const fits = done(4, { far: 3, pick: 0 }, WINDOWS.wide, '8 x 12: 20, 96, 40')
    expect(fits.line()).toBe(RESULT.small)
    // 8 by 2 would take 20: at 3 it doesn't.
    expect(ticks(fits)).toBe(0)
  })
  it('Change it gives back both the side and the roll', () => {
    const g = of(11, 40)
    g.press(CHANGE)
    run(0.3)
    expect(made(g)).toMatchObject({ far: 11, pick: p.rolls.indexOf(40) })
    g.press('One yard more')
    g.press('Submit')
    run(11.5)
    expect(g.line()).toBe(RESULT.rightSized)
  })
})

describe('with reduce motion on (SH-34)', () => {
  it('shows only the ends, and the same ones', () => {
    for (const [level, work] of [
      [1, { w: 8, h: 2 }],
      [4, { far: 12, pick: 1 }],
      [5, { w: 10, h: 4, mid: 4 }],
    ] as const) {
      const g = open(part, {
        window: WINDOWS.wide,
        calm: true,
        kept: kept(level, ROUNDS.fixed[level], {
          work: { w: 2, h: 2, mid: 0, far: 0, pick: null, ...work },
        }),
      })
      g.press('Submit')
      run(11.5)
      const lively = done(level, work)
      expect(texts(g)).toEqual(texts(lively))
      expect(patches(g)).toBe(patches(lively))
      expect(beforeHer(g) === '').toBe(beforeHer(lively) === '')
    }
  })
})

it('walks along its way at one speed, from its first point to its last', () => {
  const way = [
    { x: 0, y: 0 },
    { x: 30, y: 0 },
    { x: 30, y: 10 },
  ]
  expect(along(way, 0)).toMatchObject({ x: 0, y: 0 })
  expect(along(way, 0.5)).toMatchObject({ x: 20, y: 0 })
  expect(along(way, 0.75)).toMatchObject({ x: 30, y: 0 })
  expect(along(way, 1)).toMatchObject({ x: 30, y: 10 })
})
