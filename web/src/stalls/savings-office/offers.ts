// Three offers on different clocks (specs/stalls/w09-savings-office.md SO-23): a dial on each card, a ribbon for the best, and the
// year that shows how often each one pays.
import { ease, near, type Finger, type Key, type Point, type Step } from '../../town-games/stage.ts'
import { MEANS } from '../shop/hollow.ts'
import type { Shop } from '../shop/kind.ts'
import { desk, held as inHand, nest, offerCard, sheet } from './cards.ts'
import { judgeOffers, type OffersOutcome } from './compound.ts'
import { layers, slides, timeline, type Part } from './part.ts'
import { angleOf, deskOf, dialAt, planOf, type Card, type Desk, type Plan } from './plan.ts'
import { TIMES, type OffersRound, type Times } from './rounds.ts'
import { NAME, SIGN } from './words.ts'
import { award, turn, turnBy, type OffersWork } from './work.ts'

type Place = 0 | 1 | 2
const PLACES: readonly Place[] = [0, 1, 2]
/** So far over the finger is the ribbon while it is held, in dp, so that the finger doesn't hide it. */
const OVER = 34
type Held =
  | { readonly what: 'dial'; readonly i: Place }
  /** `from`: where the finger took it. It is drawn at x, y. */
  | { readonly what: 'ribbon'; x: number; y: number; far: boolean; on: Place | null }
  /** A card, for the ribbon. `dial`: it is on its dial, which a finger that moves still turns. */
  | { readonly what: 'card'; readonly i: Place; readonly dial: boolean }
interface Show {
  /** How much of the year has gone by, and a little more, in which its last coin settles. */
  year: number
  /** Which dials are right, and then the ribbon. */
  met: number
  why: number
  readonly out: OffersOutcome
}

