// Where everything at Loading Dock goes, in CSS pixels, for any window (specs/stalls/w04-loading-dock.md LD-40 to LD-42). Pure:
// no drawing, no document. What is drawn and what can be touched both come from here.
import { benchAt } from '../../shared/bench.js'
import { clamp } from '../../shared/pen.js'
import { mostEach, WHEELS } from '../logic/index.ts'
import { bounds, fitIn, roomFor, setOut } from './pieces.js'

/** How far down the lever's knob goes, against its box. */
export const THROW = 0.42

/**
 * The window measured for a round. From the back: the shed's wall; the platform with Mary (`who`), the `sign` that says how many
 * crates are left, the crates (`pile`, from `heap` on) and the coal (`bin`); the crane's `beam`; and the `trucks`, each with a
 * `bed` for its crates, in the `yard`.
 */
export function measure(window, { level, load }, after = false) {
  const { H } = window,
    M = benchAt(window, WHEELS[level], {
      after,
      lever: 62,
      beside: true,
      sheet: clamp(128 + (H - 640) * (H < 640 ? 0.19 : 0.12), 92, 160),
    }),
    { scene: s, top, wide, narrow, k } = M,
    floor = s.y + s.h,
    bar = top + 58,
    room = floor - bar,
    small = wide || narrow

  /* bands, from the back to the front */
  const back = bar + (wide ? 18 : room < 160 ? 14 : clamp(room * 0.21, 26, 170)),
    deep = wide
      ? clamp(room * 0.42, 60, 220)
      : clamp(Math.max(room * 0.3, Math.min(96, room * 0.4)), 50, 220),
    edge = back + deep,
    line = clamp(room * 0.03, 5, 20),
    thick = clamp(room * 0.05, 9, 34),
    under = clamp(room * 0.075, 11, 54)
  M.floor = floor
  M.small = small
  M.platform = { x: s.x, y: back, w: s.w, h: deep }
  M.edge = { x: s.x, y: edge, w: s.w, h: line }
  M.yard = { x: s.x, y: edge + line, w: s.w, h: floor - edge - line }
  M.beam = { x: s.x + 3, y: edge - under - thick, w: s.w - 6, h: thick }

  /* on the platform */
  const feet = M.beam.y - clamp(room * 0.012, 3, 8),
    whoK = Math.min((feet - bar - 2) / 122, (s.w * 0.17) / 62, 1.6),
    half = 32 * whoK
  M.who = { x: s.x + 8 + half, y: feet, k: whoK }
  const bw = clamp(s.w * 0.15, 44, 118),
    bh = Math.min(bw * 0.62, feet - back - 4)
  M.bin = { x: s.x + s.w - 10 - bw, y: feet - bh, w: bw, h: bh }
  const px = M.who.x + half + 8 * k,
    low = M.beam.y - 6,
    // On a small window what she says goes beside her head, over the crates: in one line, or in two where that is too narrow.
    wordsY = bar + 3,
    wordsW = s.x + s.w - 6 - (M.who.x + 34 * whoK),
    under1 = wordsY + (wordsW > 285 || (wordsW > 240 && edge - low > 34) ? 42 : 59),
    high = small && low - under1 >= 26 ? Math.max(back + 6, under1) : back + 6,
    // LD-45: the sign has room for the round's biggest number, whatever is left.
    figure = small ? clamp((low - high) * 0.34, 14, 19) : 24 * k,
    sign = {
      w: String(load.crates).length * figure * 0.62 + figure * 0.8,
      h: Math.min(figure * 1.95, feet - back - 3),
      figure,
      foot: feet,
    },
    column = sign.w + (small ? 7 : 14 * k),
    space = M.bin.x - 10 * k - px,
    pile = { x: px + column, y: high, w: space - column, h: low - high }
  M.wordsY = wordsY
  // Once there are no more stacks, the rest are drawn bigger.
  const fit = (n) => fitIn(pile, roomFor(n), small ? 13 : 17 * k, [false])
  M.pile = {
    ...pile,
    loose: fit(Math.min(99, load.crates)),
    stacked: load.crates > 99 ? fit(load.crates) : null,
  }
  // The sign and the crates stand in the middle as the round opens, and the sign stays there. What is left stands beside it.
  const widthOf = (n) => bounds(setOut(n, n < 100 ? M.pile.loose : M.pile.stacked)).w,
    hundreds = Math.floor(load.crates / 100) * 100,
    widest = Math.max(
      ...[load.crates, Math.min(99, load.crates), hundreds - 1].filter((n) => n > 0).map(widthOf),
    )
  M.heap = clamp(
    px + column + (space - column - widthOf(load.crates)) / 2,
    pile.x,
    Math.max(pile.x, pile.x + pile.w - widest),
  )
  const stake = clamp((low - high - sign.h) * 0.5, 2, small ? 8 : 20 * k)
  M.sign = { ...sign, x: M.heap - column, y: feet - stake - sign.h }
  // On a small window the opening line goes beside her head too, or where the crates are too near for it, over the trucks, which
  // are still empty.
  const beside = { x: px - 6, y: top + 58, w: s.x + s.w - px, h: 27 }
  if (small && high - beside.y < 38)
    M.caption = { x: s.x + 14, y: M.yard.y + 6, w: s.w - 28, h: 27 }
  else if (wide ? M.caption.w < 240 : feet - 122 * whoK < M.caption.y + M.caption.h)
    M.caption = beside

  /* in the yard: never two rows of trucks, because the beam is one line (LD-41) */
  const n = load.trucks,
    post = clamp(s.w * 0.03, 8, 30),
    x0 = s.x + post + 5,
    each = (s.w - (post + 5) * 2) / n,
    tall = M.yard.h - (small ? 5 : 10),
    gap = clamp(each * 0.13, 5, 20),
    w = Math.min(each - gap, clamp(tall * 0.95, 110, 260)),
    cab = clamp(tall * 0.27, Math.min(26, tall * 0.4), Math.max(30, Math.min(74, w * 0.86))),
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
    biggest = small ? 16 : 20 * k
  M.loose = fitIn(bed, roomFor(Math.min(99, most)), biggest)
  M.stacked = most > 99 ? fitIn(bed, roomFor(most), biggest) : null
  /* a hook at rest, and the least there is between its ring and what hangs on it */
  M.ring = clamp(under * 0.16, 3, 7.5)
  M.rest = M.beam.y + thick + clamp(under * 0.38, 6, 22)
  M.sling = clamp(under * 0.4, 7, 24)
  return M
}

/** What the lever's knob does under a finger that has gone `dy` down, 0 at rest to 1 pulled. */
export const pulled = (M, dy) => clamp(dy / (M.lever.h * THROW), 0, 1)
