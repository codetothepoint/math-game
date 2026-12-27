// Loading Dock as it is drawn (specs/stalls/w04-loading-dock.md; the look is specs/design/world-04/port-ledger/reference/
// loading-dock.png). Three pictures, one over the other: the room, which only a new window or a new round changes; the bench,
// which each move of the player's changes; and the dock itself, where things move. Each takes a canvas context, so they can be
// drawn anywhere.
import { People } from '../../../places/hearthbake/people.js'
import { CAST } from '../../../places/port-ledger/cast.js'
import { drawActions, drawCaption, drawDesk, drawSpeech, placeSpeech } from '../../shared/desk.js'
import { drawDocket, setDocket } from '../../shared/docket.js'
import {
  at,
  box,
  clamp,
  ease,
  hand,
  INK,
  learnButton,
  oval,
  seeded,
  shade,
  shape,
  stroke,
  widthOf,
  word,
} from '../../shared/pen.js'
import { drawCounter } from '../../shared/wheels.js'
import { LABEL, WRITE } from '../logic/index.ts'
import { hopping, reasons, RIGHT, rolling, SHORT, tooting } from './beats.js'
import { inTruck, onPlatform } from './crane.js'
import { drawPiece, ICONS } from './crates.js'
import { THROW } from './layout.js'
import { bounds } from './pieces.js'

/** LD-43: each truck's color and the shape of its badge. The first four are the four teeth of the roof. */
const TRUCKS = [
  ['#e0564a', '#b23a33', '#6b1a14'],
  ['#fbc84a', '#dd9f1c', '#7d4a0c'],
  ['#4fb0a6', '#36857d', '#174b48'],
  ['#5b86c9', '#40659f', '#1c3259'],
  ['#f08a3c', '#c9661c', '#74340a'],
  ['#9a6cc0', '#774b9d', '#3f2260'],
  ['#ee8fb0', '#cf6189', '#7a2747'],
  ['#86b84e', '#629030', '#33500f'],
  ['#b98a62', '#946641', '#4d2f17'],
]
const BADGE = [
  'M10 0A10 10 0 1 1 -10 0A10 10 0 1 1 10 0z',
  'M0 -11L11 9H-11z',
  'M-9 -9H9V9H-9z',
  'M0 -12l3.4 7.4 8 1 -6 5.4 1.7 8L0 5.7l-7.1 4.1 1.7 -8 -6 -5.4 8 -1z',
  'M0 -12L10 0L0 12L-10 0z',
  'M0 10C-16 -1 -9 -12 0 -5C9 -12 16 -1 0 10z',
  'M-4 -11H4V-4H11V4H4V11H-4V4H-11V-4H-4z',
  'M4 -11A11.5 11.5 0 1 0 4 11A12.5 12.5 0 0 1 4 -11z',
  'M-6 -10H6L11.5 0L6 10H-6L-11.5 0z',
]
export const LOOKS = TRUCKS.length

