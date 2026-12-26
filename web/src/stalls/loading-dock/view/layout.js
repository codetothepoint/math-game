// Where everything at Loading Dock goes, in CSS pixels, for any window (specs/stalls/w04-loading-dock.md LD-40 to LD-42). Pure:
// no drawing, no document. What is drawn and what can be touched both come from here.
import { benchAt } from '../../shared/bench.js'
import { clamp } from '../../shared/pen.js'
import { mostEach, WHEELS } from '../logic/index.ts'
import { fitIn, roomFor } from './pieces.js'

/** How far down the lever's knob goes, against its box. */
export const THROW = 0.42

/**
 * The window measured for a round. From the back: the shed's wall; the platform with Mary (`who`), the crates (`pile`) and the
 * coal (`bin`); the crane's `beam`; and the `trucks`, each with a `bed` for its crates, in the `yard`.
 */
export function measure(window, { level, load }, after = false) {
  const { H } = window,
    M = benchAt(window, WHEELS[level], {
      after,
      lever: 62,
      beside: true,
      sheet: clamp(128 + (H - 640) * 0.12, 128, 160),
    }),
    { scene: s, top, wide, narrow, k } = M,
    floor = s.y + s.h,
    bar = top + 58,
    room = floor - bar,
    small = wide || narrow

  /* bands, from the back to the front */
  const back = bar + (wide ? 18 : clamp(room * 0.21, 26, 170)),
    deep = clamp(room * (wide ? 0.37 : 0.3), 96, 220),
    edge = back + deep,
    line = clamp(room * 0.03, 7, 20),
    thick = clamp(room * 0.05, 12, 34),
    under = clamp(room * 0.075, 13, 54)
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
  const bw = clamp(s.w * 0.15, 54, 118),
    bh = Math.min(bw * 0.62, feet - back - 4)
  M.bin = { x: s.x + s.w - 10 - bw, y: feet - bh, w: bw, h: bh }
  const px = M.who.x + half + 8 * k,
    pile = {
      x: px,
      y: back + 6,
      w: M.bin.x - 10 * k - px,
      h: M.beam.y - 6 - back - 6,
    }
  // Once there are no more stacks, the rest are drawn bigger.
  const fit = (n) => fitIn(pile, roomFor(n), small ? 13 : 17 * k, [false])
  M.pile = {
    ...pile,
    loose: fit(Math.min(99, load.crates)),
    stacked: load.crates > 99 ? fit(load.crates) : null,
  }
  // On a small window the opening line goes beside her head.
  if (!wide && feet - 122 * whoK < M.caption.y + M.caption.h)
    M.caption = { x: px - 4, y: top + 62, w: s.x + s.w - px - 2, h: 26 }

  /* in the yard: never two rows of trucks, because the beam is one line (LD-41) */
  const n = load.trucks,
    post = clamp(s.w * 0.03, 8, 30),
    x0 = s.x + post + 5,
    each = (s.w - (post + 5) * 2) / n,
    tall = M.yard.h - (small ? 5 : 10),
    gap = clamp(each * 0.13, 5, 20),
    w = Math.min(each - gap, clamp(tall * 0.95, 110, 260)),
    cab = clamp(tall * 0.27, 26, Math.max(30, Math.min(74, w * 0.86))),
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
