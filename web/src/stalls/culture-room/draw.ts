// What stands in the Culture Room, as SVG text (specs/stalls/w09-culture-room.md §5): the glass, the flask, the lens, the
// cracked stone, the lab book, the shaker and the order. Where they go is plan.ts, and what they show is view.ts.
import { C } from '../../places/world-09/colors.js'
import { CHALK, widthOf } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { seededRandom } from '../shared/random.ts'
import type { Glass } from './plan.ts'
import { RAIL } from './plan.ts'
import { written } from './growth.ts'
import { SIGN } from './words.ts'
import { BLUE, GIVEN, GOLD, INK, MADE, PALE, PAPER, ROSE } from './skin.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const f = (v: number): string => String(Math.round(v * 10) / 10)
const f2 = (v: number): string => String(Math.round(v * 100) / 100)

// ── pen ──
interface Line {
  readonly fill?: string
  readonly ink?: string
  readonly w?: number
  readonly more?: string
}
const look = ({ fill = 'none', ink, w = 2.4, more = '' }: Line): string =>
  `fill="${fill}"${ink ? ` stroke="${ink}" stroke-width="${f2(w)}" stroke-linejoin="round" stroke-linecap="round"` : ''}${more ? ` ${more}` : ''}`
export const path = (d: string, l: Line = {}): string => `<path d="${d}" ${look(l)}/>`
export const oval = (x: number, y: number, rx: number, ry: number, l: Line = {}): string =>
  `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" ${look(l)}/>`
export const dot = (x: number, y: number, r: number, l: Line = {}): string => oval(x, y, r, r, l)
export const box = (x: number, y: number, w: number, h: number, r: number, l: Line = {}): string =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(Math.max(0, w))}" height="${f(Math.max(0, h))}" rx="${f(r)}" ${look(l)}/>`
export const see = (k: number, inner: string): string =>
  k <= 0 ? '' : k >= 1 ? inner : `<g opacity="${f2(k)}">${inner}</g>`
export const put = (x: number, y: number, k: number, inner: string, turn = 0): string =>
  `<g transform="translate(${f(x)} ${f(y)})${turn ? ` rotate(${f(turn)})` : ''}${k === 1 ? '' : ` scale(${f2(k)})`}">${inner}</g>`
interface Words {
  readonly fill?: string
  readonly at?: 'start' | 'middle' | 'end'
  readonly hand?: boolean
  /** An edge round the letters, where they stand on something busy. */
  readonly halo?: string
}
/** Words with their middle at the height y. */
export function text(
  x: number,
  y: number,
  size: number,
  words: string,
  { fill = INK, at = 'middle', hand = false, halo }: Words = {},
): string {
  const place = `x="${f(x)}" y="${f(y + size * (hand ? 0.33 : 0.35))}" font-size="${f(size)}" text-anchor="${at}"${hand ? ` font-family='${CHALK}'` : ''}`
  return (
    (halo
      ? `<text ${place} fill="${halo}" stroke="${halo}" stroke-width="${f(size * 0.26)}" stroke-linejoin="round" aria-hidden="true">${words}</text>`
      : '') + `<text ${place} fill="${fill}">${words}</text>`
  )
}
export const wide = (words: string, size: number, hand = false): number =>
  widthOf(words, size, 700, hand ? CHALK : undefined)
/** The size at which words fit, from `most` down to `least`. */
export const fitted = (words: readonly string[], most: number, least: number, w: number): number =>
  Math.max(least, Math.min(most, ...words.map((s) => (most * w) / Math.max(1, wide(s, most)))))

const mix = (a: readonly number[], b: readonly number[], t: number): string =>
  `rgb(${a.map((v, i) => String(Math.round(v + ((b[i] ?? v) - v) * t))).join(' ')})`

// ── the flask ──
const FLASK = 'M-9 -78V-46L-33 -8Q-37 2 -26 2H26Q37 2 33 -8L9 -46V-78z'
export const FLASK_HIGH = 92
/** Its foot at 0, 0. The liquid is thicker and browner the more there is in it: `thick` runs from 0 to 1. */
export function flask(thick: number, id: string, letter = '', tint = PAPER): string {
  const liquid = mix([247, 226, 160], [214, 178, 112], thick)
  let bits = ''
  for (let i = 0; i < 2 + 14 * thick; i++)
    bits += dot(-24 + ((i * 37) % 50), -20 + ((i * 23) % 20), 2.4, { fill: '#fffaf0' })
  return (
    path(FLASK, { fill: 'rgba(225,243,240,.55)' }) +
    `<clipPath id="${id}"><path d="${FLASK}"/></clipPath><g clip-path="url(#${id})">` +
    path('M-40 -28Q-14 -33 6 -27T40 -29V6H-40z', { fill: liquid }) +
    `<g opacity="${f2(0.25 + 0.5 * thick)}">${bits}</g>` +
    path('M-40 -28Q-14 -33 6 -27T40 -29', { ink: 'rgba(255,255,255,.8)', w: 1.6 }) +
    '</g>' +
    path('M-21 -12L-6 -40', { ink: 'rgba(255,255,255,.85)', w: 3 }) +
    path(FLASK, { ink: INK, w: 3 }) +
    path('M16 -20h7M13 -28h7', { ink: INK, w: 1.4 }) +
    path('M-12 -92q12 -7 24 0l2 16q-14 5 -28 0z', { fill: '#d5dbe4', ink: INK, w: 2.4 }) +
    path('M-6 -90l-1 13M1 -92v15M7 -90l1 13', { ink: C.steel, w: 1.4 }) +
    (letter ? dot(0, -17, 21, { fill: tint, ink: INK, w: 3 }) + text(0, -16.5, 35, letter) : '')
  )
}

