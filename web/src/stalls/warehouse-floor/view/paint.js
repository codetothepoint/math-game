// Warehouse Floor as it is drawn (specs/stalls/w04-warehouse-floor.md; the look is specs/design/world-04/port-ledger/
// reference/warehouse-floor.png). Three pictures, one over the other: the room, which only a new window or a new bay changes;
// the work, which each move of the player's changes; and what moves. Each takes a canvas context, so they can be drawn anywhere.
import { People } from '../../../places/hearthbake/people.js'
import { CAST } from '../../../places/port-ledger/cast.js'
import { over } from '../../shared/bench.js'
import { drawActions, drawDesk, drawSpeech, WOOD } from '../../shared/desk.js'
import { drawDocket, OWN_INK, setDocket, JOB_INK } from '../../shared/docket.js'
import {
  at,
  box,
  bubble,
  bubbleSize,
  clamp,
  ease,
  HAND,
  hand,
  INK,
  learnButton,
  lerp,
  oval,
  seeded,
  shade,
  shape,
  stroke,
  widthOf,
  word,
} from '../../shared/pen.js'
import { drawCounter } from '../../shared/wheels.js'
import { bareRows, gap, kindOf, LABEL, num, rowsLine, TOTAL } from '../logic/index.ts'
import { counting, FALL, laying, rowsShown, SHOW, spareShown, turns } from './beats.js'
import {
  beside,
  besides,
  labelAt,
  lineAt,
  lineOn,
  lineTools,
  partBox,
  partWriting,
  pxOf,
  rowBox,
  standClear,
  totalsOf,
  withLines,
} from './layout.js'
import { drawHarbor } from './harbor.js'
import { drawPiece, drawRow, drawSpare, drawStore, ICONS, TINT } from './tiles.js'

const CHALK = '#3f7fd0',
  FLAG = '#d9562f'

/* ───────── the room ───────── */
function wall(c, M) {
  const { W, scene, wall: foot } = M,
    k = M.wide ? 0.72 : M.narrow ? 0.62 : clamp((foot - M.top) / 200, 0.7, 1.5),
    q = seeded(31)
  shape(c, box(0, 0, W, foot, 0), '#d2745a')
  for (let r = 0; r * 20 * k < foot; r++)
    for (let i = -1; i * 50 * k < W; i++)
      if (q() < 0.42)
        shape(
          c,
          box((i * 50 + (r % 2) * 25 + 2) * k, foot - (r + 1) * 20 * k + 2, 46 * k, 16 * k, 3),
          ['#dd8267', '#c96a50', '#e08d72'][(q() * 3) | 0],
        )
  c.fillStyle = 'rgba(255,236,190,.14)'
  c.fillRect(0, 0, W, foot)
  // two windows, and the big door to the quay between them
  c.save()
  c.beginPath()
  c.rect(0, 0, W, foot)
  c.clip()
  at(c, scene.x + scene.w / 2, foot, k, (c) => {
    for (const x of [-202, 112]) {
      const y = -142,
        w = 92,
        h = 104
      shape(
        c,
        `M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z`,
        '#c9edfb',
        WOOD,
        5,
      )
      shape(c, `M${x + 6} ${y + h - 4}q${w * 0.3} -22 ${w * 0.5} -8t${w * 0.42} -4v12z`, '#8fcdea')
      stroke(c, `M${x + w / 2} ${y}V${y + h}M${x} ${y + h * 0.56}H${x + w}`, WOOD, 5)
      stroke(
        c,
        `M${x + 12} ${y + h * 0.42}l18 -20M${x + 12} ${y + h * 0.5}l30 -34`,
        'rgba(255,255,255,.8)',
        5,
      )
      shape(c, box(x - 10, y + h - 3, w + 20, 12, 3), '#f0c48b', WOOD, 3)
    }
    shape(c, 'M-78 0V-88a78 64 0 0 1 156 0V0z', '#f6ecd6', WOOD, 4)
    const door = 'M-64 0V-84a64 54 0 0 1 128 0V0z'
    shape(c, door, '#bfe8f8', WOOD, 4)
    c.save()
    c.clip(new Path2D(door))
    shape(c, 'M-68 -46h140v50h-140z', '#5fb8e2')
    for (let i = 0; i < 7; i++)
      stroke(c, `M${-58 + i * 19} ${-36 + ((i * 13) % 26)}h12`, '#c9ebf8', 2.6)
    shape(c, 'M-36 -48l10 14h52l12 -14z', '#e0564a', '#6b1a14', 3)
    shape(c, box(-20, -66, 38, 18, 2), '#fff', '#6e7488', 2.4)
    shape(c, box(-24, -72, 46, 7, 2), '#4fb0a6', '#174b48', 2.4)
    shape(c, box(-6, -92, 9, 20, 2), '#fbc84a', '#7d4a0c', 2.4)
    c.restore()
  })
  c.restore()
}
export function drawRoom(c, M) {
  const { bay, frame, U, bayTiles, rail } = M
  if (M.marks) drawHarbor(c, M)
  else inside(c, M)
  // the bay: bare floor, a step of a tile below the boards round it
  shape(c, box(frame.x, frame.y, frame.w, frame.h, 8), '#b98d5a', WOOD, 4)
  shape(c, box(bay.x - 2, bay.y - 2, bay.w + 4, bay.h + 4, 2), '#efe3cb', WOOD, 3)
  c.fillStyle = 'rgba(90,45,25,.12)'
  c.fillRect(bay.x, bay.y, bay.w, Math.min(7, bay.h / 3))
  c.fillRect(bay.x, bay.y, Math.min(7, bay.w / 3), bay.h)
  // WF-01: a small mark at every tile and a longer one at every ten, or the tens alone on a long side
  const mark = (n, i, d) => {
    const ten = i % 10 === 0
    if (!ten && n > 40) return
    stroke(c, d(ten ? rail * 0.72 : rail * 0.34), ten ? '#fff6e0' : WOOD, ten ? 3.2 : 1.7)
  }
  if (M.marks) quayMarks(c, M)
  else
    for (let i = 0; i <= bayTiles.across; i++)
      mark(bayTiles.across, i, (l) => `M${bay.x + i * U} ${bay.y - 3}v${-l}`)
  for (let i = 0; i <= bayTiles.down; i++)
    mark(bayTiles.down, i, (l) => `M${bay.x - 3} ${bay.y + i * U}h${-l}`)
  drawDesk(c, M)
}
/** The warehouse, for a bay in its floor. */
function inside(c, M) {
  const { W, H } = M
  wall(c, M)
  shape(c, box(0, M.wall, W, H - M.wall, 0), '#dcc6a2')
  stroke(c, `M0 ${M.wall}H${W}`, '#8a6a45', 4)
  c.fillStyle = 'rgba(90,45,25,.14)'
  c.fillRect(0, M.wall + 2, W, 8)
  const g = seeded(9)
  for (let i = 0; i < 80; i++)
    shape(
      c,
      oval(g() * W, M.wall + 12 + g() * (H - M.wall), 2 + g() * 5, 1.2 + g() * 1.6),
      'rgba(140,100,60,.16)',
    )
}
/** WF-18: a mark at every one of what each stretch counts, and a longer one at its ends. */
function quayMarks(c, { bay, rail, marks, stretches }) {
  const ends = new Set([0, ...stretches.map((s) => s.at + s.size)])
  for (const [n, x] of marks) {
    const end = ends.has(n)
    stroke(
      c,
      `M${x} ${bay.y - 3}v${-rail * (end ? 0.76 : 0.42)}`,
      end ? '#fff6e0' : WOOD,
      end ? 3.4 : 1.9,
    )
  }
}

