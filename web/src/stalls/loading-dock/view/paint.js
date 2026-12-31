// Loading Dock as it is drawn (specs/stalls/w04-loading-dock.md; the look is specs/design/world-04/port-ledger/reference/
// loading-dock.png). Three pictures, one over the other: the room, which only a new window or a new round changes; the bench,
// which each move of the player's changes; and the dock itself, where things move. Each takes a canvas context, so they can be
// drawn anywhere.
import { People } from '../../../places/hearthbake/people.js'
import { CAST } from '../../../places/port-ledger/cast.js'
import { drawDesk, placeSpeech, WOOD } from '../../shared/desk.js'
import {
  at,
  box,
  bubble,
  bubbleSize,
  button,
  clamp,
  ease,
  hand,
  INK,
  learnButton,
  oval,
  PLAIN,
  seeded,
  shade,
  shape,
  stroke,
  widthOf,
  word,
} from '../../shared/pen.js'
import { OWN_INK } from '../../shared/docket.js'
import { drawCounter } from '../../shared/wheels.js'
import { LABEL, OPENING, WRITE, writes } from '../logic/index.ts'
import { COUNT, counting, END, JOY, jumping, rolling, SOON, TOOT, tooting } from './beats.js'
import { countOut, inTruck } from './crane.js'
import { drawPiece, ICONS } from './crates.js'
import { docketOf, drawDocket } from './docket.js'
import { stand } from './layout.js'
import { drawLeft, drawYard, goingBack, keepOff } from './leftovers.js'
import { crateOf, sideTruck } from './pictures.js'
import { bounds, KINDS } from './pieces.js'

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
/**
 * The one big thing to press: a green box that is grey while there is nothing for it to do. `woke`: how far the ring is that goes
 * round it as it comes alive, 0 to 1. `glow`: LD-22.
 */
function housing(c, { x, y, w, h }, { live, on = live, held, woke = 1, glow = 0, down = 0 }) {
  const r = Math.min(20, h * 0.1),
    [face, edge, line] = on ? ['#3fa45a', '#1f6a34', '#17512a'] : ['#c9c3b4', '#8b867a', '#8b867a']
  if (live && !held) {
    const g = 5 + glow * 5
    shape(
      c,
      box(x - g, y - g, w + g * 2, h + g * 2, r + g),
      `rgba(255,224,122,${0.75 + 0.25 * glow})`,
    )
    if (woke < 1) {
      const d = 6 + woke * 20
      c.save()
      c.globalAlpha *= 1 - woke
      shape(c, box(x - d, y - d, w + d * 2, h + d * 2, r + d), null, '#ffe07a', 6)
      c.restore()
    }
  }
  shape(c, box(x, y + 6, w, h - 6, r), edge)
  shape(c, box(x + 1.5, y + down + 1.5, w - 3, h - 9, r), face, line, 3)
  shape(c, box(x + 10, y + down + 6, w - 20, 6, 3), 'rgba(255,255,255,.35)')
  return line
}
/** LD-20: **Send** stands where the lever was: a truck on the same green box, and its word. */
function drawSend(c, M, S) {
  const { x, y, w, h } = M.lever,
    down = S.held && S.live ? 4 : 0,
    size = Math.min(h * 0.19, w * 0.33, 44),
    wy = y + h - 9 - size * 0.62,
    k = Math.min((w - 20) / 104, (h - size * 1.5 - 24) / 62),
    my = y + down + 12 + (wy - size * 0.6 - y - 12) / 2,
    grey = ['#b5afa1', '#8b867a', '#6f695b']
  housing(c, M.lever, { ...S, down })
  c.save()
  // It can't wait to go.
  const go = S.live ? S.glow * 3 : 0
  sideTruck(c, x + w / 2 + go, my + 27 * k, k, {
    look: S.live ? undefined : grey,
    dull: !S.live,
    load: (c) => {
      for (const dx of [-17, 2, 21])
        if (S.live) crateOf(c, dx, -19, 17, 'letters', { lid: 0 })
        else shape(c, box(dx - 8.5, -27.5, 17, 17, 1.5), '#bdb7a9', '#8b867a', 2)
    },
  })
  c.restore()
  word(c, LABEL.send, x + w / 2, wy + down, size, { fill: S.live ? '#fff' : '#6f695b' })
}
/**
 * LD-06: the lever: a handle-box, a ball on an arm that comes down toward the player, and its word. `k`: how far down, 0 to 1.
 * While there is nothing to lift all of it is grey.
 */