// ── the glass ──
export const LOOKS = [
  { ink: BLUE, dash: '' },
  { ink: ROSE, dash: '11 7' },
] as const
export interface Axis {
  readonly unit: number
  readonly name: (v: number) => string
}
/** The numbers up the side: every other one, where they would touch. */
export const sideOf = (
  g: Glass,
): { words: string; spot: readonly [number, number, number, number] }[] =>
  [0, 0.5, 1, 1.5, 2]
    .filter((k) => k % 1 === 0 || (g.need / 2) * g.u > g.size)
    .map((k) => {
      const words = written(g.need * k)
      const [w, h] = [wide(words, g.size), g.size * 0.76]
      return { words, spot: [g.left - 10 - w, g.y(g.need * k) - h / 2, w, h] }
    })
/** How far the bracket reaches to either side. */
export const armOf = (g: Glass): number => Math.max(10, Math.min(15, g.box.h / 18))
/** The dark glass with its graph: the hours along the bottom are under the rail (`rail`). */
export function glass(g: Glass, crewAt: number, notches: number, hour: number): string {
  const { need } = g
  const { x, y, w, h } = g.box
  const [l, r] = [g.left, g.right]
  let faint = ''
  let clear = ''
  let names = ''
  for (let i = 0; i <= 8; i++) {
    const v = (need * i) / 4
    if (i % 2) faint += `M${f(l)} ${f(g.y(v))}H${f(r)}`
    else {
      clear += `M${f(l)} ${f(g.y(v))}H${f(r)}`
    }
  }
  for (const { words, spot } of sideOf(g))
    names += text(l - 10, spot[1] + spot[3] / 2 + 1, g.size, words, { fill: PALE, at: 'end' })
  for (let k = 0; k < notches; k++) {
    const up = `M${f(g.x(k))} ${f(g.axis)}V${f(g.y(g.max))}`
    if ((crewAt - k) % hour) faint += up
    else clear += up
  }
  const [low, high] = [g.y((need * 7) / 8), g.y((need * 9) / 8)]
  let hatch = ''
  for (let i = -20; i < (r - l) / 22 + 4; i++) hatch += `M${f(l + i * 22)} ${f(high)}l200 -200`
  const gx = g.x(crewAt)
  const arm = armOf(g)
  const side = (s: -1 | 1): string =>
    `M${f(gx + s * arm * 0.5)} ${f(high)}h${f(s * arm * 0.55)}V${f(low)}h${f(-s * arm * 0.55)}`
  return (
    '<linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2f5463"/><stop offset="1" stop-color="#263f55"/></linearGradient>' +
    `<clipPath id="pane"><rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="12"/></clipPath>` +
    `<clipPath id="rich"><rect x="${f(l)}" y="${f(g.y(g.max))}" width="${f(r - l)}" height="${f(high - g.y(g.max))}"/></clipPath>` +
    box(x + 4, y + 8, w, h, 12, { fill: 'rgba(40,25,50,.26)' }) +
    box(x, y, w, h, 12, { fill: 'url(#glass)', ink: INK, w: 3 }) +
    `<g clip-path="url(#pane)">${path(`M${f(x + w * 0.55)} ${f(y)}h${f(w * 0.13)}l${f(-w * 0.2)} ${f(h)}h${f(-w * 0.13)}z`, { fill: 'rgba(255,255,255,.05)' })}</g>` +
    path(faint, { ink: 'rgba(239,230,212,.09)', w: 1.1 }) +
    path(clear, { ink: 'rgba(239,230,212,.22)', w: 1.1 }) +
    `<g clip-path="url(#rich)">${path(hatch, { ink: 'rgba(217,130,91,.17)', w: 5 })}</g>` +
    path(`M${f(l)} ${f(g.y(g.max) - 4)}V${f(g.axis)}H${f(r + 8)}`, { ink: PALE, w: 2.2 }) +
    names +
    (g.unit === 'along'
      ? `<g transform="translate(${f(x + 17)} ${f((g.axis + g.top) / 2)}) rotate(-90)">${text(0, 0, 14.5, 'million cells per mL', { fill: '#c9d5d2' })}</g>`
      : g.unit === 'over'
        ? text(x + 12, y + 14, 14, 'million cells per mL', { fill: '#c9d5d2', at: 'start' })
        : '') +
    path(`M${f(gx)} ${f(g.y(g.max))}V${f(g.axis)}`, { ink: 'rgba(244,199,94,.35)', w: 1.8 }) +
    box(gx - arm, high, arm * 2, low - high, 4, { fill: 'rgba(244,199,94,.2)' }) +
    path(side(-1) + side(1), { ink: GOLD, w: 4.2 })
  )
}
/** The words on the hatching, where they fit. */
export const rich = (g: Glass): string =>
  g.left + 10 + wide(SIGN.rich, 14) > g.box.x + g.box.w
    ? ''
    : text(g.left + 6, g.y(g.max) + 13, 14, SIGN.rich, { fill: '#e9a98a', at: 'start' })
