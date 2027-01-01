// Skate Ramp up close (specs/stalls/w04-skate-ramp.md): wedges from a rack, stacked with their points together into a ramp that is
// exactly as steep as the jump needs.
import { CAST } from '../../places/compass-point/cast.js'
import { near, type Finger, type Point } from '../../town-games/stage.ts'
import type { Judged, Kind, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { shuffled } from '../shop/say.ts'
import { boxOf, dropAt, goalOf, rampAt, wedgeAt, type Scene, type Seen } from './hands.ts'
import { art } from './lessons.ts'
import { building, deck, PLACES, room, shelf, type Spot } from './park.ts'
import { place, plan, type Plan } from './plan.ts'
import { PICTURES } from './real.ts'
import { RIDERS, type Who } from './rider.ts'
import { complete, fits, nothing, offBy, put, rampOf, read, ROUNDS, without } from './rounds.ts'
import type { Job, Work } from './rounds.ts'
import { bird, cards, rack, ramps, riders, wedgeNow } from './scene.ts'
import { result, still, type Show } from './show.ts'
import {
  CHANGE,
  footOf,
  GO,
  LESSONS,
  lineOf,
  NAME,
  OPENING,
  openingOf,
  OVER,
  REAL,
} from './words.ts'

const MOST = 6
const inside = (r: Rect, p: Point): boolean =>
  p.x > r.x && p.x < r.x + r.w && p.y > r.y && p.y < r.y + r.h
interface Held {
  readonly i: number
  /** Where the finger is. */
  p: Point
  readonly was: Work
  /** SK-24: what was picked as it was taken. A finger that trembles is still a tap. */
  readonly picked: number | null
  moved: boolean
}

function make(shop: Shop): ShopGame<Job> {
  const { stage } = shop
  const layer = (): SVGGElement => stage.group()
  const [backG, shelfG, rackG, birdG, hayG] = [layer(), layer(), layer(), layer(), layer()]
  const [rampG, riderG, cardG, tagG, heldG] = [layer(), layer(), layer(), layer(), layer()]
  const drawn = new WeakMap<Element, string>()
  function set(g: Element, svg: string): void {
    if (drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }
  let round: Job | null = null
  let work: Work = { piles: [[]] }
  let seen: Seen[] = []
  let held: Held | null = null
  /** SK-24: the wedge that the next tap puts on a ramp. */
  let picked: number | null = null
  /** SK-05: one that leaned back too far, on its way back, and that she says so. */
  let over: { i: number; ramp: number; t: number } | null = null
  let warned = false
  let ended = false
  let missed: Work | null = null
  let show: Show = { go: [0], why: 0 }
  let stale = false
  let who: readonly Who[] = []
  let spot: Spot = 'bar'
  /** SK-10: how far along each rider's hop is. */
  let bobs: number[] = []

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
  const can = (): boolean => shop.live() && round !== null && !ended
  const two = (): boolean => now().needs.length > 1

  const scene = (): Scene => ({
    ...{ plan: p(), job: now(), work, seen, held, picked, over, ended, show },
  })
  const goal = (i: number): Seen => goalOf(scene(), i, shop.at().view)
  function settleAll(): void {
    seen = now().rack.map((_, i) => goal(i))
  }

  // ── drawing ──
  /** What stays as it is for as long as the window does. */
  function drawBack(): void {
    const q = p()
    set(backG, two() ? deck(q.roof, q.hay, q.u) : building(spot, q.roof))
    set(shelfG, shelf(q))
  }
  function draw(): void {
    stale = false
    if (!round) return
    const s = scene()
    const { art: built, tags } = ramps(s)
    const { hay, front } = riders(s, who, bobs)
    set(birdG, bird(s))
    set(hayG, hay)
    set(rampG, built)
    set(rackG, rack(s))
    set(cardG, cards(s))
    set(riderG, front)
    set(tagG, tags)
    const top = held?.i ?? over?.i ?? null
    set(heldG, top === null ? '' : wedgeNow(s, top))
  }

  // ── keys ──
  const wedgeKeys = Array.from({ length: MOST }, (_, i) =>
    stage.key('', () => {
      tap(i)
    }),
  )
  const rampKeys = [0, 1].map((k) =>
    stage.key('', () => {
      onto(k)
    }),
  )
  function placeKeys(): void {
    const job = now()
    const q = p()
    const live = can()
    wedgeKeys.forEach((key, i) => {
      const s = q.slots[i]
      key.node.hidden = ended || !s
      key.on(live && !!s)
      if (!s) return
      key.at(s.cell.x, s.cell.y, s.cell.w, s.cell.h)
      key.name(
        rampOf(work, i) !== null ? NAME.take(job, i) : two() ? NAME.pick(job, i) : NAME.put(job, i),
      )
    })
    rampKeys.forEach((key, k) => {
      const ramp = q.ramps[k]
      const show1 = two() && !ended && ramp && picked !== null
      key.node.hidden = !show1
      key.on(live && !!show1)
      if (!ramp || picked === null) return
      const r = boxOf(ramp)
      key.at(r.x, r.y, r.w, r.h)
      key.name(NAME.onto(job, picked, k))
    })
  }

  // ── moves ──
  function made(next: Work, said: string): void {
    work = next
    warned = false
    picked = null
    after(said)
  }
  function after(said: string): void {
    if (shop.calm) settleAll()
    placeKeys()
    draw()
    shop.changed()
    if (said) shop.say(said)
    stage.wake()
  }
  function lay(i: number, ramp: number): void {
    const job = now()
    if (!fits(job, work, i, ramp)) {
      // SK-05: it lies there for a moment, and slides off.
      work = without(work, i)
      picked = null
      warned = true
      over = shop.calm ? null : { i, ramp, t: 0 }
      shop.play('wobble')
      after(OVER)
      return
    }
    shop.play('peg')
    bobs[ramp] = shop.calm ? 0 : 0.001
    const next = rampOf(work, i) === ramp ? work : put(work, i, ramp)
    made(next, NAME.now(job, next))
  }
  function takeOff(i: number): void {
    shop.play('back')
    const next = without(work, i)
    made(next, NAME.now(now(), next))
  }
  /** SK-04, SK-24: a tap on a wedge, wherever it is. */
  function tap(i: number): void {
    if (!can() || over) return
    shop.begun()
    if (rampOf(work, i) !== null) takeOff(i)
    else if (!two()) lay(i, 0)
    else if (picked === i) {
      picked = null
      shop.play('back')
      after('')
    } else {
      picked = i
      warned = false
      shop.play('lift')
      after(NAME.picked(now(), i))
    }
  }
  function onto(ramp: number): void {
    if (!can() || picked === null || over) return
    lay(picked, ramp)
  }

  // ── a finger ──
  const finger: Finger = {
    atOnce: true,
    down(a) {
      held = null
      if (!can() || over) return
      const i = wedgeAt(scene(), a)
      if (i === null) {
        const q = p()
        if (picked !== null) {
          const k = rampAt(q, a) ?? q.goals.findIndex((r) => inside(r, a))
          if (k >= 0) {
            onto(k)
            return
          }
        }
        q.ramps.forEach((r, k) => {
          const w = q.rider * 0.8
          if (!inside({ x: r.start - w / 2, y: q.ground - q.rider, w, h: q.rider }, a)) return
          bobs[k] = shop.calm ? 0 : 0.001
          const mine = who[k]
          if (mine) shop.play(mine.voice)
          stage.wake()
        })
        return
      }
      held = { i, p: a, was: work, picked, moved: false }
      shop.begun()
      shop.play('lift')
      stale = true
    },
    move(a) {
      if (!held) return
      if (!held.moved) {
        held.moved = true
        picked = null
        warned = false
        // Those over it come down at once.
        work = without(work, held.i)
        placeKeys()
      }
      const was = dropAt(p(), held.p)
      held.p = a
      const k = dropAt(p(), a)
      if (k !== null && k !== was && fits(now(), work, held.i, k)) shop.play('tick')
      stale = true
    },
    up(a, far1) {
      const h = held
      held = null
      if (!h || !can()) return
      if (!h.moved || !far1) {
        work = h.was
        picked = h.picked
        // SK-24: on a ramp it puts the picked one there, whatever it lands on.
        const k = picked === null ? null : rampAt(p(), a)
        if (k === null) tap(h.i)
        else onto(k)
        return
      }
      const k = dropAt(p(), a)
      if (k === null) takeOff(h.i)
      else lay(h.i, k)
    },
    // What was taken away hasn't been done.
    cancel() {
      if (held) work = held.was
      held = null
      if (!round || ended) return
      placeKeys()
      stale = true
    },
  }

  return {
    begin(next, was) {
      round = next
      work = read(was, next) ?? nothing(next)
      held = picked = over = null
      warned = ended = false
      missed = null
      show = still(next)
      kept = null
      seen = []
      bobs = next.needs.map(() => 0)
      const looks = shop.looks()
      who = shuffled(RIDERS, looks).slice(0, next.needs.length)
      spot = PLACES[Math.floor(looks() * PLACES.length)] ?? 'bar'
    },
    opening: () => (!round ? OPENING : warned ? OVER : openingOf(round)),
    foot: () => (round ? footOf(round) : REAL.foot),
    told: () => (round ? NAME.job(round) : ''),
    work: () => work,
    ready: () => round !== null && !over && complete(round, work),
    called: () => ({ submit: GO }),
    again: () => missed,
    submit(): Judged {
      const job = now()
      const right1 = offBy(job, work).every((v) => v === 0)
      held = picked = over = null
      warned = false
      ended = true
      missed = right1 ? null : work
      show = still(job)
      settleAll()
      placeKeys()
      draw()
      return {
        right: right1,
        line: lineOf(job, work),
        steps: result(
          job,
          work,
          show,
          who,
          () => {
            stale = true
          },
          shop.play,
        ),
        told: NAME.end(job, work),
        ...(right1 ? {} : { again: CHANGE }),
      }
    },
    finger,
    layout() {
      held = null
      if (!round) return
      settleAll()
      placeKeys()
      drawBack()
      draw()
    },
    frame(dt) {
      if (!round) return false
      let going = false
      if (over) {
        over.t += dt
        going = stale = true
        if (over.t > 0.7) {
          over = null
          shop.play('tumble')
          shop.changed()
        }
      }
      if (!ended)
        seen = seen.map((s, i) => {
          const to = goal(i)
          const quick = held?.i === i ? 34 : 15
          const next = Object.fromEntries(
            (Object.keys(to) as (keyof Seen)[]).map((k) => {
              const v = near(s[k], to[k], dt, quick)
              return [k, Math.abs(v - to[k]) < (k === 'way' ? 0.01 : 0.15) ? to[k] : v]
            }),
          ) as unknown as Seen
          if ((Object.keys(to) as (keyof Seen)[]).some((k) => next[k] !== s[k]))
            going = stale = true
          return next
        })
      bobs = bobs.map((b) => {
        if (b <= 0) return 0
        going = stale = true
        return b + dt * 2.6 >= 1 ? 0 : b + dt * 2.6
      })
      if (stale) draw()
      return going
    },
    hint() {
      if (!round || held || work.piles.flat().length) return null
      const q = p()
      const [s, ramp] = [q.slots[0], q.ramps[0]]
      if (!s || !ramp) return null
      return [
        { x: s.x + q.r * 0.6, y: s.y - 10 },
        { x: ramp.x + ramp.R * 0.55, y: ramp.y - ramp.R * 0.2 },
      ]
    },
    rest() {
      finger.cancel?.()
      over = null
    },
  }
}

export const SKATE: Kind<Job> = {
  name: 'Skate Ramp',
  keeper: ['beatrice', 'Beatrice'],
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
