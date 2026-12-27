// Learn how at Warehouse Floor (specs/stalls/w04-warehouse-floor.md WF-31): sheets of stamps, torn along their holes, so that
// no step works a round (TS-35).
import { LILAC, makeLesson, sumLine } from '../../shared/lesson-sheet.js'
import { box, clamp, ease, INK, oval, shape, stroke, widthOf, word } from '../../shared/pen.js'
import { LABEL, LESSON } from '../logic/index.ts'

const PAPER = '#fffdf6',
  EDGE = '#8b5fa8',
  STAMP = ['#c9a9e6', '#f3b0c3'],
  TINTS = ['#6d4b9a', '#b8456a', '#2f7fb5', '#b36a12'],
  WORD = '#c23b14'

/** One stamp: a flower or a little boat, in turns. */
function stamp(c, x, y, u, odd) {
  const m = u * 0.13
  shape(c, box(x + m, y + m, u - m * 2, u - m * 2, u * 0.08), STAMP[odd ? 1 : 0])
  if (u < 13) return
  const X = x + u / 2,
    Y = y + u / 2
  if (odd) {
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2
      shape(c, oval(X + Math.cos(a) * u * 0.13, Y + Math.sin(a) * u * 0.13, u * 0.1), '#fff')
    }
    shape(c, oval(X, Y, u * 0.075), '#fbc84a')
  } else {
    shape(
      c,
      `M${X - u * 0.22} ${Y + u * 0.07}h${u * 0.44}l${-u * 0.09} ${u * 0.13}h${-u * 0.26}z`,
      '#fff',
    )
    shape(c, `M${X} ${Y + u * 0.02}v${-u * 0.26}l${u * 0.18} ${u * 0.26}z`, '#fff')
  }
}
/** A piece of a sheet, `from` its place in the whole sheet, with the holes along every edge. */
function sheet(c, x, y, cols, rows, u, from = [0, 0]) {
  shape(c, box(x + 2, y + 4, cols * u, rows * u, 2), 'rgba(60,30,60,.2)')
  shape(c, box(x, y, cols * u, rows * u, 2), PAPER, EDGE, 1.8)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      stamp(c, x + i * u, y + j * u, u, (i + from[0] + j + from[1]) % 2)
  c.save()
  c.setLineDash([0.1, Math.max(3.4, u * 0.2)])
  let holes = ''
  for (let i = 1; i < cols; i++) holes += `M${x + i * u} ${y + 2}v${rows * u - 4}`
  for (let j = 1; j < rows; j++) holes += `M${x + 2} ${y + j * u}h${cols * u - 4}`
  stroke(c, holes, 'rgba(110,75,140,.55)', Math.max(1.4, u * 0.07))
  c.restore()
}
/** What a torn piece has in it: its own sides, across × down, and how many stamps that is, as in a part of the floor (WF-07). */
function count(c, { n, sides, x, y, w, h }, tint, alpha) {
  if (alpha <= 0) return
  const over = h >= 54,
    cx = x + w / 2,
    cy = y + h / 2,
    halo = '#fff',
    label = clamp(Math.min(h, w) * 0.16, 13, 22),
    size = over ? clamp(Math.min(h * 0.42, w * 0.5), 15, 56) : clamp(h * 0.6, 15, 30),
    text = sides.join(widthOf(c, sides.join(' × '), label) < w - 6 ? ' × ' : '×')
  c.save()
  c.globalAlpha *= alpha
  if (over) {
    const all = label * 1.1 + size
    word(c, text, cx, cy - all / 2 + label * 0.55, label, { halo, hw: label * 0.4 })
    word(c, String(n), cx, cy + all / 2 - size * 0.45, size, { fill: tint, halo, hw: size * 0.26 })
  } else {
    const a = widthOf(c, text, label),
      b = widthOf(c, String(n), size),
      x0 = cx - (a + b + size * 0.5) / 2
    word(c, text, x0 + a / 2, cy + 1, label, { halo, hw: label * 0.4 })
    word(c, String(n), x0 + a + size * 0.5 + b / 2, cy + 1, size, {
      fill: tint,
      halo,
      hw: size * 0.26,
    })
  }
  c.restore()
}
/** How long a whole side is, on a line along it with a mark at each end, as on the floor (WF-01). */
function side(c, n, x0, y0, x1, y1, size) {
  const flat = y0 === y1,
    mx = (x0 + x1) / 2,
    my = (y0 + y1) / 2,
    e = 6
  stroke(
    c,
    flat
      ? `M${x0} ${y0 - e}v${e * 2}M${x0} ${y0}H${x1}M${x1} ${y0 - e}v${e * 2}`
      : `M${x0 - e} ${y0}h${e * 2}M${x0} ${y0}V${y1}M${x0 - e} ${y1}h${e * 2}`,
    INK,
    2.6,
  )
  const w = widthOf(c, String(n), size) + 10
  shape(c, box(mx - w / 2, my - size * 0.66, w, size * 1.3, 4), LILAC)
  word(c, String(n), mx, my + 1, size)
}