/** The brass rails with a notch to every step. `hour`: so many notches from one time to the next. */
export function rails(g: Glass, crewAt: number, notches: number, hour: number): string {
  const [a, b] = [g.left - 20, Math.min(g.right + 16, g.box.x + g.box.w)]
  let s = ''
  g.rails.forEach((y) => {
    s +=
      box(a, y + 4, b - a, RAIL, 7, { fill: 'rgba(40,25,50,.25)' }) +
      box(a, y, b - a, RAIL, 7, { fill: C.gold, ink: C.goldI, w: 2.4 }) +
      path(`M${f(a + 8)} ${f(y + 4)}H${f(b - 8)}`, { ink: '#fbe3a6', w: 2 })
    let ticks = ''
    for (let k = 0; k < notches; k++)
      ticks += `M${f(g.x(k))} ${f(y + 3)}v${(crewAt - k) % hour ? '6' : '9'}`
    s += path(ticks, { ink: C.goldI, w: 2 })
  })
  return s
}
/** The times under the rails. `own`: where a flask's own time is and how wide, over any that it covers. */
export function times(
  g: Glass,
  crewAt: number,
  notches: number,
  hour: number,
  time: (notch: number) => string,
  own: readonly (number | undefined)[] | null,
): string {
  const [at = 0, w = 0] = own ?? [-1e4, 0]
  const size = g.size + 1.5
  // Every other one, where two next to each other would touch.
  const most = Math.max(...Array.from({ length: notches }, (_, k) => wide(time(k), size)))
  const every = g.x(hour) - g.x(0) < most + 5 ? hour * 2 : hour
  let s = ''
  for (let k = 0; k < notches; k++) {
    if ((crewAt - k) % every) continue
    const words = time(k)
    if (Math.abs(g.x(k) - at) < (w + wide(words, size)) / 2 + 2) continue
    s += text(g.x(k), g.times, size, words)
  }
  return s
}
export const pillWide = (words: string, size: number): number => wide(words, size) + size * 0.95
/** The time a flask stands at, over the times on the wall. */
export const pill = (
  x: number,
  y: number,
  words: string,
  size: number,
  ink: string = GOLD,
): string => {
  const w = pillWide(words, size)
  return (
    box(x - w / 2, y - size * 0.72, w, size * 1.44, size * 0.5, {
      fill: '#2f3d52',
      ink: INK,
      w: 2,
    }) + text(x, y, size, words, { fill: ink })
  )
}

// ── the lens ──
const rod = (x: number, y: number, turn: number, k: number): string =>
  put(
    x,
    y,
    k,
    box(-7, -3, 14, 6, 3, { fill: '#d98f6b', ink: C.clayI, w: 1.4 }) +
      path('M-4 -1h5', { ink: 'rgba(255,255,255,.7)', w: 1.2 }),
    turn,
  )
/** So many cells under the microscope, on its counting grid. `most`: as many as it will have, so that none has to move. */
export function lens(x: number, y: number, r: number, count: number, most = count): string {
  const cap = Math.min(72, most)
  const n = Math.min(cap, count)
  const [gap, k] =
    cap > 34 ? [8.2, 0.62] : cap > 18 ? [11, 0.82] : cap > 8 ? [14, 1.05] : [19, 1.35]
  const random = seededRandom(5)
  const at: [number, number][] = []
  let rods = ''
  for (let g = 0; at.length < n && g < 9000; g++) {
    const [a, d] = [random() * Math.PI * 2, Math.sqrt(random()) * r * 0.86]
    const [px, py] = [Math.cos(a) * d, Math.sin(a) * d]
    if (at.some(([qx, qy]) => Math.hypot(qx - px, qy - py) < (gap * r) / 43)) continue
    at.push([px, py])
    rods += rod(x + px, y + py, ((at.length * 97) % 180) - 90, (k * r) / 43)
  }
  let grid = ''
  for (let i = -2; i <= 2; i++) {
    const d = (i * r) / 2.6
    grid += `M${f(x + d)} ${f(y - r)}V${f(y + r)}M${f(x - r)} ${f(y + d)}H${f(x + r)}`
  }
  return (
    dot(x, y + 4, r + 7, { fill: 'rgba(40,25,50,.3)' }) +
    dot(x, y, r + 7, { fill: C.slateI, ink: INK }) +
    `<clipPath id="lens"><circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/></clipPath><g clip-path="url(#lens)">` +
    dot(x, y, r, { fill: '#f7efdc' }) +
    path(grid, { ink: '#c9d8d6', w: 1.2 }) +
    rods +
    '</g>' +
    dot(x, y, r, { ink: INK, w: 2 }) +
    path(
      `M${f(x - r * 0.7)} ${f(y - r * 0.45)}Q${f(x - r * 0.45)} ${f(y - r * 0.8)} ${f(x - r * 0.1)} ${f(y - r * 0.86)}`,
      { ink: 'rgba(255,255,255,.55)', w: 4 },
    )
  )
}

