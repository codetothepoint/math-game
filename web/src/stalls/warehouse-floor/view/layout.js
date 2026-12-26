// Where everything at Warehouse Floor goes, in CSS pixels, for any window (specs/stalls/w04-warehouse-floor.md WF-40, WF-41).
// Pure: no drawing, no document.
import { stretches } from '../logic/index.ts'
import { clamp } from '../../shared/pen.js'
import { counterAt, counterSize } from '../../shared/wheels.js'

/** The side of a finger (GF-31). */
export const FINGER = 48
/** The most a tile is ever drawn, so a small bay leaves room for Shakuntala. */
const MOST = 44

/**
 * The window measured for a bay: `U` is one tile, `bay` the bay's tiles, `rail` its frame's width; `desk` is the bench with
 * the docket, the counter and the buttons; `who` is where Shakuntala stands; `spare` is where tiles left over are stacked.
 */
export function measure({ W, H, safe }, bay, wheels, after = false) {
  const left = safe.left,
    right = W - safe.right,
    top = safe.top,
    foot = H - safe.bottom
  const wide = H < 480 && W > H * 1.2,
    narrow = !wide && right - left < 600,
    k = wide || narrow ? 1 : clamp(Math.min(W / 800, H / 832), 0.92, 1.35)
  const M = { W, H, safe, left, right, top, foot, wide, narrow, k, bayTiles: bay }

  /* the bench */
  const size = counterSize(wheels, k)
  let scene
  if (wide) {
    const w = 252,
      x = right - w - 8
    M.desk = { x: x - 10, y: 0, w: W - x + 10, h: H }
    M.go = { x: x + (after ? w / 2 + 4 : 0), y: foot - 64, w: after ? w / 2 - 4 : w, h: 56 }
    M.again = { x, y: foot - 64, w: w / 2 - 4, h: 56 }
    const cy = foot - 72 - size.h
    M.counter = counterAt(x + (w - size.w) / 2, cy, wheels, k)
    // Under the menu button where there is height for it, beside it where there isn't.
    const under = cy - 14 - (top + 66) >= 100
    M.docket = under
      ? { x, y: top + 66, w, h: cy - 14 - (top + 66) }
      : { x, y: top + 12, w: w - 56, h: cy - 14 - (top + 12) }
    scene = { x: left, y: top, w: x - 10 - left, h: foot - top }
  } else if (narrow) {
    const row = 116,
      h = 16 + row + 14 + size.h + 14,
      y = foot - h,
      bw = 116
    M.desk = { x: 0, y, w: W, h: H - y }
    M.docket = { x: left + 10, y: y + 18, w: right - left - bw - 28, h: row - 4 }
    const bx = right - 10 - bw
    M.go = { x: bx, y: after ? y + 14 : y + 14 + (row - 62) / 2, w: bw, h: after ? 60 : 62 }
    M.again = { x: bx, y: y + 82, w: bw, h: 50 }
    M.counter = counterAt((left + right - size.w) / 2, y + 16 + row + 14, wheels, k)
    scene = { x: left, y: top, w: right - left, h: y - top }
  } else {
    const h = size.h + 34 * k,
      y = foot - h,
      group = Math.min(right - left - 24, 940 * k),
      x0 = (left + right - group) / 2,
      bw = 122 * k
    M.desk = { x: 0, y, w: W, h: H - y }
    const bx = x0 + group - bw,
      gh = 66 * k,
      ah = Math.max(50, 52 * k),
      cy = y + 20 * k
    M.go = { x: bx, y: after ? cy + 4 : cy + (size.h - gh) / 2, w: bw, h: gh }
    M.again = { x: bx, y: cy + 4 + gh + 12, w: bw, h: ah }
    M.counter = counterAt(bx - 14 * k - size.w, cy, wheels, k)
    M.docket = { x: x0, y: cy, w: M.counter.x - 18 * k - x0, h: size.h }
    scene = { x: left, y: top, w: right - left, h: y - top }
  }
  M.scene = scene

  /* the top bar: Learn how between the chevron and the menu button (GF-20) */
  const lh = 50,
    lw = narrow && right - left < 380 ? 168 : 190
  M.menuRight = 4
  M.menuBottom = wide ? H : M.desk.y
  M.learn = {
    x: wide ? scene.x + scene.w - lw - 6 : (left + right - lw) / 2,
    y: top + 5,
    w: lw,
    h: lh,
  }
  /* where a line that nobody says goes: beside Learn how, or under it */
  M.caption = wide
    ? { x: left + 62, y: top + 6, w: M.learn.x - left - 72, h: 48 }
    : { x: left + 14, y: top + 64, w: right - left - 28, h: 48 }

  /* the floor: the wall above it takes what the bay leaves */
  M.wall = wide ? top + 64 : narrow ? top + 116 : top + Math.max(112, scene.h * 0.29)
  const floor = wide ? foot : M.desk.y,
    head = clamp(
      (floor - M.wall) / (wide ? 255 : 300),
      0.78,
      wide ? 1.35 : narrow ? 1.15 : 1.75 * k,
    )
  M.whoScale = head
  M.rail = Math.round(clamp(15 * k, 12, 20))
  M.tag = wide || narrow ? 20 : 25 * k
  const tagH = M.tag * 1.36,
    tagW = M.tag * 1.72,
    edge = M.rail + 5,
    ww = 62 * head + 14, // Shakuntala, side to side
    wh = 122 * head,
    store = narrow ? 0 : (wide ? 92 : 108) * k // the tiles waiting to be laid
  const fit = (side) => {
    const x0 = scene.x + 8 + (side ? ww : 0) + tagW + edge,
      x1 = scene.x + scene.w - 8 - edge - (side ? store : 0),
      y0 = M.wall - 4 + tagH + edge,
      y1 = floor - 10 - edge - (side ? 0 : wh + 2)
    return {
      side,
      x0,
      x1,
      y0,
      y1,
      U: Math.min((x1 - x0) / bay.across, (y1 - y0) / bay.down, MOST * Math.max(1, k)),
    }
  }
  const sideways = fit(true),
    under = fit(false),
    f = sideways.U >= under.U * 0.92 ? sideways : under
  const U = f.U,
    w = U * bay.across,
    h = U * bay.down
  M.U = U
  M.side = f.side
  M.bay = {
    x: f.x0 + (f.x1 - f.x0 - w) / 2,
    y: f.y0 + Math.min((f.y1 - f.y0 - h) / 2, 80 * k),
    w,
    h,
  }
  const b = M.bay
  M.frame = { x: b.x - M.rail, y: b.y - M.rail, w: b.w + M.rail * 2, h: b.h + M.rail * 2 }
  M.floor = floor
  M.who = {
    x: f.side
      ? Math.max(scene.x + ww / 2 + 2, (scene.x + b.x - edge - tagW) / 2)
      : scene.x + ww / 2 + 8,
    y: floor - 14,
  }
  /* what is stored beside the bay, and where tiles left over go */
  const low = M.frame.y + M.frame.h
  if (store && f.side) {
    const sx = Math.min(b.x + b.w + edge + 8, scene.x + scene.w - store)
    M.store = { x: sx, y: b.y, w: store - 8, h: Math.max(b.h, 150), across: false }
    if (M.store.y + M.store.h > floor - 8) M.store.y = Math.max(M.wall + 6, floor - 8 - M.store.h)
    M.spare = { x: sx, y: M.store.y, w: store - 8, h: M.store.h }
  } else {
    const room = scene.x + scene.w - 10 - (M.who.x + ww / 2),
      sw = Math.min(room * 0.5, 280 * k)
    M.store =
      !f.side && sw > 150 && floor - low > 70
        ? {
            x: scene.x + scene.w - 10 - sw,
            y: floor - 84 * k - 6,
            w: sw,
            h: 84 * k,
            across: true,
          }
        : null
    M.spare = f.side
      ? { x: scene.x + 8, y: M.wall + 8, w: ww - 4, h: Math.max(60, floor - 14 - wh - M.wall - 14) }
      : {
          x: scene.x + scene.w - 10 - Math.max(92, sw),
          y: low + 12,
          w: Math.max(92, sw),
          h: floor - low - 22,
        }
  }
  return M
}