export function makeOffers(
  shop: Shop,
  change: (work: OffersWork) => void,
): Part<OffersRound, OffersWork> {
  const { stage } = shop
  const on = layers(stage, ['still', 'cards', 'ribbon', 'paper'] as const)
  let round: OffersRound | null = null
  let work: OffersWork | null = null
  let plan: Plan | null = null
  let place: Desk | null = null
  let held: Held | null = null
  let show: Show | null = null
  /** The pointers, in degrees, and the ribbon: they glide to where they are set. */
  let turns = [-150, -150, -150]
  let at: { x: number; y: number; up: number } | null = null
  let glow = [0, 0, 0]
  /** SO-23: a tap has picked the ribbon up, and the next tap on a card gives it. */
  let picked = false
  let lit = 0
  let stale = true

  const n = (): OffersRound => {
    if (!round) throw new Error('no round')
    return round
  }
  const w = (): OffersWork => {
    if (!work) throw new Error('no round')
    return work
  }
  const p = (): Plan => (plan ??= planOf(shop.at().view, shop.at().shape))
  const d = (): Desk => (place ??= deskOf(p(), n()))
  const cardAt = (i: Place): Card => {
    const c = d().cards[i]
    if (!c) throw new Error('no such card')
    return c
  }
  const aimOf = (i: Place): number => {
    const t = w().dials[i]
    return t === null ? -150 : angleOf(TIMES.indexOf(t))
  }
  /** Where the ribbon belongs now. */
  const home = (): Point => {
    const { ribbon } = w()
    const [x, y] = ribbon === null ? d().home : cardAt(PLACES[ribbon] ?? 0).ribbon
    return { x, y }
  }

  function draw(): void {
    if (!round || !work) return
    stale = false
    const set = work
    const now = show
    const verdict = now?.out.verdict
    const seen = ease(now?.met ?? 0)
    const why = ease(now?.why ?? 0)
    on.cards(
      nest(d(), work.ribbon !== null || held?.what === 'ribbon') +
        PLACES.map((i) => {
          const o = n().offers[i]
          return offerCard(cardAt(i), o, i, {
            set: set.dials[i],
            turn: turns[i] ?? 0,
            held: held?.what === 'dial' && held.i === i,
            glow: glow[i] ?? 0,
            year: now ? now.year : null,
            right: now && now.met > 0 ? now.out.dials[i] : null,
            seen,
            best: verdict === 'right' && set.ribbon === i ? why : 0,
          })
        }).join(''),
    )
    if (at) on.ribbon(inHand(at.x, at.y, d().r, at.up, lit))
    on.paper(
      sheet(
        p().paper,
        n(),
        PLACES.map((i) => ({
          set: set.dials[i],
          right: now && now.met > 0 ? now.out.dials[i] : null,
          best: verdict === 'right' && set.ribbon === i,
        })),
        { seen: verdict === 'right' ? why : seen, look: verdict === 'ribbon' ? why : 0 },
      ),
    )
  }

  // ── what the player does ──
  function put(next: OffersWork): void {
    work = next
    stale = true
    name()
    change(next)
  }
  function set(i: Place, times: Times): void {
    if (w().dials[i] === times) return
    shop.play('cog')
    put(turn(w(), i, times))
  }
  function give(to: Place | null): void {
    stale = true
    picked = false
    if (w().ribbon === to) return
    shop.play(to === null ? 'back' : 'cloth')
    put(award(w(), to))
  }
  const inside = (q: Point, b: Card['box'], by = 0): boolean =>
    q.x >= b.x - by && q.x <= b.x + b.w + by && q.y >= b.y - by && q.y <= b.y + b.h + by
  function onDial(i: Place, q: Point): void {
    const k = dialAt(cardAt(i), q.x, q.y)
    const times = k === null ? undefined : TIMES[k]
    if (times) set(i, times)
  }
  const nearRibbon = (q: Point): boolean => {
    const { x, y } = home()
    const { r } = d()
    const reach = 26 * shop.at().view.dp
    // With its tails, and while it lies on the desk with the words beside it.
    return (
      Math.hypot(q.x - x, q.y - y - r * 0.4) < reach ||
      (w().ribbon === null && Math.abs(q.y - y) < reach && q.x > x && q.x < x + 150)
    )
  }
  /** The card the ribbon would go to from here: the one it is over, or, unless it is back at its place, the nearest there is. */
  const under = (q: Point): Place | null => {
    const { dp } = shop.at().view
    const over = PLACES.find((i) => inside(q, cardAt(i).box))
    if (over !== undefined) return over
    const [x, y] = d().home
    if (Math.hypot(q.x - x, q.y - y) < 34 * dp) return null
    return PLACES.find((i) => inside(q, cardAt(i).box, 22 * dp)) ?? null
  }
  const finger: Finger = {
    down(q) {
      if (!round) return
      if (nearRibbon(q)) {
        held = { what: 'ribbon', x: q.x, y: q.y, far: false, on: null }
        shop.play('lift')
      } else {
        const i = PLACES.find((k) => inside(q, cardAt(k).box, 4))
        if (i === undefined) return
        const c = cardAt(i)
        const near1 = Math.hypot(q.x - c.dial.x, q.y - c.dial.y) < c.dial.r * 1.5
        const dial = !inside(q, c.head) || near1
        if (!dial || picked) held = { what: 'card', i, dial }
        else {
          held = { what: 'dial', i }
          shop.play('hover')
          onDial(i, q)
        }
      }
      shop.begun()
      stale = true
    },
    move(q) {
      const h = held
      if (!h) return
      stale = true
      // A finger that goes round a dial turns it, whatever the ribbon is waiting for.
      if (h.what === 'card' && h.dial) held = { what: 'dial', i: h.i }
      if (h.what === 'dial' || (h.what === 'card' && h.dial)) onDial(h.i, q)
      else if (h.what === 'ribbon') {
        const next = under(q)
        if (next !== null && next !== h.on) shop.play('hover')
        Object.assign(h, { x: q.x, y: q.y, far: true, on: next })
      }
    },
    up(q, far) {
      const h = held
      held = null
      stale = true
      if (!h) return
      if (h.what === 'ribbon') {
        // Dropped on the desk it goes back there. A tap picks it up, or puts it back where it was.
        if (far) give(under(q))
        else if (picked) {
          picked = false
          shop.play('back')
        } else picked = true
      } else if (h.what === 'card' && !far) {
        if (picked && w().ribbon === h.i) picked = false
        else give(w().ribbon === h.i ? null : h.i)
      }
    },
    cancel() {
      held = null
      stale = true
    },
  }

  // ── the keyboard and the screen reader (SO-41) ──
  const dials: readonly Key[] = PLACES.map((i) =>
    slides(stage, '', (way) => {
      if (!shop.live() || !round) return
      const now = w().dials[i]
      if (way === 'first') set(i, 1)
      else if (way === 'last') set(i, 12)
      else if (way === 'press' && now === 12) set(i, 1)
      else {
        const next = turnBy(w(), i, way === 'press' || way > 0 ? 1 : -1).dials[i]
        if (next) set(i, next)
      }
    }),
  )
  const ribbons: readonly Key[] = PLACES.map((i) =>
    stage.key(NAME.ribbon(i), () => {
      if (shop.live() && round) give(w().ribbon === i ? null : i)
    }),
  )
  // As it is read: each card's dial, and then whether it has the ribbon.
  PLACES.forEach((i) => {
    const [dial, own] = [dials[i], ribbons[i]]
    if (dial && own) dial.node.after(own.node)
  })
  function name(): void {
    PLACES.forEach((i) => {
      const [dial, own] = [dials[i], ribbons[i]]
      if (!dial || !own) return
      dial.node.hidden = own.node.hidden = !round
      if (!round || !work) return
      dial.name(NAME.dial(round, i))
      const t = work.dials[i]
      dial.node.setAttribute('aria-valuemin', '1')
      dial.node.setAttribute('aria-valuemax', '12')
      dial.node.setAttribute('aria-valuenow', String(t ?? 1))
      dial.node.setAttribute('aria-valuetext', NAME.dialValue(round, work, i))
      own.pressed(work.ribbon === i)
    })
  }
  name()

  // ── how it is played out ──
  function steps(): Step[] {
    const out = judgeOffers(n(), w().dials, w().ribbon)
    const now: Show = { year: 0, met: 0, why: 0, out }
    show = now
    held = null
    picked = false
    stale = true
    const { steps: all, add } = timeline(() => {
      stale = true
    })
    const YEAR = 2.6
    add(
      0,
      0.3,
      () => undefined,
      () => {
        shop.play('card')
      },
    )
    add(0.3, YEAR, (k) => (now.year = Math.max(now.year, k * 1.08)))
    // Each month that anything is paid in, a coin.
    for (let m = 1; m <= 12; m++) {
      const many = n().offers.filter((o) => m % (12 / o.times) === 0).length
      if (many > 0)
        add(
          0.3 + (YEAR * m) / (12 * 1.08),
          0,
          () => undefined,
          () => {
            shop.play(many > 1 ? 'coin' : 'dime')
          },
        )
    }
    let t = 0.3 + YEAR + 0.2
    add(
      t,
      0.45,
      (k) => (now.met = Math.max(1e-3, k)),
      () => {
        shop.play(out.verdict === 'dial' ? 'thump' : 'write')
      },
    )
    t += 0.55
    add(
      t,
      0.6,
      (k) => (now.why = Math.max(1e-3, k)),
      () => {
        shop.play(out.verdict === 'right' ? 'bell' : out.verdict === 'ribbon' ? 'thump' : 'write')
        if (out.verdict === 'right') shop.play('shine')
      },
    )
    return all
  }

  return {
    begin(next, kept) {
      round = next
      work = kept
      held = show = null
      plan = place = at = null
      picked = false
      lit = 0
      turns = PLACES.map(aimOf)
      glow = [0, 0, 0]
      stale = true
      name()
    },
    end() {
      round = work = null
      held = show = null
      at = null
      on.clear()
      name()
    },
    layout() {
      held = null
      plan = place = null
      if (!round) return
      at = { ...home(), up: 0 }
      on.still(desk(d()))
      PLACES.forEach((i) => {
        const c = cardAt(i)
        const r = c.dial.r * 1.3
        dials[i]?.at(c.dial.x - r, c.dial.y - r, 2 * r, 2 * r)
        ribbons[i]?.at(c.head.x, c.head.y, c.head.w, c.head.h)
      })
      draw()
    },
    frame(dt) {
      if (!round || !work || !at) return false
      let going = false
      const to = (now: number, aim: number, speed: number): number => {
        const next = shop.calm ? aim : near(now, aim, dt, speed)
        going ||= next !== now
        return next
      }
      turns = turns.map((v, i) => to(v, aimOf(PLACES[i] ?? 0), 18))
      const h = held
      glow = glow.map((v, i) =>
        to(v, h?.what === 'ribbon' && h.far ? (h.on === i ? 1 : 0) : picked ? 0.8 : 0, 14),
      )
      lit = to(lit, picked && !(h?.what === 'ribbon' && h.far) ? 1 : 0, 14)
      const up = h?.what === 'ribbon'
      const { x, y } = home()
      const aim =
        up && h.far ? { x: h.x, y: h.y - OVER * shop.at().view.dp } : { x, y: y - (picked ? 1 : 0) }
      at = {
        x: to(at.x, aim.x, up ? 34 : 13),
        y: to(at.y, aim.y, up ? 34 : 13),
        up: to(at.up, up && h.far ? 1 : up || picked ? 0.45 : 0, 16),
      }
      if (going || stale) draw()
      return going
    },
    steps,
    finger,
    facts: () =>
      show
        ? null
        : {
            title: '',
            all: n().offers.map((o, i) => {
              const { box, rate, clock } = cardAt(PLACES[i] ?? 0)
              const [much, often] = SIGN.offer(o)
              const y = rate.y - rate.size / 2
              return {
                lines: [`${SIGN.letter[i] ?? ''}: ${much}`, often],
                inks: [MEANS.every, MEANS.times],
                at: {
                  x: box.x,
                  y,
                  w: box.w,
                  h: clock.y + clock.rows.length * clock.size * 1.15 - y,
                },
              }
            }),
          },
    hint: () => null,
  }
}