function drawLever(c, M, S) {
  const { x, y, w, h } = M.lever,
    { k, live } = S,
    on = live || k > 0,
    mx = x + w / 2,
    line = housing(c, M.lever, { ...S, on })
  // its word, along the foot
  const size = Math.min(h * 0.19, w * 0.36, 44),
    wy = y + h - 9 - size * 0.62
  word(c, LABEL.lift, mx, wy, size, { fill: on ? '#fff' : '#6f695b' })
  // the slot, and the arm in it
  const ball = Math.min(w * 0.23, h * 0.115, 34),
    y0 = y + 16 + ball,
    foot = wy - size * 0.62 - 8,
    ky = y0 + M.throw * k,
    sw = Math.max(12, ball * 0.8)
  shape(c, box(mx - sw, y + 18, sw * 2, foot - y - 14, sw), on ? '#2c7f43' : '#a8a294', line, 2.4)
  shape(
    c,
    box(mx - sw * 0.36, y + 18 + sw * 0.7, sw * 0.72, foot - y - 14 - sw * 1.4, sw),
    '#22303a',
  )
  const arm = `M${mx} ${Math.max(foot - 8, ky + 4)}L${mx} ${ky}`
  stroke(c, arm, '#2b3640', ball * 0.95)
  stroke(c, arm, '#dfe6ef', ball * 0.55)
  const R = ball * (1 + 0.16 * k)
  shape(c, oval(mx + 1, ky + 4, R), 'rgba(20,40,25,.3)')
  shape(c, oval(mx, ky, R), on ? '#e2583a' : '#b9b2a4', on ? '#6b1a14' : '#7b7568', 3.4)
  shape(c, oval(mx - R * 0.28, ky - R * 0.32, R * 0.3), 'rgba(255,255,255,.65)')
}
/** LD-05: a shutter over a wheel, `k` of the way down. */
function drawShutter(c, { x, y, w, h }, k) {
  if (k <= 0) return
  const slat = h / 7,
    low = h * k
  c.save()
  c.clip(box(x - 1.5, y - 1.5, w + 3, h + 3, 9))
  shape(c, box(x - 2, y - 2, w + 4, low + 3, 0), '#9aa7b2')
  // The slats roll down with it.
  for (let i = -7; i < 7; i++) {
    const sy = y + low + i * slat
    if (sy < y - slat || sy > y + low) continue
    shape(c, box(x - 2, sy, w + 4, slat * 0.34, 0), '#b7c2cb')
    stroke(c, `M${x - 2} ${sy}H${x + w + 2}`, '#6b7884', 2)
  }
  stroke(c, `M${x - 2} ${y + low}H${x + w + 2}`, '#2b3640', 3)
  if (k > 0.9)
    shape(c, box(x + w * 0.32, y + low - slat * 0.72, w * 0.36, slat * 0.4, 3), '#5c6873')
  c.restore()
  shape(c, box(x, y, w, h, 9), null, '#6d4606', 3.4)
}
export function drawBench(c, M, S) {
  drawDocket(c, docketOf(c, M, S.docket))
  learnButton(c, M.learn, LABEL.learnHow)
  if (S.phase === 'show') {
    // LD-22: once there is nothing else to see to, it is the one next thing.
    if (S.next > 0) {
      const { x, y, w, h } = M.go,
        g = 4 + S.next * 5
      shape(c, box(x - g, y - g, w + g * 2, h + g * 2, 18 + g), `rgba(255,224,122,${S.next})`)
    }
    button(c, M.go, LABEL.next, { down: S.pressed === 'go' })
    button(c, M.again, LABEL.again, { look: PLAIN, down: S.pressed === 'again' })
    return
  }
  const wheels = M.counter.wheels,
    icons = KINDS.map((kind) => ICONS[kind]).slice(-wheels.length),
    // LD-20: the wheel that counts what lights on the first truck.
    counted = S.count === null || S.calm ? null : counting(S.count, wheels.length)
  drawCounter(
    c,
    M.counter,
    // One tapped before it is free gives a little, and so does the one the small hand shows (LD-16). It keeps its digit.
    S.counter.at.map((v, i) => (S.give?.wheel === i ? v + S.give.by : v)),
    icons.map((draw, i) => (c, x, y) => {
      // What a shut wheel counts steps back.
      c.save()
      c.globalAlpha *= 1 - 0.6 * S.shut[i]
      if (counted === i) shape(c, box(x - 26, y - 16, 52, 31, 9), '#ffe07a', '#d9562f', 2.6)
      draw(c, x, y)
      c.restore()
    }),
    { lit: S.counter.held ?? S.give?.wheel ?? null },
  )
  wheels.forEach((b, i) => {
    drawShutter(c, b, S.shut[i])
    const glow = counted === i ? 1 : S.glow?.wheel === i ? S.glow.k : 0
    if (glow > 0) {
      c.save()
      c.globalAlpha *= glow
      shape(c, box(b.x - 1, b.y - 1, b.w + 2, b.h + 2, 10), null, '#fff', 11)
      shape(c, box(b.x - 1, b.y - 1, b.w + 2, b.h + 2, 10), null, '#e2583a', 5.5)
      c.restore()
    }
  })
  if (S.lever.send) drawSend(c, M, S.lever)
  else drawLever(c, M, S.lever)
}

