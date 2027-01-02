// The park by the sea that Skate Ramp is in (specs/stalls/w04-skate-ramp.md SK-01, SK-24, SH-32): the sky and the sea, the ground, the
// hay, and what is landed on, as SVG text.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import type { Layout, Rect } from '../shop/kind.ts'
import { at, fitted, n, text, wide } from '../rope-and-tailor/ink.ts'
import { base, boardHigh, clamp, foot, middle, right, type Plan } from './plan.ts'
import { LABELS } from './words.ts'

const groundOf = (l: Layout): number => {
  const { rack, small, u } = base(l.view, l.shape)
  return rack.y - (small ? 9 : 13) * Math.max(1, u)
}
const cloud = (x: number, y: number, k: number): string =>
  at(
    x,
    y,
    path('M-46 12Q-62 -6 -36 -13Q-30 -36 -4 -28Q12 -42 30 -22Q58 -22 50 12Z', {
      fill: '#f7fcff',
      w: 0,
    }),
    k,
  )
export function room(l: Layout): string {
  const { view: v, shape } = l
  const [W, H] = [v.right - v.left, v.bottom - v.top]
  const ground = groundOf(l) - v.top
  const high = ground - v.safe.top
  const sea = ground - clamp(high * 0.24, 44, 120)
  const u = clamp(Math.min(W, H * 1.4) / 640, 0.75, 1.5)
  // The sea has its light in short strokes, and two sails.
  let waves = ''
  for (let i = 0; i < 20; i++) {
    const x = ((i * 173) % 100) * (W / 100)
    const y = sea + 8 + ((i * 41) % 90) * ((ground - sea - 34 * u) / 90)
    waves += `M${n(x)} ${n(y)}h${n((14 + (i % 3) * 8) * u)}`
  }
  const sail = (x: number, k: number, c: string): string =>
    at(
      x,
      sea + 5 * k,
      path('M-20 0H22L14 10H-12Z', { fill: '#fffdf4', ink: '#4d6b80', w: 3 }) +
        path('M0 -2V-44L24 -8Z', { fill: c, ink: '#4d6b80', w: 3 }) +
        path('M-3 -8V-34L-17 -8Z', { fill: '#fffdf4', ink: '#4d6b80', w: 3 }),
      k,
    )
  // Short sea grass along the edge of the slab.
  let tufts = ''
  for (let x = 8; x < W; x += 19) {
    const h = 9 + ((x * 7) % 11)
    tufts += `M${n(x)} ${n(ground)}q${n(-3)} ${n(-h * 0.6)} ${n(-7)} ${n(-h)}M${n(x + 3)} ${n(ground)}q1 ${n(-h * 0.7)} 0 ${n(-h * 1.2)}M${n(x + 6)} ${n(ground)}q3 ${n(-h * 0.5)} 7 ${n(-h * 0.9)}`
  }
  let joints = ''
  for (let i = -2; i < 12; i++) {
    const x = (i * W) / (shape === 'tall' ? 5 : 9)
    joints += `M${n(x + 26)} ${n(ground + 2)}L${n(x - 30)} ${n(H + 10)}`
  }
  return at(
    v.left,
    v.top,
    box(-10, -10, W + 20, ground + 20, 0, { fill: '#bfe6f8', w: 0 }) +
      box(-10, sea - high * 0.34, W + 20, high * 0.34 + 10, 0, { fill: '#d6f0fa', w: 0 }) +
      cloud(W * 0.16, v.safe.top + high * 0.3 + 40, 0.9 * u) +
      cloud(W * 0.52, v.safe.top + high * 0.12 + 30, 0.72 * u) +
      cloud(W * 0.9, v.safe.top + high * 0.34 + 20, 0.8 * u) +
      box(-10, sea, W + 20, ground - sea + 10, 0, { fill: '#63b6da', w: 0 }) +
      path(`M-10 ${n(sea)}H${n(W + 10)}`, { ink: '#3c8fb5', w: 3 }) +
      path(waves, { ink: '#a9dcf0', w: 3 }) +
      sail(
        W * { tall: 0.72, square: 0.575, wide: H > 600 ? 0.46 : 0.655 }[shape],
        0.5 * u,
        '#f0785a',
      ) +
      path(
        `M-10 ${n(ground + 4)}V${n(ground - 20 * u)}Q${n(W * 0.2)} ${n(ground - 34 * u)} ${n(W * 0.42)} ${n(ground - 18 * u)}T${n(W * 0.78)} ${n(ground - 20 * u)}T${n(W + 10)} ${n(ground - 26 * u)}V${n(ground + 4)}Z`,
        { fill: '#8fcf74', w: 0 },
      ) +
      path(tufts, { ink: '#5fa548', w: 2.6 }) +
      box(-10, ground, W + 20, H - ground + 20, 0, { fill: '#d9d6cf', ink: '#6f6a72', w: 4 }) +
      path(joints, { ink: '#c3bfb7', w: 3 }) +
      path(`M-10 ${n(ground + 5)}H${n(W + 10)}`, { ink: '#f1efe9', w: 4 }),
  )
}

