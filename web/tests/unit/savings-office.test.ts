// specs/stalls/w09-savings-office.md: the Savings Office as it is played.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { People9 } from '../../src/places/world-09/people.js'
import * as part from '../../src/stalls/savings-office/open.ts'
import { angleOf, deskOf, notchX, planOf, stacksOf } from '../../src/stalls/savings-office/plan.ts'
import {
  bestOf,
  notchOf,
  ROUNDS,
  TIMES,
  type OffersRound,
  type RateRound,
  type SavingsRound,
} from '../../src/stalls/savings-office/rounds.ts'
import { SAVINGS } from '../../src/stalls/savings-office/view.ts'
import * as words from '../../src/stalls/savings-office/words.ts'
import type { OffersWork, RateWork } from '../../src/stalls/savings-office/work.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import { MEANS } from '../../src/stalls/shop/hollow.ts'
import { shapeOf } from '../../src/stalls/shop/shop.ts'
import { ALL, viewOf, type Size } from '../culture-stand.ts'
import {
  DIAL,
  giveRibbon,
  keyDown,
  missSavings,
  RIBBON,
  rightSavings,
  setDial,
  SLIDER,
  slideTo,
} from '../savings-stand.ts'
import { keepsTheRules } from '../shop-rules.ts'
import { inkOf, kept, open, run, setUpHollow, tidy, WINDOWS, type Stand } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)
const { RESULT } = words

// ── every shop's rules ──
const slides = (g: Stand): boolean => g.all(SLIDER).length > 0
keepsTheRules(
  'savings-office',
  SAVINGS,
  words,
  (g) => {
    if (slides(g)) keyDown(g.key(SLIDER).node, 'ArrowRight')
    else {
      for (const { node } of g.all(DIAL)) keyDown(node, 'ArrowRight')
      giveRibbon(g, 0)
    }
    run(0.04)
  },
  {
    world: 9,
    cast: People9.CAST,
    board: true,
    openings: { 2: 'Pick one yearly rate for all three years.' },
  },
)

// ── playing it ──
const first = (level: Level): SavingsRound => {
  const r = ROUNDS.pool(level).find((x) => x.id === ROUNDS.fixed[level])
  if (!r) throw new Error(`no round at level ${String(level)}`)
  return r
}
const rate = (level: 1 | 2 | 3 | 5): RateRound => first(level) as RateRound
const offers = (): OffersRound => first(4) as OffersRound
const start = (r: SavingsRound, window: Size = WINDOWS.wide, more: object = {}): Stand =>
  open(part, { window, kept: kept(r.level, r.id), ...more })
/** Plays the round out: all of it, or hurried by a tap, which shows the same. */
const settle = (g: Stand, whole = false): void => {
  g.press('Submit')
  run(whole ? 8 : 0.7)
  if (!whole) g.tap([300, 200])
  run(0.2)
}
const text = (g: Stand): string[] =>
  [...(g.root.getElementById('art')?.querySelectorAll('text:not([aria-hidden])') ?? [])].map(
    (t) => t.textContent,
  )
/** What can be seen, with the color of what it is on. */
const seen = (g: Stand) => inkOf(g.root.getElementById('art')!)
const art = (g: Stand): string => g.root.getElementById('art')?.innerHTML ?? ''
const value = (g: Stand): string | null => g.key(SLIDER).node.getAttribute('aria-valuetext')
const at = (g: Stand): number => g.work<RateWork>()?.at ?? -1

function track(r: RateRound, window: Size) {
  const v = viewOf(window)
  const s = stacksOf(planOf(v, shapeOf(...window)), r)
  return (notch: number, dy = 0): [number, number] => [
    notchX(s.track, r, notch) / v.dp,
    s.track.y / v.dp + dy,
  ]
}
function desk(r: OffersRound, window: Size) {
  const v = viewOf(window)
  const d = deskOf(planOf(v, shapeOf(...window)), r)
  const to = (x: number, y: number): [number, number] => [x / v.dp, y / v.dp]
  const card = (i: number) => d.cards[i]!
  return {
    home: to(...d.home),
    ribbon: (i: number) => to(...card(i).ribbon),
    head: (i: number) => to(card(i).rate.x, card(i).rate.y),
    middle: (i: number) => to(card(i).dial.x, card(i).dial.y),
    /** Where a number stands on a dial. */
    number: (i: number, times: number, far = 1) => {
      const a = (angleOf(TIMES.findIndex((t) => t === times)) * Math.PI) / 180
      const { x, y, r: radius } = card(i).dial
      return to(x + Math.sin(a) * radius * far, y - Math.cos(a) * radius * far)
    },
  }
}

