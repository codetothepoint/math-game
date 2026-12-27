// Where everything stands after a miss at Warehouse Floor (specs/stalls/w04-warehouse-floor.md §4, WF-13): the bare patch, that the
// player is to look at, and round it the label of each missed part's rows, Shakuntala and her words, in this order. What comes later
// gives way to what is there. Pure but for the pen, that measures words.
import { over } from '../../shared/bench.js'
import { placeSpeech } from '../../shared/desk.js'
import { clamp, widthOf } from '../../shared/pen.js'
import { bareRows, gap, rowsLine } from '../logic/index.ts'
import { distance, partBox, pxOf, rowBox, totalsOf } from './layout.js'

/**
 * The bare patch in each part that is short: its tiles, its outline, the box round it, and all that is `bare` in as few boxes as
 * that takes. It is asked for in every frame.
 */
const found = new WeakMap()
export function gapsOf(M, result) {
  const was = found.get(result)
  if (was?.bay === M.bay) return was.gaps
  const gaps = M.marks ? quayGaps(M, result) : bayGaps(M, result)
  found.set(result, { bay: M.bay, gaps })
  return gaps
}
/** WF-18: on a quay it is the rest of a row and the rows under it. */
const quayGaps = (M, result) =>
  result.parts
    .filter((r) => r.missing)
    .map(({ part, written: n }) => {
      const b = partBox(M, part),
        [first, ...more] = bareRows(part, n),
        right = b.x + b.w,
        low = b.y + b.h,
        y = pxOf(M, 'down', first.y),
        begun = first.w < part.w,
        // where the row that was begun leaves off
        laid = rowBox(M, { ...first, x: part.x, w: part.w - first.w, end: part.x + part.w }),
        x = begun ? laid.x + laid.w : b.x
      return {
        part,
        cells: [],
        line:
          begun && more.length
            ? `M${x} ${y}H${right}V${low}H${b.x}V${y + M.U}H${x}z`
            : `M${x} ${y}H${right}V${low}H${x}z`,
        box: more.length ? { ...b, y, h: low - y } : { x, y, w: right - x, h: low - y },
        bare: [
          { x, y, w: right - x, h: M.U },
          ...(more.length ? [{ ...b, y: y + M.U, h: low - y - M.U }] : []),
        ],
      }
    })
function bayGaps(M, result) {
  return result.parts
    .filter((r) => r.missing)
    .map((r) => {
      const cells = gap(r.part, r.written),
        x0 = Math.min(...cells.map((p) => p.x)),
        y0 = Math.min(...cells.map((p) => p.y)),
        x1 = Math.max(...cells.map((p) => p.x)) + 1,
        y1 = Math.max(...cells.map((p) => p.y)) + 1
      return {
        part: r.part,
        cells,
        line: patchLine(M, cells),
        box: partBox(M, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }),
        bare: rowsOf(cells).map((row) => partBox(M, row)),
      }
    })
}
/** Tiles, as rows of them: what is laid goes from the left, so a row is bare from somewhere on. Rows that are alike are one. */
function rowsOf(cells) {
  const out = []
  for (const { x, y } of cells) {
    const row = out.at(-1)
    if (row?.y === y) row.w = x + 1 - row.x
    else out.push({ x, y, w: 1, h: 1 })
  }
  return out.reduce((all, row) => {
    const over = all.at(-1)
    if (over && over.x === row.x && over.w === row.w && over.y + over.h === row.y) over.h++
    else all.push(row)
    return all
  }, [])
}
/** Every edge of the patch, whatever its shape. */
function patchLine(M, cells) {
  const has = new Set(cells.map((p) => `${p.x},${p.y}`)),
    X = (x) => pxOf(M, 'across', x),
    Y = (y) => pxOf(M, 'down', y)
  return cells
    .flatMap(({ x, y }) => [
      has.has(`${x},${y - 1}`) ? '' : `M${X(x)} ${Y(y)}H${X(x + 1)}`,
      has.has(`${x},${y + 1}`) ? '' : `M${X(x)} ${Y(y + 1)}H${X(x + 1)}`,
      has.has(`${x - 1},${y}`) ? '' : `M${X(x)} ${Y(y)}V${Y(y + 1)}`,
      has.has(`${x + 1},${y}`) ? '' : `M${X(x + 1)} ${Y(y)}V${Y(y + 1)}`,
    ])
    .join('')
}

/* ───────── what stands round it ───────── */
/** What hiding all of a patch costs, whatever its size: more than anything else but what has to be read. */
const PATCH = 60_000
const grown = ({ x, y, w, h }, by) => ({ x: x - by, y: y - by, w: w + by * 2, h: h + by * 2 })
/** A place that has to be read, with a little room round it. */
export const read = (b) => ({ b: grown(b, 4), w: 60 })
/** Each patch, with its outline and as much round it as `room`. */
const patchesOf = (gaps, room) =>
  gaps.flatMap(({ bare }) => {
    const all = bare.map((b) => grown(b, room)),
      size = all.reduce((sum, b) => sum + b.w * b.h, 0)
    return all.map((b) => ({ b, w: PATCH / size }))
  })
const costOf = (b, keep) => keep.reduce((sum, q) => sum + q.w * over(b, q.b), 0)
const best = (all) => all.reduce((a, b) => (b.cost < a.cost ? b : a))
/** Some hundreds of places all over a box, closer together the smaller it is. */
function allOver({ x, y, w, h }) {
  const step = Math.max(6, Math.sqrt((w * h) / 600))
  return Array.from({ length: Math.max(1, Math.ceil(h / step)) }, (_, j) =>
    Array.from({ length: Math.max(1, Math.ceil(w / step)) }, (_, i) => [
      Math.min(x + i * step, x + w),
      Math.min(y + j * step, y + h),
    ]),
  ).flat()
}
const apart = (a, b) =>
  Math.hypot(
    Math.max(a.x - b.x - b.w, 0, b.x - a.x - a.w),
    Math.max(a.y - b.y - b.h, 0, b.y - a.y - a.h),
  )

