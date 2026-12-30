// The bench a player works at in the port's stalls (specs/stalls/w04-warehouse-floor.md WF-40): the docket, the counter wheels
// and Submit, and the top bar over the scene, for any window, in CSS pixels. Pure: no drawing, no document.
import { buttonsAt, footOf, submitAt } from '../../tools/place.ts'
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
 * stand where Submit was. The notepad has the window's corner until then (TS-59). Loading Dock, that has a lever and no Submit, sets out a bench of its own.
 */
export function benchAt({ W, H, safe }, wheels, { after = false } = {}) {
  const left = safe.left,
    right = W - safe.right,
    top = safe.top,
    foot = H - safe.bottom
  const wide = H < 480 && W > H * 1.2,
    big = clamp(Math.min(W / 800, H / 832), 0.92, 1.35),
    // Beside the bench's wheels and its button, the docket has at least this.
    group = Math.min(right - left - 24, 940 * big),
    [pad] = buttonsAt(W, H, safe, 1, 54),
    spare = group - (122 + 14 + 18) * big - 200,
    narrow = !wide && (right - left < 600 || counterSize(wheels, big, 0).w > spare),
    k = wide || narrow ? 1 : big,
    // Upright, the wheels stand at the notepad's left. Five of them leave it no room there on the narrowest phones: they go over it.
    beside = pad.x - 6 - left - 2,
    over = narrow && counterSize(wheels, k, 0).w > beside,
    // CW-08: the wheels are narrower before the job is.
    size = counterSize(
      wheels,
      k,
      wide ? Math.max(W * 0.3, 252) : narrow ? (over ? right - left - 4 : beside) : spare,
    ),
    many = wheels > 3,
    small = right - left < 400
  // The docket's writing goes close to its edges where more is written on a small one.
  const M = { W, H, safe, left, right, top, foot, wide, narrow, k, tight: many && (wide || narrow) }
  M.pad = pad
  if (wide) {
    const w = Math.max(252, size.w),
      x = right - w - 8
    M.desk = { x: x - 10, y: 0, w: W - x + 10, h: H }
    const low = footOf(W, H, safe),
      tall = Math.min(56, 66 - low)
    M.go = after
      ? { x: x + w / 2 + 4, y: foot - 64, w: w / 2 - 4, h: 56 }
      : { x, y: foot - low - tall, w: pad.x - 8 - x, h: tall }
    M.pad = { ...pad, y: M.go.y, h: tall }
    M.again = { x, y: foot - 64, w: w / 2 - 4, h: 56 }
    const cy = foot - 72 - size.h
    M.counter = counterAt(x + (w - size.w) / 2, cy, wheels, k, size.w)
    // Under the menu button where there is height for it, beside it where there isn't.
    const under = cy - 14 - (top + 66) >= 100
    M.docket = under
      ? { x, y: top + 66, w, h: cy - 14 - (top + 66) }
      : { x, y: top + 12, w: w - 56, h: cy - 14 - (top + 12) }
    M.scene = { x: left, y: top, w: x - 10 - left, h: foot - top }
  } else if (narrow) {
    const sheet = over ? 100 : wheels > 4 ? 126 : 116,
      [head, gap] = many && H < 700 ? [14, 9] : [16, 14],
      row = over ? foot - pad.y : 0,
      h = head + sheet + gap + size.h + gap + row,
      y = foot - h,
      bw = many && small ? 100 : 116,
      [nh, ah, between] = [60, 50, 8],
      both = nh + between + ah
    M.desk = { x: 0, y, w: W, h: H - y }
    M.docket = {
      x: left + 10,
      y: y + head + 2,
      w: right - left - (over ? 20 : bw + 28),
      h: sheet - 4,
    }
    const bx = right - 10 - bw,
      by = y + head - 2 + (sheet - both) / 2 + 1
    M.go = { x: bx, y: after ? by : by + (both - 64) / 2, w: bw, h: after ? nh : 62 }
    M.again = { x: bx, y: by + nh + between, w: bw, h: ah }
    if (over) {
      M.go = after ? { x: bx, y: pad.y, w: bw, h: 54 } : submitAt(W, H, safe, 54, 180)
      M.again = { x: bx - 8 - bw, y: pad.y + 2, w: bw, h: ah }
    }
    const middle = (left + right - size.w) / 2
    M.counter = counterAt(
      over ? middle : Math.min(middle, pad.x - 6 - size.w),
      y + head + sheet + gap,
      wheels,
      k,
      size.w,
    )
    M.scene = { x: left, y: top, w: right - left, h: y - top }
  } else {
    const h = size.h + 34 * k,
      y = foot - h,
      x0 = (left + right - group) / 2,
      bw = 122 * k
    M.desk = { x: 0, y, w: W, h: H - y }
    const bx = x0 + group - bw,
      gh = 66 * k,
      ah = Math.max(50, 52 * k),
      cy = y + 20 * k
    // Over the notepad, where it isn't beside it.
    const least = bx + bw > pad.x - 8 ? pad.y - 12 - gh : Infinity
    M.go = { x: bx, y: after ? cy + 4 : Math.min(cy + (size.h - gh) / 2, least), w: bw, h: gh }
    M.again = { x: bx, y: cy + 4 + gh + 12, w: bw, h: ah }
    M.counter = counterAt(bx - 14 * k - size.w, cy, wheels, k, size.w)
    M.docket = { x: x0, y: cy, w: M.counter.x - 18 * k - x0, h: size.h }
    M.scene = { x: left, y: top, w: right - left, h: y - top }
  }

  return topBarAt(M)
}

/** The top bar over a stall's scene, for a bench of any shape: Learn how between the chevron and the menu button (GF-20). */
export function topBarAt(M) {
  const { left, right, top, wide, narrow, H, scene } = M,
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
