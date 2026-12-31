// The tiles at Warehouse Floor: slabs, strips and single tiles, what a slab turns out to carry, and the small pictures of them
// over the wheels (specs/stalls/w04-warehouse-floor.md WF-08, WF-20, WF-42). Each kind has a pattern of its own, so none
// depends on its color.
import { WOOD } from '../../shared/desk.js'
import { at, box, clamp, oval, shape, stroke, widthOf, word } from '../../shared/pen.js'

/** Face, second face, line. */
const COLOR = {
  slab: ['#45b3a8', '#3aa296', '#174b48'],
  down: ['#fbc84a', '#f0b838', '#7d4a0c'],
  across: ['#ee8a63', '#e37a53', '#7a2c14'],
  tile: ['#fff3d9', '#f3dfb4', '#8a6a45'],
}
/** WF-08: a part before it is laid. */
export const TINT = { slab: '#b9e2d9', down: '#fde6a4', across: '#f9cdb4', tile: '#fffaf0' }

export const ICONS = {
  /** Ten stacks on a wagon. */
  wagon: (c, x, y) =>
    at(c, x, y, 1, (c) => {
      for (let i = 0; i < 5; i++)
        for (const j of [1, 0])
          shape(
            c,
            box(-22.5 + i * 9 + j * 1.6, -13 + (1 - j) * 9, 8, 9, 1.4),
            COLOR.slab[(i + j) % 2],
            COLOR.slab[2],
            1.5,
          )
      shape(c, box(-26, 5, 50, 5, 1.6), '#d39351', '#5e3112', 1.8)
      stroke(c, 'M24 7.5l5 -5', '#5e3112', 2.4)
      for (const x of [-16, 14]) {
        shape(c, oval(x, 11.5, 4.6), '#8a97a3', '#2b3640', 2)
        shape(c, oval(x, 11.5, 1.2), '#2b3640')
      }
    }),
  /** Ten slabs, one on another. */
  stack: (c, x, y) =>
    at(c, x, y, 1, (c) => {
      for (let i = 0; i < 10; i++)
        shape(c, box(-16, 11.6 - i * 2.35, 32, 3, 0.8), COLOR.slab[i % 2], COLOR.slab[2], 0.8)
      shape(c, 'M-16 -9.4L-8.5 -15H23L16 -9.4z', COLOR.slab[0], COLOR.slab[2], 1.7)
      shape(c, 'M16 -9.4L23 -15V9L16 14.6z', '#2f8d82', COLOR.slab[2], 1.7)
      shape(c, 'M-16 -9.4H16V14.6H-16z', null, COLOR.slab[2], 1.9)
      stroke(c, 'M-5.5 -9.4L2 -15M5.2 -9.4L12.5 -15M-12 -12.4H19.4', 'rgba(23,75,72,.45)', 0.9)
    }),
  slab: (c, x, y) =>
    at(c, x, y, 1, (c) => {
      shape(c, box(-13, -13, 26, 26, 3), COLOR.slab[0], COLOR.slab[2], 2.2)
      for (let i = 1; i < 5; i++)
        stroke(c, `M${-13 + i * 5.2} -12V12M-12 ${-13 + i * 5.2}H12`, 'rgba(23,75,72,.45)', 0.9)
    }),
  strip: (c, x, y) =>
    at(c, x, y, 1, (c) => {
      shape(c, box(-22, -4.5, 44, 9, 2), COLOR.down[0], COLOR.down[2], 2.2)
      for (let i = 1; i < 10; i++) stroke(c, `M${-22 + i * 4.4} -4V4`, COLOR.down[2], 0.9)
    }),
  tile: (c, x, y) => shape(c, box(x - 6.5, y - 6.5, 13, 13, 2), COLOR.tile[0], COLOR.tile[2], 2.4),
}

/* what the slabs carry: each drawn round the middle of a slab 200 wide */
const PALE = '#dff4f0',
  CORAL = '#f7a07a',
  SUN = '#fbd36b',
  DARK = '#174b48'
