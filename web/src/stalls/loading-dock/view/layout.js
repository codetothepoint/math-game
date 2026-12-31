// Where everything at Loading Dock goes, in CSS pixels, for any window (specs/stalls/w04-loading-dock.md LD-40 to LD-45). Pure:
// no drawing, no document. What is drawn and what can be touched both come from here.
import { buttonsAt } from '../../../tools/place.ts'
import { topBarAt } from '../../shared/bench.js'
import { clamp } from '../../shared/pen.js'
import { counterAt, counterSize } from '../../shared/wheels.js'
import { mostEach, pilesOf, WHEELS } from '../logic/index.ts'
import { bounds, closeUp, farIn, fitIn, roomFor, setOut } from './pieces.js'

/** The least the lever takes up: it is the one big thing to press (LD-06). */
const LEVER = 74 * 139

/**
 * The bench: the docket, the wheels and the big lever, and what is left for the dock. On a window wider than it is tall it is a
 * column at the right, with the docket on top; else it is at the bottom. Once loading is finished the two buttons for what comes
 * next are where the wheels and the lever were. The notepad has the window's corner until then (TS-59), under the lever or at its
 * right.
 */
function benchFor({ W, H, safe }, wheels) {
  const left = safe.left,
    right = W - safe.right,
    top = safe.top,
    foot = H - safe.bottom,
    wide = W > H * 1.2,
    short = wide && H < 560,
    narrow = !wide && right - left < 600,
    small = short || narrow,
    four = wheels > 3
  const k = wide
    ? clamp(Math.min(W / 915, H / 412), 0.9, 2)
    : narrow
      ? right - left < 340
        ? 0.9
        : 1
      : clamp(Math.min(W / 800, H / 832), 0.92, 1.35)
  const [pad] = buttonsAt(W, H, safe, 1, 54)
  const M = { W, H, safe, left, right, top, foot, wide, short, narrow, small, k, pad }
  /** The wheels and the lever in a box, feet together, with the lever as wide as is left. */
  const works = (b, size, wk, gap, room) => {
    M.counter = counterAt(b.x, b.y + b.h - size.h, wheels, wk, room)
    M.lever = { x: b.x + size.w + gap, y: b.y, w: b.w - size.w - gap, h: b.h }
    const gone = 0.58
    M.go = { x: b.x, y: b.y, w: b.w, h: b.h * gone - 4 }
    M.again = { x: b.x, y: b.y + b.h * gone + 4, w: b.w, h: b.h * (1 - gone) - 4 }
  }
  if (wide) {
    // With two wheels there is room for bigger ones, and the column stays as wide.
    // Four go down in width before the column takes more than its share, and on the smallest phones all round them does too.
    const tight = four && right - left < 640,
      gap = tight ? 8 : 10 * k,
      side = tight ? 6 : 10,
      lever = tight ? 72 : k < 1 ? 76 : 92 * k,
      room = four ? (right - left) * 0.41 - side * 2 - gap - lever : Infinity,
      w = counterSize(Math.max(3, wheels), k, room).w + gap + lever,
      wk = wheels < 3 ? k * 1.15 : k,
      size = counterSize(wheels, wk, room),
      h = clamp(H * 0.4, size.h, size.h * 1.18),
      x = right - w - side,
      y = foot - 10 - h
    M.desk = { x: x - side, y: 0, w: W - x + side, h: H }
    works({ x, y, w, h }, size, wk, gap, room)
    // Beside the menu button on a short window, where it is taller, and under it where there is height for both.
    const dy = short ? top + 14 : top + 70
    M.docket = {
      x,
      y: dy,
      w: short ? w - 56 : w,
      h: Math.min(y - (short ? 12 : 22) - dy, short ? H : w * 1.2),
    }
    // The lever ends over the notepad. It goes up beside the docket, that is narrower for it, or the docket is less high and the
    // lever a little shorter: whichever leaves the docket's writing bigger.
    const b = M.lever,
      d = M.docket,
      low = pad.y - 10,
      long = Math.min(h, 158 * k),
      up = Math.max(top + 64, Math.min(y, low - long)),
      beside = up < d.y + d.h + 8 ? { ...d, w: Math.min(d.w, b.x - 8 - x) } : d,
      // What a docket's writing takes of it, across and down (./docket.js).
      [cols, lines] = wheels < 3 ? [8.2, 5] : wheels < 4 ? [9.1, 6.2] : [10.9, 6.2],
      sizeIn = (r) => Math.min((r.w - 34) / cols, (r.h - 26) / lines),
      least = Math.max(long * 0.75, LEVER / b.w),
      y1 = clamp(d.y + Math.min(d.h, sizeIn(d) * lines + 26) + 8, up, Math.max(up, low - least)),
      over = { ...d, h: Math.min(d.h, y1 - 8 - d.y) },
      [y0, docket] = sizeIn(over) > sizeIn(beside) * 1.04 ? [y1, over] : [up, beside]
    M.lever = { ...b, y: y0, h: low - y0 }
    M.docket = docket
    M.scene = { x: left, y: top, w: x - side - left, h: foot - top }
  } else if (narrow) {
    // LD-40: on the narrowest phones the wheels leave no room for a lever between them and the notepad. It stands over them,
    // beside the docket.
    const inner = pad.x - 8 - left - 10,
      gap = four ? 8 : 10 * k,
      least = 72,
      over = counterSize(wheels, k, 0).w > inner - gap - least,
      sheet = clamp(H * 0.21, over ? (four && right - left < 350 ? 126 : 116) : 88, 210),
      room = right - left - 20,
      beside = over ? pad.x - 6 - left - 4 : inner - gap - least,
      size = counterSize(wheels, k, beside),
      w = over ? size.w : Math.min(room, size.w + gap + 170),
      h = 14 + sheet + 10 + size.h + 10,
      y = foot - h
    M.desk = { x: 0, y, w: W, h: H - y }
    M.docket = { x: left + 10, y: y + 14, w: room, h: sheet }
    works({ x: left + 10 + (room - w) / 2, y: y + 24 + sheet, w, h: size.h }, size, k, gap, beside)
    const lever = Math.min(170, inner - size.w - gap),
      x = over ? left + 4 : left + 10 + (inner - size.w - gap - lever) / 2
    M.counter = counterAt(x, y + 24 + sheet, wheels, k, beside)
    M.lever = { ...M.lever, x: x + size.w + gap, w: lever }
    if (over) {
      const lw = 86
      M.docket.w = room - lw - 8
      M.lever = { x: left + 10 + room - lw, y: y + 12, w: lw, h: sheet + 4 }
    }
    M.scene = { x: left, y: top, w: right - left, h: y - top }
  } else {
    // The docket keeps enough width to be read beside four wheels.
    const w = Math.min(right - left - 24, 1000 * k),
      lever = four ? clamp(w * 0.16, 76, 124 * k) : 124 * k,
      // The wheels and the lever stand to the left for the notepad, as long as that leaves the docket its width.
      over = Math.max(0, (left + right + w) / 2 - pad.x + 12),
      rest = w - 18 * k - 12 * k - lever - counterSize(wheels, k, 0).w,
      aside = rest - over < 270 ? 0 : over,
      room = four ? w - aside - 18 * k - 230 * k - 12 * k - lever : Infinity,
      size = counterSize(wheels, k, room),
      h = Math.max(size.h, 196 * k),
      y = foot - h - 34 * k,
      x = (left + right - w) / 2,
      by = size.w + 12 * k + lever
    M.desk = { x: 0, y, w: W, h: H - y }
    works({ x: x + w - by, y: y + 20 * k, w: by, h }, size, k, 12 * k, room)
    M.lever.x -= aside
    // Else the lever ends over it.
    if (over && !aside) M.lever.h = pad.y - 10 - M.lever.y
    M.counter = counterAt(M.counter.x - aside, M.counter.y, wheels, k, room)
    M.docket = { x, y: y + 20 * k, w: w - by - 18 * k - aside, h }
    M.scene = { x: left, y: top, w: right - left, h: y - top }
  }
  topBarAt(M)
  // Four wheels on the smallest phone lying down leave the top bar a finger less than Learn how wants.
  if (M.learn.x < left + 55 && wide) {
    M.learn.x = left + 55
    M.learn.w = M.scene.w - 56
  }
  return M
}

