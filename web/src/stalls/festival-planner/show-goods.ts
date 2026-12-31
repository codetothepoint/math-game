// A result with lemonade, hay or prize money (specs/stalls/w04-festival-planner.md FV-18): it goes in one after another, each as high as it
// is much, up to a line that says how much all of it is.
import { box, oval, path, word } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { at as put, critter, handAt } from './critter.ts'
import { goodOf } from './goods.ts'
import { SIZE } from './pictures.ts'
import type { Plan } from './plan.ts'
import type { Layers } from './show-stage.ts'
import { tick } from './sum.ts'
import { nameRows, strongOf, tag } from './ticket.ts'
import { beat, part, smooth, type Script } from './timing.ts'
import { inBig, inSmall } from './amount.ts'
import { offOf } from './words.ts'
import { TAP, wheel } from './boards.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
const EDGE = '#4a2318'

/** What is in the middle: a tank, a cart's bed or a coin tube, from its floor up to where it is full. */
export interface Vessel {
  readonly x: number
  readonly w: number
  readonly floor: number
  /** How high it is to the line, and units to one of the smaller unit. */
  readonly high: number
  readonly z: number
}
export function vesselOf(s: Script, r: Rect, dp: number): Vessel {
  const [cap, sum] = [s.j.boards[0]?.cap ?? 1, s.v.sums[0] ?? 0]
  const w = Math.min(r.w * 0.36, 190 * dp)
  const foot = (s.j.kind === 'cart' ? 40 : 16) * dp
  const floor = r.y + r.h - foot
  const most = r.h - foot - 32 * dp
  const z = Math.min((most * 0.88) / cap, most / Math.max(cap, sum))
  return { x: r.x + side(s, dp), w, floor, high: cap * z, z }
}
/** What a mark says: "2 liters", "$10". */
const named = (s: Script, m: number): string =>
  s.j.unit === 'cent' ? inSmall('cent', m) : inBig(s.j.unit, m)
/** Room for the marks at the left of it. */
const side = (s: Script, dp: number): number =>
  widthOf(named(s, s.j.boards[0]?.cap ?? 0), 14.5 * dp, 700) + 34 * dp