/* ───────── the work ───────── */
/**
 * WF-18: a break in every stretch but that of the single tiles: two wavy lines and nothing between them, for the tiles that are
 * left out. It is in the last gap between two marks, or past the middle, where little is written over it, and it stops short of
 * what is (`words`).
 */
function breaks(c, { frame, stretches }, words = []) {
  for (const { unit, count, x, w } of stretches) {
    if (unit === 1) continue
    const one = w / count,
      X = x + (count > 2 ? w - one / 2 : w * 0.8),
      gap = clamp(one * 0.2, 1.6, 4),
      deep = clamp(one * 0.16, 1.2, 3.6),
      top = frame.y - 4,
      long = frame.h + 8,
      n = Math.max(4, Math.round(long / 22)),
      wave = (from) => {
        let d = `M${from} ${top}`
        for (let i = 0; i < n; i++)
          d += `q${i % 2 ? -deep * 2 : deep * 2} ${long / n / 2} 0 ${long / n}`
        return d
      },
      reach = gap + deep + 3
    c.save()
    c.beginPath()
    let from = top
    for (const b of words
      .filter((b) => b.x < X + reach && b.x + b.w > X - reach)
      .sort((p, q) => p.y - q.y)) {
      c.rect(x, from, w, Math.max(0, b.y - from))
      from = Math.max(from, b.y + b.h)
    }
    c.rect(x, from, w, top + long - from)
    c.clip()
    stroke(c, wave(X), '#e4d8c2', gap * 2 + 1)
    stroke(c, wave(X - gap), WOOD, 1.9)
    stroke(c, wave(X + gap), WOOD, 1.9)
    c.restore()
  }
}
/** A snapped line: blue, with a little of the chalk round it. */
function chalk(c, M, side, n) {
  const { x0, y0, x1, y1 } = lineAt(M, side, n),
    d = `M${x0} ${y0}L${x1} ${y1}`,
    q = seeded(n * 77 + (side === 'down' ? 9 : 5)),
    w = M.wide || M.narrow ? 4 : 5
  stroke(c, d, 'rgba(255,255,255,.75)', w + 4)
  stroke(c, d, CHALK, w)
  for (let i = 0; i < Math.hypot(x1 - x0, y1 - y0) / 7; i++) {
    const t = q()
    shape(
      c,
      oval(lerp(x0, x1, t) + (q() - 0.5) * 13, lerp(y0, y1, t) + (q() - 0.5) * 13, 1 + q() * 1.3),
      'rgba(63,127,208,.5)',
    )
  }
}
const measured =
  (c) =>
  (text, size, own = false) =>
    widthOf(c, text, size, own ? HAND : undefined)
function numberOn(c, text, x, y, size, given) {
  word(c, text, x, y + size * 0.06, size, {
    fill: given ? JOB_INK : OWN_INK,
    font: HAND,
    halo: '#fffaf0',
    hw: size * 0.2,
  })
}
/** Where a number is still to be written, the docket's own blank. */
const blankOn = (c, x, y, size) =>
  stroke(c, `M${x - size * 0.5} ${y}h${size}`, 'rgba(209,73,31,.5)', Math.max(2.4, size / 13))