/** SK-01: bales, two high. */
export function hay(r: Rect, shake = 0): string {
  const rows = 2
  const h = r.h / rows
  const many = Math.max(1, Math.round(r.w / (h * 1.5)))
  let s = ''
  for (let j = 0; j < rows; j++) {
    const w = r.w / many
    for (let i = 0; i < many; i++) {
      const x = r.x + i * w + Math.sin(shake * 30 + i + j * 2) * (shake > 0 && shake < 1 ? 3 : 0)
      const y = r.y + j * h
      let straws = ''
      for (let q = 0; q < 7; q++) {
        const sx = x + w * (0.12 + ((q * 37 + i * 13 + j * 7) % 74) / 100)
        const sy = y + h * (0.18 + ((q * 53 + i * 29) % 62) / 100)
        straws += `M${n(sx)} ${n(sy)}l${n(w * 0.11)} ${n(((q % 3) - 1) * h * 0.1)}`
      }
      s +=
        box(x + 1, y, w - 2, h, Math.min(9, h * 0.2), { fill: '#f7d65f', ink: '#94681a', w: 3.6 }) +
        path(straws, { ink: '#cf9f33', w: 2.6 }) +
        path(
          `M${n(x + w * 0.3)} ${n(y + 2)}v${n(h - 4)}M${n(x + w * 0.7)} ${n(y + 2)}v${n(h - 4)}`,
          {
            ink: '#b8622b',
            w: 3.4,
          },
        )
    }
  }
  let tufts = ''
  for (let i = 0; i < Math.round(r.w / 15); i++) {
    const x = r.x + 7 + i * 15
    tufts += `M${n(x)} ${n(r.y + 1)}l${n((i % 2 ? 1 : -1) * 5)} -8M${n(x + 5)} ${n(r.y + 1)}l${n((i % 3) - 1)} -10`
  }
  return path(tufts, { ink: '#d9aa3c', w: 3 }) + s
}