/**
 * The window measured for a round. From the back: the shed's wall; the platform with Mary (`who`) and the crates, each pile
 * beside its sign (./crane.js puts them there); the crane's `beam`; and the `trucks`, each with a `bed` for its crates, in the
 * `yard`.
 */
export function measure(window, { level, load }) {
  const M = benchFor(window, WHEELS[level]),
    { scene: s, top, wide, short, narrow, small, k } = M,
    floor = s.y + s.h,
    bar = top + 58,
    room = floor - bar

  /* bands, from the back to the front */
  const back =
      bar +
      (short ? 16 : room < 160 ? 12 : clamp(room * (wide ? 0.17 : 0.21), small ? 26 : 60, 170)),
    deep = short
      ? clamp(room * 0.42, 60, 220)
      : narrow
        ? clamp(Math.max(room * 0.3, Math.min(96, room * 0.4)), 50, 220)
        : clamp(room * 0.36, 96, 340),
    edge = back + deep,
    line = clamp(room * 0.03, 5, 20),
    thick = clamp(room * 0.05, 9, 34),
    under = clamp(room * 0.075, 11, 54)
  M.level = level
  M.floor = floor
  M.platform = { x: s.x, y: back, w: s.w, h: deep }
  M.edge = { x: s.x, y: edge, w: s.w, h: line }
  M.yard = { x: s.x, y: edge + line, w: s.w, h: floor - edge - line }
  M.beam = { x: s.x + 3, y: edge - under - thick, w: s.w - 6, h: thick }

  /* on the platform */
  const feet = M.beam.y - clamp(room * 0.012, 3, 8),
    whoK = Math.min((feet - bar - 2) / 122, (s.w * 0.17) / 62, 1.9),
    half = 32 * whoK
  M.who = { x: s.x + 8 + half, y: feet, k: whoK }
  /* LD-04: her words. On a wide, short window they go up between the chevron and Learn how, where there is room for them. */
  M.high = wide && M.caption.w >= 220
  // In half a folded phone's screen there is no height for them anywhere, so the crates leave them the place beside her.
  const aside = narrow && deep < 60 && s.w > 400,
    px = M.who.x + half + 10 * k + (aside ? 168 : 0),
    low = M.beam.y - 6,
    // On a small window without that they go beside her head, over the crates, in one line or in two.
    wordsY = bar + 2,
    wordsW = s.x + s.w - 6 - (M.who.x + 34 * whoK),
    under1 = wordsY + (wordsW > 285 ? 42 : 59),
    crowded = small && !M.high && back - bar < 48,
    high = crowded && low - under1 >= 26 ? Math.max(back + 6, under1) : back + (small ? 6 : 14)
  M.wordsY = wordsY
  M.crowded = crowded
  // Her longest words of a lift don't fit on one line there.
  M.terse = small && !M.high && (aside || wordsW < 236)
  // LD-45: a sign has room for the round's biggest number, whatever is on it.
  const far = load.crates > 999,
    figure = small ? clamp((low - high) * 0.36, 15, 26) : clamp((low - high) * 0.2, 26, 46),
    // The word under it, "crates" or "left".
    unit = Math.max(13, figure * 0.62)
  M.sign = {
    // The comma in a thousand takes less.
    w: Math.max(
      Math.max(
        String(load.crates).length * figure * 0.72 + (far ? figure * 0.3 : 0),
        figure * 1.5,
      ) +
        figure * 0.7,
      unit * 2.9 + figure * 0.5,
    ),
    // Where the crates leave her words the place beside her, it may stand higher than they do.
    h: Math.min(
      Math.max(figure * 1.75, figure * 0.92 + unit + 4),
      feet - (aside ? back : high) - 2,
    ),
    figure,
    unit,
    foot: feet,
    gap: small ? 7 : 16 * k,
  }
  M.sign.y = feet - clamp((low - high - M.sign.h) * 0.4, 2, small ? 9 : 24 * k) - M.sign.h
  const piles = pilesOf(level, load),
    between = small ? 16 : 40 * k,
    space = { x: px, y: high, w: s.x + s.w - (small ? 10 : 24) - px, h: low - high },
    pile = {
      w: (space.w - between * (piles.length - 1)) / piles.length - M.sign.w - M.sign.gap,
      h: space.h,
    },
    // A crate stays as big all round, so that a smaller problem looks smaller. Only where there are no more stacks it grows.
    fit = (n) => fitIn(pile, roomFor(n), small ? 15 : 24 * k, [false])
  // LD-42: a boat of a thousand or more has two sizes, and they stay as they are to the end.
  const both = far ? farIn(pile, load.crates, small ? 15 : 24 * k) : null
  M.pile = {
    ...space,
    between,
    loose: both ?? fit(Math.min(99, Math.max(...piles))),
    stacked: both ?? (load.crates > 99 ? fit(load.crates) : null),
  }

  /* TS-31: where the opening line goes, that nobody says: over the crates, or where it would cover them, over the trucks, which
     are still empty */
  if (!M.high) {
    const over = { x: px - 6, y: bar, w: s.x + s.w - px, h: small ? 27 : 48 }
    if (small && high - bar < 38)
      M.caption = { x: s.x + 14, y: M.yard.y + 6, w: s.w - 28, h: 27, low: true }
    else if (feet - 122 * whoK < M.caption.y + M.caption.h || wide) M.caption = over
  }

  /* in the yard: never two rows of trucks, because the beam is one line (LD-41) */
  const n = load.trucks,
    post = clamp(s.w * 0.03, 8, 30),
    x0 = s.x + post + 5,
    each = (s.w - (post + 5) * 2) / n,
    tall = M.yard.h - (small ? 5 : 10),
    gap = clamp(each * 0.13, 5, 20),
    w = Math.min(each - gap, clamp(tall * 0.95, 110, 300)),
    cab = clamp(tall * 0.27, Math.min(26, tall * 0.4), Math.max(30, Math.min(84, w * 0.86))),
    y = M.yard.y + 3,
    rim = clamp(w * 0.045, 3, 8)
  M.post = post
  M.gap = gap
  M.trucks = Array.from({ length: n }, (_, i) => {
    const x = x0 + each * (i + 0.5) - w / 2
    return {
      x,
      y,
      w,
      h: tall,
      mid: x + w / 2,
      bed: {
        x: x + rim + 1,
        y: y + rim + 1,
        w: w - rim * 2 - 2,
        h: tall - cab - rim * 2 - 2,
      },
      cab: { x: x + w * 0.04, y: y + tall - cab, w: w * 0.92, h: cab },
    }
  })
  // LD-42: up to a hundred on a truck there are only rows and single ones, and they are drawn as big as goes. From then on they
  // make room for stacks. Neither goes by what this load comes to, only by what a boat with as many digits could bring.
  const { bed } = M.trucks[0],
    most = mostEach(load),
    biggest = small ? 16 : 22 * k,
    all = far ? farIn(bed, most, biggest) : null
  M.loose = all ?? fitIn(bed, roomFor(Math.min(99, most)), biggest)
  M.stacked = all ?? (most > 99 ? fitIn(bed, roomFor(most), biggest) : null)
  /* a hook at rest, and the least there is between its ring and what hangs on it */
  M.ring = clamp(under * 0.16, 3, 7.5)
  M.rest = M.beam.y + thick + clamp(under * 0.38, 6, 22)
  M.sling = clamp(under * 0.4, 7, 24)
  /* how far down the lever's knob goes: a pull is a short one, a thumb needn't leave it */
  M.throw = clamp(M.lever.h * 0.36, 46, 96)
  return M
}