/** Where a part's sides and its number go in `b`, and the box round them. */
function writingIn(c, M, part, text, b) {
  const put = partWriting(M, part, text, measured(c), b)
  if (put.how === 'tag') return put
  const stacked = put.how === 'stacked',
    w = stacked
      ? Math.max(widthOf(c, put.sides, put.label), widthOf(c, text || '88', put.size, HAND))
      : put.lw + put.nw + put.size * 0.5,
    h = stacked ? put.label * 1.05 + put.size * 1.08 : put.size * 1.05
  return { ...put, x: b.x + (b.w - w) / 2, y: b.y + (b.h - h) / 2, w, h }
}
/** WF-07: a part's own sides, across × down, and its number, or the blank it goes in. */
function writePart(c, put, text, given, halo = null) {
  const x = put.x + put.w / 2,
    y = put.y + put.h / 2
  if (put.how === 'stacked') {
    word(c, put.sides, x, put.y + put.label * 0.55, put.label, { halo })
    if (text) numberOn(c, text, x, put.y + put.h - put.size * 0.52, put.size, given)
    else blankOn(c, x, put.y + put.h - put.size * 0.3, put.size)
  } else {
    word(c, put.sides, put.x + put.lw / 2, y + 1, put.label, { halo })
    if (text) numberOn(c, text, put.x + put.w - put.nw / 2, y, put.size, given)
    else blankOn(c, put.x + put.w - put.nw / 2, y + put.size * 0.26, put.size)
  }
}
const written = (n) => (n ? num(n) : '')
/** WF-41: the parts too small to be written in, each with its text and its tag beside the bay. */
function tagged(c, M, { parts, numbers }) {
  const texts = numbers.map(written),
    small = parts.filter((part, i) => partWriting(M, part, texts[i], measured(c)).how === 'tag')
  return beside(M, small).map((at) => {
    const i = parts.indexOf(at.part)
    return { ...at, i, text: texts[i] }
  })
}
/** Those tags, each with a line to its part. */
function partTags(c, tags, how) {
  tagLines(c, tags)
  tagsOn(c, tags, how)
}
function tagLines(c, tags) {
  for (const p of tags) {
    const to = { x: clamp(p.cx, p.x, p.x + p.w), y: clamp(p.cy, p.y, p.y + p.h) }
    stroke(c, `M${p.cx} ${p.cy}L${to.x} ${to.y}`, '#fff6e0', 5)
    stroke(c, `M${p.cx} ${p.cy}L${to.x} ${to.y}`, INK, 2)
    shape(c, oval(p.cx, p.cy, 3), INK)
  }
}
function tagsOn(c, tags, { chosen = null, given }) {
  for (const p of tags) {
    const on = p.i === chosen
    shape(c, box(p.x, p.y, p.w, p.h, 8), '#fffaf0', on ? FLAG : WOOD, on ? 3.6 : 2.4)
    const sides = `${num(p.part.w)}×${num(p.part.h)}`,
      fill = given[p.i] ? JOB_INK : OWN_INK,
      mid = p.x + p.w / 2
    if (p.h > 30) {
      // A quay's: the sides over the number.
      word(c, sides, mid, p.y + p.h * 0.29, 14)
      if (p.text) word(c, p.text, mid, p.y + p.h * 0.74, 16, { fill, font: HAND })
      else stroke(c, `M${mid - 11} ${p.y + p.h * 0.84}h22`, OWN_INK, 2.4)
      continue
    }
    const long = p.text.length > 3,
      x = p.x + p.w * (long ? 0.29 : 0.3)
    word(c, sides, x, p.y + p.h / 2 + 1, 15)
    if (p.text)
      word(c, p.text, p.x + p.w * 0.73, p.y + p.h / 2 + 1, p.text.length > 2 ? 17 : 19, {
        fill,
        font: HAND,
      })
    else stroke(c, `M${p.x + p.w * 0.58} ${p.y + p.h * 0.76}h${p.w * 0.3}`, OWN_INK, 2.4)
  }
}
function boundsOf(all) {
  const x = Math.min(...all.map((b) => b.x)),
    y = Math.min(...all.map((b) => b.y))
  return {
    x,
    y,
    w: Math.max(...all.map((b) => b.x + b.w)) - x,
    h: Math.max(...all.map((b) => b.y + b.h)) - y,
  }
}
/** The part the wheels are set on. */
function ringRound(c, b) {
  const m = Math.min(4, b.w * 0.07, b.h * 0.07),
    ring = box(b.x + m, b.y + m, b.w - m * 2, b.h - m * 2, 8)
  shape(c, ring, null, '#fff', Math.min(9, m * 2.2))
  shape(c, ring, null, FLAG, Math.min(4.5, 1.6 + m * 0.7))
}
function parts(c, M, S) {
  const { board, chosen } = S,
    tags = tagged(c, M, board),
    all = board.parts.map((part, i) => {
      const b = partBox(M, part),
        text = written(board.numbers[i])
      let put = writingIn(c, M, part, text, b)
      // What the string's own numbers would cover moves over, or waits where there is no room.
      const tag = S.numbers?.box
      if (put.how !== 'tag' && tag && over(put, tag))
        put = writingIn(c, M, part, text, besides(b, tag))
      // So does what the tags of the smallest parts would, on a small screen where they stand over the bay.
      const on = M.tight && put.how !== 'tag' ? tags.filter((t) => over(put, t)) : []
      if (on.length) {
        const aside = writingIn(c, M, part, text, besides(b, boundsOf(on)))
        if (aside.how !== 'tag') put = aside
      }
      return { part, b, text, put: put.how === 'tag' ? null : put }
    })
  for (const { part, b } of all) {
    c.fillStyle = TINT[kindOf(part)]
    c.fillRect(b.x, b.y, b.w, b.h)
  }
  if (M.marks)
    breaks(
      c,
      M,
      all.flatMap(({ put }) => put ?? []),
    )
  for (const side of ['across', 'down'])
    for (const n of board.lines[side])
      if (!(S.pull && !S.pull.gone && S.pull.side === side && S.pull.at === n)) chalk(c, M, side, n)
  tagLines(c, tags)
  all.forEach(({ b, text, put }, i) => {
    if (i === chosen) ringRound(c, b)
    if (put) writePart(c, put, text, board.given[i])
  })
  tagsOn(c, tags, { chosen, given: board.given })
}
/** WF-01: the whole width and the whole depth, each on a line as long as its side, as on a plan. */
function totals(c, M) {
  const size = M.tag,
    e = size * 0.34 // the end marks
  for (const { side, n, box: b, line } of totalsOf(M)) {
    const { x0, y0, x1, y1 } = line,
      d =
        side === 'across'
          ? `M${x0} ${y0 - e}v${e * 2}M${x0} ${y0}H${x1}M${x1} ${y1 - e}v${e * 2}`
          : `M${x0 - e} ${y0}h${e * 2}M${x0} ${y0}V${y1}M${x1 - e} ${y1}h${e * 2}`
    stroke(c, d, 'rgba(255,246,224,.7)', 6)
    stroke(c, d, WOOD, 2.8)
    shape(c, box(b.x, b.y, b.w, b.h, b.h * 0.3), '#fff6e0', WOOD, 3)
    word(c, num(n), b.x + b.w / 2, b.y + b.h / 2 + size * 0.06, size)
  }
}
/** The last docket set out for a window: it is asked for in every frame while something on it moves. */
const dockets = new WeakMap()
export function docketOf(c, M, S) {
  const { bay, numbers, given, total } = S.board,
    key = JSON.stringify([bay, numbers, given, total, S.sum]),
    was = dockets.get(M.docket)
  if (was?.key === key) return was.docket
  const docket = setOut(c, M, S)
  dockets.set(M.docket, { key, docket })
  return docket
}
function setOut(c, M, S) {
  const { board, sum } = S,
    { across, down } = board.bay
  const terms = [[{ text: `${num(across)} × ${num(down)}`, ink: 'job' }]],
    how = {
      most: M.wide || M.narrow ? 27 : 34 * M.k,
      least: board.total === null ? 13 : 10,
      tight: M.tight,
    }
  board.numbers.forEach((n, i) =>
    terms.push([
      { text: i ? '+' : '=', ink: 'job' },
      { text: n ? num(n) : null, ink: board.given[i] ? 'job' : 'own', place: i },
    ]),
  )
  const total = (text, more = { ink: 'job' }) => [
    { text: '=', ink: 'job' },
    { text, ...more },
  ]
  // WF-12: the docket's own total is written once it is known, and only its room is kept till then.
  if (board.total === null)
    return setDocket(c, M.docket, sum ? [...terms, total(num(sum))] : terms, {
      ...how,
      later: sum ? [] : [total('888')],
    })
  const own = total(board.total ? num(board.total) : null, { ink: 'own', place: TOTAL }),
    all = setDocket(c, M.docket, [...terms, own], how)
  if (!sum) return all
  // WF-13: it counts up in the total's place, which stays as it was.
  return {
    ...all,
    pieces: all.pieces.map((p) => (p.place === TOTAL ? { ...p, text: num(sum), ink: 'job' } : p)),
  }
}
export function drawWork(c, window, S) {
  const { phase, result } = S,
    after = phase === 'show',
    M = withLines(window, S.board.lines)
  if (M.store && !(after && result.spare)) drawStore(c, M.store, !M.marks)
  if (phase === 'cut') parts(c, M, S)
  else {
    S.pieces.slice(0, after ? undefined : S.down).forEach((list) => {
      for (const p of list) drawDown(c, M, p)
    })
    if (M.marks) breaks(c, M)
  }
  totals(c, M)
  drawDocket(c, docketOf(c, M, S), {
    framed: phase === 'cut' ? S.chosen : null,
    lit: S.lit,
  })
  drawCounter(
    c,
    M.counter,
    S.counter.at,
    [ICONS.wagon, ICONS.stack, ICONS.slab, ICONS.strip, ICONS.tile].slice(-M.counter.wheels.length),
    { lit: S.counter.held, off: phase !== 'cut' },
  )
  drawActions(c, M, LABEL, { after, ready: S.ready, pressed: S.pressed })
  learnButton(c, M.learn, LABEL.learnHow)
}