// ── the cracked stone ──
const CRACK = [
  [0.5, 0],
  [0.42, 0.16],
  [0.55, 0.33],
  [0.46, 0.5],
  [0.6, 0.68],
  [0.5, 0.84],
  [0.57, 1],
] as const
/** A cut block with a crack. `how` it is mended, and how far along that is from 0 to 1. */
export function stone(
  { x, y, w, h }: Rect,
  how: 'open' | 'whole' | 'patchy',
  k = 1,
  letter = '',
  tint = PAPER,
): string {
  const random = seededRandom(9)
  let specks = ''
  for (let i = 0; i < 22; i++)
    specks += oval(
      x + 4 + random() * (w - 8),
      y + 4 + random() * (h - 8),
      1 + random() * 2.2,
      1 + random() * 1.2,
      { fill: 'rgba(140,115,120,.35)' },
    )
  const d = `M${CRACK.map(([a, b]) => `${f(x + a * w)} ${f(y + b * h)}`).join('L')}`
  const long = CRACK.slice(1).reduce(
    (sum, [a, b], i) =>
      sum + Math.hypot((a - (CRACK[i]?.[0] ?? 0)) * w, (b - (CRACK[i]?.[1] ?? 0)) * h),
    0,
  )
  // It fills from the top.
  const part = `stroke-dasharray="${f(long * k)} ${f(long + 20)}"`
  const patches = [0.1, 0.2, 0.42, 0.18, 0.72, 0.17]
  let patchy = ''
  for (let i = 0; i < patches.length; i += 2) {
    const [from, len] = [patches[i] ?? 0, patches[i + 1] ?? 0]
    const seen = Math.max(0, Math.min(1, k * 3 - i / 2))
    if (seen > 0)
      patchy += path(d, {
        ink: GOLD,
        w: 5.4,
        more: `stroke-dasharray="0 ${f(from * long)} ${f(len * long * seen)} ${f(long)}"`,
      })
  }
  return (
    box(x + 3, y + 5, w, h, 5, { fill: 'rgba(50,30,60,.25)' }) +
    box(x, y, w, h, 5, { fill: C.stone, ink: C.stoneI, w: 2.2 }) +
    specks +
    path(
      `M${f(x + 1.5)} ${f(y + h * 0.82)}Q${f(x + w * 0.5)} ${f(y + h * 0.7)} ${f(x + w - 1.5)} ${f(y + h * 0.84)}V${f(y + h - 5)}q0 4 -4 4H${f(x + 5)}q-3.5 0 -3.5 -4z`,
      { fill: 'rgba(120,95,120,.14)' },
    ) +
    path(d, { ink: C.stoneI, w: 9 }) +
    path(d, { ink: '#4a3850', w: 6 }) +
    (how === 'whole' && k > 0
      ? path(d, { ink: C.goldI, w: 9.4, more: part }) +
        path(d, { ink: GOLD, w: 6.4, more: part }) +
        path(d, { ink: '#fbe3a6', w: 2, more: part })
      : '') +
    (how === 'patchy' ? patchy : '') +
    (letter
      ? dot(x + 13, y + h - 13, 11, { fill: tint, ink: INK, w: 2 }) +
        text(x + 13, y + h - 12.7, 16, letter)
      : '')
  )
}
/** A tick, or nothing: a miss has no sign of its own (SH-05). */
export const tick = (x: number, y: number, r: number): string =>
  dot(x, y, r, { fill: '#3f8a72', ink: '#163f38', w: 2.4 }) +
  path(`M${f(x - r * 0.45)} ${f(y)}l${f(r * 0.32)} ${f(r * 0.36)}l${f(r * 0.6)} ${f(-r * 0.7)}`, {
    ink: '#fff',
    w: r * 0.27,
  })

// ── paper ──
export const card = ({ x, y, w, h }: Rect, r = 8): string =>
  box(x + 3, y + 5, w, h, r, { fill: 'rgba(40,25,50,.22)' }) +
  box(x, y, w, h, r, { fill: PAPER, ink: C.stoneI })
const pin = (x: number, y: number): string => dot(x, y, 5, { fill: C.clay, ink: C.clayI, w: 1.6 })