/** The board that says where to land, with an arrow up: in one row, in two with the arrow beside them, or in three. */
function sign(x: number, y: number, w: number, h: number): string {
  const [one, two] = LABELS.land.split(' ') as [string, string]
  const row = h < 28 || w > h * 2.5
  const slim = !row && w < 62 && h > 42
  const s = row ? Math.min(h * 0.3, w * 0.1) : slim ? h * 0.11 : Math.min(h * 0.25, w * 0.13)
  const size = row
    ? fitted(LABELS.land, h * 0.62, w - 13 - 1.6 * s, 9)
    : slim
      ? Math.min(18, h * 0.26, (w - 12.5) / 2.25)
      : Math.min(22, h * 0.34, (w - 14 - 1.7 * s) / 2.25)
  const words = wide(row ? LABELS.land : one, size)
  // The words and the arrow together are in the middle.
  const from = x + (w - words - (slim ? 0 : 6 + 1.6 * s)) / 2
  const mid = from + words / 2
  const [ax, ay] = slim ? [mid, y + h * 0.2] : [from + words + 6 + s * 0.8, y + h / 2]
  const rows = slim ? [0.49, 0.77] : [0.31, 0.69]
  return (
    box(x, y, w, h, 8, { fill: '#2f9e44', ink: '#14501f', w: 3.4 }) +
    (row
      ? text(mid, ay, size, LABELS.land, '#fff')
      : [one, two].map((t, i) => text(mid, y + h * (rows[i] ?? 0), size, t, '#fff')).join('')) +
    path(
      `M${n(ax)} ${n(ay - s)}L${n(ax + s * 0.8)} ${n(ay)}H${n(ax + s * 0.32)}V${n(ay + s)}H${n(ax - s * 0.32)}V${n(ay)}H${n(ax - s * 0.8)}Z`,
      { fill: '#fff', w: 0 },
    )
  )
}
/** The landing mat along the top of a roof, in plain stripes. */
const mat = (x: number, y: number, w: number): string => {
  const many = Math.max(3, Math.round(w / 15) | 1)
  const each = (w - 3) / many
  let stripes = ''
  for (let i = 1; i < many; i += 2)
    stripes += box(x + 1.5 + i * each, y + 1.4, each, 7.2, 0, { fill: '#e9ffe9', w: 0 })
  return (
    box(x, y, w, 10, 4, { fill: '#57c46b', w: 0 }) +
    stripes +
    box(x, y, w, 10, 4, { ink: '#14501f', w: 3 })
  )
}
const windows = (x: number, y: number, w: number, h: number, many: number, ink: string): string =>
  Array.from({ length: many }, (_, i) => {
    const each = w / many
    const q = x + i * each + each * 0.08
    return (
      box(q, y, each * 0.84, h, 5, { fill: '#cdeefa', ink, w: 3.2 }) +
      path(`M${n(q + each * 0.16)} ${n(y + h * 0.72)}L${n(q + each * 0.4)} ${n(y + h * 0.2)}`, {
        ink: '#fff',
        w: 3.4,
      })
    )
  }).join('')