/** A piece where it lies, or `up` over it. */
function drawDown(c, M, p, { up = 0, ...how } = {}) {
  if (p.kind === 'row') return drawRow(c, rowBox(M, p), M, { up, ...how })
  drawPiece(c, p, pxOf(M, 'across', p.x), pxOf(M, 'down', p.y) - up, M.U, how)
}

/* ───────── what moves ───────── */
/** Tiles coming down, the later pieces of a part after the earlier ones. */
function falling(c, M, S) {
  const beat = laying(S.pieces.map((l) => l.length))
  S.pieces.forEach((list, i) => {
    if (i < S.down) return
    list.forEach((p, j) => {
      const t = (S.t - beat.at(i, j)) / FALL
      if (t <= 0) return
      const k = Math.min(1, t),
        up = (1 - k * k) * Math.min(90, 40 + M.U),
        b = p.kind === 'row' ? rowBox(M, p) : partBox(M, p)
      if (k < 1) {
        c.fillStyle = `rgba(74,35,24,${0.12 + 0.16 * k})`
        c.fillRect(b.x + 2, b.y + 2, b.w - 4, b.h - 4)
      }
      c.save()
      c.globalAlpha = Math.min(1, k * 3)
      drawDown(c, M, p, { up })
      c.restore()
    })
  })
}
/** The bare patch in each part that is short: its tiles, its outline and the box round it. It is asked for in every frame. */
const patches = new WeakMap()
export function gapsOf(M, result) {
  const was = patches.get(result)
  if (was?.bay === M.bay) return was.gaps
  const gaps = M.marks ? quayGaps(M, result) : bayGaps(M, result)
  patches.set(result, { bay: M.bay, gaps })
  return gaps
}
/** WF-18: on a quay it is the rest of a row and the rows under it. */
const quayGaps = (M, result) =>
  result.parts
    .filter((r) => r.missing)
    .map(({ part, written: n }) => {
      const b = partBox(M, part),
        [first, ...more] = bareRows(part, n),
        right = b.x + b.w,
        low = b.y + b.h,
        y = pxOf(M, 'down', first.y),
        begun = first.w < part.w,
        // where the row that was begun leaves off
        laid = rowBox(M, { ...first, x: part.x, w: part.w - first.w, end: part.x + part.w }),
        x = begun ? laid.x + laid.w : b.x
      return {
        part,
        cells: [],
        line:
          begun && more.length
            ? `M${x} ${y}H${right}V${low}H${b.x}V${y + M.U}H${x}z`
            : `M${x} ${y}H${right}V${low}H${x}z`,
        box: more.length ? { ...b, y, h: low - y } : { x, y, w: right - x, h: low - y },
      }
    })
function bayGaps(M, result) {
  return result.parts
    .filter((r) => r.missing)
    .map((r) => {
      const cells = gap(r.part, r.written),
        x0 = Math.min(...cells.map((p) => p.x)),
        y0 = Math.min(...cells.map((p) => p.y)),
        x1 = Math.max(...cells.map((p) => p.x)) + 1,
        y1 = Math.max(...cells.map((p) => p.y)) + 1
      return {
        part: r.part,
        cells,
        line: patchLine(M, cells),
        box: partBox(M, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }),
      }
    })
}
/** Every edge of the patch, whatever its shape. */
function patchLine(M, cells) {
  const has = new Set(cells.map((p) => `${p.x},${p.y}`)),
    X = (x) => pxOf(M, 'across', x),
    Y = (y) => pxOf(M, 'down', y)
  return cells
    .flatMap(({ x, y }) => [
      has.has(`${x},${y - 1}`) ? '' : `M${X(x)} ${Y(y)}H${X(x + 1)}`,
      has.has(`${x},${y + 1}`) ? '' : `M${X(x)} ${Y(y + 1)}H${X(x + 1)}`,
      has.has(`${x - 1},${y}`) ? '' : `M${X(x)} ${Y(y)}V${Y(y + 1)}`,
      has.has(`${x + 1},${y}`) ? '' : `M${X(x + 1)} ${Y(y)}V${Y(y + 1)}`,
    ])
    .join('')
}
/** A few words on a yellow label along the top of a part, where it hides least of `keep`. */
function pill(c, text, b, size, M, keep) {
  const w = widthOf(c, text, size) + size * 1.1,
    at = labelAt(M, b, { w, h: size * 1.6 }, keep),
    { x, y, h } = at
  shape(c, box(x, y + 3, w, h, h / 2), 'rgba(60,30,15,.25)')
  shape(c, box(x, y, w, h, h / 2), '#ffe07a', INK, 2.6)
  word(c, text, x + w / 2, y + h / 2 + 1, size)
}