/** A part's place on the screen. */
export const partBox = (M, { x, y, w, h }) => ({
  x: M.bay.x + x * M.U,
  y: M.bay.y + y * M.U,
  w: w * M.U,
  h: h * M.U,
})
/** The same, never smaller than a finger (WF-41). */
export function touchBox({ x, y, w, h }, least = FINGER) {
  const tw = Math.max(least, w),
    th = Math.max(least, h)
  return { x: x + (w - tw) / 2, y: y + (h - th) / 2, w: tw, h: th }
}
export const inside = (p, b, m = 0) =>
  p.x >= b.x - m && p.x <= b.x + b.w + m && p.y >= b.y - m && p.y <= b.y + b.h + m
export const distance = (p, b) =>
  Math.hypot(Math.max(b.x - p.x, 0, p.x - b.x - b.w), Math.max(b.y - p.y, 0, p.y - b.y - b.h))

/** The part a finger means: the one under it, or the nearest whose touch area it is in. A small one takes a little of the
 * ones beside it (WF-41). */
export function partAt(M, parts, p) {
  let best = null
  parts.forEach((part, i) => {
    const b = partBox(M, part),
      t = touchBox(b)
    if (!inside(p, t)) return
    const small = b.w < FINGER || b.h < FINGER,
      far = distance(p, b) - (small ? 10 : 0)
    if (!best || far < best.far) best = { i, far }
  })
  return best?.i ?? null
}

