// specs/stalls/w09-savings-office.md §6: the Savings Office in every window, at every level.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Kind, Rect } from '../../src/stalls/shop/kind.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import { LABEL, openShop, shapeOf } from '../../src/stalls/shop/shop.ts'
import type { Round } from '../../src/stalls/shop/state.ts'
import { outcome } from '../../src/stalls/savings-office/compound.ts'
import { paper } from '../../src/stalls/savings-office/draw.ts'
import {
  deskOf,
  notchX,
  planOf,
  stacksOf,
  tallest,
  widest,
} from '../../src/stalls/savings-office/plan.ts'
import {
  rateAt,
  ROUNDS,
  type OffersRound,
  type RateRound,
} from '../../src/stalls/savings-office/rounds.ts'
import { SAVINGS } from '../../src/stalls/savings-office/view.ts'
import { ALL, NONE, NOTCHED, viewOf, type Size } from '../culture-stand.ts'
import type { Edges } from '../../src/town-games/stage.ts'
import { nothingTouches, seen } from '../hollow-rules.ts'
import { missSavings, rightSavings } from '../savings-stand.ts'
import { kept, open, run, setUpHollow, tidy } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

nothingTouches(SAVINGS, { right: rightSavings, miss: missSavings })

const inside = (a: Rect, b: Rect, by = 0.5): boolean =>
  a.x >= b.x - by && a.y >= b.y - by && a.x + a.w <= b.x + b.w + by && a.y + a.h <= b.y + b.h + by
/** The smallest window there is, with a notch besides: its scene is 224 dp wide. No phone has it. */
const TINY = '568 by 320 with a notch'
const nameOf = (size: Size, safe: Edges): string =>
  size.join(' by ') + (safe === NONE ? '' : ' with a notch')
const WINDOWS = [...ALL.map((w) => [w, NONE] as const), ...NOTCHED]
const rates = LEVELS.flatMap((l) => ROUNDS.pool(l)).filter((r): r is RateRound => r.kind === 'rate')
const offers = ROUNDS.pool(4).filter((r): r is OffersRound => r.kind === 'offers')