/** LD-45: `piles` as they stand in the middle of the platform, each beside its sign: the sign's place, and every piece. */
export function stand(M, piles) {
  const { pile: p, sign: s } = M,
    sets = piles.map((n) => {
      const pieces = n ? closeUp(setOut(n, n < 100 ? p.loose : p.stacked)) : []
      return { n, pieces, b: bounds(pieces) }
    }),
    widthOf = ({ b }) => s.w + (b.w ? s.gap + b.w : 0),
    all = sets.reduce((sum, q) => sum + widthOf(q), 0) + p.between * (sets.length - 1)
  let x = p.x + Math.max(0, (p.w - all) / 2)
  return sets.map((q) => {
    const { b } = q,
      dx = x + s.w + s.gap - b.x,
      // Not lower than its sign's stake, and in the middle where there is height to spare.
      dy = p.y + (p.h - b.h) * (M.small ? 0.8 : 0.62) - b.y,
      at = { n: q.n, x, pieces: q.pieces.map((o) => ({ ...o, x: o.x + dx, y: o.y + dy })) }
    x += widthOf(q) + p.between
    return at
  })
}

/** LD-15: the crates that are left, grown so that what is in them can be seen, with their sign beside them. */
export function grown(M, n) {
  const { pile: p, sign: s, small, k } = M
  let best = null
  for (let lines = 1; lines <= Math.min(3, n); lines++) {
    const per = Math.ceil(n / lines),
      gap = small ? 4 : 9 * k,
      size = Math.min(
        (p.w - s.w - s.gap * 1.6 - gap * (per - 1)) / per,
        (p.h - gap * (lines - 1)) / lines,
        small ? 46 : 76 * k,
      )
    if (!best || size > best.size) best = { size, per, lines, gap }
  }
  const { size, per, lines, gap } = best,
    w = per * size + (per - 1) * gap,
    h = lines * size + (lines - 1) * gap,
    x = p.x + (p.w - w - s.w - s.gap * 1.6) / 2,
    left = x + s.w + s.gap * 1.6,
    // Their feet are where the sign's are, as far as there is room.
    y = clamp(s.foot - h + (small ? 2 : 6), p.y, p.y + p.h - h)
  return {
    size,
    sign: x,
    box: { x: left, y, w, h },
    at: Array.from({ length: n }, (_, i) => ({
      x: left + (i % per) * (size + gap) + size / 2,
      y: y + Math.floor(i / per) * (size + gap) + size / 2,
    })),
  }
}
/** LD-15: the three signs in the yard, side by side, each in its own place whichever still stand. */
export function signsAt(M) {
  const { yard: y, post, small, k } = M,
    gap = small ? 6 : 18 * k,
    x = y.x + post + (small ? 7 : 16),
    room = y.w - (x - y.x) * 2,
    w = Math.min((room - gap * 2) / 3, 210 * k),
    h = clamp(y.h - (small ? 12 : 34 * k), 48, w * 0.95),
    left = x + (room - w * 3 - gap * 2) / 2,
    top = y.y + Math.max(2, (y.h - h - (small ? 6 : 14)) * 0.45)
  return [0, 1, 2].map((i) => ({ x: left + i * (w + gap), y: top, w, h }))
}

/** What the lever's knob does under a finger that has gone `dy` down, 0 at rest to 1 pulled. */
export const pulled = (M, dy) => clamp(dy / M.throw, 0, 1)
