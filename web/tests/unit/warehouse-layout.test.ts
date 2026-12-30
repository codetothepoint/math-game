// specs/stalls/w04-warehouse-floor.md WF-40, WF-41; specs/counter-wheels.md CW-08; GF-31. Sizes in dp.
import { describe, expect, it } from 'vitest'
import {
  cut,
  FIXED,
  LEVELS,
  newBoard,
  num,
  partsOf,
  quayOf,
  roundFor,
  WHEELS,
  type Bay,
  type Level,
  type Lines,
  type Part,
  type Side,
} from '../../src/stalls/warehouse-floor/logic/index.ts'
import { baysOf, QUAYS } from '../warehouse-bays.ts'
import { railAt } from '../../src/stalls/warehouse-floor/view/touch.js'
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
  pxOf,
  rowBox,
  tileOf,
  touchBox,
  withLines,
  writingsOf,
  type Box,
  type Measured,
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
  'a small phone, sideways': { W: 667, H: 375, safe: NONE },
}
/** Too narrow for all that the others have room for (WF-40), but nothing runs off them. */
const NARROWEST = {
  'the smallest phone': { W: 320, H: 568, safe: NONE },
  'a narrow phone': { W: 352, H: 640, safe: NONE },
}
const apart = (a: Box, b: Box): boolean =>
  a.x + a.w <= b.x + 0.01 ||
  b.x + b.w <= a.x + 0.01 ||
  a.y + a.h <= b.y + 0.01 ||
  b.y + b.h <= a.y + 0.01
/** The smallest, the largest and the fixed bays of each level, and the longest and the thinnest. */
const BAYS: readonly (readonly [Level, Bay])[] = LEVELS.flatMap((level) => {
  const pool = baysOf(level, 1)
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
const tagsOf = (M: Measured, parts: readonly Part[], text = '') =>
  writingsOf(
    M,
    parts,
    parts.map(() => text),
    width,
  ).tags
const linesFor = ({ across, down }: Bay): Lines[] => [
  { across: [], down: [] },
  { across: [across > 20 ? 20 : 10], down: down > 10 ? [10] : [] },
  { across: [1, across - 1], down: [1, down - 1] },
  { across: [across - 2, across - 1], down: [Math.floor(down / 2)] },
]

/** Every bay there is (of levels 4 and 5, some of every kind), and every kind of cut: none, one and two lines each way, in the middle and close to an edge. */
const EVERY = LEVELS.flatMap((level) => baysOf(level).map((bay) => [level, bay] as const))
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

const show = (b: object): string => JSON.stringify(b)
/** What goes wrong, bay by bay: every bay is looked at, so one `expect` holds for all of them. */
const faults = (look: (check: (ok: boolean, what: string) => void) => void): string[] => {
  const bad: string[] = []
  look((ok, what) => {
    if (!ok && bad.length < 9) bad.push(what)
  })
  return bad
}
type Win = Parameters<typeof measure>[0]
const wholeIn =
  ({ W, H, safe }: Win) =>
  ({ x, y, w, h }: Box): boolean =>
    x >= safe.left - 0.01 &&
    y >= safe.top - 0.01 &&
    x + w <= W - safe.right + 0.01 &&
    y + h <= H - safe.bottom + 0.01

/** WF-02: what is wrong with a string's numbers, wherever it is pulled to on every bay. */
function stringFaults(window: Win): string[] {
  const whole = wholeIn(window)
  const { safe } = window
  const chevron = { x: safe.left + 4, y: safe.top + 4, w: 50, h: 50 }
  return faults((check) => {
    for (const [level, bay] of EVERY.filter(([l]) => l > 1)) {
      const start = measure(window, bay, WHEELS[level])
      const totals = totalsOf(start).map((t) => t.box)
      for (const side of ['across', 'down'] as Side[]) {
        const across = side === 'across'
        const [from, long] = across ? [start.bay.y, start.bay.h] : [start.bay.x, start.bay.w]
        const last = bay[side] - 1
        const ats = [1, 2, 3, 9, 10, Math.floor(last / 2), last - 1, last]
        for (const at of new Set(ats.filter((n) => n >= 1 && n <= last))) {
          const M = withLines(start, { across: across ? [at] : [], down: across ? [] : [at] })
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
                halves.every((h) => whole(h) && width(num(h.n), size, false) < h.w),
                `whole ${where}`,
              )
              check(apart(halves[0]!, halves[1]!), `halves ${where}`)
              for (const b of [...totals, M.learn, M.desk, chevron])
                check(apart(box, b), `${show(b)} ${where}`)
              // on the string, wherever it is
              const [a, b] = across ? [box.x, box.w] : [box.y, box.h]
              const string = pxOf(M, side, at)
              // or on the width's line, beside its tag, where the string would come up behind that
              const top = totals[0]!
              const aside =
                place === 'out' &&
                across &&
                Math.abs(box.y + box.h / 2 - top.y - top.h / 2) < 0.01 &&
                string > top.x - b / 2 - 6 &&
                string < top.x + top.w + b / 2 + 6 &&
                (Math.abs(a + b - top.x + 5) < 0.01 || Math.abs(a - top.x - top.w - 5) < 0.01)
              check(aside || (string > a - 1.01 && string < a + b + 1.01), `string ${where}`)
              const [top0, own] = across ? [box.y, box.h] : [box.x, box.w]
              if (along !== null && window.W > 340)
                check(Math.max(top0 - along, along - top0 - own) >= 24, `finger ${where}`)
              // (on the narrowest, over the frame's far edge)
              if (place === 'out')
                check(apart(box, across || window.W > 360 ? M.frame : M.bay), `out ${where}`)
              else check(top0 >= from && top0 + own <= from + long, `in ${where}`)
            }
        }
      }
    }
  })
}

