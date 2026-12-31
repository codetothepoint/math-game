// specs/stalls/w04-loading-dock.md LD-40 to LD-45, LD-11, LD-12; specs/counter-wheels.md CW-08; GF-31. Sizes in dp. And the
// crane, crate by crate, and the docket, line by line, in each window.
import { describe, expect, it, vi } from 'vitest'
import {
  CARGO,
  CARGOES,
  dealt,
  finished,
  FITS,
  FIXED,
  GOOD,
  LEVELS,
  mostEach,
  newBoard,
  NOT_YET,
  pilesOf,
  pull,
  roundFor,
  send,
  share,
  THE_END,
  TOO_MANY,
  TOO_MANY_SHORT,
  turnTo,
  WAYS,
  WHEELS,
  WRITE,
  WRITE_IT,
  writes,
  writing,
  type Board,
  type Load,
  type Round,
} from '../../src/stalls/loading-dock/logic/index.ts'
import {
  ADD,
  bumped,
  COUNT,
  counting,
  END,
  HANG,
  jumping,
  LEFT,
  lifting,
  notesOf,
  PULSE,
  pulsing,
  RETURN,
  rolling,
  SOON,
  SPLIT,
  splitting,
  tooting,
} from '../../src/stalls/loading-dock/view/beats.js'
import { countOut, inTruck, rig } from '../../src/stalls/loading-dock/view/crane.js'
import { docketOf } from '../../src/stalls/loading-dock/view/docket.js'
import {
  grown,
  measure,
  pulled,
  signsAt,
  stand,
} from '../../src/stalls/loading-dock/view/layout.js'
import {
  dealing,
  drawLeft,
  drawYard,
  keepOff,
} from '../../src/stalls/loading-dock/view/leftovers.js'
import { THING } from '../../src/stalls/loading-dock/view/pictures.js'
import {
  bounds,
  fitIn,
  KINDS,
  roomFor,
  setOut,
  tryIn,
  worth,
  type Piece,
} from '../../src/stalls/loading-dock/view/pieces.js'
import { captionAt, plateOn, wordsAt } from '../../src/stalls/loading-dock/view/paint.js'
import { over, type Box } from '../../src/stalls/shared/bench.js'
import { allOf } from '../dock-loads.ts'

const NONE = { top: 0, right: 0, bottom: 0, left: 0 }
const WINDOWS = {
  'folded, sideways': { W: 915, H: 412, safe: NONE },
  'folded, sideways, with insets': { W: 915, H: 412, safe: { ...NONE, left: 32, bottom: 20 } },
  'a tablet, 16:10': { W: 1280, H: 800, safe: NONE },
  'a tablet, 4:3': { W: 1024, H: 768, safe: NONE },
  'a big screen': { W: 1920, H: 1080, safe: NONE },
  'a phone, sideways': { W: 863, H: 360, safe: NONE },
  'an older phone, sideways': { W: 667, H: 375, safe: NONE },
  'a small phone, sideways': { W: 640, H: 360, safe: NONE },
  'the smallest phone, sideways': { W: 568, H: 320, safe: NONE },
  'unfolded, sideways': { W: 880, H: 850, safe: { ...NONE, top: 24, bottom: 20 } },
  'unfolded, sideways, whole': { W: 880, H: 850, safe: NONE },
  'unfolded, upright': { W: 850, H: 880, safe: NONE },
  'a small tablet, upright': { W: 600, H: 960, safe: NONE },
  'folded, upright': { W: 412, H: 915, safe: NONE },
  'folded, upright, with insets': { W: 412, H: 915, safe: { ...NONE, top: 40, bottom: 20 } },
  'an older phone': { W: 375, H: 667, safe: NONE },
  'a small phone': { W: 360, H: 640, safe: NONE },
  'a small phone, under its browser’s bars': { W: 360, H: 560, safe: NONE },
  'the smallest phone': { W: 320, H: 568, safe: NONE },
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
  const pool = allOf(level)
  // Level 4's loads are set out as level 3's are, so a few of them are enough.
  const trucks = [...new Set(pool.map((l) => l.trucks))].filter(
    (t) => level !== 4 || [2, 5, 9].includes(t),
  )
  return [
    FIXED[level],
    ...trucks.flatMap((t) => {
      const all = pool.filter((l) => l.trucks === t)
      return [all[0]!, all[all.length >> 1]!, all.at(-1)!].map((load) => roundFor(level, load))
    }),
  ]
})
const show = (b: unknown): string => JSON.stringify(b)
const lift = (b: Board, n: number): Board => pull(turnTo(b, n))
/** What the platform looks like in a round: as it opens, and after each lift of a few games. */
const standings = (round: Round): (readonly number[])[] => {
  const { each } = share(round.load)
  const tens = Math.floor(each / 10) * 10
  const all = [
    round.load.crates > 999 ? 1000 : 10,
    round.load.crates > 99 ? 100 : 10,
    tens,
    each - tens,
    10,
    5,
  ].reduce((list, n) => [...list, lift(list.at(-1)!, n)], [newBoard(round)])
  while (!finished(all.at(-1)!)) all.push(lift(all.at(-1)!, 1))
  return [...new Map(all.map((b) => [b.piles.join(), b.piles])).values()]
}

/** Words about as wide as they are in the game's own two faces. */
const pen = (() => {
  let size = 10
  return {
    save: () => undefined,
    restore: () => undefined,
    set font(f: string) {
      size = Number(/ ([\d.]+)px/.exec(f)?.[1])
    },
    measureText: (t: string) => ({ width: t.length * size * 0.47 }),
  } as unknown as CanvasRenderingContext2D
})()

