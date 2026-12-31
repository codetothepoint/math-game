// Where everything at Warehouse Floor goes, in CSS pixels, for any window (specs/stalls/w04-warehouse-floor.md WF-40, WF-41).
// Pure: no drawing, no document.
import { LEAST } from '../../../tools/place.ts'
import { benchAt, FINGER, inside, over } from '../../shared/bench.js'
import { clamp } from '../../shared/pen.js'
import { isQuay, num, quayOf } from '../logic/index.ts'

export { FINGER, inside }

/** How wide `n` is in figures of 1, its comma narrower than a figure. */
const figures = (n) => [...num(n)].reduce((sum, ch) => sum + (ch === ',' ? 0.3 : 0.6), 0)
/** WF-01: how wide a tag is that holds `n` in figures of `size`. */
const wideOf = (n, size) => Math.max(1.36, figures(n) + 0.7) * size
/** WF-01: how big the word "tiles" is on those tags, and how wide it is. */
const unitOf = (size) => Math.max(13, size * 0.6)
const UNIT_WIDE = 2
/** WF-01: a tag that holds `n` and its unit: beside it over the bay, and under it at its left, where width is the bay's. */
const tagOf = (side, n, size) => {
  const own = wideOf(n, size),
    unit = unitOf(size)
  return side === 'across'
    ? { w: own + unit * (UNIT_WIDE + 0.2), h: size * 1.36 }
    : { w: Math.max(own, unit * UNIT_WIDE + 9), h: size * 1.16 + unit * 1.1 }
}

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

/** WF-41: a tag beside the bay, for a part that can't be written in: wider where its number can be a thousand or more, and with
 * its sides over its number on a quay, where both are long. */
const besideFor = (bay) =>
  isQuay(bay) ? { w: 68, h: 36 } : { w: bay.across * bay.down > 999 ? 97 : 88, h: 26 }

/* WF-18: a quay, that is drawn in stretches. */
/** How much wider the first stretch is than the others, for its longer numbers. */
const FIRST = 1.25
/** How near a line off the marks, and how near a bare patch's two ends, may come to each other and still be seen. */
const SEEN = 4,
  BARE = 6
/** How deep a quay is drawn: a string's numbers and a finger go into the least. */
const DEEP = { least: 113, wide: 128, narrow: 132, big: 168 }

/** How high the open notepad is over the bench (TS-59). */
const ASIDE = LEAST.h + 8

/** The most a tile is ever drawn, so a small bay leaves room for Shakuntala. */
const MOST = 44

/**
 * The window measured for a bay: `U` is one tile (on a quay, how deep a row is), `bay` the bay's tiles, `rail` its frame's
 * width; `desk` is the bench with the docket, the counter and the buttons; `who` is where Shakuntala stands; `spare` is where
 * tiles left over are stacked. A quay has `marks`, where everything along it stands (WF-18): how far along it goes by `pxOf`.
 */