describe('the slider (SO-02, SO-04)', () => {
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`in a ${shape} window goes with the finger, snaps to a notch, and comes to one that is tapped`, () => {
      const r = rate(1)
      const g = start(r, window)
      const t = track(r, window)
      expect(g.key('Submit').node.disabled).toBe(true)
      g.drag(t(0), t(4))
      expect(at(g)).toBe(4)
      expect(g.played).toContain('tick')
      expect(g.key('Submit').node.disabled).toBe(false)
      g.tap(t(7))
      expect(at(g)).toBe(7)
      // Between two notches, the nearer one. Taken a little beside its middle it doesn't jump.
      g.drag(t(7), t(5.4))
      expect(at(g)).toBe(5)
      const [x, y] = t(5)
      g.drag([x + 12, y + 6], [t(6)[0] + 12, y + 30])
      expect(at(g)).toBe(6)
      // The numbers over it can be tapped as well, and off either end it stops.
      g.tap(t(3, -26))
      expect(at(g)).toBe(3)
      g.drag(t(3), t(40))
      expect(at(g)).toBe(10)
      g.drag(t(10), t(-9))
      expect(at(g)).toBe(0)
    })

  it('a tap on the notch it is on already picks that one', () => {
    const g = start(rate(1))
    g.tap(track(rate(1), WINDOWS.wide)(0))
    expect(g.work<RateWork>()).toMatchObject({ at: 0, moved: true })
    expect(g.key('Submit').node.disabled).toBe(false)
  })

  it('the first stack, the arrows and the paper go with it, and nothing says what comes of it', () => {
    const g = start(rate(1))
    slideTo(g, 6)
    run(1)
    expect(text(g)).toEqual(expect.arrayContaining(['+$22', '$122', '1.22', '1 + 22%', '22%', '?']))
    expect(text(g).filter((t) => t === '+22%')).toHaveLength(2)
    expect(text(g).join(' ')).not.toMatch(/148|4\.84/)
    slideTo(g, 0)
    run(1)
    expect(text(g)).toEqual(expect.arrayContaining(['$110', '1.10', '1 + 10%']))
    // Every later stack is a question mark, but the goal's has its height as well.
    expect(text(start(rate(2))).filter((t) => t === '?')).toHaveLength(2)
  })

  it('stays where it was when a second finger comes down, or the first is taken away', () => {
    const r = rate(1)
    const g = start(r)
    const t = track(r, WINDOWS.wide)
    g.send('down', t(0))
    g.send('move', t(3))
    g.send('down', t(9), 'art', { pointerId: 2, isPrimary: false })
    g.send('move', t(9), 'art', { pointerId: 2, isPrimary: false })
    expect(at(g)).toBe(3)
    g.send('up', t(9), 'art', { pointerId: 2, isPrimary: false })
    g.send('move', t(5))
    g.send('cancel', t(5))
    run(1)
    expect(at(g)).toBe(5)
    g.send('move', t(9))
    expect(at(g)).toBe(5)
  })

  it('SO-41: by keys, and says what it is and what the first year makes', () => {
    const g = start(rate(1))
    const { node } = g.key(SLIDER)
    expect(node.getAttribute('role')).toBe('slider')
    keyDown(node, 'ArrowRight', 6)
    expect(value(g)).toBe('22 percent, 122 dollars after a year')
    keyDown(node, 'ArrowLeft')
    expect(value(g)).toBe('20 percent, 120 dollars after a year')
    keyDown(node, 'End')
    expect([at(g), node.getAttribute('aria-valuenow')]).toEqual([10, '30'])
    keyDown(node, 'PageDown')
    expect(at(g)).toBe(7)
    // For a screen reader that can only press: on to the next, and round.
    g.press(SLIDER)
    expect(at(g)).toBe(8)
    keyDown(node, 'End')
    g.press(SLIDER)
    expect(at(g)).toBe(0)
  })
})