/* ───────── the room ───────── */
export function drawRoom(c, M) {
  const { W, H, scene: s, platform: p, edge, yard, small } = M,
    lw = small ? 2.4 : 3.4,
    sky = c.createLinearGradient(0, 0, 0, p.y)
  sky.addColorStop(0, '#bfe8f8')
  sky.addColorStop(1, '#e9f7ee')
  c.fillStyle = sky
  c.fillRect(0, 0, W, p.y + 2)
  // the river, the shed and its four teeth
  const kx = s.w / 800,
    ky = clamp((p.y - M.top) / 202, 0.34, 1.5),
    X = (v) => s.x + v * kx,
    Y = (v) => p.y + (v - 202) * ky
  for (const [x, y, k] of [
    [90, 92, 1],
    [690, 80, 1.2],
  ])
    at(c, X(x), Y(y), k * ky, (c) =>
      shape(c, 'M-40 0q6 -18 26 -12q14 -18 32 -4q22 -4 24 16z', '#fff'),
    )
  shape(c, box(-4, Y(130), W + 8, p.y - Y(130) + 4, 0), '#5fb8e2')
  for (const [x, y] of [
    [8, 152],
    [34, 172],
    [14, 190],
    [748, 150],
    [776, 176],
    [752, 190],
  ])
    stroke(c, `M${X(x)} ${Y(y)}h${16 * kx}`, '#c9ebf8', lw * 0.9)
  for (let i = 0; i < 4; i++) {
    const x = 80 + i * 160,
      [roof, , line] = TRUCKS[i]
    shape(
      c,
      `M${X(x)} ${Y(142)}V${Y(84)}L${X(x + 150)} ${Y(120)}H${X(x + 160)}V${Y(142)}z`,
      '#fdf0d0',
      '#234a6b',
      lw,
    )
    shape(
      c,
      `M${X(x - 8)} ${Y(82)}L${X(x + 158)} ${Y(120)}L${X(x + 155)} ${Y(133)}L${X(x - 11)} ${Y(95)}z`,
      roof,
      line,
      lw,
    )
    shape(c, box(X(x + 16), Y(104), 38 * kx, 20 * ky, 3), '#c9edfb', '#3b6f86', lw * 0.76)
  }
  shape(c, box(X(66), Y(138), 668 * kx, p.y - Y(138), 0), '#7fb0d8', '#234a6b', lw)
  const rib = Math.max(9, 18 * kx)
  for (let x = X(66) + rib; x < X(734) - 2; x += rib)
    stroke(c, `M${x} ${Y(141)}V${p.y - 2}`, '#6a9dc8', small ? 1.4 : 2)

  // the platform's boards
  shape(c, box(-6, p.y, W + 12, p.h, 0), '#e6bd84', '#5e3112', lw)
  const board = Math.max(15, p.h / 7),
    q = seeded(3)
  for (let y = p.y + board; y < p.y + p.h - 4; y += board)
    stroke(c, `M0 ${y}H${W}`, '#cf9f63', small ? 1.6 : 2.4)
  for (let i = 0; i < 26; i++) {
    const y = p.y + ((q() * (p.h / board)) | 0) * board,
      x = q() * W
    stroke(c, `M${x} ${y + 2}v${board - 4}`, '#cf9f63', small ? 1.6 : 2.4)
  }
  // its edge, striped so that nobody rolls off it
  c.save()
  c.beginPath()
  c.rect(-6, edge.y, W + 12, edge.h)
  c.clip()
  shape(c, box(-6, edge.y, W + 12, edge.h, 0), '#fff')
  const e = edge.h
  for (let x = -e * 2; x < W + e * 2; x += e * 2.3) {
    shape(c, `M${x} ${edge.y}h${e * 1.1}l${-e * 0.7} ${e}h${-e * 1.1}z`, '#2b2a33')
    shape(c, `M${x + e * 1.1} ${edge.y}h${e * 0.62}l${-e * 0.7} ${e}h${-e * 0.62}z`, '#fbc84a')
  }
  c.restore()
  shape(c, box(-6, edge.y, W + 12, edge.h, 0), null, '#5e3112', lw)
  // the yard
  shape(c, box(-6, yard.y, W + 12, H - yard.y + 6, 0), '#ead9b6')
  stroke(c, `M-6 ${yard.y}H${W + 6}`, '#5e3112', lw)
  const g = seeded(17)
  for (let i = 0; i < 60; i++)
    shape(
      c,
      oval(g() * W, yard.y + 8 + g() * (H - yard.y), 2 + g() * 5, 1.2 + g() * 1.5),
      'rgba(140,100,60,.16)',
    )
  c.fillStyle = 'rgba(60,30,15,.16)'
  c.fillRect(0, yard.y + 2, W, small ? 5 : 8)
  drawDesk(c, M)
}

/* ───────── the bench ───────── */
const job = (text, more) => ({ text, ink: 'job', ...more })
const own = (n, more) => ({ text: n ? String(n) : null, ink: 'own', ...more })
/**
 * What the docket says at this moment (LD-02, LD-03, LD-11, LD-12). `S.now` is the lift the crane is at: `done` once what came
 * of it can be seen, and `strike` as far as it is crossed out.
 */