const eye = (c, x, y, r = 6) => {
  shape(c, oval(x, y, r), '#fff', DARK, 3)
  shape(c, oval(x + 0.6, y + 0.8, r * 0.42), DARK)
}
const CREATURE = {
  whale(c) {
    shape(
      c,
      'M-76 12q0 -50 63 -50q54 0 72 39q15 -4 19 -26q11 6 5 26q11 0 15 15q-26 7 -41 0q-24 33 -72 33q-61 0 -61 -37z',
      PALE,
      DARK,
      4,
    )
    shape(c, oval(-48, 2, 5), DARK)
    stroke(c, 'M-72 22q26 17 56 7', DARK, 3.4)
    stroke(c, 'M-15 -46q-2 -24 -18 -26M-15 -46q2 -24 18 -26', PALE, 6)
  },
  crab(c) {
    for (const s of [-1, 1]) {
      stroke(c, `M${s * 32} 10q${s * 32} -8 ${s * 37} -37`, DARK, 13)
      stroke(c, `M${s * 32} 10q${s * 32} -8 ${s * 37} -37`, CORAL, 7)
      shape(
        c,
        `M${s * 69} -26q${s * 24} -8 ${s * 13} -37q${s * -6} 13 ${s * -15} 15q${s * -2} -15 ${s * -13} -15q${s * -6} 26 ${s * 15} 37z`,
        CORAL,
        DARK,
        3.6,
      )
      for (let i = 0; i < 3; i++) {
        const leg = `M${s * (26 + i * 9)} ${28 - i * 5}q${s * 22} 4 ${s * 24} 26`
        stroke(c, leg, DARK, 9)
        stroke(c, leg, CORAL, 4.4)
      }
    }
    shape(c, oval(0, 16, 48, 33), CORAL, DARK, 4)
    for (const s of [-1, 1]) {
      stroke(c, `M${s * 14} -13v-17`, DARK, 4.6)
      eye(c, s * 14, -35, 8)
    }
    stroke(c, 'M-15 25q15 13 30 0', DARK, 3.8)
  },
  octopus(c) {
    for (const [x, dx, y] of [
      [-34, -34, 56],
      [-14, -16, 66],
      [14, 16, 66],
      [34, 34, 56],
    ]) {
      const arm = `M${x} 26q${dx * 0.2} ${y * 0.5} ${dx} ${y * 0.52}q${dx * 0.3} -2 ${dx * 0.34} -14`
      stroke(c, arm, DARK, 20)
      stroke(c, arm, SUN, 13)
    }
    shape(
      c,
      'M-48 34q-10 -14 -8 -44q4 -52 56 -52t56 52q2 30 -8 44q-12 -8 -24 0q-12 8 -24 0q-12 -8 -24 0q-12 8 -24 0z',
      SUN,
      DARK,
      4,
    )
    eye(c, -18, -12, 9)
    eye(c, 18, -12, 9)
    stroke(c, 'M-10 8q10 9 20 0', DARK, 3.8)
    for (const [x, y, r] of [
      [-30, -38, 5],
      [-16, -50, 3.6],
      [34, -34, 4.4],
    ])
      shape(c, oval(x, y, r), '#f0b03a')
  },
  turtle(c) {
    for (const [x, y, r] of [
      [-40, -42, -0.75],
      [42, -40, 0.75],
      [-40, 42, 0.75],
      [42, 40, -0.75],
    ])
      at(c, x, y, 1, (c) => shape(c, oval(0, 0, 14, 27), PALE, DARK, 4), r)
    shape(c, 'M56 -6l24 6l-24 8z', PALE, DARK, 4)
    shape(c, oval(-72, 0, 22, 18), PALE, DARK, 4)
    shape(c, oval(-80, -5, 3.4), DARK)
    stroke(c, 'M-90 6q6 5 13 2', DARK, 3)
    shape(c, oval(0, 0, 58, 48), CORAL, DARK, 4)
    shape(c, 'M-18 -20h34l15 20l-15 20h-34l-15 -20z', SUN, DARK, 3.4)
    stroke(
      c,
      'M-18 -20l-12 -18M16 -20l11 -19M31 0h26M16 20l11 19M-18 20l-12 18M-33 0h-24',
      DARK,
      3.4,
    )
  },
  fish(c) {
    shape(c, 'M44 0l40 -34q-8 34 0 68z', CORAL, DARK, 4)
    shape(c, 'M-14 -40q18 -34 44 -26q-8 14 -4 36z', CORAL, DARK, 4)
    shape(c, 'M-80 2q26 -52 74 -50q44 4 58 48q-14 46 -58 50q-48 2 -74 -48z', SUN, DARK, 4)
    c.save()
    c.clip(new Path2D('M-80 2q26 -52 74 -50q44 4 58 48q-14 46 -58 50q-48 2 -74 -48z'))
    stroke(c, 'M-20 -60q22 62 0 124', PALE, 13)
    stroke(c, 'M16 -60q22 62 0 124', PALE, 13)
    c.restore()
    shape(c, 'M-80 2q26 -52 74 -50q44 4 58 48q-14 46 -58 50q-48 2 -74 -48z', null, DARK, 4)
    eye(c, -46, -8, 9)
    stroke(c, 'M-72 14q12 6 22 0', DARK, 3.6)
  },
  boat(c) {
    stroke(c, 'M0 20V-76', DARK, 6)
    shape(c, 'M-7 -70Q-54 -34 -58 12H-7z', PALE, DARK, 4)
    shape(c, 'M7 -56Q44 -28 50 12H7z', CORAL, DARK, 4)
    shape(c, 'M-74 22H74q-10 34 -34 38h-82q-24 -6 -32 -38z', SUN, DARK, 4)
    stroke(c, 'M-60 36h118', '#d99a2e', 4)
    stroke(c, 'M-84 72q14 -11 28 0t28 0t28 0t28 0t28 0t28 0', PALE, 6)
  },
}
/** What the strips' pattern turns into: one picture two tiles long, five to a strip. */
const MOTIF = [
  (c) => {
    shape(c, 'M4 0l7 -5q-1.6 5 0 10z', '#fffaf0')
    shape(c, oval(-2, 0, 7.4, 4.8), '#fffaf0')
    shape(c, oval(-5.4, -1, 1), '#4a2318')
  },
  (c) => {
    shape(c, 'M-7 1a7 6.4 0 0 1 14 0l-5 4.6h-4z', '#fffaf0')
    stroke(c, 'M0 5V-4M-1.4 5L-4.6 -2M1.4 5L4.6 -2', '#c9603a', 0.9)
  },
  (c) => {
    let d = ''
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2,
        r = i % 2 ? 3 : 7
      d += `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(2)} ${(Math.sin(a) * r).toFixed(2)}`
    }
    shape(c, `${d}z`, '#fffaf0', '#fffaf0', 1.6)
  },
  (c) => {
    shape(c, 'M-8 1H8l-3 5H-5z', '#fffaf0')
    shape(c, 'M-1 -1V-7L-7 -1zM1 -1V-7L6 -1z', '#fffaf0')
  },
]