describe.each(Object.entries(WINDOWS))("Loading Dock's layout, %s", (_, window) => {
  const { W, H, safe } = window
  /** In half a folded screen everything is smaller still. */
  const tiny = H < 460 && W < 600
  const screen = {
    x: safe.left,
    y: safe.top,
    w: W - safe.left - safe.right,
    h: H - safe.top - safe.bottom,
  }
  const chevron = { x: safe.left + 4, y: safe.top + 4, w: 50, h: 50 }
  const mary = ({ who: { x, y, k } }: ReturnType<typeof measure>): Box => ({
    x: x - 30 * k,
    y: y - 120 * k,
    w: 60 * k,
    h: 120 * k,
  })
  /** Each pile's crates and its sign, with the stake. */
  const stood = (M: ReturnType<typeof measure>, piles: readonly number[]) =>
    stand(M, piles).map(({ n, x, pieces }) => ({
      n,
      pieces,
      pile: bounds(pieces),
      sign: { ...M.sign, x, h: M.sign.foot - M.sign.y },
    }))

  it('the bench and the top bar are whole, apart and big enough, before and after the end', () => {
    for (const round of ROUNDS)
      for (const after of [false, true]) {
        const M = measure(window, round)
        const menu = { x: W - safe.right - M.menuRight - 50, y: safe.top + 4, w: 50, h: 50 }
        const all = [M.docket, M.learn, chevron, menu]
        all.push(...(after ? [M.go, M.again] : [M.counter, M.lever, M.pad]))
        all.forEach((a, i) => {
          expect(within(a, screen, 0.01), show(a)).toBe(true)
          for (const b of all.slice(i + 1)) expect(apart(a, b), `${show(a)} ${show(b)}`).toBe(true)
        })
        for (const b of [M.go, M.again, M.learn])
          expect(Math.min(b.w, b.h), show(b)).toBeGreaterThanOrEqual(48)
        // LD-06: the lever is the one big thing to press.
        expect(M.lever.w * M.lever.h).toBeGreaterThan(74 * 138)
        expect(M.lever.w).toBeGreaterThanOrEqual(72)
        M.counter.wheels.forEach((b, i) => {
          expect(b.w).toBeGreaterThanOrEqual(56)
          expect(b.h).toBeGreaterThanOrEqual(96)
          const next = M.counter.wheels[i + 1]
          if (next) expect(next.x - b.x - b.w).toBeGreaterThanOrEqual(6)
        })
      }
  })

  it('LD-41: every truck, the platform, Mary, the piles and their signs are in view and apart, whatever is left', () => {
    for (const round of ROUNDS) {
      const M = measure(window, round)
      const her = mary(M)
      expect(within(her, M.scene)).toBe(true)
      expect([chevron, M.learn].every((b) => apart(her, b))).toBe(true)
      for (const piles of standings(round)) {
        const name = `${show(round.load)} ${show(piles)}`
        const all = stood(M, piles)
        expect(all.map((q) => q.n)).toEqual(piles)
        const boxes = [her, ...all.flatMap(({ n, pile, sign }) => (n ? [sign, pile] : [sign]))]
        boxes.forEach((a, i) => {
          if (i) expect(within(a, M.platform), `${name} ${show(a)}`).toBe(true)
          expect(a.y + a.h, name).toBeLessThanOrEqual(M.beam.y + 0.01)
          for (const b of boxes.slice(i + 1))
            expect(apart(a, b), `${name} ${show(a)} ${show(b)}`).toBe(true)
        })
        // They stand in the middle of the room there is beside Mary.
        const last = all.at(-1)!
        const right = last.n ? last.pile.x + last.pile.w : last.sign.x + last.sign.w
        const middle = (all[0]!.sign.x + right) / 2
        expect(Math.abs(middle - M.pile.x - M.pile.w / 2), name).toBeLessThan(1)
      }
      expect(M.trucks).toHaveLength(round.load.trucks)
      M.trucks.forEach((t, i) => {
        expect(within(t, M.yard), show(t)).toBe(true)
        expect(t.y).toBe(M.trucks[0]!.y)
        for (const b of M.trucks.slice(i + 1)) expect(apart(t, b)).toBe(true)
        expect(t.w).toBeGreaterThan(round.level > 4 ? 15 : 18)
        expect(t.bed.h).toBeGreaterThan(tiny ? 15 : 24)
      })
    }
  })

  it('LD-42: whatever is lifted, the crates stay in their truck and on the platform, none is too small to see, and a hundred is ten tens', () => {
    for (const round of ROUNDS) {
      const M = measure(window, round)
      const { each } = share(round.load)
      const same = (all: readonly Piece[]): void => {
        // A thousand or more is too much for one size: there the blocks and the stacks are seen from further away.
        const far = round.load.crates > 999
        const big = (p: Piece): boolean => far && (p.kind === 'block' || p.kind === 'stack')
        const [near, away] = [all.filter((p) => !big(p)), all.filter(big)]
        for (const some of [near, away])
          expect(new Set(some.map((p) => p.u)).size).toBeLessThanOrEqual(1)
        for (const p of near) expect(p.u).toBeGreaterThanOrEqual(W < 600 ? 1 : 1.6)
        if (near[0] && away[0]) expect(near[0].u).toBeGreaterThanOrEqual(away[0].u)
      }
      for (const n of [1, 9, 10, 11, Math.floor(each / 2), each]) {
        if (n > each) continue
        const last = M.trucks.length - 1
        const there = inTruck(M, last, n)
        expect(worth(there)).toBe(n)
        expect(within(bounds(there), M.trucks[last]!.bed), show([round.load, n])).toBe(true)
        same(there)
      }
      for (const piles of standings(round)) {
        const all = stood(M, piles)
        expect(all.map((q) => worth(q.pieces))).toEqual(piles)
        same(all.flatMap((q) => q.pieces))
      }
      // A smaller problem looks smaller: where no stacks go, a crate stays as big as it was.
      if (round.load.crates < 100) expect(M.pile.stacked).toBeNull()
    }
  })

  it('LD-02, LD-03: from pull to end every crate is somewhere, once, and the signs and the piles end where they stand at rest', () => {
    for (const round of ROUNDS)
      for (const [first, n] of [
        [0, 10],
        [0, 1],
        [10, 9],
        [0, share(round.load).each],
        [0, share(round.load).each + 1],
        [0, 99],
        [10, 100],
        [0, 900],
        [900, 200],
        [0, 1000],
        [100, 1000],
        [1000, 9],
        [0, 9999],
      ] as const) {
        if (n > 10 ** WHEELS[round.level] - 1 || (first > 10 && round.level < 5)) continue
        const start = first ? lift(newBoard(round), first) : newBoard(round)
        if (first && !start.each) continue
        const set = turnTo(start, n)
        const after = pull(set)
        if (after === set) continue
        const good = after.lifts.length > set.lifts.length
        const M = measure(window, round)
        const r = rig(M, set, after)
        const { crates } = round.load
        const name = show([round.load, first, n])
        for (let k = 0; k <= 1; k += 0.1) {
          const { trucks, platform, air } = r.crates(r.beat.total * k)
          const now = [...trucks.flat(), ...platform, ...air]
          expect(worth(now), `${name} ${String(k)}`).toBe(crates)
          expect(now.every((p) => Number.isFinite(p.x + p.y + p.u + p.a))).toBe(true)
          // Until the crates are down each sign says what it said, and from then on what is there.
          const down = good && r.beat.total * k >= r.beat.land!
          expect(
            r.signs(r.beat.total * k).map((q) => q.n),
            name,
          ).toEqual(down ? after.piles : set.piles)
        }
        // A hundred hangs over a truck whose rows are no longer than it is wide.
        if (start.each && start.each + n >= 100 && round.load.crates < 1000)
          for (const t of [r.beat.fill(0) + 60, r.beat.full]) {
            const [own] = r.crates(t).trucks
            const stack = r.hung[0]!.pieces.find((p) => p.kind === 'stack')
            if (stack) for (const p of own!) expect(p.u).toBeLessThanOrEqual(stack.u + 0.01)
          }
        const end = r.crates(r.beat.total)
        const rest = stand(M, after.piles)
        const signs = r.signs(r.beat.total)
        signs.forEach((q, i) => {
          expect(q.x, name).toBeCloseTo(rest[i]!.x)
          expect([q.live, q.dim], name).toEqual([i === 0, i ? 1 : 0])
        })
        expect(signs).toHaveLength(rest.length)
        if (!good) continue
        expect(end.trucks.map(worth)).toEqual(M.trucks.map(() => after.each))
        expect(worth(end.platform)).toBe(after.left)
        const low = r.hookAt(0, r.beat.land! - 1)
        expect(low.y).toBeLessThan(M.trucks[0]!.bed.y + M.trucks[0]!.bed.h)
        const near = (a: Piece, b: Piece): boolean =>
          a.kind === b.kind && Math.hypot(a.x - b.x, a.y - b.y) < 1
        for (const p of rest.flatMap((q) => q.pieces))
          expect(
            end.platform.some((q) => near(p, q)),
            name,
          ).toBe(true)
      }
  })

  it('§4: what Mary says and the opening line cover no crate, no sign and nothing of the top bar, whatever is left', () => {
    // Words take the longest to place, so with four wheels every other number of trucks is enough, and nine.
    for (const round of ROUNDS.filter(
      ({ level, load }) => level < 5 || load.trucks % 2 === 0 || load.trucks === 9,
    )) {
      const { crates, trucks } = round.load
      const M = measure(window, round)
      const { bed } = M.trucks[0]!
      const beds = { ...bed, x: M.scene.x, w: M.scene.w }
      const open = captionAt(pen, M)
      expect(within(open, screen), show(open)).toBe(true)
      for (const b of [
        ...stood(M, pilesOf(round.level, round.load)).flatMap((q) => [q.pile, q.sign]),
        ...[M.learn, chevron, mary(M)],
      ])
        expect(over(open, b), `${show(round.load)} ${show(open)} ${show(b)}`).toBeLessThan(1)
      for (const piles of standings(round)) {
        const left = piles.reduce((a, b) => a + b, 0)
        const lines = left < trucks ? [THE_END(left)] : [M.terse ? TOO_MANY_SHORT : TOO_MANY]
        if (left < crates && left >= trucks) lines.push(GOOD(piles[0]!))
        if (left < trucks && writes(round.level)) lines.push(WRITE_IT, NOT_YET)
        for (const text of lines) {
          const at = wordsAt(pen, M, text, piles, /^Not enough/.test(text))
          const name = `${text} ${show(round.load)} ${show(piles)} ${show(at)}`
          expect(within(at, screen), name).toBe(true)
          for (const q of stood(M, piles)) {
            if (q.n) expect(over(at, q.pile), name).toBeLessThan(tiny ? 3 : 1)
            expect(over(at, q.sign), name).toBeLessThan(tiny ? 3 : 1)
          }
          for (const b of [M.learn, chevron, M.go, M.docket])
            expect(over(at, b), `${name} ${show(b)}`).toBeLessThan(1)
          if (!tiny) expect(over(at, beds), name).toBeLessThan(1)
        }
      }
    }
  })

  it('LD-15: the leftovers and their three signs are in view, big enough for a finger, and no words cover them', () => {
    for (const round of ROUNDS.filter((r) => writes(r.level))) {
      const { left } = share(round.load)
      const M = measure(window, round)
      const boards = signsAt(M)
      expect(boards).toHaveLength(3)
      boards.forEach((b, i) => {
        expect(within(b, M.yard), show(b)).toBe(true)
        expect(Math.min(b.w, b.h), show(b)).toBeGreaterThanOrEqual(48)
        for (const q of boards.slice(i + 1)) expect(b.x + b.w).toBeLessThanOrEqual(q.x - 5.99)
      })
      if (!left) continue
      const { box, at, size } = grown(M, left)
      const name = `${show(round.load)} ${show(box)}`
      expect(at).toHaveLength(left)
      expect(size, name).toBeGreaterThanOrEqual(tiny || H < 340 ? 9 : 16)
      const all = [mary(M), ...keepOff(M, left)]
      all.forEach((a, i) => {
        if (i) expect(within(a, M.platform), `${name} ${show(a)}`).toBe(true)
        for (const b of all.slice(i + 1)) expect(apart(a, b), `${name} ${show(b)}`).toBe(true)
      })
      // They are bigger than they were.
      expect(size).toBeGreaterThanOrEqual(stand(M, [left])[0]!.pieces[0]!.u)
      for (const text of Object.values(CARGO).flatMap((c) => Object.values(c))) {
        const b = wordsAt(pen, M, text, [left], false, keepOff(M, left))
        expect(within(b, screen), `${text} ${show(b)}`).toBe(true)
        for (const q of [...keepOff(M, left), M.learn, chevron, M.docket, M.go])
          expect(over(b, q), `${text} ${name} ${show(b)} ${show(q)}`).toBeLessThan(1)
        if (!tiny) for (const q of boards) expect(over(b, q), `${text} ${show(q)}`).toBeLessThan(1)
      }
      // What is dealt out is all there is, the same to each place, and each place is its own.
      const places = dealing(M, round.load)
      expect(places).toHaveLength(round.load.trucks)
      places.forEach((p, i) => {
        expect(p.things).toHaveLength(left)
        const cloth = { x: p.x - p.w / 2, y: p.y - p.h / 2, w: p.w, h: p.h }
        expect(within(cloth, M.yard)).toBe(true)
        for (const q of p.things) expect(within({ x: q.x, y: q.y, w: 0, h: 0 }, cloth)).toBe(true)
        const next = places[i + 1]
        if (next) expect(p.x + p.w / 2).toBeLessThanOrEqual(next.x - next.w / 2 + 0.01)
      })
    }
  })

  it('LD-20: a truck is counted kind by kind, all of it, against its wheels, big enough to count, over the beds and in the yard', () => {
    for (const round of ROUNDS.filter((r) => writes(r.level))) {
      const { each, left } = share(round.load)
      const wheels = WHEELS[round.level]
      const M = measure(window, round)
      const kinds = KINDS.slice(-wheels)
      const digits = String(each).padStart(wheels, '0')
      const lit = kinds.map((kind, i) => {
        const out = countOut(M, each, kind)
        const name = `${show(round.load)} ${kind} ${show(out)}`
        // One it has none of lights only its wheel.
        expect(out?.pieces.length ?? 0, name).toBe(Number(digits[i]))
        if (!out) return 0
        const all = inTruck(M, 0, each).filter((p) => p.kind === kind)
        const { u } = out.pieces[0]!
        expect(u).toBeGreaterThanOrEqual(all[0]!.u - 0.01)
        // However narrow its bed is: a stack is 22 wide at least, a row 5 high and a single crate 8 wide.
        expect(u, name).toBeGreaterThanOrEqual({ block: 2.2, stack: 2.2, row: 5, one: 8 }[kind])
        out.pieces.forEach((p, j) => {
          expect(within(bounds([p]), out.box), name).toBe(true)
          for (const q of out.pieces.slice(j + 1))
            expect(over(bounds([p]), bounds([q])), name).toBeLessThan(0.01)
        })
        // It stays between the crane's posts, over the beds or down to the ground, and Mary's words off it.
        const { scene, post, yard, floor } = M
        const room = { x: scene.x + post, y: yard.y, w: scene.w - post * 2, h: floor - yard.y }
        expect(within(out.box, room), name).toBe(true)
        if (!tiny) expect(over(wordsAt(pen, M, NOT_YET, [left]), out.box), name).toBeLessThan(1)
        // It sets out from where it is on the truck.
        expect(countOut(M, each, kind, 0)!.pieces.map(({ x, y }) => [x, y])).toEqual(
          all.map(({ x, y }) => [x, y]),
        )
        return worth(out.pieces)
      })
      expect(lit.reduce((a, b) => a + b, 0)).toBe(each)
    }
  })

  it('LD-45: a sign has room for its number and what it counts under it, and both can be read', () => {
    for (const round of ROUNDS) {
      const { figure, unit, w, h } = measure(window, round).sign
      expect(unit).toBeGreaterThanOrEqual(13)
      expect('crates'.length * unit * 0.48 + 6).toBeLessThanOrEqual(w)
      // One under the other: a figure is about 0.7 of its size high.
      expect(figure * 0.92 * 0.7 + unit * 0.9 + 3).toBeLessThanOrEqual(h)
      expect(figure).toBeGreaterThanOrEqual(15)
      expect(String(round.load.crates).length * figure * 1.16 * 0.58 + 4).toBeLessThanOrEqual(w)
      expect(h).toBeGreaterThan(figure)
    }
  })

  it('LD-42: every truck’s plate can be read, clear of the crates, the badge and the other plates', () => {
    for (const round of ROUNDS) {
      const { each } = share(round.load)
      const M = measure(window, round)
      // LD-20: a blank, and whatever the player may write there.
      const tried = writes(round.level) ? [0, 10 ** WHEELS[round.level] - 1] : []
      for (const n of new Set([1, 10, each, ...tried])) {
        const text = n ? WRITE.number(n) : ''
        const plates = M.trucks.map((_, i) => plateOn(pen, M, i, text))
        plates.forEach((p, i) => {
          const { cab } = M.trucks[i]!
          const name = `${show(round.load)} ${String(n)} ${show(p)}`
          expect(p.size, name).toBeGreaterThanOrEqual(text.length > 4 && W < 600 ? 9 : 11)
          if (text.length < 4)
            expect(p.w - p.squeeze * text.length * p.size * 0.6, name).toBeGreaterThan(
              round.level > 4 ? 0.3 : 1,
            )
          // Four figures may be drawn in a little, and more only where nine trucks are too many for a small phone.
          else expect(p.squeeze, name).toBeGreaterThan(W < 700 ? 0.7 : 0.9)
          expect(p.w - p.squeeze * text.length * p.size * 0.47, name).toBeGreaterThan(1)
          expect(p.y + p.h, name).toBeLessThanOrEqual(cab.y + cab.h * 0.5 + 0.01)
          expect(over(p, bounds(inTruck(M, i, Math.min(n, each)))), name).toBeLessThan(
            tiny ? 60 : 1,
          )
          for (const q of plates.slice(i + 1)) expect(over(p, q), name).toBe(0)
        })
      }
    }
  })

  it('CW-20, LD-11: everything on the docket stays on its paper, at any moment, and can be read', () => {
    for (const round of ROUNDS) {
      const M = measure(window, round)
      const paper = {
        x: M.docket.x + 8,
        y: M.docket.y + 8,
        w: M.docket.w - 16,
        h: M.docket.h - 16,
      }
      const look = (S: Parameters<typeof docketOf>[2]): void => {
        const { items, frames, size } = docketOf(pen, M, S)
        expect(size).toBeGreaterThanOrEqual(tiny ? 12 : 16)
        for (const p of items)
          expect(
            within({ x: p.x, y: p.y - p.size * 0.42, w: p.w, h: p.size * 0.84 }, paper, 1),
            `${show(round.load)} ${show(p)} ${show(paper)}`,
          ).toBe(true)
        for (const f of frames) expect(within(f, paper, 6), show(f)).toBe(true)
      }
      const { each } = share(round.load)
      let board = newBoard(round)
      look({ board, set: 10 ** board.wheels - 1 })
      // Many small lifts, and then the rest in one.
      for (const n of [10, 1, 1, 10, 1, 1, 0]) {
        const before = board
        board = lift(board, n || Math.min(each - board.each, 9))
        if (board.lifts.length === before.lifts.length) continue
        for (const since of [0, 150, 300, 500, 750, 900, Infinity]) look({ board, before, since })
      }
      while (!finished(board))
        board = lift(board, Math.max(1, Math.floor((board.piles[0]! / round.load.trucks) * 0.9)))
      if (writing(board)) {
        for (const since of [ADD.from + 50, ADD.to, Infinity])
          for (const set of [0, 1, 10 ** board.wheels - 1]) look({ board, since, set })
        board = send(turnTo(board, each))
      }
      for (const end of [
        0,
        SOON.answer + 100,
        END.sum + 200,
        END.answer - 1,
        END.answer + 200,
        9000,
      ])
        look({ board, end })
    }
  })
})

