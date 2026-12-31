// The Fabric Shop up close (specs/stalls/w04-fabric-shop.md): somebody with a long bare neck, a board one yard long, or two, and
// a basket of scraps to sew into a scarf on it.
import { box, path } from '../../town-games/draw.ts'
import { ease, near, type Finger, type Key, type Point, type Step } from '../../town-games/stage.ts'
import type { Judged, Kind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import {
  confetti,
  frac,
  fracWide,
  GIVEN,
  MADE,
  mixed,
  move,
  sign,
  sum,
  sumWide,
  table,
  TERM,
  wall,
} from '../shop/look.ts'
import { pick } from '../shared/random.ts'
import { shuffled } from '../shop/say.ts'
import { CLOTHS, label, scrap, tab, type Cloth } from './cloth.ts'
import { ANIMALS, customer, GIRAFFE, tallOf, topOf, woundTo, type Mood } from './customers.ts'
import { art } from './lessons.ts'
import { inOrder, judge, ROUNDS, rows, total, ways, type Order, type Verdict } from './rounds.ts'
import { LESSONS, NAME, OPENING, RESULT, TWIN } from './words.ts'

const GOOD = '#1f7030'
const EDGE = '#6e3c17'
/** Over the board, for the line's head. */
const LEAD = 28
/** Between a customer's shoulders and the table's edge. */
const RISE = 24
/** How wide the line's name is, in letters' sizes. */
const HERE = 4
const s1 = (v: number): string => v.toFixed(1)

/** Where everything is. Beside the table where there is width for it, and behind it in a tall window, the customers. */
function plan(at: Layout, o: Order) {
  const { play, corner, shape, view } = at
  const { dp } = view
  const tall = shape === 'tall'
  const small = Math.max(21, 13.2 * dp)
  const big = Math.max(30, 14.5 * dp)
  const side = tall ? 0 : Math.min(play.w * 0.37, 390)
  const x = play.x + (tall ? 28 : side + 50)
  const w = play.x + play.w - (tall ? 28 : 34) - x
  const u = w / o.board
  // From the top of the work: the board, the sum, and the basket with its two rows.
  const top = play.y + 10
  const foot = shape === 'wide' ? corner.y - 4 : play.y + play.h - 14
  const names = small * 1.15 + 20
  // In the shortest windows everything round the cloth gives way to it, down to what its numbers need.
  const all = LEAD + 8 + names + big * 2.2 + 54
  const need = label(small).h - 2
  const lack = tall ? 0 : Math.max(0, Math.min(1, (all + 3 * need - (foot - top)) / 32))
  const lead = LEAD - lack * 9
  const under = names - lack * 7
  const rest = all - lack * 32
  const h = tall
    ? Math.min(80, Math.max(66, 48 * dp))
    : Math.min(96, Math.max(need, (foot - top - rest) / 3))
  const spare = tall ? 0 : Math.max(0, foot - top - rest - 3 * h)
  const start = tall ? foot - rest - 3 * h : top + spare * 0.2
  const board: Rect = { x: x - 16, y: start + lead, w: w + 32, h: h + 8 + under }
  const sumY = board.y + board.h + 6 + big * 1.1 + spare * 0.2
  const basketY = sumY + big * 1.1 + 6 + spare * 0.2
  const basket: Rect = { x: x - 26, y: basketY, w: w + 52, h: 2 * h + 58 }
  const row = (r: number): number => basketY + 32 - lack * 6 + r * (h + 9 - lack * 3)
  // The customers, and the table's edge in front of them.
  const edge = tall ? start : view.bottom - (shape === 'wide' ? 0 : view.bottom - foot - 14) - 104
  const crowd: Rect = {
    x: tall ? play.x : play.x + 4,
    y: play.y,
    // Again is drawn over the front of the table in the narrowest ones.
    w: tall ? play.w : Math.min(side - 8, view.right - 300 * dp - play.x),
    h: edge - play.y,
  }
  /** How deep a turn of the scarf is: a whole board of them is always as high. */
  const b = Math.min(54, 330 / o.board)
  const high = Math.max(topOf(o.parts, b), woundTo(o.board, o.parts, b)) + RISE + 6
  const two = o.twin !== null
  const k = Math.min(1.35, crowd.h / high, two ? crowd.w / (tall ? 330 : 304) : 1.35)
  const spots: readonly number[] = two
    ? tall
      ? [crowd.x + 80 * k, crowd.x + crowd.w - 80 * k]
      : [crowd.x + crowd.w * 0.25, crowd.x + crowd.w * 0.75]
    : [crowd.x + crowd.w * (tall ? 0.4 : 0.27)]
  return {
    tall,
    small,
    big,
    x,
    w,
    u,
    h,
    board,
    /** The top of the cloth on the board. */
    clothY: board.y + 8,
    sumY,
    basket,
    row,
    edge,
    crowd,
    b,
    k,
    spots,
    base: edge - RISE * k,
    foot,
  }
}
type Plan = ReturnType<typeof plan>

function room(at: Layout): string {
  const { view, shape } = at
  return wall(view, view.bottom - (shape === 'wide' ? 64 : 200), {
    wall: '#cdb6ee',
    stripe: '#dccbf6',
    panel: '#fff1dc',
    groove: '#e0c79c',
    floor: '#b98a5a',
  })
}

/** What the player had sewn, if this round has it: which scraps, in order. */
function read(work: unknown, o: Order): number[] | null {
  if (typeof work !== 'object' || work === null) return null
  const { on } = work as { on?: unknown }
  if (!Array.isArray(on) || new Set(on).size !== on.length) return null
  if (!on.every((i) => Number.isInteger(i) && i >= 0 && i < o.scraps.length)) return null
  const all = on as number[]
  return total(all.map((i) => o.scraps[i] ?? 0)) <= o.board ? all : null
}

function make(shop: Shop): ShopGame<Order> {
  const { stage } = shop
  const [crowdG, tableG, holesG, sumG, scrapsG, seamsG, markG, partyG] = Array.from(
    { length: 8 },
    () => stage.group(),
  ) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  let order: Order | null = null
  let animal = GIRAFFE
  /** FB-03: the same length is the same cloth, so that two scarves of the same lengths look the same. */
  let cloths: ReadonlyMap<number, Cloth> = new Map()
  /** The basket's two rows, by scrap. */
  let lie: readonly (readonly number[])[] = []
  let on: number[] = []
  let pieces: { g: SVGGElement; key: Key; at: Point; drawn: string }[] = []
  /** A scrap in hand: where it was taken, and where on the scarf it would go in, if anywhere. */
  let held: { i: number; by: Point; place: number | null; moved: boolean } | null = null
  /** FB-04: one that would run off the end shows where, and goes back. */
  let off: { i: number; left: number } | null = null
  let end: Verdict | null = null
  // What the result shows: how many turns have gone round, what the customer does then, and why.
  let wound = 0
  let act = 0
  let why = 0

  const now = (): Order => {
    if (!order) throw new Error('no round')
    return order
  }
  const p = (): Plan => plan(shop.at(), now())
  const n = (i: number): number => now().scraps[i] ?? 0
  const cloth = (length: number): Cloth => cloths.get(length) ?? (CLOTHS[0] as Cloth)
  const lengths = (): number[] => on.map(n)
  const parts = (): number => total(lengths())
  /** FB-07: whether the line at the length wanted is there from the start. */
  const chalked = (): boolean => order?.line === true

  // ── the still things ──
  function drawTable(): void {
    const at = p()
    const { play, view, shape } = shop.at()
    const { board: b, basket: k } = at
    let html = ''
    if (at.tall)
      html += table(
        {
          x: view.left - 20,
          y: at.edge,
          w: view.right - view.left + 40,
          h: at.foot + 20 - at.edge,
        },
        view.bottom + 20,
        '#fbd9a4',
        '#c98546',
      )
    else {
      html += table(
        {
          x: play.x - (shape === 'wide' ? 14 : 40),
          y: at.edge,
          w: view.right - play.x + 80,
          h: 104 + (shape === 'wide' ? 30 : 0),
        },
        shape === 'wide' ? 0 : view.bottom + 20,
        '#e9b878',
        '#c98546',
      )
      const x = at.x - 42
      const bottom = shape === 'wide' ? view.bottom + 40 : play.y + play.h - 6
      html +=
        box(x + 5, play.y + 7, view.right - x + 40, bottom - play.y, 20, {
          fill: 'rgba(80,40,30,.25)',
          w: 0,
        }) +
        box(x, play.y + 2, view.right - x + 40, bottom - play.y, 20, {
          fill: '#fbd9a4',
          ink: EDGE,
        }) +
        path(`M${s1(x + 20)} ${s1(play.y + 12)}H${s1(view.right)}`, { ink: '#fff3da', w: 6 })
    }
    html += tags(at)
    // The yard board, marked in the round's parts.
    const o = now()
    const y = at.clothY + at.h
    html +=
      box(b.x + 3, b.y + 6, b.w, b.h, 12, { fill: 'rgba(80,40,30,.25)', w: 0 }) +
      box(b.x, b.y, b.w, b.h, 12, { fill: '#c98a50', ink: EDGE }) +
      box(at.x, at.clothY, at.w, at.h, 4, { fill: '#fff6e4', w: 0 })
    let [ticks, faint] = ['', '']
    for (let i = 0; i <= o.board; i++) {
      const whole = i % o.yard === 0
      const x = at.x + i * at.u
      ticks += `M${s1(x)} ${s1(y + 4)}v${whole ? '18' : '11'}`
      if (i > 0 && i < o.board) faint += `M${s1(x)} ${s1(at.clothY + 4)}V${s1(y - 4)}`
    }
    html +=
      path(faint, { ink: '#e3c69a', w: 3, more: 'stroke-dasharray="5 9"' }) +
      box(at.x, at.clothY, at.w, at.h, 4, { ink: '#8a5426', w: 3 }) +
      path(ticks, { ink: '#fff6e4', w: 4 })
    const name = b.y + b.h - 5 - at.small * 0.5
    html += put(at.x + 6, name, '0', at.small, 'start')
    for (let i = 1; i * o.yard <= o.board; i++) {
      const last = i * o.yard === o.board
      const x = at.x + i * o.yard * at.u
      html += put(last ? x - 6 : x, name, NAME.yards(i), at.small, last ? 'end' : 'middle')
    }
    // The basket.
    const [l, r, f] = [k.x + 8, k.x + k.w - 8, k.y + k.h]
    html += path(
      `M${s1(l)} ${s1(k.y + 8)}H${s1(r)}L${s1(r - 6)} ${s1(f - 16)}Q${s1(r - 8)} ${s1(f)} ${s1(r - 26)} ${s1(f)}H${s1(l + 26)}Q${s1(l + 8)} ${s1(f)} ${s1(l + 6)} ${s1(f - 16)}Z`,
      { fill: '#e0b173', ink: '#7a4a1c' },
    )
    let weave = ''
    for (let i = 0; i < 5; i++) {
      const wy = k.y + 40 + (i * (k.h - 56)) / 4
      weave += `M${s1(l + 16 + (i % 2) * 20)} ${s1(wy)}H${s1(r - 14)}`
    }
    html +=
      path(weave, { ink: '#c9965a', w: 7, more: 'stroke-dasharray="26 18"' }) +
      box(k.x, k.y, k.w, 20, 10, { fill: '#c98a50', ink: '#7a4a1c', w: 4.5 })
    tableG.innerHTML = html
  }
  const put = (
    x: number,
    y: number,
    text: string,
    size: number,
    anchor: 'start' | 'middle' | 'end',
    ink = '#fff6e4',
  ): string =>
    `<text x="${s1(x)}" y="${s1(y + size * 0.35)}" font-size="${s1(size)}" text-anchor="${anchor}" fill="${ink}">${text}</text>`

  /** FB-01, FB-08: the tag that says how long, on a string from each neck that wants it, and the sum of the twin's scarf. */
  function tags(at: Plan): string {
    const o = now()
    const { crowd: c, spots } = at
    const [first = 0, second = 0] = spots
    const neck = 36 * at.k
    const twin = o.twin
    const long = o.parts > o.yard
    /** How wide the two cards are for each unit of their numbers, but for their edges. */
    const dp = shop.at().view.dp
    const front = twin !== null && !at.tall
    const letters = front ? 0.86 : Math.max(0.86, (13.2 * dp) / at.big)
    const [number, word] = [long ? 2.4 : 1.35, letters * (long ? 2.95 : 2.4)]
    const EDGES = 26
    // On the front of the table the two cards have to go in side by side: the board says yards too, so the word can go.
    const worn1 = twin ? sumWide(twin, o.yard, 1) : 0
    const sized = (wide: number): number =>
      front ? Math.min(at.big, (c.w + 10 - 2 * EDGES) / (wide + worn1)) : at.big
    const named = sized(number + word) * letters >= 13 * dp
    const wide = [number + (named ? word : 0), worn1] as const
    const size = sized(wide[0])
    const [w, w2] = [wide[0] * size + EDGES, wide[1] * size + EDGES]
    const h = at.big * 2.25 + 12
    const card = (q: Point, w: number, inner: string): string =>
      box(q.x - w / 2 + 3, q.y - h / 2 + 5, w, h, 12, { fill: 'rgba(80,40,30,.25)', w: 0 }) +
      box(q.x - w / 2, q.y - h / 2, w, h, 12, { fill: '#fffaf0', ink: '#8a5426' }) +
      inner
    const wanted = (q: Point): string =>
      card(
        q,
        w,
        mixed(q.x - w / 2 + EDGES / 2 + (number / 2) * size, q.y, o.parts, o.yard, size) +
          (named
            ? put(
                q.x + w / 2 - EDGES / 2,
                q.y,
                long ? NAME.wanted.more : NAME.wanted.one,
                letters * size,
                'end',
                GIVEN,
              )
            : ''),
      )
    const worn = (q: Point): string =>
      card(q, w2, sum(q.x - w2 / 2 + EDGES / 2, q.y, twin ?? [], o.yard, size, GIVEN).svg)
    /** The end of a string is on the bare neck, or the scarf, well under the chin. */
    const from = at.base - Math.min(170, tallOf(o.parts, at.b) * 0.62) * at.k
    const string = (x: number, q: Point): string => {
      const to = q.x + Math.sign(x - q.x) * Math.min(w / 2 - 14, Math.abs(x - q.x))
      const top = q.y - h / 2
      const y = Math.min(from, top - 6)
      return path(`M${s1(x)} ${s1(y)}Q${s1((x + to) / 2)} ${s1(y - 6)} ${s1(to)} ${s1(top + 4)}`, {
        ink: '#8a5426',
        w: 4,
      })
    }
    const point = (d: string): string => path(d, { fill: '#fffaf0', ink: '#8a5426', w: 4 })
    if (!twin) {
      const q: Point = {
        x: Math.min(c.x + c.w - w / 2 - 4, first + neck + 40 + w / 2 + (at.tall ? 26 : 0)),
        y: at.edge - h / 2 - 12,
      }
      return string(first + neck, q) + wanted(q)
    }
    if (front) {
      const y = at.edge + 54
      const apart = (w + w2) / 2 + 8
      const roomy = second - first >= apart
      const x = roomy ? first : c.x - 4 + w / 2
      const all = [x, roomy ? second : x + apart] as const
      return (
        spots
          .map((s, i) => {
            const half = (i ? w2 : w) / 2 - 24
            const to = Math.max((all[i] ?? s) - half, Math.min((all[i] ?? s) + half, s))
            return point(`M${s1(to - 11)} ${s1(y - h / 2 + 1)}h22L${s1(s)} ${s1(y - h / 2 - 16)}Z`)
          })
          .join('') +
        wanted({ x: all[0], y }) +
        worn({ x: all[1], y })
      )
    }
    const tag: Point = { x: c.x + c.w / 2, y: at.edge - (h + 26) - h / 2 - 10 }
    const sums: Point = {
      x: Math.min(second - neck - 48 - w2 / 2, tag.x + 30),
      y: at.edge - h / 2 - 12,
    }
    const side = sums.x + w2 / 2 - 4
    return (
      string(first + neck, tag) +
      string(second - neck, tag) +
      wanted(tag) +
      point(
        `M${s1(side)} ${s1(sums.y - 12)}L${s1(second - neck - 8)} ${s1(sums.y - 14)}L${s1(side)} ${s1(sums.y + 12)}Z`,
      ) +
      worn(sums)
    )
  }

  // ── the customers ──
  function drawCrowd(): void {
    const at = p()
    const o = now()
    const show = (length: readonly number[]): Cloth[] =>
      length.flatMap((k) => Array.from({ length: k }, () => cloth(k)))
    const busy = act > 0 && act < 1
    let [dx, tilt, down] = [0, 0, 0]
    let mood: Mood = 'calm'
    let [look, other] = [0, 0]
    let otherMood: Mood = 'calm'
    let around = ''
    if (act > 0 && end === 'right') {
      mood = otherMood = 'glad'
      if (busy) tilt = Math.sin(act * Math.PI * 4) * 6 * (1 - act)
      if (busy) down = -Math.abs(Math.sin(act * Math.PI * 4)) * 14 * (1 - act)
    }
    if (act > 0 && end === 'short') {
      mood = 'cold'
      if (busy) dx = Math.sin(act * 90) * 3.5
      const y = -(o.parts * at.b + 6)
      const size = Math.max(27, at.small / at.k)
      const words = (more: string): string =>
        `<text x="70" y="${s1(y + 12)}" font-size="${s1(size)}" ${more}>${NAME.brr}</text>`
      around =
        path(`M-58 ${s1(y - 14)}q-12 9 0 18t0 18M56 ${s1(y - 14)}q12 9 0 18t0 18`, {
          ink: '#2f6fa8',
          w: 5,
        }) +
        words('fill="#fffdf6" stroke="#fffdf6" stroke-width="8" stroke-linejoin="round"') +
        words('fill="#2f6fa8"')
    }
    if (act > 0 && end === 'long') {
      // It gropes about, walks into the table, and stands there seeing stars.
      const t = shop.calm ? 1 : act
      const bump = Math.max(0, 1 - Math.abs(t - 0.66) / 0.08)
      // Close beside its twin it leans the other way, and less.
      const way = o.twin && !at.tall ? -0.5 : 1
      tilt = t < 0.58 ? Math.sin(t * 16) * 6 * way : way * (6 + bump * 9)
      down = bump * 26
      if (t > 0.66)
        around = [0, 1, 2]
          .map((i) => {
            const a = i * 2.1 + t * 7
            return star(Math.cos(a) * 54, -woundTo(parts(), o.parts, at.b) - 26 + Math.sin(a) * 13)
          })
          .join('')
    }
    if (act > 0 && end === 'twin') {
      const across = act < 0.55
      look = across ? 1 : 0
      other = across ? -1 : 0
      mood = otherMood = 'puzzled'
    }
    // The twin's own scarf goes on as the twin's did, however it was sewn, so that they look the same (FB-08).
    const worn = end === 'twin' && o.twin ? o.twin : lengths()
    const [first = 0, second = 0] = at.spots
    const stand = (x: number, inner: string, d = 0, t = 0, y = 0): string =>
      `<g transform="translate(${s1(x + d)} ${s1(at.base + y)}) rotate(${s1(t)}) scale(${at.k.toFixed(3)})">${inner}</g>`
    crowdG.innerHTML =
      (o.twin
        ? stand(
            second,
            customer(animal, {
              need: o.parts,
              b: at.b,
              scarf: show(o.twin),
              wound: o.parts,
              mood: otherMood,
              look: other,
            }),
          )
        : '') +
      stand(
        first,
        customer(animal, {
          need: o.parts,
          b: at.b,
          scarf: end ? show(worn) : [],
          wound,
          mood,
          look,
        }) + around,
        dx,
        tilt,
        down,
      )
    const party = end === 'right' && busy
    partyG.innerHTML = party
      ? move(at.crowd.x + at.crowd.w / 2, at.edge, confetti(act * 2, at.crowd.w * 0.94, at.crowd.h))
      : ''
  }
  const star = (x: number, y: number): string =>
    path(`M${s1(x)} ${s1(y - 13)}l4 9l10 1l-7 7l2 10l-9 -5l-9 5l2 -10l-7 -7l10 -1Z`, {
      fill: '#ffd23f',
      ink: '#8a5a12',
      w: 3,
    })

  /** Which part of the board is going round at the scarf's own turn `t`: another one where it goes on in the twin's order. */
  function turn(t: number): number {
    const twin = end === 'twin' ? now().twin : null
    if (!twin) return t
    const mine = lengths()
    const used = new Set<number>()
    let from = 0
    for (const v of twin) {
      const i = mine.findIndex((m, j) => m === v && !used.has(j))
      used.add(i)
      if (t < from + v) return total(mine.slice(0, i)) + t - from
      from += v
    }
    return t
  }

  // ── the scraps ──
  /** Where a scrap's top left corner belongs, as things are. */
  function target(i: number, at: Plan): Point {
    const now = held?.moved ? held : null
    const sewn = now ? on.filter((x) => x !== now.i) : on
    const at0 = sewn.indexOf(i)
    if (at0 >= 0) {
      const before = total(sewn.slice(0, at0).map(n))
      const gap = now && now.place !== null && now.place <= at0 ? n(now.i) : 0
      return { x: at.x + (before + gap) * at.u, y: at.clothY }
    }
    if (off?.i === i) return { x: at.x + total(on.map(n)) * at.u, y: at.clothY + 7 }
    return slot(i, at)
  }
  /** Its own place in the basket, which waits for it. */
  function slot(i: number, at: Plan): Point {
    const row = Math.max(
      0,
      lie.findIndex((r) => r.includes(i)),
    )
    const all = lie[row] ?? []
    const wide = total(all.map(n)) * at.u
    const gap = Math.min(16, (at.w + 26 - wide) / Math.max(1, all.length - 1))
    const x = at.x + (at.w - wide - gap * (all.length - 1)) / 2
    const before = all.slice(0, all.indexOf(i))
    return { x: x + total(before.map(n)) * at.u + gap * before.length, y: at.row(row) }
  }
  /** Draws what has changed, and puts every scrap where it is now. */
  function drawScraps(): void {
    const at = p()
    const o = now()
    holesG.innerHTML = on
      .map((i) => {
        const q = slot(i, at)
        return box(q.x, q.y, n(i) * at.u, at.h, 6, { fill: 'rgba(110,60,20,.16)', w: 0 })
      })
      .join('')
    pieces.forEach((it, i) => {
      const w = n(i) * at.u
      const look = [w, at.h, at.small].map(s1).join()
      if (it.drawn !== look) {
        it.g.innerHTML = scrap(cloth(n(i)), w, at.h, [n(i), o.yard], at.small)
        it.drawn = look
      }
      const up = held?.moved && held.i === i
      it.g.setAttribute(
        'transform',
        `translate(${s1(it.at.x)} ${s1(it.at.y)})${up ? ' rotate(-2)' : ''}`,
      )
    })
    // Stitches where two pieces meet and lie still.
    let seams = ''
    const list = held?.moved ? [] : on
    list.forEach((i, j) => {
      const [a, b] = [pieces[list[j - 1] ?? -1], pieces[i]]
      if (!a || !b) return
      const x = b.at.x
      const meet = Math.abs(a.at.x + n(list[j - 1] ?? 0) * at.u - x) + Math.abs(a.at.y - b.at.y)
      if (meet > 1.5 || Math.abs(b.at.y - at.clothY) > 1) return
      for (let k = 0; k < 5; k++)
        seams += `M${s1(x - 7)} ${s1(at.clothY + at.h * (0.13 + k * 0.17))}l14 ${s1(at.h * 0.07)}`
    })
    let glow = ''
    if (end && wound < parts() && wound > 0 && act === 0)
      glow = box(at.x + turn(Math.floor(wound)) * at.u, at.clothY, at.u, at.h, 4, {
        fill: 'rgba(255,255,255,.45)',
        w: 0,
      })
    seamsG.innerHTML =
      path(seams, { ink: 'rgba(60,30,40,.45)', w: 7 }) + path(seams, { ink: '#fff', w: 4 }) + glow
  }
  function placeKeys(): void {
    const at = p()
    const { yard } = now()
    const live = shop.live()
    pieces.forEach(({ key }, i) => {
      // One on its way back from the end of the board is in the basket already.
      const q = on.includes(i) ? target(i, at) : slot(i, at)
      key.at(q.x, q.y, n(i) * at.u, at.h)
      key.name(on.includes(i) ? NAME.off(n(i), yard) : NAME.sew(n(i), yard))
      key.node.hidden = end !== null
      key.on(live)
    })
  }

  // ── the sum, and why ──
  /** FB-05: the sum as it stands; at the end, its total too, both ways where it is longer than a yard. */
  function drawSum(): void {
    const at = p()
    const o = now()
    const all = lengths()
    if (all.length === 0) {
      sumG.innerHTML = ''
      return
    }
    const mid = at.x + at.w / 2
    const done = total(all)
    const ends = why > 0 ? totals(done) : []
    const wide = (z: number): number =>
      sumWide(all, o.yard, z) + ends.reduce((w, e) => w + (e.wide + 1.1) * z, 0)
    const z = Math.min(at.big * 1.12, at.w / wide(1))
    const s = sum(mid - wide(z) / 2, at.sumY, all, o.yard, z)
    sumG.innerHTML = s.svg + tail(s.end, at.sumY, z, ends, end === 'right' ? GOOD : TERM)
  }
  interface End {
    readonly wide: number
    draw(x: number, y: number, z: number, ink: string): string
  }
  /** What a sum comes to: a fraction, and with a scarf longer than a yard the yards and what is left (FB-16). */
  function totals(done: number): End[] {
    const { yard, board } = now()
    const plain: End = {
      wide: fracWide(done, yard, 1),
      draw: (x, y, z, ink) => frac(x, y, [done, yard], z, ink),
    }
    if (done < yard || board === yard) return [plain]
    return [
      plain,
      {
        wide: done % yard ? 2.3 : 1,
        draw: (x, y, z, ink) => mixed(x, y, done, yard, z, ink),
      },
    ]
  }
  function tail(from: number, y: number, z: number, ends: readonly End[], ink: string): string {
    let x = from
    let html = ''
    for (const e of ends) {
      html += sign(x + z * 0.55, y, '=', z * 0.95)
      x += z * 1.1
      html += e.draw(x + (e.wide * z) / 2, y, z, ink)
      x += e.wide * z
    }
    return `<g opacity="${why.toFixed(2)}">${html}</g>`
  }
  /** FB-10: the twin's sum and the player's one above the other, the same lengths in line. */
  function twins(at: Plan): string {
    const o = now()
    const twin = o.twin ?? []
    const { basket: k } = at
    const y0 = at.sumY - at.big * 1.1 - 2
    const h = Math.min(k.y + k.h + 4, at.foot + 4) - y0
    const z = Math.min(at.big * 1.1, h * 0.17)
    const chip = (length: number): number => fracWide(length, o.yard, z) + z * 0.9
    const ends = totals(o.parts)
    const wide =
      twin.reduce((w, v) => w + chip(v), 0) +
      (twin.length - 1) * z +
      ends.reduce((w, e) => w + (e.wide + 1.1) * z, 0) +
      z * 0.4
    const ys = [y0 + h * 0.27, y0 + h * 0.73]
    const tallest = Math.min(h * 0.4, z * 2.7)
    let html = box(k.x - 3, y0, k.w + 6, k.y + k.h + 4 - y0, 14, {
      fill: '#fffaf0',
      ink: '#8a5426',
    })
    let x = at.x + (at.w - wide) / 2
    twin.forEach((v, i) => {
      const w = chip(v)
      if (i) {
        for (const y of ys) html += sign(x + z / 2, y, '+', z * 0.95)
        x += z
      }
      html += path(`M${s1(x + w / 2)} ${s1(ys[0] ?? 0)}V${s1(ys[1] ?? 0)}`, {
        ink: cloth(v).edge,
        w: 5,
        more: 'stroke-dasharray="0.1 11"',
      })
      for (const y of ys)
        html +=
          box(x, y - tallest / 2, w, tallest, 8, {
            fill: cloth(v).base,
            ink: cloth(v).edge,
            w: 4,
          }) +
          box(x + z * 0.2, y - z * 1.15, w - z * 0.4, z * 2.3, 7, { fill: '#fffdf6', w: 0 }) +
          frac(x + w / 2, y, [v, o.yard], z, MADE)
      x += w
    })
    for (const y of ys) html += tail(x + z * 0.2, y, z, ends, GIVEN)
    return `<g opacity="${why.toFixed(2)}">${html}</g>`
  }
  /** FB-07, FB-10: the line at the length wanted, and what is missing or too much. */
  function drawMark(): void {
    const at = p()
    const o = now()
    const t = chalked() ? 1 : ease(why)
    if (t <= 0) {
      markG.innerHTML = ''
      return
    }
    const x = at.x + o.parts * at.u
    const done = parts()
    let html = ''
    if (why > 0 && end === 'short') {
      const [x0, w] = [at.x + done * at.u, (o.parts - done) * at.u]
      const l = label(at.small)
      html +=
        box(x0 + 3, at.clothY + 3, w - 6, at.h - 6, 6, {
          fill: '#fffdf6',
          ink: TERM,
          w: 5,
          more: 'stroke-dasharray="11 9"',
        }) +
        box(x0 + (w - l.w) / 2, at.clothY + (at.h - l.h) / 2, l.w, l.h, 8, {
          fill: '#fffdf6',
          w: 0,
        }) +
        frac(x0 + w / 2, at.clothY + at.h / 2, [o.parts - done, o.yard], at.small, TERM)
    }
    if (why > 0 && end === 'long')
      html += box(x, at.clothY - 7, (done - o.parts) * at.u + 7, at.h + 14, 16, {
        fill: 'rgba(224,72,40,.22)',
        ink: TERM,
        w: 7,
      })
    html = `<g opacity="${why.toFixed(2)}">${html}</g>`
    const [y0, y1] = [at.board.y - 8 - (1 - t) * 60, at.clothY + at.h + 9 - (1 - t) * 60]
    const down = `M${s1(x)} ${s1(y0)}V${s1(y1)}`
    const right = x + 20 + at.small * HERE < at.board.x + at.board.w
    html += `<g opacity="${t.toFixed(2)}">${
      path(down, { ink: '#fffdf6', w: 11 }) +
      path(down, { ink: TERM, w: 5.5 }) +
      path(`M${s1(x - 13)} ${s1(y0 - 13)}h26l-13 17Z`, { fill: TERM, ink: TERM, w: 4 }) +
      // FB-07: where it is there from the start its head says what it is, on the side with room for that.
      (chalked()
        ? put(x + (right ? 20 : -20), y0 - 7, NAME.end, at.small, right ? 'start' : 'end', TERM)
        : '')
    }</g>`
    // The numbers of the pieces that the line or the ring goes over stay on top of them.
    let from = 0
    for (const i of end === 'long' ? on : []) {
      const l = label(at.small)
      const mid = at.x + (from + n(i) / 2) * at.u
      if (mid + l.w / 2 + 6 > x)
        html += move(
          mid - l.w / 2,
          at.clothY + (at.h - l.h) / 2,
          tab(cloth(n(i)), [n(i), o.yard], at.small),
        )
      from += n(i)
    }
    markG.innerHTML = html + (end === 'twin' && why > 0 ? twins(at) : '')
  }
  function draw(): void {
    drawTable()
    drawCrowd()
    drawScraps()
    drawSum()
    drawMark()
    placeKeys()
    shop.people([])
  }

  // ── the moves ──
  /** Everything to where it belongs, at once. */
  function settle(): void {
    const at = p()
    pieces.forEach((it, i) => {
      if (!(held?.moved && held.i === i)) it.at = target(i, at)
    })
  }
  function sew(next: number[], sound: 'cloth' | 'back'): void {
    on = next
    shop.play(sound)
    drawn()
    shop.changed()
    shop.say(NAME.now(lengths(), now().yard))
  }
  function drawn(): void {
    if (shop.calm) settle()
    drawScraps()
    drawSum()
    placeKeys()
    stage.wake()
  }
  /** It would run off the end: it shows that, and goes back with no word. */
  function refuse(i: number): void {
    shop.play('back')
    shop.begun()
    off = { i, left: 0.3 }
    drawn()
    shop.say(NAME.full)
  }
  function tap(i: number): void {
    if (!shop.live()) return
    if (on.includes(i))
      sew(
        on.filter((x) => x !== i),
        'back',
      )
    else if (parts() + n(i) > now().board) refuse(i)
    else sew([...on, i], 'cloth')
  }
  /** The scrap nearest a finger, if one is near. */
  function under(q: Point): number | null {
    const at = p()
    let best: number | null = null
    let least = 22 * shop.at().view.dp
    pieces.forEach((_, i) => {
      const r = target(i, at)
      const d = Math.hypot(
        Math.max(r.x - q.x, 0, q.x - r.x - n(i) * at.u),
        Math.max(r.y - q.y, 0, q.y - r.y - at.h),
      )
      if (d < least) [best, least] = [i, d]
    })
    return best
  }
  const finger: Finger = {
    down(q) {
      held = off = null
      if (!shop.live() || !order) return
      const i = under(q)
      const it = i === null ? undefined : pieces[i]
      if (i === null || !it) return
      held = { i, by: { x: q.x - it.at.x, y: q.y - it.at.y }, place: null, moved: false }
    },
    move(q) {
      const it = held && pieces[held.i]
      if (!held || !it) return
      if (!held.moved) {
        held.moved = true
        shop.play('lift')
        shop.begun()
        scrapsG.append(it.g)
      }
      const at = p()
      it.at = { x: q.x - held.by.x, y: q.y - held.by.y - 10 }
      const others = on.filter((x) => x !== held?.i)
      let x = at.x
      const place = others.filter((o) => {
        const w = n(o) * at.u
        x += w
        return x - w / 2 < q.x
      }).length
      const fits = total(others.map(n)) + n(held.i) <= now().board
      held.place = over(q, at) && fits ? place : null
      drawScraps()
      stage.wake()
    },
    up(q, far) {
      const h = held
      held = null
      if (!h) return
      if (!h.moved || !far) {
        tap(h.i)
        return
      }
      const others = on.filter((x) => x !== h.i)
      const was = on.indexOf(h.i)
      if (h.place !== null && h.place !== was) sew(others.toSpliced(h.place, 0, h.i), 'cloth')
      else if (h.place === null && was >= 0) sew(others, 'back')
      else if (h.place === null && over(q, p())) refuse(h.i)
      else {
        shop.play('back')
        drawn()
      }
    },
    cancel() {
      if (held?.moved) stage.wake()
      held = null
      if (order) placeKeys()
    },
  }
  /** FB-04: over the board, or near enough. */
  const over = (q: Point, at: Plan): boolean =>
    q.y > at.board.y - 70 && q.y < at.sumY + at.big * 0.6 && q.x > at.board.x - 30

  return {
    begin(next, work) {
      order = next
      const random = shop.looks()
      animal = pick(random, ANIMALS)
      const mixedUp = shuffled(CLOTHS, random)
      cloths = new Map(
        [...new Set(next.scraps)].map((length, i) => [
          length,
          mixedUp[i % mixedUp.length] as Cloth,
        ]),
      )
      lie = shuffled(rows(next.scraps, next.board) ?? [next.scraps.map((_, i) => i)], random).map(
        (r) => shuffled(r, random),
      )
      on = read(work, next) ?? []
      held = off = end = null
      wound = act = why = 0
      for (const { g, key } of pieces) {
        g.remove()
        key.node.remove()
      }
      // In the order they lie in, so that a keyboard goes along the rows.
      const keys = new Map(
        lie.flat().map((i) => [
          i,
          stage.key('', () => {
            tap(i)
          }),
        ]),
      )
      pieces = next.scraps.map((_, i) => ({
        g: stage.group(scrapsG),
        key: keys.get(i) as Key,
        at: { x: 0, y: 0 },
        drawn: '',
      }))
    },
    opening: () => (order?.twin ? TWIN : OPENING),
    told() {
      const o = order
      if (!o) return ''
      const { yard } = o
      return [
        NAME.job(animal.name, o.parts, yard),
        ...(o.twin ? [NAME.twin(animal.name, o.twin, yard)] : []),
        NAME.board(o.board / yard, yard),
        ...(chalked() ? [NAME.line(o.parts, yard)] : []),
        NAME.basket(
          lie
            .flat()
            .filter((i) => !on.includes(i))
            .map(n),
          yard,
        ),
        ...(on.length > 0 ? [NAME.now(lengths(), yard)] : []),
      ].join(' ')
    },
    work: () => ({ on }),
    ready: () => on.length > 1,
    submit(): Judged {
      const o = now()
      const verdict = judge(o, lengths())
      const done = parts()
      end = verdict
      held = off = null
      settle()
      drawScraps()
      placeKeys()
      const each = Math.min(0.3, 2.2 / done)
      const steps: Step[] = Array.from({ length: done }, (_, i) => ({
        at: 0.1 + i * each,
        for: each,
        sound: () => {
          shop.play('cloth')
        },
        show: (t: number) => {
          wound = i + t
          drawCrowd()
          drawScraps()
        },
      }))
      let t = 0.2 + done * each
      const acts = { right: 1.9, short: 1.5, long: 2, twin: 1.9 }[verdict]
      const heard = { right: 'dance', short: 'wobble', long: 'patter', twin: 'boing' } as const
      steps.push({
        at: t,
        for: acts,
        sound: () => {
          shop.play(heard[verdict])
        },
        show: (k) => {
          act = Math.max(0.001, k)
          drawCrowd()
          drawScraps()
        },
      })
      if (verdict === 'long')
        steps.push({
          at: t + acts * 0.64,
          sound: () => {
            shop.play('thump')
          },
        })
      t += acts * (verdict === 'right' ? 0.35 : 0.9)
      steps.push({
        at: t,
        for: 0.6,
        sound: () => {
          shop.play(verdict === 'right' ? 'star' : 'chalk')
        },
        show: (k) => {
          why = Math.max(0.01, k)
          drawMark()
          drawSum()
        },
      })
      const by = Math.abs(done - o.parts)
      return {
        right: verdict === 'right',
        line: RESULT[verdict],
        steps,
        told: {
          right: NAME.fits(done, o.yard),
          short: NAME.short(done, o.yard, by),
          long: NAME.long(done, o.yard, by),
          twin: NAME.same(done, o.yard),
        }[verdict],
      }
    },
    finger,
    layout() {
      held = off = null
      settle()
      draw()
    },
    frame(dt) {
      if (end || !order) return false
      const at = p()
      if (off && (off.left -= dt) <= 0) off = null
      let more = off !== null
      let moved = false
      pieces.forEach((it, i) => {
        if (held?.moved && held.i === i) return
        const to = target(i, at)
        const d = Math.hypot(to.x - it.at.x, to.y - it.at.y)
        if (d === 0) return
        moved = true
        if (shop.calm || d < 0.6) it.at = to
        else {
          it.at = { x: near(it.at.x, to.x, dt, 17), y: near(it.at.y, to.y, dt, 17) }
          more = true
        }
      })
      if (moved) drawScraps()
      return more
    },
    hint() {
      const o = order
      if (!o || on.length > 0 || held) return null
      const at = p()
      const first = ways(inOrder(o.scraps), o.parts)[0]?.[0]
      const i = lie.flat().find((x) => n(x) === first)
      if (i === undefined) return null
      const from = target(i, at)
      const half: Point = { x: (n(i) * at.u) / 2, y: at.h * 0.6 }
      return [
        { x: from.x + half.x, y: from.y + half.y },
        { x: at.x + half.x, y: at.clothY + half.y },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const FABRIC: Kind<Order> = {
  name: 'Fabric Shop',
  keeper: ['fabric', 'Ramanujan'],
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  room,
  make,
}