const CREW = ['Stone crew at', 'Crew at'] as const
/** What there is to know about a flask, in a line. */
export interface Fact {
  readonly text: string
  /** The same, saying that it is the flask's, where the card is wide enough. */
  readonly full?: string
  readonly letter?: string
  readonly tint?: string
}
/** CR-56: the order with the flask's facts under it, where there is no room for a label: nothing in it is under 14 dp. */
function orderAnd(r: Rect, time: string, needs: string, facts: readonly Fact[]): string {
  const [cx, w] = [r.x + r.w / 2, r.w - 10]
  const [long] = CREW
  const headWide = (crew: string, size: number): number =>
    wide(crew, size) + 5 + wide(time, size + 2)
  const rowWide = (crew: string, size: number): number =>
    headWide(crew, size) + size * 0.4 + wide(needs, size)
  // When and how much on one line, in fewer words where it is narrow, and else on two.
  const crew = CREW.find((c) => rowWide(c, 14) <= w)
  const rows = (crew ? 1 : 2) + facts.length
  const pitch = (r.h - 12) / rows
  const least = (all: (size: number) => number): number => {
    let size = Math.min(17, pitch - 2)
    while (size > 14 && all(size) > w) size -= 0.5
    return Math.max(14, size)
  }
  const when = crew ?? long
  const size = least((s) => (crew ? rowWide(crew, s) : Math.max(headWide(long, s), wide(needs, s))))
  const soft = { fill: '#6b5a78', at: 'start' } as const
  const head = headWide(when, size)
  const gap = Math.min(14, w - head - wide(needs, size))
  const x = cx - (crew ? head + gap + wide(needs, size) : head) / 2
  let y = r.y + 4 + pitch / 2
  let s =
    card(r) +
    text(x, y, size, when, soft) +
    text(x + head, y - 0.4, size + 2, time, { at: 'end' }) +
    (crew
      ? text(x + head + gap, y, size, needs, { fill: C.goldI, at: 'start' })
      : text(cx, (y += pitch), size, needs, { fill: C.goldI }))
  y += pitch / 2 + 2
  s += path(`M${f(r.x + 14)} ${f(y)}h${f(r.w - 28)}`, { ink: '#d8cbb8', w: 1.4 })
  y += 2 - pitch / 2
  const lead = facts.some((q) => q.letter) ? 21 : 0
  const roomy = facts.every((q) => lead + wide(q.full ?? q.text, 14) <= w)
  const says = facts.map((q) => (roomy ? (q.full ?? q.text) : q.text))
  const small = least((s1) => lead + Math.max(...says.map((t) => wide(t, s1))))
  const most = lead + Math.max(...says.map((t) => wide(t, small)))
  facts.forEach((q, i) => {
    y += pitch
    if (q.letter)
      s +=
        dot(cx - most / 2 + 8, y, 8, { fill: q.tint ?? PAPER, ink: INK, w: 1.6 }) +
        text(cx - most / 2 + 8, y + 0.3, 14, q.letter)
    s += lead
      ? text(cx - most / 2 + lead, y, small, says[i] ?? '', { at: 'start' })
      : text(cx, y, small, says[i] ?? '')
  })
  return s
}
/** The crew's order, as roomy as its card. `facts`: what the flask's label says, where that has no room of its own. */
export function order(
  r: Rect,
  time: string,
  need: number,
  each: boolean,
  facts: readonly Fact[] = [],
): string {
  const needs = SIGN.needs(need, each)
  if (facts.length > 0) return orderAnd(r, time, needs, facts)
  const [cx, w] = [r.x + r.w / 2, r.w - 18]
  if (r.h >= 100) {
    const amount = needs.replace('needs ', '')
    const s = r.h / 124
    const soft = { fill: '#6b5a78' }
    const small = fitted(['The stone crew comes at'], 15, 14, w)
    return (
      card(r) +
      text(cx, r.y + 23 * s, small, 'The stone crew comes at', soft) +
      text(cx, r.y + 50 * s, 31, time) +
      path(`M${f(r.x + 26)} ${f(r.y + 71 * s)}h${f(r.w - 52)}`, { ink: '#d8cbb8', w: 1.4 }) +
      text(cx, r.y + 86 * s, small, 'and needs', soft) +
      text(cx, r.y + 107 * s, fitted([amount], 18, 14, w), amount, { fill: C.goldI }) +
      pin(cx, r.y)
    )
  }
  // When, and how much, which goes on in a line of its own where the card is narrow.
  const [crew] = CREW
  const size = fitted([`${crew} ${time}`], 17, 14, w - 6)
  const big = size * 1.2
  const all = wide(crew, size) + size * 0.4 + wide(time, big)
  const [amount, per] = needs.split(' per ')
  const lines = wide(needs, 14) <= w ? [needs] : [amount ?? '', `per ${per ?? ''}`]
  const least = fitted(lines, lines.length > 1 ? 16 : 18, 14, w)
  const row = r.h * (lines.length > 1 ? 0.27 : 0.38)
  const y1 = r.y + r.h * (lines.length > 1 ? 0.24 : 0.32)
  return (
    card(r) +
    text(cx - all / 2, y1, size, crew, { fill: '#6b5a78', at: 'start' }) +
    text(cx + all / 2, y1 - 0.5, big, time, { at: 'end' }) +
    lines.map((t, i) => text(cx, y1 + row * (i + 1), least, t, { fill: C.goldI })).join('')
  )
}

/** The rule as it is written (growth.ts `ruleOf`). */
export interface Page {
  readonly start: string
  /** Minutes since the shaker went on, minutes to wake up, and minutes to double. */
  readonly minutes: string
  readonly wait: string | null
  readonly double: string
  /** What the minutes over the line are, and those under it. */
  readonly legend: readonly [over: string, under: string]
  /** At level 2 the player's ink is on the amount, and else on the minutes. */
  readonly mine: 'start' | 'minutes'
  readonly at: string
  /** What it comes to, once that is known: with "about" where it isn't exact. */
  readonly sum: { readonly text: string; readonly about: boolean; readonly seen: number } | null
  /** What really happened, where the food ran low. */
  readonly but: string | null
  readonly letter: string
  readonly tint: string
}
/** The sign for "is about", which the handwriting's letters don't have. */
const wavy = (x: number, y: number, size: number): string => {
  const w = size * 0.23
  const one = (dy: number): string =>
    `M${f(x - w)} ${f(y + dy + size * 0.05)}q${f(w * 0.5)} ${f(-size * 0.2)} ${f(w)} ${f(-size * 0.03)}t${f(w)} ${f(-size * 0.03)}`
  return path(one(-size * 0.09) + one(size * 0.12), { ink: GIVEN, w: size * 0.085 })
}
/** As much of a page as says how wide its rule is. */
export type Wide = Pick<Page, 'start' | 'minutes' | 'wait' | 'double'>
/** How a round's rules are written: how big, how much room the widest takes, and whether the words beside it have any. */
export interface Type {
  readonly size: number
  readonly all: number
  readonly words: number
}
/** A rule is never written smaller than this. */
const LEAST = 20
/** Where writing starts and ends on a page: a narrow one has no margin with holes in it. */
const marginOf = (
  { w }: Rect,
  letter: string,
): { roomy: boolean; margin: number; room: number } => {
  const roomy = w > 420
  const margin = roomy ? 34 : letter ? 32 : 10
  return { roomy, margin, room: w - margin - (roomy ? 14 : 4) - 14 }
}
const topOf = ({ minutes, wait }: Wide): string =>
  wait === null ? minutes : `${minutes} − ${wait}`
