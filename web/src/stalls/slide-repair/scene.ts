// All that is seen in the playground, from what the player has made (specs/stalls/w04-slide-repair.md §2): the slide and who waits on
// it, the protractor over it, the names at the corners, and the bench of level 5.
import { box, oval, path, word } from '../../town-games/draw.ts'
import type { Point } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { tintOf } from './cart.ts'
import { go, type Ground } from './ground.ts'
import { at, BLUE, fade, GREEN, INK, n, OWN, pt, RED, tag, TINTS } from './pen.ts'
import { gull, rider, type Rider } from './riders.ts'
import { apart, lies, pieceAt, STRAIGHT, type Corner, type Slide, type Work } from './rounds.ts'
import {
  ARM,
  benchLens,
  CLEAR,
  cornersOf,
  GRIP,
  gripOn,
  lensSpot,
  nameSpot,
  post,
  spotOf,
} from './spots.ts'
import {
  beams,
  clearTo,
  lens,
  offBody,
  offBox,
  offTool,
  protractor,
  tenOf,
  type Laid,
} from './tool.ts'
import { labelOf, pieceTag, PULL } from './words.ts'
import {
  dashes,
  earth,
  leg,
  pipe,
  ring,
  shade,
  shown,
  sides,
  slide,
  target,
  tower,
  WHOLE,
} from './yard.ts'

export interface Seen {
  readonly slide: Slide
  readonly work: Work
  readonly ground: Ground
  /** Where the protractor is now. */
  readonly tool: Laid
  readonly on: number | null
  readonly held: 'tool' | 'knob' | 'grip' | null
  /** A piece in hand: which, and where. */
  readonly piece: { readonly i: number; readonly at: Point } | null
  /** The corner it would go to. */
  readonly over: number | null
  /** 0 to 1 and back: what waits to be done glows. */
  readonly beat: number
  /** Nobody has touched the protractor yet. */
  readonly idle: boolean
  readonly who: Rider
}

const SIZE = (g: Ground): number => Math.max(14, Math.min(18, 14.5 * Math.sqrt(g.k)))
/** The names at the corners, and where: what a name says of its piece needs more room than its own. */
export function names(s: Seen): { readonly text: string; readonly at: Rect; readonly i: number }[] {
  const { ground: g, slide: d, work: w } = s
  const corners = cornersOf(d, w.steep)
  const taken: Rect[] = []
  return corners.map((_, i) => {
    const pick = d.job === 'build' || (d.job === 'bend' && i === 1) ? null : (w.picks[i] ?? null)
    const text =
      pick === null
        ? labelOf(d, i)
        : corners.length > 1
          ? `${labelOf(d, i)}: ${pieceTag(d.rack[pick] ?? 0)}`
          : pieceTag(d.rack[pick] ?? 0)
    const spot = nameSpot(g, corners, i, text, SIZE(g), taken, s.idle ? s.tool : null)
    taken.push(spot)
    return { text, at: spot, i }
  })
}
/** The gull on its post, in the corner that nobody lands in. */
export function watcher(g: Ground, up = 0, glad = false): string {
  const p = post(g)
  const [w, h] = [11 * g.k, 24 * g.k]
  return (
    box(p.x - w / 2, p.y - h, w, h, 3, { fill: '#a8672f', ink: '#5a3012', w: 2.8 }) +
    at(
      p.x,
      p.y - h - 2,
      `<g transform="scale(${g.land.x > p.x ? 1 : -1} 1)">${gull(up, glad ? 'glad' : 'calm')}</g>`,
      g.k * 0.82,
    )
  )
}
/** Somebody on the slide, or beside it: turned with it, and facing where they go. */
export const seated = (g: Ground, p: Point, who: string, face: 1 | -1, turn = 0): string =>
  `<g transform="translate(${n(p.x)} ${n(p.y)}) rotate(${n(turn)}) scale(${(face * g.k).toFixed(3)} ${g.k.toFixed(3)})">${who}</g>`

