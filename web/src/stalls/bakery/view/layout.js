// Where everything in the Bakery goes, in CSS pixels, for any window (specs/stalls/w04-bakery.md BK-73 to BK-78,
// specs/equation-building.md EQ-22 to EQ-24). Pure: no drawing, no document.
import { buttonsAt, submitAt } from '../../../tools/place.ts'
import { compare, frac } from '../logic/index.ts'

/** What a written piece takes of its line, and how far apart lines are (EQ-23). */
export const TERM = 50
export const PLUS = 34
export const CARD = 56
const EQUALS = 40,
  AMOUNT = 54,
  GAP = 48,
  LINE = 58

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))

/** The window measured: the scene's scale and place, the bench, the piles, the buttons and the board. */
export function measure({ W, H, safe }, round, why) {
  const left = safe.left,
    right = W - safe.right
  const one = H < 480 && W > H,
    tall = W / H < 0.9,
    rows = one ? 1 : tall ? 3 : 2
  // TS-59: the notepad has the window's corner. Upright, the buttons have a row of their own under the board.
  const [pad] = buttonsAt(W, H, safe, 1, 54),
    row = 80
  // EQ-22: 88, 148 or 348 dp of bench, above the bottom safe inset.
  const T = one ? 88 : tall ? 268 + row : 148,
    by = H - T - safe.bottom
  const s = one ? Math.min(by / 152, (W - 350) / 216) : Math.min(W / 216, by / 152)
  const spare = W - 216 * s,
    wide = one || spare >= 330
  const cx = wide ? right - (one ? 128 : Math.max(16, spare * 0.3)) - 108 * s : W / 2
  const M = { W, H, left, right, top: safe.top, one, tall, rows, T, by, s, cx, wide, pad }
  M.sy = by - 152 * s
  M.X = (x) => cx + x * s
  M.Y = (y) => M.sy + y * s
  const n = round.piles.length,
    slim = tall && n > 3 && W < 440
  const step = slim ? Math.min(66, (W - 180) / 3) : 66
  M.step = step
  M.pileScale = step < 60 ? 0.92 : 1
  M.piles = round.piles.map((pile, i) => ({
    pile,
    x: left + (slim ? 36 : one ? 42 : 56) + i * step,
    y: tall ? by + 44 : by + T / 2 + (one ? 1 : 0),
  }))
  M.pilesRight = left + (one ? 14 : 28) + n * 66
  const at = (x, y, w, h) => ({ x: right - x, y, w, h })
  M.go = one
    ? at(124, safe.top + 12, 112, 56)
    : tall
      ? why
        ? at(124, pad.y, 112, 54)
        : submitAt(W, H, safe, 54, 180)
      : at(126, why ? by + 20 : by + 8, 112, 56)
  M.again = one
    ? at(124, safe.top + 78, 112, 48)
    : tall
      ? at(248, pad.y + 3, 112, 48)
      : at(126, by + 88, 112, 48)
  M.board = tall
    ? { x: left + 8, y: by + 84, w: right - left - 16, h: T - 84 - row }
    : {
        x: M.pilesRight + 8,
        y: by + 6,
        w: (one ? pad.x - 6 : right - 138) - M.pilesRight - 8,
        h: T - 12,
      }
  // GF-20: the menu button in the corner, or just left of Submit on one-line windows, and Learn how between.
  M.menuRight = one ? 124 : 4
  const mx = right - M.menuRight - 50,
    lw = W < 380 ? 172 : 188,
    lx = wide ? Math.min(W / 2, (left + 58 + cx - 54 * s) / 2) : W / 2
  M.learn = {
    x: clamp(lx - lw / 2, left + 62, mx - lw - 8),
    y: safe.top + 4,
    w: lw,
    h: 50,
  }
  return M
}

/**
 * The equation on the board: a cell for each slot and `+`, and for each opening while a `+` lifted by a tap looks for a
 * place (EQ-08). `at` spreads it open where the `+` in hand would go (EQ-03). A line that can't hold it all scrolls (EQ-24).
 */