/** WF-02: where a line is added: along each edge of the bay, from the bay itself to a finger's width outside it. The corners
 * are in ./touch.js, which says what a finger there means. */
export function rails(M) {
  const { x, y, w, h } = M.bay,
    s = M.scene
  const over = Math.max(s.y, y - FINGER),
    below = Math.min(s.y + s.h, y + h + FINGER),
    before = Math.max(s.x, x - FINGER),
    past = Math.min(s.x + s.w, x + w + FINGER)
  return [
    { side: 'across', x, y: over, w, h: y - over },
    { side: 'across', x, y: y + h, w, h: below - y - h },
    { side: 'down', x: before, y, w: x - before, h },
    { side: 'down', x: x + w, y, w: past - x - w, h },
  ]
}

/** Where a line runs, from end to end, and the finger's room at its near end. */
export function lineAt(M, side, at) {
  const { x, y, w, h } = M.bay,
    e = M.rail + 5
  if (side === 'across') {
    const X = x + at * M.U
    return { x0: X, y0: y - e, x1: X, y1: y + h + e }
  }
  const Y = y + at * M.U
  return { x0: x - e, y0: Y, x1: x + w + e, y1: Y }
}
/** The clear button over a line's end, on the screen whatever the bay. */
export function lineEnd(M, side, at) {
  const { x0, y0 } = lineAt(M, side, at),
    s = M.scene
  return side === 'across'
    ? {
        x: clamp(x0 - 24, s.x, s.x + s.w - 48),
        y: Math.max(s.y, M.bay.y - 48),
        w: 48,
        h: 48,
      }
    : {
        x: Math.max(s.x, M.bay.x - 48),
        y: clamp(y0 - 24, s.y, s.y + s.h - 48),
        w: 48,
        h: 48,
      }
}

/** WF-05: the three buttons of a chosen line: back, on and wipe. They stay on the floor, clear of the line itself. */
export function lineTools(M, side, at) {
  const { x0, y0 } = lineAt(M, side, at),
    s = M.scene,
    n = 52,
    f = M.frame
  if (side === 'across') {
    const y = Math.min(f.y + f.h + 8, M.floor - n - 4)
    const x = clamp(x0 - n * 1.5 - 4, s.x + 6, s.x + s.w - n * 3 - 14)
    return ['less', 'more', 'wipe'].map((act, i) => ({ act, x: x + i * (n + 4), y, w: n, h: n }))
  }
  const x = Math.min(f.x + f.w + 8, s.x + s.w - n - 6)
  const y = clamp(y0 - n * 1.5 - 4, M.top + 60, M.floor - n * 3 - 12)
  return ['less', 'more', 'wipe'].map((act, i) => ({ act, x, y: y + i * (n + 4), w: n, h: n }))
}

/** The tags on the bay's two sides: how long each stretch is. */
export function tagsOf(M, lines) {
  const { x, y } = M.bay,
    bay = M.bayTiles,
    off = M.rail + 5 + M.tag * 0.68
  return [
    ...stretches(bay.across, lines.across).map((s) => ({
      side: 'across',
      n: s.size,
      x: x + (s.at + s.size / 2) * M.U,
      y: y - off,
    })),
    ...stretches(bay.down, lines.down).map((s) => ({
      side: 'down',
      n: s.size,
      x: x - M.rail - 5 - M.tag * 0.86,
      y: y + (s.at + s.size / 2) * M.U,
    })),
  ]
}
/** Tags that would stand on each other move apart along their side. */
export function spread(tags, room) {
  const out = tags.map((t) => ({ ...t }))
  for (const [axis, size, side] of [
    ['x', room.w, 'across'],
    ['y', room.h, 'down'],
  ]) {
    const row = out.filter((t) => t.side === side)
    for (let turn = 0; turn < 12; turn++)
      row.forEach((t, i) => {
        const next = row[i + 1]
        if (!next) return
        const short = size - (next[axis] - t[axis])
        if (short > 0.1) {
          t[axis] -= short / 2
          next[axis] += short / 2
        }
      })
  }
  return out
}