/**
 * One piece with its corner at (x, y), `u` to a tile. `show` runs from 0 to 1 as a finished floor turns out to carry
 * `picture` (WF-20).
 */
export function drawPiece(c, piece, x, y, u, { picture = null, show = 0 } = {}) {
  const { kind, w, h } = piece,
    [face, second, line] = COLOR[kind],
    r = Math.min(3, u * 0.14),
    seam = Math.min(1, u * 0.05)
  if (kind === 'tile') {
    const odd = (piece.x + piece.y) % 2
    shape(
      c,
      box(x + seam, y + seam, u - seam * 2, u - seam * 2, r),
      odd ? second : face,
      line,
      clamp2(u * 0.09, 2),
    )
    if (!odd) shape(c, oval(x + u / 2, y + u / 2, u * 0.16), '#d95b45')
    return
  }
  shape(c, box(x + seam, y + seam, w * u - seam * 2, h * u - seam * 2, r), face)
  if (kind === 'slab') {
    c.fillStyle = second
    for (let j = 0; j < 10; j++)
      for (let i = j % 2; i < 10; i += 2) c.fillRect(x + i * u, y + j * u, u, u)
    const lines = []
    for (let i = 1; i < 10; i++)
      lines.push(`M${x + i * u} ${y}V${y + 10 * u}M${x} ${y + i * u}H${x + 10 * u}`)
    stroke(c, lines.join(''), 'rgba(255,255,255,.28)', clamp2(u * 0.06, 1.4))
    if (show > 0) {
      c.save()
      c.clip(box(x, y, w * u, h * u, r))
      c.globalAlpha *= Math.min(1, show * 2)
      const pop = show < 1 ? 1 + 0.18 * Math.sin(show * Math.PI) - 0.5 * (1 - show) ** 2 : 1
      at(c, x + 5 * u, y + 5 * u, (u / 20.8) * pop, CREATURE[picture])
      c.restore()
      // the seams run over it: it is made of the slab's own tiles
      stroke(c, lines.join(''), 'rgba(23,75,72,.15)', clamp2(u * 0.07, 1.6))
    }
  } else {
    const up = kind === 'down'
    c.fillStyle = second
    for (let i = (piece.x + piece.y) % 2; i < 10; i += 2)
      c.fillRect(
        x + (up ? seam : i * u),
        y + (up ? i * u : seam),
        up ? u - seam * 2 : u,
        up ? u : u - seam * 2,
      )
    c.save()
    c.translate(x, y)
    if (up) {
      c.rotate(Math.PI / 2)
      c.translate(0, -u)
    }
    if (show < 1) {
      c.save()
      c.globalAlpha *= 1 - show
      const q = u / 22
      let d = ''
      for (let i = 0; i < 10; i++)
        d += `M${(i + 0.18) * u} ${u * 0.6}q${3.6 * q} ${-7 * q} ${7.2 * q} ${-1 * q}t${7.2 * q} ${-1 * q}`
      stroke(c, d, 'rgba(255,255,255,.65)', clamp2(2 * q, 2.4))
      c.restore()
    }
    if (show > 0)
      for (let i = 0; i < 5; i++) {
        // it runs along the strip
        const k = Math.max(0, Math.min(1, show * 2.4 - i * 0.28))
        if (k)
          at(c, (i * 2 + 1) * u, u / 2, (u / 15) * (k < 1 ? k * 1.15 : 1), MOTIF[MOTIFS[picture]])
      }
    c.restore()
  }
  shape(
    c,
    box(x + seam, y + seam, w * u - seam * 2, h * u - seam * 2, r),
    null,
    line,
    clamp2(u * 0.12, kind === 'slab' ? 3 : 2.2),
  )
}
/**
 * WF-18: a row of tiles on a quay, in the place `b`. Between two marks it is one shade and then the other, as a strip is from tile
 * to tile; where the quay is drawn tile by tile, so is it. `show` as in drawPiece: its waves turn into pictures (WF-20).
 */