/** `step(i)`: how far the i-th thing of the drawing has come, 0 to 1. */
function art(c, page, a, step) {
  const words = clamp(a.w / 22, 15, 26),
    tag = words * 1.5
  if (page === 0) {
    const u = Math.min((a.w - tag - 14) / 12, (a.h - tag - 14) / 6, 44),
      x = a.x + tag * 0.7 + (a.w - tag - u * 12) / 2,
      y = a.y + tag * 0.7 + (a.h - tag - u * 6) / 2
    // row by row
    const rows = Math.max(1, Math.round(6 * step(0, 1500)))
    sheet(c, x, y, 12, rows, u)
    side(c, 12, x, y - tag * 0.55, x + 12 * u, y - tag * 0.55, words)
    if (rows === 6) side(c, 6, x - tag * 0.55, y, x - tag * 0.55, y + 6 * u, words)
    return
  }
  // The pieces of the torn sheet, each with where it starts and how many stamps it has.
  const down = page === 2,
    half = page === 3,
    cuts = half ? [15] : page === 1 ? [10, 2] : [10, 5],
    rows = half ? [6, 6] : down ? [10, 2] : [6],
    W = cuts.reduce((p, q) => p + q),
    H = rows.reduce((p, q) => p + q),
    foot = words * 1.9,
    u = Math.min((a.w - tag - 34) / W, (a.h - tag - foot - 26) / H, 40),
    tear = ease(step(1, 700)),
    gx = cuts.length > 1 ? 22 * tear : 0,
    gy = rows.length > 1 ? 18 * tear : 0,
    x0 = a.x + tag * 0.7 + (a.w - tag - W * u - 22 * (cuts.length - 1)) / 2,
    y0 = a.y + tag * 0.7 + (a.h - tag - foot - H * u - 18 * (rows.length - 1)) / 2
  let y = y0,
    fy = 0,
    k = 0
  const parts = []
  rows.forEach((h) => {
    let x = x0,
      fx = 0
    cuts.forEach((w) => {
      sheet(c, x, y, w, h, u, [fx, fy])
      parts.push({ n: w * h, sides: [w, h], x, y, w: w * u, h: h * u })
      x += w * u + gx
      fx += w
    })
    y += h * u + gy
    fy += h
  })
  const across = W * u + gx * (cuts.length - 1),
    deep = H * u + gy * (rows.length - 1)
  side(c, W, x0, y0 - tag * 0.55, x0 + across, y0 - tag * 0.55, words)
  side(c, H, x0 - tag * 0.55, y0, x0 - tag * 0.55, y0 + deep, words)
  parts.forEach((p) => count(c, p, TINTS[k], step(2 + k++ * 0.4, 300)))
  // and the sum under it
  const sum = parts.map((p) => p.n),
    total = String(sum.reduce((p, q) => p + q)),
    signed = (n, i) => [...(i ? [['+', INK]] : []), [String(n), TINTS[i]]]
  c.save()
  c.globalAlpha *= step(3.4, 300)
  sumLine(
    c,
    [...sum.flatMap(signed), ['=', INK], [total, WORD]],
    a.x + a.w / 2,
    y0 + H * u + (rows.length > 1 ? 18 : 0) + foot * 0.62,
    words * 1.15,
    a.w - 16,
  )
  c.restore()
}

/** Draws one step for a window, and says where its buttons are. */
export const drawLesson = makeLesson({ pages: LESSON, label: LABEL, art })