function measure(size: number, of: readonly Wide[], at: string) {
  const most = (words: (one: Wide) => string, sz: number): number =>
    Math.max(...of.map((one) => wide(words(one), sz, true)))
  const small = Math.max(14, size * 0.56)
  const frac =
    Math.max(
      most(topOf, small),
      most((o) => o.double, small),
    ) + 6
  const head = most((o) => o.start, size) + size * 0.26 + size * 0.6 + size * 0.26
  const two = wide('2', size, true) + 3
  const eq = size * 0.28 + size * 0.55 + size * 0.28
  const slot = Math.max(66, wide(`at ${at}`, 16, true))
  return { small, frac, two, all: head + two + frac + eq + slot }
}
/**
 * CR-04: settled once for the widest of all the rules a round can come to, so that nothing jumps while the flask moves, nor
 * when the result comes in.
 */
export function typeOf(
  r: Rect,
  { letter, at }: Pick<Page, 'letter' | 'at'>,
  all: readonly Wide[],
): Type {
  const { room } = marginOf(r, letter)
  const words =
    Math.max(...[SIGN.growing, SIGN.warm, SIGN.toDouble].map((t) => wide(t, 15.5, true))) + 24
  const beside = measure(LEAST, all, at).all + words <= room ? words : 0
  const most = Math.min(38, r.h * 0.39)
  // Without them there is a line under the rule, for what the food did.
  let size = beside ? most : clamp((r.h - 32) / 1.61, LEAST, most)
  while (size > LEAST && measure(size, all, at).all + beside > room) size -= 0.5
  return { size, all: measure(size, all, at).all, words: beside }
}
/** The lab book, with the rule as people write it (CR-04). */
export function book(r: Rect, rule: Page, type: Type = typeOf(r, rule, [rule])): string {
  const { x, y, w, h } = r
  let s =
    box(x + 4, y + 6, w, h, 8, { fill: 'rgba(40,25,50,.3)' }) +
    box(x, y, w, h, 8, { fill: '#5b4a7a', ink: INK, w: 2.6 }) +
    box(x + 8, y + 7, w - 16, h - 14, 4, { fill: PAPER, ink: '#cdbfae', w: 1.2 })
  let lines = ''
  for (let i = y + 30; i < y + h - 12; i += 24) lines += `M${f(x + 12)} ${f(i)}H${f(x + w - 12)}`
  s += path(lines, { ink: '#d5e3e6', w: 1.4 })
  const { roomy, margin, room } = marginOf(r, rule.letter)
  if (roomy) {
    s += path(`M${f(x + margin)} ${f(y + 8)}V${f(y + h - 8)}`, { ink: '#edb7a6', w: 1.6 })
    for (let i = 0; i < 4; i++)
      if (!rule.letter || i % 3) s += dot(x + 20, y + h * (0.2 + 0.2 * i), 3.2, { fill: '#d8cbb8' })
  }
  if (rule.letter)
    s +=
      dot(x + 21, y + 21, 10.5, { fill: rule.tint, ink: INK, w: 2 }) +
      text(x + 21, y + 21.3, 15, rule.letter)
  const start = rule.mine === 'start' ? MADE : GIVEN
  const mins = rule.mine === 'minutes' ? MADE : GIVEN
  const sum = rule.sum
  const { legend } = rule
  const inner = { l: x + margin + (roomy ? 14 : 4), r: x + w - 14 }
  const { size, words } = type
  const withWords = words > 0
  const m = measure(size, [rule], rule.at)
  // Never so high that the minutes, on top of it all, leave the page.
  const by = Math.max(
    withWords ? y + h * 0.56 : Math.min(y + h * 0.56, y + h - 22 - size * 0.5),
    y + 9 + m.small * 1.05 + size * 0.52,
  )
  const spare = room - type.all - words
  let at = inner.l + Math.max(0, spare * (roomy ? 0.12 : 0.5))
  const hand = (t: string, dx: number, dy: number, sz: number, fill: string, left = true): string =>
    text(at + dx, by + dy, sz, t, { fill, hand: true, at: left ? 'start' : 'middle' })
  s += hand(rule.start, 0, 0, size, start)
  at += wide(rule.start, size, true) + size * 0.26
  s += hand('×', size * 0.3, 0, size * 0.85, GIVEN, false)
  at += size * 0.6 + size * 0.26
  s += hand('2', 0, 0, size, GIVEN)
  at += m.two
  const [mid, bar] = [m.frac / 2, by - size * 0.52]
  const up = bar - m.small * 0.63
  if (rule.wait === null) s += hand(rule.minutes, mid, up - by, m.small, mins, false)
  else {
    const all1 = wide(topOf(rule), m.small, true)
    s +=
      text(at + mid - all1 / 2, up, m.small, rule.minutes, {
        fill: mins,
        hand: true,
        at: 'start',
      }) +
      text(at + mid + all1 / 2, up, m.small, `− ${rule.wait}`, {
        fill: GIVEN,
        hand: true,
        at: 'end',
      })
  }
  s +=
    path(`M${f(at)} ${f(bar)}h${f(m.frac)}`, { ink: GIVEN, w: 2 }) +
    hand(rule.double, mid, bar + m.small * 0.6 - by, m.small, GIVEN, false)
  at += m.frac + size * 0.28
  const about = sum && sum.about && sum.seen > 0
  s += about
    ? wavy(at + size * 0.27, by, size)
    : hand('=', size * 0.27, 0, size * 0.85, GIVEN, false)
  at += size * 0.55 + size * 0.28
  if (sum && sum.seen > 0) {
    // One far too big is written a little smaller.
    const end = inner.r - (withWords ? words - 8 : 0)
    const its = Math.min(
      size * 1.04,
      (size * 1.04 * (end - at)) / wide(sum.text, size * 1.04, true),
    )
    s += see(sum.seen, text(at, by, its, sum.text, { fill: GIVEN, hand: true, at: 'start' }))
  }
  if (!sum || sum.seen < 1) {
    let dashes = ''
    for (let i = 0; i < 4; i++) dashes += `M${f(at + 2 + i * 16)} ${f(by + 12)}h9.500`
    s += see(
      1 - (sum?.seen ?? 0),
      path(dashes, { ink: MADE, w: 3 }) +
        text(at + 31, by - 11, 16, `at ${rule.at}`, { fill: MADE, hand: true }),
    )
  }
  if (!withWords && rule.but !== null && sum && sum.seen > 0)
    s += see(
      sum.seen,
      text(inner.r, y + h - 13.5, 14, `food ran low: ${rule.but}`, {
        fill: MADE,
        hand: true,
        at: 'end',
      }),
    )
  if (withWords) {
    const lx = inner.r - words + 24
    const b = Math.min(by + 14, y + h - 15)
    const a = b - 31
    s += path(`M${f(lx - 10)} ${f(by - 27)}v46`, { ink: '#d8cbb8', w: 1.6 })
    if (rule.but && sum && sum.seen > 0)
      s += see(
        sum.seen,
        text(lx, a, 15.5, 'food ran low:', { fill: MADE, hand: true, at: 'start' }) +
          text(lx, b, 15.5, rule.but, { fill: MADE, hand: true, at: 'start' }),
      )
    if (!rule.but || !sum || sum.seen < 1)
      s += see(
        rule.but ? 1 - (sum?.seen ?? 0) : 1,
        text(lx, a, 15.5, legend[0], { fill: mins, hand: true, at: 'start' }) +
          text(lx, b, 15.5, legend[1], { fill: GIVEN, hand: true, at: 'start' }),
      )
  }
  return s
}