export const PLACES = ['bar', 'bus', 'shed'] as const
export type Spot = (typeof PLACES)[number]
/** SK-01: what there is behind the hay. All of them are as high, and all of each is in the window. */
export function building(which: Spot, r: Rect, deck = 12): string {
  const { x, y, h } = r
  // The roof stands out a little over the wall at both ends.
  const w = r.w - 6
  const seen = w
  const edge = x + w
  const inner = { x: x + seen * 0.14, w: seen * 0.8 }
  const signH = clamp(h * 0.3, 26, 62)
  const tall = seen < 110
  const signW = tall ? seen - 9 : Math.min(inner.w, signH < 42 ? 190 : 150, seen > 120 ? 190 : 120)
  const sx = tall ? x + 7 : inner.x + (inner.w - signW) / 2
  const top = y + deck + h * 0.06
  const most = !tall ? signH : signW < 62 ? clamp(h * 0.62, 44, 70) : clamp(h * 0.42, 44, 64)
  const high = Math.min(most, foot(r) - top - 6)
  const plate = sign(sx, top, signW, high)
  // Where the sign takes all of the wall there is nothing under it.
  const under = top + high + h * 0.08
  const bare = foot(r) - under < 14
  const low = foot(r)
  let s: string
  if (which === 'bar') {
    let bricks = ''
    for (let j = 0; j < 7; j++) {
      const by = y + deck + ((h - deck) * (j + 1)) / 8
      bricks += `M${n(x)} ${n(by)}h${n(w)}`
    }
    s =
      box(x, y + 6, w, h - 6, 4, { fill: '#ef9880', ink: '#7c2d1a', w: 4 }) +
      path(bricks, { ink: '#d97c63', w: 2.6 })
    const [ax, aw, ah] = [inner.x, inner.w, clamp(h * 0.17, 14, 34)]
    // The hatch is under an awning and over a counter, and where the sign leaves it no room there is none of the three.
    const hatch = low - under - ah * 0.6 - h * 0.1
    if (!bare && hatch > 6) {
      const stripes = Math.max(4, Math.round(aw / 20))
      s +=
        box(ax + 6, under + ah * 0.6, aw - 12, hatch, 3, {
          fill: '#5a2c1c',
          ink: '#7c2d1a',
          w: 3.4,
        }) + box(ax, low - h * 0.14, aw, h * 0.07, 3, { fill: '#fff6e0', ink: '#7c2d1a', w: 3 })
      for (let i = 0; i < stripes; i++) {
        const q = aw / stripes
        s += path(
          `M${n(ax + i * q)} ${n(under)}h${n(q)}v${n(ah * 0.7)}q${n(-q / 2)} ${n(ah * 0.6)} ${n(-q)} 0Z`,
          { fill: i % 2 ? '#fffdf4' : '#4fa9d0', ink: '#1f566f', w: 2.8 },
        )
      }
    }
  } else if (which === 'bus') {
    const wheel = (wx: number): string =>
      oval(wx, low - h * 0.11, h * 0.15, h * 0.15, { fill: '#3b3742', w: 3.6 }) +
      oval(wx, low - h * 0.11, h * 0.065, h * 0.065, { fill: '#dfe6ec', w: 2.8 })
    s =
      box(x + 3, y + 5, w, h * 0.87, 12, { fill: '#fbc231', ink: '#7a4b04', w: 4.2 }) +
      box(x + 5, low - h * 0.3, w - 4, h * 0.09, 0, { fill: '#fff6e0', w: 0 }) +
      path(
        `M${n(x + 4)} ${n(low - h * 0.3)}h${n(w - 2)}M${n(x + 4)} ${n(low - h * 0.21)}h${n(w - 2)}`,
        {
          ink: '#c98706',
          w: 2.6,
        },
      ) +
      (bare
        ? ''
        : windows(
            inner.x - seen * 0.06,
            under,
            inner.w + seen * 0.1,
            Math.max(12, low - h * 0.34 - under),
            tall ? 2 : 4,
            '#7a4b04',
          )) +
      wheel(inner.x + seen * 0.1) +
      wheel(edge - seen * 0.16)
  } else {
    let boards = ''
    for (let q = x + 20; q < x + w; q += 20) boards += `M${n(q)} ${n(y + deck)}V${n(low)}`
    const cr = clamp((low - under) * 0.36, 9, 30)
    const [cx, cy] = [inner.x + inner.w * (tall ? 0.5 : 0.28), (under + low) / 2 - 2]
    s =
      box(x, y + 6, w, h - 6, 4, { fill: '#5fb9b0', ink: '#14514b', w: 4 }) +
      path(boards, { ink: '#479d95', w: 2.8 }) +
      (bare
        ? ''
        : oval(cx, cy, cr, cr, { ink: INK, w: cr * 0.62 + 5 }) +
          oval(cx, cy, cr, cr, { ink: '#fffdf4', w: cr * 0.62 }) +
          `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(cr)}" ry="${n(cr)}" fill="none" stroke="#e4573d" stroke-width="${n(cr * 0.62)}" stroke-dasharray="${n(cr * 0.785)} ${n(cr * 0.785)}"/>`) +
      (tall || bare
        ? ''
        : box(inner.x + inner.w * 0.56, under, inner.w * 0.36, low - under, 4, {
            fill: '#3a8f87',
            ink: '#14514b',
            w: 3.6,
          }) +
          path(
            `M${n(inner.x + inner.w * 0.56)} ${n(low)}L${n(inner.x + inner.w * 0.92)} ${n(under)}`,
            { ink: '#14514b', w: 3.2 },
          ))
  }
  return (
    s +
    box(x - 9, y + 4, r.w + 9, deck, 4, { fill: '#8795a5', ink: '#333b46', w: 3.8 }) +
    mat(x - 4, y, r.w) +
    plate
  )
}
/** SK-24: a deck on posts, over the hay. */
export function deck(r: Rect, hay: Rect, size = 1): string {
  // Its posts are right outside the hay.
  const post0 = Math.max(r.x + 8, hay.x - 9)
  const thick = boardHigh(r)
  const post = (x: number): string =>
    box(x - 5, r.y + 12, 10, r.h - 12, 2, { fill: '#b77a41', ink: '#6e3c17', w: 3.4 })
  const [a, b] = [post0, 2 * middle(r) - post0]
  const w = Math.min(r.w * 0.94, 160 * size)
  return (
    path(
      `M${n(a)} ${n(foot(r) - 6)}L${n(b)} ${n(r.y + 20)}M${n(b)} ${n(foot(r) - 6)}L${n(a)} ${n(r.y + 20)}`,
      { ink: '#6e3c17', w: 8 },
    ) +
    path(
      `M${n(a)} ${n(foot(r) - 6)}L${n(b)} ${n(r.y + 20)}M${n(b)} ${n(foot(r) - 6)}L${n(a)} ${n(r.y + 20)}`,
      { ink: '#d19a5c', w: 3 },
    ) +
    post(a) +
    post(b) +
    box(r.x, r.y + 5, r.w, 11, 4, { fill: '#8795a5', ink: '#333b46', w: 3.6 }) +
    mat(r.x + 3, r.y, r.w - 6) +
    sign(middle(r) - w / 2, r.y + 14, w, thick)
  )
}