/* ───────── the dock ───────── */
/**
 * LD-42: a truck's plate, over its windscreen and clear of its badge: its box, how big the number is, and how far its figures are
 * drawn in where four of them have to go on a narrow truck. With no number yet it is as wide as three figures, whatever the
 * answer has (LD-20).
 */
export function plateOn(c, M, i, text) {
  const { cab, w, mid } = M.trucks[i],
    most = w + M.gap - 3,
    figures = text || '000',
    least = figures.length > 4 && M.W < 600 ? 9 : 11
  let size = clamp(Math.min(w * 0.36, cab.h * 0.4), 12, 28)
  const wide = () => Math.max(size * 1.7, widthOf(c, figures, size) + size * 0.6)
  while (size > least && wide() > most) size -= 0.5
  const pw = Math.min(most, wide()),
    h = size * 1.24,
    room = pw - Math.min(size * 0.4, 5)
  return {
    x: mid - pw / 2,
    y: cab.y + cab.h * 0.5 - h,
    w: pw,
    h,
    size,
    squeeze: Math.min(1, room / widthOf(c, figures, size)),
  }
}
/**
 * LD-45: the sign of a pile, on its stake. The live one is framed as its line on the docket is. `flip`: how far it has turned
 * over to its new number, from 0. Under the number is what it counts, or at the end (`over`),
 * that this is left.
 */
