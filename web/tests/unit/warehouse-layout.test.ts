// specs/stalls/w04-warehouse-floor.md WF-40, WF-41; specs/counter-wheels.md CW-08; GF-31. Sizes in dp.
import { describe, expect, it } from 'vitest'
import {
  cut,
  FIXED,
  LEVELS,
  newBoard,
  partsOf,
  POOL,
  roundFor,
  WHEELS,
  type Bay,
  type Level,
  type Lines,
  type Side,
} from '../../src/stalls/warehouse-floor/logic/index.ts'
import { due } from '../../src/stalls/shared/beats.js'
import {
  counting,
  laying,
  rowsRest,
  rowsShown,
  SHOW,
  spareShown,
} from '../../src/stalls/warehouse-floor/view/beats.js'
import {
  beside,
  besides,
  HIDES,
  inside,
  lineEnd,
  lineTools,
  measure,
  partAt,
  partBox,
  partWriting,
  rails,
  standClear,
  stringTag,
  totalsOf,
  touchBox,
  type Box,
} from '../../src/stalls/warehouse-floor/view/layout.js'

const NONE = { top: 0, right: 0, bottom: 0, left: 0 }
const WINDOWS = {
  'folded, sideways': { W: 927, H: 411, safe: NONE },
  'folded, sideways, with insets': { W: 927, H: 411, safe: { ...NONE, left: 32, bottom: 20 } },
  'folded, upright': { W: 411, H: 927, safe: NONE },
  'folded, upright, with insets': { W: 411, H: 927, safe: { ...NONE, top: 40, bottom: 20 } },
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
/** The smallest, the largest and the fixed bays of each level, and the longest and the thinnest. */
const BAYS: readonly (readonly [Level, Bay])[] = LEVELS.flatMap((level) => {
  const pool = [...POOL[level]]
  const by = (f: (b: Bay) => number): Bay => pool.toSorted((a, b) => f(a) - f(b))[0]!
  return [
    FIXED[level].bay,
    by((b) => b.across * b.down),
    by((b) => -b.across * b.down),
    by((b) => -b.across / b.down),
    by((b) => b.across / b.down),
  ].map((b) => [level, b] as const)
})
/** About as wide as the faces are. */
const width = (text: string, size: number, own: boolean): number =>
  text.length * size * (own ? 0.52 : 0.56)
const linesFor = ({ across, down }: Bay): Lines[] => [
  { across: [], down: [] },
  { across: [across > 20 ? 20 : 10], down: down > 10 ? [10] : [] },
  { across: [1, across - 1], down: [1, down - 1] },
  { across: [across - 2, across - 1], down: [Math.floor(down / 2)] },
]

/** Every bay there is, and every kind of cut: none, one and two lines each way, in the middle and close to an edge. */
const EVERY = LEVELS.flatMap((level) =>
  [FIXED[level].bay, ...POOL[level]].map((bay) => [level, bay] as const),
)
const cutsFor = ({ across, down }: Bay): Lines[] => {
  const ten = across > 20 ? across - (across % 10) : 10
  return [
    [[], []],
    [[ten], []],
    [[], [down - 1]],
    [[ten], [down > 10 ? 10 : 1]],
    [
      [1, across - 1],
      [1, down - 1],
    ],
    [
      [across - 2, across - 1],
      [down - 2, down - 1],
    ],
  ].map(([a, d]) => ({ across: a!, down: d! }))
}

describe.each(Object.entries(WINDOWS))("Warehouse Floor's layout, %s", (_, window) => {
  const { W, H, safe } = window
  const whole = ({ x, y, w, h }: Box): boolean =>
    x >= safe.left - 0.01 &&
    y >= safe.top - 0.01 &&
    x + w <= W - safe.right + 0.01 &&
    y + h <= H - safe.bottom + 0.01
  const show = (b: object): string => JSON.stringify(b)

  it('the bay, the docket, the wheels and the buttons are whole, apart and big enough, in every round', () => {
    for (const [level, bay] of BAYS)
      for (const after of [false, true]) {
        const M = measure(window, bay, WHEELS[level], after)
        const chevron = { x: safe.left + 4, y: safe.top + 4, w: 50, h: 50 }
        const menu = { x: W - safe.right - M.menuRight - 50, y: safe.top + 4, w: 50, h: 50 }
        const all = [M.frame, M.docket, M.counter, M.go, M.learn, chevron, menu]
        if (after) all.push(M.again)
        for (const b of all) expect(whole(b), show(b)).toBe(true)
        all.forEach((a, i) => {
          for (const b of all.slice(i + 1)) expect(apart(a, b), `${show(a)} ${show(b)}`).toBe(true)
        })
        for (const b of [M.go, M.learn, ...(after ? [M.again] : [])])
          expect(Math.min(b.w, b.h), show(b)).toBeGreaterThanOrEqual(48)
        expect(M.go.w).toBeGreaterThanOrEqual(96) // EQ-18
        expect(M.go.h).toBeGreaterThanOrEqual(56)
        expect(M.docket.h).toBeGreaterThanOrEqual(84)
        expect(M.docket.w).toBeGreaterThanOrEqual(190)
      }
  })

  it('CW-08: a wheel is at least 56 by 96, 6 apart, and inside its counter', () => {
    for (const wheels of [2, 3]) {
      const { counter } = measure(window, FIXED[3].bay, wheels)
      counter.wheels.forEach((b, i) => {
        expect(b.w).toBeGreaterThanOrEqual(56)
        expect(b.h).toBeGreaterThanOrEqual(96)
        expect(b.y).toBeGreaterThanOrEqual(counter.y)
        expect(b.y + b.h).toBeLessThanOrEqual(counter.y + counter.h)
        const next = counter.wheels[i + 1]
        if (next) expect(next.x - b.x - b.w).toBeGreaterThanOrEqual(6)
      })
    }
  })

  it('Shakuntala, the tiles left over and the tags are on the floor, clear of the bay', () => {
    for (const [level, bay] of BAYS) {
      const M = measure(window, bay, WHEELS[level])
      const her = {
        x: M.who.x - 30 * M.whoScale,
        y: M.who.y - 118 * M.whoScale,
        w: 60 * M.whoScale,
        h: 118 * M.whoScale,
      }
      for (const b of [her, M.spare, ...(M.store ? [M.store] : [])]) {
        expect(whole(b), `${show(bay)} ${show(b)}`).toBe(true)
        expect(apart(b, M.frame), `${show(bay)} ${show(b)} ${show(M.frame)}`).toBe(true)
        expect(apart(b, M.desk), `${show(bay)} ${show(b)}`).toBe(true)
      }
      expect(Math.min(M.spare.w, M.spare.h)).toBeGreaterThanOrEqual(56)
    }
  })

  /** What goes wrong, bay by bay: every bay is looked at, so one `expect` holds for all of them. */
  const faults = (look: (check: (ok: boolean, what: string) => void) => void): string[] => {
    const bad: string[] = []
    look((ok, what) => {
      if (!ok && bad.length < 9) bad.push(what)
    })
    return bad
  }
  const chevron = { x: safe.left + 4, y: safe.top + 4, w: 50, h: 50 }
  const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.01

  it('WF-01: the whole width and the whole depth are always on their tags, each on a line as long as its side, clear of all else', () => {
    const bad = faults((check) => {
      for (const [level, bay] of EVERY)
        for (const after of [false, true]) {
          const M = measure(window, bay, WHEELS[level], after)
          const totals = totalsOf(M)
          const [across, down] = [totals[0]!, totals[1]!]
          const where = `${show(bay)} ${show(totals)} ${show(M.bay)}`
          const middle = ({ x, y, w, h }: Box) => ({ x: x + w / 2, y: y + h / 2 })
          check(totals.length === 2 && across.n === bay.across && down.n === bay.down, where)
          check(near(across.line.x0, M.bay.x) && near(across.line.x1, M.bay.x + M.bay.w), where)
          check(near(down.line.y0, M.bay.y) && near(down.line.y1, M.bay.y + M.bay.h), where)
          check(across.line.y0 === across.line.y1 && down.line.x0 === down.line.x1, where)
          check(near(middle(across.box).x, middle(M.bay).x), `middle ${where}`)
          check(near(middle(down.box).y, middle(M.bay).y), `middle ${where}`)
          check(near(middle(across.box).y, across.line.y0), `on its line ${where}`)
          check(near(middle(down.box).x, down.line.x0), `on its line ${where}`)
          const k = M.whoScale
          const others = {
            frame: M.frame,
            docket: M.docket,
            desk: M.desk,
            learn: M.learn,
            chevron,
            menu: { x: W - safe.right - M.menuRight - 50, y: safe.top + 4, w: 50, h: 50 },
            her: { x: M.who.x - 30 * k, y: M.who.y - 118 * k, w: 60 * k, h: 118 * k },
            spare: M.spare,
            store: M.store,
          }
          for (const { box } of totals) {
            check(whole(box), `whole ${where}`)
            for (const [name, b] of Object.entries(others))
              if (b) check(apart(box, b), `${name} ${show(b)} ${where}`)
          }
          check(apart(across.box, down.box), where)
          if (after) continue
          // Whatever the cuts, what is written in the bay or beside it is smaller, and off them.
          for (const lines of cutsFor(bay)) {
            const parts = partsOf(bay, lines)
            const put = parts.map((p) => partWriting(M, p, '', width))
            check(
              put.every((p) => p.label < across.box.h / 1.36 - 2),
              `bigger ${where}`,
            )
            const small = parts.filter((_, i) => put[i]!.how === 'tag')
            for (const t of beside(M, small))
              for (const { box } of totals)
                check(apart(t, box), `${show(lines)} ${show(t)} ${where}`)
          }
        }
    })
    expect(bad).toEqual([])
  })

  it('WF-01: after the result Shakuntala stands where both can be read past her', () => {
    const bad = faults((check) => {
      for (const [level, bay] of EVERY) {
        const M = measure(window, bay, WHEELS[level], true)
        const { x, y, w, h } = M.bay
        const k = M.whoScale
        for (const across of [0, 0.25, 0.5, 0.62, 0.75, 1])
          for (const down of [0, 0.5, 0.86, 1]) {
            const spot = {
              x: Math.min(
                Math.max(x + w * across, safe.left + 34 * k),
                M.scene.x + M.scene.w - 34 * k,
              ),
              y: y + h * down,
            }
            const at = standClear(M, spot)
            // less a dot at her feet, which is worth no step aside
            const her = { x: at.x - 30 * k, y: at.y - 118 * k, w: 60 * k, h: 118 * k - 1 }
            const where = `${show(bay)} ${show(spot)} ${show(her)}`
            check(
              at.y === spot.y && her.x >= safe.left && her.x + her.w <= M.scene.x + M.scene.w,
              where,
            )
            for (const { box } of totalsOf(M)) check(apart(her, box), `${show(box)} ${where}`)
          }
      }
    })
    expect(bad).toEqual([])
  })

  it('WF-02: the numbers on a string are the lengths it makes, whole, and off the finger and the totals', () => {
    const bad = faults((check) => {
      for (const [level, bay] of EVERY.filter(([l]) => l > 1)) {
        const M = measure(window, bay, WHEELS[level])
        const totals = totalsOf(M).map((t) => t.box)
        for (const side of ['across', 'down'] as Side[]) {
          const across = side === 'across'
          const [from, long] = across ? [M.bay.y, M.bay.h] : [M.bay.x, M.bay.w]
          const last = bay[side] - 1
          const ats = [1, 2, 3, 9, 10, Math.floor(last / 2), last - 1, last]
          for (const at of new Set(ats.filter((n) => n >= 1 && n <= last)))
            for (const finger of [null, 0, 0.1, 0.3, 0.5, 0.8, 1])
              // alone, and with another line the same way
              for (const run of [
                [at, bay[side] - at],
                [Math.min(at, 9), 1],
              ] as const) {
                const along = finger === null ? null : from + finger * long
                const { box, halves, place, size } = stringTag(M, side, at, run, along)
                const where = `${show(bay)} ${side} ${String(at)} ${place} ${String(along)} ${show(box)} ${show(M.bay)}`
                check(halves[0]!.n === run[0] && halves[1]!.n === run[1], `n ${where}`)
                check(size >= 16, `size ${where}`)
                check(
                  halves.every((h) => whole(h) && width(String(h.n), size, false) < h.w),
                  `whole ${where}`,
                )
                check(apart(halves[0]!, halves[1]!), `halves ${where}`)
                for (const b of [...totals, M.learn, M.desk, chevron])
                  check(apart(box, b), `${show(b)} ${where}`)
                // on the string, wherever it is
                const [a, b] = across ? [box.x, box.w] : [box.y, box.h]
                const string = across ? M.bay.x + at * M.U : M.bay.y + at * M.U
                check(string > a - 0.01 && string < a + b + 0.01, `string ${where}`)
                const [start, own] = across ? [box.y, box.h] : [box.x, box.w]
                if (along !== null)
                  check(Math.max(start - along, along - start - own) >= 24, `finger ${where}`)
                if (place === 'out') check(apart(box, M.frame), `out ${where}`)
                else check(start >= from && start + own <= from + long, `in ${where}`)
              }
        }
      }
    })
    expect(bad).toEqual([])
  })

  it('WF-41: every part can be tapped over 48 dp, and is written in or has a tag of its own', () => {
    for (const [level, bay] of BAYS) {
      const M = measure(window, bay, WHEELS[level])
      for (const lines of linesFor(bay)) {
        const parts = partsOf(bay, lines)
        parts.forEach((part, i) => {
          const b = partBox(M, part)
          const t = touchBox(b)
          expect(Math.min(t.w, t.h)).toBeGreaterThanOrEqual(48 - 0.01)
          expect(partAt(M, parts, { x: b.x + b.w / 2, y: b.y + b.h / 2 })).toBe(i)
          const put = partWriting(M, part, '888', width)
          expect(put.size).toBeGreaterThanOrEqual(13)
          expect(put.label).toBeGreaterThanOrEqual(12)
        })
        const small = parts.filter((p) => partWriting(M, p, '888', width).how === 'tag')
        const tags = beside(M, small)
        expect(tags).toHaveLength(small.length)
        tags.forEach((a, i) => {
          expect(whole(a), show(a)).toBe(true)
          for (const b of tags.slice(i + 1)) expect(apart(a, b), `${show(a)} ${show(b)}`).toBe(true)
        })
      }
    }
  })

  it('WF-05: the frame, a line’s end and its three buttons are each a finger’s size and in reach', () => {
    for (const [level, bay] of BAYS.filter(([l]) => l > 1)) {
      const M = measure(window, bay, WHEELS[level])
      for (const b of rails(M).filter((_, i) => i === 0 || i === 2)) {
        const across = b.side === 'across'
        expect(across ? b.h : b.w, `${show(bay)} ${show(b)}`).toBeGreaterThanOrEqual(48 - 0.01)
      }
      for (const side of ['across', 'down'] as Side[])
        for (const at of [1, Math.floor(bay[side] / 2), bay[side] - 1]) {
          expect(whole(lineEnd(M, side, at))).toBe(true)
          const tools = lineTools(M, side, at)
          expect(tools.map((b) => b.act)).toEqual(['less', 'more', 'wipe'])
          tools.forEach((b, i) => {
            expect(whole(b), show(b)).toBe(true)
            expect(Math.min(b.w, b.h)).toBeGreaterThanOrEqual(48)
            expect(apart(b, M.desk)).toBe(true)
            const next = tools[i + 1]
            if (next) expect(apart(b, next)).toBe(true)
          })
        }
    }
  })
})

describe('WF-40: the three shapes', () => {
  it('has the bench under the bay, or the docket, wheels and Submit in one column at the right', () => {
    const sideways = measure(WINDOWS['folded, sideways'], FIXED[3].bay, 3)
    expect(sideways.wide).toBe(true)
    for (const b of [sideways.docket, sideways.counter, sideways.go])
      expect(b.x).toBeGreaterThan(sideways.frame.x + sideways.frame.w)
    expect(sideways.docket.y).toBeLessThan(sideways.counter.y)
    expect(sideways.counter.y).toBeLessThan(sideways.go.y)
    const open = measure(WINDOWS['unfolded, upright'], FIXED[3].bay, 3)
    expect([open.docket.x < open.counter.x, open.counter.x < open.go.x]).toEqual([true, true])
    const upright = measure(WINDOWS['folded, upright'], FIXED[3].bay, 3)
    expect(upright.counter.y).toBeGreaterThan(upright.docket.y + upright.docket.h)
    expect(upright.counter.y).toBeGreaterThan(upright.go.y + upright.go.h)
  })

  it('a tap between two small parts means the nearer one', () => {
    const M = measure(WINDOWS['folded, sideways'], FIXED[3].bay, 3)
    const board = cut(cut(newBoard(roundFor(3, FIXED[3].bay)), 'across', 22), 'across', 21)
    const last = partBox(M, board.parts[2]!)
    expect(partAt(M, board.parts, { x: last.x + last.w + 8, y: last.y + 60 })).toBe(2)
    // A thin part takes a little of a big one beside it (WF-41).
    const [big, thin] = [board.parts[0]!, board.parts[1]!].map((p) => partBox(M, p))
    expect(partAt(M, board.parts, { x: thin!.x - 8, y: thin!.y + 60 })).toBe(1)
    expect(partAt(M, board.parts, { x: big!.x + big!.w - 12, y: big!.y + 60 })).toBe(0)
    expect(inside({ x: last.x + 1, y: last.y + 1 }, last)).toBe(true)
  })
})

describe('WF-02: the numbers on a string under a finger', () => {
  const M = measure(WINDOWS['folded, sideways'], FIXED[3].bay, 3)
  it('are at the top while the finger is below, at the bottom while it is near, and don’t flicker between', () => {
    const at = (finger: number | null, was: 'near' | 'far' | null = null) =>
      stringTag(M, 'across', 20, [20, 3], finger, was).place
    const { y, h } = M.bay
    expect([at(null), at(y), at(y + h / 2), at(y + h)]).toEqual(['near', 'far', 'near', 'near'])
    const edge = y + 4 + 26 + HIDES
    expect([at(edge + 1), at(edge + 1, 'near'), at(edge + 1, 'far')]).toEqual([
      'near',
      'near',
      'far',
    ])
    expect(at(edge - 1, 'near')).toBe('far')
  })

  it('stop at the bay’s edge, where a stretch is narrower than its number', () => {
    const { x, w } = M.bay
    const { box, halves } = stringTag(M, 'across', 22, [22, 1])
    expect(box.x + box.w).toBeCloseTo(x + w - 1)
    expect(halves[1]!.w).toBeGreaterThan(M.U)
    expect(stringTag(M, 'across', 1, [1, 22]).box.x).toBeCloseTo(x + 1)
  })

  it('leave what a part has written the room beside them', () => {
    const part = { x: 100, y: 100, w: 200, h: 80 }
    expect(besides(part, { x: 0, y: 0, w: 50, h: 50 })).toEqual(part)
    expect(besides(part, { x: 280, y: 90, w: 60, h: 40 })).toEqual({ ...part, w: 180 })
    expect(besides(part, { x: 100, y: 100, w: 200, h: 30 })).toEqual({ ...part, y: 130, h: 50 })
  })
})

describe('the beats after Submit', () => {
  it('WF-10: about half a second a part, and never more than 3 seconds', () => {
    expect(laying([2, 3, 8, 12]).total).toBeCloseTo(2170)
    for (let n = 1; n <= 9; n++) {
      const beat = laying(Array.from({ length: n }, () => 40))
      expect(beat.total).toBeLessThanOrEqual(3000)
      expect(beat.down(beat.total)).toBe(n)
      expect(beat.down(0)).toBe(0)
      for (let i = 0; i < n; i++) expect(beat.at(i, 39) + 170).toBeLessThanOrEqual(beat.total)
    }
  })

  it('WF-13: the docket counts up a part at a time and ends on the whole', () => {
    const numbers = [200, 30, 80, 12]
    expect(counting(0, numbers)).toBeNull()
    const sums = [0, 1, 2, 3, 4].map((i) =>
      counting(SHOW['countAt']! + SHOW['countEach']! * i, numbers)!,
    )
    expect(sums.map((s) => s.sum)).toEqual([200, 230, 310, 322, 322])
    expect(sums.map((s) => s.lit)).toEqual([0, 1, 2, 3, null])
    expect(counting(Infinity, numbers)).toMatchObject({ sum: 322, done: true })
  })

  it('WF-13: missed parts take turns to show their rows, and one alone stays', () => {
    const at = SHOW['rowsAt']!
    const each = SHOW['rowsEach']!
    expect(rowsShown(at - 1, 2)).toBeNull()
    expect([0, 1, 2].map((i) => rowsShown(at + each * i + 1000, 2)?.index)).toEqual([0, 1, 0])
    expect(rowsShown(at + each * 3 + 1, 1)).toEqual({ index: 0, k: 1 })
    expect([at, at + each + 1100, at + each + 1100].map((t, i) => rowsRest(t, i + 1))).toEqual([
      0,
      each - 1100,
      each - 1100,
    ])
    expect(rowsRest(at + each, 1)).toBe(Infinity)
    expect(spareShown(1e6, 14)).toBe(14)
    expect(spareShown(0, 14, true)).toBe(14)
  })

  it('WF-44: under reduce motion a missed part has its rows at once, and two still take turns', () => {
    const each = SHOW['rowsEach']!
    expect(rowsShown(0, 1, true)).toEqual({ index: 0, k: 1 })
    expect(rowsRest(0, 1, true)).toBe(Infinity)
    expect(rowsShown(0, 2, true)).toEqual({ index: 0, k: 1 })
    expect(rowsRest(100, 2, true)).toBe(each - 100)
    expect(rowsShown(each + 1, 2, true)).toEqual({ index: 1, k: 1 })
  })

  it('a sound is heard in its moment or a little after, and left out where the game was away', () => {
    const events = [{ at: 0 }, { at: 700 }, { at: 850 }, { at: 1000 }, { at: 1200 }]
    expect(due(events, 1000)).toEqual([{ at: 850 }, { at: 1000 }])
    expect(events).toEqual([{ at: 1200 }])
    expect(due(events, 1100)).toEqual([])
    expect(due(events, 90_000)).toEqual([])
    expect(events).toEqual([])
  })
})