export function docketOf(c, M, S) {
  const { board, now, said: lines } = S,
    { load } = board,
    // On a low sheet the lines come as near as they may and go to its edges, so that all of them stay on it.
    low = M.docket.h < 100,
    look = {
      most: M.wide || M.narrow ? 24 : 30 * M.k,
      least: 8,
      close: low ? 1.05 : 1.2,
      edges: low ? [12, 10] : undefined,
    }
  if (lines) {
    // Each line of it, in the terms that stay together where it has to turn.
    const sheet = [
      [[job(WRITE.each, { start: true })], [job(WRITE.sum(lines.lifts, board.each), { place: 0 })]],
      [[job(WRITE.shared(load, board.each, board.left), { start: true, place: 1 })]],
      ...(lines.right
        ? [[[job(WRITE.answer(load, board.each, board.left), { start: true, place: 2 })]]]
        : []),
    ]
    return setDocket(c, M.docket, sheet.slice(0, lines.written).flat(), {
      ...look,
      later: sheet.slice(lines.written).flat(),
      rows: 3,
    })
  }
  const terms = [[job(WRITE.job(load))]]
  board.lifts.forEach((l, i) => {
    const at = now && i === board.lifts.length - 1 ? now : { done: true, strike: 1 },
      struck = l.through ? 0 : at.strike
    terms.push([
      job(WRITE.trucks(load), { start: true, struck }),
      own(l.each, { struck }),
      ...(at.done ? [job(WRITE.takes(l.takes), { struck })] : []),
    ])
  })
  const next = [job(WRITE.trucks(load), { start: true }), own(board.set, { place: 0 })]
  if (S.open && board.coal) terms.push(next)
  return setDocket(c, M.docket, terms, { ...look, rows: 4 })
}

/** LD-05: the lever, a ball on an arm that comes down toward the player. `k`: how far, 0 to 1. */
export function drawLever(c, M, { k, live, held }) {
  const { x, y, w, h } = M.lever,
    mx = x + w / 2,
    foot = y + h - 34,
    r = Math.min(17, w * 0.26),
    top = y + r + 3,
    ky = top + h * THROW * k,
    kx = mx + 5 * (1 - k)
  shape(c, box(x + 4, foot - 12, w - 6, 27, 8), 'rgba(60,30,15,.28)')
  shape(c, box(x + 2, foot - 18, w - 4, 28, 8), '#8a97a3', '#2b3640', 3.4)
  shape(c, box(mx - 8, foot - 12, 16, 15, 7), '#3a434d')
  const arm = `M${mx} ${foot - 5}L${kx} ${ky}`
  stroke(c, arm, '#2b3640', 14)
  stroke(c, arm, '#dfe6ef', 8.4)
  if (live && !held && k === 0) shape(c, oval(kx, ky, r + 5.5), 'rgba(255,224,122,.75)')
  const R = r * (1 + 0.14 * k)
  shape(
    c,
    oval(kx, ky, R),
    live || k > 0 ? '#d95b45' : '#b9b2a4',
    live || k > 0 ? '#6b1a14' : '#7b7568',
    3.4,
  )
  shape(c, oval(kx - R * 0.28, ky - R * 0.32, R * 0.3), 'rgba(255,255,255,.6)')
  word(c, LABEL.lift, mx, y + h - 9, 18, { fill: live || k > 0 ? '#fff6e0' : '#dfc6a4' })
}
export function drawBench(c, M, S) {
  const after = S.phase === 'show'
  drawDocket(c, docketOf(c, M, S), {
    framed: S.open ? 0 : null,
    lit: S.said?.lit ?? null,
  })
  drawCounter(
    c,
    M.counter,
    // One tapped before it is free gives a little, and so does the one the small hand shows (LD-16). It keeps its digit.
    S.counter.at.map((v, i, all) =>
      S.give && (S.give.wheel ?? all.length - 1) === i ? v + S.give.by : v,
    ),
    [ICONS.stack, ICONS.row, ICONS.one].slice(-M.counter.wheels.length),
    { lit: S.counter.held ?? S.give?.wheel ?? null, off: !S.open || !S.board.coal },
  )
  drawLever(c, M, S.lever)
  drawActions(c, M, LABEL, { after, ready: S.ready, pressed: S.pressed })
  learnButton(c, M.learn, LABEL.learnHow)
}

