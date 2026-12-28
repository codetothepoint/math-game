// The Rumor Mill up close (specs/stalls/w09-rumor-mill.md): four events to send out by one way or the other, or the day to find on
// which the second passes the first; and then both ways day by day on one graph, with every event on its line.
import { near, type Finger, type Point, type Step } from '../../town-games/stage.ts'
import { makeCalculator } from '../calculator/calculator.ts'
import { lessonsOf, TOWN, wall } from '../shop/hollow.ts'
import type { Judged, Kind, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { box, put as at, see } from '../shop/pen.ts'
import { GOLD } from '../shop/world-09.ts'
import {
  calendar,
  compared,
  dayAt,
  knob,
  list,
  rail,
  tag,
  ticket,
  tray,
  wayCard,
  xOf,
} from './draw.ts'
import { chart, chartOf, type Chart } from './graph.ts'
import { art } from './lessons.ts'
import { playedOut, type Show } from './result.ts'
import { frameOf, planOf, type Plan } from './plan.ts'
import { isRight } from './reach.ts'
import { PICTURES } from './real.ts'
import { isFirstEver, ROUNDS, type Job } from './rounds.ts'
import {
  cameTo,
  LESSONS,
  lineFor,
  NAME,
  OPENING,
  openingOf,
  REAL,
  secondOf,
  SIGN,
  told,
} from './words.ts'
import {
  again,
  cardOf,
  firstMove,
  moveDay,
  pass,
  pickDay,
  ready,
  restore,
  send,
  type Card,
  type Work,
} from './work.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
/** How far over the finger what is held stands, how near a card a ticket has to be let go, and a knob to be taken, all in dp. */
const LIFT = 12
const REACH = 44
const GRAB = 34
/** How far a notch draws in a knob that is held near it, as a part of the way to it. */
const PULL = 0.55
/** As the tickets lie on the tray. */
const TILT = [-2.6, 2.2, 1.8, -2.2] as const

type Zone = Card | 'tray'
type Held =
  | { readonly what: 'ticket'; readonly event: number; to: Point | null; zone: Zone | null }
  | { readonly what: 'knob'; readonly off: number; x: number; readonly on: boolean }
interface Spot {
  x: number
  y: number
  w: number
  h: number
  turn: number
  /** How far it is lifted. */
  up: number
}

function make(shop: Shop): ShopGame<Job> {
  const { stage } = shop
  const G = (): SVGGElement => stage.group()
  const on = { cards: G(), tray: G(), rail: G(), tickets: G(), chart: G(), list: G() }
  const drawn = new Map<SVGGElement, string>()
  function paint(g: SVGGElement, html: string): void {
    if (drawn.get(g) === html) return
    drawn.set(g, html)
    g.innerHTML = html
  }

  let round: Job | null = null
  let work: Work | null = null
  let plan: Plan | null = null
  let open = false
  let held: Held | null = null
  /** Tapped, and waiting for a tap on a card. */
  let chosen: number | null = null
  let spots: Spot[] = []
  let knobX = 0
  /** What each card's picture is doing: 1 at rest. */
  let busy: [number, number] = [1, 1]
  /** How bright what would catch the ticket is: the cards, and the tray. */
  let glow: [number, number, number] = [0, 0, 0]
  let flip = 1
  let show: Show | null = null
  let graph: Chart | null = null
  let stale = true

  const j = (): Job => {
    if (!round) throw new Error('no round')
    return round
  }
  const w = (): Work => {
    if (!work) throw new Error('no round')
    return work
  }
  const p = (): Plan => (plan ??= planOf(shop.at().view, shop.at().shape, j(), open))
  const dp = (): number => shop.at().view.dp
  const events = (): number[] => {
    const job = j()
    return job.kind === 'send' ? job.events.map((_, i) => i) : []
  }
  const day = (): number | null => {
    const set = w()
    return set.kind === 'day' ? set.day : null
  }

  // ── the tickets ──
  /** Where a ticket belongs, by what the player has made. */
  function placeOf(event: number): Rect {
    const set = w()
    const card = cardOf(set, event)
    const { cards, homes, reads } = p()
    if (card === null || set.kind !== 'send' || reads) return homes[event] ?? p().tray
    return cards[card].slots[set.cards[card].indexOf(event)] ?? cards[card].box
  }
  /** And where it is on its way to, with what the finger does. */
  function aimOf(event: number): Spot {
    const r = placeOf(event)
    const turn = cardOf(w(), event) === null && r.h > 60 && !p().tags ? (TILT[event] ?? 0) : 0
    if (held?.what !== 'ticket' || held.event !== event || !held.to)
      return {
        ...r,
        turn,
        up: chosen === event || (held?.what === 'ticket' && held.event === event) ? 0.6 : 0,
      }
    // Over the finger, and never off the window.
    const { left, right, top } = shop.at().view
    const x = clamp(held.to.x - r.w / 2, left + 2, right - r.w - 2)
    const y = Math.max(top + 4, held.to.y - LIFT * dp() - r.h * 1.08)
    return { x, y, w: r.w, h: r.h, turn: 0, up: 1 }
  }
  function drawTickets(): void {
    const job = j()
    if (job.kind !== 'send' || (show && show.over >= 1)) {
      paint(on.tickets, '')
      paint(top, '')
      return
    }
    let s = ''
    let over = ''
    for (const i of events()) {
      const e = job.events[i]
      const q = spots[i]
      if (!e || !q) continue
      const mine = held?.what === 'ticket' && held.event === i
      let one = ticket(e, q, 1 + 0.09 * q.up, q.turn, q.up > 0.3, p().reads)
      if (chosen === i)
        one += at(
          q.x + q.w / 2,
          q.y + q.h / 2,
          1 + 0.09 * q.up,
          box(-q.w / 2 - 4, -q.h / 2 - 4, q.w + 8, q.h + 8, 10, { ink: GOLD, w: 4 }),
          q.turn,
        )
      const card = cardOf(w(), i)
      if (p().tags && card !== null && q.up < 0.05) one += tag(q, SIGN.card(job, card))
      if (mine || chosen === i || q.up > 0.3) over += one
      else s += one
    }
    paint(on.tickets, see(1 - (show?.over ?? 0), s))
    paint(top, see(1 - (show?.over ?? 0), over))
  }

  // ── everything else ──
  function drawRoom(): void {
    const job = j()
    const q = p()
    const fade = 1 - (show?.over ?? 0)
    if (fade <= 0) {
      for (const g of [on.cards, on.tray, on.rail]) paint(g, '')
      return
    }
    const set = w()
    const free = (c: Card): number => (set.kind === 'send' ? set.cards[c].length : -1)
    paint(
      on.cards,
      see(
        fade,
        ([0, 1] as const)
          .map((c) => wayCard(q.cards[c], job, c, glow[c], busy[c], free(c)))
          .join(''),
      ),
    )
    paint(
      on.tray,
      see(
        fade,
        tray(q, job, glow[2]) +
          (job.kind === 'day' && q.tray.w ? calendar(q.page, day(), flip) : ''),
      ),
    )
    if (job.kind === 'day' && q.slider)
      paint(
        on.rail,
        see(
          fade,
          rail(q.slider, job, day(), knobX, dp()) +
            knob(q.slider, knobX, day(), held?.what === 'knob'),
        ),
      )
    else paint(on.rail, '')
  }
  function drawShow(): void {
    const s = show
    const job = j()
    if (!s) {
      paint(on.chart, '')
      paint(on.list, '')
      return
    }
    const c = (graph ??= chartOf(p().graph, job, w()))
    paint(on.chart, see(s.over, chart(c, s.day, s.lit, s.why)))
    const paper =
      job.kind === 'send'
        ? list(p().list, job, w(), s.lit, s.why)
        : compared(p().list, job, w(), s.lit.at(-1) ?? 0, s.why)
    paint(on.list, see(s.over, paper))
  }
  function draw(): void {
    if (!round || !work) return
    stale = false
    drawRoom()
    drawTickets()
    drawShow()
  }

  // ── what the player does ──
  function change(next: Work): void {
    work = next
    stale = true
    nameKeys()
    placeKeys()
    shop.changed()
  }
  function sendTo(event: number, to: Card | null): void {
    const next = send(j(), w(), event, to)
    chosen = null
    stale = true
    if (next === w()) {
      shop.play('back')
      return
    }
    shop.play(to === null ? 'back' : 'card')
    if (to !== null && !shop.calm) busy[to] = 0
    change(next)
  }
  function setDay(next: Work): void {
    stale = true
    if (next === w()) return
    shop.play('tick')
    flip = shop.calm ? 1 : 0
    change(next)
  }
  const within = (q: Point, r: Rect, by = 0): boolean =>
    q.x >= r.x - by && q.x <= r.x + r.w + by && q.y >= r.y - by && q.y <= r.y + r.h + by
  const away = (q: Point, r: Rect): number =>
    Math.hypot(Math.max(r.x - q.x, 0, q.x - r.x - r.w), Math.max(r.y - q.y, 0, q.y - r.y - r.h))
  /** The card or the tray that a ticket let go here would go to: the nearest, if it is near enough. */
  function zoneAt(q: Point): Zone | null {
    const { cards, tray: t } = p()
    const all: readonly (readonly [Zone, number])[] = [
      [0, away(q, cards[0].box)],
      [1, away(q, cards[1].box)],
      ['tray', away(q, t)],
    ]
    const [best] = all.toSorted((a, b) => a[1] - b[1])
    return best && best[1] <= REACH * dp() ? best[0] : null
  }
  const cardAt = (q: Point): Card | null => {
    const { cards } = p()
    return within(q, cards[0].box) ? 0 : within(q, cards[1].box) ? 1 : null
  }
  function ticketAt(q: Point): number | null {
    let best: { event: number; d: number } | null = null
    for (const event of events()) {
      const r = placeOf(event)
      // As big as a finger at least.
      const by = Math.max(3 * dp(), (48 * dp() - Math.min(r.w, r.h)) / 2)
      const d = Math.hypot(q.x - r.x - r.w / 2, q.y - r.y - r.h / 2)
      if (within(q, r, by) && (!best || d < best.d)) best = { event, d }
    }
    return best?.event ?? null
  }
  function tap(q: Point): void {
    const card = cardAt(q)
    const event = ticketAt(q)
    const { tray: under, reads } = p()
    if (chosen !== null && card !== null && card !== cardOf(w(), chosen)) sendTo(chosen, card)
    else if (event !== null) {
      chosen = chosen === event ? null : event
      if (chosen === null) shop.play('back')
      else {
        shop.begun()
        makeRoom()
      }
    } else if (chosen !== null) {
      // On the tray it goes back there, and anywhere else it is only put down.
      if (within(q, under) && cardOf(w(), chosen) !== null) sendTo(chosen, null)
      else {
        chosen = null
        shop.play('back')
      }
    } else if (reads && within(q, under)) makeRoom()
    stale = true
  }
  /** RM-43: beside the calculator there may be no place to put it. Then that goes first. */
  function makeRoom(): void {
    if (p().reads) calc.close()
  }

  const finger: Finger = {
    down(q) {
      held = null
      if (!round || calc.down(q)) return
      const { slider } = p()
      if (slider) {
        if (!within(q, slider.box, 6)) return
        const at1 = xOf(slider, dayLast(), day() ?? 1)
        const near1 = Math.abs(q.x - at1) < GRAB * dp()
        held = { what: 'knob', off: near1 ? at1 - q.x : 0, x: near1 ? at1 : knobX, on: near1 }
        shop.play('lift')
        shop.begun()
      } else {
        const event = ticketAt(q)
        if (event === null) return
        held = { what: 'ticket', event, to: null, zone: null }
        shop.play('lift')
      }
      stale = true
    },
    move(q) {
      if (calc.move(q)) return
      const h = held
      if (!h) return
      stale = true
      if (h.what === 'knob') {
        h.x = clamp(q.x + h.off, p().slider?.from ?? 0, p().slider?.to ?? 0)
        setDay(pickDay(j(), w(), dayOf(h.x)))
        return
      }
      if (!h.to) {
        chosen = null
        shop.begun()
        makeRoom()
      }
      h.to = q
      const zone = zoneAt({ x: q.x, y: q.y - 18 * dp() })
      if (zone !== h.zone && zone !== null) shop.play('hover')
      h.zone = zone
    },
    up(q, far) {
      if (calc.up(q)) return
      const h = held
      held = null
      stale = true
      if (!h) {
        if (!far) tap(q)
        return
      }
      if (h.what === 'knob') {
        if (!far) setDay(pickDay(j(), w(), h.on ? (day() ?? 1) : dayOf(q.x)))
        return
      }
      if (!far) tap(q)
      else if (h.zone === null) shop.play('back')
      else sendTo(h.event, h.zone === 'tray' ? null : h.zone)
    },
    cancel() {
      calc.cancel()
      if (held?.what === 'ticket' && held.to) shop.play('back')
      held = null
      stale = true
    },
    // RM-02: another finger puts back what is held.
    also() {
      if (held) finger.cancel?.()
    },
  }
  const dayLast = (): number => {
    const job = j()
    return job.kind === 'day' ? job.last : 1
  }
  const dayOf = (x: number): number => {
    const { slider } = p()
    return slider ? dayAt(slider, dayLast(), x) : 1
  }

  // ── the keyboard and the screen reader (RM-41) ──
  const ticketKeys = [0, 1, 2, 3].map((event) =>
    stage.key('', () => {
      if (!shop.live()) return
      makeRoom()
      const next = pass(j(), w(), event)
      const card = cardOf(next, event)
      chosen = null
      shop.play(card === null ? 'back' : 'card')
      if (card !== null && !shop.calm) busy[card] = 0
      change(next)
      stage.say(NAME.event(j(), next, event))
    }),
  )
  const sliderKey = stage.key(NAME.slider, () => {
    // A press goes a day on, and from the last one round to the first, for a screen reader that can only press.
    if (shop.live())
      setDay(day() === dayLast() ? pickDay(j(), w(), 1) : pickDay(j(), w(), (day() ?? 0) + 1))
  })
  sliderKey.node.setAttribute('role', 'slider')
  const WAYS: Readonly<Record<string, number>> = {
    ArrowLeft: -1,
    ArrowDown: -1,
    ArrowRight: 1,
    ArrowUp: 1,
    PageDown: -5,
    PageUp: 5,
    Home: -99,
    End: 99,
  }
  sliderKey.node.addEventListener('keydown', (e) => {
    const by = WAYS[e.key]
    if (by === undefined || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    if (shop.live()) setDay(moveDay(j(), w(), by))
    stage.wake()
  })
  function nameKeys(): void {
    if (!round || !work) return
    const [job, set] = [round, work]
    ticketKeys.forEach((key, event) => {
      key.node.hidden = job.kind !== 'send'
      if (job.kind === 'send') key.name(NAME.event(job, set, event))
    })
    const { node } = sliderKey
    if (job.kind !== 'day') {
      node.hidden = true
      return
    }
    node.setAttribute('aria-valuemin', '1')
    node.setAttribute('aria-valuemax', String(job.last))
    node.setAttribute('aria-valuenow', String(day() ?? 1))
    node.setAttribute('aria-valuetext', NAME.picked(set))
  }
  function placeKeys(): void {
    if (!round) return
    for (const event of events()) {
      const r = placeOf(event)
      ticketKeys[event]?.at(r.x, r.y, r.w, r.h)
    }
    const s = p().slider
    sliderKey.node.hidden = !s
    if (s) sliderKey.at(s.box.x + 4, s.rail - s.knob, s.box.w - 8, 2 * s.knob)
  }

  // Over everything in the room; and over that only what the finger holds.
  const calc = makeCalculator(shop, () => {
    if (!round || show) return
    // The cards make way for it, or come back (RM-43).
    open = calc.isOpen()
    place(true)
  })
  const top = G()
  /** `glide`: the tickets go to where they belong by themselves. */
  function place(glide: boolean): void {
    plan = graph = null
    calc.layout(p().calc, p().room)
    placeKeys()
    const { slider } = p()
    if (slider) knobX = xOf(slider, dayLast(), day() ?? 1)
    if (!glide) spots = events().map(aimOf)
    stale = true
  }

  // ── what comes of it (§3) ──
  function daysOf(job: Job, set: Work): Step[] {
    graph = chartOf(p().graph, job, set)
    show = { over: 0, day: graph.graph.from, lit: graph.marks.map(() => 0), why: 0 }
    return playedOut(graph, show, shop, () => {
      stale = true
    })
  }

  return {
    begin(next, kept) {
      round = next
      work = restore(next, kept)
      held = chosen = show = graph = plan = null
      busy = [1, 1]
      glow = [0, 0, 0]
      flip = 1
      calc.away(false)
      open = calc.isOpen()
      stale = true
      nameKeys()
    },
    work: () => work,
    ready: () => !!round && !!work && ready(round, work),
    opening: () => secondOf(j()),
    goal: () => [openingOf(j())],
    told: () => told(j()),
    submit(): Judged {
      const [job, set] = [j(), w()]
      held = chosen = null
      // It has a place while the player can still change what they made, and none beside a result.
      calc.away(true)
      plan = null
      const steps = daysOf(job, set)
      return { right: isRight(job, set), line: lineFor(job, set), steps, told: cameTo(job, set) }
    },
    again: () => (round && work ? again(round, work) : null),
    finger,
    layout() {
      held = null
      if (!round) return
      place(false)
      draw()
    },
    frame(dt) {
      if (!round || !work) return false
      let going = false
      const to = (v: number, aim: number, speed: number): number => {
        const next = shop.calm ? aim : near(v, aim, dt, speed)
        if (next !== v) going = true
        return next
      }
      const h = held
      if (!show)
        spots = events().map((i) => {
          const aim = aimOf(i)
          const q = spots[i] ?? aim
          const speed = h?.what === 'ticket' && h.event === i && h.to ? 34 : 14
          return {
            x: to(q.x, aim.x, speed),
            y: to(q.y, aim.y, speed),
            w: to(q.w, aim.w, 16),
            h: to(q.h, aim.h, 16),
            turn: to(q.turn, aim.turn, 12),
            up: to(q.up, aim.up, 18),
          }
        })
      const { slider } = p()
      if (slider) {
        const notch = (d: number): number => xOf(slider, dayLast(), d)
        const set = notch(day() ?? 1)
        knobX = to(
          knobX,
          h?.what === 'knob' && h.x ? h.x + (set - h.x) * PULL : set,
          h?.what === 'knob' ? 30 : 15,
        )
      }
      const zone = h?.what === 'ticket' ? h.zone : null
      const waits = chosen === null ? null : cardOf(work, chosen)
      glow = [0, 1, 2].map((i) => {
        const its: Zone = i === 2 ? 'tray' : i === 1 ? 1 : 0
        const lit =
          zone !== null ? zone === its : chosen !== null && (i === 2 ? waits !== null : waits !== i)
        return to(glow[i] ?? 0, lit ? (zone !== null ? 1 : 0.7) : 0, 16)
      }) as [number, number, number]
      busy = busy.map((k) => {
        if (k >= 1) return 1
        going = true
        return Math.min(1, k + dt / 0.9)
      }) as [number, number]
      if (flip < 1) {
        flip = Math.min(1, flip + dt * 5)
        going = true
      }
      if (going || stale) draw()
      return calc.frame(dt) || going
    },
    hint() {
      const job = round
      if (!job || !work || !isFirstEver(job) || held || calc.isOpen()) return null
      const move = firstMove(job, work)
      if (!move) return null
      const from = placeOf(move.event)
      const to = p().cards[move.card].slots[0] ?? p().cards[move.card].box
      const mid = (r: Rect): Point => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 })
      return [mid(from), mid(to)]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const RUMOR: Kind<Job> = {
  ...TOWN,
  name: 'Rumor Mill',
  keeper: ['otis', 'Otis'],
  place: frameOf,
  opening: OPENING,
  rounds: ROUNDS,
  learn: lessonsOf(LESSONS, art),
  story: {
    title: REAL.head,
    panels: REAL.pictures.map((it, i) => ({ ...it, art: PICTURES[i] ?? '' })),
    foot: [REAL.last],
  },
  room: (l) => wall(l, '#e3dae7', '#d3c6da'),
  make,
}
