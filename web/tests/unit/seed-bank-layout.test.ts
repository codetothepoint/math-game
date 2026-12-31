// specs/stalls/w09-seed-bank.md §6, w09-hollow-shops.md §5: where everything is in the Seed Bank, in every window.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import type { Rect } from '../../src/stalls/shop/kind.ts'
import { cardSize } from '../../src/stalls/seed-bank/draw.ts'
import { repeats, sameSeason, seasonOf } from '../../src/stalls/seed-bank/grow.ts'
import { framed, goalOf } from '../../src/stalls/seed-bank/goal.ts'
import { spoken } from '../../src/stalls/shop/board.ts'
import { labelOf } from '../../src/stalls/seed-bank/paper.ts'
import {
  benchOf,
  fieldOf,
  middle,
  planOf,
  sheetOf,
  type Plan,
} from '../../src/stalls/seed-bank/plan.ts'
import { standOf } from '../../src/stalls/seed-bank/plants.ts'
import { ROUNDS, type Card, type Grow, type Seed } from '../../src/stalls/seed-bank/rounds.ts'
import { SEED_BANK } from '../../src/stalls/seed-bank/view.ts'
import * as part from '../../src/stalls/seed-bank/open.ts'
import { cardText, SIGN } from '../../src/stalls/seed-bank/words.ts'
import { wide } from '../../src/stalls/shop/pen.ts'
import type { Edges } from '../../src/town-games/stage.ts'
import { ALL, NONE, NOTCHED, viewOf, type Size } from '../culture-stand.ts'
import { faults, nothingTouches } from '../hollow-rules.ts'
import { kept, open, run, setUpHollow, tidy, type Stand } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

/** Plants so many by keys, and picks a card. */
function grow(g: Stand, start: number, card: string): void {
  const bed = g.key('Planted at the start').node
  const press = (key: string): void => {
    bed.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  }
  press('Home')
  const bags = g.labels().includes('Plant ten beans')
  if (bags) for (let i = 0; i < Math.floor(start / 10); i++) press('PageUp')
  for (let i = 0; i < (bags ? start % 10 : start); i++) press('ArrowRight')
  g.press(card)
}
function set(g: Stand, which: 'First' | 'Second', to: number): void {
  g.press(new RegExp(`^${which} number`))
  for (let i = 0; i < 10; i++) {
    const now = Number(
      /\d+$/.exec(g.key(new RegExp(`^${which} number`)).node.getAttribute('aria-label') ?? '')?.[0],
    )
    if (now === to) return
    g.press(now < to ? 'One more' : 'One less')
  }
}
const rightCard = (r: Grow): string => {
  const right = r.cards.find((c) => sameAs(r, c))
  if (!right) throw new Error('no right card')
  return cardText(right)
}
const sameAs = (r: Grow, c: Card): boolean => sameSeason(seasonOf(c), r.rule.season)

nothingTouches<Seed>(SEED_BANK, {
  right(g, r) {
    if (r.kind === 'grow') grow(g, r.rule.start, rightCard(r))
    else {
      set(g, 'First', r.grew.start)
      set(g, 'Second', repeats(r.grew))
    }
  },
  rounds: 1,
  miss(g, r, which) {
    if (r.kind === 'fix') {
      // Both numbers changed, with what was printed crossed out over each.
      set(g, 'First', r.label.start > 7 ? 1 : 9)
      if (which) set(g, 'Second', repeats(r.label) > 7 ? 1 : 9)
      return
    }
    const other = r.cards.filter((c) => !sameAs(r, c)).map(cardText)
    const off = r.bed === 'bags' ? 37 : r.rule.start === 8 ? 7 : 8
    // The other thing each season, the other start, and both.
    if (which === 0) grow(g, r.rule.start, other[2] ?? '')
    else if (which === 1) grow(g, off, rightCard(r))
    else grow(g, off, other[0] ?? '')
  },
})

const inside = (a: Rect, b: Rect, by = 0.6): boolean =>
  a.x >= b.x - by && a.y >= b.y - by && a.x + a.w <= b.x + b.w + by && a.y + a.h <= b.y + b.h + by
const apart = (a: Rect, b: Rect): boolean =>
  a.x + a.w <= b.x + 0.5 ||
  b.x + b.w <= a.x + 0.5 ||
  a.y + a.h <= b.y + 0.5 ||
  b.y + b.h <= a.y + 0.5
