// specs/stalls/w04-loading-dock.md LD-40 to LD-43; specs/counter-wheels.md CW-08; GF-31. Sizes in dp. And the crane, crate by
// crate, in each window.
import { describe, expect, it } from 'vitest'
import {
  FIXED,
  LEVELS,
  newBoard,
  POOL,
  pull,
  roundFor,
  turnTo,
  type Round,
} from '../../src/stalls/loading-dock/logic/index.ts'
import {
  hopping,
  lifting,
  notesOf,
  reasons,
  RIGHT,
  rolling,
  SHORT,
  tooting,
} from '../../src/stalls/loading-dock/view/beats.js'
import { inTruck, onPlatform, rig } from '../../src/stalls/loading-dock/view/crane.js'
import { measure, pulled } from '../../src/stalls/loading-dock/view/layout.js'
import { bounds, worth, type Piece } from '../../src/stalls/loading-dock/view/pieces.js'
import type { Box } from '../../src/stalls/shared/bench.js'

const NONE = { top: 0, right: 0, bottom: 0, left: 0 }
const WINDOWS = {
  'folded, upright': { W: 412, H: 915, safe: NONE },
  'folded, upright, with insets': { W: 412, H: 915, safe: { ...NONE, top: 40, bottom: 20 } },
  'folded, sideways': { W: 915, H: 412, safe: NONE },
  'folded, sideways, with insets': { W: 915, H: 412, safe: { ...NONE, left: 32, bottom: 20 } },
  'unfolded, upright': { W: 850, H: 880, safe: NONE },
  'unfolded, sideways': { W: 880, H: 850, safe: { ...NONE, top: 24, bottom: 20 } },
  'a tablet, 16:10': { W: 1280, H: 776, safe: NONE },
  'a tablet, 4:3': { W: 1024, H: 744, safe: NONE },
  'a phone, sideways': { W: 863, H: 360, safe: NONE },
  'a small phone': { W: 360, H: 640, safe: NONE },
}
const apart = (a: Box, b: Box): boolean =>
  a.x + a.w <= b.x + 0.01 ||
  b.x + b.w <= a.x + 0.01 ||
  a.y + a.h <= b.y + 0.01 ||
  b.y + b.h <= a.y + 0.01
const within = (a: Box, b: Box, m = 0.6): boolean =>
  a.x >= b.x - m && a.y >= b.y - m && a.x + a.w <= b.x + b.w + m && a.y + a.h <= b.y + b.h + m
/** For each level and number of trucks: the fewest and the most crates, and one between. */
const ROUNDS: readonly Round[] = LEVELS.flatMap((level) => {
  const trucks = [...new Set(POOL[level].map((l) => l.trucks))]
  return [
    FIXED[level],
    ...trucks.flatMap((t) => {
      const all = POOL[level].filter((l) => l.trucks === t)
      return [all[0]!, all[all.length >> 1]!, all.at(-1)!].map((load) => roundFor(level, load))
    }),
  ]
})
const show = (b: unknown): string => JSON.stringify(b)

