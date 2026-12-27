// Where everything at Warehouse Floor goes, in CSS pixels, for any window (specs/stalls/w04-warehouse-floor.md WF-40, WF-41).
// Pure: no drawing, no document.
import { benchAt, FINGER, inside, over } from '../../shared/bench.js'
import { clamp } from '../../shared/pen.js'

export { FINGER, inside }

/** WF-01: how wide a tag is that holds `n` in figures of `size`. */
const wideOf = (n, size) => Math.max(1.36, 0.6 * String(n).length + 0.7) * size

/** How far from its middle a finger hides what is under it. */
export const HIDES = 26
/** WF-02: how big the numbers on a string are, how tall their tag is, and how far it stays from the bay's edge or its tags. */
const numbersOf = ({ wide, narrow, k }) => (wide || narrow ? 20 : 26 * k)
const TALL = 1.3,
  IN = 4,
  OUT = 9,
  BAR = 56 // the top bar's buttons end above this
/** Whether a string this long has room for a tag `own` long at either end, and a finger. */
const roomOn = (long, own) => long >= (own + IN + HIDES) * 2

/** WF-41: a tag beside the bay, for a part that can't be written in. */
const BESIDE = { w: 88, h: 26 }

/** The most a tile is ever drawn, so a small bay leaves room for Shakuntala. */
const MOST = 44

/**
 * The window measured for a bay: `U` is one tile, `bay` the bay's tiles, `rail` its frame's width; `desk` is the bench with
 * the docket, the counter and the buttons; `who` is where Shakuntala stands; `spare` is where tiles left over are stacked.
 */