/** The slide with its tower, whatever is in its corners. */
export function yard(
  g: Ground,
  d: Slide,
  corners: readonly Corner[],
  mended: readonly boolean[] | null,
): string {
  const end = g.way.at(-1) ?? { x: 0, y: 0 }
  const last = g.way.at(-2) ?? end
  const before = { x: end.x + (last.x - end.x) * 0.22, y: end.y + (last.y - end.y) * 0.22 }
  if (d.job === 'build') {
    const [top, foot] = g.way as [Point, Point]
    return tower(g) + pipe([top, foot], g.thick, WHOLE) + earth(g)
  }
  return shade(g) + tower(g) + leg(before, g) + slide(g, corners, mended)
}
/** SR-18: where the grip goes, and the grip. */
export const gripAt = (g: Ground, d: Slide): Point | null => {
  if (!g.run) return null
  const [top, foot] = g.way as [Point, Point]
  return d.pull === 'foot' ? { x: foot.x, y: g.run.from.y } : { x: g.run.from.x, y: top.y }
}
function pull(p: Point, across: boolean, held: boolean): string {
  const r = GRIP
  const arrow = (s: 1 | -1): string =>
    at(
      p.x + (across ? s * (r + 9) : 0),
      p.y + (across ? 0 : s * (r + 9)),
      path('M-4 -8L5 0L-4 8Z', { fill: BLUE, ink: '#123f6e', w: 2.6 }),
      1,
      across ? (s === 1 ? 0 : 180) : s * 90,
    )
  return (
    arrow(1) +
    arrow(-1) +
    oval(p.x, p.y + 3, r, r, { fill: '#123f6e', w: 0 }) +
    oval(p.x, p.y, r, r, { fill: held ? '#9fd0f7' : BLUE, ink: INK, w: 3.6 }) +
    word(p.x, p.y + 5.6, 16, PULL, held ? INK : '#fff')
  )
}
function groove(g: Ground, d: Slide): string {
  if (!g.run) return ''
  const { from, to } = g.run
  const line = `M${pt(from)}L${pt(to)}`
  const grip = gripAt(g, d)
  const at0 = d.pull === 'foot' ? g.way[1] : { x: g.tower.x + g.tower.w, y: g.tower.y + 6 }
  return (
    path(line, { ink: '#a9782c', w: 13 }) +
    path(line, { ink: '#dfb566', w: 8 }) +
    (grip && at0
      ? path(`M${pt(at0)}L${pt(grip)}`, { w: 10 }) +
        path(`M${pt(at0)}L${pt(grip)}`, { ink: BLUE, w: 5 })
      : '')
  )
}

/** What is under the protractor. */
export function under(s: Seen): string {
  const { ground: g, slide: d, work: w } = s
  const corners = cornersOf(d, w.steep)
  const reach = (i: number): number => (s.on === i ? g.r + 7 : g.miss)
  const face = g.face
  return (
    watcher(g) +
    yard(g, d, corners, null) +
    (d.job === 'build' ? groove(g, d) : '') +
    seated(g, g.seat, rider(s.who), face) +
    (d.job === 'build'
      ? ''
      : corners.map((c, i) => (s.on === i ? '' : sides(spotOf(g, i), c, reach(i), 12))).join(''))
  )
}
/** The protractor, what is drawn on over it, and the names beside it. */
export function over(s: Seen): string {
  const { ground: g, slide: d, work: w, tool: t } = s
  const corners = cornersOf(d, w.steep)
  const c = s.on === null ? undefined : corners[s.on]
  const how = lies(c, { on: s.on, turn: t.turn })
  const good = how === 'good' && c !== undefined
  const glass = good && d.level === 5
  const inHand = s.held === 'tool'
  const waits = (i: number): boolean => s.over === i || (s.piece !== null && s.over === null)
  let out = corners
    .map((_, i) =>
      s.on === i
        ? ''
        : target(
            spotOf(g, i),
            13,
            waits(i) || inHand || s.idle ? (s.over === i ? 1.5 : s.beat) : 0,
          ),
    )
    .join('')
  out += protractor(t, g.r, {
    marks: d.level === 5 ? 1 : 5,
    deg: good ? c.deg : null,
    held: s.held === 'knob',
    looked: glass ? tenOf(c.deg) : null,
  })
  if (c && s.on !== null) out += through(t, spotOf(g, s.on), c, g.r)
  if (s.on !== null && s.piece && waits(s.on))
    out += oval(t.x, t.y, 20 + s.beat * 5, 20 + s.beat * 5, { ink: GREEN, w: 5 })
  const all =
    inHand || s.held === 'grip' ? [] : names(s).filter((l) => offBox(t, g.r, l.at) >= CLEAR)
  for (const l of all) {
    const pick = d.job === 'bend' && l.i === 1 ? null : (w.picks[l.i] ?? null)
    const tint = pick === null ? null : TINTS[pick % TINTS.length]
    const edge = tint ? tint[1] : '#c8322a'
    if (s.on !== l.i) out += stem(l.at, spotOf(g, l.i), edge)
    out += tag(
      l.at.x + l.at.w / 2,
      l.at.y + l.at.h / 2,
      l.text,
      SIZE(g),
      tint ? { edge, ink: tint[2] } : { edge },
    )
  }
  if (glass && s.held !== 'tool') {
    const spot = lensSpot(
      g,
      t,
      lensR(g),
      c.deg,
      all.map((l) => l.at),
    )
    out += join(spot.at, spot.r, t, g.r, c.deg) + lens(spot.at, spot.r, t, g.r, c.deg, 'sr-lens')
  }
  const grip = d.job === 'build' ? gripAt(g, d) : null
  if (grip) out += pull(grip, d.pull === 'foot', s.held === 'grip')
  if (s.idle && s.held === null) out += pointer(s, corners)
  return out
}
/** SR-02: the sides of the corner over the protractor: off its numbers, and then to its rim. */
function through(t: Laid, v: Point, c: Corner, r: number): string {
  return [c.from, c.to]
    .filter((d) => apart(d, t.turn) > 3 && offBody(t, r, go(v, d, r * 0.8)) === 0)
    .map(
      (d) =>
        dashes(go(v, d, 12), go(v, d, clearTo(t, r, d))) +
        mark(go(v, d, r * 0.91), go(v, d, r + 10)),
    )
    .join('')
}
/** From a name to the corner it is the name of. */
function stem(b: Rect, v: Point, edge: string): string {
  const from = {
    x: Math.max(b.x + 12, Math.min(b.x + b.w - 12, v.x)),
    y: Math.max(b.y + 7, Math.min(b.y + b.h - 7, v.y)),
  }
  const far = Math.hypot(v.x - from.x, v.y - from.y)
  const [x, y] = [(v.x - from.x) / far, (v.y - from.y) / far]
  const tip = { x: v.x - x * 20, y: v.y - y * 20 }
  return far < 30
    ? ''
    : path(
        `M${n(from.x - y * 7)} ${n(from.y + x * 7)}L${pt(tip)}L${n(from.x + y * 7)} ${n(from.y - x * 7)}Z`,
        { fill: '#fffaf0', ink: edge, w: 2.8 },
      )
}
const mark = (a: Point, b: Point): string =>
  path(`M${pt(a)}L${pt(b)}`, { ink: '#fff', w: 6.4 }) +
  path(`M${pt(a)}L${pt(b)}`, { ink: RED, w: 3.8 })
