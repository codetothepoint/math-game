// The Pizza Counter up close (specs/stalls/w04-pizza-counter.md): customers in line by how loud their tummies growl, parts of
// pizzas to hand them, and a cutter that makes the slices smaller.
import type { Fraction } from '../bakery/logic/fraction.ts'
import { box, oval, path, word } from '../../town-games/draw.ts'
import { ease, lerp, type Finger, type Key, type Point, type Step } from '../../town-games/stage.ts'
import { People } from '../../places/hearthbake/people.js'
import type { Judged, Kind, Layout, Person, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { cap, frac, GIVEN, MADE, move, plaque, sign, table, wall } from '../shop/look.ts'
import { said, shuffled } from '../shop/say.ts'
import { art } from './lessons.ts'
import { common, cuts, cutTo, judge, ROUNDS, trueSign, type Pizzas } from './rounds.ts'
import {
  CUT,
  GROWLS,
  LESSONS,
  MATCHED,
  NAME,
  OPENING,
  RESULT,
  STUFFED,
  TWIN_OPENING,
  TWINS,
} from './words.ts'

const FOLK = ['walker1', 'walker2', 'juice', 'walker4', 'walker5', 'produce', 'walker3', 'fabric']
const TURN = Math.PI * 2

/** Where everything is, for a window (SH-30). */
function plan(at: Layout, n: number) {
  const { play, corner, shape, view } = at
  const under = shape === 'tall'
  const R = { wide: 64, square: 78, tall: 67 }[shape]
  // A pizza with its number and its cutter: beside it, or under it where the window is narrow.
  const unit = under ? { w: 2 * R + 10, h: 2 * R + 92 } : { w: 2 * R + 94, h: 2 * R + 14 }
  const people = under ? 218 : shape === 'wide' ? Math.min(190, play.h - 2 * unit.h - 34) : 246
  const spare = Math.max(0, play.h - people - 2 * unit.h - 40)
  const top = play.y + people + Math.min(spare * 0.4, 90)
  const gap = Math.min(34, 18 + spare * 0.12)
  const row = (y: number, w: number, i: number): Point => {
    const cell = w / n
    const most = under ? 250 : 350
    const each = Math.min(cell, most)
    return { x: play.x + w / 2 + (i - (n - 1) / 2) * each, y }
  }
  const y1 = top + 14 + unit.h / 2
  const y2 = y1 + unit.h + gap
  const lower = shape === 'wide' ? play.w - corner.w - 6 : play.w
  // The disc's middle and the middle of the number and cutter, from the middle of the unit.
  const disc: Point = under ? { x: 0, y: -unit.h / 2 + R + 2 } : { x: -unit.w / 2 + R + 2, y: 0 }
  const name: Point = under ? { x: -42, y: disc.y + R + 47 } : { x: disc.x + R + 50, y: -39 }
  const cutter: Rect = under
    ? { x: 0, y: disc.y + R + 10, w: 76, h: 74 }
    : { x: disc.x + R + 12, y: 0, w: 76, h: 70 }
  return {
    R,
    under,
    unit,
    top,
    row,
    places: Array.from({ length: n }, (_, i) => row(y1, play.w, i)),
    homes: Array.from({ length: n }, (_, i) => row(y2, lower, i)),
    disc,
    name,
    cutter,
    board: {
      x: play.x - (shape === 'wide' ? 0 : 24),
      y: top,
      w: view.right - play.x + 40,
      h: (shape === 'wide' ? view.bottom + 30 : y2 + unit.h / 2 + 16) - top,
    },
  }
}

function room(at: Layout): string {
  const { view, shape } = at
  const p = plan(at, 3)
  const floor = shape === 'wide' ? view.bottom - 64 : p.board.y + p.board.h
  const ox = view.right - (shape === 'tall' ? 110 : 170)
  const oy = p.top
  const brick = (x: number, y: number, w: number, c: string): string =>
    box(x, y, w, 15, 4, { fill: c, w: 0 })
  const oven =
    path(
      `M${String(ox - 120)} ${String(oy + 20)}V${String(oy - 90)}a120 120 0 0 1 240 0V${String(oy + 20)}Z`,
      { fill: '#d0644a', ink: '#5d2114' },
    ) +
    [
      [-96, -60],
      [-70, -132],
      [-24, -184],
      [34, -170],
      [66, -112],
      [-100, -20],
      [70, -40],
      [-52, -166],
    ]
      .map(([x = 0, y = 0], i) => brick(ox + x, oy + y, 32, i % 2 ? '#dd7a59' : '#b94c36'))
      .join('') +
    path(
      `M${String(ox - 66)} ${String(oy + 20)}V${String(oy - 66)}a66 66 0 0 1 132 0V${String(oy + 20)}Z`,
      { fill: '#3a130a', ink: '#5d2114', w: 7 },
    ) +
    path(
      `M${String(ox - 42)} ${String(oy + 10)}q-12 -44 20 -72q4 26 18 30q-4 -40 14 -58q4 40 24 50q18 26 4 50Z`,
      { fill: '#f4761c', w: 0 },
    ) +
    path(`M${String(ox - 20)} ${String(oy + 10)}q-6 -30 16 -44q12 24 24 44Z`, {
      fill: '#ffd15a',
      w: 0,
    })
  return (
    wall(view, floor, {
      wall: '#ffdca6',
      stripe: '#ffe8c2',
      panel: '#6fb878',
      groove: '#4a8f57',
      floor: '#c9855a',
    }) + oven
  )
}

/** How far the cutter has come in a pizza: the cuts it is making, and how much of the pizza it has been round. */
interface Roll {
  readonly to: number
  t: number
}
/** How long the cutter takes to go round a pizza, in seconds (PZ-04). */
const ROLL = 0.8

/**
 * One slice of a pizza, its tip at the middle and turned to `a`, `share` of a whole one. It is cut into `k`, and as far as the
 * cutter has been (`done` of the way round it) into `to`.
 */
function slice(
  R: number,
  a: number,
  share: number,
  k: number,
  spots: number,
  to = k,
  done = 1,
): string {
  const wide = share * TURN
  const at = (t: number, r: number): string =>
    `${(Math.sin(a + t) * r).toFixed(1)} ${(-Math.cos(a + t) * r).toFixed(1)}`
  const big = wide > Math.PI ? 1 : 0
  const edge = (r: number, inner = 0): string =>
    `M${at(wide / 2, inner)}L${at(0, r)}A${String(r)} ${String(r)} 0 ${String(big)} 1 ${at(wide, r)}Z`
  let toppings = ''
  const many = Math.max(1, Math.round(share * 9))
  for (let i = 0; i < many; i++) {
    const t = wide * ((i + 0.5) / many)
    const r = R * (many === 1 ? 0.6 : ([0.62, 0.36, 0.7][(i + spots) % 3] ?? 0.6))
    const [x, y] = [Math.sin(a + t) * r, -Math.cos(a + t) * r]
    toppings +=
      (i + spots) % 4 === 3
        ? path(`M${(x - 5).toFixed(1)} ${y.toFixed(1)}q5 -8 10 0q-5 7 -10 0Z`, {
            fill: '#5fae57',
            ink: '#2f6a2f',
            w: 2,
          })
        : oval(x, y, 7.5, 7.5, { fill: '#d9483b', ink: '#8d241b', w: 2.4 })
  }
  let lines = ''
  for (let i = 1; i < to; i++) if (i / to <= done) lines += `M0 0L${at((wide * i) / to, R + 1)}`
  for (let i = 1; i < k; i++) if (i / k > done) lines += `M0 0L${at((wide * i) / k, R + 1)}`
  const finest = Math.max(k, to)
  return (
    path(edge(R), { fill: '#d98b3a', ink: '#6d340f', w: 4 }) +
    path(edge(R - 9, 5), { fill: '#ffd15f', w: 0 }) +
    toppings +
    path(lines, { ink: '#fff7e4', w: share / finest < 0.06 ? 4 : 7 }) +
    path(lines, { ink: '#a8682c', w: share / finest < 0.06 ? 1.5 : 2 })
  )
}
const tin = (R: number): string =>
  oval(0, 4, R + 8, R + 8, { fill: '#8d9aa5', w: 0 }) +
  oval(0, 0, R + 8, R + 8, { fill: '#c9d3da', ink: '#44525e', w: 4 }) +
  oval(0, 0, R + 1, R + 1, { fill: '#dfe7ec', ink: '#aab8c2', w: 2.5 })
/** A pizza wheel: a steel blade with a sharp rim, held at its middle by a fork on a fat wooden handle. */
const WHEEL =
  oval(-7, -7, 19, 19, { fill: '#aebbc6', ink: '#33424f', w: 3.5 }) +
  oval(-7, -7, 13.5, 13.5, { fill: '#e6edf2', ink: '#8496a5', w: 2 }) +
  path('M-15 -13q3 -5 8 -5', { ink: '#ffffff', w: 3 }) +
  path('M-7 -7L9 9', { ink: '#33424f', w: 10 }) +
  path('M-7 -7L9 9', { ink: '#73869a', w: 5 }) +
  path('M10 10L24 24', { ink: '#4f2509', w: 15 }) +
  path('M10 10L24 24', { ink: '#d2653a', w: 9 }) +
  oval(-7, -7, 3.4, 3.4, { fill: '#33424f', w: 0 })
/** The cutter's button: its picture, and its name under it, which is big enough to read in every window (SH-31). */
function cutButton(c: Rect, dp: number): string {
  const size = Math.max(21, 13.2 * dp)
  const foot = c.y + c.h - 8
  const k = Math.min(1, (foot - size * 0.72 - c.y - 9) / 56)
  return cap(
    c,
    '#f3b94b',
    '#b97a16',
    move(c.x + c.w / 2 - k, c.y + 5 + 28 * k, WHEEL, ` scale(${k.toFixed(2)})`) +
      word(c.x + c.w / 2, foot, size, CUT),
  )
}

/** One of the pizzas, wherever it is. */
interface Pie {
  readonly f: Fraction
  /** Which slices of the whole are here (PZ-02). */
  readonly spots: readonly number[]
  readonly turn: number
  k: number
  /** The place it is on, or null where it waits. */
  on: number | null
  home: number
  x: number
  y: number
  readonly node: SVGGElement
  readonly key: Key
  readonly cutter: Key
  /** What it is showing: how far together the slices have slid, how much is eaten, into how many each is cut, and the cutter. */
  gather: number
  eaten: number
  shown: number
  roll: Roll | null
}

interface Work {
  readonly on: readonly (number | null)[]
  readonly cut: readonly number[]
}
function read(work: unknown, round: Pizzas): Work | null {
  if (typeof work !== 'object' || work === null) return null
  const { on, cut } = work as { on?: unknown; cut?: unknown }
  const n = round.right.length
  if (!Array.isArray(on) || !Array.isArray(cut) || on.length !== n || cut.length !== n) return null
  const taken = on.filter((p) => p !== null)
  if (new Set(taken).size !== taken.length) return null
  if (!taken.every((p) => Number.isInteger(p) && p >= 0 && p < n)) return null
  return round.right.every((f, i) => cuts(f).includes(cut[i])) ? { on, cut } : null
}

function make(shop: Shop): ShopGame<Pizzas> {
  const { stage } = shop
  const [counterG, placesG, writingG, pieG, topG] = Array.from({ length: 5 }, () =>
    stage.group(),
  ) as [SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement]
  let round: Pizzas | null = null
  let pies: Pie[] = []
  let places: Key[] = []
  let who: string[] = []
  let chosen: Pie | null = null
  let held: { pie: Pie; dx: number; dy: number; from: number | null; far: boolean } | null = null
  let over: number | null = null
  let end: ReturnType<typeof judge> | null = null
  let loud = 0 // how much louder the hungry ones growl
  let why: number | null = null // the slices everybody's pizza is cut into at the end
  const p = () => plan(shop.at(), round?.right.length ?? 3)
  const cutOf = (pie: Pie): Fraction => cutTo(pie.f, pie.k)
  /** The cutter has been all the way round. */
  function rolled(pie: Pie): void {
    if (pie.roll) pie.shown = pie.roll.to
    pie.roll = null
  }
  const onPlace = (i: number): Pie | undefined => pies.find((q) => q.on === i)
  const nameOf = (i: number): string => {
    const name = People.CAST[who[i] ?? '']?.name ?? ''
    return round?.signs[i - 1] === '=' ? NAME.twin(name) : name
  }
  /** How far up the line of hunger they are: twins are at the same point of it. */
  const hunger = (i: number): number =>
    (round?.signs ?? []).slice(0, i).filter((s) => s === '<').length
  const isTwin = (i: number): boolean => round?.signs[i - 1] === '=' || round?.signs[i] === '='

  function drawPie(pie: Pie): void {
    const at = p()
    const { R } = at
    const lifted = held?.pie === pie && held.far
    // The number is what the slices are: it follows when the cutter has been round (PZ-04).
    const f = cutTo(pie.f, pie.shown)
    const share = 1 / pie.f.d
    const left = Math.ceil(pie.spots.length * (1 - pie.eaten))
    const been = pie.roll ? ease(pie.roll.t) * pie.spots.length : 0
    let wheel = ''
    const slices = pie.spots
      .slice(0, left)
      .map((spot, i) => {
        const [a, b] = [spot * share * TURN + pie.turn, i * share * TURN]
        const by = (((b - a + Math.PI) % TURN) + TURN) % TURN
        const turned = a + (by - Math.PI) * pie.gather
        if (!pie.roll) return slice(R, turned, share, pie.shown, i + pie.home)
        const done = been - i
        if (done >= 0 && done < 1) {
          const now = turned + share * TURN * done
          wheel = move(
            Math.sin(now) * R * 0.62,
            -Math.cos(now) * R * 0.62,
            WHEEL,
            ` rotate(${(pie.roll.t * 720).toFixed(0)} -7 -7) scale(1.25)`,
          )
        }
        return slice(R, turned, share, pie.shown, i + pie.home, pie.roll.to, done)
      })
      .join('')
    const glow = chosen === pie ? oval(0, 0, R + 15, R + 15, { ink: '#2f8fd6', w: 7 }) : ''
    const c = at.cutter
    const live = shop.live()
    // Under a pizza with no cutter the number has the middle.
    const nameX = at.under && !live ? 0 : at.name.x
    pie.node.innerHTML =
      move(
        at.disc.x,
        at.disc.y,
        (lifted ? oval(6, 14, R + 8, R + 8, { fill: 'rgba(80,40,20,.25)', w: 0 }) : '') +
          tin(R) +
          glow +
          slices +
          wheel,
      ) +
      frac(
        nameX,
        at.name.y,
        [f.n, f.d],
        at.under ? 34 : 35,
        pie.shown > 1 && why === null ? MADE : GIVEN,
      ) +
      (live && cuts(pie.f).length > 1 ? cutButton(c, shop.at().view.dp) : '')
    pie.node.setAttribute(
      'transform',
      `translate(${pie.x.toFixed(1)} ${pie.y.toFixed(1)})${lifted ? ' scale(1.05)' : ''}`,
    )
    const where = pie.on === null ? NAME.waiting : nameOf(pie.on)
    pie.key.at(pie.x + at.disc.x - R, pie.y + at.disc.y - R, 2 * R, 2 * R)
    pie.key.name(NAME.pizza(said(f.n, f.d), where))
    pie.key.pressed(chosen === pie)
    pie.key.on(live)
    pie.cutter.at(pie.x + c.x, pie.y + c.y, c.w, c.h)
    pie.cutter.name(NAME.cutter(said(f.n, f.d)))
    pie.cutter.on(live && cuts(pie.f).length > 1)
  }
  function place(pie: Pie, spring = true): void {
    const at = p()
    const to = pie.on === null ? at.homes[pie.home] : at.places[pie.on]
    if (!to) return
    if (spring && !shop.calm) aims.set(pie, to)
    else {
      aims.delete(pie)
      pie.x = to.x
      pie.y = to.y
    }
    drawPie(pie)
  }
  const aims = new Map<Pie, Point>()

  function drawPlaces(): void {
    const at = p()
    const { R } = at
    const now = round
    if (!now) return
    placesG.innerHTML = at.places
      .map((c, i) => {
        const lit = over === i || (chosen && chosen.on !== i)
        return move(
          c.x + at.disc.x,
          c.y + at.disc.y,
          oval(0, 0, R + 10, R + 10, {
            fill: '#fff8ea',
            ink: lit ? '#2f8fd6' : '#a5642f',
            w: lit ? 7 : 4,
          }) + oval(0, 0, R - 8, R - 8, { ink: '#e4cba0', w: 3 }),
        )
      })
      .join('')
    writingG.innerHTML = now.signs
      .map((s, i) => {
        const [a, b] = [at.places[i], at.places[i + 1]]
        if (!a || !b) return ''
        const x = at.under ? (a.x + b.x) / 2 : (a.x + at.unit.w / 2 + b.x - at.unit.w / 2) / 2
        const y = a.y + at.name.y
        const [fa, fb] = [onPlace(i)?.f, onPlace(i + 1)?.f]
        const text = why && fa && fb ? trueSign(fa, fb) : s
        const off = why && text !== s
        return sign(x, y, text, at.under ? 40 : 46, off ? '#c23b14' : why ? '#1f7030' : GIVEN)
      })
      .join('')
    if (why) writingG.innerHTML += matched(at)
    places.forEach((key, i) => {
      const c = at.places[i]
      if (!c) return
      key.at(c.x + at.disc.x - R, at.top - 90, 2 * R, 80)
      const has = onPlace(i)
      const f = has && cutOf(has)
      key.name(
        NAME.place(
          nameOf(i),
          hunger(i),
          hunger(now.signs.length) + 1,
          isTwin(i),
          f ? said(f.n, f.d) : NAME.nothing,
        ),
      )
      key.on(shop.live())
    })
  }
  /** PZ-11: where the pizzas waited it says what the cutter has done. */
  function matched(at: ReturnType<typeof plan>): string {
    const [a, b] = [at.homes[0], at.homes.at(-1)]
    if (!a || !b) return ''
    const { play, corner, view } = shop.at()
    const size = Math.max(22, 14.8 * view.dp)
    // Clear of Again and Next, which take more of the corner than Submit does.
    const right =
      at.under || corner.y > a.y + 50 ? play.x + play.w : corner.x + corner.w - 300 * view.dp
    const rows = size * 17.5 + 30 < right - play.x ? [MATCHED.join(' ')] : MATCHED
    const w = size * (rows.length > 1 ? 8.8 : 17.5) + 30
    const h = size * 1.3 * rows.length + 28
    const x = Math.max(play.x + w / 2, Math.min(right - w / 2, (a.x + b.x) / 2))
    const y = a.y + (at.under ? -20 : 0)
    return (
      plaque(x - w / 2, y - h / 2, w, h) +
      rows
        .map((row, i) => sign(x, y + (i - (rows.length - 1) / 2) * size * 1.3, row, size))
        .join('')
    )
  }
  /** Twins growl the same (PZ-01). */
  function growl(i: number): string {
    const [level, most] = [hunger(i), hunger(round?.signs.length ?? 0)]
    return GROWLS[most === 1 && level === 1 ? 2 : level] ?? GROWLS[2]
  }
  /** The way to their twin's plate. */
  const toTwin = (i: number): number => (round?.signs[i] === '=' ? 1.1 : -1.1)
  /** PZ-01: twins are joined by a string with a small sign on it, just over the counter. */
  function joined(folk: readonly Person[]): string {
    const i = (round?.signs ?? []).indexOf('=')
    const [a, b] = [folk[i], folk[i + 1]]
    if (!a || !b) return ''
    const { dp } = shop.at().view
    const size = Math.max(20, 13.2 * dp)
    const [w, h] = [size * 2.5 + 14, size * 1.3]
    const [x, y] = [(a.x + b.x) / 2, p().top - h / 2 - 7]
    const from = a.x + 29 * a.k
    const to = b.x - 29 * b.k
    return (
      path(
        `M${from.toFixed(1)} ${y.toFixed(1)}Q${x.toFixed(1)} ${(y + 8).toFixed(1)} ${to.toFixed(1)} ${y.toFixed(1)}`,
        { ink: '#8a5426', w: 4 },
      ) +
      box(x - w / 2, y - h / 2, w, h, 8, { fill: '#fffaf0', ink: '#8a5426', w: 3.5 }) +
      word(x, y + size * 0.35, size, TWINS)
    )
  }
  function drawPeople(t = 0): void {
    const at = p()
    const n = round?.right.length ?? 0
    const { shape } = shop.at()
    const k = { wide: 1.72, square: 2, tall: 1.75 }[shape]
    const folk: Person[] = at.places.map((c, i) => {
      const key = who[i] ?? 'walker1'
      const look = People.CAST[key]
      const hungry = end?.hungry.includes(i) ?? false
      const full = end?.stuffed.includes(i) ?? false
      const munch = t > 0 ? Math.abs(Math.sin(t * 9 + i)) * 5 : 0
      // Everybody looks over the counter from the shoulders up, however tall, standing or sitting.
      const high = look?.['chair'] ? 88 : 106 * Number(look?.['size'] ?? 1)
      return {
        who: key,
        x: c.x + (at.under ? 0 : at.disc.x * 0.5),
        y: at.top + (high - 68) * k + munch,
        k,
        phi: why
          ? end?.verdict === 'twins' && hungry
            ? toTwin(i)
            : 0
          : i < (n - 1) / 2
            ? 0.4
            : -0.4,
        mood: end && why ? (hungry ? 'sigh' : full ? 'calm' : 'glad') : 'calm',
      }
    })
    shop.people(folk)
    const growls = folk
      .map((f, i) => {
        const hungry = end?.hungry.includes(i) ?? false
        const full = end?.stuffed.includes(i) ?? false
        if (end && why && !hungry && !full) return ''
        const text = full && why ? STUFFED : growl(i)
        const size =
          ({ grr: 27, Grrr: 32, GRRRR: 37, oof: 29 }[text] ?? 30) * (hungry ? 1 + loud * 0.25 : 1)
        const w = text.length * size * 0.62 + 26
        const h = size * 1.5
        const x = shape === 'wide' ? f.x - 42 * k - w / 2 : f.x
        const y = at.top - (shape === 'wide' ? 52 : 98) * k - size * 0.2
        const spikes = Array.from({ length: 20 }, (_, j) => {
          const a = (j * TURN) / 20
          const r = j % 2 ? 1 : 1.24
          return `${(Math.cos(a) * (w / 2) * r).toFixed(1)} ${(Math.sin(a) * (h / 2) * r).toFixed(1)}`
        }).join('L')
        return move(
          x,
          y,
          (text === STUFFED
            ? oval(0, 0, w / 2, h / 2, { fill: '#fffdf4', w: 4 })
            : path(`M${spikes}Z`, { fill: hungry ? '#ffd0c2' : '#fff1b8', w: 4 })) +
            word(0, size * 0.34, size, text),
        )
      })
      .join('')
    topG.innerHTML = joined(folk) + growls
  }
  function drawCounter(): void {
    const { view, shape } = shop.at()
    const at = p()
    counterG.innerHTML = table(at.board, shape === 'wide' ? 0 : view.bottom + 20)
  }

  // ── moves ──
  function put(pie: Pie, to: number | null): void {
    const from = pie.on
    const there = to === null ? undefined : onPlace(to)
    if (there && there !== pie) {
      there.on = from
      place(there)
    }
    pie.on = to
    place(pie)
    choose(null)
    drawPlaces()
    shop.play(to === null ? 'back' : 'write')
    shop.changed()
    if (to !== null) {
      const f = cutOf(pie)
      shop.say(NAME.gave(nameOf(to), said(f.n, f.d)))
    }
  }
  function choose(pie: Pie | null): void {
    const was = chosen
    chosen = pie
    for (const q of [was, pie]) if (q) drawPie(q)
    drawPlaces()
  }
  function press(pie: Pie): void {
    if (!shop.live()) return
    if (chosen === pie) {
      shop.play('back')
      choose(null)
    } else if (chosen && pie.on !== null) put(chosen, pie.on)
    else {
      shop.play('lift')
      choose(pie)
      shop.begun()
    }
  }
  function cut(pie: Pie): void {
    if (!shop.live()) return
    const all = cuts(pie.f)
    // Pressed again while the cutter is still going round, it starts on the next cut.
    rolled(pie)
    pie.k = all[(all.indexOf(pie.k) + 1) % all.length] ?? 1
    // The cheese runs together again when it goes back to how it was.
    shop.play(pie.k === 1 ? 'sponge' : 'slice')
    pie.roll = { to: pie.k, t: 0 }
    if (shop.calm) rolled(pie)
    drawPie(pie)
    drawPlaces()
    shop.changed()
    const f = cutOf(pie)
    shop.say(NAME.now(said(f.n, f.d)))
  }
  /** What is under a finger: the nearest of what it could mean, each at least a finger wide (SH-31). */
  const near = (pt: Point): { pie: Pie; cutter: boolean } | null => {
    const at = p()
    const { R, cutter: c } = at
    const finger = 24 * shop.at().view.dp
    let best: { pie: Pie; cutter: boolean } | null = null
    let least = 1
    const could = (pie: Pie, cutter: boolean, far: number): void => {
      if (far < least) [best, least] = [{ pie, cutter }, far]
    }
    for (const pie of pies) {
      const [x, y] = [pt.x - pie.x, pt.y - pie.y]
      could(pie, false, Math.hypot(x - at.disc.x, y - at.disc.y) / Math.max(finger, R + 14))
      if (cuts(pie.f).length > 1)
        could(
          pie,
          true,
          Math.max(
            Math.abs(x - c.x - c.w / 2) / Math.max(finger, c.w / 2 + 4),
            Math.abs(y - c.y - c.h / 2) / Math.max(finger, c.h / 2 + 6),
          ),
        )
    }
    return best
  }
  const placeAt = (pt: Point, far = 1.5): number | null => {
    const at = p()
    let best: number | null = null
    let least = at.R * far
    at.places.forEach((c, i) => {
      const d = Math.hypot(pt.x - c.x - at.disc.x, pt.y - c.y - at.disc.y)
      if (d < least) [best, least] = [i, d]
    })
    return best
  }
  let pressed: { pie: Pie; cutter: boolean } | null = null
  const finger: Finger = {
    down(pt) {
      pressed = near(pt)
      if (pressed && !pressed.cutter) {
        const { pie } = pressed
        held = { pie, dx: pt.x - pie.x, dy: pt.y - pie.y, from: pie.on, far: false }
      }
    },
    move(pt) {
      if (!held) return
      const { pie } = held
      if (!held.far) {
        held.far = true
        aims.delete(pie)
        choose(null)
        pie.node.parentNode?.append(pie.node)
        shop.play('lift')
        shop.begun()
      }
      pie.x = pt.x - held.dx
      pie.y = pt.y - held.dy
      const at = p()
      const now = placeAt({ x: pie.x + at.disc.x, y: pie.y + at.disc.y })
      if (now !== over) {
        over = now
        if (now !== null) shop.play('hover')
        drawPlaces()
      }
      drawPie(pie)
    },
    up(pt, far) {
      const [was, touched] = [held, pressed]
      const to = over
      held = pressed = over = null
      if (was && far) {
        if (to !== null) put(was.pie, to)
        else if (was.pie.on !== null) put(was.pie, null)
        else {
          shop.play('back')
          place(was.pie)
        }
        return
      }
      if (touched) {
        if (far) return
        if (touched.cutter) cut(touched.pie)
        else press(touched.pie)
        return
      }
      const spot = placeAt(pt, 2)
      if (chosen && spot !== null) put(chosen, spot)
      else if (chosen) choose(null)
    },
    cancel() {
      const was = held
      held = pressed = over = null
      if (was) place(was.pie)
      drawPlaces()
    },
  }

  return {
    begin(now, work) {
      round = now
      const random = shop.looks()
      for (const pie of pies) {
        pie.node.remove()
        pie.key.node.remove()
        pie.cutter.node.remove()
      }
      for (const key of places) key.node.remove()
      aims.clear()
      chosen = held = pressed = end = over = why = null
      loud = 0
      const n = now.right.length
      // Somebody new each time, and twins are two of the same (PZ-01).
      const folk = shuffled(FOLK, random)
      who = []
      now.right.forEach((_, i) => {
        who.push((now.signs[i - 1] === '=' ? who[i - 1] : folk[i]) ?? 'walker1')
      })
      places = now.right.map((_, i) =>
        stage.key('', () => {
          const there = onPlace(i)
          if (chosen) put(chosen, i)
          else if (there) press(there)
        }),
      )
      const kept = read(work, now)
      // Any order at all, the right one too: an order that never came would give the answer away.
      const homes = shuffled([...Array(n).keys()], random)
      // By keyboard they come in the order they lie on the counter, which says nothing about which is more.
      const keys = homes.map((_, home) => {
        const pie = (): Pie | undefined => pies.find((q) => q.home === home)
        const on = (f: (pie: Pie) => void) => () => {
          const it = pie()
          if (it) f(it)
        }
        return [stage.key('', on(press)), stage.key('', on(cut))] as const
      })
      pies = now.right.map((f, i) => {
        const pie: Pie = {
          f,
          spots: now.loose ? scatter(f, random) : [...Array(f.n).keys()],
          turn: now.loose ? random() * TURN : 0,
          k: kept?.cut[i] ?? 1,
          on: kept?.on[i] ?? null,
          home: homes[i] ?? i,
          x: 0,
          y: 0,
          node: stage.group(pieG),
          key: keys[homes[i] ?? i]?.[0] as Key,
          cutter: keys[homes[i] ?? i]?.[1] as Key,
          gather: 0,
          eaten: 0,
          shown: kept?.cut[i] ?? 1,
          roll: null,
        }
        return pie
      })
    },
    work: (): Work => ({ on: pies.map((q) => q.on), cut: pies.map((q) => q.k) }),
    ready: () => pies.length > 0 && pies.every((q) => q.on !== null),
    submit(): Judged {
      const now = round
      if (!now) throw new Error('no round')
      const line = now.right.map((_, i) => onPlace(i)).filter((q) => q !== undefined)
      const found = judge(
        now,
        line.map((q) => q.f),
      )
      // PZ-11: the biggest slices that all of them can be cut to from how they are now, so that no cut of the player's is lost.
      const slices = common(pies.map(cutOf))
      chosen = null
      for (const pie of pies) {
        rolled(pie)
        place(pie, false)
      }
      const all = (f: (pie: Pie) => void): void => {
        for (const pie of pies) {
          f(pie)
          drawPie(pie)
        }
      }
      const munch = 1.5
      const eaten = 1.25 + munch
      // PZ-11: the cutter goes over whatever isn't yet in slices of that size.
      const uncut = pies.filter((pie) => pie.k * pie.f.d !== slices)
      const cutting = uncut.length ? 0.35 + ROLL : 0
      const steps: Step[] = [
        {
          at: 0.1,
          for: shop.calm ? 0.1 : 0.6,
          sound: () => {
            shop.play('slide')
          },
          show: (t) => {
            all((pie) => {
              pie.gather = ease(t)
            })
          },
        },
        ...[0, 0.42, 0.84].map((d): Step => ({
          at: 1.3 + d,
          sound: () => {
            shop.play('gulp')
          },
        })),
        {
          at: 1.25,
          for: munch,
          show: (t) => {
            all((pie) => {
              pie.eaten = t < 1 ? t : 0
            })
            drawPeople(t < 1 ? t * munch : 0)
          },
        },
        ...(uncut.length
          ? [
              {
                at: eaten + 0.25,
                for: ROLL,
                sound: () => {
                  shop.play('slice')
                },
                show: (t: number) => {
                  for (const pie of uncut) {
                    pie.roll = { to: slices / pie.f.d, t }
                    if (t >= 1) rolled(pie)
                    drawPie(pie)
                  }
                },
              },
            ]
          : []),
        {
          at: eaten + cutting + 0.05,
          sound: () => {
            shop.play(found.verdict === 'right' ? 'star' : 'wobble')
          },
          show: () => {
            end = found
            why = slices
            all(() => undefined)
            drawPlaces()
            drawPeople()
          },
        },
        {
          at: eaten + cutting + 0.1,
          for: 0.5,
          show: (t) => {
            loud = shop.calm ? 1 : Math.sin((t * Math.PI) / 2)
            drawPeople()
          },
        },
      ]
      return {
        right: found.verdict === 'right',
        line: RESULT[found.verdict],
        steps,
        told: found.hungry.map((i) => NAME.hungry(nameOf(i))).join(' '),
      }
    },
    finger,
    opening: () => (round?.signs.includes('=') ? TWIN_OPENING : OPENING),
    layout() {
      drawCounter()
      drawPlaces()
      for (const pie of pies) place(pie, false)
      drawPeople()
    },
    frame(dt) {
      for (const [pie, to] of aims) {
        const k = 1 - Math.exp(-dt * 16)
        pie.x = lerp(pie.x, to.x, k)
        pie.y = lerp(pie.y, to.y, k)
        if (Math.hypot(pie.x - to.x, pie.y - to.y) < 0.6) {
          pie.x = to.x
          pie.y = to.y
          aims.delete(pie)
        }
        drawPie(pie)
      }
      const rolling = shop.live() ? pies.filter((pie) => pie.roll) : []
      for (const pie of rolling) {
        if (pie.roll) pie.roll.t += dt / ROLL
        if (pie.roll && pie.roll.t >= 1) rolled(pie)
        drawPie(pie)
      }
      return aims.size > 0 || rolling.length > 0
    },
    hint() {
      const at = p()
      const last = pies.length - 1
      const pie = pies[last] // the most, for the hungriest
      const to = at.places[last]
      if (!pie || !to || pie.on !== null || held || chosen) return null
      const from = at.homes[pie.home]
      if (!from) return null
      return [
        { x: from.x + at.disc.x, y: from.y + at.disc.y },
        { x: to.x + at.disc.x, y: to.y + at.disc.y },
      ]
    },
    rest() {
      finger.cancel?.()
      if (chosen) choose(null)
    },
  }
}

/** PZ-02: which slices of the whole are left, with a gap between them somewhere, unless there is no way to have one. */
function scatter(f: Fraction, random: () => number): number[] {
  const all = [...Array(f.d).keys()]
  for (;;) {
    const spots = shuffled(all, random)
      .slice(0, f.n)
      .sort((a, b) => a - b)
    const gaps = spots.filter((s) => !spots.includes((s + 1) % f.d)).length
    if (gaps > 1 || f.n === 1 || f.d - f.n < 2) return spots
  }
}

export const PIZZA: Kind<Pizzas> = {
  name: 'Pizza Counter',
  keeper: ['pizza', 'Hypatia'],
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  room,
  make,
}
