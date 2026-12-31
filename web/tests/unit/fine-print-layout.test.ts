// specs/stalls/w09-fine-print.md §6: nothing in Fine Print is over anything else, off its card, or too small for a finger or an eye.
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  answerOf,
  goalText,
  judge,
  outcomeOf,
  partsOf,
  waysOf,
} from '../../src/stalls/fine-print/bill.ts'
import { lotsOf, planOf, streetOf, type Plan } from '../../src/stalls/fine-print/plan.ts'
import { ROUNDS, type Bill, type ExtraId } from '../../src/stalls/fine-print/rounds.ts'
import { sheetOf } from '../../src/stalls/fine-print/sheet.ts'
import { FINE_PRINT } from '../../src/stalls/fine-print/view.ts'
import { NAME } from '../../src/stalls/fine-print/words.ts'
import { LEVELS } from '../../src/stalls/shop/climb.ts'
import type { Kind, Rect } from '../../src/stalls/shop/kind.ts'
import { LABEL, openShop, shapeOf } from '../../src/stalls/shop/shop.ts'
import { fit } from '../../src/stalls/shop/split.ts'
import type { Round } from '../../src/stalls/shop/state.ts'
import type { Edges, View } from '../../src/town-games/stage.ts'
import { ALL, NONE, NOTCHED, type Size } from '../culture-stand.ts'
import { faults, nothingTouches, seen } from '../hollow-rules.ts'
import { kept, open, run, setUpHollow, tidy, wideOf, type Stand } from '../shop-stand.ts'

/** The words are as wide as in the game. */
const putBack = await vi.hoisted(async () => (await import('../shop-stand.ts')).letters())
beforeAll(putBack)
beforeEach(setUpHollow)
afterEach(tidy)

const cross = (g: Stand, b: Bill, off: readonly ExtraId[]): void => {
  for (const p of off) g.press(NAME.button(b, p, []))
}
const stand = (b: Bill, window: Size): Stand =>
  open(
    { open: (box, host) => openShop(box, host, FINE_PRINT as unknown as Kind<Round>) },
    { window, calm: true, kept: kept(b.level, b.id) },
  )
nothingTouches(FINE_PRINT, {
  // Every way a bill can be built is looked at further down.
  rounds: 1,
  right: (g, b) => {
    cross(g, b, answerOf(b))
  },
  miss: (g, b, which) => {
    const ways = waysOf(b).filter((w) => judge(b, w) !== 'right')
    cross(g, b, ways[which % ways.length] ?? [])
  },
})

function viewOf([w, h]: Size, safe: Edges): View {
  const [W, H] = fit(w, h, safe)
  const dp = W / (w - safe.left - safe.right)
  return {
    left: -safe.left * dp,
    top: -safe.top * dp,
    right: W + safe.right * dp,
    bottom: H + safe.bottom * dp,
    dp,
    tall: h > w,
    safe,
  }
}
const inside = (a: Rect, b: Rect, by = 0.5): boolean =>
  a.x >= b.x - by && a.y >= b.y - by && a.x + a.w <= b.x + b.w + by && a.y + a.h <= b.y + b.h + by
const apart = (a: Rect, b: Rect, by = 0): boolean =>
  a.x + a.w <= b.x + 0.5 - by ||
  b.x + b.w <= a.x + 0.5 - by ||
  a.y + a.h <= b.y + 0.5 - by ||
  b.y + b.h <= a.y + 0.5 - by

/** Of each level, its first round, and one of every way it can be built: how many windows or years, what its extras are, and how long its prices are. */
const BILLS: readonly Bill[] = LEVELS.flatMap((level) => {
  const kinds = new Map<string, Bill>()
  for (const b of ROUNDS.pool(level)) {
    const key = b.sum
      .map((t) =>
        t.kind === 'each'
          ? `${String(t.times)}${t.parts.map((p) => p.label).join()}`
          : t.kind === 'grows'
            ? String(t.part.price).length + String(t.years)
            : t.part.id,
      )
      .join(' ')
    if (!kinds.has(key + (b.whole?.id ?? ''))) kinds.set(key + (b.whole?.id ?? ''), b)
  }
  return [...kinds.values()]
})
const WINDOWS: readonly (readonly [Size, Edges])[] = [
  ...ALL.map((w) => [w, NONE] as const),
  ...NOTCHED,
]