/* ───────── the dock ───────── */
/** LD-42: a truck's plate, over its windscreen and clear of its badge: its box, and how big the number is. */
export function plateOn(c, M, i, text) {
  const { cab, w, mid } = M.trucks[i],
    most = w + M.gap - 3
  let size = clamp(Math.min(w * 0.36, cab.h * 0.4), 12, 28)
  const wide = () => Math.max(size * 1.7, widthOf(c, text, size) + size * 0.6)
  while (size > 11 && wide() > most) size -= 0.5
  const pw = Math.min(most, wide()),
    h = size * 1.24
  return { x: mid - pw / 2, y: cab.y + cab.h * 0.5 - h, w: pw, h, size }
}
/** LD-45: the sign by the crates, on its stake: how many are still to share. `lifted`: from the first lift on it says "left". */
function sign(c, M, { left, lifted, bump }) {
  const { x, y, w, h, figure: q, foot } = M.sign,
    lw = M.small ? 2.2 : 3.2,
    mx = x + w / 2,
    stake = M.small ? 5 : 8
  shade(c, mx, foot, w * 0.3, M.small ? 2.4 : 4, 0.25)
  shape(
    c,
    box(mx - stake / 2, y + h - 4, stake, foot - y - h + 5, 1.5),
    '#b87238',
    '#5e3112',
    lw * 0.8,
  )
  at(c, mx, y + h / 2, 1 + 0.16 * bump, (c) => {
    shape(c, box(-w / 2, -h / 2, w, h, q * 0.24), '#fffaf0', '#5e3112', lw)
    word(c, WRITE.still(left), 0, lifted ? -h * 0.15 : 1, q)
    if (lifted) word(c, WRITE.left, 0, h * 0.27, q * 0.68)
  })
}
function truck(
  c,
  M,
  i,
  crates,
  { down = 0, squash = 0, lit = false, plate = null, bump = 0, toot = null },
) {
  const t = M.trucks[i],
    { x, y, w, h, bed, cab, mid } = t,
    [face, dark, line] = TRUCKS[i % TRUCKS.length],
    lw = clamp(w * 0.024, 1.8, 3.6),
    tire = clamp(M.gap * 0.5, 3, 11)
  c.save()
  c.translate(0, down + squash)
  c.fillStyle = 'rgba(60,30,15,.2)'
  c.fillRect(x + w * 0.05, y + 6, w + 2, h - 2)
  for (const ty of [y + h * 0.2, y + h - cab.h * 0.75])
    for (const tx of [x - tire + 1, x + w - tire - 1])
      shape(c, box(tx, ty, tire * 2, h * 0.15, tire * 0.6), '#3a3f49', '#15181e', lw * 0.8)
  shape(c, box(x, y, w, h - cab.h + 2, w * 0.04), face, line, lw)
  shape(c, box(bed.x - 1, bed.y - 1, bed.w + 2, bed.h + 2, 3), '#c98f55', line, lw * 0.7)
  const n = Math.max(3, Math.round(bed.h / 24))
  for (let j = 1; j < n; j++)
    stroke(c, `M${bed.x} ${bed.y + (bed.h * j) / n}h${bed.w}`, '#b57a41', lw * 0.6)
  // the cab: its window, its lamps and its badge
  const glass = cab.h * 0.36
  shape(c, box(cab.x, cab.y, cab.w, cab.h - 2, Math.min(18, cab.w * 0.16)), face, line, lw)
  shape(
    c,
    box(cab.x + cab.w * 0.09, cab.y + cab.h * 0.1, cab.w * 0.82, glass, glass * 0.36),
    '#c9edfb',
    line,
    lw * 0.8,
  )
  stroke(
    c,
    `M${cab.x + cab.w * 0.2} ${cab.y + cab.h * 0.1 + glass * 0.78}l${glass * 0.4} ${-glass * 0.52}`,
    'rgba(255,255,255,.85)',
    lw * 1.1,
  )
  const r = Math.min(cab.h * 0.22, cab.w * 0.24),
    by = cab.y + cab.h * 0.72
  for (const side of [-1, 1])
    if (cab.w > 40)
      shape(
        c,
        oval(mid + side * cab.w * 0.38, by + r * 0.3, cab.w * 0.055, cab.h * 0.085),
        toot === null ? '#fff3b0' : '#fff',
        line,
        lw * 0.7,
      )
  at(c, mid, by, r / 11, (c) => shape(c, BADGE[i % BADGE.length], '#fffaf0', line, 26 / (r + 4)))
  shape(c, box(mid - cab.w * 0.2, cab.y + cab.h - 6, cab.w * 0.4, 3, 1.5), dark)
  for (const p of crates) drawPiece(c, p, { lit })
  if (plate !== null) {
    const p = plateOn(c, M, i, plate)
    at(c, mid, p.y + p.h / 2, 1 + 0.28 * bump, (c) => {
      shape(
        c,
        box(-p.w / 2, -p.h / 2, p.w, p.h, p.h * 0.28),
        '#fffaf0',
        line,
        Math.max(2, lw * 0.8),
      )
      word(c, plate, 0, p.size * 0.05, p.size)
    })
  }
  if (toot !== null) {
    const a = clamp(w * 0.2, 7, 24),
      ty = cab.y + cab.h * 0.1,
      out = 0.55 + 0.6 * toot
    c.save()
    c.globalAlpha *= 1 - toot ** 3
    for (const [dx, dy] of [
      [-1, -0.35],
      [0, -0.75],
      [1, -0.35],
    ]) {
      const line = `M${mid + dx * a * out} ${ty + dy * a * out}l${dx * a * 0.6} ${dy * a * 0.8}`
      stroke(c, line, INK, 6.4)
      stroke(c, line, '#fff', 3.4)
    }
    c.restore()
  }
  c.restore()
}
/** LD-04: the lumps still there, and an outline for each that has burnt. `burn`: how far the last one is gone. */
function coal(c, M, n, all, burn) {
  const { x, y, w, h } = M.bin,
    each = (w * 0.86) / all,
    r = Math.min(each * 0.74, h * 0.42),
    rim = y + h * 0.4
  shade(c, x + w / 2, y + h, w * 0.52, h * 0.13)
  const lump = (i, dy = 0, k = 1) => {
    const X = x + w * 0.07 + each * (i + 0.5),
      Y = rim - r * 0.3 + dy
    return `M${X - r * k} ${Y + r * 0.35 * k}l${r * 0.24 * k} ${-r * 0.85 * k}l${r * 0.74 * k} ${-r * 0.42 * k}l${r * 0.7 * k} ${r * 0.42 * k}l${r * 0.28 * k} ${r * 0.8 * k}l${-r * 0.6 * k} ${r * 0.5 * k}h${-r * 0.8 * k}z`
  }
  for (let i = all - 1; i >= 0; i--) {
    if (i < n) {
      shape(c, lump(i), '#3a3f49', '#15181e', M.small ? 1.8 : 2.8)
      const X = x + w * 0.07 + each * (i + 0.5)
      stroke(
        c,
        `M${X - r * 0.4} ${rim - r * 0.7}l${r * 0.44} ${-r * 0.28}`,
        '#8b95a5',
        M.small ? 1.8 : 3,
      )
    } else stroke(c, lump(i), 'rgba(43,54,64,.4)', M.small ? 1.4 : 2)
  }
  shape(
    c,
    `M${x} ${rim}h${w}l${-w * 0.1} ${h * 0.64}h${-w * 0.8}z`,
    '#8a97a3',
    '#2b3640',
    M.small ? 2.4 : 3.4,
  )
  if (burn !== null && burn < 1) {
    c.save()
    c.globalAlpha *= 1 - burn
    shape(
      c,
      lump(n, -burn * h * 0.9, 1 - burn * 0.5),
      burn > 0.3 ? '#f0762c' : '#3a3f49',
      '#6b1a14',
      2,
    )
    c.restore()
  }
}
/** The beam, and its two posts with the crane's little chimney. `puff`: how far a lift has come, or null. */
function beam(c, M, puff) {
  const { beam: b, post, floor, small } = M,
    lw = small ? 2.4 : 3.6
  c.save()
  c.beginPath()
  c.rect(b.x - 8, b.y - 6, b.w + 16, b.h + 12)
  c.clip()
  shape(c, box(b.x, b.y, b.w, b.h, b.h * 0.24), '#fbc84a', '#7d4a0c', lw)
  c.clip(box(b.x + lw / 2, b.y + lw / 2, b.w - lw, b.h - lw, b.h * 0.2))
  const s = b.h * 0.62
  for (let x = b.x; x < b.x + b.w; x += s * 2.5)
    shape(c, `M${x} ${b.y + b.h}l${s * 0.62} ${-b.h}h${s}l${-s * 0.62} ${b.h}z`, '#e59a1c')
  c.restore()
  shape(c, box(b.x, b.y, b.w, b.h, b.h * 0.24), null, '#7d4a0c', lw)
  if (puff !== null)
    for (let i = 0; i < 4; i++) {
      const k = puff * 1.5 - i * 0.16
      if (k > 0 && k < 1)
        shape(
          c,
          oval(b.x + b.w - post / 2 - k * 10, b.y - 4 - k * b.h * 1.6, 3 + k * b.h * 0.34),
          `rgba(255,255,255,${0.8 * (1 - k)})`,
        )
    }
  return floor
}
function posts(c, M) {
  const { beam: b, post, floor, small } = M,
    lw = small ? 2.4 : 3.6
  for (const x of [b.x + 1, b.x + b.w - post - 1]) {
    shape(c, box(x, b.y - 4, post, floor - b.y - 4, 5), '#f1b93a', '#7d4a0c', lw)
    shape(c, box(x - 4, floor - 11, post + 8, 11, 4), '#8a97a3', '#2b3640', lw * 0.9)
  }
}
function hook(c, M, i, { x, y, on }, load) {
  const r = M.ring,
    lw = M.small ? 2 : 3.2,
    { mid } = M.trucks[i]
  stroke(c, `M${mid} ${M.beam.y + M.beam.h - 2}L${x} ${y - r}`, INK, lw)
  if (on && load.w) {
    const half = Math.max(load.w / 2, 5)
    stroke(
      c,
      `M${x} ${y + r * 0.6}L${x - half} ${y + M.sling}M${x} ${y + r * 0.6}L${x + half} ${y + M.sling}`,
      INK,
      lw * 0.8,
    )
  } else {
    const k = r / 7
    stroke(
      c,
      `M${x} ${y + r}v${7 * k}q0 ${9 * k} ${-8 * k} ${9 * k}t${-8 * k} ${-8 * k}`,
      INK,
      Math.max(2, 4.4 * k),
    )
  }
  shape(c, oval(x, y, r), '#8a97a3', '#2b3640', Math.max(1.4, lw * 0.8))
}
function mary(c, M, pose) {
  const { x, y, k } = M.who
  shade(c, x, y + 1, 27 * k, 6 * k, 0.25)
  at(c, x, y, k, (c) =>
    People.draw(c, CAST.mary, {
      phi: 0.45,
      t: 1,
      fine: clamp(1.3 / k, 0.75, 1),
      scale: k,
      ...pose,
    }),
  )
}
const poseOf = (S) => {
  const says = S.words?.kind
  if (says === 'many') return { phi: 0.45, mood: 'sigh' }
  if (S.phase === 'lift') return { phi: 0.8 }
  if (says !== 'short' && says !== 'right') return {}
  const right = says === 'right'
  // Short, she holds the trucks where they are.
  return {
    mood: right ? 'glad' : undefined,
    wave: 1,
    t: S.calm ? 1.2 : 1.2 + Math.min(S.t, 2400) / 700,
  }
}
/** LD-16: the small hand, showing the lever, a wheel or Submit, over and over. */
function showHow(c, M, { move, t }, calm) {
  const u = calm ? 0.55 : (t % 2800) / 2800,
    fade = calm ? 1 : Math.min(1, u * 9, (1 - u) * 6),
    go = ease(clamp((u - 0.2) / 0.45, 0, 1)),
    k = M.small ? 0.9 : 1.1 * M.k
  if (move === 'submit') {
    // Beside its word, and up from the foot of the window, so that most of the hand shows.
    const { x, y, w, h } = M.go,
      tap = calm ? 1 : Math.sin(Math.PI * clamp((u - 0.25) / 0.35, 0, 1)),
      tip = Math.min(y + h * 0.52, M.foot - 46 * k)
    return hand(c, Math.min(x + w * 0.72, M.right - 48 * k), tip + 10 * (1 - tap), k, fade)
  }
  const b = move === 'lever' ? M.lever : M.counter.wheels.at(-1),
    span = move === 'lever' ? THROW * 0.94 : 0.5,
    x = move === 'lever' ? b.x + b.w * 0.62 : b.x + b.w * 0.8,
    y = b.y + b.h * (move === 'lever' ? 0.15 : 0.22),
    side = move === 'lever' ? b.x + 6 : b.x + b.w * 0.13
  c.save()
  c.globalAlpha *= fade
  stroke(c, `M${side} ${y}v${b.h * span}m-6 -8l6 9l6 -9`, '#fffaf0', 7.4)
  stroke(c, `M${side} ${y}v${b.h * span}m-6 -8l6 9l6 -9`, '#d9562f', 4)
  c.restore()
  hand(c, Math.min(x, M.right - 48 * k), y + b.h * span * go, k, fade)
}
/** How far the hand's own lever is down, so that the ball goes with it. */
export const handPull = (t) => ease(clamp(((t % 2800) / 2800 - 0.2) / 0.45, 0, 1))

