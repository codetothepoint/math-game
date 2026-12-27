// The leftovers at Loading Dock (specs/stalls/w04-loading-dock.md LD-15): the crates that couldn't go round, grown so that it can
// be seen what is in them, three signs in the empty yard, and what comes of each. Every scene is worked out from the time alone.
import {
  at,
  box,
  clamp,
  ease,
  lerp,
  oval,
  seeded,
  shape,
  stroke,
  word,
  wrapped,
} from '../../shared/pen.js'
import { WOOD } from '../../shared/desk.js'
import { dealt, SIGN, WAYS } from '../logic/index.ts'
import { LEFT } from './beats.js'
import { grown, signsAt, stand } from './layout.js'
import { clock, crateOf, openCrate, plateFor, SHOWS, sideTruck, THING } from './pictures.js'
import { bounds } from './pieces.js'

const step = (t, from, long) => ease(clamp((t - from) / long, 0, 1))
/** How far a sign is up, 0 to 1. They come one after another, and go together. */
export const risen = (X, i) => {
  if (X.calm) return X.play ? 0 : 1
  if (X.play) return 1 - step(X.play.t, 0, 180)
  return step(X.t, X.again ? i * 50 : LEFT.up + i * 90, LEFT.rise - 120)
}
/** Whether the signs can be chosen now. */
export const choosing = (X) => !X.play && !X.settled

/* ───────── the platform ───────── */
/** Where the crates are and how big, `k` of the way from what was left on the platform. */
function places(M, n, k) {
  const big = grown(M, n),
    [was] = stand(M, [n])
  return {
    size: lerp(was.pieces[0]?.u ?? big.size, big.size, k),
    sign: lerp(was.x, big.sign, k),
    big,
    at: big.at.map((p, i) => {
      const q = was.pieces[i] ?? bounds(was.pieces)
      return { x: lerp(q.x, p.x, k), y: lerp(q.y, p.y, k) }
    }),
  }
}
/** What Mary's words keep off: the crates and their sign, as they stand once they have grown. */
export function keepOff(M, n) {
  const { box: b, sign } = grown(M, n)
  return [b, { ...M.sign, x: sign, h: M.sign.foot - M.sign.y }]
}
/** Whether the crates are still on the platform, or gone with the truck, and how far they are open. */
function stay(X) {
  const p = X.play
  if (!p || p.way === 'wait') return { here: true, open: 0 }
  if (p.way === 'trip') return { here: false, open: 0 }
  return { here: true, open: step(p.t, 60, 160) }
}
/** When the `i`-th of `all` things leaves its crate to be dealt out, and how many have by `t`. */
const leaves = (i, all) => 260 + (i * 620) / all
const outBy = (t, all) => clamp(Math.ceil(((t - 260) * all) / 620), 0, all)
export function drawLeft(c, M, X, sign) {
  const n = X.left,
    k = X.calm ? 1 : step(X.t, 0, LEFT.grow),
    { size, at: spots, sign: sx, big } = places(M, n, X.again ? 1 : k),
    p = X.play,
    { here, open } = stay(X),
    // A crate holds one for each truck there was, and never shows more than are still in it.
    inside = dealt(X.load).inside,
    out = p?.way === 'share' ? outBy(p.t, n * inside) : 0,
    morning = p?.way === 'wait' ? p.t - 950 : -1,
    soft = X.cargo === 'oranges' && morning > 0 ? step(morning, 0, 350) : 0,
    lid = X.again ? 1 : clamp((k - 0.35) / 0.4, 0, 1)
  // Once they are on the truck, or dealt out, none are left.
  const gone = !p || p.way === 'wait' ? 0 : step(p.t, p.way === 'trip' ? 300 : 850, 200)
  if (gone < 1) sign({ n, x: sx, gone })
  if (!here) return big
  spots.forEach(({ x, y }, i) => {
    // As the lids go on they give a little hop, one after another.
    const hop =
      X.calm || X.again
        ? 0
        : Math.sin(Math.PI * clamp((X.t - 200 - i * 45) / 260, 0, 1)) * size * 0.14
    if (open > 0.5)
      openCrate(c, x, y, size, X.cargo, clamp((i + 1) * inside - out, 0, inside), inside)
    else if (soft > 0.5) openCrate(c, x, y, size, 'oranges', inside, inside, { soft })
    else {
      const glad = p?.fits && morning > 0 ? step(morning, 0, 300) : 0
      crateOf(c, x, y - hop, size, X.cargo, { lid, lit: glad })
    }
  })
  if (soft > 0.5)
    // Nobody would eat these.
    for (let i = 0; i < 3; i++) {
      const x = big.box.x + (big.box.w * (i + 0.5)) / 3,
        y = big.box.y + Math.sin(p.t / 170 + i) * 1.5,
        q = clamp(size / 30, 0.6, 1.6)
      const line = `M${x} ${y - 2 * q}q${5 * q} ${-3 * q} 0 ${-6 * q}t0 ${-6 * q}`
      stroke(c, line, '#fffaf0', 5.4 * q)
      stroke(c, line, '#7f9a55', 2.8 * q)
    }
  if (X.cargo === 'letters' && morning > 0) {
    // It is long past the hour.
    const q = clamp(size / 24, 0.75, 2),
      x = Math.min(big.box.x + big.box.w + 4 * q, M.scene.x + M.scene.w - 20 * q),
      ring = X.calm || p.t > 1900 ? 0 : Math.sin(p.t / 24) * 0.16
    clock(c, x, big.box.y + 3 * q, q * step(morning, 0, 200), ring)
  }
  return big
}