describe('what comes of a rate (§3)', () => {
  const goalChip = (g: Stand, words1: string) => seen(g).filter((i) => i.words === words1 && i.on)
  it('right: the last stack is on the line, and the goal turns gold in the scene and on the paper', () => {
    for (const level of [1, 2, 3, 5] as const) {
      const r = rate(level)
      const g = start(r)
      rightSavings(g, r)
      expect(
        goalChip(g, words.NAME.paper(r, r.percent).match(/goal is ([\d.,]*\d)/)![1]!)[0]?.on?.fill,
      ).toBe('#fff3d6')
      settle(g, true)
      expect(g.line()).toBe(level === 5 ? RESULT.dropped : RESULT.right)
      expect(seen(g).filter((i) => i.on?.fill === MEANS.goal).length).toBeGreaterThanOrEqual(2)
      expect(text(g).join(' ')).not.toMatch(/over|short|you need/)
      expect(g.played).toEqual(
        expect.arrayContaining(['button', 'slide', 'coin', 'stone', 'bell', 'shine']),
      )
      g.game.stop()
    }
  })

  it('SO-10: the even share: as many times the new money, and what lifts off named for what it is', () => {
    const g = start(rate(1))
    slideTo(g, 6)
    settle(g, true)
    expect(g.line()).toBe(RESULT.high)
    expect(text(g)).toContain('+$4.84: 22% of the $22')
    expect(text(g).filter((t) => t === '+$22')).toHaveLength(3)
    expect(text(g)).toEqual(expect.arrayContaining(['148.84', 'dollars', 'you need', '$122']))
    expect(g.said()).toContain('That is 4.84 dollars over the goal of 144 dollars.')
    expect(g.played).toEqual(expect.arrayContaining(['pop', 'write']))
  })

  it('three times: how much is over and why, side by side, with ≈ where it lies between two cents', () => {
    const g = start(rate(2))
    slideTo(g, 6)
    settle(g)
    expect(text(g)).toEqual(
      expect.arrayContaining([
        '≈ $36.63 over',
        'Growing the growth adds ≈ $37.63',
        '1,367.63',
        '$1,232.10',
      ]),
    )
  })

  it('too low, and not the even share: only by how much', () => {
    const g = start(rate(1))
    slideTo(g, 3)
    settle(g, true)
    expect(g.line()).toBe(RESULT.low)
    expect(text(g)).toContain('$9.44 short')
    expect(g.played).toContain('thump')
  })

  it('SO-22, SO-24: parts of a year, and shrinking, have words of their own', () => {
    const g = start(rate(3))
    // The goal is one number wherever it is: on the banner, in the scene, and on the paper with what it is in percent.
    expect(g.goal()).toContain('144%')
    expect(text(g)).toEqual(
      expect.arrayContaining(['100%', '144%', '1.44', '1.44 = 144%', 'times a year', 'goal']),
    )
    slideTo(g, 6)
    settle(g)
    expect(g.line()).toBe(RESULT.highPart)
    expect(text(g)).toEqual(
      expect.arrayContaining(['1.4884', '1 + 22%', '= 148.84%', 'you need', '1.44', '= 144%']),
    )
    expect(text(g)).not.toContain('dollars')
    g.game.stop()
    const h = start(rate(5))
    slideTo(h, 4)
    run(1)
    expect(text(h)).toEqual(expect.arrayContaining(['−$1,800', '$8,200', '0.82', '1 − 18%']))
    settle(h)
    expect(h.line()).toBe(RESULT.above)
    expect(text(h)).toContain('+$324: 18% of the $1,800')
    h.game.stop()
    const low = start(rate(5))
    slideTo(low, 7)
    settle(low)
    expect(low.line()).toBe(RESULT.below)
    expect(text(low)).toContain('$624 short')
  })

  it('plays out in two and a half to five seconds, every stack with its own sound', () => {
    const quarters = ROUNDS.pool(3).find((r) => r.kind === 'rate' && r.times === 4)
    for (const r of [rate(1), rate(2), quarters, rate(5), offers()]) {
      if (!r) throw new Error('no such round')
      const g = start(r)
      rightSavings(g, r)
      g.press('Submit')
      let t = 0
      while (g.labels().includes('Next') === false && t < 9) {
        run(0.1)
        t += 0.1
      }
      expect(t, r.id).toBeGreaterThan(2.5)
      expect(t, r.id).toBeLessThan(5.2)
      if (r.kind === 'rate')
        expect(
          g.played.filter((s) => s === 'coin'),
          r.id,
        ).toHaveLength(r.times)
      g.game.stop()
    }
  })

  it('HS-11: a miss never shows the rate that would have been right', () => {
    for (const level of [1, 2, 3, 5] as const) {
      const r = rate(level)
      for (const which of [0, 1, 2]) {
        const g = start(r)
        missSavings(g, r, which)
        settle(g)
        const own = words.SIGN.rate(r, r.percent)
        expect(text(g), `${r.id} ${String(which)}`).not.toContain(own)
        expect(g.said()).not.toContain(`${String(r.percent)} percent`)
        expect(g.line()).toMatch(/^Not yet\. /)
        g.game.stop()
      }
    }
  })

  it('goes on to the end at once when it is tapped, and shows the same with reduce motion on', () => {
    const calm = start(rate(2), WINDOWS.wide, { calm: true })
    slideTo(calm, 6)
    settle(calm, true)
    const g = start(rate(2))
    slideTo(g, 6)
    g.press('Submit')
    run(0.7)
    g.tap([300, 200])
    run(0.2)
    expect(g.line()).toBe(RESULT.high)
    expect(text(g)).toEqual(text(calm))
  })
})