export function drawRow(c, b, { marks }, { up = 0, picture = null, show = 0 } = {}) {
  const y = b.y - up,
    end = b.x + b.w,
    r = Math.min(3, b.h * 0.14),
    seam = Math.min(1, b.h * 0.05),
    row = Math.round(b.y / b.h)
  let ones = end, // where its single tiles begin
    waves = ''
  c.save()
  c.clip(box(b.x + seam, y + seam, b.w - seam * 2, b.h - seam * 2, r))
  c.fillStyle = COLOR.across[0]
  c.fillRect(b.x, y, b.w, b.h)
  for (let i = 1; i < marks.length; i++) {
    const [n0, x0] = marks[i - 1],
      [n1, x1] = marks[i]
    if (x1 <= b.x + 0.5 || x0 >= end - 0.5) continue
    const odd = (i + row) % 2,
      w = x1 - x0
    if (n1 - n0 === 1) {
      ones = Math.min(ones, x0)
      shape(c, box(x0, y, w, b.h, 0), odd ? COLOR.tile[1] : COLOR.tile[0], COLOR.tile[2], 1.4)
      if (!odd) shape(c, oval(x0 + w / 2, y + b.h / 2, Math.min(w, b.h) * 0.16), '#d95b45')
      continue
    }
    if (odd) {
      c.fillStyle = COLOR.across[1]
      c.fillRect(x0, y, w, b.h)
    }
  }
  const step = clamp(b.h * 1.5, 16, 34),
    n = Math.floor((ones - b.x - 6) / step),
    from = b.x + (ones - b.x - n * step) / 2
  if (show < 1) {
    for (let i = 0; i < n; i++)
      waves += `M${from + (i + 0.22) * step} ${y + b.h * 0.56}q${step * 0.14} ${-b.h * 0.26} ${step * 0.28} 0t${step * 0.28} 0`
    c.save()
    c.globalAlpha *= 1 - show
    stroke(c, waves, 'rgba(255,255,255,.65)', clamp2(b.h * 0.09, 2.4))
    c.restore()
  }
  if (show > 0)
    for (let i = 0; i < n; i++) {
      const k = clamp(show * 2.4 - (i / n) * 1.4, 0, 1)
      if (k)
        at(
          c,
          from + (i + 0.5) * step,
          y + b.h / 2,
          (Math.min(b.h, 26) / 15) * (k < 1 ? k * 1.15 : 1),
          MOTIF[(MOTIFS[picture] + row) % MOTIF.length],
        )
    }
  c.restore()
  shape(
    c,
    box(b.x + seam, y + seam, b.w - seam * 2, b.h - seam * 2, r),
    null,
    ones > b.x + 1 ? COLOR.across[2] : COLOR.tile[2],
    clamp2(b.h * 0.1, 2.2),
  )
}
const clamp2 = (v, most) => Math.max(0.7, Math.min(most, v))
const MOTIFS = { whale: 0, crab: 1, octopus: 2, turtle: 1, fish: 0, boat: 3 }