/* ───────── the yard, and over everything ───────── */
/** The night they wait for the boat: it gets dark, the moon goes over, and it is morning. */
function night(c, M, X) {
  const { t } = X.play,
    dark = step(t, 60, 260) * (1 - step(t, 780, 260))
  if (X.calm || dark <= 0) return
  const { scene: s, learn: l } = M
  c.save()
  // Learn how stays as it is, over the night.
  c.beginPath()
  c.rect(s.x - 40, 0, s.w + 80, M.floor + 40)
  c.roundRect(l.x - 2, l.y - 2, l.w + 4, l.h + 6, 14)
  c.clip('evenodd')
  c.globalAlpha *= dark
  c.fillStyle = 'rgba(24,34,84,.66)'
  c.fillRect(s.x - 40, 0, s.w + 80, M.floor + 40)
  const u = clamp((t - 60) / 1000, 0, 1),
    r = clamp(s.w * 0.035, 9, 26),
    q = seeded(11)
  for (let i = 0; i < 16; i++) {
    const x = s.x + q() * s.w,
      y = M.top + 6 + q() * (M.platform.y - M.top - 6)
    shape(c, oval(x, y, 1 + q() * 1.4), '#fff7d8')
  }
  at(
    c,
    s.x + s.w * (0.12 + 0.76 * u),
    M.platform.y - 6 - Math.sin(Math.PI * u) * (M.platform.y - M.top) * 0.34,
    r / 10,
    (c) => shape(c, 'M4 -9A10 10 0 1 0 9 5A8 8 0 0 1 4 -9z', '#ffe9a3', '#c99a2e', 1.4),
  )
  // They sleep.
  const big = grown(M, X.left).box
  for (let i = 0; i < 3; i++) {
    const v = clamp((t - 220 - i * 130) / 620, 0, 1)
    if (v <= 0 || v >= 1) continue
    c.save()
    c.globalAlpha *= Math.sin(Math.PI * v)
    word(c, 'z', big.x + big.w * 0.6 + v * 18 + i * 12, big.y - 4 - v * 10 - i * 9, 12 + i * 4, {
      fill: '#fff',
    })
    c.restore()
  }
  c.restore()
}
/** Where the ground is that the truck drives on, and how big it is. */
function road(M) {
  const { yard: y, scene: s } = M,
    k = clamp(Math.min((y.h * 0.62) / 58, (s.w * 0.36) / 100), 0.5, 2.6)
  return { k, y: y.y + y.h * 0.5 + 27 * k, mid: s.x + s.w / 2 }
}
/** Small crates on the bed of the truck from the side, two high at most. */
const stacked =
  (n, cargo, from = 0) =>
  (c) => {
    const q = n > 4 ? 13 : 16,
      per = n > 4 ? 4 : 3
    for (let i = from; i < n; i++)
      crateOf(
        c,
        (i % per) * q - ((Math.min(per, n) - 1) * q) / 2 + 2,
        -9 - q / 2 - Math.floor(i / per) * q,
        q - 1,
        cargo,
      )
  }
/** Where the i-th of `n` is on that bed. */
const onBed = (n, i) => {
  const q = n > 4 ? 13 : 16,
    per = n > 4 ? 4 : 3
  return {
    x: -17 + (i % per) * q - ((Math.min(per, n) - 1) * q) / 2,
    y: -29 - q / 2 - Math.floor(i / per) * q,
    s: q - 1,
  }
}
/**
 * A heap of `n` things on that bed, from the bottom up, each lying between two of the row under it: where each is, and how big.
 * As many as there is room for, and never more than there are. A few are drawn bigger.
 */