export function measure(window, bay, wheels, after = false) {
  const M = { ...benchAt(window, wheels, { after }), bayTiles: bay },
    { top, foot, wide, narrow, k, scene } = M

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
  M.tag = wide || narrow ? 22 : 28 * k
  const tagH = M.tag * 1.36,
    tagW = wideOf(bay.down, M.tag),
    // To the tags over the bay and to its left, past the pegs a string is held by, and to what stands at its other two sides.
    clear = wide ? 9 : narrow ? 12 : 14,
    edge = M.rail + clear,
    side = M.rail + 5,
    // The width's tag may stand a little up the wall, but not under the top bar.
    sky = Math.max(top + 58, M.wall - 16),
    ww = 62 * head + 14, // Shakuntala, side to side
    wh = 122 * head,
    store = narrow ? 0 : (wide ? 92 : 108) * k // the tiles waiting to be laid
  const fit = (by) => {
    const x0 = scene.x + 4 + (by ? ww : 0) + tagW + edge,
      x1 = scene.x + scene.w - 8 - side - (by ? store : 0),
      y0 = sky + tagH + edge,
      y1 = floor - (wide ? 7 : 10) - side - (by ? 0 : wh + 2)
    return {
      side: by,
      x0,
      x1,
      y0,
      y1,
      U: Math.min((x1 - x0) / bay.across, (y1 - y0) / bay.down, MOST * Math.max(1, k)),
    }
  }
  const sideways = fit(true),
    under = fit(false),
    f = sideways.U >= under.U * 0.97 ? sideways : under
  const U = f.U,
    w = U * bay.across,
    h = U * bay.down,
    spare = f.y1 - f.y0 - h,
    // What is left under it for what is written beside it (WF-41).
    free = Math.max(0, spare - (f.side ? BESIDE.h * 2 : 0)),
    // WF-02: how much lower a bay too shallow for a string's numbers stands, where it can, so that they go over its width's tag.
    strung = numbersOf(M) * TALL,
    lower = roomOn(h, strung) ? 0 : top + BAR + strung + OUT - sky
  M.U = U
  M.clear = clear
  M.side = f.side
  M.bay = {
    x: f.x0 + (f.x1 - f.x0 - w) / 2,
    // In the middle, or higher where that leaves the room under it.
    y: f.y0 + Math.max(Math.min(spare / 2, free, 80 * k), lower <= free ? lower : 0),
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

/**
 * WF-01: how long the whole of each side is, whatever the cuts: a tag in the middle of a line that runs the length of the side,
 * the width over the bay and the depth to its left.
 */
export function totalsOf(M) {
  const { x, y, w, h } = M.bay,
    { across, down } = M.bayTiles,
    tall = M.tag * 1.36,
    wide = [across, down].map((n) => wideOf(n, M.tag)),
    Y = M.frame.y - M.clear - tall / 2,
    X = M.frame.x - M.clear - wide[1] / 2
  return [
    {
      side: 'across',
      n: across,
      box: { x: x + w / 2 - wide[0] / 2, y: Y - tall / 2, w: wide[0], h: tall },
      line: { x0: x, y0: Y, x1: x + w, y1: Y },
    },
    {
      side: 'down',
      n: down,
      box: { x: X - wide[1] / 2, y: y + h / 2 - tall / 2, w: wide[1], h: tall },
      line: { x0: X, y0: y, x1: X, y1: y + h },
    },
  ]
}

/** WF-41: the ground from each of those tags to the bay, which is the frame's edge to a finger. */
export const aprons = (M) =>
  totalsOf(M).map(({ side, box: t }) =>
    side === 'across'
      ? { side, x: t.x, y: t.y, w: t.w, h: M.bay.y - t.y }
      : { side, x: t.x, y: t.y, w: M.bay.x - t.x, h: t.h },
  )

/**
 * WF-02: the lengths a string makes, `run`, on one tag in two halves that rides on it: one half on each side of it. `finger` is
 * how far along the string a finger is, and null where none is on it; `was` is the place the tag had. Its place is 'near', in the
 * bay at the top or the left, where the hand is not; 'far', at the other end while the finger is near; or 'out', past the edge of
 * a bay too small for a finger and a tag: over the width's tag, or where the top bar is in the way beside it, on its line. Close to
 * an edge of the bay the tag stops there, and the string runs on under it.
 */
export function stringTag(M, side, at, run, finger = null, was = null) {
  const { x, y, w, h } = M.bay,
    f = M.frame,
    size = numbersOf(M),
    tall = size * TALL,
    wide = run.map((n) => (0.6 * String(n).length + 0.5) * size),
    across = side === 'across',
    W = across ? wide[0] + wide[1] : Math.max(...wide),
    H = across ? tall : tall * 2,
    // along the string
    [from, long, own] = across ? [y, h, H] : [x, w, W],
    near = from + IN,
    far = from + long - IN - own,
    room = roomOn(long, own)
  let place = 'near'
  // A little further off before it comes back, so that it doesn't flicker.
  const under = finger !== null && finger < near + own + HIDES + (was && was !== 'near' ? 12 : 0)
  if (!room && (across || under)) place = 'out'
  else if (under) place = 'far'
  // Across it, where its two halves meet on the string, or as near as the bay lets them.
  const keep = (v, own, from, long) =>
    long < own + 2 ? from + (long - own) / 2 : clamp(v, from + 1, from + long - own - 1)
  const box = across
    ? { x: keep(x + at * M.U - wide[0], W, x, w), y: near, w: W, h: H }
    : { x: near, y: keep(y + at * M.U - tall, H, y, h), w: W, h: H }
  if (place === 'far') box[across ? 'y' : 'x'] = far
  else if (place === 'out' && !across)
    box.x = Math.min(f.x + f.w + M.clear + 4, M.scene.x + M.scene.w - W - 3)
  else if (place === 'out') {
    const [{ box: top }] = totalsOf(M)
    box.y = top.y - OUT - H
    if (box.y < M.top + BAR) {
      box.y = top.y + (top.h - H) / 2
      if (over(box, { ...top, x: top.x - 5, w: top.w + 10 }))
        box.x = x + at * M.U < top.x + top.w / 2 ? top.x - 5 - W : top.x + top.w + 5
    }
  }
  return {
    side,
    at,
    place,
    size,
    box,
    halves: run.map((n, i) =>
      across
        ? { n, x: box.x + (i ? wide[0] : 0), y: box.y, w: wide[i], h: H }
        : { n, x: box.x, y: box.y + i * tall, w: W, h: tall },
    ),
  }
}

/**
 * Where Shakuntala stops at a spot so that the bay's two sides can still be read past her (WF-01): there, or a little to one
 * side, and off `gap`, the bare patch she looks at.
 */
export function standClear(M, { x, y }, gap = null) {
  const k = M.whoScale,
    half = 38 * k,
    s = M.scene,
    tags = totalsOf(M).map((t) => t.box)
  const cost = (at) => {
    const her = { x: at - half, y: y - 124 * k, w: half * 2, h: 124 * k },
      on = tags.reduce((sum, t) => sum + over(her, t), 0)
    return Math.abs(at - x) + on * 10 + (gap ? over(her, gap) : 0)
  }
  const spots = tags
    .flatMap((t) => [t.x - half - 2, t.x + t.w + half + 2])
    .filter((at) => at > s.x + half && at < s.x + s.w - half)
  // Beside the bay, where she waits, she is left of its depth's tag.
  if (M.side) spots.push(M.who.x)
  return { x: [x, ...spots].reduce((a, b) => (cost(b) < cost(a) ? b : a)), y }
}

/**
 * WF-13: where a label of size `w` by `h` goes along the top of `b`, or beside or under it, where it hides least of `keep`: boxes,
 * each with how much it matters.
 */
export function labelAt(M, b, { w, h }, keep) {
  const s = M.scene
  let best = null
  for (const [far, x, y] of [
    [0, b.x + b.w / 2, b.y],
    [1, b.x + w / 2 + 8, b.y],
    [1, b.x + b.w - w / 2 - 8, b.y],
    [2, b.x + b.w / 2, b.y + b.h],
    [3, b.x - w / 2 - 6, b.y + b.h / 2],
    [3, b.x + b.w + w / 2 + 6, b.y + b.h / 2],
  ]) {
    const at = {
      x: clamp(x - w / 2, s.x + 4, s.x + s.w - w - 4),
      y: clamp(y - h / 2, M.top + 60, M.floor - h - 2),
      w,
      h,
    }
    const cost = keep.reduce((sum, k) => sum + k.w * over(at, k.b), far * 40 + over(at, b) * 0.4)
    if (!best || cost < best.cost) best = { ...at, cost }
  }
  return best
}

/** The largest piece of `b` that `q` leaves free, all along one side of it. */
export function besides(b, q) {
  if (!over(b, q)) return b
  const right = q.x + q.w,
    low = q.y + q.h
  return [
    { ...b, h: Math.max(0, q.y - b.y) },
    { ...b, y: low, h: Math.max(0, b.y + b.h - low) },
    { ...b, w: Math.max(0, q.x - b.x) },
    { ...b, x: right, w: Math.max(0, b.x + b.w - right) },
  ].reduce((best, p) => (p.w * p.h > best.w * best.h ? p : best))
}

/**
 * WF-41: how a part shows its sides and its number: one over the other, side by side, or, where neither fits at 13 dp, on a
 * tag beside the bay. The sides are across × down, as in the docket's equation, and never as big as the bay's own two
 * (WF-01). `width(text, size, hand)` measures words; `b` is the part's place, or what is free of it.
 */
export function partWriting(M, part, text, width, b = partBox(M, part)) {
  const n = '8'.repeat(Math.max(2, text.length)),
    room = { w: b.w - 10, h: b.h - 11 },
    least = 13,
    most = 56 * M.k * (M.wide || M.narrow ? 0.8 : 1)
  // The sides stay about half as big as the number, first over it, then beside it. Only where neither goes do they shrink and
  // close up.
  const stacked = (size, sides, label) =>
    label >= least &&
    Math.max(width(sides, label, false), width(n, size, true)) <= room.w + 0.01 &&
    label * 1.05 + size * 1.08 <= room.h
      ? { how: 'stacked', sides, label, size }
      : null
  const plain = `${part.w} × ${part.h}`,
    tight = `${part.w}×${part.h}`
  for (const squeeze of [false, true])
    for (let size = most; size >= 14; size -= 1) {
      const label = clamp(size * 0.54, least, M.tag * 0.84),
        lw = width(plain, label, false),
        nw = width(n, size, true),
        fits = Math.min(label, (label * (room.w - 4)) / lw)
      const found = squeeze
        ? (stacked(size, plain, fits) ?? stacked(size, tight, least))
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
  const { w, h } = BESIDE,
    gap = 5,
    s = M.scene,
    f = M.frame,
    below = M.floor - (f.y + f.h) - 6,
    x1 = s.x + s.w - 6,
    rowsFrom = (x) => Math.ceil(parts.length / Math.max(1, Math.floor((x1 - x + gap) / (w + gap)))),
    past = M.who.x + 32 * M.whoScale, // past Shakuntala, but where they wouldn't all go there
    x0 = rowsFrom(past) * (h + gap) <= below ? past : Math.min(past, f.x),
    rows = rowsFrom(x0),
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