/** SK-03: the shelf that the wedges lie on. */
export function shelf(p: Plan): string {
  const { rack: r, slots, note, small, u } = p
  const rows = [...new Set(slots.map((s) => s.y))]
  let s =
    box(r.x + 2, r.y + 5, r.w, r.h, 14, { fill: 'rgba(40,30,50,.2)', w: 0 }) +
    box(r.x, r.y, r.w, r.h, 14, { fill: '#e9b876', ink: '#6e3c17', w: 4 }) +
    path(`M${n(r.x + 14)} ${n(r.y + 6)}H${n(right(r) - 14)}`, { ink: '#f8d7a4', w: 4 })
  const beside = note && note.h > note.w * 0.4 ? note : null
  const from = (beside ? right(beside) + 2 : r.x + 6) + 2
  for (const y of rows)
    s += path(`M${n(from)} ${n(y + 2)}H${n(right(r) - 8)}`, { ink: '#a8672f', w: 4.4 })
  if (!note) return s
  if (beside) {
    const size = clamp(17 * u, 15, 22)
    const some = slots.length && p.ramps.length < 2
    const [x, y] = [middle(beside) + 1, beside.y + beside.h / 2]
    s +=
      path(`M${n(right(beside) + 1)} ${n(beside.y + 6)}v${n(beside.h - 12)}`, {
        ink: '#c98b48',
        w: 3,
      }) + text(x, y - (some ? size * 1.05 : 0), size, LABELS.wedges, '#4a2208')
    if (some) {
      const at2 = Math.max(14, size * 0.82)
      s +=
        text(x, y + size * 0.25, at2, 'Not all', '#4a2208') +
        text(x, y + size * 0.25 + at2 * 1.12, at2, 'get used', '#4a2208')
    }
    return s
  }
  const words = p.ramps.length < 2 ? `${LABELS.wedges}. ${LABELS.some}.` : LABELS.wedges
  const size = small ? 14 : clamp(15 * u, 14, 20)
  return s + text(middle(note), note.y + note.h * 0.5, size, words, '#4a2208')
}
