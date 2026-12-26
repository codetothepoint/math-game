// Learn how at Warehouse Floor (specs/stalls/w04-warehouse-floor.md WF-31): sheets of stamps, torn along their holes, so that
// no step works a round (TS-35). `drawLesson` draws one step for a window and says where its buttons are.
import { panelFrame } from '../../shared/lesson-panel.js'
import {
  at,
  box,
  button,
  clamp,
  ease,
  INK,
  oval,
  PLAIN,
  PRINT,
  shape,
  stroke,
  widthOf,
  word,
  wrapped,
} from '../../shared/pen.js'
import { LABEL, LESSON } from '../logic/index.ts'

/** How long a step's drawing moves. */
export const LESSON_MS = 2600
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
const count = (c, n, x, y, w, h, tint, alpha, most = 64) => {
  if (alpha <= 0) return
  const size = clamp(Math.min(h * 0.6, w * 0.5), 15, most)
  c.save()
  c.globalAlpha *= alpha
  word(c, String(n), x + w / 2, y + h / 2 + 1, size, { fill: tint, halo: '#fff', hw: size * 0.26 })
  c.restore()
}
/** How long a side is, on a bracket along it. */
function side(c, n, x0, y0, x1, y1, size) {
  const flat = y0 === y1,
    mx = (x0 + x1) / 2,
    my = (y0 + y1) / 2,
    e = 6
  stroke(
    c,
    flat ? `M${x0} ${y0 + e}v${-e}H${x1}v${e}` : `M${x0 + e} ${y0}h${-e}V${y1}h${e}`,
    INK,
    2.6,
  )
  const w = widthOf(c, String(n), size) + 10
  shape(c, box(mx - w / 2, my - size * 0.66, w, size * 1.3, 4), '#ece2f7')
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
      parts.push({ n: w * h, x, y, w: w * u, h: h * u })
      x += w * u + gx
      fx += w
    })
    y += h * u + gy
    fy += h
  })
  let x = x0
  cuts.forEach((w) => {
    side(c, w, x, y0 - tag * 0.55, x + w * u, y0 - tag * 0.55, words)
    x += w * u + gx
  })
  y = y0
  rows.forEach((h) => {
    side(c, h, x0 - tag * 0.55, y, x0 - tag * 0.55, y + h * u, words)
    y += h * u + gy
  })
  parts.forEach((p) => count(c, p.n, p.x, p.y, p.w, p.h, TINTS[k], step(2 + k++ * 0.4, 300)))
  // and the sum under it
  const sum = parts.map((p) => p.n),
    pieces = [...sum.flatMap((n, i) => (i ? ['+', n] : [n])), '=', sum.reduce((p, q) => p + q)]
  let size = words * 1.15
  const wide = (s) => pieces.reduce((w, t) => w + widthOf(c, String(t), s) + s * 0.4, -s * 0.4)
  while (size > 13 && wide(size) > a.w - 16) size -= 0.5
  let X = a.x + (a.w - wide(size)) / 2
  const Y = y0 + H * u + (rows.length > 1 ? 18 : 0) + foot * 0.62
  c.save()
  c.globalAlpha *= step(3.4, 300)
  let n = 0
  pieces.forEach((t, i) => {
    const last = i === pieces.length - 1
    X +=
      word(c, String(t), X, Y, size, {
        align: 'left',
        fill: last ? WORD : typeof t === 'number' ? TINTS[n++] : INK,
      }) +
      size * 0.4
  })
  c.restore()
}

/** One step, `t` ms after it opened. Gives back its buttons by name. */
export function drawLesson(c, page, t, { W, H, safe }, calm, pressed = null) {
  const q = LESSON[page],
    last = page === LESSON.length - 1,
    {
      side: beside,
      left,
      right,
      nav,
      bh,
      tx,
      tw,
      buttons,
    } = panelFrame({ W, H, safe }, { back: page > 0, more: false })
  // the words, as large as leaves room for the drawing
  let fs = beside ? (H < 420 ? 20 : 24) : W > 600 ? 25 : 21,
    head,
    lines
  for (; ; fs--) {
    head = wrapped(c, q.head, beside ? tw - 44 : tw - 52, fs + 4)
    lines = wrapped(c, q.text, tw, fs, 500)
    const h = head.length * (fs + 4) * 1.2 + lines.length * fs * 1.5
    if (h < (beside ? nav - 58 : H * 0.38) || fs < 14) break
  }
  const hs = (fs + 4) * 1.2,
    ls = fs * 1.5,
    hy = safe.top + (beside ? 26 : 24),
    ty = beside ? hy + head.length * hs + 14 : nav - lines.length * ls - 20
  const a = beside
    ? {
        x: left + 26,
        y: safe.top + 24,
        w: W * 0.56 - 44 - left,
        h: H - 48 - safe.top - safe.bottom,
      }
    : { x: left + 26, y: hy + head.length * hs + 16, w: right - left - 52, h: 0 }
  if (!beside) a.h = ty - a.y - 12
  shape(c, box(0, 0, W, H, 0), '#2f6f96')
  shape(c, box(8, 8, W - 16, H - 16, 22), '#fffaf0')
  shape(
    c,
    beside ? box(16, 16, W * 0.56 - 24, H - 32, 16) : box(16, a.y - 6, W - 32, a.h + 12, 16),
    '#ece2f7',
  )
  const step = (i, ms = 360) => (calm ? 1 : ease(clamp((t - 250 - i * 520) / ms, 0, 1)))
  art(c, page, a, step)
  head.forEach((l, i) => word(c, l, tx, hy + hs * (i + 0.5), fs + 4, { align: 'left' }))
  lines.forEach((l, i) =>
    word(c, l, tx, ty + ls * (i + 0.5), fs, { align: 'left', weight: 500, font: PRINT }),
  )
  for (let i = 0; i < LESSON.length; i++)
    shape(
      c,
      oval(
        (beside ? tx + 8 : W / 2 - 27) + i * 18,
        beside ? nav - 18 : nav + bh / 2,
        i === page ? 6 : 4.5,
      ),
      i === page ? '#e2583a' : '#d8cdbb',
    )
  if (buttons.back) button(c, buttons.back, LABEL.back, { look: PLAIN, down: pressed === 'back' })
  button(c, buttons.turn, last ? LABEL.play : LABEL.turn, { down: pressed === 'turn' })
  const x = buttons.close
  shape(c, oval(x.x + 24, x.y + 24, 21), '#efe3cb')
  at(c, x.x + 24, x.y + 24, 1, (c) => stroke(c, 'M-7 -7l14 14m0 -14l-14 14', INK, 4))
  return buttons
}
