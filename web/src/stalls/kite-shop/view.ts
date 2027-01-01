// The Kite Shop up close (specs/stalls/w04-kite-shop.md): a child's kite is one of those on the wall. A few questions, asked well,
// leave only that one facing the player.
import { CAST } from '../../places/compass-point/cast.js'
import { near, type Finger, type Point } from '../../town-games/stage.ts'
import type { Judged, Kind, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { shuffled } from '../shop/say.ts'
import { CHILDREN } from './child.ts'
import { art } from './lessons.ts'
import { from } from './pen.ts'
import { place, plan, type Plan } from './plan.ts'
import { PICTURES } from './real.ts'
import { room } from './room.ts'
import {
  answer,
  ask,
  canAsk,
  given,
  NOTHING,
  read,
  ROUNDS,
  turn,
  type Job,
  type Work,
} from './rounds.ts'
import { COLORS, FACES } from './sail.ts'
import { board, cards, customer, speaks, wall, type Looks, type Scene } from './scene.ts'
import type { Ask } from './shapes.ts'
import { handing, result, still, type Show } from './show.ts'
import { why } from './why.ts'
import { CHANGE, footOf, GO, LESSONS, lineOf, NAME, OPENING, openingOf, REAL } from './words.ts'

const MOST = { kites: 10, asks: 5 } as const
/** KS-08: so near a thing is on it, in dp. */
const NEAR = 16
type Target = { readonly kind: 'card' | 'ask'; readonly i: number } | { readonly kind: 'child' }

function make(shop: Shop): ShopGame<Job> {
  const { stage } = shop
  const layer = (): SVGGElement => stage.group()
  const [wallG, cardG, boardG, childG, kiteG, whyG, sayG] = [
    ...[layer(), layer(), layer(), layer(), layer(), layer(), layer()],
  ] as [SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement]
  const drawn = new WeakMap<Element, string>()
  function set(g: Element, svg: string): void {
    if (drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }
  let round: Job | null = null
  let work: Work = NOTHING
  let turned: number[] = []
  let told: Partial<Record<Ask, number>> = {}
  let press: Target | null = null
  let ended: number | null = null
  let missed: Work | null = null
  let show: Show = still()
  let stale = false
  let looks: Looks = { who: CHILDREN[0] as Looks['who'], colors: [], faces: [] }
  /** What the child is at: an answer that it is giving, and a hop. */
  let says: { yes: boolean; t: number } | null = null
  let hop = 0

  const now = (): Job => {
    if (!round) throw new Error('no round')
    return round
  }
  let kept: { key: string; plan: Plan } | null = null
  function p(): Plan {
    const l = shop.at()
    const { view: v, shape } = l
    const key = [now().id, shape, v.left, v.right, v.top, v.bottom, ...Object.values(v.safe)].join()
    if (kept?.key !== key) kept = { key, plan: plan(l, now()) }
    return kept.plan
  }
  const can = (): boolean => shop.live() && round !== null && ended === null
  const scene = (): Scene => ({
    ...{ plan: p(), job: now(), work, looks, turned, told, ended: ended !== null },
    press: press && press.kind !== 'child' ? press : null,
    gone: ended !== null && show.back < 1 ? ended : null,
  })

  // ── drawing ──
  function draw(): void {
    stale = false
    if (!round) return
    const s = scene()
    set(wallG, wall(s))
    set(cardG, cards(s))
    set(boardG, board(s))
    if (ended === null) {
      const t = says?.t ?? 0
      set(
        childG,
        customer(s, {
          hop,
          nod: says?.yes ? t : 0,
          shake: says && !says.yes ? t : 0,
          mood: says
            ? says.yes
              ? 'glad'
              : 'calm'
            : hop > 0
              ? 'glad'
              : work.asked.length
                ? 'calm'
                : 'sad',
          open: says && t < 0.7 ? 0.5 : 0,
        }),
      )
      set(kiteG, '')
      set(sayG, speaks(s))
      set(whyG, '')
      return
    }
    const { who, kite } = handing(s, ended, show)
    set(childG, who)
    set(kiteG, kite)
    set(sayG, '')
    set(whyG, why(s, ended, show.why))
  }

  // ── keys ──
  const askKeys = Array.from({ length: MOST.asks }, (_, i) =>
    stage.key('', () => {
      asks(i)
    }),
  )
  const cardKeys = Array.from({ length: MOST.kites }, (_, i) =>
    stage.key('', () => {
      flip(i)
    }),
  )
  function placeKeys(): void {
    const job = now()
    const q = p()
    const put = (
      key: (typeof askKeys)[number],
      r: Rect | undefined,
      name: () => string,
      on: boolean,
    ) => {
      key.node.hidden = ended !== null || !r
      key.on(on && !!r)
      if (!r) return
      key.at(r.x, r.y, r.w, r.h)
      key.name(name())
    }
    askKeys.forEach((key, i) => {
      const a = job.asks[i]
      put(
        key,
        a && q.chips[i],
        () => (a ? NAME.ask(job, work, a) : ''),
        !!a && can() && canAsk(job, work, a),
      )
    })
    cardKeys.forEach((key, i) => {
      put(key, q.cards[i]?.r, () => NAME.card(job, work, i), can())
    })
  }

  // ── moves ──
  function made(next: Work, said: string): void {
    work = next
    placeKeys()
    draw()
    shop.changed()
    shop.say(said)
    stage.wake()
  }
  /** KS-03. */
  function asks(i: number): void {
    const job = now()
    const a = job.asks[i]
    if (!can() || !a || !canAsk(job, work, a)) return
    const yes = answer(job, a)
    shop.begun()
    shop.play('button')
    shop.play(yes ? 'ding' : 'pop')
    told = { ...told, [a]: shop.calm ? 1 : 0 }
    says = shop.calm ? null : { yes, t: 0 }
    const next = ask(work, a)
    made(next, NAME.asked(job, next))
  }
  /** KS-04. */
  function flip(i: number): void {
    const job = now()
    if (!can() || i >= job.kites.length) return
    shop.begun()
    shop.play('card')
    const next = turn(work, i)
    if (shop.calm) turned[i] = next.over.includes(i) ? 1 : 0
    made(next, NAME.turned(job, next, i))
  }

  // ── a finger ──
  function under(a: Point): Target | null {
    const q = p()
    const all: { readonly to: Target; readonly d: number }[] = [
      ...q.cards.map((c, i) => ({ to: { kind: 'card', i } as const, d: from(c.r, a) })),
      ...q.chips.map((r, i) => ({ to: { kind: 'ask', i } as const, d: from(r, a) })),
    ]
    const best = all.sort((x, y) => x.d - y.d)[0]
    if (best && best.d <= 0) return best.to
    const { x, y, k } = q.child
    if (from({ x: x - 32 * k, y: y - 112 * k, w: 64 * k, h: 112 * k }, a) <= 0)
      return { kind: 'child' }
    return best && best.d < NEAR ? best.to : null
  }
  const same = (a: Target | null, b: Target | null): boolean =>
    a?.kind === b?.kind && (a && 'i' in a ? a.i : 0) === (b && 'i' in b ? b.i : 0)
  const finger: Finger = {
    down(a) {
      press = can() ? under(a) : null
      stale = true
    },
    up(a) {
      const was = press
      press = null
      stale = true
      if (!was || !can() || !same(was, under(a))) return
      if (was.kind === 'ask') asks(was.i)
      else if (was.kind === 'card') flip(was.i)
      else {
        hop = shop.calm ? 0 : 0.001
        shop.play(looks.who.voice)
      }
    },
    cancel() {
      press = null
      stale = true
    },
  }

  const at = (i: number): number => (work.over.includes(i) ? 1 : 0)
  return {
    begin(next, was) {
      round = next
      work = read(was, next) ?? NOTHING
      turned = next.kites.map((_, i) => at(i))
      told = Object.fromEntries(work.asked.map((a) => [a, 1]))
      press = ended = missed = says = null
      hop = 0
      show = still()
      kept = null
      const looks1 = shop.looks()
      const faces = shuffled(
        Array.from({ length: MOST.kites }, (_, i) => i % FACES),
        looks1,
      )
      looks = {
        who: CHILDREN[Math.floor(looks1() * CHILDREN.length)] ?? (CHILDREN[0] as Looks['who']),
        colors: shuffled(COLORS, looks1),
        faces,
      }
    },
    opening: () => (round ? openingOf(round) : OPENING),
    foot: () => (round ? footOf(round) : REAL.foot),
    told: () => (round ? NAME.job(round) : ''),
    work: () => work,
    ready: () => round !== null && given(round, work) !== null,
    called: () => ({ submit: GO }),
    again: () => missed,
    submit(): Judged {
      const job = now()
      const i = given(job, work) ?? 0
      const won = i === job.lost
      press = says = null
      hop = 0
      turned = job.kites.map((_, q) => at(q))
      ended = i
      missed = won ? null : work
      show = still()
      placeKeys()
      draw()
      return {
        right: won,
        line: lineOf(job, work, i),
        steps: result(
          job,
          i,
          show,
          looks.who.voice,
          () => {
            stale = true
          },
          shop.play,
        ),
        told: NAME.end(job, i),
        ...(won ? {} : { again: CHANGE }),
      }
    },
    finger,
    layout() {
      press = null
      if (!round) return
      placeKeys()
      draw()
    },
    frame(dt) {
      if (!round) return false
      let going = false
      turned = turned.map((t, i) => {
        const v = near(t, at(i), dt, 16)
        const next = Math.abs(v - at(i)) < 0.01 ? at(i) : v
        if (next !== t) going = stale = true
        return next
      })
      for (const a of work.asked) {
        const t = told[a] ?? 0
        if (t >= 1) continue
        told = { ...told, [a]: Math.min(1, t + dt * 4) }
        going = stale = true
      }
      if (says) {
        const t = says.t + dt * 1.1
        says = t >= 1 ? null : { ...says, t }
        going = stale = true
      }
      if (hop > 0) {
        hop = hop + dt * 2.4 >= 1 ? 0 : hop + dt * 2.4
        going = stale = true
      }
      if (stale) draw()
      return going
    },
    hint() {
      const r = round && !work.asked.length && !work.over.length ? p().chips[0] : null
      // It rests under what the question asks, at its end.
      if (!r) return null
      const spot = { x: r.x + r.w * 0.8, y: r.y + r.h * 0.72 }
      return [spot, spot]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const KITES: Kind<Job> = {
  name: 'Kite Shop',
  keeper: ['gertrude', 'Gertrude'],
  cast: CAST,
  // The drawing is as big as the window without its edges, so that a unit is a dp.
  fit: (w, h, safe) => [w - safe.left - safe.right, h - safe.top - safe.bottom, 0, 0, 0],
  place,
  opening: OPENING,
  reads: (job, work) => read(work, job) !== null,
  firstTry: true,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  story: { ...REAL, panels: REAL.panels.map((q, i) => ({ ...q, art: PICTURES[i] ?? '' })) },
  room,
  make,
}