describe('Again (HS-12)', () => {
  it('after a miss gives the round back as it was left', () => {
    const g = start(rate(1))
    slideTo(g, 6)
    settle(g)
    g.press('Again')
    expect(g.work<RateWork>()).toMatchObject({ at: 6, moved: true })
    expect(g.key('Submit').node.disabled).toBe(false)
    expect(text(g).join(' ')).not.toMatch(/over|you need|4\.84/)
    slideTo(g, 5)
    settle(g)
    expect(g.line()).toBe(RESULT.right)
    // And after a right one, from the start.
    g.press('Again')
    expect(g.work<RateWork>()).toMatchObject({ at: 0, moved: false })
  })

  it('does so with the dials and the ribbon', () => {
    const r = offers()
    const g = start(r)
    missSavings(g, r, 1)
    settle(g)
    g.press('Again')
    expect(g.work<OffersWork>()).toMatchObject({ dials: [12, 4, 1], ribbon: 1 })
    giveRibbon(g, 0)
    settle(g)
    expect(g.line()).toBe(RESULT.best)
  })
})

describe('three offers (SO-23)', () => {
  for (const [shape, window] of Object.entries(WINDOWS))
    it(`in a ${shape} window a dial is turned by a finger or by a tap on a number`, () => {
      const r = offers()
      const g = start(r, window)
      const d = desk(r, window)
      const dials = () => g.work<OffersWork>()?.dials
      g.tap(d.number(0, 6))
      expect(dials()).toEqual([6, null, null])
      expect(g.played).toContain('cog')
      g.drag(d.number(0, 6), d.number(0, 12))
      expect(dials()).toEqual([12, null, null])
      // Close to the middle is as good, and so is well outside its numbers once it is held.
      g.tap(d.number(1, 4, 0.5))
      g.send('down', d.number(2, 3))
      g.send('move', d.number(2, 2, 1.7))
      g.send('move', d.number(2, 1, 1.5))
      g.send('up', d.number(2, 1, 1.5))
      expect(dials()).toEqual([12, 4, 1])
      // Right on its middle it says nothing.
      g.tap(d.middle(1))
      expect(dials()).toEqual([12, 4, 1])
      // Submit waits for the ribbon too.
      expect(g.key('Submit').node.disabled).toBe(true)
      g.tap(d.head(1))
      expect(g.key('Submit').node.disabled).toBe(false)
    })

  for (const [shape, window] of Object.entries(WINDOWS))
    it(`in a ${shape} window the ribbon is dragged onto a card, from card to card, and off again`, () => {
      const r = offers()
      const g = start(r, window)
      const d = desk(r, window)
      const on = () => g.work<OffersWork>()?.ribbon ?? null
      g.drag(d.home, d.middle(2))
      run(1)
      expect(on()).toBe(2)
      g.drag(d.ribbon(2), d.head(0))
      run(1)
      expect(on()).toBe(0)
      g.tap(d.head(1))
      run(1)
      expect(on()).toBe(1)
      // A tap on the card that has it takes it off.
      g.tap(d.head(1))
      run(1)
      expect(on()).toBeNull()
      // One on the ribbon picks it up, and it waits for the card that is tapped next: anywhere on it.
      const still = art(g)
      g.tap(d.home)
      run(1)
      expect(on()).toBeNull()
      // It glows, and so do all three cards.
      const glows = (s: string) => s.split('fill="rgba(255,224,140,').length - 1
      expect(glows(art(g)) - glows(still)).toBe(4)
      g.tap(d.middle(2))
      run(1)
      expect(on()).toBe(2)
      expect(g.work<OffersWork>()?.dials).toEqual([null, null, null])
      expect(glows(art(g))).toBe(0)
      g.tap(d.ribbon(2))
      expect(on()).toBe(2)
      g.tap(d.head(0))
      run(1)
      expect(on()).toBe(0)
      // A second tap on it puts it down again, and while it waits a dial can still be turned.
      g.tap(d.ribbon(0))
      run(1)
      g.drag(d.number(1, 6), d.number(1, 4))
      expect(g.work<OffersWork>()?.dials).toEqual([null, 4, null])
      g.tap(d.ribbon(0))
      run(1)
      expect(glows(art(g))).toBe(0)
      expect(on()).toBe(0)
      g.drag(d.ribbon(0), d.home)
      run(1)
      expect(on()).toBeNull()
      expect(g.played).toEqual(expect.arrayContaining(['lift', 'cloth', 'back']))
    })

  it('a ribbon whose finger is taken away goes back where it was', () => {
    const r = offers()
    const g = start(r)
    const d = desk(r, WINDOWS.wide)
    g.tap(d.head(1))
    run(1)
    g.send('down', d.ribbon(1))
    g.send('move', d.middle(2))
    run(0.2)
    g.send('cancel', d.middle(2))
    run(1)
    expect(g.work<OffersWork>()?.ribbon).toBe(1)
  })

  it('SO-41: by keys: each dial a slider, each card a button for the ribbon, as they are read', () => {
    const g = start(offers())
    expect(g.labels().filter((l) => DIAL.test(l) || RIBBON.test(l))).toEqual([
      'First offer: 1 percent every month. Times a year',
      'Gold ribbon on the first offer',
      'Second offer: 3 percent every quarter. Times a year',
      'Gold ribbon on the second offer',
      'Third offer: 12.5 percent every year. Times a year',
      'Gold ribbon on the third offer',
    ])
    const [one] = g.all(DIAL)
    expect(one?.node.getAttribute('aria-valuetext')).toBe('not set')
    keyDown(one!.node, 'ArrowLeft')
    expect(one?.node.getAttribute('aria-valuetext')).toBe(
      '12 times a year, about 12.7 percent a year',
    )
    keyDown(one!.node, 'Home')
    expect(g.work<OffersWork>()?.dials[0]).toBe(1)
    const ribbon = g.all(RIBBON)[2]!.node
    ribbon.click()
    expect(ribbon.getAttribute('aria-pressed')).toBe('true')
    ribbon.click()
    expect(ribbon.getAttribute('aria-pressed')).toBe('false')
  })

  it('writes on the paper what a dial makes, and only once it is set', () => {
    const g = start(offers())
    expect(text(g)).not.toContain('≈ 12.7%')
    setDial(g, 0, 12)
    run(0.1)
    expect(text(g)).toEqual(expect.arrayContaining(['1.01', '≈ 12.7%', 'In one year']))
  })

  it('right, a wrong dial, and the wrong ribbon', () => {
    const r = offers()
    const g = start(r)
    rightSavings(g, r)
    settle(g)
    expect(g.line()).toBe(RESULT.best)
    expect(seen(g).find((i) => i.words === '≈ 12.7%')?.on?.fill).toBe(MEANS.goal)
    g.game.stop()
    const dial = start(r)
    missSavings(dial, r, 0)
    settle(dial)
    expect(dial.line()).toBe(RESULT.dial)
    expect(seen(dial).filter((i) => i.on?.fill === MEANS.goal)).toEqual([])
    // SH-05: no red cross. What that dial says is in red on white, on its card and on the paper, and the others have a tick.
    const off = seen(dial).filter((i) => i.on?.fill === '#fff')
    expect(off.map((i) => i.words)).toEqual(['12', '12'])
    expect(art(dial)).not.toMatch(/m0 -[\d.]+l-/)
    expect(art(dial).split('fill="#3f8a72"').length - 1).toBe(2)
    // HS-11: nor does it say what would be right.
    expect(text(dial)).not.toContain('you need')
    dial.game.stop()
    const ribbon = start(r)
    missSavings(ribbon, r, 1)
    settle(ribbon)
    expect(ribbon.line()).toBe(RESULT.ribbon)
    // HS-11: it never says which one is best.
    expect(seen(ribbon).filter((i) => i.on?.fill === MEANS.goal)).toEqual([])
    expect(ribbon.said()).not.toMatch(/best|first offer is/)
  })

  it('SO-23: the tick is beside the number it is about, on the card and off the calendar, in every window', () => {
    const r = offers()
    for (const window of ALL) {
      const g = start(r, window)
      expect(text(g)).toContain('for the best offer')
      // Every dial is right, and the ribbon is on the wrong one: a tick is not for the offer.
      missSavings(g, r, 1)
      settle(g)
      const { cards } = deskOf(planOf(viewOf(window), shapeOf(...window)), r)
      const ticks = [...g.root.querySelectorAll('#art ellipse[fill="#3f8a72"]')]
      expect(ticks, window.join('x')).toHaveLength(3)
      const said = seen(g)
      ticks.forEach((t, i) => {
        const [x = 0, y = 0, rx = 0] = ['cx', 'cy', 'rx'].map((a) => Number(t.getAttribute(a)))
        const c = cards[i]
        if (!c) throw new Error('no card')
        const at = `${window.join('x')} ${String(i)}`
        expect(x - rx, at).toBeGreaterThan(c.box.x + 1)
        expect(y - rx, at).toBeGreaterThan(c.dial.y + c.dial.r * 0.9)
        // Next to it, on its right, is what the dial says.
        const own = said.filter((s) => {
          const [sx, sy, sw, sh] = s.on?.spot ?? s.spot
          return sx < x + rx + 8 && sx + sw > x && sy < y + rx && sy + sh > y - rx
        })
        expect(
          own.map((s) => s.words),
          at,
        ).toEqual([String(r.offers[i]?.times)])
        expect((own[0]?.on?.spot[0] ?? 0) - x - rx, at).toBeGreaterThan(2)
      })
      g.game.stop()
    }
  }, 60_000)

  it('has a coin on each calendar for every time it pays', () => {
    for (const r of ROUNDS.pool(4).slice(0, 5) as OffersRound[]) {
      const g = start(r)
      rightSavings(g, r)
      settle(g)
      const coins = [...g.root.querySelectorAll('#art ellipse')].filter(
        (e) =>
          e.getAttribute('fill') === MEANS.goal &&
          e.nextElementSibling?.getAttribute('stroke') === 'rgba(255,255,255,.85)',
      )
      expect(coins).toHaveLength(r.offers.reduce((sum, o) => sum + o.times, 0))
      expect(g.work()).toBeNull()
      expect(bestOf(r.offers)).toBeGreaterThanOrEqual(0)
      g.game.stop()
    }
  })
})