export function measure(window, bay, wheels, after = false, aside = 0) {
  const M = { ...benchAt(window, wheels, { after }), bayTiles: bay }
  // TS-59: on a wide window the floor makes way for the open notepad, that is as wide as `aside`, where it has the room.
  if (aside && M.wide && M.scene.w - aside >= 300)
    M.scene = { ...M.scene, x: M.scene.x + aside, w: M.scene.w - aside }
  // Upright it stands higher, over the panel.
  const raised = aside && !M.wide && M.scene.h - ASIDE >= 220 ? ASIDE : 0
  const { top, foot, wide, narrow, k, scene } = M,
    quay = isQuay(bay)
  M.beside = besideFor(bay)

  /* the floor: the wall above it takes what the bay leaves */
  M.wall = wide ? top + 64 : narrow ? top + 116 : top + Math.max(112, scene.h * 0.29)
  const floor = (wide ? foot : M.desk.y) - raised
  let head = clamp(
    (floor - M.wall) / (wide ? 255 : 300),
    0.78,
    wide ? 1.35 : narrow ? 1.15 : 1.75 * k,
  )
  M.rail = Math.round(clamp(15 * k, 12, 20))
  M.tag = wide || narrow ? 22 : 28 * k
  const tagH = M.tag * 1.36,
    tagW = tagOf('down', bay.down, M.tag).w,
    // To the tags over the bay and to its left, past the pegs a string is held by, and to what stands at its other two sides.
    clear = wide ? 9 : narrow ? 12 : 14,
    edge = M.rail + clear,
    side = M.rail + 5,
    // The width's tag may stand a little up the wall, but not under the top bar.
    sky = quay ? top + 58 : Math.max(top + 58, M.wall - 16),
    store = narrow || quay ? 0 : (wide ? 92 : 108) * k // the tiles waiting to be laid
  // A quay needs its length more than she needs hers, so she stands under it, smaller if that is what it takes.
  if (quay) {
    const least = sky + tagH + edge + DEEP.least + side + (wide ? 7 : 10) + 2
    head = clamp((floor - least) / 122, 0.6, head)
  }
  M.whoScale = head
  const ww = 62 * head + 14, // Shakuntala, side to side
    wh = 122 * head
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
      U: quay
        ? Math.min(y1 - y0, wide ? DEEP.wide : narrow ? DEEP.narrow : DEEP.big * k) / bay.down
        : Math.min((x1 - x0) / bay.across, (y1 - y0) / bay.down, MOST * Math.max(1, k)),
    }
  }
  const sideways = fit(true),
    under = fit(false),
    f = (quay ? under.y1 - under.y0 < DEEP.least - 1 : sideways.U >= under.U * 0.97)
      ? sideways
      : under
  if (quay && f.side)
    // room for a row of tags under it, where it stays deep enough
    f.U = Math.min(f.U, Math.max(DEEP.least, f.y1 - f.y0 - M.beside.h - 8) / bay.down)
  const U = f.U,
    w = quay ? f.x1 - f.x0 : U * bay.across,
    h = U * bay.down,
    spare = f.y1 - f.y0 - h,
    // What is left under it for what is written beside it (WF-41).
    free = Math.max(0, spare - (f.side ? M.beside.h * 2 : 0)),
    // WF-02: how much lower a bay too shallow for a string's numbers stands, where it can, so that they go over its width's tag.
    strung = numbersOf(M) * TALL,
    lower = roomOn(h, strung) ? 0 : top + BAR + strung + OUT - sky
  M.U = U
  M.clear = clear
  M.side = f.side
  M.bay = {
    x: f.x0 + (f.x1 - f.x0 - w) / 2,
    // In the middle, or higher where that leaves the room under it.
    y:
      f.y0 +
      (quay
        ? Math.max(0, spare) * (f.side ? 0 : 0.6)
        : Math.max(Math.min(spare / 2, free, 80 * k), lower <= free ? lower : 0)),
    w,
    h,
  }
  const b = M.bay
  if (quay) {
    // The water comes up to the stones behind the width's tag.
    M.wall = b.y - edge - tagH - 9
    M.stretches = stretchesAt(b, bay.across)
    M.marks = M.stops = marksOf(M.stretches, b)
  }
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

/** WF-18: a quay's stretches, each with its place: about as wide as each other, the first a little wider. */
function stretchesAt({ x, w }, length) {
  const all = quayOf(length),
    one = w / (all.length - 1 + FIRST)
  let from = x
  return all.map((s, i) => {
    const wide = i ? one : one * FIRST,
      at = { ...s, count: s.size / s.unit, x: from, w: wide }
    from += wide
    return at
  })
}
/** Every mark along it, from its start to its end, as [tiles, px]. */
const marksOf = (all, { x }) => [
  [0, x],
  ...all.flatMap(({ at, count, unit, x, w }) =>
    Array.from({ length: count }, (_, i) => [at + (i + 1) * unit, x + ((i + 1) * w) / count]),
  ),
]
/**
 * WF-18: the same with chalk lines on it. One off the marks stands as far between them as it really is, but no closer to a mark,
 * or to another line, than can be seen. Everything else along the quay then goes by where the lines are drawn.
 */
export function withLines(M, lines) {
  if (!M.marks) return M
  const off = lines.across.filter((n) => !M.marks.some(([at]) => at === n)),
    stops = [...M.marks]
  for (let i = 1; i < M.marks.length; i++) {
    const [a, x0] = M.marks[i - 1],
      [b, x1] = M.marks[i],
      here = off.filter((n) => n > a && n < b),
      least = Math.min(SEEN, (x1 - x0) / (here.length + 1))
    let from = x0
    here.forEach((n, j) => {
      from = clamp(
        x0 + ((n - a) / (b - a)) * (x1 - x0),
        from + least,
        x1 - least * (here.length - j),
      )
      stops.push([n, from])
    })
  }
  return { ...M, stops: stops.sort((p, q) => p[0] - q[0]) }
}

