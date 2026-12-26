// The crates at Loading Dock as they are drawn, from above: a stack of a hundred, a row of ten and a single one, and the small
// pictures of them over the wheels (specs/stalls/w04-loading-dock.md LD-01, LD-42).
import { at, box, clamp, shape, stroke } from '../../shared/pen.js'

const FACE = '#e8b272',
  PLANK = '#d79a55',
  LINE = '#6b3a15',
  LIT = '#ffe07a'

const cut = (c, ...lines) => {
  c.beginPath()
  for (const [x0, y0, x1, y1] of lines) {
    c.moveTo(x0, y0)
    c.lineTo(x1, y1)
  }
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
    cut(c, ...lines)
  }
  c.lineWidth = kind === 'stack' ? w * 1.7 : w * 1.15
  c.strokeRect(-long / 2, -thin / 2, long, thin)
  c.restore()
}

/** CW-02: over the wheels. */
export const ICONS = {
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