describe('from one round to the next', () => {
  it('nothing of the slider stays with the offers, nor of the offers with the slider', () => {
    const r = offers()
    const g = start(r)
    expect(slides(g)).toBe(false)
    expect(text(g)).not.toContain('to start')
    rightSavings(g, r)
    settle(g)
    g.press('Next')
    run(0.5)
    expect(g.all(DIAL).length === 0 || g.all(SLIDER).length === 0).toBe(true)
    g.game.stop()
    // Level 5 comes after level 4.
    const h = open(part, {
      window: WINDOWS.wide,
      kept: kept(4, r.id, {}, { climb: 2, run: 2, met: [1, 2, 3, 4] }),
    })
    rightSavings(h, r)
    settle(h)
    h.press('Next')
    run(0.5)
    if (h.state()['level'] === 5) {
      expect(h.all(DIAL)).toHaveLength(0)
      expect(text(h)).not.toContain('In one year')
      expect(slides(h)).toBe(true)
    }
  })

  it('SH-01: in the first round ever the hand goes from the low end to the notch that is right', () => {
    const g = open(part, { window: WINDOWS.wide, calm: true })
    run(1)
    const d = g.root.querySelector('#ghost path')?.getAttribute('d') ?? ''
    const [x0, , x1] = (/^M([\d.]+) ([\d.]+)L([\d.]+)/.exec(d) ?? []).slice(1).map(Number)
    const t = track(rate(1), WINDOWS.wide)
    expect(x0).toBeCloseTo(t(0)[0], 0)
    expect(x1).toBeCloseTo(t(notchOf(rate(1)))[0], 0)
  })

  it('HS-01: the banner has the goal with its numbers in their colors, and what to do under it', () => {
    for (const level of LEVELS) {
      const r = first(level)
      const g = start(r)
      expect(g.goal().replace(/ (?=[.,])/g, '')).toBe(words.openingOf(r))
      expect(g.line()).toBe(words.secondOf(r))
      g.game.stop()
    }
  })
})
