// The graph as it is drawn (specs/stalls/w09-glass-studio.md GL-02 to GL-04, GL-10 to GL-14): the paper with its bands, the plan with
// its dots, and what a run leaves on it.
import type { Point } from '../../town-games/stage.ts'
import { MEANS } from '../shop/hollow.ts'
import type { Rect } from '../shop/kind.ts'
import { box, dot, f, path, put, text, wide } from '../shop/pen.ts'
import { GOLD, INK, PAPER } from '../shop/world-09.ts'
import { curveOf, hoursAlone, namedAt } from './curve.ts'
import {
  clamp,
  coolAt,
  heatName,
  hourName,
  meets,
  numbered,
  offAt,
  PIC,
  round,
  signAt,
  towards,
  type Graph,
} from './graph.ts'
import { glass, reach, SHAPES, type Paint } from './pieces.ts'
import type { Pill } from './pills.ts'
import { ruleArt, ruleWide } from './rule.ts'
import {
  COOL,
  heatAt,
  HOT,
  lastOf,
  spotsOf,
  type Piece,
  type Plan,
  type Round,
  type Spot,
} from './rules.ts'
import { SIGN } from './words.ts'

const RED = '#c0392b'
const GREEN = '#2f7a62'
/** Warm where it is hot, and cool below. */
const TINTS = [
  ['#fbd3bd', '#a23a1e'],
  ['#fbe7c3', '#8a5a0c'],
  ['#d5eaec', '#1f5f72'],
] as const
const tintOf = (r: Round, i: number): readonly [fill: string, ink: string] =>
  r.bands.length === 1
    ? TINTS[1]
    : i === 0
      ? TINTS[0]
      : i === r.bands.length - 1
        ? TINTS[2]
        : TINTS[1]
const M = (ps: readonly Point[]): string =>
  ps.length ? `M${ps.map((p) => `${f(p.x)} ${f(p.y)}`).join('L')}` : ''

/** A shape with round corners, from its corners. */
function rounded(corners: readonly Point[], k: number): string {
  const n = corners.length
  return `${corners
    .map((p, i) => {
      const [a, b] = [corners[(i + n - 1) % n], corners[(i + 1) % n]]
      if (!a || !b) return ''
      const near = (q: Point): Point => {
        const far = Math.hypot(q.x - p.x, q.y - p.y)
        return towards(p, q, Math.min(0.5, k / Math.max(1, far)))
      }
      const [from, to] = [near(a), near(b)]
      return `${i ? 'L' : 'M'}${f(from.x)} ${f(from.y)}Q${f(p.x)} ${f(p.y)} ${f(to.x)} ${f(to.y)}`
    })
    .join('')}z`
}
/** The paper, and the bands on it: each a box, but for what is cut away, and the limits that go up beside the sign there. */
function outlines(g: Graph): readonly [paper: string, bands: string] {
  const { all, plot, notch, edge, floor, top } = g
  const [r, b] = [all.x + all.w, all.y + all.h]
  const [pr, pb] = [plot.x + plot.w, plot.y + plot.h]
  const p = (x: number, y: number): Point => ({ x, y })
  if (!notch)
    return [
      rounded([p(all.x, all.y), p(r, all.y), p(r, b), p(all.x, b)], 14),
      rounded([p(plot.x, plot.y), p(pr, plot.y), p(pr, pb), p(plot.x, pb)], 8),
    ]
  return [
    rounded(
      [
        p(all.x, all.y),
        p(r, all.y),
        p(r, notch.y),
        p(notch.x, notch.y),
        p(notch.x, b),
        p(all.x, b),
      ],
      14,
    ),
    rounded(
      [
        ...[p(plot.x, plot.y), p(edge, plot.y), p(edge, top), p(pr, top)],
        ...[p(pr, floor), p(edge, floor), p(edge, pb), p(plot.x, pb)],
      ],
      8,
    ),
  ]
}
/** A piece so small that it stands in a line of words, its middle at x, y. */
function miniature(p: Piece, paint: Paint, x: number, y: number, w: number, h: number): string {
  const [a, b] = reach(p)
  const k = Math.min(w / (b - a), h / SHAPES[p].high)
  return `<g transform="translate(${f(x - ((a + b) / 2) * k)} ${f(y + (SHAPES[p].high * k) / 2)}) scale(${String(Math.round(k * 1000) / 1000)})">${glass(p, 100, paint, 5)}</g>`
}
export const flame = (x: number, y: number, k: number): string =>
  put(
    x,
    y,
    k,
    path('M0 0C-9 0 -10 -9 -5 -14C-5 -9 -1 -10 -2 -21C6 -17 11 -6 6 -2Q4 0 0 0z', {
      fill: '#f2843a',
      ink: '#8a3a14',
      w: 1.8,
    }) + path('M0 -1C-4 -1 -5 -5 -2 -9C-1 -6 3 -7 3 -3Q2 -1 0 -1z', { fill: '#ffe08a' }),
  )