/** What it says on the flask's label, a line at a time: the first is the amount. */
export function label(
  r: Rect & { readonly card: boolean },
  lines: readonly {
    readonly text: string
    readonly big: boolean
    readonly letter?: string
    readonly tint?: string
  }[],
): string {
  const [soft, strong] = r.card ? ['#6b5a78', INK] : ['#f1dccb', PAPER]
  // A letter takes room: the edge gives some of it.
  const pad = r.card ? (lines.some((l) => l.letter) ? 10 : 12) : 0
  const w = r.w - pad * 2 - (lines.some((l) => l.letter) ? (r.card ? 26 : 34) : 4)
  const sizes = lines.map((l) => fitted([l.text], l.big ? 19 : 16, 14, w))
  const small = Math.min(...sizes.filter((_, i) => !lines[i]?.big), 16)
  const heights = lines.map((l, i) => (l.big ? (sizes[i] ?? 19) : small) * 1.24)
  const all = heights.reduce((a, b) => a + b, 0)
  const k = Math.min(1, (r.h - (r.card ? 14 : 2)) / all)
  let y = r.y + (r.h - all * k) / 2
  let s = r.card
    ? card(r) + dot(r.x + r.w - 8, r.y + 8, 3, { fill: '#d8cbb8', ink: C.stoneI, w: 1.4 })
    : ''
  lines.forEach((l, i) => {
    const high = (heights[i] ?? 0) * k
    const size = l.big ? (sizes[i] ?? 19) : small
    const x = r.x + pad + (l.letter === undefined ? 0 : 26)
    if (l.letter)
      s +=
        dot(r.x + pad + 10, y + high / 2, 10, { fill: l.tint ?? PAPER, ink: INK, w: 2 }) +
        text(r.x + pad + 10, y + high / 2 + 0.3, 14, l.letter)
    s += text(x, y + high / 2, size, l.text, { fill: l.big ? strong : soft, at: 'start' })
    y += high
  })
  return s
}

// ── the shaker ──
/** Warm, and on a timer: `time` on its clock, and how far its tray has rocked. */
export function shaker({ x, y, w, h }: Rect, time: string, rock: number, warm: boolean): string {
  const win = h * 0.52
  const [cy, ch] = [y + h * 0.66, h * 0.26]
  const clock = Math.min(w * 0.62, Math.max(wide(time, ch * 0.7) + 14, w * 0.56))
  const k = (win * 0.6) / FLASK_HIGH
  const tray = y + h * 0.07 + win - 7
  let trays = ''
  ;[0, 1, 2].forEach((i) => {
    const tx = x + w * (0.13 + i * 0.26) + rock
    trays += box(tx, tray, w * 0.21, 6, 2, { fill: C.steel, ink: C.steelI, w: 1.6 })
    if (i !== 1) trays += put(tx + w * 0.105, tray, k, flask(i ? 0.03 : 0.05, `in${String(i)}`))
  })
  return (
    box(x + 4, y + 6, w, h, 10, { fill: 'rgba(40,25,50,.28)' }) +
    box(x, y, w, h, 10, { fill: '#e4e6ea', ink: C.steelI, w: 2.6 }) +
    box(x + w * 0.07, y + h * 0.07, w * 0.86, win, 7, {
      fill: warm ? '#fbd28a' : '#f8dba6',
      ink: C.steelI,
      w: 2.2,
    }) +
    trays +
    path(
      `M${f(x + w * 0.12)} ${f(y + h * 0.14)}l${f(w * 0.11)} ${f(h * 0.24)}M${f(x + w * 0.2)} ${f(y + h * 0.13)}l${f(w * 0.06)} ${f(h * 0.13)}`,
      { ink: 'rgba(255,255,255,.7)', w: 3.6 },
    ) +
    box(x + w * 0.08, cy, clock, ch, 5, { fill: '#2f3d52', ink: INK, w: 2 }) +
    text(
      x + w * 0.08 + clock / 2,
      cy + ch / 2 + 0.5,
      fitted([time], ch * 0.72, 14, clock - 8),
      time,
      {
        fill: GOLD,
      },
    ) +
    (w > 116
      ? text(x + w * 0.08 + clock + (w * 0.92 - clock) / 2, cy + ch * 0.32, 14, '37 °C', {
          fill: C.steelI,
        })
      : '') +
    [C.clay, '#8fc3a8']
      .map((c, i) =>
        dot(
          x + w * 0.08 + clock + (w * 0.92 - clock) / 2 + (i ? 8 : -8),
          cy + ch * (w > 116 ? 0.84 : 0.5),
          4,
          { fill: warm && i === 0 ? '#ff8f6b' : c, ink: C.steelI, w: 1.4 },
        ),
      )
      .join('')
  )
}

