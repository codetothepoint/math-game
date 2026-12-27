// The crates at Loading Dock as they are drawn, from above: a block of a thousand, a stack of a hundred, a row of ten and a
// single one, and the small
// pictures of them over the wheels (specs/stalls/w04-loading-dock.md LD-01, LD-42).
import { at, box, clamp, shape, stroke } from '../../shared/pen.js'
import { BEHIND, BLOCK } from './pieces.js'

const FACE = '#e8b272',
  PLANK = '#d79a55',
  LINE = '#6b3a15',
  LIT = '#ffe07a',
  TOP = '#f6d6a2',
  SIDE = '#c08a4c'

const cut = (c, ...lines) => {
  c.beginPath()
  for (const [x0, y0, x1, y1] of lines) {
    c.moveTo(x0, y0)
    c.lineTo(x1, y1)
  }
  c.stroke()
}
/**
 * LD-42: a block: ten stacks one behind another, from the front, with its top and its side. The lines on them are where one stack
 * meets the next.
 */
function drawBlock(c, u, { lit, up }) {
  const s = u * 10,
    [dx, dy] = BEHIND.map((v) => v * s),
    x = (-BLOCK.w * u) / 2,
    y = (BLOCK.h * u) / 2,
    w = clamp(u * 0.14, 0.7, 2),
    quad = (fill, ...at) => {
      c.beginPath()
      at.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b)))
      c.closePath()
      c.fillStyle = fill
      c.fill()
    }
  if (up) {
    c.fillStyle = 'rgba(60,30,15,.18)'
    c.fillRect(x + up, y - s + up * 1.4, s, s)
  }
  quad(
    lit ? '#fff0b8' : TOP,
    [x, y - s],
    [x + dx, y - s - dy],
    [x + s + dx, y - s - dy],
    [x + s, y - s],
  )
  quad(
    lit ? '#e8bd45' : SIDE,
    [x + s, y],
    [x + s + dx, y - dy],
    [x + s + dx, y - s - dy],
    [x + s, y - s],
  )
  c.fillStyle = lit ? LIT : FACE
  c.fillRect(x, y - s, s, s)
  c.lineJoin = 'round'
  c.strokeStyle = LINE
  c.save()
  c.globalAlpha *= u < 3 ? 0.4 : 0.6
  c.lineWidth = w * 0.7
  // The front is the first stack, and the lines behind it are the other nine.
  const lines = [],
    step = u < 1.6 ? 2 : 1
  for (let i = step; i < 10; i += step) {
    lines.push([x + i * u, y, x + i * u, y - s], [x, y - i * u, x + s, y - i * u])
    const [ex, ey] = [(dx * i) / 10, (dy * i) / 10]
    lines.push(
      [x + ex, y - s - ey, x + s + ex, y - s - ey],
      [x + s + ex, y - s - ey, x + s + ex, y - ey],
    )
  }
  cut(c, ...lines)
  c.restore()
  c.lineWidth = Math.max(1, w * 1.7)
  c.beginPath()
  c.moveTo(x, y - s)
  c.lineTo(x + dx, y - s - dy)
  c.lineTo(x + s + dx, y - s - dy)
  c.lineTo(x + s + dx, y - dy)
  c.lineTo(x + s, y)
  c.lineTo(x, y)
  c.closePath()
  c.moveTo(x, y - s)
  c.lineTo(x + s, y - s)
  c.lineTo(x + s, y)
  c.moveTo(x + s, y - s)
  c.lineTo(x + s + dx, y - s - dy)
  c.stroke()
}
/** One piece (./pieces.js): `lit` where Mary points it out. There can be hundreds, so nothing here is more than it has to be. */
export function drawPiece(c, { kind, x, y, u, a }, { lit = false, up = 0 } = {}) {
  const long = kind === 'one' ? u : u * 10,
    thin = kind === 'stack' ? u * 10 : u,
    w = clamp(u * 0.14, 0.7, 2)
  c.save()
  c.translate(x, y)
  if (a) c.rotate(a)
  if (kind === 'block') {
    drawBlock(c, u, { lit, up })
    c.restore()
    return
  }
  if (up) {
    c.fillStyle = 'rgba(60,30,15,.18)'
    c.fillRect(-long / 2 + up, -thin / 2 + up * 1.4, long, thin)
  }
  c.fillStyle = lit ? LIT : FACE
  c.fillRect(-long / 2, -thin / 2, long, thin)
  if (kind !== 'stack' && u > 7) {
    c.strokeStyle = PLANK
    c.lineWidth = u * 0.11
    cut(c, [-long / 2, -u / 6, long / 2, -u / 6], [-long / 2, u / 6, long / 2, u / 6])
  }
  c.strokeStyle = LINE
  c.lineJoin = 'round'
  if (kind !== 'one') {
    c.lineWidth = kind === 'stack' ? w * 0.75 : w
    const lines = []
    for (let i = 1; i < 10; i++) {
      lines.push([(i - 5) * u, -thin / 2, (i - 5) * u, thin / 2])
      if (kind === 'stack') lines.push([-long / 2, (i - 5) * u, long / 2, (i - 5) * u])
    }
    // A stack seen from far off is no dark blot.
    c.save()
    if (kind === 'stack' && u < 2.4) c.globalAlpha *= 0.55
    cut(c, ...lines)
    c.restore()
  }
  c.lineWidth = kind === 'stack' ? w * 1.7 : w * 1.15
  c.strokeRect(-long / 2, -thin / 2, long, thin)
  c.restore()
}

/** CW-02: over the wheels. */
export const ICONS = {
  block: (c, x, y) => at(c, x, y, 1, (c) => drawBlock(c, 2.1, { lit: false, up: 0 })),
  stack: (c, x, y) =>
    at(c, x, y, 1, (c) => {
      shape(c, box(-13, -13, 26, 26, 2), FACE, LINE, 2.2)
      for (let i = 1; i < 5; i++)
        stroke(c, `M${-13 + i * 5.2} -12V12M-12 ${-13 + i * 5.2}H12`, 'rgba(107,58,21,.7)', 0.9)
    }),
  row: (c, x, y) =>
    at(c, x, y, 1, (c) => {
      shape(c, box(-22, -4.5, 44, 9, 1.5), FACE, LINE, 2.2)
      for (let i = 1; i < 10; i++) stroke(c, `M${-22 + i * 4.4} -4V4`, LINE, 1)
    }),
  one: (c, x, y) => shape(c, box(x - 6.5, y - 6.5, 13, 13, 2), FACE, LINE, 2.4),
}
