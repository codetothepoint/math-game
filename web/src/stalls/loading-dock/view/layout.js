// Where everything at Loading Dock goes, in CSS pixels, for any window (specs/stalls/w04-loading-dock.md LD-40 to LD-45). Pure:
// no drawing, no document. What is drawn and what can be touched both come from here.
import { topBarAt } from '../../shared/bench.js'
import { clamp } from '../../shared/pen.js'
import { counterAt, counterSize } from '../../shared/wheels.js'
import { mostEach, pilesOf, WHEELS } from '../logic/index.ts'
import { bounds, fitIn, roomFor, setOut } from './pieces.js'

/**
 * The bench: the docket, the wheels and the big lever, and what is left for the dock. On a window wider than it is tall it is a
 * column at the right, with the docket on top; else it is at the bottom. Once loading is finished the two buttons for what comes
 * next are where the wheels and the lever were.
 */
function benchFor({ W, H, safe }, wheels) {
  const left = safe.left,
    right = W - safe.right,
    top = safe.top,
    foot = H - safe.bottom,
    wide = W > H * 1.2,
    short = wide && H < 560,
    narrow = !wide && right - left < 600,
    small = short || narrow
  const k = wide
    ? clamp(Math.min(W / 915, H / 412), 0.9, 2)
    : narrow
      ? right - left < 340
        ? 0.9
        : 1
      : clamp(Math.min(W / 800, H / 832), 0.92, 1.35)
  const M = { W, H, safe, left, right, top, foot, wide, short, narrow, small, k }
  /** The wheels and the lever in a box, feet together, with the lever as wide as is left. */
  const works = (b, size, wk, gap) => {
    M.counter = counterAt(b.x, b.y + b.h - size.h, wheels, wk)
    M.lever = { x: b.x + size.w + gap, y: b.y, w: b.w - size.w - gap, h: b.h }
    const gone = 0.58
    M.go = { x: b.x, y: b.y, w: b.w, h: b.h * gone - 4 }
    M.again = { x: b.x, y: b.y + b.h * gone + 4, w: b.w, h: b.h * (1 - gone) - 4 }
  }
  if (wide) {
    // With two wheels there is room for bigger ones, and the column stays as wide.
    const gap = 10 * k,
      w = counterSize(3, k).w + gap + (k < 1 ? 76 : 92 * k),
      wk = wheels < 3 ? k * 1.15 : k,
      size = counterSize(wheels, wk),
      h = clamp(H * 0.4, size.h, size.h * 1.18),
      x = right - w - 10,
      y = foot - 10 - h
    M.desk = { x: x - 10, y: 0, w: W - x + 10, h: H }
    works({ x, y, w, h }, size, wk, gap)
    // Beside the menu button on a short window, where it is taller, and under it where there is height for both.
    const dy = short ? top + 14 : top + 70
    M.docket = {
      x,
      y: dy,
      w: short ? w - 56 : w,
      h: Math.min(y - (short ? 12 : 22) - dy, short ? H : w * 1.05),
    }
    M.scene = { x: left, y: top, w: x - 10 - left, h: foot - top }
  } else if (narrow) {
    const sheet = clamp(H * 0.21, 88, 210),
      size = counterSize(wheels, k),
      room = right - left - 20,
      gap = 10 * k,
      w = Math.min(room, size.w + gap + 170),
      h = 14 + sheet + 10 + size.h + 10,
      y = foot - h
    M.desk = { x: 0, y, w: W, h: H - y }
    M.docket = { x: left + 10, y: y + 14, w: room, h: sheet }
    works({ x: left + 10 + (room - w) / 2, y: y + 24 + sheet, w, h: size.h }, size, k, gap)
    M.scene = { x: left, y: top, w: right - left, h: y - top }
  } else {
    const size = counterSize(wheels, k),
      h = Math.max(size.h, 196 * k),
      y = foot - h - 34 * k,
      w = Math.min(right - left - 24, 1000 * k),
      x = (left + right - w) / 2,
      by = size.w + 12 * k + 124 * k
    M.desk = { x: 0, y, w: W, h: H - y }
    works({ x: x + w - by, y: y + 20 * k, w: by, h }, size, k, 12 * k)
    M.docket = { x, y: y + 20 * k, w: w - by - 18 * k, h }
    M.scene = { x: left, y: top, w: right - left, h: y - top }
  }
  return topBarAt(M)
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
  const px =
      M.who.x +
      half +
      10 * k +
      // In half a folded phone's screen there is no height for them anywhere, so the crates leave them the place beside her.
      (narrow && deep < 60 && s.w > 400 ? 168 : 0),
    low = M.beam.y - 6,
    // On a small window without that they go beside her head, over the crates, in one line or in two.
    wordsY = bar + 2,
    wordsW = s.x + s.w - 6 - (M.who.x + 34 * whoK),
    under1 = wordsY + (wordsW > 285 || (wordsW > 240 && edge - low > 34) ? 42 : 59),
    crowded = small && !M.high && back - bar < 48,
    high = crowded && low - under1 >= 26 ? Math.max(back + 6, under1) : back + (small ? 6 : 14)
  M.wordsY = wordsY
  M.crowded = crowded
  // LD-45: a sign has room for the round's biggest number, whatever is on it.
  const figure = small ? clamp((low - high) * 0.36, 15, 26) : clamp((low - high) * 0.2, 26, 46)
  M.sign = {
    w: Math.max(String(load.crates).length * figure * 0.72, figure * 1.5) + figure * 0.7,
    h: Math.min(figure * 1.75, feet - high - 2),
    figure,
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
  M.pile = {
    ...space,
    between,
    loose: fit(Math.min(99, Math.max(...piles))),
    stacked: load.crates > 99 ? fit(load.crates) : null,
  }

  /* TS-31: where the opening line goes, that nobody says: over the crates, or where it would cover them, over the trucks, which
     are still empty */
  if (!M.high) {
    const over = { x: px - 6, y: bar, w: s.x + s.w - px, h: small ? 27 : 48 }
    if (small && high - bar < 38) M.caption = { x: s.x + 14, y: M.yard.y + 6, w: s.w - 28, h: 27 }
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
  // make room for stacks. Neither goes by what this load comes to, only by what the level could bring.
  const { bed } = M.trucks[0],
    most = mostEach(level, n),
    biggest = small ? 16 : 22 * k
  M.loose = fitIn(bed, roomFor(Math.min(99, most)), biggest)
  M.stacked = most > 99 ? fitIn(bed, roomFor(most), biggest) : null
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
      const pieces = n ? setOut(n, n < 100 ? p.loose : p.stacked) : []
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

/** What the lever's knob does under a finger that has gone `dy` down, 0 at rest to 1 pulled. */
export const pulled = (M, dy) => clamp(dy / M.throw, 0, 1)