export const lensR = (g: Ground): number =>
  Math.max(46, Math.min(98, Math.min(g.scene.w, g.scene.h) * 0.2))
/** The lines from the rim to the glass, unless they would lie across the numbers. */
function join(at0: Point, rl: number, t: Laid, r: number, deg: number): string {
  const f = go(t, t.turn + deg, r + 3)
  for (let k = 0.15; k < 1; k += 0.1)
    if (offBody(t, r, { x: f.x + (at0.x - f.x) * k, y: f.y + (at0.y - f.y) * k }) <= 0) return ''
  return beams(at0, rl, t, r, deg)
}
/** SR-03: from the protractor to the first corner that is to be measured. */
function pointer(s: Seen, corners: readonly Corner[]): string {
  const v = spotOf(s.ground, 0)
  void corners
  const d = Math.hypot(v.x - s.tool.x, v.y - s.tool.y)
  if (d < 70) return ''
  const a = (Math.atan2(v.y - s.tool.y, v.x - s.tool.x) * 180) / Math.PI
  // From the edge of the protractor on, so that no number is under it.
  const dir = -a
  let edge = 12
  while (edge < d && offTool(s.tool, s.ground.r, go(s.tool, dir, edge)) < 3) edge += 3
  const from = Math.max(12, Math.min(edge, d - 46)) + s.beat * 4
  const long = Math.max(26, Math.min(70, d - from - 18))
  return at(
    s.tool.x,
    s.tool.y,
    path(
      `M${n(from)} -8H${n(from + long - 22)}V-20L${n(from + long)} 0L${n(from + long - 22)} 20V8H${n(from)}Z`,
      {
        fill: '#2f7ec4',
        ink: '#fff',
        w: 8,
      },
    ) +
      path(
        `M${n(from)} -8H${n(from + long - 22)}V-20L${n(from + long)} 0L${n(from + long - 22)} 20V8H${n(from)}Z`,
        {
          fill: '#2f7ec4',
          ink: '#0d4475',
          w: 3.6,
        },
      ),
    1,
    a,
  )
}
/** A piece in hand, a little over the finger. */
export function inHand(s: Seen): string {
  if (!s.piece) return ''
  const deg = s.slide.rack[s.piece.i] ?? 0
  const tint = TINTS[s.piece.i % TINTS.length] ?? TINTS[0]
  const { at: p } = s.piece
  const k = s.ground.k
  return (
    at(p.x, p.y + 20, shown(deg, 104 * k, 76 * k, tint)) +
    tag(p.x, p.y - 66 * k, `${String(deg)}°`, 19, { edge: tint[1], ink: tint[2] })
  )
}