describe('where everything is (SO-40)', () => {
  it('the stacks stand in their panel, as high as anything can be seen, and the slider is a finger high', () => {
    const bad: string[] = []
    for (const [size, safe] of WINDOWS) {
      const v = viewOf(size, safe)
      const p = planOf(v, shapeOf(...size))
      for (const r of rates.filter((_, i) => i % 9 === 0)) {
        const s = stacksOf(p, r)
        const at = `${nameOf(size, safe)}, ${r.id}`
        const [first = 0, last = 0] = [s.xs[0], s.xs.at(-1)]
        if (!inside({ x: first, y: s.base - s.high, w: last + s.w - first, h: s.high }, s.panel))
          bad.push(`${at}: out of the panel`)
        if (!inside(s.panel, p.scene) || !inside(s.track.strip, p.scene, 1))
          bad.push(`${at}: out of the scene`)
        if (s.high / v.dp < (at.startsWith(TINY) ? 30 : p.scene.h / v.dp < 230 ? 37 : 52))
          bad.push(`${at}: only ${(s.high / v.dp).toFixed(0)} high`)
        if (s.w < 28) bad.push(`${at}: only ${s.w.toFixed(0)} wide`)
        if (s.track.strip.h / v.dp < 48) bad.push(`${at}: a low slider`)
        // The goal and the first stack at its highest are both in view while the knob moves.
        if (tallest(r) < 1) bad.push(`${at}: too tall`)
        const notches = [notchX(s.track, r, 0), notchX(s.track, r, r.slider.notches - 1)]
        if (
          Math.min(...notches) < p.scene.x + 16 ||
          Math.max(...notches) > p.scene.x + p.scene.w - 16
        )
          bad.push(`${at}: the knob goes off`)
      }
    }
    expect(bad).toEqual([])
  })

  it('SO-02, HS-06: what there is now and what comes of it stand in their stacks in every window, however long', () => {
    const part = {
      open: (box: HTMLElement, host: Parameters<typeof openShop>[1]) =>
        openShop(box, host, SAVINGS as unknown as Kind<Round>),
    }
    const long = (r: RateRound): number => widest(r) * 100 + outcome(r, r.percent).goal.length
    const some = [2, 5].flatMap((level) =>
      [2, 3].flatMap((times) =>
        rates
          .filter((r) => r.level === level && r.times === times)
          .toSorted((a, b) => long(b) - long(a))
          .slice(0, 1),
      ),
    )
    expect(some.length).toBe(3)
    const bad: string[] = []
    for (const [window, safe] of WINDOWS)
      for (const r of some) {
        const g = open(part, { window, safe, calm: true, kept: kept(r.level, r.id) })
        const look = (percent: number, last: boolean, when: string): void => {
          const o = outcome(r, percent)
          const words = seen(g, 'art').map((s) => s.words)
          for (const s of [o.stacks[0], last ? o.stacks.at(-1) : o.stacks[1]])
            if (!s || !words.includes(s.text))
              bad.push(`${nameOf(window, safe)}, ${r.id}: no ${s?.text ?? ''} ${when}`)
        }
        look(r.slider.from, false, 'at first')
        rightSavings(g, r)
        run(0.6)
        g.press(LABEL.submit)
        run(9)
        look(r.percent, true, 'when right')
        g.game.stop()
      }
    expect(bad).toEqual([])
  }, 30_000)

  it('SO-03, SO-22: all that the paper says stays on it, before and after', () => {
    const bad: string[] = []
    for (const [size, safe] of WINDOWS) {
      const p = planOf(viewOf(size, safe), shapeOf(...size)).paper
      for (const r of rates.filter((_, i) => i % 13 === 0))
        for (const [percent, came, got] of [
          [r.percent, 0, 0],
          [r.percent, 0, 1],
          [rateAt(r.slider, r.slider.notches - 1), 1, 0],
        ] as const) {
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
          svg.innerHTML = paper(p, r, { percent, came, got })
          const at = `${nameOf(size, safe)}, ${r.id}, ${String(came)}${String(got)}`
          const of = (n: Element, name: string): number => Number(n.getAttribute(name))
          // The first two are the card and its shadow.
          for (const n of [...svg.querySelectorAll('rect')].slice(2)) {
            const chip = { x: of(n, 'x'), y: of(n, 'y'), w: of(n, 'width'), h: of(n, 'height') }
            if (!inside(chip, p, -2)) bad.push(`${at}: a chip over the edge`)
          }
          for (const n of svg.querySelectorAll('text')) {
            const [y, high] = [of(n, 'y'), of(n, 'font-size')]
            if (y > p.y + p.h - 3 || y - high * 0.75 < p.y + 2)
              bad.push(`${at}: "${n.textContent}" over the edge`)
          }
          if (r.level === 3) {
            const { goal } = outcome(r, percent)
            if (![...svg.querySelectorAll('text')].some((n) => n.textContent.includes(goal)))
              bad.push(`${at}: doesn't say ${goal}`)
          }
        }
    }
    expect([...new Set(bad)].slice(0, 20)).toEqual([])
  })

  it('SO-22: at level 3 what a miss came to always has its percent beside it, and HS-15: no paper changes its size with the knob', () => {
    const bad: string[] = []
    for (const [size, safe] of WINDOWS) {
      const p = planOf(viewOf(size, safe), shapeOf(...size)).paper
      for (const r of rates.filter((_, i) => i % 13 === 0)) {
        const at = `${nameOf(size, safe)}, ${r.id}`
        const sizes = new Set<number>()
        for (let i = 0; i < r.slider.notches; i++) {
          const percent = rateAt(r.slider, i)
          const written = paper(p, r, { percent, came: 0, got: 0 })
          sizes.add(Math.max(...[...written.matchAll(/font-size="([\d.]+)"/g)].map((m) => +m[1]!)))
          if (r.level !== 3 || percent === r.percent) continue
          const came = outcome(r, percent).end.text.replace('≈ ', '')
          if (!paper(p, r, { percent, came: 1, got: 0 }).includes(`>= ${came}<`))
            bad.push(`${at}: doesn't say ${came}`)
        }
        if (sizes.size > 1) bad.push(`${at}: in sizes ${[...sizes].join()}`)
      }
    }
    expect(bad.slice(0, 20)).toEqual([])
  })

  it('SO-23: every card is on the desk with all that is on it, and its dial has room for a finger', () => {
    const bad: string[] = []
    for (const [size, safe] of WINDOWS) {
      const v = viewOf(size, safe)
      const p = planOf(v, shapeOf(...size))
      for (const r of offers) {
        const d = deskOf(p, r)
        const at = `${nameOf(size, safe)}, ${r.id}`
        d.cards.forEach((c, i) => {
          const { x, y, r: radius } = c.dial
          if (!inside(c.box, d.panel)) bad.push(`${at}: card ${String(i)} is off the desk`)
          const plate = { x: x - radius * 1.26, y: y - radius * 1.26, w: radius * 2.52, h: 0 }
          if (!inside({ ...plate, h: c.label + 7 - plate.y }, c.box, 2))
            bad.push(`${at}: dial ${String(i)} is off its card`)
          if ((radius * 2.5) / v.dp < (at.startsWith(TINY) ? 54 : 82))
            bad.push(`${at}: a dial of ${radius.toFixed(0)}`)
          if (c.head.h / v.dp < 48 || c.head.w / v.dp < 48) bad.push(`${at}: a small head`)
          for (const o of d.cards.slice(i + 1))
            if (c.box.x + c.box.w > o.box.x && c.box.y + c.box.h > o.box.y)
              bad.push(`${at}: card over card`)
          if (d.home[1] - d.r < c.box.y + c.box.h - 2)
            bad.push(`${at}: the ribbon lies under a card`)
        })
        if (d.home[1] + d.r * 1.8 > d.panel.y + d.panel.h + 2) bad.push(`${at}: the ribbon is off`)
      }
    }
    expect([...new Set(bad)].slice(0, 20)).toEqual([])
  })
})
