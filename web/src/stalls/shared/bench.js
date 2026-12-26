// The bench a player works at in both of the port's stalls (specs/stalls/w04-warehouse-floor.md WF-40,
// specs/stalls/w04-loading-dock.md LD-40): the docket, the counter wheels and Submit, and the top bar over the scene, for any
// window, in CSS pixels. Pure: no drawing, no document.
import { clamp } from './pen.js'
import { counterAt, counterSize } from './wheels.js'

/** The side of a finger (GF-31). */
export const FINGER = 48
/** A finger that goes further than this is not tapping. */
export const TAP = 7
/** A tap that slides up to this far on something that can only be tapped is still a tap. */
export const SLIP = 12

export const inside = (p, b, m = 0) =>
  p.x >= b.x - m && p.x <= b.x + b.w + m && p.y >= b.y - m && p.y <= b.y + b.h + m
/** How much of one box another covers. */
export const over = (a, b) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y))

/**
 * The window measured: `desk` is the bench, `scene` what is left for the job. `after` is once the result shows, when two buttons
 * stand where Submit was. `lever` is the width of a lever to the right of the wheels, 0 for none. `sheet` is how tall the
 * docket's row is where it shares one with the buttons, and `beside` keeps the docket beside the menu button on a wide, short
 * window, where it is taller than under it.
 */
export function benchAt(
  { W, H, safe },
  wheels,
  { after = false, lever = 0, sheet = 116, beside = false } = {},
) {
  const left = safe.left,
    right = W - safe.right,
    top = safe.top,
    foot = H - safe.bottom
  const wide = H < 480 && W > H * 1.2,
    narrow = !wide && right - left < 600,
    k = wide || narrow ? 1 : clamp(Math.min(W / 800, H / 832), 0.92, 1.35)
  const M = { W, H, safe, left, right, top, foot, wide, narrow, k },
    size = counterSize(wheels, k),
    arm = lever * k,
    space = lever ? 10 * k : 0,
    /** The wheels, and the lever beside them. */
    works = (x, y) => {
      M.counter = counterAt(x, y, wheels, k)
      M.lever = lever ? { x: x + size.w + space, y, w: arm, h: size.h } : null
    }
  if (wide) {
    const w = Math.max(252, size.w + space + arm),
      x = right - w - 8
    M.desk = { x: x - 10, y: 0, w: W - x + 10, h: H }
    M.go = { x: x + (after ? w / 2 + 4 : 0), y: foot - 64, w: after ? w / 2 - 4 : w, h: 56 }
    M.again = { x, y: foot - 64, w: w / 2 - 4, h: 56 }
    const cy = foot - 72 - size.h
    works(x + (w - size.w - space - arm) / 2, cy)
    // Under the menu button where there is height for it, beside it where there isn't.
    const under = !beside && cy - 14 - (top + 66) >= 100
    M.docket = under
      ? { x, y: top + 66, w, h: cy - 14 - (top + 66) }
      : { x, y: top + 12, w: w - 56, h: cy - 14 - (top + 12) }
    M.scene = { x: left, y: top, w: x - 10 - left, h: foot - top }
  } else if (narrow) {
    // Where the docket's row is lower than the two buttons, all of it stands closer.
    const close = sheet < 105,
      [head, gap] = close ? [12, 8] : [16, 14],
      h = head + sheet + gap + size.h + gap,
      y = foot - h,
      bw = 116,
      [nh, ah, between] = close ? [48, 48, 4] : [60, 50, 8],
      both = nh + between + ah
    M.desk = { x: 0, y, w: W, h: H - y }
    M.docket = { x: left + 10, y: y + head + 2, w: right - left - bw - 28, h: sheet - 4 }
    const bx = right - 10 - bw,
      by = y + head - 2 + (sheet - both) / 2 + 1
    M.go = { x: bx, y: after ? by : by + (both - 64) / 2, w: bw, h: after ? nh : 62 }
    M.again = { x: bx, y: by + nh + between, w: bw, h: ah }
    works((left + right - size.w - space - arm) / 2, y + head + sheet + gap)
    M.scene = { x: left, y: top, w: right - left, h: y - top }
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
    works(bx - 14 * k - size.w - space - arm, cy)
    M.docket = { x: x0, y: cy, w: M.counter.x - 18 * k - x0, h: size.h }
    M.scene = { x: left, y: top, w: right - left, h: y - top }
  }

  /* the top bar: Learn how between the chevron and the menu button (GF-20) */
  const { scene } = M,
    // The narrower one where the other would come under the chevron's finger.
    lw = (narrow && right - left < 380) || (wide && scene.w < 256) ? 168 : 190
  M.menuRight = 4
  M.menuBottom = wide ? H : M.desk.y
  M.learn = {
    x: wide ? scene.x + scene.w - lw - 6 : (left + right - lw) / 2,
    y: top + 5,
    w: lw,
    h: 50,
  }
  /* where a line that nobody says goes: beside Learn how, or under it */
  M.caption = wide
    ? { x: left + 62, y: top + 6, w: M.learn.x - left - 72, h: 48 }
    : { x: left + 14, y: top + 64, w: right - left - 28, h: 48 }
  return M
}

/** CW-03: the wheel a finger is on, and which way a tap there turns it. Null where it is on none. */
export function wheelAt(counter, p) {
  if (p.y < counter.y || p.y > counter.y + counter.h) return null
  const wheel = counter.wheels.findIndex((b) => p.x >= b.x - 3.5 && p.x < b.x + b.w + 3.5)
  if (wheel < 0) return null
  const b = counter.wheels[wheel]
  return { wheel, by: p.y < b.y + b.h / 2 ? 1 : -1 }
}