/** Lemonade, hay or coins from one height to another. */
function slab(
  s: Script,
  i: number | null,
  v: Vessel,
  y: number,
  h: number,
  top: boolean,
  dp: number,
  t: number,
): string {
  const { kind, tickets } = s.j
  const many = i === null ? 0 : (tickets[i]?.n ?? 0)
  const { x, w } = v
  let art: string
  if (kind === 'tank') {
    const wave = top ? Math.sin(t * 9) * 2 * dp : 0
    art =
      path(
        `M${n(x)} ${n(y)}${top ? `Q${n(x + w * 0.25)} ${n(y - wave)} ${n(x + w / 2)} ${n(y)}T${n(x + w)} ${n(y)}` : `H${n(x + w)}`}V${n(y + h)}H${n(x)}Z`,
        { fill: ['#ffe36e', '#ffd84a'][(s.turns.findIndex((q) => q.i === i) + 2) % 2] ?? '', w: 0 },
      ) +
      path(
        `M${n(x)} ${n(y)}${top ? `Q${n(x + w * 0.25)} ${n(y - wave)} ${n(x + w / 2)} ${n(y)}T${n(x + w)} ${n(y)}` : `H${n(x + w)}`}`,
        {
          ink: '#c99a12',
          w: 2.4 * dp,
          more: top ? '' : `stroke-dasharray="${n(7 * dp)} ${n(6 * dp)}"`,
        },
      )
  } else if (kind === 'cart') {
    let straw = ''
    for (let a = 0; a < 12; a++)
      straw += `M${n(x + ((a * 41) % 92) * 0.01 * w + 4 * dp)} ${n(y + 5 * dp + ((a * 29) % 100) * 0.01 * Math.max(0, h - 9 * dp))}l${n(9 * dp)} ${n((a % 2 ? 2 : -2) * dp)}`
    art =
      box(x + 2 * dp, y + 1 * dp, w - 4 * dp, h - 1 * dp, Math.min(7 * dp, h / 3), {
        fill: '#f3c64c',
        ink: EDGE,
        w: 2.6 * dp,
      }) +
      path(straw, { ink: '#d9a22c', w: 2.4 * dp }) +
      [0.2, 0.8]
        .map((k) =>
          path(`M${n(x + w * k)} ${n(y + 2 * dp)}V${n(y + h - 2 * dp)}`, {
            ink: strongOf(i),
            w: 4 * dp,
          }),
        )
        .join('')
  } else {
    // A pile of coins, a dollar each, and what is left of one.
    const each = v.z * 100
    art = ''
    for (let c = 0; c < h - 0.5; c += each) {
      const high = Math.min(each, h - c)
      art += box(x + 3 * dp, y + h - c - high, w - 6 * dp, high, high / 2.4, {
        fill: '#ffd55c',
        ink: '#a8720f',
        w: 1.8 * dp,
      })
    }
    art += box(x + 1 * dp, y, w - 2 * dp, h, 4 * dp, { ink: EDGE, w: 2.6 * dp })
  }
  if (h < 15 * dp) return art
  const label = inSmall(s.j.unit, many)
  return (
    art +
    tag(
      x + w / 2,
      y + h / 2,
      Math.min(17 * dp, Math.max(14 * dp, h * 0.5)),
      label,
      h < 23 * dp
        ? { fill: 'rgba(255,253,244,.85)', edge: 'rgba(255,253,244,.85)' }
        : { fill: '#fffdf4', edge: EDGE },
    )
  )
}
function frame(
  s: Script,
  v: Vessel,
  dp: number,
  t: number,
): readonly [behind: string, before: string] {
  const { kind, unit, boards } = s.j
  const cap = boards[0]?.cap ?? 0
  const { x, w, floor, high } = v
  const top = floor - high
  const line =
    path(`M${n(x - 14 * dp)} ${n(top)}H${n(x + w + 14 * dp)}`, { ink: '#fff', w: 7 * dp }) +
    path(`M${n(x - 14 * dp)} ${n(top)}H${n(x + w + 14 * dp)}`, {
      ink: s.v.right && s.joy && t > s.joy.at ? '#2f9e44' : '#c22f1c',
      w: 3.6 * dp,
    })
  const name = named(s, cap)
  // Marks up its side, one for each of the bigger unit.
  const per = unit === 'cent' ? 500 : 1000
  let marks = ''
  for (let m = per; m < cap; m += per)
    marks +=
      path(`M${n(x - 9 * dp)} ${n(floor - m * v.z)}h${n(12 * dp)}`, { ink: EDGE, w: 3 * dp }) +
      `<text x="${n(x - 13 * dp)}" y="${n(floor - m * v.z + 5 * dp)}" font-size="${n(14 * dp)}" text-anchor="end" fill="#33203a">${named(s, m)}</text>`
  const goal = tag(x - 20 * dp - widthOf(name, 14.5 * dp, 700) / 2, top, 14.5 * dp, name, {
    fill: '#ffe493',
    edge: '#a8720f',
  })
  if (kind === 'tank')
    return [
      box(x - 9 * dp, floor + 2 * dp, w + 18 * dp, 12 * dp, 5 * dp, {
        fill: '#7b8a99',
        ink: EDGE,
        w: 2.6 * dp,
      }) + box(x, top - 4 * dp, w, high + 6 * dp, 4 * dp, { fill: '#e2f6fd', w: 0 }),
      path(
        `M${n(x)} ${n(top - 4 * dp)}V${n(floor - 6 * dp)}q0 ${n(8 * dp)} ${n(8 * dp)} ${n(8 * dp)}H${n(x + w - 8 * dp)}q${n(8 * dp)} 0 ${n(8 * dp)} ${n(-8 * dp)}V${n(top - 4 * dp)}`,
        { ink: '#3f6f8a', w: 5 * dp },
      ) +
        path(`M${n(x + 11 * dp)} ${n(top + 14 * dp)}V${n(floor - 16 * dp)}`, {
          ink: 'rgba(255,255,255,.8)',
          w: 5 * dp,
        }) +
        // Its tap, as before.
        put(x + w + 2 * dp, floor - 18 * dp, TAP, 0.9 * dp) +
        marks +
        line +
        goal,
    ]
  if (kind === 'cart')
    return [
      '',
      box(x - 12 * dp, floor - 1 * dp, w + 24 * dp, 14 * dp, 5 * dp, {
        fill: '#d8975a',
        ink: EDGE,
        w: 3 * dp,
      }) +
        path(`M${n(x - 12 * dp)} ${n(floor + 6 * dp)}h${n(-16 * dp)}`, { w: 8 * dp }) +
        path(`M${n(x - 12 * dp)} ${n(floor + 6 * dp)}h${n(-16 * dp)}`, {
          ink: '#d8975a',
          w: 3 * dp,
        }) +
        [0.2, 0.8].map((k) => wheel(x + w * k, floor + 20 * dp, 17 * dp, dp)).join('') +
        path(
          `M${n(x - 5 * dp)} ${n(top - 8 * dp)}V${n(floor)}M${n(x + w + 5 * dp)} ${n(top - 8 * dp)}V${n(floor)}`,
          { ink: EDGE, w: 7 * dp },
        ) +
        path(
          `M${n(x - 5 * dp)} ${n(top - 8 * dp)}V${n(floor)}M${n(x + w + 5 * dp)} ${n(top - 8 * dp)}V${n(floor)}`,
          { ink: '#e8b277', w: 2.6 * dp },
        ) +
        marks +
        line +
        goal,
    ]
  return [
    box(x - 6 * dp, floor + 1 * dp, w + 12 * dp, 13 * dp, 5 * dp, {
      fill: '#8d63c9',
      ink: EDGE,
      w: 2.8 * dp,
    }),
    path(
      `M${n(x - 3 * dp)} ${n(top - 6 * dp)}V${n(floor)}M${n(x + w + 3 * dp)} ${n(top - 6 * dp)}V${n(floor)}`,
      { ink: EDGE, w: 6 * dp },
    ) +
      path(
        `M${n(x - 3 * dp)} ${n(top - 6 * dp)}V${n(floor)}M${n(x + w + 3 * dp)} ${n(top - 6 * dp)}V${n(floor)}`,
        { ink: '#c9b3ea', w: 2.4 * dp },
      ) +
      marks +
      line +
      goal,
  ]
}
/** Whoever it was for, and how they take it. */
function guest(
  kind: Script['j']['kind'],
  how: 'wait' | 'just' | 'gap' | 'over',
  t: number,
  go: number,
): string {
  const s = Math.sin(t * 9) * go
  if (kind === 'tank') {
    const { x, y } = handAt(-1, 74)
    const glass =
      path(`M${n(x - 9)} ${n(y - 16)}h18l-3 22h-12Z`, {
        fill: how === 'just' ? '#ffe36e' : '#e2f6fd',
        w: 3,
      }) + path(`M${n(x + 2)} ${n(y - 10)}l6 -20`, { ink: '#e4483a', w: 4 })
    return (
      critter('donkey', {
        mood: how === 'just' ? 'glad' : how === 'gap' ? 'sad' : how === 'over' ? 'wide' : 'calm',
        arms: [74 + (how === 'just' ? 20 + s * 10 : 0), how === 'over' ? 130 + s * 20 : 30],
        shirt: '#3f8f5a',
        open: how === 'over' ? 0.6 : 0,
      }) + (how === 'just' ? put(0, -4 + s * 3, glass) : glass)
    )
  }
  if (kind === 'cart')
    return (
      critter('goat', {
        mood: how === 'just' ? 'glad' : how === 'gap' ? 'sad' : how === 'over' ? 'wide' : 'calm',
        arms:
          how === 'just' ? [150 + s * 14, 150 - s * 14] : how === 'over' ? [128, 128] : [26, 26],
        open: how === 'over' ? 0.7 : 0,
        shirt: '#4b8fdc',
      }) + (how === 'just' ? path('M8 -66q14 6 24 0', { ink: '#d9a22c', w: 5 }) : '')
    )
  // An open purse, with whatever is left in it.
  const { x, y } = handAt(-1, 62)
  const purse =
    path(
      `M${n(x - 17)} ${n(y - 4)}Q${n(x - 24)} ${n(y + 24)} ${n(x)} ${n(y + 24)}T${n(x + 17)} ${n(y - 4)}Z`,
      { fill: '#a9713e', w: 3.4 },
    ) + oval(x, y - 4, 17, 5, { fill: how === 'gap' ? '#fbc231' : '#4a2f18', w: 3 })
  const moth =
    how === 'over'
      ? put(
          x + 2 + s * 6,
          y - 26 - Math.abs(s) * 6,
          path('M0 0Q-13 -13 -14 -2Q-12 7 0 2Q12 7 14 -2Q13 -13 0 0Z', {
            fill: '#d9d2e4',
            w: 2.6,
          }) + path('M0 -3V5', { w: 4 }),
        )
      : ''
  return (
    critter('pig', {
      mood: how === 'just' ? 'glad' : how === 'gap' ? 'calm' : how === 'over' ? 'sad' : 'calm',
      arms: [62, how === 'just' ? 140 + s * 20 : 28],
      shirt: '#e8628f',
    }) +
    purse +
    moth
  )
}