describe.each(Object.entries(WINDOWS))('LD-42: a boat of four digits, %s', (_, window) => {
  const { W, H } = window
  it('any of them is set out with nothing out of its place, in every truck and on the platform', () => {
    let trucks = 1
    const inside = (all: readonly Piece[], w: number, h: number): boolean => {
      const b = bounds(all)
      return b.x > -0.5 && b.y > -0.5 && b.x + b.w < w + 0.5 && b.y + b.h < h + 0.5
    }
    const clear = (all: readonly Piece[]): boolean =>
      all.every((p, i) => {
        const a = bounds([p])
        return all.slice(i + 1).every((q) => apart(a, bounds([q])))
      })
    while (++trucks < 10) {
      const M = measure(window, roundFor(5, { crates: 5000, trucks }))
      const { bed } = M.trucks[0]!
      const most = mostEach({ crates: 5000, trucks })
      for (let n = 1; n <= most; n++) {
        const all = setOut(n, M.stacked!)
        if (worth(all) !== n || !inside(all, bed.w, bed.h))
          expect.fail(`${String(n)} for ${String(trucks)}`)
      }
      for (const n of [999, most, most - (most % 1000) - 1])
        if (n > 0) expect(clear(setOut(n, M.stacked!)), String(n)).toBe(true)
      // A single crate can be counted, wherever nine trucks aren't too many for a small phone.
      if (W >= 412 && H >= 360 && (W >= 700 || H >= 700))
        expect(M.stacked!.u).toBeGreaterThanOrEqual(3.5)
      expect(M.loose).toBe(M.stacked)
    }
    // How big they are on the platform goes by the thousands and the hundreds.
    for (let hundreds = 10; hundreds < 100; hundreds += 3) {
      const crates = hundreds * 100 + 99
      const M = measure(window, roundFor(5, { crates, trucks: 9 }))
      const { stacked, w, h } = M.pile
      const room = { w: w - M.sign.w - M.sign.gap, h }
      for (let n = crates; n > 0; n -= n > 1000 ? 97 : 23) {
        const all = setOut(n, stacked!)
        if (worth(all) !== n || !inside(all, room.w, room.h))
          expect.fail(`${String(n)} of ${String(crates)} ${show(room)}`)
      }
      expect(clear(setOut(crates, stacked!))).toBe(true)
      if (W >= 412 && H >= 360 && (W >= 700 || H >= 700))
        expect(stacked!.u).toBeGreaterThanOrEqual(3.5)
      // To the end a crate stays as big as it was.
      expect(M.pile.loose).toBe(stacked)
    }
  })
})