const HOLDS = { phi: 0.35, wave: 1, t: 0 }
/** Where Shakuntala is at this moment and how she stands. */
export function whereSheIs(M, S) {
  const home = M.who,
    k = M.whoScale,
    idle = { phi: 0.45 }
  if (S.phase !== 'show')
    return { x: home.x, y: home.y, k, pose: S.phase === 'lay' ? { phi: 0.8 } : idle }
  const { t, calm, result } = S
  // §4: the floor is full, so she stays where she is and holds up the docket's slip.
  if (result.outcome === 'total') return { x: home.x, y: home.y, k, slip: true, pose: HOLDS }
  const walk = (from, to, u, then) => {
    if (u >= 1 || calm) return { x: to.x, y: to.y, k, pose: then }
    const e = ease(clamp(u, 0, 1)),
      far = Math.hypot(to.x - from.x, to.y - from.y)
    return {
      x: lerp(from.x, to.x, e),
      y: lerp(from.y, to.y, e),
      k,
      pose: { phi: to.x < from.x ? -1.2 : 1.2, step: (e * far) / (62 * k) },
    }
  }
  if (result.outcome === 'right') {
    const b = M.bay,
      y = b.h < 60 ? b.y + b.h - 2 : b.y + b.h * 0.86,
      from = { x: Math.max(M.scene.x + 30, b.x - 6), y },
      to = standClear(M, { x: b.x + b.w * 0.62, y }),
      done = { phi: 0.35, mood: 'glad', wave: 1, t: 1.2 }
    if (calm || t >= SHOW.slideEnd) return { ...to, k, pose: done, socks: true }
    if (t < SHOW.slideAt)
      return {
        ...walk(home, from, (t - SHOW.runAt) / (SHOW.slideAt - SHOW.runAt), done),
        socks: true,
      }
    const u = (t - SHOW.slideAt) / (SHOW.slideEnd - SHOW.slideAt),
      e = 1 - (1 - u) ** 2.4
    return {
      x: lerp(from.x, to.x, e),
      y,
      k,
      socks: true,
      slide: 1 - u,
      lean: -0.24 * Math.min(1, u * 8) * (1 - u ** 4),
      pose: { phi: 0.7, mood: 'glad', wave: 1, t: 1.2 + u * 3 },
    }
  }
  const [first] = gapsOf(M, result)
  if (!first) return { x: home.x, y: home.y, k, pose: { phi: M.spare.x > home.x ? 0.8 : 0.2 } }
  // At the edge of the patch, and never on it: in front of the bay where it comes to that edge, else above it, else below, else
  // beside it.
  const g = first.box,
    tall = 122 * k,
    half = 32 * k,
    s = M.scene,
    x = clamp(g.x + g.w / 2, s.x + half + 4, s.x + s.w - half - 4)
  let to = { x, y: g.y + 1 }
  const front = M.frame.y + M.frame.h + tall
  if (g.y + g.h > M.bay.y + M.bay.h - 2 && front < M.floor - 4) to = { x, y: front }
  else if (g.y - tall < M.top + 58) {
    if (g.y + g.h + tall < M.floor - 4) to = { x, y: g.y + g.h + tall }
    else {
      const left = g.x - half - 4,
        y = clamp(g.y + g.h * 0.7, M.top + 58 + tall, M.floor - 8)
      to =
        left > s.x + half
          ? { x: left, y }
          : { x: Math.min(s.x + s.w - half - 4, g.x + g.w + half + 4), y }
    }
  }
  return walk(home, standClear(M, to, g), t / SHOW.walkEnd, { phi: 0.2 })
}
function person(c, M, S, her) {
  const { x, y, k } = her
  if (her.slide)
    for (let i = 0; i < 5; i++)
      stroke(
        c,
        `M${x - (46 + i * 9) * k} ${y - (8 + i * 19) * k}h${-(74 - i * 8) * k * (0.4 + her.slide)}`,
        `rgba(255,255,255,${0.85 * Math.min(1, her.slide * 2)})`,
        4.4,
      )
  shade(c, x, y + 1, 27 * k, 6 * k, 0.25)
  at(
    c,
    x,
    y,
    k,
    (c) =>
      People.draw(c, her.socks ? CAST.shakuntalaInSocks : CAST.shakuntala, {
        t: 1,
        fine: clamp(1.3 / k, 0.75, 1),
        blink: S.blink,
        ...her.pose,
      }),
    her.lean ?? 0,
  )
  if (her.slip) at(c, x, y, k, slip)
}
/** The docket's slip in her raised hand: parts added up, and a ring round what they came to. */
function slip(c) {
  c.save()
  c.translate(31, -78)
  c.rotate(0.1)
  shape(c, box(-13, -17, 27, 34, 2.4), '#fffaf0', INK, 2.4)
  for (const [y, w] of [
    [-10, 15],
    [-4.5, 11],
    [1, 13],
  ])
    stroke(c, `M${8 - w} ${y}h${w}`, JOB_INK, 2)
  stroke(c, 'M-8 5.4h17', INK, 1.4)
  stroke(c, 'M-3 10.8h8', OWN_INK, 2.4)
  shape(c, oval(1, 10.8, 8.6, 4.6), null, FLAG, 1.9)
  c.restore()
}
/** A place that has to be read past, with a little room round it. */
const read = ({ x, y, w, h }) => ({ b: { x: x - 4, y: y - 4, w: w + 8, h: h + 8 }, w: 60 })
/** What her words stay off: what is short or to spare, and the bay. */
const keepClear = (c, M, S, her) => [
  // where she has little room of her own
  ...(M.marks
    ? [
        {
          b: { x: her.x - 24 * her.k, y: her.y - 116 * her.k, w: 48 * her.k, h: 116 * her.k },
          w: 40,
        },
      ]
    : []),
  ...(S.result?.spare ? [{ b: M.spare, w: 3 }] : []),
  ...(S.result ? gapsOf(M, S.result).map((g) => ({ b: g.box, w: 6 })) : []),
  ...(S.result?.parts ?? [])
    .filter((r) => r.missing || r.spare)
    .map((r) => ({ b: { ...partBox(M, r.part), y: partBox(M, r.part).y - 20 }, w: 2 })),
  { b: M.bay, w: 0.6 },
  ...(['right', 'total'].includes(S.result?.outcome) ? litPlaces(c, M, S.board) : []).map(read),
  ...totalsOf(M).map((t) => read(t.box)),
]
/** WF-13: where each part's sides and number are when it lights up in turn. */
const litPlaces = (c, M, board) => [
  ...board.parts
    .map((part, i) => writingIn(c, M, part, num(board.numbers[i]), partBox(M, part)))
    .filter((put) => put.how !== 'tag'),
  ...tagged(c, M, board),
]