export function heap(n) {
  let base = 1
  while (base < 6 && (base * (base + 1)) / 2 < n) base++
  const z = clamp(5.6 / base, 1, 1.7),
    at = []
  for (let row = 0; row < base && at.length < n; row++) {
    const room = base - row,
      here = Math.min(room, n - at.length),
      from = Math.floor((room - here) / 2)
    for (let i = 0; i < here; i++)
      at.push({ x: (from + i - (room - 1) / 2) * 10.4 * z + 1, y: -4.6 - 8.4 * z - row * 8.6 * z })
  }
  return { at, k: 0.62 * z }
}
const TRIP = { in: 380, hop: 60, load: 330, off: 900 }
/** One truck comes back for them. */
function trip(c, M, X, look) {
  const { t, fits } = X.play,
    n = X.left,
    { k, y, mid } = road(M),
    { scene: s } = M,
    big = grown(M, n),
    here = s.x - 60 * k,
    inn = lerp(here, mid, step(t, 0, TRIP.in)),
    flying = (i) => clamp((t - TRIP.in - i * TRIP.hop * (n > 5 ? 0.6 : 1)) / 240, 0, 1),
    loaded = big.at.filter((_, i) => flying(i) >= 1).length,
    fly = (draw) =>
      big.at.forEach((p, i) => {
        const v = flying(i)
        if (v >= 1) return
        const to = onBed(n, i)
        draw(
          lerp(p.x, mid + to.x * k, ease(v)),
          lerp(p.y, y + to.y * k, ease(v)) - Math.sin(Math.PI * v) * 24,
          lerp(big.size, to.s * k, v),
          i,
        )
      })
  if (X.cargo === 'oranges') {
    // One driver has a heap of them, and the others have clean plates.
    const u = step(t, TRIP.off - 60, 340),
      { trucks } = X.load,
      beside = Math.max(1, Math.min(3, Math.floor((s.w / 2 - 60 * k) / (34 * k)))),
      pw = 29 * k,
      pile = heap(n * trucks)
    // One plate for each of the others, as far as there is room, first on the one side and then on the other.
    for (let i = 0; i < Math.min(trucks - 1, beside * 2); i++) {
      const side = i % 2 ? -1 : 1
      c.save()
      c.globalAlpha *= u
      plateFor(c, mid + side * (72 + Math.floor(i / 2) * 34) * k, y - 14 * k, pw, pw, look(i + 1))
      c.restore()
    }
    sideTruck(c, inn, y, k, {
      look: look(0),
      roll: (inn - mid) / (9 * k),
      load: (c) => {
        if (!u) return stacked(loaded, X.cargo)(c)
        pile.at.forEach(({ x, y }, i) => {
          const v = clamp(u * 1.7 - i * 0.035, 0, 1)
          if (v > 0) THING.oranges(c, x, y - (1 - v) * 26, pile.k * Math.min(1, v * 2), { i })
        })
      },
    })
    if (t < TRIP.off) fly((x, yy, size) => crateOf(c, x, yy, size, X.cargo))
    return
  }
  if (!fits) {
    // A few bricks, and a very long way.
    const u = step(t, TRIP.off - 80, 300)
    if (u > 0) {
      const { yard: Y } = M,
        q = k * 0.5,
        x0 = s.x + s.w * 0.1,
        x1 = s.x + s.w * 0.9,
        low = Y.y + Y.h * 0.86,
        high = Y.y + Y.h * 0.42,
        h = low - high,
        way = `M${x0 - 60} ${low}H${x1 - h * 0.5}a${h * 0.25} ${h * 0.25} 0 0 0 0 ${-h * 0.5}H${x0 + h * 0.5}a${h * 0.25} ${h * 0.25} 0 0 1 0 ${-h * 0.5}H${x1 + 80}`
      c.save()
      c.globalAlpha *= u
      stroke(c, way, '#5c564c', 15 * q + 6)
      stroke(c, way, '#8f887a', 15 * q + 2)
      c.setLineDash([9 * q + 3, 8 * q + 4])
      stroke(c, way, '#fff3b0', 1.8)
      c.setLineDash([])
      const v = clamp((t - TRIP.off) / (LEFT.play - TRIP.off), 0, 1),
        // along the first of it, and there is all the rest to go
        x = lerp(x0, x1 - h * 0.9, v)
      sideTruck(c, x, low + 3 * q, q, {
        look: look(0),
        roll: v * 14,
        puff: X.calm ? 0.4 : (t / 420) % 1 || 0.01,
        load: stacked(n, X.cargo),
      })
      c.restore()
    }
    if (u >= 1) return
    c.save()
    c.globalAlpha *= 1 - u
    sideTruck(c, inn, y, k, {
      look: look(0),
      load: stacked(loaded, X.cargo),
      roll: (inn - mid) / (9 * k),
    })
    fly((x, yy, size) => crateOf(c, x, yy, size, X.cargo))
    c.restore()
    return
  }
  const u = clamp((t - TRIP.off) / 850, 0, 1) ** 1.7,
    x = inn + u * (s.w / 2 + 90 * k)
  if (u > 0 && u < 1 && !X.calm)
    for (let i = 0; i < 3; i++)
      stroke(
        c,
        `M${x - (62 + i * 4) * k} ${y - (14 + i * 11) * k}h${-(16 + u * 40) * k}`,
        '#fffaf0',
        3 * k,
      )
  if (u < 1)
    sideTruck(c, x, y, k, {
      look: look(0),
      roll: (x - mid) / (9 * k),
      puff: u > 0 ? (t / 300) % 1 : 0,
      load: stacked(loaded, X.cargo),
    })
  fly((x, yy, size) => crateOf(c, x, yy, size, X.cargo))
}
/** The places in the yard, one for each truck, and what is dealt to them. Every place gets as many as there were crates. */
export function dealing(M, load) {
  const { each } = dealt(load),
    { yard: Y } = M,
    w = Math.min(M.trucks[0].w + M.gap * 0.5, Y.h * 0.86, 150 * M.k),
    h = Math.min(Y.h * 0.86, w * 1.3),
    y = Y.y + Y.h * 0.5,
    per = each > 4 ? 3 : each > 1 ? 2 : 1,
    lines = Math.ceil(each / per),
    s = Math.min((w * 0.78) / per, (h * 0.78) / lines, w * 0.42)
  return M.trucks.map(({ mid }) => ({
    x: mid,
    y,
    w,
    h,
    size: s,
    things: Array.from({ length: each }, (_, j) => {
      const row = Math.floor(j / per),
        inRow = Math.min(per, each - row * per)
      return { x: mid + ((j % per) - (inRow - 1) / 2) * s, y: y + (row - (lines - 1) / 2) * s }
    }),
  }))
}
/** What is inside is dealt out, one to each place in turn. */
function share(c, M, X, look) {
  const { t } = X.play,
    all = dealing(M, X.load),
    big = grown(M, X.left),
    letters = X.cargo === 'letters',
    laid = step(t, 0, 220),
    trucks = all.length,
    total = X.left * trucks,
    q = seeded(23)
  all.forEach(({ x, y, w, h }, i) => {
    c.save()
    c.globalAlpha *= laid
    plateFor(c, x, y, w, h, look(i))
    if (X.cargo === 'bricks')
      for (const side of [-1, 1]) {
        // a fork and a knife, to eat them with
        const fx = x + side * w * 0.43,
          f = h * 0.2
        const d =
          side < 0
            ? `M${fx} ${y + f}V${y - f}M${fx - 2.4} ${y - f}v${f * 0.55}h4.8v${-f * 0.55}`
            : `M${fx} ${y + f}V${y - f}q3 ${f * 0.5} 0 ${f}`
        stroke(c, d, '#5c6873', clamp(w * 0.055, 1.6, 4))
      }
    c.restore()
  })
  // First to every place its first, then its second.
  for (let i = 0; i < total; i++) {
    const place = i % trucks,
      j = Math.floor(i / trucks),
      from = big.at[Math.floor((i * X.left) / total)],
      to = all[place].things[j],
      v = clamp((t - leaves(i, total)) / 300, 0, 1),
      size = all[place].size / 22,
      // Letters are for somebody, and now they lie anywhere.
      mess = letters ? step(t, 1050, 320) : 0,
      s = all[place],
      [a, b, turn] = [q() - 0.5, q() - 0.5, (q() - 0.5) * 2.6]
    if (v <= 0) continue
    THING[X.cargo](
      c,
      clamp(
        lerp(from.x, to.x, ease(v)) + a * mess * (s.w + M.gap) * 1.1,
        M.scene.x + M.post + 14,
        M.scene.x + M.scene.w - M.post - 14,
      ),
      lerp(from.y, to.y, ease(v)) - Math.sin(Math.PI * v) * 26 + b * mess * s.h * 0.7,
      lerp(big.size / 40, letters ? Math.max(size, 0.55) : size, v),
      { i: letters ? i * 7 + place : i, turn: turn * mess },
    )
  }
  if (letters && t > 1100)
    // Whose is this?
    for (const [i, u] of [0.2, 0.52, 0.84].entries()) {
      const v = step(t, 1100 + i * 110, 200)
      word(
        c,
        '?',
        M.scene.x + M.scene.w * u,
        M.yard.y + M.yard.h * (i % 2 ? 0.66 : 0.4),
        clamp(M.yard.h * 0.36, 20, 64) * v,
        {
          fill: '#d9562f',
          halo: '#fffaf0',
        },
      )
    }
}
/** One of the three signs: a board on two feet with a picture and its words, that is a button. `up`: how far it has come up. */
function signBoard(c, M, way, b, up, down) {
  const lw = M.small ? 2.4 : 3.4,
    low = (1 - up) * (b.h + 16)
  c.save()
  c.beginPath()
  c.rect(b.x - 12, b.y - 12, b.w + 24, M.floor - b.y + 12)
  c.clip()
  c.globalAlpha *= Math.min(1, up * 2)
  c.translate(0, low)
  const foot = Math.min(M.floor - 1, b.y + b.h + (M.small ? 5 : 13))
  for (const u of [0.2, 0.8])
    shape(
      c,
      box(b.x + b.w * u - lw * 1.4, b.y + b.h - 8, lw * 2.8, foot - b.y - b.h + 8, 2),
      '#b87238',
      WOOD,
      lw * 0.8,
    )
  // A button as the others are, but square enough for a sign.
  const r = clamp(b.h * 0.1, 6, 16),
    d = down ? 4 : 0
  shape(c, box(b.x, b.y + 6, b.w, b.h - 6, r), '#b87238')
  shape(c, box(b.x + 1.5, b.y + d + 1.5, b.w - 3, b.h - 9, r), '#fff3da', WOOD, lw)
  c.translate(0, d)
  // The words, in one line or in two, and the picture has the rest.
  let size = clamp(b.h * 0.17, 12, 26),
    lines = wrapped(c, SIGN[way], b.w - 14, size)
  while (size > 10 && lines.length > (b.h > 84 ? 2 : 1))
    lines = wrapped(c, SIGN[way], b.w - 14, (size -= 0.5))
  const lh = size * 1.12,
    words = lines.length * lh,
    room = b.h - 8 - words - 14,
    k = Math.min(room / 40, (b.w - 18) / (way === 'trip' ? 78 : 62))
  SHOWS[way](c, b.x + b.w / 2, b.y + 9 + room / 2, k)
  lines.forEach((l, i) => word(c, l, b.x + b.w / 2, b.y + b.h - 10 - words + lh * (i + 0.5), size))
  c.restore()
}
/** All that isn't on the platform. `look(i)`: a truck's colors. */
export function drawYard(c, M, X, look) {
  const p = X.play
  // LD-22: all that stand glow together, so that nothing is said of which one fits.
  if (X.glow > 0)
    signsAt(M).forEach(({ x, y, w, h }, i) => {
      if (!X.signs.includes(WAYS[i])) return
      const g = 3 + X.glow * (M.small ? 4 : 7)
      shape(c, box(x - g, y - g, w + g * 2, h + g * 2, 12 + g), `rgba(255,214,84,${X.glow})`)
    })
  signsAt(M).forEach((b, i) => {
    const way = WAYS[i],
      up = X.signs.includes(way) || p?.way === way ? risen(X, i) : 0
    if (up > 0) signBoard(c, M, way, b, up, X.pressed === way)
  })
  if (!p) return
  if (p.way === 'wait') night(c, M, X)
  else if (p.way === 'trip') {
    // It comes and goes behind the crane's posts.
    const { scene: s, post } = M
    c.save()
    c.beginPath()
    c.rect(s.x + post + 4, 0, s.w - (post + 4) * 2, M.floor)
    c.clip()
    trip(c, M, X, look)
    c.restore()
  } else share(c, M, X, look)
}
/** Whether it all goes back now, after one that was silly: how far, 0 to 1. */
export const goingBack = (X) =>
  X.play && !X.play.fits && !X.calm ? step(X.play.t, LEFT.play, LEFT.back) : 0