/** WF-13: the label of a missed part's rows: along the top of the part, or as near it as it hides nothing of `keep`. */
function labelAt(c, M, part, keep) {
  const b = partBox(M, part),
    s = M.scene,
    most = M.wide || M.narrow ? 16 : 21 * M.k
  return best(
    [most, 14].flatMap((size) => {
      const w = widthOf(c, rowsLine(part), size) + size * 1.1,
        h = size * 1.6,
        [left, middle, right] = [b.x + 8, b.x + (b.w - w) / 2, b.x + b.w - w - 8]
      const spots = [
        [0, middle, b.y - h / 2],
        [40, left, b.y - h / 2],
        [40, right, b.y - h / 2],
        [80, middle, b.y + b.h - h / 2],
        [120, b.x - w - 6, b.y + (b.h - h) / 2],
        [120, b.x + b.w + 6, b.y + (b.h - h) / 2],
      ].map(([far, x, y]) => [x, y, far])
      return [...spots, ...allOver(s).map(([x, y]) => [x, y, 160])].map(([x, y, far]) => {
        const at = {
          x: clamp(x, s.x + 4, s.x + s.w - w - 4),
          y: clamp(y, M.top + 60, M.floor - h - 2),
          w,
          h,
          size,
        }
        const cost =
          far + (most - size) * 60 + apart(at, b) * 12 + over(at, b) * 0.05 + costOf(at, keep)
        return { ...at, cost }
      })
    }),
  )
}

/** How much room she takes from her feet, with the shadow at them, or as much of it from her head as `part`. */
const bodyAt = ({ x, y }, k, part = 1) => ({
  x: x - 30 * k,
  y: y - 122 * k,
  w: 60 * k,
  h: 122 * k * part + (part < 1 ? 0 : 7 * k),
})
/** §4: she stands at the edge of the patch, on the floor and off all of it: over it, beside it, or as near as there is room. */
function standAt(M, patch, keep) {
  const k = M.whoScale,
    s = M.scene,
    half = 30 * k + 10,
    // On the boards, or on a quay's stones.
    high = M.marks ? M.bay.y + 1 : M.wall + 10,
    ground = { x: s.x + half, y: high, w: s.w - half * 2, h: M.floor - 4 - high },
    { x, y, w, h } = patch
  const spots = [
    [x + w / 2, y - 10 - 7 * k],
    ...[h, h * 0.7, h + 14 * k].flatMap((down) => [
      [x - half, y + down],
      [x + w + half, y + down],
    ]),
    [x + w / 2, y + h + 122 * k + 10],
    [M.who.x, M.who.y],
    ...allOver(ground),
  ]
  return best(
    spots.map(([x, y]) => {
      const at = {
        x: clamp(x, ground.x, ground.x + ground.w),
        y: clamp(y, ground.y, ground.y + ground.h),
      }
      return { ...at, cost: distance(at, patch) * 8 + costOf(bodyAt(at, k), keep) }
    }),
  )
}

/** Once for a result in a window: it is asked for in every frame. */
const plans = new WeakMap()
/**
 * What stands where: `labels`, one for each missed part in turn; `her`, where she comes to stand; and `words`, the bubble with
 * what she says. The patch comes before a label, and what is written before her.
 */
export function afterMiss(c, M, result) {
  const was = plans.get(result)
  if (was?.bay === M.bay) return was.plan
  const gaps = gapsOf(M, result),
    missed = result.parts.filter((r) => r.missing || r.spare),
    patches = patchesOf(gaps, 5),
    aside = patchesOf(gaps, 9), // so that a small one isn't lost at her feet
    totals = totalsOf(M).map((t) => read(t.box)),
    spare = result.spare ? [{ b: M.spare, w: 3 }] : [],
    labels = missed.map(({ part }) => labelAt(c, M, part, [...patches, ...totals, ...spare])),
    k = M.whoScale
  const top = { b: { x: M.scene.x, y: M.top, w: M.scene.w, h: 58 }, w: 20 },
    [first] = gaps,
    her = first
      ? standAt(M, first.box, [
          ...aside,
          ...totals,
          ...spare,
          top,
          ...labels.map((b) => ({ b, w: 4 })),
        ])
      : M.who
  const words = placeSpeech(
    c,
    M,
    result.line,
    { ...her, k },
    [
      ...patches,
      ...labels.map(read),
      ...totals,
      ...spare,
      { b: bodyAt(her, k, 0.45), w: 30 },
      ...missed.map((r) => ({ b: partBox(M, r.part), w: 0.4 })),
      { b: M.bay, w: 0.4 },
    ],
    M.floor,
    {
      tries: [M.wide || M.narrow ? 17 : 20 * M.k, 14].flatMap((size) =>
        [260, 170, 130].map((w) => [w * M.k, size]),
      ),
      spots: (b) =>
        allOver(M.scene).map(([x, y]) => [
          x,
          y,
          2 + apart({ x, y, w: b.w, h: b.h }, bodyAt(her, k, 0.3)) / 40,
        ]),
    },
  )
  const plan = { labels, her: { x: her.x, y: her.y }, words }
  plans.set(result, { bay: M.bay, plan })
  return plan
}
