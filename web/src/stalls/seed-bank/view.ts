// The Seed Bank up close (specs/stalls/w09-seed-bank.md): a bed to plant in, four cards for what every season does, a label with one
// number to put right, and the seasons that go by and show what came of it.
import { People9 } from '../../places/world-09/people.js'
import { near, type Finger, type Point } from '../../town-games/stage.ts'
import { lessonsOf, TOWN, wall } from '../shop/hollow.ts'
import type { Judged, Kind, Shop, ShopGame } from '../shop/kind.ts'
import type { Outcome } from './grow.ts'
import { goalOf } from './goal.ts'
import { makeKeys } from './keys.ts'
import { art } from './lessons.ts'
import { grab } from './paper.ts'
import { middle, planOf, within } from './plan.ts'
import { PICTURES } from './real.ts'
import { isFirstEver, ROUNDS, type Grow, type Seed } from './rounds.ts'
import {
  fixingIn,
  growingIn,
  makeScreen,
  OVER,
  type Held,
  type Show,
  type State,
} from './screen.ts'
import { goBy, NOTHING } from './seasons.ts'
import {
  again,
  bag,
  canBag,
  canTurn,
  isRight,
  outcomeOf,
  pickCard,
  pickNumber,
  plant,
  ready,
  restore,
  room,
  tapHole,
  turn,
  type FixWork,
  type GrowWork,
  type Which,
  type Work,
} from './work.ts'
import { cameTo, LESSONS, lineFor, REAL, SECOND, secondOf, told } from './words.ts'

/** How far round the paper a card is still caught, in dp. */
const REACH = 44
/** So much of a drag up or down turns a number by one, in dp. */
const NOTCH = 24

