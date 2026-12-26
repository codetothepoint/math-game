// The docket (specs/counter-wheels.md §3): ledger paper on a clipboard, where the job is written in two inks. `setDocket` says
// where every piece of the writing goes; `drawDocket` draws it. A piece is { text, ink, place } or a blank still to be written.
import { box, HAND, oval, shape, stroke, widthOf, word } from './pen.js'

/** CW-21: what the job gave and the scene worked out, and what the player wrote. */
export const JOB_INK = '#27405e',
  OWN_INK = '#d1491f'
const LINE = 1.42,
  SPACE = 0.36,
  BLANK = 1.35

/**
 * `terms`: pieces that stay together on a line, an operator with what follows it. `later`: terms that may still come, which
 * only keep their room, so the writing doesn't change size when they do. A term whose first piece says `start` begins a new line.
 * `rows`: room for this many lines is kept from the start. `close`: how near the lines may come, against the writing's size,
 * before it gets smaller. `edges`: how much is left free over the writing and under it. A piece with `struck` (0 to 1) is crossed out that far.
 */
export function setDocket(
  c,
  b,
  terms,
  {
    most = 34,
    least = 13,
    later = [],
    rows = 0,
    close = LINE,
    edges: [over, under] = [16, 13],
  } = {},
) {
  const left = b.x + Math.min(44, b.w * 0.14),
    top = b.y + over,
    room = { w: b.x + b.w - 18 - left, h: b.y + b.h - under - top }
  const wide = (p, size) => (p.text ? widthOf(c, p.text, size, HAND) : size * BLANK)
  const flow = (all, size) => {
    const lines = [[]]
    let x = 0
    for (const term of all) {
      const w = term.reduce((sum, p) => sum + wide(p, size) + size * SPACE, -size * SPACE)
      if (x && (term[0].start || x + w > room.w)) {
        lines.push([])
        x = 0
      }
      for (const p of term) {
        const pw = wide(p, size)
        lines.at(-1).push({ ...p, x: left + x, w: pw })
        x += pw + size * SPACE
      }
    }
    return lines
  }
  const count = (size) => Math.max(rows, flow([...terms, ...later], size).length)
  let size = most
  while (
    size > least &&
    (count(size) * size * close > room.h ||
      [...terms, ...later].some(
        (t) =>
          t.reduce((sum, p) => sum + wide(p, size) + size * SPACE, 0) >
          room.w + (rows ? size * SPACE : size),
      ))
  )
    size -= 0.5
  const lh = Math.max(size * close, Math.min(size * LINE, room.h / count(size)))
  return {
    b,
    size,
    lh,
    top,
    pieces: flow(terms, size).flatMap((line, i) =>
      line.map((p) => ({ ...p, y: top + lh * (i + 0.5), h: lh })),
    ),
  }
}

export function drawDocket(c, { b, size, lh, top, pieces }, { framed = null, lit = null } = {}) {
  const { x, y, w, h } = b
  shape(c, box(x + 4, y + 7, w, h, 12), 'rgba(60,30,15,.28)')
  shape(c, box(x, y, w, h, 12), '#b87238', '#5e3112', 4)
  shape(c, box(x + 8, y + 8, w - 16, h - 16, 5), '#fffaf0', '#cdb892', 1.6)
  for (let i = top + lh * 0.95; i < y + h - 11; i += lh)
    stroke(c, `M${x + 11} ${i}H${x + w - 11}`, '#c9dff0', 1.6)
  const m = x + Math.min(32, w * 0.1)
  stroke(c, `M${m} ${y + 10}V${y + h - 10}`, '#f0b3a6', 1.6)
  shape(c, box(x + w / 2 - 30, y - 8, 60, 19, 6), '#8a97a3', '#2b3640', 2.8)
  shape(c, oval(x + w / 2, y + 1, 3.6), '#dfe6ef', '#2b3640', 1.6)
  for (const p of pieces) {
    const here = p.place !== undefined && p.place === framed
    if (here)
      shape(
        c,
        box(p.x - size * 0.14, p.y - lh * 0.44, p.w + size * 0.28, lh * 0.86, 7),
        '#ffe9d9',
        '#d9562f',
        2.4,
      )
    if (p.place !== undefined && p.place === lit)
      shape(c, box(p.x - size * 0.2, p.y - lh * 0.44, p.w + size * 0.4, lh * 0.86, 7), '#ffe07a')
    if (p.text)
      word(c, p.text, p.x, p.y + size * 0.06, size, {
        fill: p.ink === 'own' ? OWN_INK : JOB_INK,
        font: HAND,
        align: 'left',
      })
    else stroke(c, `M${p.x + 2} ${p.y + size * 0.32}h${p.w - 4}`, OWN_INK, Math.max(2.4, size / 9))
  }
  // One line through what didn't happen, from the first of it to the last.
  for (const row of new Set(pieces.filter((p) => p.struck).map((p) => p.y))) {
    const all = pieces.filter((p) => p.struck && p.y === row),
      x0 = all[0].x - size * 0.2,
      x1 = all.at(-1).x + all.at(-1).w + size * 0.2
    stroke(
      c,
      `M${x0} ${row + size * 0.12}L${x0 + (x1 - x0) * all[0].struck} ${row - size * 0.06}`,
      OWN_INK,
      Math.max(2.4, size / 10),
    )
  }
}