/**
 * WF-41: how a part shows its sides and its number: one over the other, side by side, or, where neither fits at 13 dp, on a
 * tag beside the bay. `width(text, size, hand)` measures words.
 */
export function partWriting(M, part, text, width) {
  const b = partBox(M, part),
    n = '8'.repeat(Math.max(2, text.length)),
    room = { w: b.w - 13, h: b.h - 11 },
    most = 56 * M.k * (M.wide || M.narrow ? 0.8 : 1)
  // The sides stay about half as big as the number, first over it, then beside it. Only where neither goes do they shrink and
  // close up.
  const stacked = (size, sides, label) =>
    label >= 12 &&
    Math.max(width(sides, label, false), width(n, size, true)) <= room.w + 0.01 &&
    label * 1.05 + size * 1.08 <= room.h
      ? { how: 'stacked', sides, label, size }
      : null
  const plain = `${part.w} × ${part.h}`,
    tight = `${part.w}×${part.h}`
  for (const squeeze of [false, true])
    for (let size = most; size >= 14; size -= 1) {
      const label = clamp(size * 0.54, 12, 30 * M.k),
        lw = width(plain, label, false),
        nw = width(n, size, true),
        fits = Math.min(label, (label * room.w) / lw)
      const found = squeeze
        ? (stacked(size, plain, fits) ?? stacked(size, tight, 12))
        : (stacked(size, plain, Math.max(fits, label * 0.75)) ??
          (lw + nw + size * 0.5 <= room.w && size * 1.05 <= b.h - 4
            ? { how: 'inline', sides: plain, label, size, lw, nw }
            : null))
      if (found) return found
    }
  return { how: 'tag', sides: `${part.w} × ${part.h}`, label: 13, size: 18 }
}

/** WF-41: places for the parts that are written beside the bay: in rows under it, or down its right side. */
export function beside(M, parts) {
  if (!parts.length) return []
  const w = 88,
    h = 26,
    gap = 5,
    s = M.scene,
    f = M.frame,
    below = M.floor - (f.y + f.h) - 6,
    x0 = M.side ? s.x + 6 : Math.min(M.who.x + 40 * M.whoScale, f.x),
    x1 = s.x + s.w - 6,
    rows = Math.ceil((parts.length * (w + gap)) / (x1 - x0 + gap)),
    under = rows * (h + gap) <= below
  const all = parts.map((part) => {
    const b = partBox(M, part)
    return { part, cx: b.x + b.w / 2, cy: b.y + b.h / 2 }
  })
  if (under) {
    all.sort((a, b) => a.cx - b.cx || a.cy - b.cy)
    const out = all.map((t, i) => ({ ...t, x: 0, y: f.y + f.h + 8 + (i % rows) * (h + gap), w, h }))
    for (let row = 0; row < rows; row++) {
      // under their parts where they can be, side by side where they can't
      const line = out.filter((_, i) => i % rows === row)
      let from = x0
      for (const t of line) {
        t.x = Math.max(from, t.cx - w / 2)
        from = t.x + w + gap
      }
      let to = x1
      for (const t of line.toReversed()) {
        t.x = Math.min(t.x, to - w)
        to = t.x - gap
      }
    }
    return out
  }
  // Down the right side, in more than one column where that is what it takes.
  all.sort((a, b) => a.cy - b.cy || a.cx - b.cx)
  const most = Math.max(1, Math.floor((M.floor - M.wall - 4) / (h + gap))),
    x = Math.min(f.x + f.w + 6, x1 - w)
  let y = 0
  return all.map((t, i) => {
    const n = i % most,
      rest = (Math.min(most, all.length - i + n) - n) * (h + gap)
    y = Math.max(n ? y : M.wall + 4, Math.min(t.cy - h / 2, M.floor - rest))
    const at = { ...t, x: x - Math.floor(i / most) * (w + gap), y, w, h }
    y += h + gap
    return at
  })
}