/** SR-20: the bench. */
export function bench(s: Seen): string {
  const { ground: g, work: w } = s
  const { scene: c, thick } = g
  const { at: v, r } = g.bench
  const bend = w.bend
  const held = s.held === 'grip'
  const grip = gripOn(g, bend)
  let planks = ''
  for (let y = c.y + 52; y < c.y + c.h - 12; y += 58)
    planks += `M${n(c.x + 4)} ${n(y)}H${n(c.x + c.w - 4)}`
  const bent = bend !== STRAIGHT
  const look = benchLens(g, lensR(g), bend)
  const t = { ...v, turn: 0 }
  // The pipe is as bright as any, and the protractor's marks and numbers lie over it.
  const tube =
    pipe([go(v, 0, r + 56), v, go(v, bend, r + ARM)], thick, OWN) +
    path(`M${pt(go(v, bend, 12))}L${pt(go(v, bend, clearTo(t, r, bend)))}`, { ink: '#fff', w: 3 })
  // It goes round the red dot, either way.
  const turning = (way: 1 | -1): string => {
    const p = go(grip, bend + way * 90, GRIP + 9)
    return at(
      p.x,
      p.y,
      path('M-4 -8L5 0L-4 8Z', { fill: BLUE, ink: '#123f6e', w: 2.6 }),
      1,
      -(bend + way * 90),
    )
  }
  return (
    box(c.x, c.y, c.w, c.h, 16, { fill: '#e3b378', ink: '#6e3c17', w: 4 }) +
    path(planks, { ink: '#c9935a', w: 3.4 }) +
    path(`M${n(c.x + 16)} ${n(c.y + 8)}H${n(c.x + c.w - 16)}`, { ink: '#f2cf9e', w: 4 }) +
    protractor(t, r, {
      marks: 1,
      deg: bend,
      still: true,
      looked: bent ? tenOf(bend) : null,
      inside: { art: tube, deep: thick / 2 },
    }) +
    mark(go(v, bend, r * 0.91), go(v, bend, r + 6)) +
    vise(go(v, 0, r + 26), thick) +
    (bent
      ? beams(look.at, look.r, t, r, bend) + lens(look.at, look.r, t, r, bend, 'sr-bench')
      : '') +
    (bend < STRAIGHT ? turning(-1) : '') +
    turning(1) +
    at(
      grip.x,
      grip.y,
      oval(0, 3, GRIP, GRIP, { fill: '#123f6e', w: 0 }) +
        oval(0, 0, GRIP + (bent ? 0 : s.beat * 2), GRIP + (bent ? 0 : s.beat * 2), {
          fill: held ? '#9fd0f7' : BLUE,
          ink: INK,
          w: 3.6,
        }) +
        word(0, 5.6, 16, PULL, held ? INK : '#fff'),
    )
  )
}
/** What holds the arm that stays: two jaws and a screw, on a foot. */
function vise(p: Point, thick: number): string {
  const h = thick / 2
  const steel = { fill: '#8a97a8', ink: INK, w: 3.4 }
  return (
    path(`M${n(p.x)} ${n(p.y - h - 14)}v-15M${n(p.x - 12)} ${n(p.y - h - 30)}h24`, { w: 7 }) +
    path(`M${n(p.x - 12)} ${n(p.y - h - 30)}h24`, { ink: '#dfe5ec', w: 2.4 }) +
    box(p.x - 15, p.y - h - 17, 30, 17, 4, steel) +
    path(`M${n(p.x - 15)} ${n(p.y + h)}h30l7 24h-44Z`, steel)
  )
}
/** Its pieces in their corners, `down` from over the gap, with their bolts turned so far. One that doesn't fit is held by one end
 * only, and its other end sticks out past the slide. */
export const fitted = (
  s: Pick<Seen, 'slide' | 'work' | 'ground'>,
  i: number,
  down: number,
  bolts: number,
): string => {
  const { ground: g } = s
  const c = s.slide.corners[i] as Corner
  const v = spotOf(g, i)
  const deg = pieceAt(s.slide, s.work, i)
  const on = endOf(c, deg)
  const fits = deg === c.deg
  const lift = { x: v.x, y: v.y - (1 - down) * 70 * g.k }
  return fade(
    Math.min(1, down * 3),
    pipe(
      [go(lift, c.from, g.miss), lift, go(lift, on, g.miss * (fits ? 1 : OUT))],
      g.thick,
      tintOf(s.slide, s.work, i),
    ) +
      ring(go(lift, c.from, g.miss), c.from, g.thick, bolts) +
      (fits ? ring(go(lift, on, g.miss), on, g.thick, bolts) : ''),
  )
}
/** How much farther a piece that doesn't fit sticks out. */
export const OUT = 1.55
/** Where a piece of `deg` lets whoever comes from above go on to. */
export const endOf = (c: Corner, deg: number): number => {
  const sense = (((c.to - c.from) % 360) + 360) % 360 < 180 ? 1 : -1
  return (((c.from + sense * deg) % 360) + 360) % 360
}
