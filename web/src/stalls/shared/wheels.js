// The counter wheels as they are drawn (specs/counter-wheels.md §2): a brass counter, one wheel for each place, and over each
// a picture of what one click of it counts. What the wheels do is in counter.ts.
import { box, clamp, INK, oval, shape, stroke, word } from './pen.js'

const PAD = 16,
  GAP = 7,
  /** The same where there is no room for more. */
  THIN = 6,
  NEAR = 6,
  ICONS = 34,
  FOOT = 14
/** CW-08: at least 56 by 96 dp, and 6 dp apart. */
const WIDE = 62,
  LEAST = 56,
  TALL = 96
/** How far apart two digits are on a wheel, against its height: a little of the ones before and after shows (CW-01). */
const PITCH = 0.6

/** CW-08: the wheels' width, the space between them and the frame round them, for `n` of them in `room`. */
function sizes(n, k, room) {
  const full = Math.max(LEAST, WIDE * k),
    total = (w, gap, pad) => n * w + (n - 1) * gap + pad * 2
  if (total(full, GAP, PAD) <= room) return { ww: full, gap: GAP, pad: PAD }
  // The wheels give way first, and then what is round them.
  const ww = clamp((room - (n - 1) * GAP - PAD * 2) / n, LEAST, full)
  if (total(ww, GAP, PAD) <= room + 0.01) return { ww, gap: GAP, pad: PAD }
  return { ww, gap: NEAR, pad: clamp((room - n * ww - (n - 1) * NEAR) / 2, THIN, PAD) }
}
/** How big the counter is with `n` wheels at a scale of `k`, no wider than `room` unless its wheels would be too small to touch. */
export function counterSize(n, k = 1, room = Infinity) {
  const { ww, gap, pad } = sizes(n, k, room),
    h = Math.max(TALL, TALL * k)
  return { w: n * ww + (n - 1) * gap + pad * 2, h: ICONS + h + FOOT }
}
/** Its wheels' windows, for a counter with its corner at (x, y). */
export function counterAt(x, y, n, k = 1, room = Infinity) {
  const { w, h } = counterSize(n, k, room),
    { ww, gap, pad } = sizes(n, k, room),
    wh = Math.max(TALL, TALL * k)
  return {
    x,
    y,
    w,
    h,
    pitch: wh * PITCH,
    wheels: Array.from({ length: n }, (_, i) => ({
      x: x + pad + i * (ww + gap),
      y: y + ICONS,
      w: ww,
      h: wh,
    })),
  }
}

/** `rolled`: where each wheel stands, in digits. `icons`: a picture for each. `lit`: the wheel under a finger. */
export function drawCounter(c, L, rolled, icons, { lit = null, off = false } = {}) {
  const { x, y, w, h } = L
  shape(c, box(x + 4, y + 7, w, h, 20), 'rgba(60,30,15,.28)')
  shape(c, box(x, y, w, h, 20), '#e0a33a', '#6d4606', 4)
  shape(c, box(x + 6, y + 5, w - 12, 10, 5), '#f7cf74')
  for (const [a, b] of [
    [10, h - 10],
    [w - 10, h - 10],
    [10, 13],
    [w - 10, 13],
  ])
    shape(c, oval(x + a, y + b, 3.4), '#fbe09a', '#6d4606', 1.6)
  L.wheels.forEach((b, i) => {
    icons[i]?.(c, b.x + b.w / 2, y + 19)
    const mid = b.y + b.h / 2,
      pos = rolled[i] ?? 0,
      window = box(b.x, b.y, b.w, b.h, 9)
    c.save()
    c.clip(window)
    const g = c.createLinearGradient(0, b.y, 0, b.y + b.h)
    for (const [at, col] of [
      [0, '#c3b08c'],
      [0.24, '#fffaf0'],
      [0.76, '#fffaf0'],
      [1, '#b39e79'],
    ])
      g.addColorStop(at, col)
    c.fillStyle = g
    c.fillRect(b.x, b.y, b.w, b.h)
    for (let d = Math.floor(pos) - 1; d <= Math.floor(pos) + 2; d++) {
      const off = pos - d, // the next digit comes down from above
        far = Math.min(1, Math.abs(off))
      if (Math.abs(off) > 1.4) continue
      c.save()
      c.globalAlpha = 1 - 0.55 * far
      c.translate(b.x + b.w / 2, mid + 2 + off * L.pitch * (1 - 0.06 * far))
      c.scale(1, 1 - 0.28 * far)
      word(c, String(((d % 10) + 10) % 10), 0, 0, Math.min(b.w * 0.92, b.h * 0.6), { fill: INK })
      c.restore()
    }
    stroke(
      c,
      `M${b.x} ${b.y + b.h * 0.17}H${b.x + b.w}M${b.x} ${b.y + b.h * 0.83}H${b.x + b.w}`,
      'rgba(109,70,6,.3)',
      1.6,
    )
    c.restore()
    shape(c, window, null, lit === i ? '#d9562f' : '#6d4606', lit === i ? 4.4 : 3.4)
  })
  if (off) shape(c, box(x + 2, y + 2, w - 4, h - 4, 18), 'rgba(169,112,60,.5)')
}