describe('where everything is (FP-40)', () => {
  const each = (check: (p: Plan, b: Bill, bad: (s: string) => void) => void): string[] => {
    const out = new Set<string>()
    for (const [size, safe] of WINDOWS) {
      const p = planOf(viewOf(size, safe), shapeOf(...size))
      for (const b of BILLS)
        check(p, b, (s) => out.add(`${size.join('x')} level ${String(b.level)}: ${s}`))
    }
    return [...out]
  }
  it('has as many kinds of round as there are to look at', () => {
    expect(BILLS.length).toBeGreaterThan(20)
  })
  it('has every tag and every window in the scene, and none over another', () => {
    expect(
      each((p, b, bad) => {
        const s = streetOf(p, b)
        const things: [string, Rect][] = [
          ...s.tags.map((t): [string, Rect] => [`${t.label} ${String(t.at)}`, t.box]),
          ...s.panes.map((q): [string, Rect] => [`${q.kin} ${String(q.at)}`, q.box]),
        ]
        things.forEach(([name, r], i) => {
          if (!inside(r, p.scene)) bad(`${name} is off the scene`)
          for (const [other, q] of things.slice(i + 1))
            if (!apart(r, q)) bad(`${name} over ${other}`)
        })
        // FP-04: what stays looks like nothing to press, and stands in the scene all the same.
        if (!s.tags.some((t) => t.part === 'glass and labor')) bad('no glass and labor')
        // The strip comes up over none of them.
        for (const t of s.tags) if (!apart(t.box, p.strip)) bad(`the strip over ${t.label}`)
        for (const t of s.tags) if (t.size < 12) bad(`${t.label} is too small`)
        for (const q of s.panes) if (Math.min(q.box.w, q.box.h) < 10) bad(`a ${q.kin} is too small`)
        if (s.neighbor) {
          const { x, y, k } = s.neighbor
          const who = { x: x - 18 * k, y: y - 112 * k, w: 36 * k, h: 112 * k }
          if (!inside(who, { ...p.scene, h: p.scene.h })) bad('the neighbor is off the scene')
          for (const t of s.tags) if (!apart(who, t.box, 2)) bad(`${t.label} over the neighbor`)
        }
      }),
    ).toEqual([])
  })
  it('names every tag, but where the scene is too small for that', () => {
    for (const [size, safe] of WINDOWS) {
      const p = planOf(viewOf(size, safe), shapeOf(...size))
      if (p.scene.w < 370 || p.scene.h < 290) continue
      // FP-43: nor where five windows of a low and narrow scene would need room for "double pane".
      const crowded = (b: Bill): boolean =>
        p.scene.h < 330 &&
        p.scene.w < 500 &&
        b.sum.some(
          (t) =>
            t.kind === 'each' &&
            (t.times === 5 || (b.level === 2 && t.times === 3)) &&
            t.parts.some((q) => q.label === 'double pane'),
        )
      for (const b of BILLS.filter((x) => !crowded(x)))
        expect(
          streetOf(p, b).tags.some((t) => t.bare),
          `${size.join('x')} ${b.id}`,
        ).toBe(false)
    }
  })
  it('has the whole bill on its paper, and every part big enough for a finger (FP-03)', () => {
    expect(
      each((p, b, bad) => {
        const s = sheetOf(p, b)
        // On the lowest phones two lines are a little nearer to each other (CR-57 has 44 there).
        const high = p.whole.h < 330 && p.whole.w < 600 ? 43.9 : 47.9
        expect(s.chips.map((c) => c.part).sort()).toEqual([...partsOf(b)].sort())
        for (const { x, y, w } of s.set)
          if (!inside({ x, y: y - s.size / 2, w, h: s.size }, p.paper))
            bad('a number off the paper')
        const end = { x: s.end.x, y: s.end.y - s.end.size * 0.67, w: 10, h: s.end.size * 1.34 }
        if (!inside(end, p.paper)) bad('the goal off the paper')
        // HS-03: what a miss came to, with what is needed beside it.
        if (s.end.x + s.end.most > s.end.right) bad('no room for what is needed')
        s.chips.forEach((c, i) => {
          if (c.take.w < 47.9 || c.take.h < high)
            bad(`${c.part} takes only ${c.take.w.toFixed(0)} by ${c.take.h.toFixed(0)}`)
          for (const o of s.chips.slice(i + 1))
            if (!apart(c.take, o.take)) bad(`${c.part} takes some of ${o.part}`)
        })
      }),
    ).toEqual([])
  }, 60_000)
  it('has room for "goal" and "you need" beside level 3’s goal, and for what a miss came to, in every window (TS-58)', () => {
    const bad: string[] = []
    // What each miss comes to is the same in every window, and so is how wide it is at a size of 1.
    const bills = ROUNDS.pool(3).map((b) => ({
      b,
      came: Math.max(...waysOf(b).map((o) => wideOf(outcomeOf(b, o).came, 1))),
    }))
    const need = wideOf('you need', 1)
    for (const [size, safe] of WINDOWS) {
      const p = planOf(viewOf(size, safe), shapeOf(...size))
      for (const { b, came } of bills) {
        const { end } = sheetOf(p, b)
        if (end.size < 12) bad.push(`${size.join('x')} ${b.id}: only ${String(end.size)}`)
        const right = end.x + need * Math.min(15, end.size) + 5 + (came + 0.8) * end.size
        if (right > p.paper.x + p.paper.w - 4) bad.push(`${size.join('x')} ${b.id}: no room`)
      }
    }
    expect(bad).toEqual([])
  }, 60_000)
  it('has room for what a miss came to with what is needed beside it, where they are in thousands (HS-03)', () => {
    const long = LEVELS.flatMap((level) => {
      const of = ROUNDS.pool(level).filter((b) => b.ask.kind === 'total' && b.ask.to >= 1000)
      return [of[0], of.at(-1)].filter((b) => b !== undefined)
    })
    expect(long.length).toBeGreaterThan(2)
    const bad: string[] = []
    for (const [size, safe] of WINDOWS) {
      const p = planOf(viewOf(size, safe), shapeOf(...size))
      for (const b of long) {
        const { end } = sheetOf(p, b)
        if (end.x + end.most > end.right) bad.push(`${size.join('x')} ${b.id}`)
        if (end.size < 14 && b.level !== 3) bad.push(`${size.join('x')} ${b.id} is too small`)
      }
    }
    expect(bad).toEqual([])
    // As it is drawn, where "you need 1,222" once went over the edge.
    const b = long.find((x) => x.level === 1)
    if (!b) throw new Error('no such bill')
    const g = stand(b, [667, 375])
    cross(g, b, waysOf(b).find((w) => judge(b, w) !== 'right') ?? [])
    g.press(LABEL.submit)
    run(9)
    expect(seen(g, 'art').map((s) => s.words)).toContain('you need')
    expect(faults(g, [667, 375], NONE)).toEqual([])
    g.game.stop()
  })
  it('has a year on each page of level 5’s calendar that can be read, three of them too', () => {
    const b = ROUNDS.pool(5).find((x) => x.sum.some((t) => t.kind === 'grows' && t.years === 3))
    if (!b) throw new Error('no three years')
    for (const window of [
      [480, 480],
      [568, 320],
    ] as const) {
      const g = stand(b, window)
      expect(faults(g, window, NONE)).toEqual([])
      g.game.stop()
    }
  })
  it('says "goal" and "you need" beside level 3’s goal in the window that was too narrow for them (TS-58)', () => {
    const longest = ROUNDS.pool(3).reduce((a, b) =>
      goalText(b).length > goalText(a).length ? b : a,
    )
    const g = stand(longest, [568, 320])
    const words = () => seen(g, 'art').map((s) => s.words)
    expect(words()).toContain('goal')
    cross(g, longest, waysOf(longest).find((w) => judge(longest, w) !== 'right') ?? [])
    g.press(LABEL.submit)
    run(9)
    expect(words()).toContain('you need')
    expect(words()).toContain(goalText(longest))
    g.game.stop()
  })
  it('says "goal" on the strip’s flag, over the bar and clear of every word (§3)', () => {
    for (const [w, h] of [...ALL, [844, 390] as const])
      for (const level of [1, 5] as const) {
        const b = ROUNDS.pool(level)[0]
        if (!b) throw new Error('no bill')
        for (const way of waysOf(b)) {
          const g = stand(b, [w, h])
          cross(g, b, way)
          g.press(LABEL.submit)
          run(9)
          const { dp, left, top } = viewOf([w, h], NONE)
          const { strip } = planOf(viewOf([w, h], NONE), shapeOf(w, h))
          const all = seen(g, 'art')
          const flags = all.filter((s) => s.words === 'goal' && s.size > 12.9)
          expect(flags).toHaveLength(1)
          for (const s of flags) {
            const [x, y, sw, sh] = s.spot
            const on = { x: x * dp + left, y: y * dp + top, w: sw * dp, h: sh * dp }
            expect(inside(on, strip), `${String(w)}x${String(h)} ${way.join()}`).toBe(true)
            expect(on.y + on.h).toBeLessThan(strip.y + 17)
          }
          g.game.stop()
        }
      }
  }, 60_000)
  it.each(WINDOWS)(
    'has the longer name of what is on everything in the scene, whatever the paper has room for (FP-23): %j, %j',
    (size, safe) => {
      const p = planOf(viewOf(size, safe), shapeOf(...size))
      for (const b of BILLS.filter((x) => x.whole)) {
        const [tag] = streetOf(p, b).tags.filter((t) => t.place === 'whole')
        expect([tag?.label, tag?.bare]).toEqual([`${b.whole?.id ?? ''}, on everything`, false])
        const [name] = sheetOf(p, b).set.map((s) => s.name.join(' '))
        expect([b.whole?.id, `${b.whole?.id ?? ''}, on everything`]).toContain(name)
      }
    },
    60_000,
  )
  it('has level 3’s three houses in the scene, side by side (FP-22)', () => {
    for (const [size, safe] of WINDOWS) {
      const p = planOf(viewOf(size, safe), shapeOf(...size))
      const lots = lotsOf(p, [2, 5, 9])
      expect(lots.map((l) => l.panes.length)).toEqual([2, 5, 9])
      lots.forEach((l, i) => {
        const all = { ...l.wall, y: l.wall.y - l.roof, h: l.wall.h + l.roof }
        expect(inside(all, p.scene), size.join('x')).toBe(true)
        for (const q of l.panes) expect(inside(q, l.wall)).toBe(true)
        const next = lots[i + 1]
        if (next) expect(apart(l.wall, next.wall)).toBe(true)
        expect(l.less + 12).toBeLessThan(p.scene.y + p.scene.h)
      })
    }
  })
})