/**
 * Where Mary's words may go, and what they stay off: the crates, however few, the coal, and all that hangs or stands in the yard.
 * They go beside her head, over the platform, or on a wide, short window up beside the chevron. Where there is no room for them
 * they go over the empty hooks, or over the wheels, where the first touch takes them away.
 */
function speech(M, left, hooked) {
  const pile = bounds(onPlatform(M, left)),
    beside = M.who.x + 34 * M.who.k + 6,
    { bed } = M.trucks[0],
    yard = { ...M.scene, y: bed.y, h: M.floor - bed.y }
  return [
    [
      { b: pile, w: Math.max(60, 25000 / (pile.w * pile.h || 1)) },
      { b: M.bin, w: 4 },
      { b: { ...M.sign, h: M.sign.foot - M.sign.y }, w: 60 },
      { b: yard, w: 60 },
      { b: { ...M.scene, y: M.beam.y, h: bed.y - M.beam.y }, w: hooked ? 60 : 0.1 },
    ],
    M.floor,
    {
      spots: ({ h }) => [
        [beside, M.platform.y - h - 1, 0.5],
        ...(M.wide ? [[M.left + 62, M.top + 4, 0]] : []),
        ...(M.small
          ? [
              [beside, M.wordsY, 0],
              [beside, bed.y - h - 1, 3, M.floor],
              [M.scene.x + 6, M.counter.y + 24, 4, M.H],
            ]
          : []),
      ],
      tries: M.small
        ? [
            [308, 17],
            [308, 15],
            [200, 17],
            [200, 15],
            [180, 15],
          ]
        : undefined,
    },
  ]
}
/** The box of her words with `left` crates on the platform. `hooked`: there are crates on the hooks too. */
export const wordsAt = (c, M, text, left, hooked = false) =>
  placeSpeech(c, M, text, M.who, ...speech(M, left, hooked))