describe.each(Object.entries(WINDOWS))("Warehouse Floor's layout, %s", (_, window) => {
  const { W, safe } = window
  const whole = wholeIn(window)

  it('the bay, the docket, the wheels and the buttons are whole, apart and big enough, in every round', () => {
    for (const [level, bay] of BAYS)
      for (const after of [false, true]) {
        const M = measure(window, bay, WHEELS[level], after)
        const chevron = { x: safe.left + 4, y: safe.top + 4, w: 50, h: 50 }
        const menu = { x: W - safe.right - M.menuRight - 50, y: safe.top + 4, w: 50, h: 50 }
        const all = [M.frame, M.docket, M.counter, M.go, M.learn, chevron, menu]
        all.push(after ? M.again : M.pad)
        for (const b of all) expect(whole(b), show(b)).toBe(true)
        all.forEach((a, i) => {
          for (const b of all.slice(i + 1)) expect(apart(a, b), `${show(a)} ${show(b)}`).toBe(true)
        })
        for (const b of [M.go, M.learn, ...(after ? [M.again] : [])])
          expect(Math.min(b.w, b.h), show(b)).toBeGreaterThanOrEqual(48)
        expect(M.go.w).toBeGreaterThanOrEqual(96) // EQ-18
        expect(M.go.h).toBeGreaterThanOrEqual(48)
        expect(M.docket.h).toBeGreaterThanOrEqual(84)
        expect(M.docket.w).toBeGreaterThanOrEqual(190)
      }
  })

  it('CW-08: a wheel is at least 56 by 96, 6 apart, and inside its counter', () => {
    for (const wheels of [2, 3, 4, 5]) {
      const { counter } = measure(window, FIXED[3].bay, wheels)
      counter.wheels.forEach((b, i) => {
        expect(b.w).toBeGreaterThanOrEqual(56)
        expect(b.h).toBeGreaterThanOrEqual(96)
        expect(b.y).toBeGreaterThanOrEqual(counter.y)
        expect(b.y + b.h).toBeLessThanOrEqual(counter.y + counter.h)
        const next = counter.wheels[i + 1]
        if (next) expect(next.x - b.x - b.w).toBeGreaterThanOrEqual(6 - 1e-9)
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
            const N = withLines(M, lines)
            const put = parts.map((p) => partWriting(N, p, '', width))
            check(
              put.every((p) => p.label < across.box.h / 1.36 - 2),
              `bigger ${where}`,
            )
            for (const t of tagsOf(N, parts))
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
    expect(stringFaults(window)).toEqual([])
  })

  it('WF-41: a finger on the bay’s own tags, or on the way from them to the bay, is on the frame’s edge', () => {
    const bad = faults((check) => {
      for (const [level, bay] of EVERY) {
        const M = measure(window, bay, WHEELS[level])
        for (const { side, box } of totalsOf(M)) {
          const { x, y, w, h } = box
          const to = side === 'across' ? { x: x + w / 2, y: M.bay.y } : { x: M.bay.x, y: y + h / 2 }
          const from = { x: x + w / 2, y: y + h / 2 }
          const spots = [0, 0.25, 0.5, 0.75, 0.98].map((t) => ({
            x: from.x + (to.x - from.x) * t,
            y: from.y + (to.y - from.y) * t,
          }))
          for (const p of [{ x: x + 1, y: y + 1 }, { x: x + w - 1, y: y + 1 }, ...spots])
            check(railAt(M, p)?.side === side, `${show(bay)} ${side} ${show(p)} ${show(box)}`)
        }
      }
    })
    expect(bad).toEqual([])
  })

  it('WF-41: the tags of the thin parts are clear of Shakuntala', () => {
    const bad = faults((check) => {
      for (const [level, bay] of EVERY) {
        const M = measure(window, bay, WHEELS[level])
        const k = M.whoScale
        const her = { x: M.who.x - 28 * k, y: M.who.y - 112 * k, w: 56 * k, h: 112 * k }
        for (const lines of cutsFor(bay)) {
          const N = withLines(M, lines)
          for (const t of tagsOf(N, partsOf(bay, lines), '888'))
            check(apart(t, her), `${show(bay)} ${show(lines)}`)
        }
      }
    })
    expect(bad).toEqual([])
  })

  it('WF-41: every part can be tapped over 48 dp, and is written in or has a tag of its own', () => {
    for (const [level, bay] of BAYS) {
      const start = measure(window, bay, WHEELS[level])
      for (const lines of linesFor(bay)) {
        const M = withLines(start, lines)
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
        const tags = tagsOf(M, parts, '888')
        expect(tags.map((t) => t.part)).toEqual(expect.arrayContaining(small))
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

describe.each(Object.entries(NARROWEST))('on %s', (_, window) => {
  it('WF-02: the numbers on a string don’t run off it', () => {
    expect(stringFaults(window)).toEqual([])
  })
})

describe('WF-41: the bay is as big as fits', () => {
  const [first, second, third] = [FIXED[1].bay, FIXED[2].bay, FIXED[3].bay]
  const bay = (across: number, down: number): Bay => ({ across, down })
  // The least a tile may be: what it was before the tags stood on the outside (Dec 26), less a tenth.
  it.each([
    [667, 375, first, 19.6],
    [667, 375, second, 11.5],
    [667, 375, third, 5.6],
    [667, 375, bay(23, 7), 11.2],
    [667, 375, bay(29, 11), 7.1],
    [640, 360, first, 17.8],
    [640, 360, bay(27, 8), 8.9],
    [740, 360, bay(39, 6), 8.8],
    [844, 390, bay(21, 4), 20.7],
    [863, 360, bay(57, 5), 7.9],
    [915, 412, first, 25.3],
    [915, 412, second, 16.2],
    [915, 412, third, 14.3],
    [915, 412, bay(22, 4), 22.7],
    [915, 412, bay(18, 3), 27.7],
    [927, 411, bay(26, 4), 19.6],
    [320, 568, bay(12, 19), 3.5],
    [568, 320, bay(12, 19), 2.9],
    [360, 640, first, 14.3],
    [360, 640, second, 7.8],
    [360, 640, bay(12, 12), 11],
    [412, 915, first, 22.3],
    [412, 915, third, 12.6],
    [412, 915, bay(13, 15), 16.4],
    [850, 880, bay(26, 9), 20.7],
    [1024, 744, bay(22, 4), 36.5],
    [1280, 800, third, 23.5],
    [1280, 800, bay(58, 9), 18.4],
    [1920, 1080, bay(34, 5), 47.4],
  ])('%i by %i: %o has tiles of %f dp at least', (W, H, b, least) => {
    const level = LEVELS.find((l) => baysOf(l).some((q) => show(q) === show(b)))!
    expect(measure({ W, H, safe: NONE }, b, WHEELS[level]).U).toBeGreaterThanOrEqual(least)
  })
})

describe.each(Object.entries({ ...WINDOWS, ...NARROWEST }))('WF-18: a quay, %s', (_, window) => {
  const none: Lines = { across: [], down: [] }
  const at = (bay: Bay, lines = none) => withLines(measure(window, bay, 5), lines)

  it('is drawn in stretches about as wide as each other, the first a little wider, each marked at every one it counts', () => {
    for (const bay of QUAYS) {
      const M = at(bay)
      const all = M.stretches!
      const [first, ...rest] = all
      expect(all.map((s) => s.size)).toEqual(quayOf(bay.across).map((s) => s.size))
      expect(all.reduce((sum, s) => sum + s.w, 0)).toBeCloseTo(M.bay.w)
      for (const s of rest) {
        expect(s.w).toBeCloseTo(rest[0]!.w)
        expect(first!.w / s.w).toBeGreaterThan(1.1)
        expect(first!.w / s.w).toBeLessThan(1.5)
      }
      for (const { at: from, unit, count, x, w } of all)
        for (let i = 0; i <= count; i++)
          expect(pxOf(M, 'across', from + i * unit)).toBeCloseTo(x + (w * i) / count)
      // Whatever its depth, it is deep enough to write in, and its rows are as deep as each other.
      expect(M.bay.h).toBeGreaterThanOrEqual(112)
      expect(pxOf(M, 'down', 1) - M.bay.y).toBeCloseTo(M.bay.h / bay.down)
    }
  })

  it('goes from tiles to the screen and back, and never back on itself', () => {
    for (const bay of QUAYS)
      for (const lines of [none, { across: [1, bay.across - 1], down: [] }]) {
        const M = at(bay, lines)
        let last = -Infinity
        for (let n = 0; n <= bay.across; n += Math.max(1, Math.floor(bay.across / 311))) {
          const px = pxOf(M, 'across', n)
          expect(px).toBeGreaterThan(last)
          expect(tileOf(M, 'across', px)).toBeCloseTo(n, 5)
          last = px
        }
      }
  })

  it('a line one tile from a mark can be seen beside it, and so can lines a tile from each other', () => {
    for (const bay of QUAYS) {
      const start = at(bay)
      for (const [i, [mark, x]] of start.marks!.entries()) {
        const [next, x1] = start.marks![i + 1] ?? [0, 0]
        if (next - mark < 4) continue
        const gap = x1 - x
        const px = (across: number[]) =>
          across.map((n) => pxOf(at(bay, { across, down: [] }), 'across', n) - x)
        // 4 dp, or halfway where the marks are nearer than that
        const seen = Math.min(4, gap / 2)
        expect(px([mark + 1])[0]).toBeGreaterThanOrEqual(seen - 0.01)
        expect(px([next - 1])[0]).toBeLessThanOrEqual(gap - seen + 0.01)
        const three = [0, ...px([mark + 1, mark + 2, mark + 3]), gap]
        for (let j = 1; j < three.length; j++)
          expect(three[j]! - three[j - 1]!).toBeGreaterThanOrEqual(Math.min(4, gap / 4) - 0.01)
      }
      // One that is far from both stands where it is.
      const [a, b] = start.marks!.slice(0, 2)
      if (b![0] - a![0] >= 100)
        expect(pxOf(at(bay, { across: [b![0] / 2], down: [] }), 'across', b![0] / 2)).toBeCloseTo(
          (a![1] + b![1]) / 2,
        )
    }
  })

  it('WF-10: a row ends as far along as its tiles go, and a bare end of one tile can be seen', () => {
    for (const bay of QUAYS) {
      const M = at(bay)
      const end = bay.across
      const edge = M.bay.x + M.bay.w
      const right = (w: number): number => {
        const b = rowBox(M, { x: 0, y: 1, w, end })
        return b.x + b.w
      }
      expect(right(end)).toBeCloseTo(edge)
      expect(edge - right(end - 1)).toBeGreaterThanOrEqual(6 - 0.01)
      expect(right(1) - M.bay.x).toBeGreaterThanOrEqual(3 - 0.01)
      const [stretch] = M.stretches!
      expect(right(stretch!.size)).toBeCloseTo(stretch!.x + stretch!.w)
    }
  })
})

describe('WF-40: the docket beside five wheels', () => {
  it('is 200 dp wide at least, or has a row of its own with Submit', () => {
    for (let W = 480; W <= 1400; W += 20)
      for (const H of [600, 700, 832, 900, 1100])
        for (const wheels of [2, 3, 4, 5]) {
          const M = measure({ W, H, safe: NONE }, FIXED[3].bay, wheels)
          const where = `${String(W)}x${String(H)} ${String(wheels)}`
          if (M.wide) continue
          if (M.narrow) expect(M.counter.y, where).toBeGreaterThan(M.docket.y + M.docket.h)
          else expect(M.docket.w, where).toBeGreaterThanOrEqual(200)
          expect(M.counter.x + M.counter.w, where).toBeLessThanOrEqual(W)
          expect(apart(M.docket, M.counter), where).toBe(true)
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
