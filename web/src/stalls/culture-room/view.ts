// The Culture Room up close (specs/stalls/w09-culture-room.md): a glass with the night's graph on it, a flask on a brass rail that
// starts wherever it stands, marks to plot with, and a night that shows what came of it, a reading at a time.
import { People9 } from '../../places/world-09/people.js'
import { ease, near, type Finger, type Key, type Point, type Step } from '../../town-games/stage.ts'
import type { Judged, Kind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { BLUE, GOLD, LESSON_LOOK, PALE, PAPER, INK, SKIN } from './skin.ts'
import {
  book,
  dawn,
  dot,
  flask,
  FLASK_HIGH,
  glass,
  label,
  lens,
  LOOKS,
  night,
  order,
  path,
  pill,
  put,
  rails,
  rich,
  see,
  shaker,
  stone,
  pillWide,
  text,
  tick,
  times,
  walls,
  wide,
  box,
  type Fact,
  type Page,
  typeOf,
  type Type,
  type Wide,
} from './draw.ts'
import {
  amount,
  cells,
  clock,
  cultureOf,
  doubled,
  halvings,
  judge,
  reading,
  ruleOf,
  rulesOf,
  spare,
  timeAt,
  written,
  type Setting,
} from './growth.ts'
import { art } from './lessons.ts'
import {
  heights,
  markAt,
  reach,
  snap,
  step as nextHeight,
  withMark,
  type Mark,
  type Marks,
} from './marks.ts'
import {
  along,
  lastOf,
  makesWay,
  marksOf,
  readingsOf,
  twicesOf,
  yesterdayOf,
  type End,
  type Named,
  type Readings,
  type Spot,
} from './names.ts'
import { fit, glassOf, planOf, RAIL, type Glass, type Plan } from './plan.ts'
import { isFirstEver, ROUNDS, type Night } from './rounds.ts'
import { again, isRight, restore, type Work } from './work.ts'
import { LESSONS, letterOf, lineFor, NAME, OPENING, openingOf, SIGN } from './words.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const f = (v: number): string => String(Math.round(v * 10) / 10)
/** A mark can be taken this far from its middle, and a flask this far from its own, in dp: 44 across at least (CR-57). */
const TAKE = 23
const GRAB = 32
/** The glass, round letters that stand on lines. */
const HALO = '#2b4a5c'
/** Yesterday's readings. */
const BEFORE = '#a9d3dc'
/** How far a notch draws in a flask that is held near it, as a part of the way to it. */
const PULL = 0.55

type Held =
  | { readonly what: 'flask'; readonly i: number; readonly off: number; to: number }
  | { readonly what: 'rung'; readonly off: number; to: number }
  | {
      readonly what: 'mark'
      readonly i: number
      /** The mark that was taken, or null for one that a finger has just made. */
      readonly from: Mark | null
      readonly dx: number
      readonly dy: number
      notch: number
      value: number
      y: number
    }
interface Show {
  /** The night: how dark, and how far along the rail it has come. */
  dark: number
  when: number
  /** What came of it: the bracket and the curve, then the crack, and then why. */
  met: number
  mend: number
  why: number
}

/** So many notches from one named time to the next: every hour, or every half hour where the notches are short. */
const hourOf = (n: Night): number => (n.notch === 15 ? 2 : 60 / n.notch)
/** A hint of how thick a flask looks with so many million in it. */
const thick = (n: Night, v: number): number => clamp((v / n.need) * 0.8, 0.03, 1)

function room({ view, shape }: Layout): string {
  const p = planOf(view, shape)
  const { whole: w } = p
  const joints =
    shape === 'wide'
      ? [p.book.x - 11, p.stone.x - 13, p.stone.x + p.stone.w + 14]
      : [w.x + w.w * 0.3, w.x + w.w * 0.68]
  return (
    walls(view.left, view.top, view.right - view.left, view.bottom - view.top, p.bench, joints) +
    (p.window ? dawn(p.window) : '')
  )
}

function make(shop: Shop): ShopGame<Night> {
  const { stage } = shop
  const G = (): SVGGElement => stage.group()
  const on = {
    night: G(),
    glass: G(),
    rich: G(),
    before: G(),
    last: G(),
    curve: G(),
    marks: G(),
    rails: G(),
    ghosts: G(),
    flasks: G(),
    said: G(),
    papers: G(),
    shaker: G(),
    lens: G(),
    book: G(),
    stones: G(),
    top: G(),
  }
  const drawn = new Map<SVGGElement, string>()
  function paint(g: SVGGElement, html: string): void {
    if (drawn.get(g) === html) return
    drawn.set(g, html)
    g.innerHTML = html
  }

  let round: Night | null = null
  let work: Work | null = null
  let active = 0
  let held: Held | null = null
  /** Where the flasks and the knob are drawn: they glide to where they are set. */
  let shown: number[] = []
  let rung = 0
  /** A mark that has just been put down, and how long ago. */
  let fresh1: { i: number; notch: number; t: number } | null = null
  let show: Show | null = null
  /** What has been written high up on the glass. */
  let aloft: Spot[] = []
  /** Where the night's numbers go, and those of the last try. */
  let called: Readings | null = null
  let missed: readonly End[] | null = null
  /** The numbers of the player's marks, which go over the flask as well. */
  let noted = ''
  /** Every rule the round's book can come to. */
  let rules: readonly Wide[] = []
  let type: Type | null = null
  let stale = true
  let clock1 = 0

  const n = (): Night => {
    if (!round) throw new Error('no round')
    return round
  }
  const w = (): Work => {
    if (!work) throw new Error('no round')
    return work
  }
  let plan: Plan | null = null
  let pane: Glass | null = null
  const p = (): Plan => (plan ??= planOf(shop.at().view, shop.at().shape))
  const g = (): Glass => (pane ??= glassOf(p(), n()))
  const two = (): boolean => n().cultures.length > 1
  const tint = (i: number): string => (two() ? (LOOKS[i]?.ink ?? BLUE) : BLUE)

  // ── the glass and what hangs on the wall ──
  function drawStill(): void {
    const a = g()
    const r = n()
    const hour = hourOf(r)
    paint(on.glass, glass(a, r.crewAt, r.notches, hour))
    let under = rails(a, r.crewAt, r.notches, hour)
    if (a.ladder) under += ladder(a)
    paint(on.rails, under)
  }
  /** CR-23: the amounts, each half the one above, on a brass rail of their own. */
  const rungY = (a: Glass, k: number): number => {
    const l = a.ladder
    const rungs = n().ladder?.rungs ?? 2
    return l ? l.top + ((l.bottom - l.top) * k) / (rungs - 1) : 0
  }
  function ladder(a: Glass): string {
    const l = a.ladder
    const r = n()
    if (!l || !r.ladder) return ''
    const [y0, y1] = [l.top - 16, l.bottom + 16]
    let s =
      box(l.x - 7 + 3, y0 + 4, RAIL, y1 - y0, 7, { fill: 'rgba(40,25,50,.25)' }) +
      box(l.x - 7, y0, RAIL, y1 - y0, 7, { fill: '#e9ae3c', ink: '#7a4a18', w: 2.4 }) +
      path(`M${f(l.x - 3)} ${f(y0 + 8)}V${f(y1 - 8)}`, { ink: '#fbe3a6', w: 2 })
    for (let k = 0; k < r.ladder.rungs; k++) {
      const y = rungY(a, k)
      s +=
        path(`M${f(l.x - 4)} ${f(y)}h9`, { ink: '#7a4a18', w: 2 }) +
        text(l.x - 27, y, a.size + 1.5, written(r.need / 2 ** (r.ladder.first + k)), { at: 'end' })
    }
    return s
  }
  /** What there is to know about the flask, on its label, or in a line each on the order (CR-55, CR-56). */
  const minutesOf = (i: number): number => cultureOf(n(), i).double * n().notch
  const doubling = (): number | null => (n().yesterday && !known() ? null : minutesOf(0))
  const free = (): string => SIGN.free(clock(timeAt(n(), 0)))
  function drawLabel(): string {
    const { label: at } = p()
    if (!at) return ''
    const r = n()
    const few = at.h < 86
    if (two())
      return label(
        at,
        r.cultures.flatMap((_, i) => [
          {
            text: SIGN.holds(amount(r, i, w())),
            big: true,
            letter: letterOf(r, i),
            tint: tint(i),
          },
          { text: SIGN.doubles(minutesOf(i)), big: false, letter: '' },
        ]),
      )
    const v = amount(r, 0, w())
    const small = (t: string) => ({ text: t, big: false })
    // It always says that it is the flask's: in the line over the amount, or with it.
    const holds = { text: SIGN.holds(v), big: true }
    const within = { text: show ? SIGN.had(v) : SIGN.within(v), big: true }
    const { wait } = cultureOf(r, 0)
    if (wait)
      return label(at, [within, small(SIGN.wakes(wait * r.notch)), small(SIGN.then(minutesOf(0)))])
    const rest = [small(SIGN.once), small(SIGN.every(doubling()))]
    if (r.ladder && (few || !show))
      return label(at, [
        small(free()),
        within,
        ...(few ? [small(SIGN.doubles(minutesOf(0)))] : rest),
      ])
    if (few) return label(at, [within, ...rest])
    return label(at, [small(show ? SIGN.started : SIGN.asleep), holds, ...rest])
  }
  function facts(): Fact[] {
    if (p().label) return []
    const r = n()
    const holds = (i: number): number => amount(r, i, w())
    if (two())
      return r.cultures.map((_, i) => ({
        text: SIGN.both(holds(i), minutesOf(i)),
        letter: letterOf(r, i),
        tint: tint(i),
      }))
    const { wait } = cultureOf(r, 0)
    const itsOwn = (t: string): Fact => ({ text: t, full: `The flask: ${t}` })
    return wait
      ? [itsOwn(SIGN.waking(holds(0), wait * r.notch)), { text: SIGN.woken(minutesOf(0)) }]
      : r.ladder
        ? [{ text: free() }, itsOwn(SIGN.both(holds(0), minutesOf(0)))]
        : [{ text: SIGN.flask(holds(0)) }, { text: SIGN.doubles(doubling()) }]
  }
  /** CR-36: how fast it doubles is written down once the result has shown it. */
  const known = (): boolean => (show?.why ?? 0) > 0

  const number = (it: Named | End | null | undefined, look: { fill: string }): string => {
    if (!it) return ''
    const tie = 'tie' in it ? it.tie : null
    const [x, y, tw, th] = it.spot
    const { stem } = it
    return (
      (stem
        ? path(`M${f(stem[0] + 0.5)} ${f(stem[1])}v${f(stem[3])}`, { ink: look.fill, w: 1.4 })
        : '') +
      (tie
        ? path(`M${tie.map((q) => `${f(q.x)} ${f(q.y)}`).join('L')}`, { ink: look.fill, w: 1.4 })
        : '') +
      text(x + tw / 2, y + th / 2, it.size, it.words, { ...look, halo: HALO })
    )
  }

  // ── what the player plots ──
  function drawMarks(): void {
    const a = g()
    const r = n()
    let lines = ''
    let dots = ''
    let names = ''
    const end = [a.x(r.crewAt), a.y(r.need)] as const
    const lots = w().marks.map((lot, i): Marks => {
      const h = held
      if (h?.what !== 'mark' || h.i !== i) return lot
      const rest = h.from ? withMark(lot, h.from.notch, null) : lot
      return withMark(rest, h.notch, h.value)
    })
    // The one last touched is on top.
    const order1 = two() ? [1 - active, active] : [0]
    for (const i of order1) {
      const lot = lots[i] ?? []
      if (lot.length > 0)
        lines += path(
          `M${[...lot.map((m) => [a.x(m.notch), a.y(m.value)] as const), end].map((q) => q.map(f).join(' ')).join('L')}`,
          {
            ink: two() ? tint(i) : 'rgba(255,250,240,.7)',
            w: 2.4,
            more: `stroke-dasharray="3 7"${two() && i !== active ? ' opacity=".6"' : ''}`,
          },
        )
      for (const m of lot) {
        const [x, y] = [a.x(m.notch), a.y(m.value)]
        const mine = held?.what === 'mark' && held.i === i && held.notch === m.notch
        const pop = fresh1?.i === i && fresh1.notch === m.notch ? fresh1.t : 1
        const k = mine ? 1.35 : 1 + 0.5 * Math.sin(Math.min(1, pop) * Math.PI) * (1 - pop)
        dots += put(
          x,
          y,
          k,
          dot(0, 0, 7, { fill: two() ? tint(i) : PAPER, ink: INK, w: 2 }) +
            (mine ? dot(0, 0, 12, { ink: 'rgba(255,250,240,.55)', w: 2 }) : ''),
        )
      }
    }
    if (!show) {
      const at = (m: Mark): Point => ({ x: a.x(m.notch), y: a.y(m.value) })
      // The ones of the flask last touched find their places first.
      const all = order1.toReversed().flatMap((i) =>
        (lots[i] ?? []).map((m) => ({
          ...at(m),
          i,
          words: written(m.value),
          held: held?.what === 'mark' && held.i === i && held.notch === m.notch,
        })),
      )
      const through = lots.map((lot) =>
        lot.length ? [...lot.map(at), { x: end[0], y: end[1] }] : [],
      )
      const theirs = lasts().map((e) => e.spot)
      for (const it of marksOf(a, r, all, through, theirs)) {
        names += number(it, { fill: PAPER })
        if (it) aloft.push(it.spot)
      }
      for (const m of all) aloft.push([m.x - 7, m.y - 7, 14, 14])
      aloft.push(...through.flatMap(along))
    }
    const gold = dot(...end, 7, { fill: GOLD, ink: INK, w: 2 })
    const k = show ? 0.42 : 1
    paint(on.marks, see(k, lines) + (show ? '' : gold) + see(k, dots))
    noted = names
    // Its number, over the finger that would hide it.
    let top = ''
    if (held?.what === 'mark') {
      const x = clamp(a.x(held.notch), a.box.x + 40, a.box.x + a.box.w - 40)
      const y = Math.max(a.box.y + 18, Math.min(a.y(held.value), held.y) - 48)
      top = pill(x, y, written(held.value), 20, PAPER)
    }
    // A finger hides the time under its flask, so it is at the top of its line on the graph too.
    if (held?.what === 'flask') {
      const at = w().at[held.i] ?? 0
      const x = a.x(at)
      const y = a.y(a.max) + 6
      top =
        path(`M${f(x)} ${f(a.axis)}V${f(y)}`, {
          ink: 'rgba(244,199,94,.75)',
          w: 2.4,
          more: 'stroke-dasharray="2 7"',
        }) + pill(x, y, clock(timeAt(r, at)), 18)
    }
    paint(on.top, top)
  }

  // ── curves ──
  const course = (i: number, set: Setting, to: number, how = cells): string => {
    const a = g()
    const r = n()
    const from = set.at[i] ?? 0
    const points: string[] = []
    const steps = Math.max(1, Math.ceil((to - from) * 9))
    for (let j = 0; j <= steps; j++) {
      const t = from + ((to - from) * j) / steps
      points.push(`${f(a.x(t))} ${f(Math.max(a.top - 6, a.y(how(r, i, set, t))))}`)
    }
    return `M${points.join('L')}`
  }
  const lasts = (): readonly End[] => {
    const { last } = w()
    return !last || show ? [] : (missed ??= lastOf(g(), n(), last))
  }
  /** CR-11, CR-36: what is known from before stands on top of everything the player puts on the glass. */
  function drawSaid(): void {
    const r = n()
    const y = yesterdayOf(g(), r)
    let s = ''
    if (y && !(show && show.when > 0))
      for (const it of [...y.numbers, y.title]) {
        s += number(it, { fill: BEFORE })
        if (it) aloft.push(it.spot)
      }
    for (const e of lasts()) {
      s += number(e, { fill: two() && e.i !== null ? tint(e.i) : '#c3d2d4' })
      aloft.push(e.spot)
    }
    paint(on.said, s + noted)
  }
  /** CR-36. */
  function drawBefore(): void {
    const r = n()
    const y = yesterdayOf(g(), r)
    if (!y) {
      paint(on.before, '')
      return
    }
    const quiet = show !== null && show.when > 0
    let s = path(`M${y.dots.map((q) => `${f(q.x)} ${f(q.y)}`).join('L')}`, { ink: BEFORE, w: 2 })
    for (const q of y.dots) s += dot(q.x, q.y, 4.6, { fill: BEFORE, ink: INK, w: 1.6 })
    paint(on.before, see(quiet ? 0.35 : 1, s))
  }
  /** CR-11: what missed, faint, with its flask and what it came to. */
  function drawLast(): void {
    const { last } = w()
    if (!last || show) {
      paint(on.last, '')
      paint(on.ghosts, '')
      return
    }
    const a = g()
    const r = n()
    let s = ''
    let ghosts = ''
    r.cultures.forEach((_, i) => {
      const v = cells(r, i, last, r.crewAt)
      const [x, y] = [a.x(r.crewAt), a.y(v)]
      s += path(course(i, last, r.crewAt), {
        ink: two() ? tint(i) : '#c3d2d4',
        w: 2.6,
        more: 'stroke-dasharray="2 7"',
      })
      s += dot(x, y, 5, { fill: HALO, ink: '#c3d2d4', w: 2 })
      if (r.ladder && a.ladder)
        ghosts += dot(a.ladder.x, rungY(a, last.rung), 9, {
          ink: '#7a4a18',
          w: 2,
          more: 'stroke-dasharray="3 4"',
        })
      else if (last.at[i] !== w().at[i] || held?.what === 'flask')
        ghosts += see(
          0.36,
          put(
            a.x(last.at[i] ?? 0),
            (a.rails[i] ?? 0) + 4,
            a.flask,
            flask(0.05, `last${String(i)}`, letterOf(r, i), tint(i)),
          ),
        )
    })
    paint(on.last, see(0.75, s))
    paint(on.ghosts, ghosts)
  }
  /** §3: the readings, one by one, and the curve through them. */
  function drawCurve(): void {
    const s = show
    if (!s) {
      paint(on.curve, '')
      return
    }
    const a = g()
    const r = n()
    const set = w()
    let lines = ''
    let dots = ''
    let names = ''
    // Where everything will be at the end, so that nothing moves over as the night goes on.
    const at = (called ??= readingsOf(a, r, set))
    const all = r.cultures.map((_, i) => ({ i, how: judge(r, i, set) }))
    for (const { i, how } of all) {
      const from = set.at[i] ?? 0
      if (s.when < from) continue
      const won = how === 'right' && s.met > 0
      const ink = won && !two() ? GOLD : tint(i)
      const dash = two() ? (LOOKS[i]?.dash ?? '') : ''
      const to = Math.min(s.when, r.crewAt)
      // Where the food ran low, what doubling alone would have come to.
      if (how === 'more') {
        const turn = r.crewAt - spare(r, i, set)
        if (to > turn) {
          let end = to
          while (doubled(r, i, set, end) > a.max && end > turn) end -= 0.05
          lines += path(course(i, set, end, doubled).replace(/^M/, 'M'), {
            ink: 'rgba(244,199,94,.8)',
            w: 2.6,
            more: 'stroke-dasharray="2 8"',
          })
        }
      }
      if (to > from)
        lines +=
          path(course(i, set, to), { ink: INK, w: 7, more: 'opacity=".35"' }) +
          path(course(i, set, to), {
            ink,
            w: 3.8,
            more: dash ? `stroke-dasharray="${dash}"` : '',
          })
      for (let k = from; k <= to + 1e-6; k++) {
        const v = cells(r, i, set, k)
        const [x, y] = [a.x(k), a.y(v)]
        const last = k === r.crewAt
        // Each lands with a little pop: the last one with what it settles.
        const age = last ? clamp(s.met * 1.6, 0, 1) : clamp((s.when - k) * 2.2, 0, 1)
        const size = (last ? 7.5 : 6) * (1 + 0.55 * (1 - age))
        dots += dot(x, y, size, { fill: ink, ink: INK, w: 1.9 })
        if (!last) names += number(at.numbers[i]?.get(k), { fill: two() ? tint(i) : PALE })
      }
      if (how === 'right' && s.why > 0 && !two()) lines += why(i, s.why, at)
    }
    // What it came to, big, beside the last reading: the higher number over the lower one, each in its curve's color.
    if (s.when >= r.crewAt)
      for (const e of at.ends)
        names += number(e, { fill: two() && e.i !== null ? tint(e.i) : '#fff' })
    const flash = s.met > 0 && all.every((q) => q.how === 'right') ? s.met : 0
    const [bx, by] = [a.x(r.crewAt), a.y(r.need)]
    const glow = flash
      ? dot(bx, by, 16 + 26 * flash, {
          ink: GOLD,
          w: 5 * (1 - flash),
          more: `opacity="${f(1 - flash)}"`,
        })
      : ''
    aloft.push(...at.ends.map((e) => e.spot))
    paint(on.curve, glow + lines + dots + names)
  }
  /** CR-47: each doubling, an arc from one reading to the next; where they are close together, only what it does. */
  function why(i: number, k: number, at: Readings): string {
    const a = g()
    const r = n()
    const set = w()
    const { double, wait } = cultureOf(r, i)
    const many = halvings(r, i, set)
    const from = (set.at[i] ?? 0) + wait
    const ink = '#fbe3a6'
    // Where the notches are close together it goes under the curve, as far as that is high enough over the bottom line.
    const close = a.x(double) - a.x(0) < 46 ? twicesOf(a, r, set, at) : null
    let s = ''
    for (let j = 0; j < many; j++) {
      const seen = clamp(k * many - j, 0, 1)
      if (seen <= 0) continue
      const [n0, n1] = [from + j * double, from + (j + 1) * double]
      const [x0, x1] = [a.x(n0), a.x(n1)]
      const [y0, y1] = [a.y(cells(r, i, set, n0)), a.y(cells(r, i, set, n1))]
      if (close) {
        const spot = close[j]
        if (!spot) continue
        const [x, y] = [spot[0] + spot[2] / 2, spot[1] + spot[3] / 2]
        s += see(seen, text(x, y, a.size, '×2', { fill: ink, halo: HALO }))
        continue
      }
      // Over the numbers, which stand on the readings; the last one comes down beside the bracket.
      const last = j === many - 1
      const [ax, ay] = [x0 + 3, y0 - 30]
      const [bx, by] = last ? [x1 - 21, y1 - 7] : [x1 - 5, y1 - 30]
      const [cx, cy] = [(ax + bx) / 2 - 4, Math.min(ay, by) - (last ? 13 : 17)]
      const mx = 0.25 * ax + 0.5 * cx + 0.25 * bx
      const my = 0.25 * ay + 0.5 * cy + 0.25 * by
      const turn = Math.atan2(by - cy, bx - cx)
      const tip = (d: number): string =>
        `${f(bx - Math.cos(turn + d) * 9)} ${f(by - Math.sin(turn + d) * 9)}`
      const [tx, ty] = [mx - (last ? 6 : 0), my - 11]
      aloft.push([tx - a.size / 2, ty - a.size / 2, a.size, a.size])
      s += see(
        seen,
        path(
          `M${f(ax)} ${f(ay)}Q${f(cx)} ${f(cy)} ${f(bx)} ${f(by)}M${tip(0.5)}L${f(bx)} ${f(by)}L${tip(-0.5)}`,
          { ink, w: 2.4 },
        ) + text(tx, ty, a.size, '×2', { fill: ink, halo: HALO }),
      )
    }
    return s
  }

  // ── the flasks ──
  function drawFlasks(): void {
    const a = g()
    const r = n()
    const set = w()
    let s = ''
    // The times on the wall, but for one that the flask's own would half cover.
    const own = two()
      ? null
      : [a.x(shown[0] ?? 0), pillWide(clock(timeAt(r, set.at[0] ?? 0)), a.size + 2.5)]
    let pills = times(a, r.crewAt, r.notches, hourOf(r), (k) => clock(timeAt(r, k)), own)
    const order1 = two() ? [0, 1] : [0]
    for (const i of order1) {
      const y = (a.rails[i] ?? 0) + 4
      const x = a.x(shown[i] ?? 0)
      const mine = (held?.what === 'flask' && held.i === i) || false
      const now = show
        ? cells(r, i, set, clamp(show.when, set.at[i] ?? 0, r.crewAt))
        : amount(r, i, set)
      const rock =
        show && show.when >= (set.at[i] ?? 0) && show.met === 0 && !shop.calm
          ? Math.sin(clock1 * 17) * 4
          : 0
      s += put(
        x,
        y - (mine ? 5 : 0),
        a.flask * (mine ? 1.07 : 1),
        flask(thick(r, now), `flask${String(i)}`, letterOf(r, i), tint(i)),
        rock,
      )
      const time = clock(timeAt(r, set.at[i] ?? 0))
      if (two()) {
        const size = a.size + 1
        const w1 = wide(time, size) + size
        const side = x + 26 + w1 < a.right + 14 ? 1 : -1
        pills += pill(x + side * (24 + w1 / 2), y - 17, time, size)
      } else pills += pill(x, a.times, time, a.size + 2.5)
    }
    // What is in it stands on the graph from the start, where the flask is.
    if (!show)
      r.cultures.forEach((_, i) => {
        s =
          dot(a.x(shown[i] ?? 0), a.y(amount(r, i, set)), 5.5, {
            fill: tint(i),
            ink: INK,
            w: 1.8,
          }) + s
      })
    if (a.ladder && r.ladder) {
      const y = rungY(a, rung)
      const mine = held?.what === 'rung'
      const words = written(amount(r, 0, set))
      const size = a.size + 1.5
      pills += pill(a.ladder.x - 27 - wide(words, size) / 2 + 2, rungY(a, set.rung), words, size)
      // A drop on its way into the flask.
      s += put(
        a.ladder.x + 0.5,
        y,
        mine ? 1.12 : 1,
        dot(0, 2, 17, { fill: 'rgba(40,25,50,.25)' }) +
          dot(0, 0, 16.5, { fill: PAPER, ink: INK, w: 2.6 }) +
          path('M0 -10Q8 -1 8 4a8 8 0 0 1 -16 0Q-8 -1 0 -10z', {
            fill: '#f0d183',
            ink: '#7a4a18',
            w: 2,
          }) +
          path('M-4 5q1 3 4 3.5', { ink: '#fff', w: 1.8 }),
      )
    }
    paint(on.flasks, s + pills)
  }

  // ── the bench ──
  const unit = (): number => {
    const r = n()
    return r.ladder ? r.need / 2 ** (r.ladder.first + r.ladder.rungs - 1) : amount(r, active, w())
  }
  function drawBench(): void {
    const q = p()
    const r = n()
    const set = w()
    const s = show
    const at = set.at[active] ?? 0
    // The lens, a doubling at a time while the night runs.
    if (q.lens) {
      const now = s
        ? cells(r, active, set, clamp(Math.floor(s.when + 1e-6), at, r.crewAt))
        : amount(r, active, set)
      const end = s ? cells(r, active, set, r.crewAt) : amount(r, active, set)
      const c = q.lens
      paint(
        on.lens,
        lens(
          c.x,
          c.y,
          c.r,
          Math.max(1, Math.round(now / unit())),
          Math.max(1, Math.round(end / unit())),
        ),
      )
    } else paint(on.lens, '')
    const how = judge(r, active, set)
    const rule = ruleOf(r, active, set)
    const sum = reading(rule.sum)
    const real = reading(cells(r, active, set, r.crewAt))
    const page: Page = {
      start: written(rule.start),
      minutes: String(rule.minutes),
      wait: rule.wait === null ? null : String(rule.wait),
      double: r.yesterday && !known() ? '?' : String(rule.double),
      // What it has been warm for is only what it has grown for once the wait is off it.
      legend: [rule.wait === null ? SIGN.growing : SIGN.warm, SIGN.toDouble],
      mine: r.ladder ? 'start' : 'minutes',
      at: clock(r.crew),
      sum: s && s.why > 0 ? { text: sum.text, about: !sum.exact, seen: ease(s.why) } : null,
      but: how === 'more' ? `${real.exact ? '' : 'about '}${real.text}` : null,
      letter: letterOf(r, active),
      tint: tint(active),
    }
    paint(on.book, book(q.book, page, (type ??= typeOf(q.book, page, rules))))
    // The stone, or one to each flask.
    const many = r.cultures.length
    const gap = 6
    const sw = (q.stone.w - gap * (many - 1)) / many
    let stones = ''
    r.cultures.forEach((_, i) => {
      const box1: Rect = { ...q.stone, x: q.stone.x + i * (sw + gap), w: sw }
      const how1 = judge(r, i, set)
      const k = s ? ease(s.mend) : 0
      stones += stone(
        box1,
        k === 0 || how1 === 'less' ? 'open' : how1 === 'right' ? 'whole' : 'patchy',
        k,
        letterOf(r, i),
        tint(i),
      )
      if (how1 === 'right' && k >= 1) stones += tick(box1.x + sw - 3, box1.y + 3, two() ? 10 : 12)
    })
    paint(on.stones, stones)
    const time = s && s.when > 0 ? timeAt(r, clamp(s.when, 0, r.crewAt)) : timeAt(r, at)
    paint(
      on.shaker,
      q.shaker
        ? shaker(
            q.shaker,
            (two() && !s ? `${letterOf(r, active)} ` : '') + clock(Math.floor(time / 5) * 5),
            s && s.met === 0 && !shop.calm ? Math.sin(clock1 * 17) * 2.5 : 0,
            !!s && s.met === 0,
          )
        : '',
    )
    paint(on.night, q.window && s ? night(q.window, s.dark) : '')
  }
  function draw(): void {
    if (!round || !work) return
    stale = false
    aloft = []
    drawBefore()
    drawMarks()
    drawLast()
    drawCurve()
    drawSaid()
    // CR-57: settled when a night begins, so that they don't go in the middle of it.
    const night1 = show ? w() : null
    paint(on.rich, makesWay(g(), n(), night1, show ? null : w().last, aloft) ? '' : rich(g()))
    drawFlasks()
    drawBench()
    paint(on.papers, order(p().order, clock(n().crew), n().need, two(), facts()) + drawLabel())
  }

  // ── what the player does ──
  function change(next: Partial<Work>): void {
    work = { ...w(), ...next }
    stale = true
    nameKeys()
    shop.changed()
  }
  function setAt(i: number, notch: number): void {
    const to = clamp(Math.round(notch), 0, n().crewAt)
    active = i
    stale = true
    if (w().at[i] === to) return
    shop.play('tick')
    change({ at: w().at.map((v, j) => (j === i ? to : v)) })
  }
  function setRung(k: number): void {
    const to = clamp(Math.round(k), 0, (n().ladder?.rungs ?? 1) - 1)
    stale = true
    if (w().rung === to) return
    shop.play('tick')
    change({ rung: to })
  }
  function setMark(i: number, notch: number, value: number | null, was: Mark | null = null): void {
    active = i
    const lot = w().marks[i] ?? []
    const rest = was ? withMark(lot, was.notch, null) : lot
    if (value !== null) fresh1 = { i, notch, t: 0 }
    change({ marks: w().marks.map((m, j) => (j === i ? withMark(rest, notch, value) : m)) })
  }

  const notchAt = (x: number): number => {
    const a = g()
    return ((x - a.left) / (a.right - a.left)) * (n().notches - 1)
  }
  const rungAt = (y: number): number => {
    const l = g().ladder
    return l ? ((y - l.top) / (l.bottom - l.top)) * ((n().ladder?.rungs ?? 2) - 1) : 0
  }
  /** How high over the bottom line, in dp, and how many dp there are to a million. */
  const up = (y: number): number => (g().axis - y) / shop.at().view.dp
  const dpTo = (): number => g().u / shop.at().view.dp
  function nearest(q: Point): { i: number; mark: Mark } | null {
    const a = g()
    const far = TAKE * shop.at().view.dp
    let best: { i: number; mark: Mark; d: number } | null = null
    w().marks.forEach((lot, i) => {
      for (const mark of lot) {
        // One in the next column has to be meant: the columns are narrow on a phone held upright.
        const next = Math.round(notchAt(q.x)) === mark.notch ? 0 : 12 * shop.at().view.dp
        const d =
          Math.hypot(a.x(mark.notch) - q.x, a.y(mark.value) - q.y) + next - (i === active ? 4 : 0)
        if (d <= far && (!best || d < best.d)) best = { i, mark, d }
      }
    })
    return best
  }
  const finger: Finger = {
    down(q) {
      if (!round) return
      const a = g()
      const { dp } = shop.at().view
      if (a.ladder && q.x < a.box.x + 2 && q.y > a.box.y - 10 && q.y < a.axis + 40) {
        const y = rungY(a, w().rung)
        const on1 = Math.abs(q.y - y) < 24 * dp
        held = { what: 'rung', off: on1 ? y - q.y : 0, to: rung }
        shop.play('lift')
      } else if (
        q.y > a.axis + 7 &&
        q.y < p().bench + 4 &&
        q.x > a.box.x - 12 &&
        q.x < a.box.x + a.box.w + 12
      ) {
        if (a.ladder) return
        const [r0 = 0] = a.rails
        const i = a.rails.length > 1 && q.y > r0 + RAIL + 5 ? 1 : 0
        // Where it is set, though it may still be on its way there.
        const x = a.x(w().at[i] ?? 0)
        const on1 = Math.abs(q.x - x) < GRAB * dp
        held = { what: 'flask', i, off: on1 ? x - q.x : 0, to: shown[i] ?? 0 }
        active = i
        shop.play('lift')
      } else if (
        q.y > a.box.y &&
        q.y <= a.axis + 7 &&
        q.x > a.box.x &&
        q.x < a.x(n().crewAt - 0.45)
      ) {
        const found = nearest(q)
        const i = found?.i ?? active
        active = i
        const from = found?.mark ?? null
        const notch = from?.notch ?? clamp(Math.round(notchAt(q.x)), 0, n().crewAt - 1)
        const value = from?.value ?? snap(n(), dpTo(), up(q.y))
        held = {
          what: 'mark',
          i,
          from,
          dx: from ? a.x(from.notch) - q.x : 0,
          dy: from ? reach(n(), dpTo(), from.value) - up(q.y) : 0,
          notch,
          value,
          y: q.y,
        }
        shop.play('hover')
      }
      if (held) shop.begun()
      stale = true
    },
    move(q) {
      const h = held
      if (!h) return
      stale = true
      if (h.what === 'flask') {
        h.to = clamp(notchAt(q.x + h.off), 0, n().crewAt)
        setAt(h.i, h.to)
      } else if (h.what === 'rung') {
        h.to = clamp(rungAt(q.y + h.off), 0, (n().ladder?.rungs ?? 1) - 1)
        setRung(h.to)
      } else {
        const notch = clamp(Math.round(notchAt(q.x + h.dx)), 0, n().crewAt - 1)
        const value = snap(n(), dpTo(), up(q.y) + h.dy)
        if (notch !== h.notch || value !== h.value) shop.play('hover')
        Object.assign(h, { notch, value, y: q.y })
      }
    },
    up(q, far) {
      const h = held
      held = null
      stale = true
      if (!h) return
      if (h.what === 'flask') {
        // A tap brings the flask to its notch, wherever the flask is on its way to.
        if (!far) setAt(h.i, notchAt(q.x))
        return
      }
      if (h.what === 'rung') {
        if (!far) setRung(rungAt(q.y))
        return
      }
      if (h.from && !far) {
        shop.play('back')
        setMark(h.i, h.from.notch, null)
        return
      }
      shop.play('chalk')
      setMark(h.i, h.notch, h.value, h.from)
    },
    cancel() {
      held = null
      stale = true
    },
  }

  // ── the keyboard and the screen reader (CR-58) ──
  type Way = 'less' | 'more' | 'far less' | 'far more' | 'none' | 'press'
  function slider(name: string, act: (way: Way) => void, upright: boolean): Key {
    const key = stage.key(name, () => {
      if (shop.live()) act('press')
    })
    const { node } = key
    node.setAttribute('role', 'slider')
    if (upright) node.setAttribute('aria-orientation', 'vertical')
    const ways: Readonly<Record<string, Way>> = {
      ArrowLeft: 'less',
      ArrowDown: 'less',
      ArrowRight: 'more',
      ArrowUp: 'more',
      PageDown: 'far less',
      PageUp: 'far more',
      Delete: 'none',
      Backspace: 'none',
    }
    node.addEventListener('keydown', (e) => {
      const way = ways[e.key]
      if (!way || e.ctrlKey || e.metaKey || e.altKey) return
      e.preventDefault()
      if (shop.live()) act(way)
      stage.wake()
    })
    return key
  }
  /** Two flasks at most, and eleven notches. */
  const flaskKeys = [0, 1].map((i) =>
    slider(
      '',
      (way) => {
        const [at = 0] = [w().at[i]]
        // A press goes one notch back, and from the first one round to the crew's time.
        if (way === 'press') setAt(i, at > 0 ? at - 1 : n().crewAt)
        else if (way !== 'none')
          setAt(i, at + (way.endsWith('more') ? 1 : -1) * (way.startsWith('far') ? hourOf(n()) : 1))
      },
      false,
    ),
  )
  const amountKey = slider(
    NAME.amount,
    (way) => {
      const last = (n().ladder?.rungs ?? 1) - 1
      if (way === 'press') setRung(w().rung < last ? w().rung + 1 : 0)
      else if (way !== 'none') setRung(w().rung + (way.endsWith('more') ? -1 : 1))
    },
    true,
  )
  const markKeys = Array.from({ length: 2 * 11 }, (_, k) => {
    const [i, notch] = [Math.floor(k / 11), k % 11]
    return slider(
      '',
      (way) => {
        const now = markAt(w().marks[i] ?? [], notch)?.value ?? null
        if (way === 'none') {
          if (now === null) return
          shop.play('back')
          setMark(i, notch, null)
          return
        }
        // A press halves it, and after the last halving there is none.
        const halving = way === 'press' || way.startsWith('far')
        const next = nextHeight(n(), now, way.endsWith('more') ? 1 : -1, halving)
        if (way === 'press' && next === now) {
          shop.play('back')
          setMark(i, notch, null)
        } else if (next !== now) {
          shop.play('hover')
          setMark(i, notch, next)
        }
      },
      true,
    )
  })
  const range = (key: Key, now: number, min: number, max: number, words: string): void => {
    const { node } = key
    node.setAttribute('aria-valuemin', String(min))
    node.setAttribute('aria-valuemax', String(max))
    node.setAttribute('aria-valuenow', String(now))
    node.setAttribute('aria-valuetext', words)
  }
  function nameKeys(): void {
    if (!round || !work) return
    const r = round
    const set = work
    flaskKeys.forEach((key, i) => {
      const there = i < r.cultures.length && !r.ladder
      key.node.hidden = !there
      if (!there) return
      key.name(NAME.flask(r, i))
      range(key, set.at[i] ?? 0, 0, r.crewAt, NAME.starts(r, i, set))
    })
    amountKey.node.hidden = !r.ladder
    if (r.ladder)
      range(amountKey, r.ladder.rungs - 1 - set.rung, 0, r.ladder.rungs - 1, NAME.holds(r, set))
    const all = heights(r)
    markKeys.forEach((key, k) => {
      const [i, notch] = [Math.floor(k / 11), k % 11]
      const there = i < r.cultures.length && notch < r.crewAt
      key.node.hidden = !there
      if (!there) return
      const now = markAt(set.marks[i] ?? [], notch)?.value ?? null
      key.name(NAME.mark(r, i, notch))
      range(
        key,
        now === null ? 0 : all.length - all.indexOf(now),
        0,
        all.length,
        now === null ? NAME.none : NAME.million(now),
      )
    })
  }
  function placeKeys(): void {
    if (!round) return
    const a = g()
    const col = a.x(1) - a.x(0)
    flaskKeys.forEach((key, i) => {
      const y = a.rails[i] ?? a.rails[0] ?? 0
      const high = FLASK_HIGH * a.flask
      key.at(a.left - 24, y - high + 4, a.right - a.left + 44, high + RAIL)
    })
    if (a.ladder)
      amountKey.at(a.ladder.x - 24, a.ladder.top - 22, 48, a.ladder.bottom - a.ladder.top + 44)
    markKeys.forEach((key, k) => {
      key.at(a.x(k % 11) - col / 2, a.top, col, a.axis - a.top)
    })
  }

  // ── the night (§3) ──
  function nightOf(r: Night, set: Setting): Step[] {
    const steps: Step[] = []
    const s: Show = { dark: 0, when: -1, met: 0, mend: 0, why: 0 }
    show = s
    const add = (
      at: number,
      lasts: number,
      set1: (t: number) => void,
      sound?: () => void,
    ): void => {
      steps.push({
        at,
        for: lasts,
        show: (k) => {
          set1(k)
          stale = true
        },
        ...(sound ? { sound } : {}),
      })
    }
    const from = Math.min(...set.at)
    const many = r.crewAt - from
    const right = isRight(r, set)
    add(
      0,
      0.45,
      (k) => (s.dark = k),
      () => {
        shop.play('button')
      },
    )
    let t = 0.4
    // CR-59: higher as the curve climbs.
    const note = (k: number): void => {
      const most = Math.max(
        ...r.cultures.map((_, i) => (k < (set.at[i] ?? 0) ? 0 : cells(r, i, set, k))),
      )
      shop.play(
        'stone',
        clamp(Math.round(7 + 1.5 * Math.log2(Math.max(1e-6, most / r.need))), 0, 9),
      )
    }
    add(
      t,
      0.01,
      () => (s.when = Math.max(s.when, from)),
      () => {
        note(from)
      },
    )
    t += 0.35
    // Quicker where there are many, and slow for the last one, which is what everybody is waiting for.
    const each = clamp(3 / Math.max(1, many), 0.34, 0.6)
    for (let k = from; k < r.crewAt; k++) {
      const last = k === r.crewAt - 1
      const lasts = last ? 1.05 : each
      const start = k
      add(
        t,
        lasts,
        (q) => (s.when = Math.max(s.when, start + (last ? 1 - (1 - q) ** 1.7 * (1 + 0.7 * q) : q))),
      )
      t += lasts
      const at = k + 1
      add(
        t,
        0,
        () => (s.when = Math.max(s.when, at)),
        () => {
          note(at)
        },
      )
    }
    add(0.45, Math.max(0.1, t - 0.45), (k) => (s.dark = Math.min(s.dark, 1 - k ** 2.2)))
    t += 0.3
    add(
      t,
      0.6,
      (k) => (s.met = Math.max(1e-3, k)),
      () => {
        shop.play(right ? 'bell' : 'thump')
      },
    )
    t += 0.35
    const mends = r.cultures.some((_, i) => judge(r, i, set) !== 'less')
    add(
      t,
      mends ? 0.95 : 0.3,
      (k) => (s.mend = k),
      () => {
        if (mends) shop.play(right ? 'shine' : 'patter')
      },
    )
    t += mends ? 0.75 : 0.2
    add(
      t,
      right ? 1.1 : 0.5,
      (k) => (s.why = Math.max(1e-3, k)),
      () => {
        shop.play('write')
      },
    )
    return steps
  }

  return {
    begin(next, kept) {
      round = next
      work = restore(next, kept)
      // After a miss, Again is about the one that missed.
      const { last } = work
      active =
        two() && last && judge(next, 0, last) === 'right' && judge(next, 1, last) !== 'right'
          ? 1
          : 0
      held = null
      show = null
      fresh1 = null
      shown = [...work.at]
      rung = work.rung
      plan = pane = called = missed = type = null
      rules = rulesOf(next).flatMap((it) => {
        const one = {
          start: written(it.start),
          minutes: String(it.minutes),
          wait: it.wait === null ? null : String(it.wait),
        }
        return [String(it.double), ...(next.yesterday ? ['?'] : [])].map((double) => ({
          ...one,
          double,
        }))
      })
      stale = true
      nameKeys()
    },
    work: () => work,
    ready: () => true,
    opening: () => openingOf(n()),
    told: () => NAME.job(n(), w()),
    submit(): Judged {
      const r = n()
      const set = w()
      held = null
      shown = [...set.at]
      rung = set.rung
      active = two() && judge(r, 0, set) === 'right' && judge(r, 1, set) !== 'right' ? 1 : active
      called = missed = null
      const steps = nightOf(r, set)
      return { right: isRight(r, set), line: lineFor(r, set), steps, told: NAME.end(r, set) }
    },
    again: () => (round && work ? again(round, work) : null),
    finger,
    layout() {
      held = null
      plan = pane = called = missed = type = null
      if (!round) return
      drawStill()
      placeKeys()
      draw()
    },
    frame(dt) {
      if (!round || !work) return false
      let going = false
      const { at } = work
      shown = shown.map((v, i) => {
        const h = held
        const aim =
          h?.what === 'flask' && h.i === i ? h.to + (Math.round(h.to) - h.to) * PULL : (at[i] ?? 0)
        const next = shop.calm ? aim : near(v, aim, dt, h?.what === 'flask' ? 30 : 15)
        going ||= next !== v
        return next
      })
      const aim =
        held?.what === 'rung' ? held.to + (Math.round(held.to) - held.to) * PULL : work.rung
      const next = shop.calm ? aim : near(rung, aim, dt, held?.what === 'rung' ? 30 : 15)
      going ||= next !== rung
      rung = next
      if (fresh1) {
        fresh1.t += dt * 3.2
        going = true
        if (fresh1.t >= 1 || shop.calm) fresh1 = null
      }
      if (show && show.when >= 0 && show.met === 0) clock1 += dt
      if (going || stale) draw()
      return going
    },
    hint() {
      const r = round
      if (!r || !isFirstEver(r) || held || !work) return null
      const a = g()
      const y = (a.rails[0] ?? 0) - 14
      const { halvings, double } = cultureOf(r, 0)
      return [
        { x: a.x(work.at[0] ?? 0), y },
        { x: a.x(r.crewAt - halvings * double), y },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const CULTURE: Kind<Night> = {
  name: 'Culture Room',
  keeper: ['ynes', 'Ynés'],
  puppet: People9,
  cast: People9.CAST,
  skin: SKIN,
  fit,
  place: planOf,
  firstTry: true,
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art, look: LESSON_LOOK },
  room,
  make,
}