export function drawDock(c, M, S) {
  const { board, phase, lift, t, calm, result } = S,
    n = board.load.trucks,
    right = phase === 'show' && result.outcome === 'right',
    when = right ? RIGHT : SHORT,
    why = phase === 'show' ? reasons(t, when, calm) : { lit: null, into: 0 }
  c.save()
  c.beginPath()
  c.rect(0, 0, M.wide ? M.desk.x : M.W, M.wide ? M.H : M.desk.y - 2)
  c.clip()

  const held = lift?.working ? lift.rig.crates(lift.t) : null,
    lifted = board.each > 0
  // LD-12: the trucks light one after another, and then what is left.
  const litTruck = (i) =>
      why.lit === 0 || why.lit === 2 || (why.lit === 1 && why.into > (i * 380) / n),
    litLeft = why.lit === 1 ? why.into > 430 : why.lit === 2
  mary(c, M, { blink: S.blink, ...poseOf(S) })
  coal(c, M, S.coal, S.coalAll, lift && !calm ? clamp(lift.t / 420, 0, 1) : null)
  const pile = held ? held.platform : onPlatform(M, board.left)
  pile.forEach((p, i) => {
    const hop = hopping(S.hop, i),
      fall = S.arrive < 1 ? clamp(S.arrive * 1.7 - (i / pile.length) * 0.7, 0, 1) : 1
    if (fall <= 0) return
    c.save()
    if (fall < 1) c.globalAlpha *= Math.min(1, fall * 3)
    const high = hop * (M.small ? 9 : 14) + (1 - fall * fall) * 34
    drawPiece(c, { ...p, y: p.y - high }, { lit: litLeft, up: high * 0.25 })
    c.restore()
  })
  sign(c, M, { left: board.left, lifted, bump: S.bump })
  posts(c, M)
  for (let i = 0; i < n; i++) {
    const gone = right ? rolling(t, i, calm) : 0
    if (gone >= 1) continue
    const toot = right && !calm ? tooting(t, i, n) : null,
      back = 1 - (1 - clamp(S.arrive * 1.4 - (i / n) * 0.4, 0, 1)) ** 3
    truck(c, M, i, held ? held.trucks[i] : inTruck(M, i, board.each), {
      down: gone ** 1.8 * (M.floor - M.yard.y + 30) + (1 - back) * (M.yard.h + 20),
      squash:
        (S.since < 0 || S.since > 600
          ? 0
          : Math.sin(S.since / 40) * Math.exp(-S.since / 110) * (M.small ? 3 : 5)) -
        (toot === null ? 0 : Math.sin(Math.PI * toot) * (M.small ? 4 : 7)),
      lit: litTruck(i),
      plate: lifted ? String(board.each) : null,
      bump: S.bump,
      toot,
    })
  }
  for (let i = 0; i < n; i++)
    hook(
      c,
      M,
      i,
      lift ? lift.rig.hookAt(i, lift.t) : { x: M.trucks[i].mid, y: M.rest, on: false },
      lift?.rig.hung[i],
    )
  beam(c, M, lift && !calm ? lift.t / 900 : null)
  if (held) for (const p of held.air) drawPiece(c, p, { up: 3 })
  c.restore()

  if (S.words) {
    c.save()
    c.globalAlpha *= S.fade ?? 1
    if (S.words.kind === 'opening') drawCaption(c, M, S.words.text)
    else drawSpeech(c, M, S.words.text, M.who, ...speech(M, board.left, S.words.kind === 'many'))
    c.restore()
  }
  if (S.how) showHow(c, M, S.how, calm)
}