function sign(c, M, { n, x, live, dim, flip = 1, over = false }) {
  const { y, w, h, figure: q, unit, foot } = M.sign,
    lw = M.small ? 2.4 : 3.6,
    mx = x + w / 2,
    stake = M.small ? 5 : 9,
    framed = live && !over
  c.save()
  c.globalAlpha *= 1 - 0.45 * dim
  shade(c, mx, foot, w * 0.3, M.small ? 2.4 : 4, 0.25)
  shape(c, box(mx - stake / 2, y + h - 4, stake, foot - y - h + 5, 1.5), '#b87238', WOOD, lw * 0.8)
  c.translate(mx, y + h / 2)
  // It turns over, and comes round a little too far.
  c.scale(
    1 + 0.1 * Math.sin(Math.PI * flip),
    Math.max(0.06, flip < 1 ? flip * (2.15 - 1.15 * flip) : 1),
  )
  shape(
    c,
    box(-w / 2, -h / 2, w, h, q * 0.26),
    framed ? '#fff3e6' : '#fffaf0',
    framed ? '#d9562f' : WOOD,
    lw * (framed ? 1.3 : 1),
  )
  word(c, WRITE.number(n), 0, -unit * 0.52, q * 0.92)
  word(c, WRITE.under(n, over), 0, q * 0.45, unit)
  c.restore()
}
function truck(
  c,
  M,
  i,
  crates,
  { down = 0, squash = 0, lit = false, plate = null, bump = 0, toot = null, shake = 0 },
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
  if (plate) {
    // LD-20: while the player writes it, it is framed as the sum on the docket is, and what is on it is in the player's ink.
    const { text, own, framed } = plate,
      p = plateOn(c, M, i, text)
    at(c, mid + shake, p.y + p.h / 2, 1 + 0.28 * bump, (c) => {
      if (framed) shape(c, box(-p.w / 2 - 2, -p.h / 2 - 2, p.w + 4, p.h + 4, p.h * 0.32), '#fff')
      shape(
        c,
        box(-p.w / 2, -p.h / 2, p.w, p.h, p.h * 0.28),
        framed ? '#fff3e6' : '#fffaf0',
        framed ? '#d9562f' : line,
        Math.max(2, lw * 0.8),
      )
      if (!text) {
        // a blank, to be written on
        const u = Math.min(p.w * 0.3, p.size)
        stroke(
          c,
          `M${-u} ${p.h * 0.24}H${u}`,
          framed ? OWN_INK : '#a99c86',
          Math.max(1.8, p.size / 8),
        )
        return
      }
      c.scale(p.squeeze, 1)
      word(c, text, 0, p.size * 0.05, p.size, { fill: own ? OWN_INK : INK })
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
/** The crane's beam. */
function beam(c, M) {
  const { beam: b, small } = M,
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
function mary(c, M, { jump = 0, ...pose }) {
  const { x, y, k } = M.who
  shade(c, x, y + 1, 27 * k * (1 - 0.3 * jump), 6 * k, 0.25)
  at(c, x, y - jump * 20 * k, k, (c) =>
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
  if (says === 'silly') return { phi: 0.45, shrug: 1, mood: 'sigh' }
  // LD-15: until it has played out she only looks on.
  if (says === 'asks' || (S.left?.play && !says)) return { phi: 0.7 }
  if (S.phase === 'show') {
    if (S.best && S.t < JOY)
      return { mood: 'glad', wave: 1, t: S.t / 700, jump: S.calm ? 0 : jumping(S.t) }
    return { mood: 'glad', thumb: 1 }
  }
  if (says === 'many') return { phi: 0.45, shrug: 1, mood: 'sigh' }
  // LD-13: no mistake, so she only turns to the pile.
  if (says === 'first') return { phi: 0.8 }
  if (says === 'good') return { mood: 'glad', thumb: 1 }
  // LD-20: she turns to the trucks, and to the first of them.
  if (says === 'write') return { phi: 0.35, point: 1 }
  if (says === 'count') return { phi: 0.2, point: 1 }
  return S.phase === 'lift' ? { phi: 0.8 } : {}
}
/** LD-16: the small hand, showing the lever or a wheel, over and over. `t`: how long it has been there. */
const HAND_MS = 2400
/** LD-20: at **Send** it comes, presses once, and goes. */
function showSend(c, M, t, calm) {
  const u = calm ? 0.5 : (t % HAND_MS) / HAND_MS,
    fade = calm ? 1 : Math.min(1, u * 9, (1 - u) * 6),
    { x, y, w, h } = M.lever,
    k = M.small ? 1 : 1.25 * M.k,
    near = ease(clamp(u / 0.32, 0, 1)),
    press = calm ? 0 : Math.sin(Math.PI * clamp((u - 0.36) / 0.2, 0, 1)),
    px = Math.min(x + w * 0.52, M.right - 46 * k),
    py = y + h * 0.5
  if (press > 0) {
    c.save()
    c.globalAlpha *= 1 - (u - 0.36) / 0.2
    shape(c, oval(px, py, 12 + 26 * ((u - 0.36) / 0.2)), null, '#fff', 4)
    c.restore()
  }
  hand(c, px + (1 - near) * 16, py + (1 - near) * 26 - press * 5, k * (1 - 0.08 * press), fade)
}
function showHow(c, M, { move, wheel, t }, calm) {
  if (move === 'send') return showSend(c, M, t, calm)
  const u = calm ? 0.55 : (t % HAND_MS) / HAND_MS,
    fade = calm ? 1 : Math.min(1, u * 9, (1 - u) * 6),
    go = ease(clamp((u - 0.2) / 0.4, 0, 1)),
    k = M.small ? 1 : 1.25 * M.k,
    lever = move === 'lever',
    b = lever ? M.lever : M.counter.wheels[wheel],
    // The ball comes down with it; on a wheel the next digit does.
    from = lever ? b.y + 16 + Math.min(b.w * 0.23, b.h * 0.115, 34) : b.y + b.h * 0.24,
    span = lever ? M.throw * 0.94 : b.h * 0.46,
    x = lever ? b.x + b.w * 0.5 + 4 : b.x + b.w * 0.72,
    side = lever ? b.x + b.w * 0.17 : b.x + b.w * 0.14
  c.save()
  c.globalAlpha *= fade
  stroke(c, `M${side} ${from}v${span}m-7 -9l7 10l7 -10`, '#fffaf0', 9)
  stroke(c, `M${side} ${from}v${span}m-7 -9l7 10l7 -10`, '#d9562f', 4.6)
  c.restore()
  // From the right where there is room, so that it isn't over the lever's word or a wheel's digit.
  const room = (lever || wheel === M.counter.wheels.length - 1) && x + 62 * k < M.right
  hand(c, room ? x : Math.min(x, M.right - 46 * k), from + span * go, k, fade, room ? -1.25 : 0)
}
/** How far the hand's own lever is down, so that the ball goes with it. */
export const handPull = (t) => ease(clamp(((t % HAND_MS) / HAND_MS - 0.2) / 0.4, 0, 1))

/** How big words over the dock are. */
const wordsOf = (M) => (M.small ? 17 : clamp(21 * M.k, 20, 34))
/** LD-30: where the opening line goes, that nobody says. */
export function captionAt(c, M) {
  const { caption: cap, wide, high } = M
  // In two lines it is not one long and one short.
  const set = (size) => {
    const one = bubbleSize(c, OPENING, 1e4, size)
    return one.w <= cap.w
      ? one
      : bubbleSize(c, OPENING, Math.min(cap.w, (one.w - 30) * 0.62 + 30), size)
  }
  let size = wordsOf(M),
    b = set(size)
  while (size > 13 && (b.h > cap.h + 14 || b.lines.length > 2)) b = set(--size)
  const slack = cap.w - b.w
  return {
    ...b,
    x: cap.x + (wide && !high ? 0 : slack / 2),
    y: cap.y + Math.max(0, (cap.h - b.h) / 2),
  }
}
/**
 * Where Mary's words go, and what they stay off: the crates and their signs, and all that hangs or stands in the yard. On a wide,
 * short window they go up between the chevron and Learn how, else beside her head, over the platform. Where there is no room for
 * them they go over the empty hooks. `hooked`: there are crates on the hooks. `keep`: boxes to stay off in place of the piles.
 */
export function wordsAt(c, M, text, piles, hooked = false, keep = null) {
  const { who, small, high, platform, scene } = M,
    beside = who.x + 34 * who.k + 6,
    { bed } = M.trucks[0],
    size = wordsOf(M),
    yard = { ...scene, y: bed.y, h: M.floor - bed.y },
    stood = keep
      ? keep.map((b) => ({ b, w: 60 }))
      : stand(M, piles).flatMap(({ x, pieces }) => {
          const pile = bounds(pieces)
          return [
            ...(pieces.length
              ? [{ b: pile, w: Math.max(60, 25000 / (pile.w * pile.h || 1)) }]
              : []),
            { b: { ...M.sign, x, h: M.sign.foot - M.sign.y }, w: 60 },
          ]
        }),
    tries = small
      ? [
          ...(high ? [[M.caption.w + 6, 20]] : []),
          // Never wider than the dock is.
          [high ? M.caption.w + 6 : Math.min(330, scene.w - 12), 17],
          [high ? M.caption.w + 6 : Math.min(330, scene.w - 12), 15],
          [200, 17],
          [200, 15],
          [180, 15],
        ]
      : [
          [size * 19, size],
          [size * 11, size],
          [size * 9, size * 0.85],
        ]
  return placeSpeech(
    c,
    M,
    text,
    who,
    [
      ...stood,
      { b: yard, w: 60 },
      { b: { ...scene, y: M.beam.y, h: bed.y - M.beam.y }, w: hooked ? 60 : 0.1 },
    ],
    M.floor,
    {
      spots: ({ h }) => [
        [beside, platform.y - h - 1, 0.5],
        ...(high ? [[M.left + 60, M.top + 58 - h - 3, 0]] : []),
        ...(small
          ? [
              [beside, M.wordsY, 0],
              [beside, bed.y - h - 1, 3, M.floor],
            ]
          : []),
      ],
      tries,
    },
  )
}
function speech(c, M, b) {
  const { x, y, k } = M.who,
    head = y - 118 * k,
    // From above, its tail comes down even where she is a little to one side.
    above = b.y + b.h <= head + 4
  bubble(c, b, { x: above ? clamp(x, b.x + 1, b.x + b.w - 1) : x, y: head + 24 * k })
}
/** LD-20: the crates of the first truck that come forward to be counted, framed as the wheel that counts them is. */
function forward(c, { box: b, pieces }) {
  shape(c, box(b.x, b.y, b.w, b.h, 5), null, '#fff', 6)
  shape(c, box(b.x, b.y, b.w, b.h, 5), '#fff3e6', '#d9562f', 3)
  for (const p of pieces) drawPiece(c, p, { lit: true })
}
/** LD-23: bits of paper from the crane's beam. */
function confetti(c, M, t) {
  if (t < 150 || t > JOY) return
  const q = seeded(29),
    { x, y, w, h } = M.beam,
    fall = M.floor - y - h
  c.save()
  c.globalAlpha *= Math.min(1, (JOY - t) / 500)
  for (let i = 0; i < 90; i++) {
    const at0 = x + q() * w,
      late = q() * 700,
      speed = 0.7 + q() * 0.6,
      col = TRUCKS[Math.floor(q() * 7)][0],
      turn = q() * 6 + (t / 160) * (q() - 0.5) * 3,
      k = ((t - 150 - late) / 1600) * speed,
      size = (M.small ? 5 : 7 * M.k) * (0.8 + q() * 0.5)
    if (k <= 0 || k > 1) continue
    at(
      c,
      at0 + Math.sin(t / 260 + i) * 9,
      y + h + fall * k ** 1.25,
      1,
      (c) => {
        c.fillStyle = col
        c.fillRect(-size / 2, -size * 0.32, size, size * 0.64)
      },
      turn,
    )
  }
  c.restore()
}

export function drawDock(c, M, S) {
  const { board, phase, lift, t, calm } = S,
    n = board.load.trucks,
    over = phase === 'show',
    X = S.left,
    E = writes(M.level) ? SOON : END,
    // LD-20: which crates of the first truck light now, that shows how a truck is counted.
    kind =
      S.count === null || calm ? null : KINDS.slice(-board.wheels)[counting(S.count, board.wheels)],
    counted = kind && countOut(M, board.each, kind, ease(clamp((S.count % COUNT.kind) / 160, 0, 1)))
  c.save()
  c.beginPath()
  c.rect(0, 0, M.wide ? M.desk.x : M.W, M.wide ? M.H : M.desk.y - 2)
  c.clip()

  const held = lift?.working ? lift.rig.crates(lift.t) : null,
    // While the docket says how many are left at the end, they light.
    lit = over && !calm && t >= E.answer && t < E.answer + 1300
  mary(c, M, { blink: S.blink, ...poseOf(S) })
  // LD-15: what is left has grown, and has a sign of its own. As it all goes back, both show.
  const back = X ? goingBack(X) : 0
  if (X) {
    const lone = (q) => {
      c.save()
      c.globalAlpha *= 1 - q.gone
      sign(c, M, { n: q.n, x: q.x, live: true, dim: 0, over: true })
      c.restore()
    }
    c.save()
    c.globalAlpha *= 1 - back
    drawLeft(c, M, X, lone)
    c.restore()
    if (back > 0) {
      c.save()
      c.globalAlpha *= back
      drawLeft(c, M, { ...X, play: null, again: true }, lone)
      c.restore()
    }
  }
  const stood = held ? null : X ? [] : stand(M, board.piles),
    pieces =
      held?.platform ?? stood.flatMap((q, i) => q.pieces.map((p) => ({ ...p, dim: i ? 1 : 0 })))
  pieces.forEach((p, i) => {
    const fall = S.arrive < 1 ? clamp(S.arrive * 1.7 - (i / pieces.length) * 0.7, 0, 1) : 1
    if (fall <= 0) return
    c.save()
    c.globalAlpha *= Math.min(1, fall * 3) * (1 - 0.45 * (p.dim ?? 0))
    const high = (1 - fall * fall) * 34
    drawPiece(c, { ...p, y: p.y - high }, { lit, up: high * 0.25 })
    c.restore()
  })
  const signs = held
    ? lift.rig.signs(lift.t)
    : stood.map((q, i) => ({ n: q.n, x: q.x, live: !i, dim: i ? 1 : 0 }))
  // LD-07: with nothing left there is nothing to count. At the plates it says already that no more can go round.
  for (const q of signs)
    if (q.n) sign(c, M, { ...q, over: over || S.write, flip: q.live ? S.flip : 1 })
  posts(c, M)
  for (let i = 0; i < n; i++) {
    const gone = over ? rolling(t, i, calm, E) : 0
    if (gone >= 1) continue
    // LD-04: one short toot together after a good lift, and the tune at the end.
    const toot = calm
        ? null
        : over
          ? tooting(t, i, n)
          : S.since >= 0 && S.since < TOOT
            ? S.since / TOOT
            : null,
      back = 1 - (1 - clamp(S.arrive * 1.4 - (i / n) * 0.4, 0, 1)) ** 3
    c.save()
    if (S.count !== null && i) c.globalAlpha *= 0.5
    const on = held ? held.trucks[i] : inTruck(M, i, board.each)
    truck(c, M, i, counted && !i ? on.filter((p) => p.kind !== kind) : on, {
      lit: !i && calm && S.count !== null,
      down: gone ** 1.8 * (M.floor - M.yard.y + 30) + (1 - back) * (M.yard.h + 20),
      squash:
        (S.since < 0 || S.since > 700
          ? 0
          : Math.sin(S.since / 45) * Math.exp(-S.since / 150) * (M.small ? 4 : 8)) -
        (over && toot !== null ? Math.sin(Math.PI * toot) * (M.small ? 4 : 7) : 0),
      plate: board.each ? S.plate : null,
      bump: S.bump,
      shake: S.shake * M.trucks[i].w * 0.06,
      toot,
    })
    c.restore()
  }
  for (let i = 0; i < n; i++)
    hook(
      c,
      M,
      i,
      lift ? lift.rig.hookAt(i, lift.t) : { x: M.trucks[i].mid, y: M.rest, on: false },
      lift?.rig.hung[i],
    )
  beam(c, M)
  // Where the first truck is too small for them they are over the others, which have stepped back.
  if (counted) forward(c, counted)
  if (X) {
    c.save()
    c.globalAlpha *= 1 - back
    drawYard(c, M, X, (i) => TRUCKS[i % TRUCKS.length])
    c.restore()
  }
  if (held) for (const p of held.air) drawPiece(c, p, { up: 3 })
  if (over && S.best && !calm) confetti(c, M, t)
  c.restore()

  if (S.words) {
    c.save()
    c.globalAlpha *= S.fade ?? 1
    if (S.words.kind === 'opening') bubble(c, captionAt(c, M), null)
    else
      speech(
        c,
        M,
        wordsAt(
          c,
          M,
          S.words.text,
          S.words.piles ?? board.piles,
          ['many', 'first'].includes(S.words.kind),
          X ? keepOff(M, X.left) : null,
        ),
      )
    c.restore()
  }
  if (S.how) showHow(c, M, S.how, calm)
}