/**
 * TS-31: where the opening line goes: under the top bar or beside its button, over the width's tag (WF-01), in smaller words where
 * that is what it takes; along the foot of the floor where there is no room for it.
 */
export function openingAt(c, M, text) {
  const { caption: cap, learn, scene: s, wide } = M,
    high = wide ? M.top + 2 : learn.y + learn.h + 2,
    low = totalsOf(M)[0].box.y - 2,
    room = cap.w + (wide ? 6 : 0)
  // On one line where it goes, before two in bigger words.
  for (const [most, least] of [
    [1, 14],
    [9, 13],
  ])
    for (let size = 18; size >= least; size--) {
      const b = bubbleSize(c, text, Math.min(room, 460 * M.k), size)
      if (b.lines.length <= most && b.w <= room && b.h <= low - high)
        return {
          ...b,
          x: cap.x + Math.max(0, (cap.w - b.w) / 2),
          y: clamp(cap.y + (cap.h - b.h) / 2, high, low - b.h),
        }
    }
  const b = bubbleSize(c, text, s.w - 12, 14)
  return { ...b, x: s.x + (s.w - b.w) / 2, y: M.floor - b.h - 5 }
}

/** The string in the player's hand, held taut at both rails and pulled at the finger. */
function string(c, M, p) {
  const across = p.side === 'across',
    { x0, y0, x1, y1 } = lineOn(M, p.side, p.anchor)
  const [fx, fy] = across
    ? [p.finger, clamp(p.along, y0 + 12, y1 - 12)]
    : [clamp(p.along, x0 + 12, x1 - 12), p.finger]
  const near = (a, b, t) => lerp(a, b, t),
    d =
      `M${x0} ${y0}L${near(x0, fx, 0.8)} ${near(y0, fy, 0.8)}` +
      `Q${fx} ${fy} ${near(x1, fx, 0.8)} ${near(y1, fy, 0.8)}L${x1} ${y1}`
  c.save()
  if (p.gone) c.globalAlpha *= 0.45
  stroke(c, d, 'rgba(255,255,255,.85)', 8)
  if (p.gone) c.setLineDash([3, 9])
  stroke(c, d, CHALK, 4.4)
  c.setLineDash([])
  for (const [x, y] of [
    [x0, y0],
    [x1, y1],
  ])
    shape(c, oval(x, y, M.wide || M.narrow ? 7 : 9), '#fbc84a', '#7d4a0c', 3)
  c.restore()
}
/** WF-02: the lengths the string makes, one on each side of it. */
function stringNumbers(c, M, { side, at: n, place, size, box: b, halves }) {
  const across = side === 'across',
    X = pxOf(M, 'across', n),
    Y = pxOf(M, 'down', n),
    r = size * 0.3
  if (place === 'out') {
    // The string runs on to it: behind the bay's own tag, or aside to where it is beside that one.
    const end = lineAt(M, side, n),
      { box: t } = totalsOf(M)[0],
      behind = across && b.y + b.h < t.y && X > t.x - 5 && X < t.x + t.w + 5,
      to = X > b.x && X < b.x + b.w ? X : halves[1].x,
      d = across
        ? `M${X} ${behind ? t.y - 4 : end.y0}L${to} ${b.y + b.h}`
        : `M${end.x1} ${Y}H${b.x}`
    stroke(c, d, 'rgba(255,255,255,.85)', 8)
    stroke(c, d, CHALK, 4.4)
  }
  shape(c, box(b.x - 2, b.y - 2, b.w + 4, b.h + 4, r + 2), 'rgba(255,255,255,.85)')
  shape(c, box(b.x, b.y, b.w, b.h, r), '#e3f0ff', CHALK, 3)
  const next = halves[1]
  stroke(c, across ? `M${next.x} ${b.y}v${b.h}` : `M${b.x} ${next.y}h${b.w}`, CHALK, 3.4)
  for (const h of halves) word(c, num(h.n), h.x + h.w / 2, h.y + h.h / 2 + size * 0.06, size)
}
/** The string let go: it swings either way and dies down, and the chalk flies off it. */
export const SWING = 520
function twang(c, M, { side, at: n, from, t, wiped }) {
  const { x0, y0, x1, y1 } = lineAt(M, side, n),
    across = side === 'across',
    q = seeded(n * 31 + 7),
    k = t / SWING
  if (!wiped && k < 1) {
    const b = from * Math.cos(t / 14) * Math.exp(-t / 120) * 2,
      mx = (x0 + x1) / 2 + (across ? b : 0),
      my = (y0 + y1) / 2 + (across ? 0 : b),
      d = `M${x0} ${y0}Q${mx} ${my} ${x1} ${y1}`
    stroke(c, d, 'rgba(255,255,255,.8)', 7)
    stroke(c, d, CHALK, 4.4)
  }
  const long = Math.hypot(x1 - x0, y1 - y0)
  for (let i = 0; i < Math.min(90, long / 5); i++) {
    const a = q(),
      out = (q() - 0.5) * 2 * (18 + 34 * q()) * (1 - (1 - k) ** 2.6),
      drop = 12 * k * k,
      r = (1.4 + q() * 3) * (1 - k * 0.5)
    shape(
      c,
      oval(
        lerp(x0, x1, a) + (across ? out : (q() - 0.5) * 9),
        lerp(y0, y1, a) + (across ? (q() - 0.5) * 9 : out) + drop,
        r,
      ),
      `rgba(96,152,222,${0.62 * (1 - k) ** 1.4})`,
    )
  }
}
function tools(c, M, { side, at: n }, can) {
  const { x0, y0, x1, y1 } = lineAt(M, side, n)
  stroke(c, `M${x0} ${y0}L${x1} ${y1}`, 'rgba(255,224,122,.75)', 11)
  stroke(c, `M${x0} ${y0}L${x1} ${y1}`, CHALK, 5)
  for (const [x, y] of [
    [x0, y0],
    [x1, y1],
  ])
    shape(c, oval(x, y, 8), '#fbc84a', '#7d4a0c', 3)
  const turn = side === 'across' ? 0 : Math.PI / 2
  for (const b of lineTools(M, side, n)) {
    const on = b.act === 'wipe' || can[b.act],
      x = b.x + b.w / 2,
      y = b.y + b.h / 2
    shape(c, box(b.x, b.y + 4, b.w, b.h, 14), 'rgba(60,30,15,.3)')
    shape(c, box(b.x, b.y, b.w, b.h, 14), on ? '#fffaf0' : '#ddd2bd', INK, 3)
    if (b.act === 'wipe')
      // a felt eraser, with a little chalk on it
      at(c, x, y, 1, (c) => {
        shape(c, box(-15, -9, 30, 11, 3), '#b87238', INK, 2.6)
        shape(c, box(-15, 1, 30, 9, 2), '#6f7f92', INK, 2.6)
        stroke(c, 'M-10 14h3M-2 15h5M8 14h3', CHALK, 2.4)
      })
    else
      at(
        c,
        x,
        y,
        1,
        (c) =>
          shape(
            c,
            b.act === 'less' ? 'M-9 0L6 -11V11z' : 'M9 0L-6 -11V11z',
            on ? CHALK : '#a89c86',
            on ? INK : '#8b8071',
            2.6,
          ),
        turn,
      )
  }
}
/** WF-16: the small hand, showing a first move over and over. */
function showHow(c, M, { move, t }, calm, docket) {
  const k = M.wide || M.narrow ? 0.9 : 1.1 * M.k,
    u = calm ? 0.55 : (t % 2800) / 2800,
    fade = calm ? 1 : Math.min(1, u * 9, (1 - u) * 6)
  if (move === 'wheel') {
    const b = M.counter.wheels.at(-1),
      go = ease(clamp((u - 0.18) / 0.5, 0, 1)),
      x = b.x + b.w * 0.82,
      y = b.y + b.h * (0.2 + 0.55 * go)
    c.save()
    c.globalAlpha *= fade
    stroke(
      c,
      `M${b.x + b.w * 0.13} ${b.y + b.h * 0.24}V${b.y + b.h * 0.76}m-6 -8l6 9l6 -9`,
      FLAG,
      4,
    )
    c.restore()
    hand(c, x, y, k, fade)
    return
  }
  if (move === 'total') {
    // It comes to the total's place, and taps it twice.
    const p = docket.pieces.find((q) => q.place === TOTAL),
      far = 1 - ease(clamp(u / 0.3, 0, 1)),
      tap = calm ? 0 : Math.max(0, Math.sin((clamp((u - 0.36) / 0.4, 0, 1) * 4 - 0.5) * Math.PI))
    hand(c, p.x + p.w * 0.6 + far * 26, p.y + 2 + far * 34 + tap * 9, k, fade)
    return
  }
  const go = ease(clamp((u - 0.12) / 0.6, 0, 1)),
    n = 20,
    y0 = M.bay.y - M.rail / 2,
    y = lerp(y0, M.bay.y + M.bay.h + M.rail / 2, go),
    x = pxOf(M, 'across', n)
  c.save()
  c.globalAlpha *= fade * 0.9
  stroke(c, `M${x} ${M.bay.y - M.rail - 5}L${x} ${y}`, 'rgba(255,255,255,.8)', 8)
  stroke(c, `M${x} ${M.bay.y - M.rail - 5}L${x} ${y}`, CHALK, 4.4)
  shape(c, oval(x, M.bay.y - M.rail - 5, 7), '#fbc84a', '#7d4a0c', 3)
  c.restore()
  hand(c, x, y, k, fade)
}