/** The paper, the bands, the lines and the numbers: what stays as it is through a round. */
export function paper(g: Graph, r: Round, paints: readonly Paint[]): string {
  const { plot, all, size, edge } = g
  const base = g.y(COOL)
  const right = plot.x + plot.w
  const [shape, inner] = outlines(g)
  let s =
    `<path d="${shape}" transform="translate(3 5)" fill="rgba(40,25,50,.24)"/>` +
    path(shape, { fill: PAPER, ink: INK, w: 2.8 }) +
    `<clipPath id="plot"><path d="${inner}"/></clipPath><g clip-path="url(#plot)">`
  // Each band from its upper edge down, the lower ones over the upper.
  const turn = [g.x(r.end) + 5, g.side - 3] as const
  const upTo = (i: number): string =>
    `M${f(plot.x)} ${f(g.y(r.bands[i]?.over ?? COOL))}H${f(Math.min(...turn))}`
  const top = (i: number): string =>
    `${upTo(i)}L${f(Math.max(...turn))} ${f(g.deep[i] ?? base)}H${f(right)}`
  r.bands.forEach((_, i) => {
    const [fill] = tintOf(r, i)
    s +=
      i === 0
        ? box(plot.x, g.top, plot.w, plot.y + plot.h - g.top, 0, { fill })
        : path(`${top(i - 1)}V${f(plot.y + plot.h)}H${f(plot.x)}z`, { fill })
  })
  s += box(plot.x, base, edge - plot.x, plot.y + plot.h - base, 0, { fill: '#cfe6cd' })
  let lines = ''
  for (let t = COOL + 100; t <= HOT; t += 100)
    lines += `M${f(plot.x)} ${f(g.y(t))}H${f(g.x(r.end))}`
  for (let h = 0; h <= r.end; h++) lines += `M${f(g.x(h))} ${f(g.y(HOT))}V${f(base)}`
  s += path(lines, { ink: '#7b5f6a', w: 1.1, more: 'stroke-opacity=".3"' })
  // Where one band ends and the next begins, as far as the graph goes: past that only their colors meet, where their words need it.
  r.bands.slice(0, -1).forEach((_, i) => {
    s += path(upTo(i), {
      ink: tintOf(r, i)[1],
      w: 2,
      more: 'stroke-dasharray="7 5" stroke-opacity=".75"',
    })
  })
  s += path(`M${f(plot.x)} ${f(base)}H${f(edge)}`, { ink: GREEN, w: 2.6 }) + '</g>'
  g.words.forEach(({ lines: it, rect }, i) => {
    const [, fill] = tintOf(r, i)
    let y = rect.y
    let was = y
    for (const l of it) {
      const mid = l.beside ? was : y + l.high / 2
      was = mid
      const x = rect.x + (l.beside ?? 0)
      const piece = l.piece === undefined ? undefined : r.pieces[l.piece]
      const paint = l.piece === undefined ? undefined : paints[l.piece]
      if (piece && paint)
        s +=
          miniature(piece, paint, x + l.size * 0.72, mid, l.size * 1.45, l.size * 1.32) +
          text(x + l.size * PIC, mid, l.size, l.words, { fill, at: 'start' })
      else if (r.pieces.length > 1) s += text(rect.x, mid, l.size, l.words, { fill, at: 'start' })
      else s += text(rect.x + rect.w, mid, l.size, l.words, { fill, at: 'end' })
      y += l.high
    }
  })
  for (let t = COOL; t <= HOT; t += 100)
    s += text(plot.x - 6, g.y(t), size, `${String(t)}°`, { at: 'end', fill: '#6a3b2c' })
  s += text(all.x + 9, plot.y - size * 0.78, size, heatName(g, r), { at: 'start', fill: '#6a3b2c' })
  const y = plot.y + plot.h
  const under = y + 6 + size * 0.72
  const blue = { fill: '#3b4f86' } as const
  let ticks = ''
  for (let h = 0.5; h < r.end; h++) ticks += `M${f(g.x(h))} ${f(y)}v3.6`
  for (let h = 0; h <= r.end; h++) ticks += `M${f(g.x(h))} ${f(y)}v6`
  for (const h of numbered(g, r)) s += text(g.x(h), under, size, String(h), blue)
  s += path(ticks, { ink: INK, w: 1.6 })
  const { words, before } = hourName(g, r)
  s += before
    ? text(plot.x - 4, under, size, words, { at: 'end', ...blue })
    : text(edge - 1, under, size, words, { at: 'end', ...blue })
  return s + path(inner, { ink: INK, w: 2.2 }) + sign(g, r)
}
/** The door of the shop, or the gas, at its hour. */
function sign(g: Graph, r: Round): string {
  const { size } = g
  const its = signAt(g, r)
  if (!its || r.by === null) return ''
  const at = g.x(r.by)
  const { x, y, w, h } = its
  const [ink, fill] = r.gas ? ['#a4471a', '#ffe3c4'] : ['#3b4f86', '#e4ecfb']
  const icon = r.gas
    ? flame(x + size * 0.82, y + h * 0.8, size / 19)
    : box(x + size * 0.42, y + h * 0.17, size * 0.72, h * 0.66, 2, {
        fill: '#7fb3a4',
        ink: INK,
        w: 1.5,
      }) + dot(x + size * 0.96, y + h * 0.52, 1.3, { fill: INK })
  const line = `M${f(at)} ${f(y + h)}V${f(g.y(COOL))}`
  return (
    path(line, { ink: '#fff', w: 5 }) +
    path(line, { ink, w: 2.8, more: r.gas ? 'stroke-dasharray="1 6"' : '' }) +
    box(x, y, w, h, 6, { fill, ink, w: 2.2 }) +
    icon +
    text(x + size * 1.42, y + h / 2, size, SIGN.by(r), { at: 'start', fill: ink })
  )
}