function make(shop: Shop): ShopGame<Seed> {
  const { stage } = shop
  const screen = makeScreen(shop)
  let round: Seed | null = null
  let work: Work | null = null
  let held: Held | null = null
  let show: Show | null = null
  let came: Outcome | null = null
  let stale = true
  /** How far each bean has come down, each card is lit, and where a card that was let go is on its way back from. */
  let beans: number[] = []
  let lit: number[] = [0, 0, 0, 0]
  let back: { what: 'card' | 'bag'; i: number; dx: number; dy: number; k: number } | null = null
  /** A bag that was just pressed, and a number that was just turned. */
  let press: { i: number; k: number } | null = null
  let pop = 0
  /** A tap on the earth of level 4 points to the bags. */
  let nudge = 0

  const p = screen.plan
  const b = screen.bench
  const l = screen.label
  const dp = (): number => shop.at().view.dp
  const now = (): State => ({ round, work, held, show, came, beans, lit, back, press, pop, nudge })
  const growing = (): ReturnType<typeof growingIn> => growingIn(now())
  const fixing = (): ReturnType<typeof fixingIn> => fixingIn(now())
  function draw(): void {
    stale = false
    screen.draw(now())
  }

  // ── what the player does ──
  function change(next: Work): void {
    work = next
    stale = true
    keys.name()
    shop.changed()
  }
  function setBed(next: GrowWork): void {
    const g = growing()
    if (!g || next.start === g.w.start) return
    shop.play(next.start > g.w.start ? 'dig' : 'back')
    change(next)
  }
  function pressBag(i: number): void {
    const g = growing()
    const by = g ? b(g.r).bags[i]?.by : undefined
    if (!g || by === undefined) return
    press = { i, k: 1 }
    stale = true
    if (!canBag(g.r, g.w, by)) {
      shop.play('hover')
      return
    }
    shop.play(by > 0 ? (by === 10 ? 'pour' : 'dig') : 'back')
    change(bag(g.r, g.w, by))
  }
  function pick(i: number): void {
    const g = growing()
    if (!g) return
    stale = true
    if (g.w.card === i) {
      shop.play('hover')
      return
    }
    shop.play('card')
    change(pickCard(g.r, g.w, i))
  }
  function choose(which: Which): void {
    const f = fixing()
    if (!f) return
    pop = 1
    stale = true
    shop.play('clack')
    if (f.w.picked !== which) change(pickNumber(f.w, which))
  }
  function turnBy(by: 1 | -1): void {
    const f = fixing()
    if (!f) return
    if (!f.w.picked) {
      // The arrows need a number first: both of them stir.
      pop = 1
      stale = true
      shop.play('hover')
      return
    }
    if (!canTurn(f.w, by)) return
    pop = 1
    shop.play('tick')
    change(turn(f.w, by))
  }
  const holeAt = (r: Grow, q: Point, snap = false): number => {
    const { holes, soil } = b(r)
    let best = { i: 0, d: Infinity }
    holes.forEach((h, i) => {
      const m = middle(h)
      const d = Math.hypot(m.x - q.x, (m.y - q.y) * 1.2)
      if (d < best.d) best = { i, d }
    })
    // Slid out over its left end the bed is empty.
    return snap && q.x < soil.x - 2 ? 0 : best.i + 1
  }
  const over = (h: Extract<Held, { at: Point }>): boolean => {
    const g = growing()
    if (!g) return false
    const to = h.what === 'card' ? p().paper : b(g.r).soil
    // Its middle, which is over the finger, or the finger itself.
    const lifted = { x: h.at.x, y: h.at.y - OVER * dp() }
    const by = (h.what === 'card' ? REACH : 12) * dp()
    return within(to, h.at, by) || within(to, lifted, by)
  }

  const finger: Finger = {
    down(q) {
      const g = growing()
      const f = fixing()
      stale = true
      if (g) {
        const t = b(g.r)
        const near1 = 5 * dp()
        const i = t.cards.findIndex((c) => within(c, q, near1 - 1))
        const j = t.bags.findIndex((c) => within(c.at, q, 3))
        if (i >= 0 || j >= 0) {
          held = {
            what: i >= 0 ? 'card' : 'bag',
            i: Math.max(i, j),
            from: q,
            at: q,
            over: false,
            far: false,
          }
          shop.play('lift')
          shop.begun()
        } else if (within(t.soil, q, 6)) {
          if (g.r.bed === 'bags') {
            nudge = 1
            shop.play('hover')
            return
          }
          held = { what: 'bed', was: g.w.start, from: holeAt(g.r, q) }
          shop.begun()
        }
        return
      }
      if (!f) return
      const t = l(f.r)
      const which = (['start', 'by'] as const).find((k) => within(grab(t.numbers[k]), q, 1))
      if (which) {
        choose(which)
        const w = fixing()?.w
        if (w) held = { what: 'number', which, was: w, y: q.y }
      } else if (within(t.less, q, 4)) turnBy(-1)
      else if (within(t.more, q, 4)) turnBy(1)
    },
    move(q) {
      const h = held
      if (!h) return
      stale = true
      const g = growing()
      const f = fixing()
      if (h.what === 'number') {
        if (!f) return
        const steps = Math.round((h.y - q.y) / (NOTCH * dp()))
        let next: FixWork = h.was
        for (let i = 0; i < Math.abs(steps); i++) next = turn(next, steps > 0 ? 1 : -1)
        if (next.start === f.w.start && next.by === f.w.by) return
        pop = 1
        shop.play('tick')
        change(next)
      } else if (h.what === 'bed') {
        if (g) setBed(plant(g.r, g.w, holeAt(g.r, q, true)))
      } else {
        const by = g && h.what === 'bag' ? b(g.r).bags[h.i]?.by : 1
        // Only what holds beans can be carried.
        h.far ||= by !== undefined && by > 0
        h.at = q
        const was = h.over
        h.over = over(h)
        if (h.over && !was) shop.play('hover')
      }
    },
    up(q, far) {
      const h = held
      held = null
      stale = true
      const g = growing()
      if (!h || !g) return
      if (h.what === 'bed') {
        if (!far) setBed(tapHole(g.r, g.w, h.from))
        return
      }
      if (h.what === 'number') return
      const t = b(g.r)
      const own = h.what === 'card' ? t.cards[h.i] : t.bags[h.i]?.at
      const yes = !far || h.over || (own ? within(own, q, 4) : false)
      if (h.far && far)
        back = {
          what: h.what,
          i: h.i,
          dx: h.at.x - h.from.x,
          dy: h.at.y - h.from.y - OVER * dp(),
          k: 1,
        }
      if (!yes) shop.play('back')
      else if (h.what === 'card') pick(h.i)
      else pressBag(h.i)
    },
    cancel() {
      const h = held
      held = null
      stale = true
      if (!shop.live()) return
      const g = growing()
      if (h?.what === 'bed' && g && g.w.start !== h.was) change(plant(g.r, g.w, h.was))
      if (h?.what === 'number' && fixing()) change(h.was)
    },
  }

  const keys = makeKeys(stage, {
    live: shop.live,
    open: () => show === null,
    ...{ growing, fixing, setBed, pressBag, pick, choose, turnBy },
  })

  function settle(): void {
    held = back = press = null
    pop = nudge = 0
    const g = growing()
    beans = g ? Array.from({ length: room(g.r) }, (_, i) => (i < g.w.start ? 1 : 0)) : []
    lit = [0, 1, 2, 3].map((i) => (g?.w.card === i ? 1 : 0))
    stale = true
  }
  return {
    begin(next, kept) {
      round = next
      work = restore(next, kept)
      show = came = null
      screen.forget()
      settle()
      keys.name()
    },
    work: () => work,
    ready: () => (round && work ? ready(round, work) : false),
    opening: () => (round ? secondOf(round) : SECOND.grow),
    goal: () => (round ? goalOf(round, p().say, screen.gives(round)) : []),
    told: () => (round ? told(round) : ''),
    submit(): Judged {
      const [r, w] = [round, work]
      if (!r || !w) throw new Error('no round')
      const it = outcomeOf(r, w)
      if (!it) throw new Error('not ready')
      settle()
      came = it
      const s = { ...NOTHING }
      show = s
      const steps = goBy(r, it, s, shop.play, () => {
        stale = true
      })
      keys.name()
      return { right: isRight(r, w), line: lineFor(r, w), steps, told: cameTo(r, w) }
    },
    again: () => (round && work ? again(round, work) : null),
    finger,
    layout() {
      held = back = null
      screen.forget()
      if (!round) return
      keys.place(b, l)
      draw()
    },
    frame(dt) {
      if (!round || !work) return false
      let going = false
      const g = growing()
      const to = (v: number, aim: number, speed: number): number => {
        const next = shop.calm ? aim : near(v, aim, dt, speed)
        going ||= next !== v
        return next
      }
      if (g && !show) {
        // One after another: a bean waits until the one before it is on its way.
        const all = beans
        beans = all.map((v, i) => {
          const aim = i < g.w.start ? 1 : 0
          if (aim && i > 0 && (all[i - 1] ?? 1) < (g.r.bed === 'bags' ? 0.12 : 0.3)) {
            going = true
            return shop.calm ? 1 : v
          }
          return to(v, aim, 17)
        })
        lit = lit.map((v, i) => to(v, g.w.card === i ? 1 : 0, 20))
      }
      if (back) {
        back.k = to(back.k, 0, 15)
        if (back.k < 0.01) {
          back = null
          stale = true
        }
      }
      if (press) {
        press.k = to(press.k, 0, 9)
        if (press.k < 0.01) press = null
      }
      pop = to(pop, 0, 9)
      nudge = to(nudge, 0, 5)
      if (going || stale) draw()
      return going
    },
    hint() {
      const g = growing()
      if (!g || !isFirstEver(g.r) || held || show) return null
      // From the first hole to the one with the right number in the bed.
      const { holes } = b(g.r)
      const [from, at] = [holes[0], holes[g.r.rule.start - 1]]
      return from && at ? [middle(from), middle(at)] : null
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const SEED_BANK: Kind<Seed> = {
  ...TOWN,
  name: 'Seed Bank',
  keeper: ['chien', People9.CAST['chien']?.name ?? 'Chien'],
  place: planOf,
  opening: SECOND.grow,
  rounds: ROUNDS,
  learn: lessonsOf(LESSONS, art),
  story: {
    title: REAL.head,
    panels: REAL.pages.map((it, i) => ({ ...it, art: PICTURES[i] ?? '' })),
    foot: [REAL.last],
  },
  room: (at) => wall(at, '#dde6d3', '#c8d5bd'),
  make,
}