// ── the room ──
const HILLS = [
  ['#C9775C', 14],
  ['#ECD8B6', 6],
  ['#DC9F84', 13],
  ['#DFB074', 7],
  ['#B5644F', 17],
  ['#ECD8B6', 6],
  ['#96728A', 80],
] as const
const arch = ({ x, y, w, h }: Rect, by = 0): string =>
  `M${f(x - by)} ${f(y + h + by * 0.3)}V${f(y + w / 2)}a${f(w / 2 + by)} ${f(w / 2 + by)} 0 0 1 ${f(w + by * 2)} 0V${f(y + h + by * 0.3)}z`
/** Dawn over the hollow, through the old arcade. */
export function dawn(r: Rect): string {
  const { x, y, w, h } = r
  let land = ''
  let at = y + h * 0.62
  for (const [c, t] of HILLS) {
    land += path(
      `M${f(x - 5)} ${f(at + 6)}Q${f(x + w * 0.4)} ${f(at - 7)} ${f(x + w + 5)} ${f(at + 3)}V${f(y + h + 5)}H${f(x - 5)}z`,
      { fill: c, ink: 'rgba(90,51,70,.6)', w: 1.4 },
    )
    at += (t * h) / 350
  }
  const gx = x + w * 0.42
  return (
    '<linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fa9c4"/><stop offset=".45" stop-color="#f0c3a4"/><stop offset=".75" stop-color="#f8dcb0"/></linearGradient>' +
    `<clipPath id="arch"><path d="${arch(r)}"/></clipPath>` +
    path(arch(r, 13), { fill: C.stone2, ink: C.stoneI }) +
    '<g clip-path="url(#arch)">' +
    box(x, y, w, h, 0, { fill: 'url(#dawn)' }) +
    dot(x + w * 0.3, y + h * 0.5, 22, { fill: '#fff0c8' }) +
    land +
    path(`M${f(gx)} ${f(y + h)}a34 38 0 0 1 68 0z`, { fill: C.glass, ink: C.glassI, w: 2 }) +
    path(`M${f(gx + 34)} ${f(y + h)}v-38M${f(gx + 14)} ${f(y + h)}q2 -26 20 -38q18 12 20 38`, {
      ink: '#fff',
      w: 1.8,
    }) +
    '</g>' +
    path(arch(r), { ink: C.stoneI }) +
    path(`M${f(x + w / 2)} ${f(y)}V${f(y + h)}M${f(x)} ${f(y + h * 0.45)}H${f(x + w)}`, {
      ink: C.white,
      w: 4,
    }) +
    path(`M${f(x - 20)} ${f(y + h + 5)}h${f(w + 40)}`, { ink: C.stoneI, w: 2 })
  )
}
/** The same window in the night: `k` runs from 0, dawn, to 1, midnight. */
export function night(r: Rect, k: number): string {
  if (k <= 0) return ''
  let stars = ''
  for (let i = 0; i < 9; i++)
    stars += dot(
      r.x + ((i * 37) % 100) * r.w * 0.01,
      r.y + r.h * (0.06 + ((i * 23) % 50) / 100),
      i % 3 ? 1.3 : 2,
      {
        fill: '#fff6d8',
      },
    )
  return see(
    k,
    `<clipPath id="dark"><path d="${arch(r)}"/></clipPath><g clip-path="url(#dark)">` +
      box(r.x, r.y, r.w, r.h, 0, { fill: 'rgba(33,38,78,.86)' }) +
      stars +
      '</g>' +
      path(
        `M${f(r.x + r.w / 2)} ${f(r.y)}V${f(r.y + r.h)}M${f(r.x)} ${f(r.y + r.h * 0.45)}H${f(r.x + r.w)}`,
        {
          ink: '#cfc6d6',
          w: 4,
        },
      ),
  )
}
/** The wall and the bench, right across the window. */
export function walls(
  l: number,
  t: number,
  w: number,
  h: number,
  bench: number,
  joints: readonly number[],
): string {
  const deep = t + h - bench
  let gaps = ''
  for (const x of joints) gaps += `M${f(x)} ${f(bench + 18)}V${f(t + h + 6)}`
  return (
    '<linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e6d3c4"/><stop offset="1" stop-color="#efe0cd"/></linearGradient>' +
    box(l - 10, t - 10, w + 20, h + 20, 0, { fill: 'url(#wall)' }) +
    box(l - 10, bench, w + 20, deep + 10, 0, { fill: '#8b6a63' }) +
    box(l - 10, bench - 3, w + 20, deep > 100 ? 17 : 11, 0, { fill: '#d9c7b4', ink: INK, w: 2.6 }) +
    path(gaps, { ink: '#6f5150', w: 2.6 })
  )
}