describe('LD-11: what the docket says', () => {
  const M = measure(WINDOWS['folded, sideways'], FIXED[3])
  /** The lines as they are read, from the top. */
  const read = (S: Parameters<typeof docketOf>[2], all = false): string[] => {
    const { items } = docketOf(pen, M, S)
    const lines = new Map<number, typeof items>()
    for (const p of items) {
      if (!all && p.alpha < 0.3) continue
      const y = Math.round(p.y)
      lines.set(y, [...(lines.get(y) ?? []), p])
    }
    return [...lines]
      .sort(([a], [b]) => a - b)
      .map(([, l]) =>
        [...l]
          .sort((a, b) => a.x - b.x)
          .map((p) => p.text)
          .join(' '),
      )
  }
  const start = newBoard(FIXED[3])
  const one = lift(start, 30)
  const two = lift(one, 4)

  it('the job, and under it the problem to solve now with what is on the wheels', () => {
    expect(read({ board: start })).toEqual(['137 ÷ 4', '137 ÷ 4 each'])
    expect(read({ board: start, set: 30 })).toEqual(['137 ÷ 4', '137 ÷ 4 30 each'])
    expect(docketOf(pen, M, { board: start }).frames).toHaveLength(1)
    expect(read({ board: newBoard(FIXED[1]), set: 10 })).toEqual([
      '52 ÷ 4',
      '40 ÷ 4 10 each',
      '12 ÷ 4 each',
    ])
  })

  it('LD-02: a good lift parts the number in two, and then both are written out', () => {
    const at = (since: number) => read({ board: one, before: start, since })
    expect(at(0)).toEqual(['137 ÷ 4', '137 ÷ 4 30 each'])
    expect(at(SPLIT.hold)).toEqual(['137 ÷ 4', '137', '120 17'])
    expect(at(SPLIT.done)).toEqual(['137 ÷ 4', '120 ÷ 4 = 30', '17 ÷ 4 each'])
    expect(docketOf(pen, M, { board: one }).checks).toHaveLength(1)
    // Where a pile is all gone there is nothing to part.
    const first = newBoard(FIXED[1])
    for (const since of [0, 200, 1000])
      expect(read({ board: lift(first, 10), before: first, since })).toEqual([
        '52 ÷ 4',
        '40 ÷ 4 = 10',
        '12 ÷ 4 each',
      ])
  })

  it('LD-11: at three digits each of them keeps a line of its own, wherever that can be read', () => {
    const round = roundFor(3, { crates: 869, trucks: 7 })
    let board = newBoard(round)
    for (const n of [100, 20, 4]) board = lift(board, n)
    for (const [name, window] of Object.entries(WINDOWS)) {
      const { page, size, lines } = docketOf(pen, measure(window, round), { board, end: 9000 })
      expect(size, name).toBeGreaterThanOrEqual(lines > 4 ? 16 : 12)
      // On the smallest screens four lines are all that can be read.
      if (window.W < 420 && window.H < 600) continue
      expect(
        page.done.map((d) => d.each),
        name,
      ).toEqual([100, 20, 4])
    }
  })

  it('LD-12: at the end the parts are put together, and the job gets its answer', () => {
    const at = (end: number) => read({ board: two, end })
    const done = ['120 ÷ 4 = 30', '16 ÷ 4 = 4']
    expect(at(0)).toEqual(['137 ÷ 4', ...done, '1 left'])
    expect(at(END.answer - 1)).toEqual(['137 ÷ 4', ...done, '30 + 4 = 34'])
    expect(at(1e4)).toEqual(['137 ÷ 4 = 34 R 1', ...done, '30 + 4 = 34'])
    expect(read({ board: two, end: 0, calm: true })).toEqual(at(1e4))
    // After one lift for it all there is nothing to put together.
    expect(read({ board: lift(start, 34), end: 1e4 })).toEqual([
      '137 ÷ 4 = 34 R 1',
      '136 ÷ 4 = 34',
      '1 left',
    ])
  })

  it('LD-20: once no more can go round the answers come down to be added up, with a box for the player’s number', () => {
    const at4 = measure(WINDOWS['folded, sideways'], FIXED[4])
    const items = (S: Parameters<typeof docketOf>[2]) => {
      const D = docketOf(pen, at4, S)
      return { D, text: D.items.filter((p) => p.alpha > 0.3).map((p) => p.text) }
    }
    const start = newBoard(FIXED[4])
    const before = lift(start, 100)
    const full = lift(before, 3)
    // While the last lift is being told it says how that split, and then the sum. Never the answer.
    const early = items({ board: full, before, since: SPLIT.hold })
    expect(early.text).toEqual(expect.arrayContaining(['15', '12', '3']))
    for (let since = 0; since < 1600; since += 40)
      expect(items({ board: full, before, since }).text).not.toContain('103')
    for (const S of [
      { board: full, before, since: ADD.to },
      { board: full },
      { board: full, calm: true },
    ]) {
      const { D, text } = items(S)
      expect(text.slice(-4)).toEqual(['100', '+', '3', '='])
      expect([D.slots.length, D.frames.length]).toEqual([1, 1])
      expect(within(D.slots[0]!, D.frames[0]!, 0)).toBe(true)
    }
    // What the wheels are at stands in the box, in the player's ink, right or not.
    for (const set of [13, 103]) {
      const { D } = items({ board: turnTo(full, set), set })
      const own = D.items.find((p) => p.text === String(set))!
      expect(own.ink).toBe('own')
      expect(own.x).toBeGreaterThan(D.slots[0]!.x)
      expect(own.x + own.w).toBeLessThan(D.slots[0]!.x + D.slots[0]!.w)
    }
    // LD-12: at the end the sum is there already, and the job gets its answer in a second.
    const board = send(turnTo(full, 103))
    expect(SOON.answer).toBe(1000)
    for (const end of [0, SOON.answer - 1]) {
      const { text } = items({ board, end })
      expect(text.slice(-5)).toEqual(['100', '+', '3', '=', '103'])
      expect(text).not.toContain('R 3')
    }
    expect(items({ board, end: SOON.answer + 400 }).text).toContain('R 3')
  })

  it('every equation it ever writes is true, frame by frame, in games of many lifts', () => {
    const check = (lines: string[], { crates, trucks }: Load): void => {
      for (const written of lines) {
        const line = written.replaceAll(',', '')
        const share = /^(\d+) ÷ (\d+) = (\d+)(?: R (\d+))?$/.exec(line)
        if (share) {
          const [n, t, e, r = 0] = share.slice(1).map((v) => Number(v ?? 0))
          expect(t).toBe(trucks)
          expect(e! * trucks + r, line).toBe(n)
          if (r) expect(n).toBe(crates)
        }
        const sum = /^([\d + ]+) = (\d+)$/.exec(line)
        if (sum && !line.includes('÷'))
          expect(sum[1]!.split(' + ').reduce((a, v) => a + Number(v), 0)).toBe(Number(sum[2]))
      }
    }
    for (const [round, each] of [
      [FIXED[3], [10, 10, 10, 2, 2]],
      [FIXED[1], [5, 5, 1, 1, 1]],
      [roundFor(3, { crates: 999, trucks: 9 }), [100, 5, 5, 1]],
      [FIXED[4], [50, 50, 1, 1, 1]],
      [FIXED[5], [100, 100, 10, 10, 1]],
      [roundFor(5, { crates: 9874, trucks: 8 }), [1000, 200, 30, 4]],
    ] as const) {
      let board = newBoard(round)
      for (const n of each) {
        const before = board
        board = lift(board, n)
        for (let since = 0; since < 1100; since += 40)
          check(read({ board, before, since, set: 1 }), round.load)
      }
      expect(finished(board)).toBe(true)
      if (writing(board)) {
        for (let since = 0; since < 1600; since += 40) check(read({ board, since }), round.load)
        board = send(turnTo(board, board.each))
      }
      for (let end = 0; end < 4000; end += 40) check(read({ board, end }), round.load)
    }
  })
})