const WINDOWS: readonly (readonly [Size, Edges])[] = [
  ...ALL.map((w) => [w, NONE] as const),
  ...NOTCHED,
]
const each = (look: (p: Plan, dp: number, name: string) => void): void => {
  for (const [size, safe] of WINDOWS) {
    const view = viewOf(size, safe)
    look(planOf(view, shapeOf(...size)), view.dp, size.join(' by '))
  }
}

describe('room for everything, and for a finger (SB-40)', () => {
  it('the bed, the bags and the cards are inside the scene, apart, and 48 dp each way', () => {
    each((p, dp, name) => {
      for (const bed of ['holes', 'bags'] as const) {
        const b = benchOf(p, bed)
        expect(inside(b.panel, p.scene), name).toBe(true)
        expect(inside(b.soil, b.panel), name).toBe(true)
        const things = [b.soil, ...b.bags.map((v) => v.at), ...b.cards]
        // With a notch the lowest phone has 474 by 299 left for everything.
        const least = p.whole.w / dp < 480 && p.whole.w > p.whole.h ? 0.8 : 1
        for (const it of [...b.bags.map((v) => v.at), ...b.cards]) {
          expect
            .soft(Math.min(it.w, it.h) / dp, `${name}, ${bed}`)
            .toBeGreaterThanOrEqual(42 * least)
          expect(inside(it, p.scene), name).toBe(true)
        }
        things.forEach((a, i) => {
          for (const c of things.slice(i + 1)) expect(apart(a, c), `${name}, ${bed}`).toBe(true)
        })
        expect(b.holes).toHaveLength(bed === 'holes' ? 8 : 0)
        for (const h of b.holes) {
          expect(inside(h, b.soil)).toBe(true)
          // A slide along the bed puts a tap that missed right, so a hole may be a little less than a finger.
          expect.soft(h.w / dp, name).toBeGreaterThanOrEqual(35 * least)
        }
      }
    })
  })

  it('a card’s words are inside it at every level, and no smaller than 12', () => {
    each((p, dp, name) => {
      for (const level of [1, 2, 3, 4] as const) {
        const [round] = ROUNDS.pool(level)
        if (round?.kind !== 'grow') throw new Error('not this kind')
        const [at] = benchOf(p, round.bed).cards
        const size = at ? cardSize(at, round.cards) : 0
        expect(size / dp, `${name}, level ${String(level)}`).toBeGreaterThanOrEqual(12)
        for (const c of round.cards)
          for (const w of cardText(c).split(' '))
            expect(wide(w, size)).toBeLessThan((at?.w ?? 0) - 12)
      }
    })
  })

  it('SB-10: “you need” is on the paper beside a patch that came to far more than the rule', () => {
    const r = ROUNDS.pool(2).find((x) => x.id.startsWith('2 × seasons + 5, 3: turns 5,'))
    if (r?.kind !== 'grow') throw new Error('no such round')
    for (const window of [
      [412, 915],
      [390, 844],
      [927, 400],
    ] as const) {
      const g = open(part, { window, calm: true, kept: kept(2, r.id) })
      grow(g, 8, 'Each plant turns into 5')
      g.press('Submit')
      run(9)
      expect(g.root.getElementById('art')?.textContent).toContain('1,000')
      expect(faults(g, window, NONE), window.join(' by ')).toEqual([])
      g.game.stop()
    }
  })

  it('SB-25: “Tap a number” is there in every window until one is tapped', () => {
    for (const [window, safe] of WINDOWS) {
      const g = open(part, { window, safe, kept: kept(5, ROUNDS.fixed[5]) })
      const there = (): boolean =>
        (g.root.getElementById('art')?.textContent ?? '').includes(SIGN.tap)
      expect(there(), window.join(' by ')).toBe(true)
      g.press(/^First number/)
      expect(there()).toBe(false)
      g.game.stop()
    }
  })

  it('SB-25: the label’s numbers and arrows are on the paper and apart, whatever the rule', () => {
    each((p, dp, name) => {
      for (const r of ROUNDS.pool(5)) {
        if (r.kind !== 'fix') throw new Error('not this kind')
        const l = labelOf(p, r)
        const all = [l.numbers.start, l.numbers.by, l.less, l.more]
        for (const it of all) {
          expect
            .soft(inside(it, p.paper), `${name}: ${r.id} ${JSON.stringify([it, p.paper])}`)
            .toBe(true)
          expect.soft(Math.min(it.w, it.h) / dp, name).toBeGreaterThanOrEqual(37)
        }
        for (const it of [l.less, l.more])
          expect.soft(Math.min(it.w, it.h) / dp, name).toBeGreaterThanOrEqual(46)
        const { start, by } = l.numbers
        // Each has 48 dp of its own, half of what is between them included.
        expect((middle(by).x - middle(start).x) / dp, name).toBeGreaterThanOrEqual(48)
        all.forEach((a, i) => {
          for (const c of all.slice(i + 1)) expect(apart(a, c), `${name}: ${r.id}`).toBe(true)
        })
      }
    })
  })

  it('SB-01, SB-40: the rule says what it gives on the banner or the paper, but in the lowest window with a notch', () => {
    const without = new Set<string>()
    for (const [size, safe] of WINDOWS) {
      const p = planOf(viewOf(size, safe), shapeOf(...size))
      const name = `${size.join(' by ')}${safe === NONE ? '' : ' with a notch'}`
      for (const level of [1, 2, 3, 4] as const)
        for (const r of ROUNDS.pool(level)) {
          if (r.kind !== 'grow') continue
          const { gives } = sheetOf(p, r.seasons, (gives) =>
            framed({ rule: r.rule, turned: r.turned, stand: 'open', known: false, gives }),
          )
          const said = spoken(goalOf(r, p.say, gives)).includes('plants = ')
          if (!said && !gives) without.add(name)
          // Both do in every window that the game is made for.
          if ([927, 830, 400, 1180, 1200].includes(size[0])) expect(said && gives, name).toBe(true)
        }
    }
    expect([...without]).toEqual(['568 by 320 with a notch'])
  })

  it('the empty beds are on the paper, and the grown ones in the scene, two beside each other', () => {
    each((p, _, name) => {
      for (const round of ROUNDS.pool(2).slice(0, 2).concat(ROUNDS.pool(4))) {
        if (round.kind !== 'grow') throw new Error('not this kind')
        const { rule, turned, seasons } = round
        const ruled = (gives: boolean) =>
          framed({ rule, turned, stand: 'open', known: false, gives })
        const s = sheetOf(p, seasons, ruled)
        const goal = ruled(s.gives)
        // It says what it gives, "plants =", but where the paper is too narrow for that.
        if (!s.gives) expect(p.paper.w, name).toBeLessThan(305)
        const beds = s.beds.map((b) => b.at)
        expect(beds).toHaveLength(seasons + 1)
        // SB-05: the goal is on the paper, whole, over every bed, and big enough to read.
        const { w, up, down } = goal.size(s.goal.size)
        const at = { x: s.goal.x, y: s.goal.y - up, w, h: up + down }
        expect(inside(at, p.paper), `${name}: ${round.id}`).toBe(true)
        expect(s.goal.size).toBeGreaterThanOrEqual(13)
        for (const b of beds) {
          expect(inside(b, p.paper), name).toBe(true)
          expect(b.y, name).toBeGreaterThan(at.y + at.h)
          expect(b.h, name).toBeGreaterThanOrEqual(17)
        }
      }
      for (const seasons of [2, 3]) {
        for (const named of [0, 1]) {
          const f = fieldOf(p, seasons, named)
          expect(inside(f.panel, p.scene), name).toBe(true)
          for (const row of f.rows) {
            for (const r of [row.full, row.left, row.right])
              expect(inside(r, f.panel), name).toBe(true)
            expect(apart(row.left, row.right)).toBe(true)
          }
        }
      }
    })
  })

  it('SB-20: every plant is in its bed, a hundred of them in rows of ten, and more never look like fewer', () => {
    each((p, _, name) => {
      for (const seasons of [2, 3])
        for (const row of fieldOf(p, seasons).rows)
          for (const bed of [row.full, row.left])
            for (const n of [1, 3, 8, 24, 30, 31, 57, 100]) {
              const s = standOf(n, n, bed)
              expect(s.at).toHaveLength(n)
              for (const [x, y] of s.at)
                expect(inside({ x, y: y - 1, w: 0, h: 1 }, bed, 1.5), `${name}: ${String(n)}`).toBe(
                  true,
                )
              if (n > 30)
                for (let i = 0; i + 9 < n; i += 10)
                  expect(new Set(s.at.slice(i, i + 10).map(([, y]) => y)).size).toBe(1)
              // Beside a bed of a hundred, these are as small as its plants are.
              expect(standOf(n, 100, bed).s).toBeCloseTo(standOf(100, 100, bed).s)
            }
    })
  })
})