/** WF-13, after a miss: a missed part's rows come in one by one. Gives back the part, for its label. */
function missedRows(c, M, S) {
  const missed = S.result.parts.filter((r) => r.missing || r.spare),
    now = rowsShown(S.t, missed.length, S.calm)
  if (!now) return null
  const { part } = missed[now.index],
    b = partBox(M, part)
  for (let i = 0; i < Math.ceil(now.k * part.h); i++)
    shape(
      c,
      box(b.x + 1, b.y + i * M.U + 1, b.w - 2, M.U - 2, Math.min(5, M.U * 0.25)),
      i % 2 ? null : 'rgba(255,240,170,.3)',
      '#fff6c8',
      clamp(M.U * 0.13, 1, 3),
    )
  shape(c, box(b.x, b.y, b.w, b.h, 4), null, '#f0a91c', 4)
  return { part, b }
}

/** A soft light on a place of the docket, `k` from none to all of it. */
function lightOn(c, { size, lh, pieces }, place, k) {
  const p = pieces.find((q) => q.place === place)
  if (!p || k <= 0) return
  const b = box(p.x - size * 0.24, p.y - lh * 0.47, p.w + size * 0.48, lh * 0.94, 8)
  c.save()
  c.globalAlpha *= k
  shape(c, b, 'rgba(255,214,84,.5)', 'rgba(255,190,40,.45)', 9)
  shape(c, b, null, '#e8930c', 3.4)
  c.restore()
}
/** WF-09: the first place still to be written, on the docket and on the floor. */
function showMissing(c, M, S) {
  const { place, t } = S.nudge,
    k = S.calm ? 1 : Math.sin(clamp(t / NUDGE, 0, 1) * Math.PI) ** 0.6
  lightOn(c, docketOf(c, M, S), place, k)
  if (place === TOTAL) return
  const tag = tagged(c, M, S.board).find((p) => p.i === place),
    b = tag ?? partBox(M, S.board.parts[place])
  c.save()
  c.globalAlpha *= k
  shape(c, box(b.x + 2, b.y + 2, b.w - 4, b.h - 4, 8), 'rgba(255,214,84,.45)', '#fff', 8)
  shape(c, box(b.x + 2, b.y + 2, b.w - 4, b.h - 4, 8), null, '#e8930c', 4.4)
  c.restore()
}
export const NUDGE = 1100
/** WF-13: the ring round a total that was off, drawn by hand. */
function ringTotal(c, { size, lh, pieces }) {
  const p = pieces.find((q) => q.place === TOTAL),
    x = p.x + p.w / 2,
    a = p.w / 2 + size * 0.42,
    b = lh * 0.52
  for (const [line, w] of [
    ['#fff', 6.5],
    [FLAG, 3.6],
  ]) {
    c.beginPath()
    c.ellipse(x, p.y, a, b, -0.03, -2.2, Math.PI * 2 - 1.9)
    c.strokeStyle = line
    c.lineWidth = w
    c.lineCap = 'round'
    c.stroke()
  }
}