describe('LD-15: what the leftovers’ scenes show', () => {
  /** Takes whatever is drawn. `fills`: with what. */
  const canvas = () => {
    const fills: string[] = []
    const c = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, {
      get: (o, k: string) =>
        k in o ? o[k] : k === 'measureText' ? (t: string) => ({ width: t.length * 6 }) : () => {},
      set(o, k: string, v: unknown) {
        if (k === 'fillStyle') fills.push(String(v))
        o[k] = v
        return true
      },
    }) as unknown as CanvasRenderingContext2D
    return { c, fills }
  }
  const scene = (load: Load, cargo: (typeof CARGOES)[number]) => ({
    ...{ cargo, signs: WAYS, settled: false, left: share(load).left, load, calm: false, t: 5000 },
    ...{ again: false, play: null, pressed: null, glow: 0 },
  })
  const stub = () => {
    vi.stubGlobal(
      'Path2D',
      class {
        roundRect() {}
        ellipse() {}
      },
    )
  }

  it.each(CARGOES)(
    '%s: never more of them than there were trucks for each crate, and one plate for each of the others',
    (cargo) => {
      stub()
      const thing = vi.spyOn(THING, cargo).mockImplementation(() => undefined)
      for (let trucks = 2; trucks <= 9; trucks++)
        for (let left = 1; left < trucks; left++) {
          const load = { crates: 103 * trucks + left, trucks }
          const { inside, each } = dealt(load)
          const all = inside * left
          for (const { W, H } of [
            { W: 915, H: 412 },
            { W: 1920, H: 1080 },
          ]) {
            const M = measure({ W, H, safe: NONE }, roundFor(4, load))
            for (const way of WAYS)
              for (let t = 0; t <= LEFT.play; t += 41) {
                const { c } = canvas()
                const X = { ...scene(load, cargo), play: { way, t, fits: FITS[cargo] === way } }
                const looks: number[] = []
                thing.mockClear()
                drawLeft(c, M, X, () => undefined)
                drawYard(c, M, X, (i) => {
                  looks.push(i)
                  return ['#000', '#000', '#000']
                })
                // The pictures on the lids have no number.
                const seen = thing.mock.calls.filter((call) => call[4]).length
                const name = `${show(load)} ${way} ${String(t)}`
                expect(seen, name).toBeLessThanOrEqual(all)
                expect(looks.length, name).toBeLessThanOrEqual(trucks)
                // Of the bricks' truck there are two for a moment, as the one becomes the other.
                if (cargo !== 'bricks') expect(new Set(looks).size, name).toBe(looks.length)
                if (t + 41 <= LEFT.play) continue
                if (way === 'share') expect(seen, name).toBe(each * trucks)
                if (way === 'trip' && cargo === 'oranges')
                  expect(seen, name).toBe(Math.min(21, all))
                if (way === 'wait' && cargo === 'oranges')
                  expect(seen, name).toBe(left * Math.min(4, inside))
              }
          }
        }
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
    },
  )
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
  it('LD-40a: it goes up for the notepad, and the docket’s writing stays as big as it was, or nearly', () => {
    const sizeOf = (name: keyof typeof WINDOWS, level: 1 | 2 | 3): number =>
      Math.max(
        ...docketOf(pen, measure(WINDOWS[name], FIXED[level]), {
          board: newBoard(FIXED[level]),
          calm: true,
        }).items.map((it) => it.size),
      )
    // 27, 27 and 25 dp without a notepad.
    expect(sizeOf('folded, sideways', 1)).toBeGreaterThan(26)
    expect(sizeOf('folded, sideways', 2)).toBeGreaterThan(26)
    expect(sizeOf('folded, sideways', 3)).toBeGreaterThan(21)
  })
  it('goes as far as the finger, and no further, and a pull is a short one', () => {
    for (const window of Object.values(WINDOWS)) {
      const M = measure(window, FIXED[1])
      expect([-40, 0, 1000].map((dy) => pulled(M, dy))).toEqual([0, 0, 1])
      expect(pulled(M, 78)).toBeGreaterThan(0.8)
      expect(M.throw).toBeLessThan(M.lever.h * 0.5)
    }
  })
})

