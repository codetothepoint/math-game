// specs/stalls/w04-loading-dock.md LD-40 to LD-43; specs/counter-wheels.md CW-08; GF-31. Sizes in dp. And the crane, crate by
// crate, in each window.
import { describe, expect, it } from 'vitest'
import {
  FIXED,
  LEVELS,
  newBoard,
  NO_COAL,
  OPENING,
  POOL,
  pull,
  RESULT,
  roundFor,
  TOO_MANY,
  turnTo,
  type Round,
} from '../../src/stalls/loading-dock/logic/index.ts'
import {
  bumped,
  hopping,
  HANG,
  lifting,
  notesOf,
  reasons,
  RETURN,
  RIGHT,
  rolling,
  SHORT,
  tooting,
} from '../../src/stalls/loading-dock/view/beats.js'
import { inTruck, onPlatform, rig } from '../../src/stalls/loading-dock/view/crane.js'
import { measure, pulled } from '../../src/stalls/loading-dock/view/layout.js'
import {
  bounds,
  fitIn,
  roomFor,
  setOut,
  tryIn,
  worth,
  type Piece,
} from '../../src/stalls/loading-dock/view/pieces.js'
import { docketOf, plateOn, wordsAt } from '../../src/stalls/loading-dock/view/paint.js'
import { placeCaption } from '../../src/stalls/shared/desk.js'
import { over, type Box } from '../../src/stalls/shared/bench.js'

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
  'a small phone, sideways': { W: 640, H: 360, safe: NONE },
  'an older phone': { W: 375, H: 667, safe: NONE },
  'an older phone, sideways': { W: 667, H: 375, safe: NONE },
  'an older phone, under its browser’s bars': { W: 375, H: 553, safe: NONE },
  'a small phone, under its browser’s bars': { W: 360, H: 560, safe: NONE },
  'the smallest phone': { W: 320, H: 568, safe: NONE },
  'the smallest phone, sideways': { W: 568, H: 320, safe: NONE },
  'folded, half the screen': { W: 412, H: 450, safe: NONE },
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
  /** Under 600 wide or 400 tall everything is smaller, and in half a folded screen smaller still. */
  const tiny = H < 460 && W < 600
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
        expect(M.docket.h).toBeGreaterThanOrEqual(tiny ? 75 : 100)
        expect(M.docket.w).toBeGreaterThanOrEqual(W < 360 ? 170 : 190)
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
        expect(t.w).toBeGreaterThan(18)
        expect(t.bed.h).toBeGreaterThan(tiny ? 15 : 24)
      })
    }
  })

  it('LD-42: whatever is lifted, the crates stay in their truck and on the platform, none is too small to see, and a hundred is ten tens', () => {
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
        const left = onPlatform(M, crates - n * trucks)
        for (const all of [there, left]) {
          // A crate is as big in a stack as in a row, so a stack is always as big as ten rows.
          expect(new Set(all.map((p) => p.u)).size).toBeLessThanOrEqual(1)
          for (const p of all) expect(p.u).toBeGreaterThanOrEqual(W < 600 ? 1 : 1.6)
        }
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
        // A hundred hangs over a truck whose rows are no longer than it is wide.
        if (start.each && start.each + n >= 100)
          for (const t of [r.beat.fill(0) + 60, r.beat.full]) {
            const [own] = r.crates(t).trucks
            const stack = r.hung[0]!.pieces.find((p) => p.kind === 'stack')
            if (stack) for (const p of own!) expect(p.u).toBeLessThanOrEqual(stack.u + 0.01)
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

  /** Words about as wide as they are in the game's own two faces. */
  const pen = (() => {
    let size = 10
    return {
      save: () => undefined,
      restore: () => undefined,
      set font(f: string) {
        size = Number(/ ([\d.]+)px/.exec(f)?.[1])
      },
      measureText: (t: string) => ({ width: t.length * size * 0.46 }),
    } as unknown as CanvasRenderingContext2D
  })()

  it('§4: what Mary says covers no crate, no coal and nothing of the top bar, whatever is left', () => {
    for (const round of ROUNDS) {
      const { crates, trucks } = round.load
      const M = measure(window, round)
      for (const left of new Set([
        crates,
        Math.min(99, crates),
        crates % (10 * trucks),
        crates % trucks,
      ]))
        for (const text of [TOO_MANY, NO_COAL, RESULT.short, RESULT.right]) {
          if (text === RESULT.right && left >= trucks) continue
          const at = wordsAt(pen, M, text, left, text === TOO_MANY)
          const name = `${text} ${show(round.load)} ${String(left)} ${show(at)}`
          const { bed } = M.trucks[0]!
          const beds = { ...bed, x: M.scene.x, w: M.scene.w }
          expect(within(at, screen), name).toBe(true)
          for (const b of [bounds(onPlatform(M, left)), M.bin, beds, M.learn, M.go, M.docket])
            expect(over(at, b), `${name} ${show(b)}`).toBeLessThan(1)
        }
    }
  })

  it('LD-45: the sign stands by the crates, whatever is left, and covers nothing and nobody', () => {
    for (const round of ROUNDS) {
      const { crates, trucks } = round.load
      const M = measure(window, round)
      const post = { ...M.sign, h: M.sign.foot - M.sign.y }
      const name = `${show(round.load)} ${show(post)}`
      expect(within(post, M.platform), name).toBe(true)
      for (const b of [mary(M), M.bin, M.learn, placeCaption(pen, M, OPENING), M.beam])
        expect(over(post, b), `${name} ${show(b)}`).toBeLessThan(1)
      for (let left = crates; left >= 0; left -= Math.max(1, crates >> 5)) {
        const pile = bounds(onPlatform(M, left))
        if (left) expect(pile.x - post.x - post.w, name).toBeGreaterThanOrEqual(3)
        expect(over(post, pile), `${name} ${String(left)}`).toBe(0)
      }
      // Its number has room, and so has the word.
      const { figure } = M.sign
      expect(figure).toBeGreaterThanOrEqual(14)
      expect(String(crates).length * figure * 0.6 + 4, name).toBeLessThanOrEqual(M.sign.w)
      for (const text of [TOO_MANY, NO_COAL, RESULT.short, RESULT.right])
        for (const left of [crates, crates % (10 * trucks), crates % trucks])
          expect(over(wordsAt(pen, M, text, left, text === TOO_MANY), post), name).toBeLessThan(1)
    }
  })

  it('LD-42: every truck’s plate can be read, clear of the crates, the badge and the other plates', () => {
    for (const round of ROUNDS) {
      const { crates, trucks } = round.load
      const each = Math.floor(crates / trucks)
      const M = measure(window, round)
      for (const n of new Set([1, 10, each])) {
        const plates = M.trucks.map((_, i) => plateOn(pen, M, i, String(n)))
        plates.forEach((p, i) => {
          const { cab } = M.trucks[i]!
          const name = `${show(round.load)} ${String(n)} ${show(p)}`
          expect(p.size, name).toBeGreaterThanOrEqual(11)
          expect(p.w - String(n).length * p.size * 0.6, name).toBeGreaterThan(1)
          expect(p.y + p.h, name).toBeLessThanOrEqual(cab.y + cab.h * 0.5 + 0.01)
          expect(over(p, bounds(inTruck(M, i, n))), name).toBeLessThan(tiny ? 60 : 1)
          for (const q of plates.slice(i + 1)) expect(over(p, q), name).toBe(0)
        })
      }
    }
  })

  it('LD-30: the opening line covers no crate, nor anything of the top bar', () => {
    for (const round of ROUNDS) {
      const M = measure(window, round)
      const at = placeCaption(pen, M, OPENING)
      const chevron = { x: safe.left + 4, y: safe.top + 4, w: 50, h: 50 }
      expect(within(at, screen), show(at)).toBe(true)
      for (const b of [bounds(onPlatform(M, round.load.crates)), M.learn, chevron, mary(M)])
        expect(over(at, b), `${show(round.load)} ${show(at)} ${show(b)}`).toBeLessThan(1)
    }
  })

  it('CW-20: the docket’s lines stay on its paper, with the coal all burnt', () => {
    for (const round of ROUNDS) {
      const M = measure(window, round)
      let board = newBoard(round)
      while (board.coal) board = pull(turnTo(board, round.level === 3 && board.coal > 3 ? 100 : 3))
      for (const said of [null, { right: true, written: 3, lifts: [30, 4, 3] }]) {
        const { pieces, size } = docketOf(pen, M, { board, said, now: null, open: false })
        for (const p of pieces) {
          expect(p.x + p.w, show(p)).toBeLessThanOrEqual(M.docket.x + M.docket.w - 8)
          expect(p.y + size * 0.45, show(p)).toBeLessThanOrEqual(M.docket.y + M.docket.h - 8)
        }
        expect(size).toBeGreaterThanOrEqual(8)
      }
    }
  })
})

describe('LD-42: how crates are set out', () => {
  it('is never nothing: in a box too small for them they are as small as they get', () => {
    for (const box of [
      { w: 80, h: -3 },
      { w: 20, h: 4 },
      { w: 0, h: 0 },
    ])
      for (const n of [99, 499, 999]) {
        expect(tryIn(box, roomFor(n), 13)).toBeNull()
        const fit = fitIn(box, roomFor(n), 13)
        expect(fit.u).toBe(1)
        expect(worth(setOut(n, fit))).toBe(n)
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
  it('LD-02, LD-03: a lift frees the wheels in a second at most, and one that runs short is held to be seen', () => {
    for (let trucks = 2; trucks <= 9; trucks++) {
      for (const opens of [false, true]) {
        const good = lifting({ trucks, opens, through: true })
        expect(good.free).toBeGreaterThanOrEqual(740)
        expect(good.free).toBeLessThanOrEqual(1000)
        // The hooks fill, go down together, and the crates are set down, each to be seen.
        expect(good.land! - good.full).toBeGreaterThanOrEqual(300)
        expect(good.total - good.free).toBeGreaterThan(200)
        const bad = lifting({ trucks, opens, through: false })
        expect(bad.back! - bad.jerk!).toBeCloseTo(HANG)
        expect(bad.free).toBeCloseTo(bad.back! + RETURN)
        expect(bad.free).toBeLessThanOrEqual(1800)
      }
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
    // It begins while they still toot.
    expect(tooting(RIGHT.why, 3, 4)).not.toBeNull()
    expect([-1, 1e6].map(bumped)).toEqual([0, 0])
    expect(bumped(130)).toBeCloseTo(1)
    expect(reasons(0, RIGHT, true).written).toBe(3)
    expect(hopping(SHORT['hop'] + 190, 0)).toBeGreaterThan(0.5)
    expect(hopping(1e6, 0)).toBe(0)
  })
})
