// specs/stalls/w04-road-crew.md §3: what comes of it when the roads are opened.
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FOLKS, snail } from '../../src/stalls/road-crew/folk.ts'
import { fresh, type Job } from '../../src/stalls/road-crew/rounds.ts'
import * as part from '../../src/stalls/road-crew/open.ts'
import { CARD, ruleOf, TAG } from '../../src/stalls/road-crew/words.ts'
import { LEVELS, type Level } from '../../src/stalls/shop/climb.ts'
import { kept, open, run, setUp, tidy, WINDOWS, type Stand } from '../shop-stand.ts'
import { answer, jobOf, made, stand, type Size } from '../road-crew-hands.ts'

const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
afterAll(putBack)
beforeEach(setUp)
afterEach(tidy)

const svg = (g: Stand): string => g.root.getElementById('art')!.innerHTML
const texts = (g: Stand): string[] =>
  [...g.root.querySelectorAll('#art text')]
    .filter((t) => !t.getAttribute('aria-hidden'))
    .map((t) => t.textContent)
/** The same without the card, which comes after them. */
const onField = (g: Stand, j: Job): string[] => {
  const all = texts(g)
  const first = ruleOf(j, j.rules[0]!).text
  return all.slice(
    0,
    all.findIndex((t) => t === CARD.head || (t.length > 3 && first.startsWith(t))),
  )
}
/** Opens a round that is ready, and stops right there. */
function opened(level: Level, window: Size = WINDOWS.wide, id?: string, calm = false): Stand {
  const g = stand(level, window, answer(jobOf(level, id)), id, calm)
  g.played.length = 0
  g.press('Open the roads')
  return g
}
/** How long it takes until everything has been shown. */
const long = (j: Job): number => 0.15 + 0.62 * j.roads.filter((r) => !r.built).length + 3.6
/** A plan's edges are dashed; so many are still one, but for the bridge. */
const plans = (g: Stand): number =>
  (svg(g).match(/dasharray="[^"]*" style="stroke-linecap:\s*butt/g) ?? []).length
const ASLEEP = '<path d="M17.6 -16q2.4 2 4.6 0"'
const asleep = (g: Stand): boolean => svg(g).includes(ASLEEP.slice(9))
const HELMET = 'M9.6 -21Q10 -32 19 -32Q28 -31 27.4 -21Q18 -24 9.6 -21Z'
/** What of somebody is drawn the same at every step. */
const marks = FOLKS.map((who) => {
  const at = [0, 0.125, 0.25, 0.375].map((t) => new Set(who.draw(t).match(/d="[^"]{12,}"/g) ?? []))
  const all = [...at[0]!].filter((d) => at.every((s) => s.has(d)))
  const others = FOLKS.filter((o) => o !== who).map((o) => o.draw(0))
  return all.find((d) => !others.some((o) => o.includes(d)))!
})

describe('the crew and the traffic (§3)', () => {
  it('knows its people by something that only each of them has', () => {
    expect(marks.every(Boolean)).toBe(true)
    expect(snail(0, true)).toContain(ASLEEP.slice(9))
    expect(snail(0)).not.toContain(ASLEEP.slice(9))
  })
  it('makes one planned road after the other, and the grips are gone at once', () => {
    for (const level of LEVELS) {
      const j = jobOf(level)
      const g = opened(level)
      expect(g.all(/^Pick up/)).toEqual([])
      const many = j.roads.filter((r) => !r.built && r.sort !== 'bridge').length
      const seen: number[] = []
      for (let i = 0; i < 40; i++) {
        run(0.1)
        const now = plans(g)
        if (seen.at(-1) !== now) seen.push(now)
      }
      expect(seen[0], String(level)).toBe(many)
      expect(seen.at(-1), String(level)).toBe(0)
      expect(seen, String(level)).toEqual(seen.toSorted((a, b) => b - a))
      g.game.stop()
    }
  })
  it('sends somebody down every road, another on each, with a sound of their own', () => {
    for (const level of LEVELS) {
      const j = jobOf(level)
      const g = opened(level)
      const who = new Set<number>()
      for (let i = 0; i < long(j) * 10; i++) {
        run(0.1)
        const now = svg(g)
        marks.forEach((m, k) => {
          if (now.includes(m)) who.add(k)
        })
      }
      expect(who.size, String(level)).toBe(j.roads.length)
      for (const k of who) expect(g.played).toContain(FOLKS[k]!.sound)
      for (const s of ['windup', 'bell', 'star'] as const) expect(g.played).toContain(s)
      // All of them have left.
      for (const m of marks) expect(svg(g)).not.toContain(m)
      g.game.stop()
    }
  })
  it('has others come from round to round', () => {
    const j = jobOf(1)
    const casts = new Set<string>()
    for (let seed = 1; seed <= 8; seed++) {
      const g = open(part, {
        window: WINDOWS.wide,
        world: 4,
        kept: kept(1, j.id, { seed, work: answer(j) }),
      })
      run(0.5)
      g.press('Open the roads')
      run(3)
      const now = svg(g)
      casts.add(marks.map((m) => now.includes(m)).join())
      g.game.stop()
    }
    expect(casts.size).toBeGreaterThan(2)
  })
  it('has the snail come last, still on its way when the rest is over, and asleep a little later', () => {
    for (const level of LEVELS) {
      const g = opened(level)
      run(long(jobOf(level)) + 0.5)
      expect(svg(g), String(level)).toContain(HELMET)
      expect(asleep(g), String(level)).toBe(false)
      const before = svg(g)
      run(1)
      expect(svg(g)).not.toBe(before)
      run(10)
      expect(asleep(g), String(level)).toBe(true)
      g.game.stop()
    }
  })
  it('RC-10: has Elijah say what has come of it, and Next comes', () => {
    const says = {
      1: 'Yes. Every house is on a road.',
      2: 'Yes. Every house is on a road.',
      3: 'Yes. Every house is on a road.',
      4: 'Yes. The bridge reaches both sides.',
      5: 'Yes. Every corner is as it should be.',
    } as const
    for (const level of LEVELS) {
      const g = opened(level)
      run(long(jobOf(level)) + 1)
      expect(g.line(), String(level)).toBe(says[level])
      expect(g.labels()).toEqual(expect.arrayContaining(['Next', 'Again']))
      expect(g.labels()).not.toContain('Open the roads')
      g.game.stop()
    }
  })
  it('is over sooner by a tap', () => {
    const g = opened(2)
    run(0.7)
    expect(plans(g)).toBeGreaterThan(0)
    expect(g.labels()).not.toContain('Next')
    g.tap([200, 200])
    run(0.1)
    expect(plans(g)).toBe(0)
    expect(onField(g, jobOf(2))).toContain(TAG.beside)
    expect(g.labels()).toContain('Next')
  })
  it('shows only how it ends where motion is not wanted, and then nothing moves', () => {
    for (const level of LEVELS) {
      const g = opened(level, WINDOWS.wide, undefined, true)
      run(long(jobOf(level)) + 1)
      expect(plans(g)).toBe(0)
      expect(asleep(g)).toBe(true)
      for (const m of marks) expect(svg(g)).not.toContain(m)
      const before = svg(g)
      run(2)
      expect(svg(g)).toBe(before)
      g.game.stop()
    }
  })
  it('Again has the same round from its start', () => {
    const j = jobOf(3)
    const g = opened(3)
    run(long(j) + 1)
    g.press('Again')
    run(0.6)
    expect(made(g)).toEqual(fresh(j))
    expect(g.all(/^Pick up/).length).toBeGreaterThan(0)
    expect(g.key('Open the roads').node.disabled).toBe(true)
  })
})