describe('the beats', () => {
  it('LD-02, LD-03: a lift frees the wheels in a second at most, and one that runs short is held to be seen', () => {
    for (let trucks = 2; trucks <= 9; trucks++) {
      for (const opens of [false, true]) {
        const good = lifting({ trucks, opens, good: true })
        expect(good.free).toBeGreaterThanOrEqual(740)
        expect(good.free).toBeLessThanOrEqual(1000)
        // The hooks fill, go down together, and the crates are set down, each to be seen.
        expect(good.land! - good.full).toBeGreaterThanOrEqual(300)
        expect(good.total - good.free).toBeGreaterThan(200)
        const bad = lifting({ trucks, opens, good: false })
        expect(bad.back! - bad.jerk!).toBeCloseTo(HANG)
        expect(bad.free).toBeCloseTo(bad.back! + RETURN)
        expect(bad.free).toBeLessThanOrEqual(1800)
      }
    }
  })

  it('LD-02: the number parts before its parts are written out, and all of it takes a second at most', () => {
    expect(SPLIT.done).toBeLessThanOrEqual(1000)
    expect(splitting(0)).toMatchObject({ gone: 0, part: 0, settle: 0, next: 0 })
    expect(splitting(SPLIT.hold)).toMatchObject({ gone: 1, part: 1, settle: 0, next: 0 })
    expect(splitting(SPLIT.done)).toMatchObject({ settle: 1, done: 1, next: 1 })
  })

  it('LD-07: the trucks toot in four notes, one after another, whatever their number, and go after the answer', () => {
    for (let n = 2; n <= 9; n++) {
      const heard = Array.from({ length: n }, (_, i) => notesOf(i, n))
      for (let note = 0; note < 4; note++) expect(heard.some((h) => h.includes(note))).toBe(true)
      expect(heard.every((h) => h.length > 0)).toBe(true)
    }
    expect([0, 1, 2, 3].map((i) => notesOf(i, 4))).toEqual([[0], [1], [2], [3]])
    expect(tooting(0, 0, 4)).toBeNull()
    expect(tooting(END.toot + 150, 0, 4)).toBeCloseTo(0.5)
    expect(END.sum).toBeGreaterThan(SPLIT.done)
    expect(rolling(END.answer + 1000, 0)).toBe(0)
    expect(rolling(1e6, 8)).toBe(1)
  })

  it('LD-12, LD-20: from level 4 the end is as long after its answer as ever, and a truck is counted over and over', () => {
    expect(SOON.roll - SOON.answer).toBe(END.roll - END.answer)
    expect(rolling(SOON.roll + 200, 0, false, SOON)).toBeGreaterThan(0)
    expect(rolling(SOON.roll + 200, 0)).toBe(0)
    const all = COUNT.kind * 3 + COUNT.rest
    for (const from of [0, all, all * 5]) {
      expect([0, 1, 2].map((i) => counting(from + i * COUNT.kind + 100, 3))).toEqual([0, 1, 2])
      expect(counting(from + COUNT.kind * 3 + 100, 3)).toBeNull()
    }
    expect(counting(-1, 3)).toBeNull()
    // LD-15: from a press to where the signs work again.
    expect(LEFT.play + LEFT.back).toBeLessThanOrEqual(2500)
  })

  it('LD-22, LD-23: a glow comes and goes, and a jump ends on the ground', () => {
    expect([-1, 0, PULSE.long, PULSE.every].map(pulsing).map(Math.round)).toEqual([0, 0, 0, 0])
    expect(pulsing(PULSE.long / 2)).toBeCloseTo(1)
    expect([0, 1e4].map(jumping)).toEqual([0, 0])
    expect(jumping(360)).toBeCloseTo(1)
    expect([-1, 1e6].map(bumped)).toEqual([0, 0])
  })
})