/** Where `at` tiles along a side is on the screen, and how many tiles along a place on the screen is. The one pair of these. */
export function pxOf(M, side, at) {
  if (side === 'down') return M.bay.y + at * M.U
  if (!M.stops) return M.bay.x + at * M.U
  return between(M.stops, at, 0)
}
export function tileOf(M, side, px) {
  if (side === 'down') return (px - M.bay.y) / M.U
  if (!M.stops) return (px - M.bay.x) / M.U
  return between(M.stops, px, 1)
}
/** The other half of the pair that `v` is on the way through; past either end, on at the same rate. */
function between(stops, v, from) {
  let i = 1
  while (i < stops.length - 1 && stops[i][from] < v) i++
  const [a, b] = [stops[i - 1], stops[i]],
    to = 1 - from
  return a[to] + ((v - a[from]) / (b[from] - a[from])) * (b[to] - a[to])
}
/** How far apart two places along a side look, for what is nearest to a finger. On a floor that goes by the tiles alone. */
export const looks = (M, side) =>
  side === 'across' && M.stops ? (at) => pxOf(M, side, at) : undefined

/** A part's place on the screen. */
export function partBox(M, { x, y, w, h }) {
  const left = pxOf(M, 'across', x)
  return { x: left, y: pxOf(M, 'down', y), w: pxOf(M, 'across', x + w) - left, h: h * M.U }
}
/**
 * WF-10, WF-18: a row of tiles on a quay, `end` being where its part ends: as far along as its tiles really go, but short of the
 * end by as much as can be seen.
 */