describe.each(Object.entries(WINDOWS))("Loading Dock's layout, %s", (_, window) => {
  const { W, H, safe } = window
  const screen = {
    x: safe.left,
    y: safe.top,
    w: W - safe.left - safe.right,
    h: H - safe.top - safe.bottom,
  }
  const mary = ({ who: { x, y, k } }: ReturnType<typeof measure>): Box => ({
    x: x - 30 * k,
    y: y - 120 * k,
    w: 60 * k,
    h: 120 * k,
  })

  it('the bench and the top bar are whole, apart and big enough, before and after a result', () => {
    for (const round of ROUNDS)
      for (const after of [false, true]) {
        const M = measure(window, round, after)
        const chevron = { x: safe.left + 4, y: safe.top + 4, w: 50, h: 50 }
        const menu = { x: W - safe.right - M.menuRight - 50, y: safe.top + 4, w: 50, h: 50 }
        const all = [M.docket, M.counter, M.lever, M.go, M.learn, chevron, menu]
        if (after) all.push(M.again)
        all.forEach((a, i) => {
          expect(within(a, screen, 0.01), show(a)).toBe(true)
          for (const b of all.slice(i + 1)) expect(apart(a, b), `${show(a)} ${show(b)}`).toBe(true)
        })
        for (const b of [M.lever, M.go, M.learn, ...(after ? [M.again] : [])])
          expect(Math.min(b.w, b.h), show(b)).toBeGreaterThanOrEqual(48)
        M.counter.wheels.forEach((b, i) => {
          expect(b.w).toBeGreaterThanOrEqual(56)
          expect(b.h).toBeGreaterThanOrEqual(96)
          const next = M.counter.wheels[i + 1]
          if (next) expect(next.x - b.x - b.w).toBeGreaterThanOrEqual(6)
        })
        expect(M.docket.h).toBeGreaterThanOrEqual(100)
        expect(M.docket.w).toBeGreaterThanOrEqual(190)
      }
  })

  it('LD-41: every truck, the platform, Mary, the crates and the coal are in view and apart, in every round', () => {
    for (const round of ROUNDS) {
      const M = measure(window, round)
      const name = show(round.load)
      expect(M.trucks).toHaveLength(round.load.trucks)
      const her = mary(M)
      const chevron = { x: safe.left + 4, y: safe.top + 4, w: 50, h: 50 }
      const pile = bounds(onPlatform(M, round.load.crates))
      for (const b of [her, pile, M.bin]) {
        expect(within(b, M.scene), `${name} ${show(b)}`).toBe(true)
        expect(b.y + b.h, `${name} ${show(b)}`).toBeLessThanOrEqual(M.beam.y + 0.01)
      }
      expect(apart(her, chevron)).toBe(true)
      expect(apart(her, M.learn)).toBe(true)
      expect(apart(her, pile), name).toBe(true)
      expect(apart(M.bin, pile), name).toBe(true)
      expect(pile.y).toBeGreaterThan(M.platform.y)
      M.trucks.forEach((t, i) => {
        expect(within(t, M.yard), `${name} ${show(t)}`).toBe(true)
        expect(t.y).toBe(M.trucks[0]!.y)
        for (const b of M.trucks.slice(i + 1)) expect(apart(t, b)).toBe(true)
        expect(Math.min(t.w, t.bed.h)).toBeGreaterThan(24)
      })
      // The opening line leaves her face alone.
      expect(apart({ ...M.caption, h: 48 }, her) || M.caption.x > her.x + her.w).toBe(true)
    }
  })

  it('LD-42: whatever is lifted, the crates stay in their truck and on the platform, and are never too small to see', () => {
    for (const round of ROUNDS) {
      const M = measure(window, round)
      const { crates, trucks } = round.load
      const each = Math.floor(crates / trucks)
      for (const n of [1, 9, 10, 11, Math.floor(each / 2), each]) {
        if (n > each) continue
        const last = M.trucks.length - 1
        const there = inTruck(M, last, n)
        expect(worth(there)).toBe(n)
        expect(within(bounds(there), M.trucks[last]!.bed), `${show(round.load)} ${String(n)}`).toBe(
          true,
        )
        for (const p of there) expect(p.u).toBeGreaterThanOrEqual(1.6)
        const left = onPlatform(M, crates - n * trucks)
        expect(worth(left)).toBe(crates - n * trucks)
        if (left.length) expect(within(bounds(left), M.pile)).toBe(true)
      }
    }
  })

  it('LD-02, LD-03: from pull to end every crate is somewhere, once, and the hooks come down inside their trucks', () => {
    for (const round of ROUNDS)
      for (const [first, n] of [
        [0, 10],
        [0, 1],
        [10, 9],
        [0, Math.floor(round.load.crates / round.load.trucks)],
        [0, Math.floor(round.load.crates / round.load.trucks) + 1],
        [0, 99],
        [10, 100],
      ] as const) {
        const start = first ? pull(turnTo(newBoard(round), first)) : newBoard(round)
        const after = pull(turnTo(start, n))
        const lift = after.lifts.at(-1)!
        const M = measure(window, round)
        const r = rig(M, start, lift)
        const { crates } = round.load
        const all = (t: number): readonly Piece[] => {
          const { trucks, platform, air } = r.crates(t)
          return [...trucks.flat(), ...platform, ...air]
        }
        for (let k = 0; k <= 1; k += 0.1) {
          const now = all(r.beat.total * k)
          expect(worth(now), `${show(round.load)} ${String(n)} ${String(k)}`).toBe(crates)
          for (const p of now) expect(Number.isFinite(p.x + p.y + p.u + p.a)).toBe(true)
        }
        const end = r.crates(r.beat.total)
        if (lift.through) {
          expect(end.trucks.map(worth)).toEqual(M.trucks.map(() => after.each))
          expect(worth(end.platform)).toBe(after.left)
          const low = r.hookAt(0, r.beat.land! - 1)
          expect(low.y).toBeLessThan(M.trucks[0]!.bed.y + M.trucks[0]!.bed.h)
        }
        // What moves ends exactly where it is drawn at rest.
        const rest = onPlatform(M, after.left)
        const moved = [...end.platform, ...end.air]
        const near = (a: Piece, b: Piece): boolean =>
          a.kind === b.kind && Math.hypot(a.x - b.x, a.y - b.y) < 1
        if (lift.through) expect(rest.every((p) => moved.some((q) => near(p, q)))).toBe(true)
      }
  })
})