export function goodsShow(s: Script, p: Plan, r: Rect, t: number, to: Layers): void {
  const { dp } = p
  const v = vesselOf(s, r, dp)
  const seen = part(t, s.go)
  const [cap, sum] = [s.j.boards[0]?.cap ?? 0, s.v.sums[0] ?? 0]
  const e = s.ends[0]
  const k0 = e ? part(t, e) : 0
  const over = t >= s.why.at + s.why.for
  const end = s.v.ends[0] ?? 'just'
  // A cart that carries too much goes down at the back.
  const tip = s.j.kind === 'cart' && end === 'over' ? smooth(Math.min(1, k0 * 2.4)) * 5 : 0
  const [behind, before] = frame(s, v, dp, t)
  to.back.put('behind', 0, 0, behind, 1, 0, seen)
  // The things stand at the right of it, in two rows, and each comes over when its turn is.
  const x0 = v.x + v.w + 30 * dp
  const room = r.x + r.w - x0
  const cols = room > 235 * dp ? 3 : room > 130 * dp ? 2 : 1
  const cell = Math.min(78 * dp, room / cols)
  const many = Math.ceil(s.turns.length / cols)
  // Whoever it is for stands under them.
  // On the smallest phones there is room for the things alone, without their names or whoever it is for (FV-06).
  const { snug } = p
  const each = Math.min(92 * dp, (r.h - (snug ? 4 : 84) * dp) / many)
  const k = Math.min((cell * 0.92) / SIZE.w, (each - (snug ? 5 : 22) * dp) / 104, 0.66 * dp)
  const pour = (q: Script['turns'][number]): number =>
    part(t, { at: q.at + q.for * 0.35, for: q.for * 0.5 })
  let filled = 0
  let slabs = ''
  s.turns.forEach((q, i) => {
    const f = q.i === null ? null : p.faces[q.i]
    if (!f) return
    const u = pour(q)
    const y1 = v.floor - q.from * v.z
    const h = q.n * v.z
    const next = s.turns[i + 1]
    const top = u > 0 && (!next || pour(next) <= 0)
    if (s.j.kind === 'tank') {
      if (u > 0)
        slabs += slab(s, q.i, v, y1 - h * smooth(u), h * smooth(u), top, dp, over ? 0 : beat(t))
    } else if (u > 0)
      slabs += slab(s, q.i, v, y1 - h - (1 - Math.min(1, u * 1.5) ** 2) * 60 * dp, h, false, dp, 0)
    filled = Math.max(filled, u > 0 ? q.from + q.n : 0)
    const hx = x0 + ((i % cols) + 0.5) * cell
    const hy = r.y + each - (snug ? 1 : 15) * dp + Math.floor(i / cols) * each
    const far = Math.sin(part(t, q) * Math.PI)
    const lift = smooth(Math.min(1, far * 1.6))
    const tx = v.x + v.w * 0.66
    const ty = Math.max(r.y + 60 * dp, v.floor - v.high - 24 * dp)
    const gone = s.j.kind === 'cart' && u > 0
    if (!gone)
      to.front.put(
        `good${String(q.i)}`,
        hx + (tx - hx) * lift,
        hy + (ty - hy) * lift,
        goodOf(f.who, s.j.kind !== 'tank' || u < 0.5),
        k,
        s.j.kind === 'tank' ? -58 * lift : 0,
        seen,
      )
    const its = nameRows(f.name, cell - 6 * dp, 14 * dp)
    if (!snug)
      to.back.put(
        `name${String(q.i)}`,
        0,
        0,
        its.map((r1, m) => word(hx, hy + (16 + m * 15) * dp, 14 * dp, r1, '#23401c')).join(''),
        1,
        0,
        gone ? 0 : seen,
      )
    if (s.j.kind === 'tank' && u > 0 && u < 1)
      to.mid.put(
        'stream',
        0,
        0,
        path(
          `M${n(tx - 30 * dp)} ${n(ty - 12 * dp)}Q${n(tx - 42 * dp)} ${n(ty)} ${n(tx - 42 * dp)} ${n(y1 - h * smooth(u))}`,
          { ink: '#ffd84a', w: 9 * dp },
        ),
        1,
      )
    if (s.j.kind === 'prize' && u >= 1 && (end !== 'over' || !q.last || k0 <= 0))
      to.front.put(`paid${String(q.i)}`, hx + cell * 0.32, hy - 52 * dp, tick(0, 0, 10 * dp), 1)
  })
  const [cx, cy] = [v.x + v.w * 0.8, v.floor + 20 * dp]
  const lean = tip ? `<g transform="rotate(${n(tip)} ${n(cx)} ${n(cy)})">` : '<g>'
  to.mid.put('slabs', 0, 0, `${lean}${slabs}</g>`, 1, 0, seen)
  // What is missing, or too much.
  const off = sum - cap
  let mark = ''
  if (off !== 0 && k0 > 0) {
    const [a, b] = [v.floor - Math.max(sum, cap) * v.z, v.floor - Math.min(sum, cap) * v.z]
    mark =
      off < 0
        ? box(v.x + 4 * dp, a + 3 * dp, v.w - 8 * dp, b - a - 5 * dp, 5 * dp, {
            fill: 'rgba(255,255,255,.35)',
            ink: '#c22f1c',
            w: 2.8 * dp,
            more: `stroke-dasharray="${n(8 * dp)} ${n(7 * dp)}"`,
          })
        : box(v.x - 1 * dp, a, v.w + 2 * dp, b - a, 5 * dp, {
            fill: 'rgba(214,52,32,.28)',
            ink: '#c22f1c',
            w: 3 * dp,
          })
    mark += path(
      `M${n(v.x + v.w + 9 * dp)} ${n(a + 1.5 * dp)}h${n(6 * dp)}V${n(b - 1.5 * dp)}h${n(-6 * dp)}`,
      { ink: '#c22f1c', w: 3.4 * dp },
    )
  }
  to.front.put('before', 0, 0, `${lean}${before}${mark}</g>`, 1, 0, seen)
  if (off !== 0 && k0 > 0) {
    const text = offOf(s.j, off)
    const deep = Math.abs(off) * v.z
    // In what is missing, or over the top of all.
    const y =
      off < 0 && deep > 27 * dp
        ? v.floor - ((sum + cap) / 2) * v.z
        : v.floor - Math.max(sum, cap) * v.z - 14 * dp
    to.front.put(
      'off',
      v.x + v.w / 2,
      y,
      tag(0, 0, 15.5 * dp, text, { fill: '#ffe3dc', ink: '#a32312', edge: '#c22f1c' }),
      1,
      0,
      Math.min(1, k0 * 4),
    )
  }
  const how = k0 > 0 ? end : 'wait'
  const gh = Math.min(1.1 * dp, (r.h - many * each - 18 * dp) / 136)
  if (!snug)
    to.back.put(
      'guest',
      x0 + room * 0.5,
      r.y + r.h - 4 * dp,
      guest(s.j.kind, how, over ? 0 : beat(t), over || k0 <= 0 ? 0 : 1),
      Math.max(0.42 * dp, gh),
      0,
      seen,
    )
  if (s.j.kind === 'tank' && end === 'over' && k0 > 0) {
    const w = smooth(Math.min(1, k0 * 1.5))
    to.mid.put(
      'spill',
      0,
      0,
      path(
        `M${n(v.x - 3 * dp)} ${n(v.floor - v.high)}q${n(-10 * dp)} ${n(10 * dp)} ${n(-8 * dp)} ${n(v.high * w)}M${n(v.x + v.w + 3 * dp)} ${n(v.floor - v.high)}q${n(10 * dp)} ${n(10 * dp)} ${n(8 * dp)} ${n(v.high * w)}`,
        { ink: '#ffd84a', w: 9 * dp },
      ) +
        oval(v.x + v.w / 2, v.floor + 14 * dp, (v.w * 0.5 + 26 * dp) * w, 7 * dp, {
          fill: '#ffe36e',
          ink: '#c99a12',
          w: 2.6 * dp,
        }),
      1,
    )
  }
}