export function layoutEquation(M, eq, amount, { at = null, gaps = false, scroll = 0 } = {}) {
  const b = M.board
  const terms = [...eq.terms],
    pluses = [...eq.pluses]
  if (at) {
    const i = terms.indexOf(at.term)
    terms.splice(at.side > 0 ? i + 1 : i, 0, { fake: true })
    pluses.splice(i, 0, { fake: true })
  }
  const widthOf = (cells) => cells.reduce((sum, c) => sum + c.w, 0)
  const aw = amount.d === 1 ? 40 : AMOUNT,
    tail = EQUALS + aw
  // On the one line beside the notepad a long equation stands a little closer, before it scrolls.
  const long = terms.length * (TERM + PLUS) - PLUS + tail,
    close = M.one && long > b.w - 24 ? 2 : 0,
    x0 = b.x + 12 - close * 2,
    x1 = b.x + b.w - 12 + close * 2
  const units = terms.map((term, i) => {
    const u = []
    if (gaps && !i) u.push({ type: 'gap', term, side: -1, w: GAP })
    u.push({ type: 'term', term, w: TERM - close })
    if (gaps) u.push({ type: 'gap', term, side: 1, w: GAP })
    if (pluses[i]) u.push({ type: 'plus', plus: pluses[i], w: PLUS - close })
    return u
  })
  const room = x1 - x0,
    lines = []
  let cells = [],
    w = 0
  units.forEach((u, i) => {
    const need = widthOf(u) + (i === units.length - 1 ? tail : 0)
    if (cells.length && w + need > room && lines.length < M.rows - 1) {
      lines.push({ cells, w })
      cells = []
      w = 0
    }
    cells.push(...u)
    w += widthOf(u)
  })
  const over = w + tail > room,
    E = { cells: [], over, view: null, max: 0, scroll: 0, fake: [] }
  lines.push({ cells, w: w + tail, last: true })
  const middle = b.y + b.h / 2
  lines.forEach((line, k) => {
    const y = middle + (k - (lines.length - 1) / 2) * LINE,
      scrolls = !!line.last && over
    let x
    if (scrolls) {
      const r = x1 - tail - 4,
        vw = r - x0
      E.view = { x: x0, r, y, w: vw }
      E.max = Math.max(0, w - vw)
      E.scroll = clamp(scroll, 0, E.max)
      let from = 0,
        to = 0,
        q = 0
      for (const c of line.cells) {
        if ((c.term ?? c.plus).fake) {
          if (!to) from = q
          to = q + c.w
        }
        q += c.w
      }
      // What a drop would write is in view while the card is over it.
      if (to)
        E.scroll = clamp(
          E.scroll,
          Math.min(E.max, Math.max(0, to + 26 - vw)),
          Math.max(0, Math.min(E.max, from - 26)),
        )
      x = x0 - E.scroll
      E.equals = { x: x1 - tail + EQUALS / 2, y }
      E.amount = { x: x1 - aw / 2, y }
    } else x = lines.length > 1 ? x0 : x0 + (room - line.w) / 2
    for (const c of line.cells) {
      const cell = { ...c, x: x + c.w / 2, y, scrolls }
      E.cells.push(cell)
      if ((c.term ?? c.plus).fake) E.fake.push(cell)
      x += c.w
    }
    if (line.last && !over) {
      E.equals = { x: x + EQUALS / 2, y }
      E.amount = { x: x + EQUALS + aw / 2, y }
    }
  })
  return E
}

export const inView = (E, c) =>
  !c.scrolls || (c.x > E.view.x - TERM / 2 && c.x < E.view.r + TERM / 2)
export const whollyInView = (E, c) =>
  !c.scrolls || (c.x - c.w / 2 >= E.view.x && c.x + c.w / 2 <= E.view.r)

/** The glass jug's marks: one cup or two, in eighths, or in thirds where the round has any (BK-50). */
export function jugMarks(amount, total, values) {
  const cups = compare(total, frac(1)) > 0 || compare(amount, frac(1)) === 0 ? 2 : 1
  return { cups, parts: amount.d === 3 || values.includes('1/3') ? 3 : 8 }
}

/* ───────── equalities in chalk (BK-70, BK-73) ───────── */
/** A row of an equality is this many of its type sizes wide, and rows are this many apart. */
export const rowUnits = (cols) => 1.2 + 2.06 * cols
export const ROW = 2.15

/** In how many rows an equality's built side is written largest in a box, and how large. */
export function equalityFit(n, w, h, max) {
  let best = { rows: 1, size: 0 }
  for (let rows = 1; rows <= n; rows++) {
    const size = Math.min(max, w / rowUnits(Math.ceil(n / rows)), h / (rows * ROW))
    if (size > best.size + 0.01) best = { rows, size }
  }
  return best
}

const SLATE_W = 38,
  SLATE_H = 43
/**
 * The wall slate at the scene's scale `s`: as many of the latest lines as fit with every one at least 13 dp (BK-73). A long
 * mixed equality takes more than one row, and one that still doesn't fit is passed over. Sizes and places in world units.
 */
export function slateLayout(lines, s) {
  const least = 13 / s
  let best = []
  // Larger chalk, unless smaller chalk shows more of them.
  for (const nominal of [7.5, 6.6, 5.9]) {
    const size = Math.max(nominal, least)
    const shown = []
    let room = SLATE_H
    for (const line of [...lines].reverse()) {
      const n = line.right.length
      const sizeIn = (rows) => Math.min(size, SLATE_W / rowUnits(Math.ceil(n / rows)))
      let rows = 1
      while (rows < n && sizeIn(rows) < least) rows++
      const h = size * 1.73 + sizeIn(rows) * ROW * (rows - 1)
      if (sizeIn(rows) < least || h > room) continue
      room -= h
      shown.unshift({ line, rows, size: sizeIn(rows), h })
      if (shown.length === 4) break
    }
    if (shown.length > best.length) best = shown
  }
  let y = -best.reduce((sum, l) => sum + l.h, 0) / 2
  return best.map((l) => ({ ...l, y: (y += l.h) - l.h / 2 }))
}
