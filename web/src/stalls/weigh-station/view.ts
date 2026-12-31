// Weigh Station up close (specs/stalls/w04-weigh-station.md): a hilly road in the fog with trucks stuck somewhere on it, a card for
// each, and a tow truck to every card, to be sent to the dip where its truck will roll.
import { CAST } from '../../places/port-ledger/cast.js'
import { widthOf } from '../bakery/view/writing.js'
import { box, line, oval, path } from '../../town-games/draw.ts'
import { ease, lerp, type Finger, type Key, type Point, type Step } from '../../town-games/stage.ts'
import type { Judged, Kind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { arrow, confetti, GIVEN, MADE, move, plaque, sign, TERM, words } from '../shop/look.ts'
import { comma } from '../shop/tens.ts'
import { art } from './lessons.ts'
import {
  about,
  between,
  dipSign,
  fog,
  hills,
  leans,
  marker,
  pennant,
  station,
  puddle,
  signWide,
  topSign,
  topWide,
  trees,
  xAt,
  yAt,
  type Green,
  type Lie,
} from './road.ts'
import {
  caught,
  dipsOf,
  roadOf,
  ROUNDS,
  rollsTo,
  shown,
  side,
  stepOf,
  topOf,
  type Stuck,
} from './rounds.ts'
import {
  axles,
  brolly,
  castaway,
  duck,
  map,
  PAINT,
  rope,
  splash,
  tick,
  tow,
  towBody,
  truck,
  truckBody,
} from './trucks.ts'
import { LABEL, LESSONS, MEANS, NAME, OPENING, RESULT, TOP_OPENING } from './words.ts'

const s1 = (v: number): string => v.toFixed(1)
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const GREENS: readonly Green[] = [
  { back: '#a9d98a', front: '#8fcb74', tuft: '#6cab55' },
  { back: '#9fd381', front: '#7fc067', tuft: '#5d9f49' },
  { back: '#93ca77', front: '#6fb45a', tuft: '#50913f' },
]
const rim = (i: number): string => PAINT[i]?.dark ?? '#8a5426'
const YARD = '#efe4cd'
/** The small words' own ink, and the longer way's. */
const SOFT = '#5a4a3c'
/** How wide a truck is and how much higher the hills may get, in dips, and over how much more room they do. */
const STEEP = { wide: [0.44, 0.14, 600], square: [0.5, 0.4, 380], tall: [0.6, 0.45, 600] } as const

/** Where everything is while it is played with. */
function plan(at: Layout, s: Stuck) {
  const { play, corner, shape, view } = at
  const { dp } = view
  const three = s.roads.length > 1
  const least = 13.2 * dp
  const low = play.y + play.h
  // The cards stand under the road, beside Submit. With three roads they stand beside them instead, but for a narrow window.
  const beside = three && shape !== 'tall'
  const count = s.trucks.length
  const area: Rect = beside
    ? (() => {
        const w = shape === 'wide' ? Math.max(272, corner.w - 12) : 246
        const y = play.y + 6
        const h = (shape === 'wide' ? corner.y : low) - 8 - y
        return { x: play.x + play.w - w, y, w, h }
      })()
    : (() => {
        const h =
          shape === 'wide'
            ? // Where they are narrow each has its two trucks one over the other.
              (corner.x - play.x) / count < 215
              ? play.h * ((s.trucks[0]?.at ?? 0) < 1000 ? 0.32 : 0.4)
              : clamp(play.h * 0.3, 142, 204)
            : shape === 'tall'
              ? clamp(play.h * (three ? 0.32 : 0.36), 150, three ? 268 : 356)
              : 176
        const w = shape === 'wide' ? corner.x - 14 - play.x : play.w
        return { x: play.x, y: low - h - (shape === 'wide' ? 0 : 4), w, h }
      })()
  const gap = 12
  const cards = s.trucks.map((_, i): Rect => {
    if (beside) {
      const h = (area.h - gap * (count - 1)) / count
      return { x: area.x, y: area.y + i * (h + gap), w: area.w, h }
    }
    const w = Math.min(340, (area.w - gap * (count - 1)) / count)
    const x = area.x + (area.w - w * count - gap * (count - 1)) / 2
    return { x: x + i * (w + gap), y: area.y, w, h: area.h }
  })
  /** The part of the window the roads have. */
  const scene: Rect = beside
    ? {
        x: play.x,
        y: play.y,
        w: area.x - 16 - play.x,
        h: low - play.y - (shape === 'wide' ? 4 : 0),
      }
    : { x: play.x, y: play.y, w: play.w, h: area.y - 14 - play.y }
  const size = Math.max(three ? 20 : 23, least)
  const rows = s.roads.length
  const row = scene.h / rows
  const lies = s.roads.map((r, i): Lie => {
    const u = scene.w / (r.dips - 1 + 0.94)
    const foot = size * 1.45 + size * 0.42 + 14
    // An upright window is short of width, so its hills are steeper and its trucks fill more of a dip.
    const [part, steep, over] = STEEP[shape]
    const k = Math.min(three ? 0.74 : 1.12, (u * part) / 84, (row - foot) / (three ? 190 : 200))
    const deep = 84 * k * 0.42
    // What stands on a hilltop has room over it: a truck and its marker.
    const free = row - foot - deep - (three ? 26 : 74 * k + size * 1.6 + 10)
    const high = clamp(free, 24, u * (0.43 + clamp((free - u * 0.43) / over, 0, steep)))
    const spare = three ? 0 : Math.max(0, free - high)
    return {
      x: scene.x + u * 0.47,
      u,
      base: scene.y + (i + 1) * row - foot - spare * 0.3,
      high,
      deep,
      k,
    }
  })
  /** The same road from closer by, with one hill in the middle: for each truck as it rolls, and for the reason (WS-10). */
  const near: Rect = beside && shape === 'wide' ? { ...scene, h: corner.y - 6 - scene.y } : scene
  const close = (dip: number, share: number): Lie => {
    const scene = near
    const u = scene.w * share
    const foot = size * 1.45 + 46
    const base = scene.y + scene.h - foot
    const k = Math.min(1.35, (u * 0.27) / 84, (scene.h - foot) / 250)
    const high = clamp(
      scene.h - foot - 108 * k - size * (beside && shape === 'wide' ? 3.6 : 2.2),
      60,
      u * (shape === 'wide' ? 0.29 : 0.34),
    )
    const over = Math.max(0, scene.h - foot - high - 150 * k - size * 2.4)
    return {
      x: scene.x + (scene.w - u) / 2 - dip * u,
      u,
      base: base - over * 0.3,
      high,
      deep: 84 * k * 0.42,
      k,
    }
  }
  /** Where a card goes to make room for Again, or null where there is only room for the one the reason is about. */
  const after = (i: number, hero: number): Rect | null => {
    const r = cards[i]
    if (shape !== 'wide' || beside || !r) return r ?? null
    const end = view.right - view.safe.right * dp - 306 * dp
    const w = (end - play.x - gap * (count - 1)) / count
    if (w > 128 * dp) return { ...r, x: play.x + i * (Math.min(w, r.w) + gap), w: Math.min(w, r.w) }
    return i === hero ? { ...r, x: play.x, w: Math.min(end - play.x, 300) } : null
  }
  const yard =
    view.bottom -
    (shape === 'wide' ? (beside ? 0 : (view.bottom - area.y) * 0.62) : view.bottom - low - 34)
  return {
    play,
    shape,
    dp,
    least,
    three,
    beside,
    area,
    cards,
    scene,
    size,
    row,
    lies,
    close,
    after,
    yard,
    view,
  }
}
type Plan = ReturnType<typeof plan>

/** What lies about in the yard: spare tyres, a jerrycan and two cones. */
const gear = (() => {
  const tyre = (x: number, y: number): string =>
    path(`M${s1(x - 40)} ${s1(y - 11)}v11a40 12 0 0 0 80 0v-11Z`, { fill: '#3a3644', w: 4 }) +
    oval(x, y - 11, 40, 12, { fill: '#565163', w: 4 }) +
    oval(x, y - 11, 19, 5, { fill: '#26232e', w: 3 })
  const cone = (x: number, y: number): string =>
    path(`M${s1(x - 26)} ${s1(y)}h52v-8h-52Z`, { fill: '#e4573d', w: 4 }) +
    path(`M${s1(x - 18)} ${s1(y - 8)}L${s1(x - 5)} ${s1(y - 62)}h10L${s1(x + 18)} ${s1(y - 8)}Z`, {
      fill: '#ff8a3c',
      w: 4,
    }) +
    path(
      `M${s1(x - 13.4)} ${s1(y - 27)}L${s1(x - 9)} ${s1(y - 45)}h18L${s1(x + 13.4)} ${s1(y - 27)}Z`,
      {
        fill: '#fffaf0',
        w: 3,
      },
    )
  return (
    tyre(-52, 0) +
    tyre(-46, -21) +
    tyre(-54, -42) +
    path('M8 6V-34L20 -46H44V6Z', { fill: '#2f9c93', ink: '#155750', w: 4 }) +
    path('M24 -46V-56H42V-46M16 -26L36 -4M36 -26L16 -4', { ink: '#155750', w: 4 }) +
    cone(84, 4) +
    cone(122, 18)
  )
})()
/** Somebody having a quiet day, over the fog. */
const balloon =
  path('M-9 40L-5 62M9 40L5 62', { ink: '#7d6a55', w: 2.6 }) +
  path('M0 -46C34 -46 42 -8 26 14Q18 28 9 40H-9Q-18 28 -26 14C-42 -8 -34 -46 0 -46Z', {
    fill: '#ffb0a0',
    ink: '#c0705f',
    w: 3.4,
  }) +
  path('M0 -46C14 -40 16 10 4 40H-4C-16 10 -14 -40 0 -46Z', {
    fill: '#fff3da',
    ink: '#c0705f',
    w: 3,
  }) +
  path('M-8 62H8L6 74H-6Z', { fill: '#d9a566', ink: '#8a5426', w: 3 })
/** The sky and the country far behind the road. */
function room({ view: v, play }: Layout): string {
  const [l, r] = [v.left - 10, v.right + 10]
  const w = r - l
  const far = play.y + play.h * 0.42
  const cloud = (x: number, y: number, k: number): string =>
    `<g transform="translate(${s1(x)} ${s1(y)}) scale(${k.toFixed(2)})">` +
    path('M-46 12Q-60 -8 -34 -12Q-30 -34 -6 -28Q12 -42 28 -22Q56 -22 50 12Z', {
      fill: '#fdfeff',
      ink: '#a9cfe2',
      w: 4,
    }) +
    '</g>'
  const ridge = (y: number, high: number, wide: number, off: number, fill: string, ink: string) => {
    const pts: [number, number][] = [[l, v.bottom]]
    for (let x = l; x <= r; x += 14)
      pts.push([
        x,
        y -
          high *
            (0.5 + 0.32 * Math.sin((x + off) / wide) + 0.18 * Math.sin((x + off) / wide / 0.43)),
      ])
    pts.push([r, v.bottom])
    return path(line(pts), { fill, ink, w: 4 })
  }
  return (
    box(l, v.top - 10, w, v.bottom - v.top + 20, 0, { fill: '#bfe6f7', w: 0 }) +
    box(l, far - play.h * 0.2, w, v.bottom - far + play.h * 0.2, 0, { fill: '#d8f0f7', w: 0 }) +
    oval(play.x + play.w * 0.8, play.y + 34, 30, 30, { fill: '#ffe07a', ink: '#eebd45', w: 4 }) +
    cloud(play.x + play.w * 0.17, play.y + play.h * 0.09, 0.9) +
    cloud(play.x + play.w * 0.58, play.y + play.h * 0.06, 0.7) +
    cloud(v.left + 60, play.y + play.h * 0.26, 0.8) +
    ridge(far + 6, 120, 150, 40, '#b9d9d3', '#93bcb6') +
    ridge(far + 60, 90, 110, 260, '#a5d4a6', '#7fb385')
  )
}

interface Work {
  readonly to: readonly (number | null)[]
}
function read(work: unknown, s: Stuck): Work | null {
  if (typeof work !== 'object' || work === null) return null
  const { to } = work as { to?: unknown }
  if (!Array.isArray(to) || to.length !== s.trucks.length) return null
  const all = to as unknown[]
  const fits = all.every(
    (v, i) => v === null || (typeof v === 'number' && dipsOf(roadOf(s, i)).includes(v)),
  )
  return fits ? { to: all as (number | null)[] } : null
}

/** "3,482 is about 3,000", as math, its middle at x, y. */
function sum(
  x: number,
  y: number,
  a: string,
  b: string,
  size: number,
  ink: string,
  other: string,
): string {
  const [l, r] = [widthOf(a, size, 700), widthOf(b, size, 700)]
  const from = x - (l + r + size * 1.1) / 2
  return (
    sign(from + l / 2, y, a, size, ink) +
    about(from + l + size * 0.55, y, size, ink) +
    sign(from + l + size * 1.1 + r / 2, y, b, size, other)
  )
}

/** Where the sign for "is about" is in it. */
const waveIn = (x: number, a: string, b: string, size: number): number =>
  x + (widthOf(a, size, 700) - widthOf(b, size, 700)) / 2

/** What a result shows, each from 0 to 1. */
interface Show {
  clear: number
  /** How far the view has gone from one truck to the next, and back to all of the road. */
  look: number[]
  fret: number[]
  roll: number[]
  out: number[]
  drive: number
  cheer: number
  close: number
  why: number
}
const still = (): Show => ({
  clear: 0,
  look: [],
  fret: [],
  roll: [],
  out: [],
  drive: 0,
  cheer: 0,
  close: 0,
  why: 0,
})
/** Down the hill: slowly, faster, through the dip, and rocking until it stands there. From 1 to 0. */
const ROLL = 0.52
function left(t: number, rock: number): number {
  if (t <= 0) return 1
  if (t >= 1) return 0
  if (t < ROLL) return 1 - (t / ROLL) ** 2.3
  const p = (t - ROLL) / (1 - ROLL)
  return -rock * Math.sin(p * Math.PI * 3) * (1 - p) ** 1.4
}
/** How far beside its dip a tow truck waits, and a truck it caught, in a truck's own lengths. */
const APART = 32

interface Half {
  readonly size: number
  readonly k: number
  readonly fits: boolean
  /** How wide it is. */
  readonly w: number
  readonly px: number
  readonly py: number
  readonly tx: number
  readonly ty: number
  /** What its number is, in small words, and where they go. */
  readonly says: string
  readonly lx: number
  readonly ly: number
}
interface Ride {
  readonly g: SVGGElement
  /** What hangs from it, its look, who stands on it, and its wheels: each alone, because its look seldom changes. */
  readonly body: SVGGElement
  readonly parts: readonly SVGGElement[]
  readonly over: SVGGElement
}
/** A card as it is drawn. The truck is part of `all` for as long as the card stays the size it is. */
interface Card {
  readonly all: string
  readonly truck: string
  readonly where: string
  readonly badge: string
  readonly there: string
  readonly seen: number
}
const NONE: Card = { all: '', truck: '', where: '', badge: '', there: '', seen: 1 }
type Parts = readonly [under: string, look: string, rider: string, wheels: string]
/** Something with wheels: where it stands, how it looks, and what is drawn over it in the scene's own units. */
interface Seat {
  readonly at: string
  readonly parts: Parts
  readonly over?: string
}

function make(shop: Shop): ShopGame<Stuck> {
  const { stage } = shop
  const groups = (n: number, parent?: Element): SVGGElement[] =>
    Array.from({ length: n }, () => stage.group(parent))
  // Three roads at most, each in layers: the land, the ducks and the markers, whoever is under the fog, the fog, the signs on the
  // tops, and who drives there.
  const skyG = stage.group()
  const lands = stage.group()
  const roads = groups(3, lands).map((g) => ({ g, layers: groups(6, g) }))
  const grounds = roads.map(({ layers }) => groups(2, layers[0]))
  const clouds = roads.map(({ layers }) => groups(2, layers[3]))
  const flocks = roads.map(({ layers }) => groups(12, layers[1]))
  const posts = roads.map(({ layers }) => stage.group(layers[1]))
  /** The tow trucks and the trucks: each what it looks like, and what lies over it where it stands. */
  const wheeled = (): Ride[] =>
    groups(3).map((g) => {
      const body = stage.group(g)
      return { g, body, parts: groups(4, body), over: stage.group(g) }
    })
  const [towGs, truckGs] = [wheeled(), wheeled()]
  const yardG = stage.group()
  /** The cards: what is on each, the truck where it moves by itself, and its tick. */
  const cardGs = groups(3).map((g) => ({ g, parts: groups(3, g) }))
  const [heldG, whyG, topG, askG] = groups(4) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  /** A layer is only drawn again when something in it is different, so that a frame costs what moves in it. */
  const drawn = new WeakMap<Element, string>()
  function put(g: Element | undefined, svg: string): void {
    if (!g || drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }
  /** The same for what depends on a few numbers alone: with those as they were, it isn't even worked out. */
  const made = new WeakMap<Element, string>()
  function once(g: Element | undefined, from: readonly unknown[], svg: () => string): void {
    const key = from.join()
    if (!g || made.get(g) === key) return
    made.set(g, key)
    put(g, svg())
  }
  let round: Stuck | null = null
  let work: Work = { to: [] }
  let picked: number | null = null
  let held: { i: number; at: Point; from: Point; moved: boolean; over: number | null } | null = null
  let ended = false
  let ok: readonly boolean[] = []
  let hero = 0
  let show = still()
  /** Seconds since each tow truck was put down. */
  let land: number[] = []
  let ducks: number[][] = []
  let mist = 0
  /** Something has moved: it is drawn once in the next frame, however much of it did. */
  let stale = false

  const now = (): Stuck => {
    if (!round) throw new Error('no round')
    return round
  }
  const p = (): Plan => plan(shop.at(), now())
  const lie = (q: Plan, r: number): Lie => {
    const l = q.lies[r]
    if (!l) throw new Error('no such road')
    return l
  }
  /** A number's place on its road, in dips from the first. */
  const placeOf = (i: number, v: number): number => {
    const r = roadOf(now(), i)
    return (v - r.first) / r.step
  }
  const roadNo = (i: number): number => now().trucks[i]?.road ?? 0

  /** Which row of the road a tow truck stands in: the first in its dip in front, the others behind it. */
  const rowOf = (i: number): number => {
    const to = work.to[i]
    return work.to.filter((v, j) => j < i && v === to && roadNo(j) === roadNo(i)).length
  }
  /**
   * Where a tow truck stands in its dip: how far along from it, and how far up the road. While the fog lifts they all move over a
   * little, to have their hooks where a truck comes to.
   */
  function parked(i: number, l: Lie): { d: number; up: number } {
    const to = work.to[i] ?? 0
    const behind = rowOf(i)
    return {
      d:
        placeOf(i, to) + (lerp(8 - behind * 14, APART - behind * 12, ease(show.clear)) * l.k) / l.u,
      up: l.deep * (0.12 + Math.min(2, behind) * 0.42),
    }
  }
  /** Where a truck comes to rest: on its own hook, or in the puddle. */
  function rests(i: number, l: Lie): { d: number; up: number } {
    const s = now()
    const t = s.trucks[i]
    if (!t) return { d: 0, up: 0 }
    const to = rollsTo(t.at, stepOf(s, i))
    if (ok[i]) {
      const it = parked(i, l)
      return { d: it.d - (68 * l.k) / l.u, up: it.up }
    }
    // Whoever else comes to rest here has the other half of the puddle.
    const same = s.trucks.some(
      (o, j) =>
        j !== i && o.road === t.road && (rollsTo(o.at, stepOf(s, j)) === to || work.to[j] === to),
    )
    const off = same ? (t.at < to ? -APART - 6 : APART + 6) : 0
    return { d: placeOf(i, to) + (off * l.k) / l.u, up: l.deep * 0.2 }
  }
  const begins = (i: number): number => placeOf(i, now().trucks[i]?.at ?? 0)

  /** Something with wheels on the road: `d` dips from the first, `up` from its front edge. */
  function wheels(
    l: Lie,
    dips: number,
    d: number,
    up: number,
    parts: Parts,
    { turn = 0, dy = 0, sx = 1, sy = 1 } = {},
  ): Seat {
    const a = leans(l, d, dips) * 0.8 + turn
    return {
      at: `translate(${s1(xAt(l, d))} ${s1(yAt(l, d, dips) - up + dy)}) rotate(${s1(a)}) scale(${(l.k * sx).toFixed(3)} ${(l.k * sy).toFixed(3)})`,
      parts,
    }
  }

  /** Down to where the grass of a road is seen. */
  const low = (q: Plan, r: number): number => {
    const next = q.lies[r + 1]
    if (next) return next.base - next.high - next.deep
    return Math.min(q.yard, q.shape === 'wide' || q.beside ? q.view.bottom : q.area.y - 6)
  }
  // ── a road and all that is on it ──
  function road(r: number, l: Lie, q: Plan, layers: readonly SVGGElement[]): void {
    const s = now()
    const it = s.roads[r]
    if (!it) return
    const { view, size, three } = q
    const z = ended && r === roadNo(hero) ? show.close : 0
    const mine = s.trucks.map((_, i) => i).filter((i) => roadNo(i) === r)
    const all = dipsOf(it)
    const green = GREENS[three ? r : 1] ?? { back: '', front: '', tuft: '' }
    const { left, right, bottom } = view
    const lies = [Object.values(l), it.dips, r, left, right, bottom, low(q, r)]
    once(
      grounds[r]?.[0],
      lies,
      () =>
        hills(l, it.dips, left - 20, right + 20, bottom + 20, green) +
        trees(l, it.dips, left, right, l.base + size * 2.1, low(q, r), r),
    )
    let land = ''
    const seen = (k: number): boolean => {
      const x = xAt(l, k)
      return x > view.left - 60 && x < view.right + 60
    }
    // Which dips a tow truck in hand could go to, and which one it is over.
    const taken = held?.moved ? held.i : picked
    const open = taken !== null && roadNo(taken) === r && !ended
    for (const [k, at] of all.entries()) {
      if (!seen(k)) continue
      const wet = mine.some(
        (i) => !ok[i] && (show.out[i] ?? 0) > 0 && rollsTo(s.trucks[i]?.at ?? 0, it.step) === at,
      )
      land += puddle(l, k, wet ? 1 : 0)
      const over = held?.over === at && open
      if (open)
        land += path(
          `M${s1(xAt(l, k) - 11 * Math.max(0.7, l.k))} ${s1(l.base - l.deep - 40 * l.k - (over ? 6 : 0))}h${s1(22 * Math.max(0.7, l.k))}l${s1(-11 * Math.max(0.7, l.k))} ${s1(15 * Math.max(0.7, l.k))}Z`,
          { fill: over ? '#ffd23f' : '#fff', ink: MADE, w: 4 },
        )
      const text = comma(at)
      const fits = Math.min(size, (l.u * 0.97) / (text.length * 0.56 + 0.3))
      const its = dipSign(
        xAt(l, k),
        l.base + lerp(8, 12, z),
        at,
        z > 0 ? lerp(fits, size * 1.12, z) : fits,
        three ? rim(r) : '#8a5426',
        over,
        l.u * 0.97,
      )
      // The reason is about two dips: the others' signs would look out from behind the keeper and the cards.
      const far = z > 0 && Math.abs(k - Math.floor(begins(hero)) - 0.5) > 1
      land += far ? `<g opacity="${(1 - z).toFixed(2)}">${its}</g>` : its
    }
    // The station itself, on the level before the first dip, where the window has room for it over the road.
    const roof = l.base - l.high - l.deep
    const tall = Math.min(190, roof - q.play.y - 96 * q.dp)
    if (r === 0 && q.shape === 'wide' && tall > 110 && xAt(l, -1.2) > view.left)
      land += move(xAt(l, -1.2), roof - 2, station, ` scale(${(tall / 170).toFixed(3)})`)
    // Ducks, until something splashes into their puddle.
    for (const [j, off] of (ducks[r] ?? []).entries()) {
      const k = Math.floor(j / 2)
      const at = all[k]
      const g = flocks[r]?.[j]
      const fright = Math.max(
        0,
        ...mine.map((i) =>
          rollsTo(s.trucks[i]?.at ?? 0, it.step) === at ? (show.out[i] ?? 0) : 0,
        ),
      )
      if (fright >= 1 || off === 0 || !seen(k)) {
        put(g, '')
        continue
      }
      const t = fright
      const x = xAt(l, k) + off * l.u * 0.13 + Math.sign(off) * t * l.u * 0.5
      const y = l.base - l.deep * (0.36 + (j % 2) * 0.2) - t * (l.high + 90 * l.k) * 1.2
      const flip = (t > 0 ? off < 0 : off > 0) ? -1 : 1
      put(g, duck(t > 0 ? Math.abs(Math.sin(t * 22)) : null))
      g?.setAttribute(
        'transform',
        `translate(${s1(x)} ${s1(y)}) scale(${(flip * l.k * 0.8).toFixed(3)} ${(l.k * 0.8).toFixed(3)})`,
      )
      g?.setAttribute('opacity', s1(Math.min(1, (1 - t) * 3)))
    }
    for (const g of flocks[r]?.slice(ducks[r]?.length ?? 0) ?? []) put(g, '')
    let out = ''
    // The markers stay where the trucks stopped.
    if (ended && show.clear > 0) {
      const tall = lifts(mine, l, size, z)
      out += `<g opacity="${s1(ease(show.clear))}">`
      for (const i of mine) {
        if (z > 0 && i !== hero && z >= 1) continue
        const d = begins(i)
        const flag =
          three && z < 1
            ? `<g opacity="${(1 - z).toFixed(2)}">${pennant(xAt(l, d), yAt(l, d, it.dips) - l.deep, 74 * l.k, PAINT[i]?.body ?? '')}</g>`
            : ''
        out += `${flag}<g opacity="${(i === hero ? (three ? z : 1) : three ? 0 : 1 - z).toFixed(2)}">${marker(xAt(l, d), yAt(l, d, it.dips) - l.deep, tall.get(i) ?? 0, s.trucks[i]?.at ?? 0, size * lerp(1, 1.12, z), rim(i))}</g>`
      }
      out += '</g>'
    }
    // Those further up the road first.
    const waiting = mine
      .filter((i) => work.to[i] !== null && !(held?.moved && held.i === i))
      .toSorted((a, b) => rowOf(b) - rowOf(a))
    // Under the fog until it has gone; from then on a truck comes past in front of the tow trucks.
    const thick = !ended || show.clear < 1
    const loaded =
      ended && show.clear > 0
        ? mine.toSorted((a, b) => (ok[b] ? rowOf(b) : 0) - (ok[a] ? rowOf(a) : 0))
        : []
    const [under, drive] = [layers[2], layers[5]]
    if (under && drive) {
      const seats: [Ride | undefined, Seat | null, Element][] = [
        ...waiting.map((i): [Ride | undefined, Seat, Element] => [
          towGs[i],
          towAt(i, l, it.dips),
          drive,
        ]),
        ...loaded.map((i): [Ride | undefined, Seat | null, Element] => [
          truckGs[i],
          truckAt(i, l, it.dips),
          thick ? under : drive,
        ]),
      ]
      const here = seats.filter(([ride, seat]) => ride && seat)
      const order = here.map(([ride]) => ride?.g)
      if (![...under.children, ...drive.children].every((g, i) => g === order[i])) {
        under.replaceChildren()
        drive.replaceChildren()
      }
      for (const [ride, seat, parent] of here) {
        if (!ride || !seat) continue
        if (ride.g.parentNode !== parent) parent.append(ride.g)
        seat.parts.forEach((part, i) => {
          put(ride.parts[i], part)
        })
        ride.body.setAttribute('transform', seat.at)
        put(ride.over, seat.over ?? '')
      }
    }
    const topped = s.tops && z < 1
    once(layers[4], [topped, ...(topped ? lies : [])], () => {
      const wide = clamp(l.u * 0.36, 26 * q.dp, 84)
      // Its plate is under it. Where that would come down on the dips' own signs, they are both a little higher.
      const plate = Math.min(topWide(LABEL.top, q.least), l.u - 3)
      const longest = signWide(comma(all.at(-1) ?? 0), Math.max(q.least, size))
      const beside = (plate + Math.min(longest, l.u)) / 2 + 3 < l.u / 2
      // A tow truck that waits in a dip would stand before the end of a word as low as that.
      const over = plate + 104 * l.k > l.u
      const high = Math.min(
        l.base - l.high + 9 + wide * 0.36,
        beside ? Infinity : l.base + 4 - q.least * 1.24 - wide * 0.34,
      )
      return topped
        ? Array.from({ length: it.dips - 1 }, (_, k) =>
            topSign(xAt(l, k + 0.5), high, wide, {
              name: LABEL.top,
              size: q.least,
              w: plate,
              over,
            }),
          ).join('')
        : ''
    })
    layers[4]?.setAttribute('opacity', (1 - z).toFixed(2))
    put(grounds[r]?.[1], land)
    put(posts[r], out)
    // The fog is drawn once, and only moves as it lifts.
    const thin = ended ? ease(show.clear) : 0
    clouds[r]?.forEach((g, i) => {
      once(g, [thick, mist, ...(thick ? lies : [])], () =>
        thick ? (fog(l, it.dips, r * 3 + mist)[i] ?? '') : '',
      )
      g.setAttribute('transform', `translate(${s1((i ? -1 : 1) * thin * 46)} ${s1(-thin * 58)})`)
    })
    layers[3]?.setAttribute('opacity', (1 - thin).toFixed(2))
  }
  /** How high each marker's plate is, so that none lies over another. */
  function lifts(mine: readonly number[], l: Lie, size: number, z: number): Map<number, number> {
    const up = new Map<number, number>()
    const s = now()
    const placed: { x: number; w: number; y: number }[] = []
    for (const i of mine) {
      const d = begins(i)
      const dips = roadOf(s, i).dips
      const x = xAt(l, d)
      const w = signWide(comma(s.trucks[i]?.at ?? 0), size)
      let high = 62 * l.k
      const y = (h: number): number => yAt(l, d, dips) - l.deep - h
      while (
        z === 0 &&
        placed.some(
          (o) => Math.abs(o.x - x) < (o.w + w) / 2 + 4 && Math.abs(o.y - y(high)) < size * 1.6,
        )
      )
        high += 6
      placed.push({ x, w, y: y(high) })
      up.set(i, high)
    }
    return up
  }
  /** How far a caught pair has driven off, in dips. */
  const gone = (i: number, l: Lie, dips: number): number => {
    const t = clamp(show.drive * 1.5 - (now().trucks.length - 1 - i) * 0.16, 0, 1)
    return t * t * (dips + (260 * l.k) / l.u)
  }
  function towAt(i: number, l: Lie, dips: number): Seat {
    const it = parked(i, l)
    const off = gone(i, l, dips)
    const d = it.d + off
    const lit = picked === i
    const t = land[i] ?? 1
    const dip = t < 0.4 ? Math.sin((t / 0.4) * Math.PI * 2.5) * (1 - t / 0.4) * 0.16 : 0
    const out = show.out[i] ?? 0
    const roll = show.roll[i] ?? 0
    const glad = ok[i] === true && out > 0.2
    const lost = ended && ok[i] === false && out > 0.15
    const hook = ok[i] ? hookAt(i) : ([-39, -34 + (lost ? 2 : 0)] as const)
    // Everything on it comes down a little after its wheels do.
    const jolt = ok[i] && out > 0 && out < 1 ? Math.sin(out * 18) * (1 - out) * 3 : 0
    const inner = [
      (lit ? glow() : '') + rope(...hook),
      towBody(i, glad ? 'glad' : 'calm'),
      '',
      axles(off * l.u * 4) + (lost ? map : ''),
    ] as const
    // It backs up a little as its truck comes.
    const ready = ok[i] && roll > 0 && out < 1 ? Math.sin(Math.min(1, roll * 2) * Math.PI) * 3 : 0
    return wheels(l, dips, d + (ready * l.k) / l.u, it.up, inner, {
      turn: jolt,
      dy: (lit ? -10 * l.k : 0) - hops(off),
      sx: 1 + dip,
      sy: 1 - dip,
    })
  }
  const hops = (off: number): number => Math.abs(Math.sin(off * 14)) * Math.min(1, off * 3) * 5
  /** Its hook, on its own drawing: hanging, swinging as the truck comes, and then fast to its nose. */
  function hookAt(i: number): readonly [number, number] {
    const out = show.out[i] ?? 0
    const swing = (show.roll[i] ?? 0) > 0 ? Math.sin((show.roll[i] ?? 0) * 26) * 9 : 0
    const hang = [-39 + swing, -34 - Math.abs(swing) * 0.2] as const
    if (out <= 0) return hang
    const t = ease(Math.min(1, out * 4))
    return [lerp(hang[0], -36, t), lerp(hang[1], -26, t)]
  }
  function truckAt(i: number, l: Lie, dips: number): Seat | null {
    const s = now()
    const t = s.trucks[i]
    if (!t) return null
    const step = stepOf(s, i)
    const start = begins(i)
    const end = rests(i, l)
    const [fret, roll, out] = [show.fret[i] ?? 0, show.roll[i] ?? 0, show.out[i] ?? 0]
    const f = left(roll, ok[i] ? 0.12 : 0.24)
    const off = ok[i] ? gone(i, l, dips) : 0
    const d = end.d + (start - end.d) * f + off
    // One that has driven off is at its place again when the reason comes, to be looked at.
    const again = ok[i] && show.close > 0
    if (again) return null
    // Near a top the road is almost level: it leans the way it is going to go.
    const to = side(t.at, step) < 0 ? -1 : 1
    const lean = to * 5 * (1 - Math.min(1, roll * 3))
    const shiver = fret > 0 && fret < 1 ? Math.sin(fret * 40) * 2.4 : 0
    const up = lerp(l.deep * 0.3, end.up, 1 - Math.abs(f))
    const hung = ok[i] ? ease(Math.min(1, out * 3)) : 0
    const leap = Math.min(1, (out - 0.35) / 0.35)
    const inner = [
      '',
      (fret === 0 && roll === 0 ? puffs() : '') +
        truckBody(i, ok[i] && out > 0.3 ? 'glad' : 'worried', !ok[i] && out > 0.35),
      !ok[i] && out > 0.35
        ? `<g transform="translate(-14 ${s1(-53 - 26 * Math.sin(leap * Math.PI))})">${castaway(i, clamp((out - 0.35) / 0.5, 0, 1))}</g>`
        : '',
      axles(((d - start) * l.u * 5.7) / l.k),
    ] as const
    const sunk = ok[i] ? 0 : ease(Math.min(1, out * 4)) * 7 * l.k
    const seat = wheels(l, dips, d, up, inner, {
      turn: lean + shiver - hung * 9,
      dy: sunk - hung * 3 * l.k - hops(off),
    })
    let s0 = ''
    if (!ok[i] && out > 0) {
      const [x, y] = [xAt(l, end.d), yAt(l, end.d, dips) - end.up + sunk]
      s0 +=
        // The water comes over its wheels.
        path(
          `M${s1(x - 50 * l.k)} ${s1(y)}q${s1(12 * l.k)} ${s1(-13 * l.k)} ${s1(25 * l.k)} ${s1(-6 * l.k)}t${s1(25 * l.k)} 0t${s1(25 * l.k)} 0t${s1(25 * l.k)} ${s1(6 * l.k)}q${s1(-50 * l.k)} ${s1(12 * l.k)} ${s1(-100 * l.k)} 0Z`,
          { fill: '#6cc3ea', ink: '#2f7ea6', w: 2.6 },
        ) +
        `<g transform="translate(${s1(x)} ${s1(y)}) scale(${l.k.toFixed(3)})">${splash(out * 1.35)}</g>`
    }
    // Its card has one as well, for when the view has gone on and the keeper stands before it.
    if (ok[i] && out > 0.25 && off < 0.05 && xAt(l, end.d) > shop.at().play.x) {
      const pop = Math.min(1, (out - 0.25) * 4)
      s0 += `<g transform="translate(${s1(xAt(l, end.d) + 34 * l.k)} ${s1(yAt(l, end.d, dips) - end.up - 86 * l.k)}) scale(${(pop * (1 + 0.5 * Math.sin(pop * Math.PI))).toFixed(2)})">${tick(Math.max(15, 17 * l.k))}</g>`
    }
    return { ...seat, over: s0 }
  }
  /** What comes out of a truck that won't go. */
  const puffs = (): string =>
    oval(45, -38, 5, 4.4, { fill: '#e9edf2', ink: '#8b93a3', w: 2 }) +
    oval(52, -48, 7, 6, { fill: '#e9edf2', ink: '#8b93a3', w: 2 })
  const glow = (): string =>
    box(-52, -76, 106, 84, 16, { fill: 'rgba(255,255,255,.55)', ink: MADE, w: 4 })

  // ── the cards (WS-02, WS-04) ──
  /**
   * A card's two halves, the truck and its tow truck: beside each other or one over the other, each with its writing under it or
   * beside it. Whichever leaves the pictures biggest, with letters that can be read (SH-31). The words that say what a number is
   * stand over it; only a card too small for that has the shorter ones, or has them before it.
   */
  function halves(r: Rect, digits: number, q: Plan): readonly [Half, Half] {
    const [x, y, w, h] = [r.x + 9, r.y + 10, r.w - 18, r.h - 18]
    const chars = digits + 2
    const across: readonly [Rect, Rect] = [
      { x, y, w: w * 0.45, h },
      { x: x + w * 0.45, y, w: w * 0.55, h },
    ]
    const down: readonly [Rect, Rect] = [
      { x, y, w, h: h / 2 },
      { x, y: y + h / 2, w, h: h / 2 },
    ]
    const [long, short] = [
      [LABEL.from, LABEL.to],
      [LABEL.near, LABEL.till],
    ] as const
    const ways = (
      [
        [across, true, long, true],
        [across, false, long, true],
        [down, true, long, true],
        [down, false, long, true],
        [across, true, short, true],
        [down, true, short, false],
      ] as const
    ).map(([[a, b], under, [from, to], over]) => {
      const one = { chars, q, under, over }
      const both = Math.min(
        half(a, { ...one, own: digits, says: from }).k,
        half(b, { ...one, own: chars, says: to }).k,
      )
      const { size } = half(b, { ...one, own: chars, says: to })
      return {
        two: [
          half(a, { ...one, own: digits, says: from }, both, size),
          half(b, { ...one, own: chars, says: to }, both, size),
        ] as const,
        // The longer words are worth a smaller picture, as long as what is taken hold of can be seen well.
        less: from === LABEL.from && both * 90 > q.least * 1.8 ? 0 : 1,
      }
    })
    const good = ({ two: [a, b], less }: (typeof ways)[number]): number =>
      Math.min(b.k, b.size / 28) - less - (a.fits && b.fits ? 0 : 9)
    return ways.reduce((best, way) => (good(way) > good(best) + 0.02 ? way : best)).two
  }
  /**
   * Half a card: where its picture and its writing go. Its letters and its picture are as big as the other half's: `chars` is
   * the longer one's. `says`: what its number is, `over` it or before it.
   */
  function half(
    r: Rect,
    how: {
      readonly chars: number
      readonly q: Plan
      readonly under: boolean
      readonly over: boolean
      readonly own: number
      readonly says: string
    },
    k0?: number,
    size0?: number,
  ): Half {
    const { chars, q, under, over, own, says } = how
    const most = Math.max(31, q.least)
    const say = q.least
    const tall = over ? say * 1.15 : 0
    // Where the number is under its picture it leaves that room as well.
    const high = under ? Math.max(q.least, (r.h - tall) * 0.32) : most
    const size =
      size0 ?? clamp((under ? r.w : r.w * 0.6) / (chars * 0.6), q.least, Math.min(most, high))
    const wide = own * size * 0.57
    const pic = under ? r.w : r.w - chars * size * 0.57 - 8
    // What the words and the number take together.
    const deep = size * 1.76 + tall
    const k = k0 ?? Math.min(1.4, (r.h - (under ? deep : 6)) / 76, (pic - 4) / 90)
    const long = widthOf(says, say, 700)
    const before = over ? 0 : long + 4
    const fits =
      wide + before <= r.w + 2 &&
      k > 0.2 &&
      long <= (under ? r.w : r.w - pic) + 2 &&
      (under || deep <= r.h + 4)
    if (!under) {
      const [tx, ty] = [r.x + pic + (r.w - pic) / 2, r.y + r.h / 2 + say * 0.42]
      return {
        ...{ size, k, fits, says, tx, ty, lx: tx },
        w: chars * size * 0.57,
        px: r.x + pic / 2,
        py: r.y + r.h / 2 + 36 * k,
        ly: ty - size * 0.72 - say * 0.68,
      }
    }
    // The two of them together in the middle of it.
    const low = r.y + r.h - Math.max(0, r.h - 76 * k - deep) / 2
    const tx = r.x + r.w / 2 + before / 2
    return {
      ...{ size, k, fits, says, tx },
      w: over ? r.w : wide,
      px: r.x + r.w / 2,
      py: low - deep,
      ty: low - size * 0.98,
      lx: over ? tx : tx - wide / 2 - 4 - long / 2,
      ly: over ? low - size * 1.7 - say * 0.66 : low - size * 0.98,
    }
  }
  /** Once the reason comes, the cards make room for Again, and say what was sent where. */
  /** WS-24: the signs that a tap says the meaning of, where each is now, and whose card it is on: -1 is the result's plate. */
  type Sign = 'about' | 'umbrella'
  let signs: { readonly what: Sign; readonly i: number; readonly at: Point }[] = []
  /** The one whose meaning is up. */
  let asked: { readonly what: Sign; readonly i: number } | null = null
  /** A sign under a finger: with room for one round it, but not on the empty place beside ≈, where a truck goes. */
  function signAt(a: Point): { readonly what: Sign; readonly i: number } | null {
    const { dp } = p()
    return (
      signs.find(({ what, at }) => {
        const reach = 26 * dp
        // Over ≈ is the middle of the card, and a tap there takes the tow truck.
        const up = what === 'about' ? 15 * dp : reach
        const right = what === 'about' ? Math.max(20 * dp, 14) : reach
        return a.x > at.x - reach && a.x < at.x + right && a.y > at.y - up && a.y < at.y + reach
      }) ?? null
    )
  }
  /** WS-24: says what a sign means, on a slip over it, until the next touch. */
  function ask(a: Point): boolean {
    const it = signAt(a)
    if (!it) return false
    asked = { what: it.what, i: it.i }
    shop.play('press')
    shop.say(MEANS[it.what].told)
    draw()
    shop.stage.wake()
    return true
  }
  function hush(): void {
    if (!asked) return
    asked = null
    stale = true
    shop.stage.wake()
  }
  function slip(q: Plan): string {
    const on = asked && signs.find((s) => s.what === asked?.what && s.i === asked.i)
    if (!on) return ''
    const size = Math.max(q.least, 16 * q.dp)
    const { shown, told } = MEANS[on.what]
    const text = on.what === 'about' ? shown : told.replace(/\.$/, '')
    const lead = on.what === 'about' ? size * 1.2 : 0
    const w = widthOf(text, size, 700) + lead + size * 1.4
    const h = size * 2
    const { view } = q
    const x = clamp(on.at.x - w / 2, view.left + 8 * q.dp, view.right - w - 8 * q.dp)
    const y = on.at.y - 20 * q.dp - h
    const tip = clamp(on.at.x, x + 16, x + w - 16)
    return (
      box(x, y, w, h, 10, { fill: '#fffdf4', ink: '#2b2230', w: 3.5 }) +
      path(`M${s1(tip - 8)} ${s1(y + h - 1)}l8 10l8 -10`, {
        fill: '#fffdf4',
        ink: '#2b2230',
        w: 3.5,
      }) +
      (lead ? about(x + size * 1.1, y + h / 2, size, GIVEN) : '') +
      sign(x + (w + lead) / 2, y + h / 2, text, size, GIVEN)
    )
  }
  function done(i: number, q: Plan): Card {
    const s = now()
    const [from, to, t] = [q.cards[i], q.after(i, hero), s.trucks[i]]
    if (!from || !t) return NONE
    const z = ease(Math.min(1, show.close * 1.6))
    if (!to && z >= 1) return NONE
    const end = to ?? from
    const r: Rect = {
      x: lerp(from.x, end.x, z),
      y: lerp(from.y, end.y, z),
      w: lerp(from.w, end.w, z),
      h: lerp(from.h, end.h, z),
    }
    const sent = work.to[i] ?? 0
    // A card that is taller than wide has it on two lines, as it had it before.
    const two = r.h > r.w * 1.15
    const long = comma(sent).length + (two ? 1.7 : comma(t.at).length + 2.6)
    const size = clamp((r.w - 20) / (long * 0.58), q.least, two ? 36 : 32)
    const deep = size * (two ? 2.5 : 1.3)
    const k = Math.min(1.9, (r.h - deep - 34) / 74, (r.w - (two ? 34 : 50)) / 100)
    const spare = Math.max(0, r.h - 34 - deep - 74 * k)
    const y = r.y + r.h - 12 - size * 0.62 - spare * 0.45
    signs.push({
      what: 'about',
      i,
      at: { x: waveIn(r.x + r.w / 2, two ? '' : comma(t.at), comma(sent), size), y },
    })
    if (!ok[i]) signs.push({ what: 'umbrella', i, at: { x: r.x + r.w - 13, y: r.y + 13 } })
    const all =
      plaque(r.x, r.y, r.w, r.h, '#fffaf0', rim(i)) +
      box(r.x + 5, r.y + 5, r.w - 10, 7, 3.5, { fill: PAINT[i]?.body ?? '', w: 0 }) +
      (two
        ? sign(r.x + r.w / 2, y - size * 1.2, comma(t.at), size, GIVEN) +
          sum(r.x + r.w / 2, y, '', comma(sent), size, GIVEN, MADE)
        : sum(r.x + r.w / 2, y, comma(t.at), comma(sent), size, GIVEN, MADE))
    return {
      all,
      truck: truck(i, ok[i] ? 'glad' : 'worried'),
      where: `translate(${s1(r.x + r.w / 2)} ${s1(y - deep + size * 0.55)}) scale(${k.toFixed(3)})`,
      badge: ok[i] ? tick(19) : brolly(19),
      there: `translate(${s1(r.x + r.w - 13)} ${s1(r.y + 13)})`,
      seen: to ? 1 : 1 - z,
    }
  }
  function card(i: number, q: Plan): Card {
    const s = now()
    if (ended && show.close > 0) return done(i, q)
    const r = q.cards[i]
    const t = s.trucks[i]
    if (!r || !t) return NONE
    const c = PAINT[i]
    const digits = comma(t.at).length
    const [ha, hb] = halves(r, digits, q)
    const size = Math.min(ha.size, hb.size)
    const to = work.to[i] ?? null
    const lit = picked === i || (held?.moved === true && held.i === i)
    const out = show.out[i] ?? 0
    const home = to === null && !(held?.moved && held.i === i)
    const lifted = picked === i && home
    let s0 =
      plaque(r.x, r.y, r.w, r.h, lit ? '#fff7cf' : '#fffaf0', lit ? MADE : c?.dark) +
      box(r.x + 5, r.y + 5, r.w - 10, 7, 3.5, { fill: c?.body ?? '', w: 0 }) +
      move(ha.px, ha.py, truck(i), ` scale(${ha.k.toFixed(3)})`) +
      // On a sign like the ones along the road: that is where on it the truck is.
      dipSign(ha.tx, ha.ty - size * 0.72, t.at, size, c?.dark ?? '', false, ha.w) +
      sign(ha.lx, ha.ly, ha.says, q.least, SOFT)
    // Where its tow truck is parked, for as long as it is here.
    const bay = { w: 96 * hb.k, h: 74 * hb.k }
    s0 += home
      ? move(
          hb.px,
          hb.py - (lifted ? 8 : 0),
          tow(i),
          ` scale(${(hb.k * (lifted ? 1.08 : 1)).toFixed(3)})`,
        )
      : box(hb.px - bay.w / 2, hb.py - bay.h + 4, bay.w, bay.h, 10, {
          fill: 'rgba(120,100,70,.08)',
          ink: '#cbb893',
          w: 3,
          more: 'stroke-dasharray="8 8"',
        })
    const wide = (digits + 1.9) * size * 0.56
    const x = hb.tx - wide / 2
    const gap = (digits + 0.2) * size * 0.56
    signs.push({ what: 'about', i, at: { x: x + size * 0.3, y: hb.ty } })
    s0 +=
      about(x + size * 0.3, hb.ty, size, GIVEN) +
      sign(
        // Over the empty place itself, not over the sign before it.
        hb.ly === hb.ty ? hb.lx : x + size + gap / 2,
        hb.ly,
        hb.says,
        q.least,
        SOFT,
      )
    s0 +=
      to === null
        ? box(x + size, hb.ty - size * 0.56, gap, size * 1.12, 7, {
            fill: '#fff',
            ink: '#a99a80',
            w: 3,
            more: 'stroke-dasharray="6 6"',
          })
        : sign(x + size + gap / 2, hb.ty, comma(to), size, MADE)
    if (!ended || out <= 0.25) return { ...NONE, all: s0 }
    const pop = Math.min(1, (out - 0.25) * 4)
    return {
      ...NONE,
      all: s0,
      badge: ok[i] ? tick(19) : brolly(19),
      there: `translate(${s1(r.x + r.w - 13)} ${s1(r.y + 13)}) scale(${(pop * (1 + 0.6 * Math.sin(pop * Math.PI))).toFixed(2)})`,
    }
  }

  // ── all of it ──
  function draw(): void {
    stale = false
    const s = now()
    const q = p()
    const { view } = q
    const z = ease(show.close)
    const mine = roadNo(hero)
    roads.forEach(({ g, layers }, r) => {
      if (!s.roads[r]) {
        // What an earlier round had there.
        for (const layer of [layers[2], layers[5]]) layer?.replaceChildren()
        for (const g of [
          ...(grounds[r] ?? []),
          ...(flocks[r] ?? []),
          posts[r],
          ...(clouds[r] ?? []),
          layers[4],
        ]) {
          if (g) made.delete(g)
          put(g, '')
        }
        return
      }
      const hero = ended && z > 0 && r === mine
      const seen = ended && z > 0 && !hero ? 1 - z * 2.5 : 1
      // The road that comes closer comes over the others.
      if (hero && lands.lastElementChild !== g) lands.append(g)
      const from = seen > 0 ? seenFrom(q, r) : null
      if (from) road(r, hero ? between(from, closeUp(q), z) : from, q, layers)
      g.setAttribute('opacity', clamp(seen, 0, 1).toFixed(2))
    })
    const { play } = q
    put(
      skyG,
      play.h > 560 && !q.three
        ? move(play.x + play.w * 0.52, play.y + play.h * (q.shape === 'tall' ? 0.2 : 0.13), balloon)
        : '',
    )
    // It goes with the fog, out of the way of what is shown next.
    skyG.setAttribute('opacity', (1 - show.clear).toFixed(2))
    skyG.setAttribute(
      'transform',
      `translate(${s1(ease(show.clear) * 60)} ${s1(-ease(show.clear) * 90)})`,
    )
    const yard = q.yard
    put(
      yardG,
      yard < view.bottom
        ? box(view.left - 10, yard, view.right - view.left + 20, view.bottom - yard + 20, 0, {
            fill: YARD,
            ink: '#a8926a',
            w: 4,
          }) +
            path(
              Array.from(
                { length: Math.ceil((view.right - view.left) / 130) + 1 },
                (_, i) =>
                  `M${s1(view.left + i * 130 - 30)} ${s1(yard + 4)}l-34 ${s1(view.bottom - yard)}`,
              ).join(''),
              { ink: '#d9c9a8', w: 4 },
            ) +
            // Between the keeper and the buttons.
            (q.shape === 'square'
              ? move(view.left + (view.right - view.left) * 0.42, view.bottom - 34, gear)
              : '')
        : '',
    )
    signs = []
    cardGs.forEach(({ g, parts: [all, truck, badge] }, i) => {
      const c = card(i, q)
      put(all, c.all)
      put(truck, c.truck)
      truck?.setAttribute('transform', c.where)
      put(badge, c.badge)
      badge?.setAttribute('transform', c.there)
      g.setAttribute('opacity', c.seen.toFixed(2))
    })
    put(
      heldG,
      held?.moved === true
        ? move(
            held.at.x - held.from.x,
            held.at.y - held.from.y,
            tow(held.i),
            ` rotate(-5) scale(${carried(q).toFixed(3)})`,
          )
        : '',
    )
    drawWhy(q)
    put(askG, slip(q))
    put(
      topG,
      show.cheer > 0 && show.cheer < 1
        ? move(
            q.play.x + q.play.w / 2,
            view.bottom,
            [0, 0.4]
              .map((later) =>
                confetti(show.cheer * 1.3 + later, q.play.w * 0.96, view.bottom - q.play.y),
              )
              .join(''),
          )
        : '',
    )
  }
  const carried = (q: Plan): number => clamp((q.lies[0]?.k ?? 1) * 1.15, 0.8, 1.2)
  /** With one road the view goes along to each truck as it rolls. With three it stays, and all of them are seen. */
  function seenFrom(q: Plan, r: number): Lie {
    const s = now()
    let l = lie(q, r)
    if (!ended || s.roads.length > 1) return l
    const wide = l
    show.look.forEach((t, i) => {
      const at = s.trucks[i]?.at
      const next = at === undefined ? wide : q.close(Math.floor(placeOf(i, at)), 0.42)
      if (t > 0) l = between(l, next, ease(t))
    })
    return l
  }
  const closeUp = (q: Plan): Lie => {
    const s = now()
    const t = s.trucks[hero]?.at ?? 0
    return q.close(Math.floor(placeOf(hero, t)), q.beside ? 0.76 : 0.66)
  }

  /** WS-10: how far it is to each dip, where the top is, and which side of it the truck was on. */
  function drawWhy(q: Plan): void {
    if (show.why <= 0) {
      put(whyG, '')
      return
    }
    const s = now()
    const t = s.trucks[hero]
    if (!t) return
    const it = roadOf(s, hero)
    const { step } = it
    const l = closeUp(q)
    const { scene, size, least, dp } = q
    const lo = t.at - (t.at % step)
    const hi = lo + step
    const to = rollsTo(t.at, step)
    const which = side(t.at, step)
    const top = topOf(t.at, step)
    const [d0, d] = [placeOf(hero, lo), begins(hero)]
    const [xl, xr, xt, x] = [xAt(l, d0), xAt(l, d0 + 1), xAt(l, d0 + 0.5), xAt(l, d)]
    const crest = l.base - l.high
    const big = size * 1.12
    const lineY = l.base + 12 + big * 0.72
    const pad = signWide(comma(hi), big) / 2 + 7
    const [soft, good] = [SOFT, '#17703a']
    // Down from the top of the hill, and down from the truck.
    let out =
      path(`M${s1(xt)} ${s1(crest + 5)}V${s1(lineY + 16)}`, {
        ink: TERM,
        w: 4,
        more: 'stroke-dasharray="3 9"',
      }) +
      (which === 0
        ? ''
        : path(`M${s1(x)} ${s1(yAt(l, d, it.dips) + 3)}V${s1(lineY + 16)}`, {
            ink: rim(hero),
            w: 4,
          }))
    // How far it is each way, "70 away": over its arrow, but on neither sign beside it, nor on the other one.
    const wideOf = (far: number): number =>
      signWide(comma(far), size) + widthOf(` ${LABEL.far}`, least, 700)
    const [first, last] = [xl + pad, xr - pad]
    const meet = clamp(x, first + wideOf(t.at - lo) + 3, last - wideOf(hi - t.at) - 3)
    const way = (back: boolean, far: number, mine: boolean): string => {
      const [a, b] = [back ? first : last, x]
      const ink = mine ? good : soft
      const mid = (a + b) / 2
      const long = wideOf(far)
      const at = back
        ? clamp(mid, first + long / 2, meet - 3 - long / 2)
        : clamp(mid, meet + 3 + long / 2, last - long / 2)
      const digits = widthOf(comma(far), size, 700)
      const start = at - (digits + widthOf(` ${LABEL.far}`, least, 700)) / 2
      const both = Math.abs(b - a) > 46
      return (
        (both
          ? arrow(mid, lineY, a + Math.sign(b - a) * 3, lineY, ink, mine ? 6 : 4) +
            arrow(mid, lineY, b - Math.sign(b - a) * 3, lineY, ink, mine ? 6 : 4)
          : '') +
        box(at - long / 2, lineY - size * 1.02 - size * 0.98, long, size * 1.4, size * 0.7, {
          fill: mine ? '#e3f7dc' : '#fffaf0',
          ink,
          w: mine ? 4 : 3,
        }) +
        sign(start + digits / 2, lineY - size * 1.3, comma(far), size, ink) +
        words(start + digits + widthOf(' ', least, 700), lineY - size * 0.95, least, LABEL.far, ink)
      )
    }
    const up = to === hi
    out += way(true, t.at - lo, !up || which === 0) + way(false, hi - t.at, up || which === 0)
    // The top's own number, and that it is halfway, on the side the truck isn't.
    const [figures, name] = [widthOf(comma(top), size, 700), widthOf(LABEL.top, least, 700)]
    const plate = Math.max(signWide(comma(top), size), name + size * 0.6)
    const tall = size * 1.3 + least
    const beside = which < 0 ? xt + 9 + plate / 2 : which > 0 ? xt - 9 - plate / 2 : xt
    const far = xt + Math.sign(beside - xt) * (9 + plate)
    const close = Math.max(crest + 14, yAt(l, (far - l.x) / l.u, it.dips) + 7)
    const yellow = { fill: '#ffd23f', ink: TERM, w: 4 }
    if (close + tall + size * 0.2 < lineY - size * 2)
      out +=
        box(beside - plate / 2, close, plate, tall, 7, yellow) +
        sign(beside, close + least * 0.72, LABEL.top, least) +
        sign(beside, close + tall - size * 0.68, comma(top), size)
    else {
      // Where the hill is too narrow for it there, it hangs from the line's foot, on one line.
      const [w, y] = [figures + name + size * 1.1, lineY + size * 1.3]
      out +=
        box(xt - w / 2, y - size * 0.7, w, size * 1.4, 7, yellow) +
        sign(xt - w / 2 + size * 0.4 + name / 2, y, LABEL.top, least) +
        sign(xt + w / 2 - size * 0.4 - figures / 2, y, comma(top), size)
    }
    // The truck at its place, as it stood there: only its shape where it is somewhere else by now.
    const here = `<g transform="translate(${s1(x)} ${s1(yAt(l, d, it.dips) - l.deep * 0.3)}) rotate(${s1(leans(l, d, it.dips) * 0.8 + (up ? 5 : -5))}) scale(${l.k.toFixed(3)})" opacity="${ok[hero] ? '1' : '.5'}">${truck(hero, ok[hero] ? 'glad' : 'worried')}</g>`
    out += here
    // Which way it went, over the road.
    const from = x + (up ? 50 : -50) * l.k
    const clear = (ok[hero] ? 34 : 78) * l.k
    const stop = up ? xr - clear : xl + clear
    const lift = (v: number): number => yAt(l, (v - l.x) / l.u, it.dips) - l.deep - 26 * l.k
    if (Math.abs(stop - from) > 18 && Math.sign(stop - from) === (up ? 1 : -1)) {
      const pts = Array.from({ length: 13 }, (_, i): [number, number] => {
        const v = lerp(from, stop, i / 12)
        return [v, lift(v)]
      })
      const [bx, by] = pts.at(-1) ?? [0, 0]
      const [ax, ay] = pts.at(-3) ?? [0, 0]
      out +=
        path(line(pts, false), { ink: '#fff', w: 13 }) +
        path(line(pts, false), { ink: good, w: 7 }) +
        arrow(ax, ay, bx, by, good, 7)
    }
    // The math, in the corner of the sky over the dip it didn't go to.
    const most = Math.min(38, Math.max(26, 21 * dp))
    const [a, b] = [
      which === 0
        ? `${comma(t.at - lo)} = ${comma(hi - t.at)}`
        : `${comma(t.at)} ${which < 0 ? '<' : '>'} ${comma(top)}`,
      `${comma(t.at)}  ${comma(to)}`,
    ]
    const long = Math.max(a.length, b.length + 0.6) * 0.58
    const wide = Math.min(scene.w * (q.shape === 'tall' ? 0.41 : 0.44), most * long + 40)
    const text = Math.max(least, Math.min(most, (wide - 26) / long))
    const w = text * long + 30
    const h = text * 2.76
    const left = up
      ? scene.x + (q.shape === 'wide' && !q.beside ? 26 : 6)
      : scene.x + scene.w - w - 10
    const y = scene.y + 4
    const wave = waveIn(left + w / 2, comma(t.at), comma(to), text)
    signs.push({ what: 'about', i: -1, at: { x: wave, y: y + text * 1.98 } })
    out +=
      plaque(left, y, w, h, '#fffaf0', rim(hero)) +
      sign(left + w / 2, y + text * 0.82, a, text) +
      sum(left + w / 2, y + text * 1.98, comma(t.at), comma(to), text, GIVEN, good)
    put(whyG, out)
    whyG.setAttribute('opacity', ease(show.why).toFixed(2))
  }

  // ── keys ──
  const truckKeys: Key[] = [0, 1, 2].map((i) =>
    stage.key('', () => {
      tapCard(i)
    }),
  )
  const dipKeys: Key[] = Array.from({ length: 6 }, (_, k) =>
    stage.key('', () => {
      if (!round || picked === null) return
      const at = dipsOf(roadOf(round, picked))[k]
      if (at !== undefined) send(picked, at)
    }),
  )
  function placeKeys(): void {
    const s = now()
    const q = p()
    const live = shop.live() && !ended
    truckKeys.forEach((key, i) => {
      const r = q.cards[i]
      key.node.hidden = ended || !r
      if (!r) return
      key.at(r.x, r.y, r.w, r.h)
      key.on(live)
      key.pressed(picked === i)
      key.name(
        picked === i
          ? work.to[i] === null
            ? NAME.leave(s, i)
            : NAME.home(s, i)
          : NAME.take(s, i, work.to[i] ?? null),
      )
    })
    const r = picked === null ? 0 : roadNo(picked)
    const it = s.roads[r]
    const l = lie(q, r)
    dipKeys.forEach((key, k) => {
      const at = it ? dipsOf(it)[k] : undefined
      // With three roads there is nothing to press before it is known which one it is about.
      key.node.hidden = ended || at === undefined || (s.roads.length > 1 && picked === null)
      if (at === undefined) return
      const y = l.base - l.high - l.deep
      key.at(xAt(l, k) - l.u / 2, y, l.u, l.base + q.size * 1.9 - y)
      key.on(live && picked !== null)
      key.name(picked === null ? NAME.dip(at) : NAME.send(at))
    })
  }
  function refresh(): void {
    placeKeys()
    draw()
    shop.people([])
  }

  // ── moves ──
  function send(i: number, to: number | null): void {
    const s = now()
    const was = work.to[i] ?? null
    picked = asked = null
    if (was === to) {
      shop.play('back')
      refresh()
      return
    }
    work = { to: work.to.map((v, j) => (j === i ? to : v)) }
    land[i] = 0
    shop.play(to === null ? 'back' : 'clack')
    refresh()
    shop.changed()
    shop.say(to === null ? NAME.back : NAME.sent(s, i, to))
    stage.wake()
  }
  function take(i: number): void {
    picked = i
    asked = null
    shop.play('lift')
    shop.begun()
    shop.say(NAME.held(now(), i))
    refresh()
  }
  function tapCard(i: number): void {
    if (!shop.live() || !round || ended) return
    if (picked === i) send(i, null)
    else take(i)
  }
  const inside = (r: Rect, a: Point, by = 0): boolean =>
    a.x > r.x - by && a.x < r.x + r.w + by && a.y > r.y - by && a.y < r.y + r.h + by
  /** The dip of a truck's own road that is nearest, for a point anywhere among the roads. */
  function dipAt(i: number, a: Point): number | null {
    const q = p()
    if (a.y > q.scene.y + q.scene.h + 8 || a.x < q.scene.x - 40) return null
    if (q.beside && a.x > q.scene.x + q.scene.w + 10) return null
    const it = roadOf(now(), i)
    const l = lie(q, roadNo(i))
    return dipsOf(it)[clamp(Math.round((a.x - l.x) / l.u), 0, it.dips - 1)] ?? null
  }
  /** The tow truck under a finger: on its card, or waiting in a dip. */
  function towAtPoint(a: Point): number | null {
    const q = p()
    const c = q.cards.findIndex((r) => inside(r, a, 5))
    if (c >= 0) return c
    let best: { i: number; far: number } | null = null
    work.to.forEach((to, i) => {
      if (to === null) return
      const l = lie(q, roadNo(i))
      const it = parked(i, l)
      const [x, y] = [xAt(l, it.d), l.base - it.up - 30 * l.k]
      const far = Math.hypot(a.x - x, (a.y - y) * 0.8)
      if (far < Math.max(56 * l.k, 30 * q.dp) && (!best || far < best.far)) best = { i, far }
    })
    return (best as { i: number } | null)?.i ?? null
  }
  const finger: Finger = {
    down(a) {
      hush()
      held = null
      if (!shop.live() || !round || ended) return
      const i = towAtPoint(a)
      if (i === null) return
      const q = p()
      // It comes up under the finger, so that what it is over can be seen.
      held = { i, at: a, from: { x: 0, y: -28 * carried(q) }, moved: false, over: null }
    },
    move(a) {
      if (!held) return
      if (!held.moved) {
        held.moved = true
        picked = null
        shop.play('lift')
        shop.begun()
      }
      held.at = a
      const over = dipAt(held.i, a)
      if (over !== held.over && over !== null) shop.play('tick')
      held.over = over
      stale = true
    },
    up(a, far) {
      const h = held
      held = null
      if (!shop.live() || !round || ended) return
      if (h?.moved && far) {
        send(h.i, dipAt(h.i, a))
        return
      }
      if (!far && picked === null && ask(a)) return
      // A tap. With one in hand, the road is where it goes; the card is where it comes from.
      const c = p().cards.findIndex((r) => inside(r, a, 5))
      if (c >= 0) {
        // What a drag leaves when the window changes under it is no tap.
        if (!far) tapCard(c)
        return
      }
      if (picked !== null) {
        const to = dipAt(picked, a)
        if (to !== null) send(picked, to)
        return
      }
      if (h) take(h.i)
    },
    cancel() {
      if (!held && picked === null) return
      held = null
      picked = null
      if (round && !ended) refresh()
    },
  }

  return {
    begin(next, was) {
      round = next
      work = read(was, next) ?? { to: next.trucks.map(() => null) }
      held = picked = asked = null
      ended = false
      ok = []
      hero = 0
      show = still()
      land = next.trucks.map(() => 1)
      const random = shop.looks()
      mist = Math.floor(random() * 50)
      ducks = next.roads.map((r) =>
        Array.from({ length: r.dips * 2 }, (_, j) =>
          random() < (j % 2 ? 0.45 : 0.85) ? (j % 2 ? 1 : -1) * (0.6 + random() * 0.6) : 0,
        ),
      )
      for (const { g } of roads) lands.append(g)
    },
    told: () => (round ? NAME.job(round) : ''),
    work: () => work,
    ready: () => work.to.length > 0 && work.to.every((v) => v !== null),
    submit(): Judged {
      const s = now()
      held = picked = asked = null
      ok = caught(s, work.to)
      hero = shown(s, ok)
      ended = true
      show = still()
      placeKeys()
      const right = ok.every(Boolean)
      const steps: Step[] = []
      const step = (
        at: number,
        lasts: number,
        set: (t: number) => void,
        ...sounds: readonly Parameters<Shop['play']>[0][]
      ): void => {
        steps.push({
          at,
          for: lasts,
          show: (k) => {
            set(k)
            stale = true
          },
          sound: () => {
            for (const name of sounds) shop.play(name)
          },
        })
      }
      let t = 0.05
      const one = s.roads.length === 1
      step(t, 0.7, (k) => (show.clear = k), 'cloth')
      // Long enough to see where all of them are.
      t += 1.1
      s.trucks.forEach((_, i) => {
        if (one) {
          step(t, 0.38, (k) => (show.look[i] = k))
          t += 0.3
        }
        step(t, 0.24, (k) => (show.fret[i] = k), 'creak')
        t += 0.2
        step(t, 1.2, (k) => (show.roll[i] = k), 'slide')
        t += 1.2 * ROLL
        // The view goes on to the next one while this one still rocks a little.
        if (ok[i]) step(t, 0.6, (k) => (show.out[i] = k), 'clack', 'boing')
        else step(t, 0.9, (k) => (show.out[i] = k), 'splash', 'quack')
        t += ok[i] ? 0.55 : 0.8
      })
      if (right) {
        if (one) {
          step(t, 0.4, (k) => (show.look[s.trucks.length] = k))
          t += 0.25
        }
        step(t, 1.2, (k) => (show.drive = k), 'windup')
        step(t + 0.05, 1.5, (k) => (show.cheer = k), 'bell')
        t += 0.95
      } else t += 0.15
      step(t, 0.6, (k) => (show.close = k))
      step(t + 0.5, 0.35, (k) => (show.why = k), 'write')
      return {
        right,
        line: right ? RESULT.right : RESULT.away,
        steps,
        told: NAME.end(s, ok),
      }
    },
    finger,
    asks(a) {
      hush()
      ask(a)
    },
    layout() {
      held = null
      refresh()
    },
    frame(dt) {
      if (!round) return false
      let going = false
      land = land.map((t) => {
        if (t >= 0.4) return t
        going = true
        return t + dt
      })
      if (going || stale) draw()
      return going
    },
    opening: () => (round?.tops ? TOP_OPENING : OPENING),
    hint() {
      if (!round || held || picked !== null) return null
      const i = work.to.indexOf(null)
      const t = round.trucks[i]
      const q = p()
      const r = q.cards[i]
      if (!t || !r) return null
      const [, b] = halves(r, comma(t.at).length, q)
      const l = lie(q, t.road)
      const to = placeOf(i, rollsTo(t.at, stepOf(round, i)))
      return [
        { x: b.px, y: b.py - 30 * b.k },
        { x: xAt(l, to), y: l.base - l.deep * 0.6 },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const WEIGH: Kind<Stuck> = {
  name: 'Weigh Station',
  keeper: ['guillermo', 'Guillermo'],
  cast: CAST,
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  room,
  make,
}
