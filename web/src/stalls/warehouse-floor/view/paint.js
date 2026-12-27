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
import { gap, kindOf, LABEL, rowsLine } from '../logic/index.ts'
import { counting, FALL, laying, rowsShown, SHOW, spareShown } from './beats.js'
import {
  beside,
  besides,
  labelAt,
  lineAt,
  lineTools,
  partBox,
  partWriting,
  standClear,
  totalsOf,
} from './layout.js'
import { drawPiece, drawSpare, drawStore, ICONS, TINT } from './tiles.js'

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
  const { W, H, bay, frame, U, bayTiles, rail } = M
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
  for (let i = 0; i <= bayTiles.across; i++)
    mark(bayTiles.across, i, (l) => `M${bay.x + i * U} ${bay.y - 3}v${-l}`)
  for (let i = 0; i <= bayTiles.down; i++)
    mark(bayTiles.down, i, (l) => `M${bay.x - 3} ${bay.y + i * U}h${-l}`)
  drawDesk(c, M)
}

/* ───────── the work ───────── */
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
/** WF-41: the parts too small to be written in, each with its text and its tag beside the bay. */
function tagged(c, M, { parts, numbers }) {
  const texts = numbers.map((n) => (n ? String(n) : '')),
    small = parts.filter((part, i) => partWriting(M, part, texts[i], measured(c)).how === 'tag')
  return beside(M, small).map((at) => {
    const i = parts.indexOf(at.part)
    return { ...at, i, text: texts[i] }
  })
}
/** Those tags, each with a line to its part. */
function partTags(c, tags, { chosen = null, given }) {
  for (const p of tags) {
    const to = { x: clamp(p.cx, p.x, p.x + p.w), y: clamp(p.cy, p.y, p.y + p.h) }
    stroke(c, `M${p.cx} ${p.cy}L${to.x} ${to.y}`, '#fff6e0', 5)
    stroke(c, `M${p.cx} ${p.cy}L${to.x} ${to.y}`, INK, 2)
    shape(c, oval(p.cx, p.cy, 3), INK)
  }
  for (const p of tags) {
    const on = p.i === chosen
    shape(c, box(p.x, p.y, p.w, p.h, 8), '#fffaf0', on ? FLAG : WOOD, on ? 3.6 : 2.4)
    word(c, `${p.part.w}×${p.part.h}`, p.x + p.w * 0.3, p.y + p.h / 2 + 1, 15)
    if (p.text)
      word(c, p.text, p.x + p.w * 0.73, p.y + p.h / 2 + 1, p.text.length > 2 ? 17 : 19, {
        fill: given[p.i] ? JOB_INK : OWN_INK,
        font: HAND,
      })
    else stroke(c, `M${p.x + p.w * 0.58} ${p.y + p.h * 0.76}h${p.w * 0.3}`, OWN_INK, 2.4)
  }
}
function parts(c, M, S) {
  const { board, chosen } = S
  board.parts.forEach((part) => {
    const b = partBox(M, part)
    c.fillStyle = TINT[kindOf(part)]
    c.fillRect(b.x, b.y, b.w, b.h)
  })
  for (const side of ['across', 'down'])
    for (const n of board.lines[side])
      if (!(S.pull && !S.pull.gone && S.pull.side === side && S.pull.at === n)) chalk(c, M, side, n)
  board.parts.forEach((part, i) => {
    const b = partBox(M, part),
      n = board.numbers[i],
      text = n ? String(n) : ''
    if (i === chosen) {
      const m = Math.min(4, b.w * 0.07, b.h * 0.07),
        ring = box(b.x + m, b.y + m, b.w - m * 2, b.h - m * 2, 8)
      shape(c, ring, null, '#fff', Math.min(9, m * 2.2))
      shape(c, ring, null, FLAG, Math.min(4.5, 1.6 + m * 0.7))
    }
    let put = writingIn(c, M, part, text, b)
    if (put.how === 'tag') return
    // What the string's own numbers would cover moves over, or waits where there is no room.
    const tag = S.numbers?.box
    if (tag && over(put, tag)) put = writingIn(c, M, part, text, besides(b, tag))
    if (put.how !== 'tag') writePart(c, put, text, board.given[i])
  })
  partTags(c, tagged(c, M, board), { chosen, given: board.given })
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
    word(c, String(n), b.x + b.w / 2, b.y + b.h / 2 + size * 0.06, size)
  }
}
export function docketOf(c, M, S) {
  const { board, sum } = S,
    { across, down } = board.bay
  const terms = [[{ text: `${across} × ${down}`, ink: 'job' }]]
  board.numbers.forEach((n, i) =>
    terms.push([
      { text: i ? '+' : '=', ink: 'job' },
      { text: n ? String(n) : null, ink: board.given[i] ? 'job' : 'own', place: i },
    ]),
  )
  const total = (n) => [
    { text: '=', ink: 'job' },
    { text: String(n), ink: 'job' },
  ]
  return setDocket(c, M.docket, sum ? [...terms, total(sum)] : terms, {
    most: M.wide || M.narrow ? 27 : 34 * M.k,
    later: sum ? [] : [total(888)],
  })
}
export function drawWork(c, M, S) {
  const { phase, result } = S,
    after = phase === 'show'
  if (M.store && !(after && result.spare)) drawStore(c, M.store)
  if (phase === 'cut') parts(c, M, S)
  else {
    S.pieces.slice(0, after ? undefined : S.down).forEach((list) => {
      for (const p of list) drawPiece(c, p, M.bay.x + p.x * M.U, M.bay.y + p.y * M.U, M.U)
    })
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
    [ICONS.slab, ICONS.strip, ICONS.tile].slice(-M.counter.wheels.length),
    { lit: S.counter.held, off: phase !== 'cut' },
  )
  drawActions(c, M, LABEL, { after, ready: S.ready, pressed: S.pressed })
  learnButton(c, M.learn, LABEL.learnHow)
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
        x = M.bay.x + p.x * M.U,
        y = M.bay.y + p.y * M.U
      if (k < 1) {
        c.fillStyle = `rgba(74,35,24,${0.12 + 0.16 * k})`
        c.fillRect(x + 2, y + 2, p.w * M.U - 4, p.h * M.U - 4)
      }
      c.save()
      c.globalAlpha = Math.min(1, k * 3)
      drawPiece(c, p, x, y - up, M.U)
      c.restore()
    })
  })
}
/** The bounds of the bare patch in each part that is short. */
export function gapsOf(M, result) {
  return result.parts
    .filter((r) => r.missing)
    .map((r) => {
      const cells = gap(r.part, r.written),
        x0 = Math.min(...cells.map((p) => p.x)),
        y0 = Math.min(...cells.map((p) => p.y)),
        x1 = Math.max(...cells.map((p) => p.x)) + 1,
        y1 = Math.max(...cells.map((p) => p.y)) + 1
      return { part: r.part, cells, box: partBox(M, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }) }
    })
}
/** Every edge of the patch, whatever its shape. */
function patchLine(M, cells) {
  const has = new Set(cells.map((p) => `${p.x},${p.y}`)),
    X = (x) => M.bay.x + x * M.U,
    Y = (y) => M.bay.y + y * M.U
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

/** Where Shakuntala is at this moment and how she stands. */
export function whereSheIs(M, S) {
  const home = M.who,
    k = M.whoScale,
    idle = { phi: 0.45 }
  if (S.phase !== 'show')
    return { x: home.x, y: home.y, k, pose: S.phase === 'lay' ? { phi: 0.8 } : idle }
  const { t, calm, result } = S,
    walk = (from, to, u, then) => {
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
}
/** A place that has to be read past, with a little room round it. */
const read = ({ x, y, w, h }) => ({ b: { x: x - 4, y: y - 4, w: w + 8, h: h + 8 }, w: 60 })
/** What her words stay off: what is short or to spare, and the bay. */
const keepClear = (c, M, S) => [
  ...(S.result?.spare ? [{ b: M.spare, w: 3 }] : []),
  ...(S.result ? gapsOf(M, S.result).map((g) => ({ b: g.box, w: 6 })) : []),
  ...(S.result?.parts ?? [])
    .filter((r) => r.missing || r.spare)
    .map((r) => ({ b: { ...partBox(M, r.part), y: partBox(M, r.part).y - 20 }, w: 2 })),
  { b: M.bay, w: 0.6 },
  ...(S.result?.outcome === 'right' ? litPlaces(c, M, S.board) : []).map(read),
  ...totalsOf(M).map((t) => read(t.box)),
]
/** WF-13: where each part's sides and number are when it lights up in turn. */
const litPlaces = (c, M, board) => [
  ...board.parts
    .map((part, i) => writingIn(c, M, part, String(board.numbers[i]), partBox(M, part)))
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
    { x0, y0, x1, y1 } = lineAt(M, p.side, p.anchor)
  const [fx, fy] = across
    ? [M.bay.x + p.finger * M.U, clamp(p.along, y0 + 12, y1 - 12)]
    : [clamp(p.along, x0 + 12, x1 - 12), M.bay.y + p.finger * M.U]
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
    X = M.bay.x + n * M.U,
    Y = M.bay.y + n * M.U,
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
  for (const h of halves) word(c, String(h.n), h.x + h.w / 2, h.y + h.h / 2 + size * 0.06, size)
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
function showHow(c, M, { move, t }, calm) {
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
  const go = ease(clamp((u - 0.12) / 0.6, 0, 1)),
    n = 20,
    y0 = M.bay.y - M.rail / 2,
    y = lerp(y0, M.bay.y + M.bay.h + M.rail / 2, go),
    x = M.bay.x + n * M.U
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

export function drawLive(c, M, S) {
  const { phase, t, calm, result } = S
  let rows = null
  if (phase === 'lay') falling(c, M, S)
  if (phase === 'show') {
    const right = result.outcome === 'right'
    if (right) {
      const show = calm ? 1 : clamp(t / SHOW.reveal, 0, 1)
      let slab = 0
      S.pieces.forEach((list, i) => {
        for (const p of list) {
          if (p.kind === 'tile') continue
          const own = p.kind === 'slab' ? S.pictures[slab++ % S.pictures.length] : S.pictures[0],
            wait = clamp(show * 1.6 - (p.x / M.bayTiles.across) * 0.6, 0, 1)
          if (wait > 0)
            drawPiece(c, p, M.bay.x + p.x * M.U, M.bay.y + p.y * M.U, M.U, {
              picture: own,
              show: wait,
            })
        }
        const now = counting(calm ? Infinity : t, S.board.numbers)
        if (now && now.lit === i) {
          const b = partBox(M, S.board.parts[i])
          shape(c, box(b.x, b.y, b.w, b.h, 4), 'rgba(255,240,170,.55)', '#fff', 7)
          shape(c, box(b.x, b.y, b.w, b.h, 4), null, '#f0a91c', 4)
        }
      })
    } else {
      rows = missedRows(c, M, S)
      const beat = calm ? 1 : 0.65 + 0.35 * Math.sin(Math.min(t, 2400) / 190)
      for (const g of gapsOf(M, result)) {
        // its tiles can be counted
        for (const p of g.cells) {
          const b = partBox(M, p)
          shape(c, box(b.x + 1, b.y + 1, b.w - 2, b.h - 2, 2), null, 'rgba(74,35,24,.2)', 1)
        }
        const d = patchLine(M, g.cells)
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
  const now = phase === 'show' && result.outcome === 'right' ? counting(t, S.board.numbers) : null
  if (now && now.lit !== null && !calm) {
    // over her, wherever she has slid to
    const part = S.board.parts[now.lit],
      text = String(S.board.numbers[now.lit]),
      put = writingIn(c, M, part, text, partBox(M, part))
    if (put.how === 'tag') {
      const tags = tagged(c, M, S.board).filter((t) => t.i === now.lit)
      partTags(c, tags, { chosen: now.lit, given: S.board.parts.map(() => true) })
    } else writePart(c, put, text, true, '#fffaf0')
  }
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
      drawSpeech(c, M, S.said.text, her, keepClear(c, M, S), M.floor, {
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
  if (S.how && !S.pull) showHow(c, M, S.how, calm)
}