export interface Look {
  /** The hour the run has come to, or null before it. */
  readonly now: number | null
  /** The stretch that was too steep. */
  readonly bad: number | null
  /** The hour with no gas that was too much. */
  readonly fell: number | null
  readonly stamp: number
  readonly late: number
  readonly held: number | null
  readonly live: boolean
  /** How much of the curve is seen: none of it, or as far as an hour. */
  readonly curve: number
}
const BLUE = '#2f4279'
export function planArt(g: Graph, r: Round, plan: Plan, k: Look, pills: readonly Pill[]): string {
  const at = (s: Spot): Point => ({ x: g.x(s.h), y: g.y(s.t) })
  const spots = spotsOf(plan).map(at)
  const d = M(spots)
  const off = lastOf(plan)
  let s = `<linearGradient id="cools" gradientUnits="userSpaceOnUse" x1="0" y1="${f(g.y(HOT))}" x2="0" y2="${f(g.y(COOL))}"><stop offset="0" stop-color="#ffa62b"/><stop offset=".4" stop-color="#e8572a"/><stop offset=".72" stop-color="#a8456a"/><stop offset="1" stop-color="#3f86a8"/></linearGradient>`
  if (k.late > 0) {
    const end = plan.find((q) => q.t <= COOL) ?? off
    const from = g.x(r.by ?? r.least)
    const [x0, x1] = [from, from + (g.x(end.h) - from) * k.late]
    s += box(x0, g.y(HOT), x1 - x0, g.y(COOL) - g.y(HOT), 0, {
      fill: '#5b6fae',
      more: 'fill-opacity=".22"',
    })
  }
  const curve = k.curve > off.h ? curveOf(g, r, plan, 0.125, Math.min(k.curve, r.end)) : []
  if (curve.length)
    s +=
      path(M(curve), { ink: '#fff', w: 7 }) +
      path(M(curve), { ink: '#4a5f96', w: 4, more: 'stroke-dasharray="2 8"' })
  s += path(d, { ink: INK, w: 9.4 }) + path(d, { ink: 'url(#cools)', w: 5.4 })
  const red = (ps: readonly Point[]): string =>
    path(M(ps), { ink: '#5c0f12', w: 11.5 }) + path(M(ps), { ink: '#f0412f', w: 7 })
  if (k.bad !== null) s += red(spots.slice(k.bad, k.bad + 2))
  if (k.fell !== null) s += red(curveOf(g, r, plan, 0.125).slice(k.fell * 8, k.fell * 8 + 9))
  // Pills, each tied to its stretch where it can't stand right by it.
  const good = k.stamp > 0
  let [ties, own] = ['', '']
  pills.forEach((p, i) => {
    const bad = k.bad === i
    const { x, y, w, h } = p.rect
    const near = { x: clamp(p.on.x, x, x + w), y: clamp(p.on.y, y, y + h) }
    const far = Math.hypot(near.x - p.on.x, near.y - p.on.y)
    const ink = bad ? RED : good ? GREEN : INK
    if (far > 15) {
      const tie = M([near, towards(p.on, near, 5 / far)])
      ties += path(tie, { ink: '#fff', w: 5 }) + path(tie, { ink, w: 2.2 })
      ties += dot(p.on.x, p.on.y, 3, { fill: ink })
    }
    const [what = '', rate] = p.lines
    const inner =
      box(-w / 2 + 1.5, -h / 2 + 2.5, w, h, 8, { fill: 'rgba(60,35,40,.22)' }) +
      box(-w / 2, -h / 2, w, h, 8, {
        fill: bad ? '#ffe3dd' : good ? '#e2f4e4' : '#fff',
        ink,
        w: 2.2,
      }) +
      text(0, rate ? -h * 0.21 : 0, g.size, what, { fill: rate ? '#5d4d6b' : INK }) +
      (rate ? text(0, h * 0.2, g.size * 1.12, rate, { fill: ink }) : '')
    own += put(
      x + w / 2,
      y + h / 2,
      good ? 1 + 0.25 * Math.sin(Math.PI * Math.min(1, k.stamp)) : 1,
      inner,
    )
  })
  s += ties + own
  // The start stays where it is, and is white; the yellow ones can be taken.
  s += dot(g.x(0), g.y(HOT), 6.5, { fill: '#fff', ink: INK, w: 2.6 })
  plan.forEach((q, i) => {
    s += k.live
      ? knob(at(q), g.r, k.held === i, i === plan.length - 1 && !r.gas)
      : dot(at(q).x, at(q).y, 7, { fill: '#fff', ink: INK, w: 2.6 })
  })
  const cool = coolAt(g, plan)
  if (cool)
    s += text(cool.rect.x, cool.rect.y + cool.rect.h / 2, g.size, cool.words, {
      at: 'start',
      fill: '#23604c',
    })
  if (k.now !== null) {
    const p = { x: g.x(k.now), y: g.y(heatAt(r, plan, k.now)) }
    const over = k.bad !== null || k.fell !== null
    s +=
      (over ? '' : dot(p.x, p.y, 17, { fill: '#ffcf5a', more: 'fill-opacity=".45"' })) +
      dot(p.x, p.y, over ? 7 : 9.5, { fill: '#fff4c4', ink: '#c2491a', w: 3.4 })
  }
  if (!r.gas) return s
  if (k.curve > 0) {
    // How hot it is an hour at a time, on its own.
    for (const [i, q] of hoursAlone(g, r, plan).entries()) {
      if (off.h + i > k.curve + 1e-9) break
      const under = k.now !== null && k.fell === null && Math.abs(q.at.x - g.x(k.now)) < 4
      if (i && !under) s += dot(q.at.x, q.at.y, 5, { fill: '#fff', ink: '#4a5f96', w: 2.6 })
      if (q.word)
        s += text(
          q.word.x + q.word.w / 2,
          q.word.y + q.word.h / 2,
          g.size,
          `${String(Math.round(q.t))}°`,
          { fill: BLUE, halo: '#fff' },
        )
    }
    const named = k.curve >= r.end ? namedAt(g, r, plan) : null
    named?.lines.forEach((l, i) => {
      s += text(
        named.rect.x + named.rect.w / 2,
        named.rect.y + g.size * (0.56 + 1.12 * i),
        g.size,
        l,
        { fill: BLUE, halo: '#fff' },
      )
    })
  }
  const w = offAt(g, plan)
  return s + text(w.x + w.w / 2, w.y + w.h / 2, g.size, SIGN.off, { fill: '#8a3a14', halo: '#fff' })
}
/** A dot to take, with a little arrowhead on each side that it can go to. */
function knob(p: Point, r: number, held: boolean, flat: boolean): string {
  const R = r * (held ? 1.18 : 1)
  const tip = (x: number, y: number): string => {
    const [tx, ty] = [p.x + x * R * 0.76, p.y + y * R * 0.76]
    const [bx, by] = [tx - x * R * 0.3, ty - y * R * 0.3]
    const [ux, uy] = [y * R * 0.27, x * R * 0.27]
    return `M${f(bx + ux)} ${f(by + uy)}L${f(tx)} ${f(ty)}L${f(bx - ux)} ${f(by - uy)}z`
  }
  return (
    (held ? dot(p.x, p.y, R + 8, { fill: GOLD, more: 'fill-opacity=".45"' }) : '') +
    dot(p.x, p.y + 2.5, R, { fill: 'rgba(60,35,40,.32)' }) +
    dot(p.x, p.y, R, { fill: GOLD, ink: INK, w: 2.6 }) +
    path(tip(1, 0) + tip(-1, 0) + (flat ? '' : tip(0, 1) + tip(0, -1)), {
      fill: INK,
      ink: INK,
      w: 1,
    }) +
    (flat
      ? path(`M${f(p.x - R * 0.5)} ${f(p.y)}H${f(p.x + R * 0.5)}`, { ink: INK, w: 2.6 })
      : dot(p.x, p.y, R * 0.14, { fill: INK }))
  )
}
/** GL-23: the rule of the curve, whose one live number is the plan's. */
export function ruleCard(g: Graph, r: Round, plan: Plan): string {
  const { rule } = g
  if (!rule || !r.gas) return ''
  const { x, y, w, h, size, head, of, rows, down } = rule
  return (
    box(x, y, w, h, 8, { fill: '#fffdf6', ink: MEANS.times, w: 2 }) +
    head
      .map((l, i) => text(x + w / 2, y + 3 + of * 1.15 * (i + 0.5), of, l, { fill: '#5d4d6b' }))
      .join('') +
    ruleArt(
      r.gas,
      plan,
      x + (w - ruleWide(size, rows)) / 2,
      y + h - size * 0.66 - 3 - down,
      size,
      down,
    )
  )
}
/** What the finger has hold of, beside it and never under it. */
export function readout(g: Graph, s: Spot, view: Rect, pills: readonly Pill[]): string {
  const words = SIGN.held(s)
  const size = g.size > 14 ? 24 : 21
  const w = wide(words, size) + size
  const h = size * 1.65
  const [x, y] = [g.x(s.h), g.y(s.t)]
  // Over the finger if it can be, else beside it, and where it hides no pill.
  const side = w / 2 + 40
  let best: Point = { x, y: y - 64 }
  let least = Infinity
  const ways = [
    [0, -64],
    [w * 0.4, -66],
    [-w * 0.4, -66],
    [side, -30],
    [-side, -30],
    [side, 6],
    [-side, 6],
    [0, -96],
    [w * 0.4, -100],
    [-w * 0.4, -100],
    [side + 50, -50],
  ] as const
  for (const [dx, dy] of ways) {
    const c = {
      x: clamp(x + dx, view.x + w / 2 + 4, view.x + view.w - w / 2 - 4),
      y: Math.max(y + dy, view.y + h / 2 + 4),
    }
    const q = { x: c.x - w / 2, y: c.y - h / 2, w, h }
    let cost = Math.hypot(dx, dy) * 0.1
    for (const p of pills) if (meets(q, p.rect, 3)) cost += 100
    if (meets(q, round({ x, y }, 34))) cost += 160
    for (const o of [...g.words.map((o) => o.rect), ...(g.rule ? [g.rule] : [])])
      if (meets(q, o, 3)) cost += 90
    // It may stand a little over the edge of the paper, but not on the goal.
    if (q.y < g.all.y - 8) cost += 60
    if (cost < least) [least, best] = [cost, c]
  }
  return put(
    best.x,
    best.y,
    1,
    box(-w / 2 + 2, -h / 2 + 4, w, h, 11, { fill: 'rgba(50,30,45,.3)' }) +
      box(-w / 2, -h / 2, w, h, 11, { fill: INK, ink: '#fff', w: 2.4 }) +
      text(0, 0, size, words, { fill: '#fff' }),
  )
}