/** The slabs, strips and tiles that wait beside the bay. On a quay no slab fits (WF-18), so there are none. */
export function drawStore(c, { x, y, w, h, across }, all = true) {
  const k = across ? Math.min(h / 84, w / 280) : Math.min(w / 96, h / 235)
  const spot = across
    ? [
        [x, y + 2 * k],
        [x + 98 * k, y + 22 * k],
        [x + 194 * k, y + 32 * k],
      ]
    : [
        [x + 4 * k, y + h * 0.5 - 100 * k],
        [x + 4 * k, y + h * 0.5 + 16 * k],
        [x + 4 * k, y + h * 0.5 + 82 * k],
      ]
  const [slabs, strips, tiles] = spot
  if (all)
    at(c, ...slabs, k, (c) => {
      shape(c, oval(42, 78, 46, 7), 'rgba(90,45,25,.2)')
      for (let i = 0; i < 4; i++) {
        const Y = 62 - i * 10
        shape(c, `M0 ${Y}l12 -34h60l12 34z`, COLOR.slab[i % 2], COLOR.slab[2], 2.6)
        shape(c, box(0, Y, 84, 9, 1.5), '#2f8d82', COLOR.slab[2], 2.6)
      }
      for (let i = 1; i < 6; i++)
        stroke(
          c,
          `M${i * 14} 30L${12 + i * 10} 0M${2 + i * 2} ${32 - i * 5.4}H${82 - i * 2}`,
          'rgba(23,75,72,.4)',
          1.3,
        )
    })
  at(c, ...strips, k, (c) => {
    shape(c, oval(42, 58, 44, 6), 'rgba(90,45,25,.2)')
    for (let r = 0; r < 3; r++)
      for (let i = 0; i < 4 - r; i++)
        shape(
          c,
          box(4 + i * 20 + r * 10, 38 - r * 15, 18, 15, 3),
          COLOR.down[(i + r) % 2],
          COLOR.down[2],
          2.6,
        )
  })
  at(c, ...tiles, k, (c) => {
    shape(c, oval(42, 49, 40, 6), 'rgba(90,45,25,.2)')
    for (let i = 0; i < 8; i++)
      shape(
        c,
        box(13 + (i % 4) * 15, 6 - Math.floor(i / 4) * 9 + (i % 3) * 2, 14, 14, 2),
        COLOR.tile[i % 2],
        COLOR.tile[2],
        2.2,
      )
    shape(c, box(8, 15, 68, 33, 4), '#d39351', '#5e3112', 3)
    stroke(c, 'M12 27h60M12 38h60', '#a5642f', 2)
  })
  // what one of each holds
  const size = clamp(17 * k, 13, 18)
  for (const [[X, Y], down, n] of [
    [slabs, 67, 100],
    [strips, 46, 10],
    [tiles, 32, 1],
  ]) {
    if (n === 100 && !all) continue
    const says = `${String(n)} each`,
      w = widthOf(c, says, size) + size * 0.8,
      h = size * 1.3,
      [mx, my] = [X + 42 * k, Y + down * k]
    shape(c, box(mx - w / 2, my - h / 2, w, h, 5), '#fff6e0', WOOD, 2)
    word(c, says, mx, my + size * 0.06, size)
  }
}

/** §4: tiles left over, in tens that can be counted: two across and five high to a ten. */
export function drawSpare(c, n, { x, y, w, h }, shown = n) {
  const most = Math.min(n, 60),
    tens = Math.ceil(most / 10)
  const across = Math.max(1, Math.min(tens, Math.floor(w / 46), h < 130 ? tens : 2)),
    rows = Math.ceil(tens / across),
    tw = Math.min(34, (w - across * 6) / across / 2),
    th = Math.min(tw * 0.58, (h - rows * 6) / rows / 5.4),
    gw = tw * 2 + 8,
    gh = th * 5 + 9,
    x0 = x + (w - across * gw) / 2 + 4,
    foot = y + h - 4
  for (let g = 0; g < tens; g++) {
    const col = g % across,
      row = Math.floor(g / across),
      count = Math.min(10, most - g * 10),
      gx = x0 + col * gw,
      gy = foot - row * gh
    if (Math.min(count, shown - g * 10) > 0 && !row) shade2(c, gx + tw, gy + 2, tw * 1.15)
    for (let i = 0; i < count; i++) {
      const k = Math.max(0, Math.min(1, shown - g * 10 - i))
      if (!k) continue
      c.save()
      c.globalAlpha *= k
      shape(
        c,
        box(
          gx + (i % 2) * (tw + 1),
          gy - (Math.floor(i / 2) + 1) * th - (1 - k) * 26,
          tw,
          th - 1,
          Math.min(3, th * 0.25),
        ),
        i % 4 === 1 || i % 4 === 2 ? COLOR.tile[1] : COLOR.tile[0],
        COLOR.tile[2],
        Math.min(2.4, th * 0.2),
      )
      c.restore()
    }
  }
}
const shade2 = (c, x, y, a) => shape(c, oval(x, y, a, a * 0.16), 'rgba(90,45,25,.24)')