describe('the lever', () => {
  it('goes as far as the finger, and no further', () => {
    const M = measure(WINDOWS['folded, upright'], FIXED[1])
    expect([-40, 0, 1000].map((dy) => pulled(M, dy))).toEqual([0, 0, 1])
    // A pull is a short one: a thumb needn't leave the lever.
    expect(pulled(M, 48)).toBeGreaterThan(0.75)
  })
})

describe('the beats', () => {
  it('a lift that goes through is over in two seconds, and one that runs short is held to be seen', () => {
    for (let trucks = 2; trucks <= 9; trucks++) {
      const good = lifting({ trucks, opens: true, through: true })
      expect(good.total).toBeLessThanOrEqual(2050)
      const bad = lifting({ trucks, opens: true, through: false })
      expect(bad.back! - bad.full).toBeGreaterThanOrEqual(1200)
      expect(bad.total).toBeLessThanOrEqual(3800)
    }
  })

  it('§4: the trucks toot in four notes, one after another, whatever their number', () => {
    for (let n = 2; n <= 9; n++) {
      const heard = Array.from({ length: n }, (_, i) => notesOf(i, n))
      for (let note = 0; note < 4; note++) expect(heard.some((h) => h.includes(note))).toBe(true)
      expect(heard.every((h) => h.length > 0)).toBe(true)
    }
    expect([0, 1, 2, 3].map((i) => notesOf(i, 4))).toEqual([[0], [1], [2], [3]])
    expect(tooting(0, 0, 4)).toBeNull()
    expect(tooting(RIGHT['toot'] + 150, 0, 4)).toBeCloseTo(0.5)
  })

  it('LD-12: the docket’s lines come one at a time and stay; the trucks go after the last', () => {
    expect(reasons(RIGHT.why - 1, RIGHT).written).toBe(0)
    expect([0, 1, 2, 3].map((i) => reasons(RIGHT.why + i * RIGHT.line, RIGHT).lit)).toEqual([
      0,
      1,
      2,
      null,
    ])
    expect(reasons(1e6, SHORT)).toMatchObject({ written: 2, lit: null })
    expect(rolling(RIGHT.why + RIGHT.lines * RIGHT.line, 0)).toBe(0)
    expect(rolling(1e6, 8)).toBe(1)
    expect(reasons(0, RIGHT, true).written).toBe(3)
    expect(hopping(SHORT['hop'] + 190, 0)).toBeGreaterThan(0.5)
    expect(hopping(1e6, 0)).toBe(0)
  })
})