/** WF-13: the part that is lit with its own sides and number after the result, or null. */
function litNow({ phase, result, board, t, calm }) {
  if (phase !== 'show') return null
  if (result.outcome === 'total') return turns(t, board.parts.length).lit
  if (result.outcome !== 'right' || calm) return null
  return counting(t, board.numbers)?.lit ?? null
}
function lightPart(c, b) {
  shape(c, box(b.x, b.y, b.w, b.h, 4), 'rgba(255,240,170,.55)', '#fff', 7)
  shape(c, box(b.x, b.y, b.w, b.h, 4), null, '#f0a91c', 4)
}

export function drawLive(c, window, S) {
  const { phase, t, calm, result } = S,
    M = withLines(window, S.board.lines)
  let rows = null
  if (phase === 'lay') falling(c, M, S)
  if (phase === 'show') {
    const right = result.outcome === 'right'
    if (right) {
      const show = calm ? 1 : clamp(t / SHOW.reveal, 0, 1)
      let slab = 0
      S.pieces.forEach((list) => {
        for (const p of list) {
          if (p.kind === 'tile') continue
          const own = p.kind === 'slab' ? S.pictures[slab++ % S.pictures.length] : S.pictures[0],
            wait = clamp(show * 1.6 - (p.x / M.bayTiles.across) * 0.6, 0, 1)
          if (wait > 0) drawDown(c, M, p, { picture: own, show: wait })
        }
      })
      if (M.marks) breaks(c, M)
      const now = counting(calm ? Infinity : t, S.board.numbers)
      if (now && now.lit !== null) lightPart(c, partBox(M, S.board.parts[now.lit]))
    } else if (result.outcome === 'total') {
      const lit = litNow(S)
      if (lit !== null) lightPart(c, partBox(M, S.board.parts[lit]))
      ringTotal(c, docketOf(c, M, S))
    } else {
      rows = missedRows(c, M, S)
      const beat = calm ? 1 : 0.65 + 0.35 * Math.sin(Math.min(t, 2400) / 190)
      for (const g of gapsOf(M, result)) {
        // its tiles can be counted
        if (M.U >= 5)
          for (const p of g.cells) {
            const b = partBox(M, p)
            shape(c, box(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 2), null, 'rgba(74,35,24,.2)', 1)
          }
        const d = g.line
        stroke(c, d, '#fff', Math.min(8, 3 + M.U * 0.25))
        c.save()
        c.globalAlpha = beat
        stroke(c, d, FLAG, Math.min(4.5, 2 + M.U * 0.12))
        c.restore()
      }
    }
  }
  const her = whereSheIs(M, S)
  if (phase === 'show' && result.spare)
    drawSpare(c, result.spare, M.spare, spareShown(t, Math.min(60, result.spare), calm))
  if (S.pull) string(c, M, S.pull)
  if (S.tool) tools(c, M, S.tool, S.can)
  if (S.numbers) stringNumbers(c, M, S.numbers)
  person(c, M, S, her)
  if (S.snap) twang(c, M, S.snap)
  const lit = litNow(S)
  if (lit !== null) {
    // over her, wherever she has slid to
    const part = S.board.parts[lit],
      text = num(S.board.numbers[lit]),
      put = writingIn(c, M, part, text, partBox(M, part))
    if (put.how === 'tag') {
      const tags = tagged(c, M, S.board).filter((t) => t.i === lit)
      partTags(c, tags, { chosen: lit, given: S.board.parts.map(() => true) })
    } else writePart(c, put, text, true, '#fffaf0')
  }
  if (S.glow !== null && S.glow !== undefined)
    lightOn(c, docketOf(c, M, S), TOTAL, calm ? 0.85 : 0.5 - 0.5 * Math.cos(S.glow / 330))
  if (S.nudge) showMissing(c, M, S)
  if (rows)
    pill(c, rowsLine(rows.part), rows.b, M.wide || M.narrow ? 16 : 21 * M.k, M, [
      ...gapsOf(M, result).map((g) => ({ b: g.box, w: 1 })),
      {
        b: { x: her.x - 30 * her.k, y: her.y - 122 * her.k, w: 60 * her.k, h: 122 * her.k },
        w: 1,
      },
      ...(result.spare ? [{ b: M.spare, w: 1 }] : []),
      ...totalsOf(M).map((t) => read(t.box)),
    ])
  if (S.said) {
    c.save()
    c.globalAlpha *= S.fade ?? 1
    if (S.said.plain) bubble(c, openingAt(c, M, S.said.text), null)
    else
      drawSpeech(c, M, S.said.text, her, keepClear(c, M, S, her), M.floor, {
        // Only where nearer to her they would cover what is to be read: at her feet, along the wall, or low down.
        spots: (b) => [
          [her.x - b.w / 2, her.y + 24, 8],
          ...[her.x - b.w / 2, M.scene.x + 6, M.scene.x + M.scene.w - b.w - 6].flatMap((x) => [
            [x, M.top + 60, 40],
            [x, M.floor - b.h - 8, 40],
          ]),
        ],
      })
    c.restore()
  }
  if (S.how && !S.pull) showHow(c, M, S.how, calm, docketOf(c, M, S))
}
