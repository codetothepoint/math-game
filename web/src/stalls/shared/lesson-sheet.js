// One step of a lesson, for a stall that draws on canvas: the sheet, its words, the dots and the buttons
// (specs/towns-and-stalls.md TS-34). What is drawn on the lilac panel is the stall's.
import { panelFrame } from './lesson-panel.js'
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
} from './pen.js'

/** How long a step's drawing moves. */
export const LESSON_MS = 2600
/** The panel a step is drawn on. */
export const LILAC = '#ece2f7'

/**
 * Makes the function that draws a step, `t` ms after it opened, and gives back its buttons by name. `art(c, page, area, step)`
 * draws on the panel; `step(i, ms)` is how far the i-th thing of the drawing has come, 0 to 1.
 */
export const makeLesson =
  ({ pages, label, art }) =>
  (c, page, t, { W, H, safe }, calm, pressed = null) => {
    const q = pages[page],
      last = page === pages.length - 1,
      { side, left, right, nav, bh, tx, tw, buttons } = panelFrame(
        { W, H, safe },
        { back: page > 0, more: false },
      )
    // the words, as large as leaves room for the drawing
    let fs = side ? (H < 420 ? 20 : 24) : W > 600 ? 25 : 21,
      head,
      lines
    for (; ; fs--) {
      head = wrapped(c, q.head, side ? tw - 44 : tw - 52, fs + 4)
      lines = wrapped(c, q.text, tw, fs, 500)
      const h = head.length * (fs + 4) * 1.2 + lines.length * fs * 1.5
      if (h < (side ? nav - 58 : H * 0.38) || fs < 14) break
    }
    const hs = (fs + 4) * 1.2,
      ls = fs * 1.5,
      hy = safe.top + (side ? 26 : 24),
      ty = side ? hy + head.length * hs + 14 : nav - lines.length * ls - 20
    const a = side
      ? {
          x: left + 26,
          y: safe.top + 24,
          w: W * 0.56 - 44 - left,
          h: H - 48 - safe.top - safe.bottom,
        }
      : { x: left + 26, y: hy + head.length * hs + 16, w: right - left - 52, h: 0 }
    if (!side) a.h = ty - a.y - 12
    shape(c, box(0, 0, W, H, 0), '#2f6f96')
    shape(c, box(8, 8, W - 16, H - 16, 22), '#fffaf0')
    shape(
      c,
      side ? box(16, 16, W * 0.56 - 24, H - 32, 16) : box(16, a.y - 6, W - 32, a.h + 12, 16),
      LILAC,
    )
    const step = (i, ms = 360) => (calm ? 1 : ease(clamp((t - 250 - i * 520) / ms, 0, 1)))
    art(c, page, a, step)
    head.forEach((l, i) => word(c, l, tx, hy + hs * (i + 0.5), fs + 4, { align: 'left' }))
    lines.forEach((l, i) =>
      word(c, l, tx, ty + ls * (i + 0.5), fs, { align: 'left', weight: 500, font: PRINT }),
    )
    for (let i = 0; i < pages.length; i++)
      shape(
        c,
        oval(
          (side ? tx + 8 : W / 2 - 27) + i * 18,
          side ? nav - 18 : nav + bh / 2,
          i === page ? 6 : 4.5,
        ),
        i === page ? '#e2583a' : '#d8cdbb',
      )
    if (buttons.back) button(c, buttons.back, label.back, { look: PLAIN, down: pressed === 'back' })
    button(c, buttons.turn, last ? label.play : label.turn, { down: pressed === 'turn' })
    const x = buttons.close
    shape(c, oval(x.x + 24, x.y + 24, 21), '#efe3cb')
    at(c, x.x + 24, x.y + 24, 1, (c) => stroke(c, 'M-7 -7l14 14m0 -14l-14 14', INK, 4))
    return buttons
  }

/** A sum under a drawing, `pieces` of [text, color], as big as fits up to `size`, with its middle at (x, y). */
export function sumLine(c, pieces, x, y, size, room) {
  const wide = (s) => pieces.reduce((w, [t]) => w + widthOf(c, t, s) + s * 0.4, -s * 0.4)
  while (size > 13 && wide(size) > room) size -= 0.5
  let X = x - wide(size) / 2
  for (const [t, fill] of pieces) X += word(c, t, X, y, size, { align: 'left', fill }) + size * 0.4
}