export function rowBox(M, { x, y, w, end = x + w }) {
  const b = partBox(M, { x, y, w, h: 1 }),
    long = pxOf(M, 'across', end) - b.x
  return x + w === end
    ? b
    : { ...b, w: clamp(b.w, Math.min(3, long / 2), long - Math.min(BARE, long / 2)) }
}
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
export const lineAt = (M, side, at) => lineOn(M, side, pxOf(M, side, at))
/** The same for a string that is `px` along, on the screen. */
export function lineOn(M, side, px) {
  const { x, y, w, h } = M.bay,
    e = M.rail + 5
  return side === 'across'
    ? { x0: px, y0: y - e, x1: px, y1: y + h + e }
    : { x0: x - e, y0: px, x1: x + w + e, y1: px }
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
 * the width over the bay and the depth to its left. `unit` is how big the word "tiles" is on it.
 */
export function totalsOf(M) {
  const { x, y, w, h } = M.bay,
    { across, down } = M.bayTiles,
    over = tagOf('across', across, M.tag),
    beside = tagOf('down', down, M.tag),
    unit = unitOf(M.tag),
    Y = M.frame.y - M.clear - over.h / 2,
    X = M.frame.x - M.clear - beside.w / 2
  return [
    {
      side: 'across',
      n: across,
      unit,
      box: { x: x + w / 2 - over.w / 2, y: Y - over.h / 2, ...over },
      line: { x0: x, y0: Y, x1: x + w, y1: Y },
    },
    {
      side: 'down',
      n: down,
      unit,
      box: { x: X - beside.w / 2, y: y + h / 2 - beside.h / 2, ...beside },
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
    wide = run.map((n) => (figures(n) + 0.5) * size),
    across = side === 'across',
    W = across ? wide[0] + wide[1] : Math.max(...wide),
    H = across ? tall : tall * 2,
    // along the string
    [from, long, own] = across ? [y, h, H] : [x, w, W],
    near = from + Math.min(IN, Math.max(0, (long - own) / 2)),
    far = from + long - IN - own,
    room = roomOn(long, own)
  let place = 'near'
  // A little further off before it comes back, so that it doesn't flicker.
  const under = finger !== null && finger < near + own + HIDES + (was && was !== 'near' ? 12 : 0)
  if (!room && (across || under || long < own)) place = 'out'
  else if (under) place = 'far'
  // Across it, where its two halves meet on the string, or as near as the bay lets them.
  const keep = (v, own, from, long) =>
    long < own + 2 ? from + (long - own) / 2 : clamp(v, from + 1, from + long - own - 1)
  const on = pxOf(M, side, at),
    box = across
      ? { x: keep(on - wide[0], W, x, w), y: near, w: W, h: H }
      : { x: near, y: keep(on - tall, H, y, h), w: W, h: H }
  if (place === 'far') box[across ? 'y' : 'x'] = far
  else if (place === 'out' && !across)
    box.x = Math.min(f.x + f.w + M.clear + 4, M.scene.x + M.scene.w - W - 3)
  else if (place === 'out') {
    const [{ box: top }] = totalsOf(M)
    box.y = top.y - OUT - H
    if (box.y < M.top + BAR) {
      box.y = top.y + (top.h - H) / 2
      if (over(box, { ...top, x: top.x - 5, w: top.w + 10 }))
        box.x = on < top.x + top.w / 2 ? top.x - 5 - W : top.x + top.w + 5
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
 * side.
 */
export function standClear(M, { x, y }) {
  const k = M.whoScale,
    half = 38 * k,
    s = M.scene,
    tags = totalsOf(M).map((t) => t.box)
  const cost = (at) => {
    const her = { x: at - half, y: y - 124 * k, w: half * 2, h: 124 * k },
      on = tags.reduce((sum, t) => sum + over(her, t), 0)
    return Math.abs(at - x) + on * 10
  }
  const spots = tags
    .flatMap((t) => [t.x - half - 2, t.x + t.w + half + 2])
    .filter((at) => at > s.x + half && at < s.x + s.w - half)
  // Beside the bay, where she waits, she is left of its depth's tag.
  if (M.side) spots.push(M.who.x)
  return { x: [x, ...spots].reduce((a, b) => (cost(b) < cost(a) ? b : a)), y }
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
 * (WF-01). `width(text, size, hand)` measures words; `b` is the part's place, or what is free of it. On a quay, where a stretch
 * is narrow, they go closer to its edges.
 */
export function partWriting(M, part, text, width, b = partBox(M, part)) {
  const n = text.length > 2 ? text.replaceAll(/\d/g, '8') : '88',
    room = { w: b.w - (M.marks ? 4 : 10), h: b.h - 11 },
    least = 13,
    small = M.marks ? 13 : 14,
    most = 56 * M.k * (M.wide || M.narrow ? 0.8 : 1)
  // The sides stay about half as big as the number, first over it, then beside it. Only where neither goes do they shrink and
  // close up.
  const stacked = (size, sides, label) =>
    label >= least &&
    Math.max(width(sides, label, false), width(n, size, true)) <= room.w + 0.01 &&
    label * 1.05 + size * 1.08 <= room.h
      ? { how: 'stacked', sides, label, size }
      : null
  const plain = `${num(part.w)} × ${num(part.h)}`,
    tight = `${num(part.w)}×${num(part.h)}`
  for (const squeeze of [false, true])
    for (let size = most; size >= small; size -= 1) {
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
  return { how: 'tag', sides: plain, label: 13, size: 18 }
}

/** Where a part's sides and its number go in `b`, and the box round them. */
export function writingIn(M, part, text, width, b = partBox(M, part)) {
  const put = partWriting(M, part, text, width, b)
  if (put.how === 'tag') return put
  const stacked = put.how === 'stacked',
    w = stacked
      ? Math.max(width(put.sides, put.label, false), width(text || '88', put.size, true))
      : put.lw + put.nw + put.size * 0.5,
    h = stacked ? put.label * 1.05 + put.size * 1.08 : put.size * 1.05
  return { ...put, x: b.x + (b.w - w) / 2, y: b.y + (b.h - h) / 2, w, h }
}

const GAP = 5 // between two tags
/** WF-41: places for the parts that are written beside the bay: in rows under it, or down its right side. */
function beside(M, parts) {
  if (!parts.length) return []
  const all = middles(M, parts),
    { x0, rows, most } = roomUnder(M, parts.length)
  return rows <= most ? rowsUnder(M, all, x0, rows) : downRight(M, all, M.floor)
}
/** The same with as many of the lowest as there is room for in rows under it, and the others down its right side; null for none. */
function split(M, parts) {
  const { x, w } = { x: M.who.x + 32 * M.whoScale, ...M.beside },
    across = Math.floor((M.scene.x + M.scene.w - 6 - x + GAP) / (w + GAP)),
    { most } = roomUnder(M, 1),
    n = across * most
  if (n < 1 || n >= parts.length) return null
  const all = middles(M, parts).sort((a, b) => b.cy - a.cy || a.cx - b.cx)
  return [
    ...rowsUnder(M, all.slice(0, n), x, most),
    ...downRight(M, all.slice(n), M.frame.y + M.frame.h + 8),
  ]
}
const middles = (M, parts) =>
  parts.map((part) => {
    const b = partBox(M, part)
    return { part, cx: b.x + b.w / 2, cy: b.y + b.h / 2 }
  })
/** From where along it rows under the bay start for `n` tags, how many rows that takes, and how many there is room for. */
function roomUnder(M, n) {
  const { w, h } = M.beside,
    f = M.frame,
    x1 = M.scene.x + M.scene.w - 6,
    most = Math.floor((M.floor - (f.y + f.h) - 6) / (h + GAP)),
    rowsFrom = (x) => Math.ceil(n / Math.max(1, Math.floor((x1 - x + GAP) / (w + GAP)))),
    past = M.who.x + 32 * M.whoScale, // past Shakuntala, but where they wouldn't all go there
    x0 = rowsFrom(past) <= most ? past : Math.min(past, f.x)
  return { x0, rows: rowsFrom(x0), most }
}
function rowsUnder(M, all, x0, rows) {
  const { w, h } = M.beside,
    f = M.frame
  all.sort((a, b) => a.cx - b.cx || a.cy - b.cy)
  const out = all.map((t, i) => ({ ...t, x: 0, y: f.y + f.h + 8 + (i % rows) * (h + GAP), w, h }))
  for (let row = 0; row < rows; row++) {
    // under their parts where they can be, side by side where they can't
    const line = out.filter((_, i) => i % rows === row)
    let from = x0
    for (const t of line) {
      t.x = Math.max(from, t.cx - w / 2)
      from = t.x + w + GAP
    }
    let to = M.scene.x + M.scene.w - 6
    for (const t of line.toReversed()) {
      t.x = Math.min(t.x, to - w)
      to = t.x - GAP
    }
  }
  return out
}
/** Down the right side, as low as `low`, in more than one column where that is what it takes. */
function downRight(M, all, low) {
  const { w, h } = M.beside,
    f = M.frame
  all.sort((a, b) => a.cy - b.cy || a.cx - b.cx)
  const x = Math.min(f.x + f.w, M.scene.x + M.scene.w - 12 - w) + 6,
    // Under the width's tag, where that comes as far as here.
    [{ box: tag }] = totalsOf(M),
    high = tag.x + tag.w > x - 2 ? Math.max(M.wall, tag.y + tag.h) : M.wall,
    // As many as there would be room for without it, a little closer together where that is what it takes.
    most = Math.max(
      1,
      Math.min(Math.floor((low - M.wall - 4) / (h + GAP)), Math.floor((low - high - 4) / (h + 1))),
    ),
    gap = clamp((low - high - 4) / most - h, 1, GAP)
  let y = 0
  return all.map((t, i) => {
    const n = i % most,
      rest = (Math.min(most, all.length - i + n) - n) * (h + gap)
    y = Math.max(n ? y : high + 4, Math.min(t.cy - h / 2, low - rest))
    const at = { ...t, x: x - Math.floor(i / most) * (w + GAP), y, w, h }
    y += h + gap
    return at
  })
}

const boundsOf = (all) => {
  const x = Math.min(...all.map((b) => b.x)),
    y = Math.min(...all.map((b) => b.y))
  return {
    x,
    y,
    w: Math.max(...all.map((b) => b.x + b.w)) - x,
    h: Math.max(...all.map((b) => b.y + b.h)) - y,
  }
}
/**
 * WF-41: how every part is written, `texts` being the numbers: `tags` beside the bay for those too small for it, each with the part
 * it is for, `i`, and `writing`, where each of the others is written, null for a part with a tag. Where the tags stand over the
 * bay, what they would cover moves over, and a part that has no room left has a tag as well.
 */
export function writingsOf(M, parts, texts, width) {
  const own = parts.map((part, i) => writingIn(M, part, texts[i], width)),
    small = own.map((put) => put.how === 'tag')
  const clearOf = (tags) =>
    parts.map((part, i) => {
      if (small[i]) return null
      const free = (put) => put.how !== 'tag' && !tags.some((t) => over(put, t))
      if (free(own[i])) return own[i]
      const b = partBox(M, part),
        aside = writingIn(
          M,
          part,
          texts[i],
          width,
          besides(b, boundsOf(tags.filter((t) => over(b, t)))),
        )
      return free(aside) ? aside : null
    })
  const lost = ({ writing }) => writing.filter((put, i) => !put && !small[i]).length
  for (;;) {
    const mine = parts.filter((_, i) => small[i])
    const [first, other] = [beside, split].map((place) => {
      const tags = place(M, mine)?.map((t) => ({ ...t, i: parts.indexOf(t.part) }))
      return tags && { tags, writing: clearOf(tags) }
    })
    const best = other && lost(first) > lost(other) ? other : first
    if (!lost(best)) return best
    best.writing.forEach((put, i) => (small[i] ||= !put))
  }
}
