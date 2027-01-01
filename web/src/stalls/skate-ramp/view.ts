// Skate Ramp up close (specs/stalls/w04-skate-ramp.md): wedges from a rack, stacked with their points together into a ramp that is
// exactly as steep as the jump needs.
import { CAST } from '../../places/compass-point/cast.js'
import { near, type Finger, type Point } from '../../town-games/stage.ts'
import { shuffled } from '../shop/say.ts'
import type { Judged, Kind, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { at } from '../rope-and-tailor/ink.ts'
import { clueCard, goalCard } from './cards.ts'
import { art } from './lessons.ts'
import { building, deck, hay, PLACES, room, shelf, type Spot } from './park.ts'
import { clamp, foot, place, plan, right, tagOut, type Plan, type Ramp } from './plan.ts'
import { PICTURES } from './real.ts'
import { asleep, flying, RIDERS, type Who } from './rider.ts'
import {
  complete,
  fits,
  forgotRock,
  nothing,
  offBy,
  put,
  rampOf,
  read,
  ROUNDS,
  steepOf,
  wedge,
  without,
  type Job,
  type Work,
} from './rounds.ts'
import { clap, result, riding, still, type Show } from './show.ts'
import {
  gone,
  lit,
  needed,
  out,
  pin,
  quarter,
  rock,
  slab,
  STONE,
  sweep,
  tag,
  wood,
  type Pose,
} from './wedge.ts'
import {
  CHANGE,
  clueSum,
  deg,
  footOf,
  GO,
  LABELS,
  LESSONS,
  lineOf,
  NAME,
  OPENING,
  openingOf,
  OVER,
  REAL,
  sumOf,
  totalOf,
} from './words.ts'
import { text } from '../rope-and-tailor/ink.ts'

const MOST = 6
/** FR-04: so near is on it, and so near a ramp a wedge goes there, in dp. */
const NEAR = 16
const SNAP = 40
const inside = (r: Rect, p: Point, by = 0): boolean =>
  p.x > r.x - by && p.x < r.x + r.w + by && p.y > r.y - by && p.y < r.y + r.h + by
/** How far a point is from a box. */
const from = (r: Rect, p: Point): number =>
  Math.hypot(Math.max(r.x - p.x, 0, p.x - r.x - r.w), Math.max(r.y - p.y, 0, p.y - r.y - r.h))
export const boxOf = ({ x, y, R, way }: Ramp): Rect => ({
  x: way > 0 ? x : x - R,
  y: y - R,
  w: R,
  h: R,
})
/** A wedge and its tag, as they are at this moment. */
interface Seen extends Pose {
  readonly tx: number
  readonly ty: number
}
interface Held {
  readonly i: number
  /** From the finger to the wedge's point, as it was taken, and as far as it has grown. */
  p: Point
  readonly was: Work
  moved: boolean
}

function make(shop: Shop): ShopGame<Job> {
  const { stage } = shop
  const [backG, shelfG, birdG, hayG, rampG, cardG, riderG, tagG, heldG] = Array.from(
    { length: 9 },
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
    SVGGElement,
  ]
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
  /** SK-05: one that went past straight up, on its way back, and that she says so. */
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

  // ── where each wedge is, or is going ──
  const tagSize = (onRamp: boolean): number => {
    const { u, small } = p()
    return onRamp ? clamp(19 * u, small ? 14 : 15, 26) : clamp(18 * u, small ? 14 : 15, 25)
  }
  /** What is under a wedge that lies on a ramp. */
  function under(i: number, ramp: number, w: Work = work): number {
    const job = now()
    const pile = w.piles[ramp] ?? []
    const k = pile.indexOf(i)
    return job.rock + pile.slice(0, k < 0 ? pile.length : k).reduce((a, q) => a + wedge(job, q), 0)
  }
  function onRamp(i: number, ramp: number, a: number): Seen {
    const q = p().ramps[ramp] ?? p().ramps[0]
    if (!q) throw new Error('no ramp')
    const pose: Pose = { x: q.x, y: q.y, r: q.R, from: a, way: q.way }
    const [tx, ty] = out(pose, q.R + tagOut(p().u), a + wedge(now(), i) / 2)
    return { ...pose, tx, ty }
  }
  function goal(i: number): Seen {
    const job = now()
    if (over?.i === i) return onRamp(i, over.ramp, under(i, over.ramp))
    if (held?.i === i) {
      const R = p().ramps[0]?.R ?? 100
      const a = (wedge(job, i) * Math.PI) / 180
      const way = held.p.x > (p().ramps[1] ? middleX() : Infinity) ? -1 : 1
      // The middle of it is over the finger.
      const [cx, cy] = [(way * R * (1 + Math.cos(a))) / 3, (R * Math.sin(a)) / 3]
      const [x, y] = [held.p.x - cx, held.p.y - 26 + cy]
      const pose: Pose = { x, y, r: R, from: 0, way }
      const [tx, ty] = out(pose, R + tagOut(p().u), wedge(job, i) / 2)
      return { ...pose, tx, ty }
    }
    const ramp = rampOf(work, i)
    if (ramp !== null) return onRamp(i, ramp, under(i, ramp))
    const s = p().slots[i]
    if (!s) throw new Error('no slot')
    const up = picked === i ? 7 : 0
    return {
      ...{ x: s.x, y: s.y - up, r: p().r, from: 0, way: 1 },
      ...{ tx: s.x + p().r / 2, ty: s.tag },
    }
  }
  const middleX = (): number => {
    const [a, b] = p().ramps
    return a && b ? (a.x + b.x) / 2 : Infinity
  }
  function settleAll(): void {
    seen = now().rack.map((_, i) => goal(i))
  }

  // ── drawing ──
  const label = (i: number, told: boolean): string =>
    now().mystery?.i === i && !told ? '?' : deg(wedge(now(), i))
  /** SK-16: the number of the wedge that has none is told only once the jump worked. */
  const told = (): boolean => ended && show.why > 0 && offBy(now(), work).every((v) => v === 0)
  const drawWedge = (i: number, tags = true): string => {
    const s = seen[i]
    if (!s) return ''
    const colors = wood(i)
    const big = held?.i === i || over?.i === i || rampOf(work, i) !== null
    return (
      slab(s, wedge(now(), i), colors) +
      (tags ? tag(s.tx, s.ty, label(i, told()), tagSize(big), colors[2]) : '')
    )
  }
  function drawBack(): void {
    const q = p()
    const edge = right(q.roof) - 20
    const park = two() ? deck(q.roof, q.u) : building(spot, q.roof, edge)
    set(backG, park)
    set(shelfG, shelf(q))
  }
  function drawBird(): void {
    const q = p()
    if (two()) {
      set(birdG, '')
      return
    }
    // It sleeps at the far end of the mat, and goes as the rider comes down.
    const k = (p().rider / 132) * 0.66
    const edge = right(q.roof) - 20
    const x = edge - 34 * k * (q.shape === 'wide' ? 1.5 : 1.15)
    const gone1 = offBy(now(), work)[0] === 0 ? clamp(((show.go[0] ?? 0) - 1.7) / 1.1, 0, 1) : 0
    if (gone1 >= 1) set(birdG, '')
    else if (gone1 > 0)
      set(
        birdG,
        at(
          x + gone1 * 190,
          q.roof.y - gone1 * 210,
          flying(Math.sin(gone1 * 40) * 0.8),
          k * 1.1,
          -14,
        ),
      )
    else set(birdG, at(x, q.roof.y, asleep(), k))
  }
  function drawRamps(): void {
    const job = now()
    const q = p()
    let s = ''
    let tags = ''
    q.ramps.forEach((ramp, k) => {
      const pose: Pose = { x: ramp.x, y: ramp.y, r: ramp.R, from: 0, way: ramp.way }
      const pile = (work.piles[k] ?? []).filter((i) => over?.i !== i && held?.i !== i)
      if (!ended) s += quarter(pose)
      if (job.rock) {
        s += rock(pose, job.rock)
        const [x, y] = out(pose, ramp.R + tagOut(q.u), job.rock / 2)
        const size = tagSize(true)
        // "Rock" stands over the number where there is no room beside it.
        const words = `${LABELS.rock} ${deg(job.rock)}`
        tags += tag(x + (words.length * size * 0.5) / 2 - size * 0.7, y, words, size, STONE[2])
      } else if (!pile.length && !held && !over && picked === null) {
        const size = Math.min(clamp(18 * q.u, 11, 24), ramp.R * 0.155)
        const mid = ramp.x + ramp.way * ramp.R * 0.46
        const rows = ['The ramp', 'goes here']
        rows.forEach((t, i) => {
          s += text(mid, ramp.y - ramp.R * 0.34 + i * size * 1.2, size, t, '#41586a')
        })
      }
      for (const i of pile) {
        s += drawWedge(i, false)
        const t = seen[i]
        if (t) tags += tag(t.tx, t.ty, label(i, told()), tagSize(true), wood(i)[2])
      }
      const lay = held && dropAt(held.p) === k && fits(job, work, held.i, k) ? held.i : picked
      if (!ended && lay !== null && (held === null || lay === held.i) && fits(job, work, lay, k))
        s += lit({ ...pose, from: under(lay, k, without(work, lay)) }, wedge(job, lay))
      if (ended && show.why > 0) {
        const [steep, need] = [steepOf(job, work)[k] ?? 0, job.needs[k] ?? 0]
        s += sweep(pose, steep, show.why)
        if (steep !== need && show.why > 0.6)
          tags =
            needed(pose, need, `${LABELS.need} ${deg(need)}`, tagSize(true), far(need)) +
            (two() ? '' : tags)
      }
      s += pin(pose)
    })
    set(rampG, s)
    set(tagG, tags)
  }
  /** SK-15: the line goes out past the tags. */
  const far = (need: number): number => {
    const { u, ground, top: bar, ramps, goals, shape } = p()
    const top = shape === 'wide' || !goals[0] ? bar : foot(goals[0]) + 4
    const R = ramps[0]?.R ?? 0
    if (ramps.length > 1) return tagOut(u) + 4
    const most = (ground - top - tagSize(true) * 0.7) / Math.sin((need * Math.PI) / 180) - R
    return Math.min(most, tagOut(u) + tagSize(true) * 3)
  }
  function drawRack(): string {
    const job = now()
    const q = p()
    return job.rack
      .map((_, i) => {
        const s = q.slots[i]
        if (!s) return ''
        const away = rampOf(work, i) !== null || held?.i === i || over?.i === i
        return away
          ? gone({ x: s.x, y: s.y, r: q.r, from: 0, way: 1 }, wedge(job, i))
          : drawWedge(i)
      })
      .join('')
  }
  const rackG = stage.group(shelfG.parentElement ?? stage.art)
  rackG.remove()
  shelfG.after(rackG)
  function drawCards(): void {
    const job = now()
    const q = p()
    const off = offBy(job, work)
    const word = ended && show.why > 0 && forgotRock(job, work) ? LABELS.counts : null
    const ready = picked !== null && !ended
    let s = q.goals
      .map((r, k) =>
        goalCard(
          r,
          {
            title: !two() ? LABELS.needs : k ? LABELS.right : LABELS.left,
            need: job.needs[k] ?? 0,
            sum: sumOf(job, work, k, told()),
            total: totalOf(job, work, k),
            k: ended ? show.why : 0,
            right: off[k] === 0,
            word,
            lit: ready && picked !== null && fits(job, work, picked, k),
          },
          two(),
        ),
      )
      .join('')
    if (job.mystery && q.clue) {
      const value = wedge(job, job.mystery.i)
      const used = rampOf(work, job.mystery.i) !== null
      // After a miss without it there is nothing to say of it.
      const sum = told() || used ? clueSum(job.mystery, value, told()) : null
      s += clueCard(q.clue, job.mystery, value, told(), ended ? sum : null, ended ? show.why : 0)
    }
    set(cardG, s)
  }
  function drawRiders(): void {
    const job = now()
    const q = p()
    const all = q.ramps.map((_, k) =>
      riding(q, job, work, show, k, who[k] ?? (RIDERS[0] as Who), bobs[k] ?? 0),
    )
    const low = offBy(job, work).some((v) => v < 0)
      ? clamp((show.go.find((g) => g > 2) ?? 2) - 2, 0, 1)
      : 0
    set(hayG, all.map((a) => a.back).join('') + hay(q.hay, low * 1.4))
    const both = two() && offBy(job, work).every((v) => v === 0) ? (show.go[0] ?? 0) - 2 : 0
    set(riderG, all.map((a) => a.front).join('') + clap(q, both))
  }
  function draw(): void {
    stale = false
    if (!round) return
    drawBack()
    drawBird()
    drawRamps()
    set(rackG, drawRack())
    drawCards()
    drawRiders()
    const top = held?.i ?? over?.i ?? null
    set(heldG, top === null ? '' : drawWedge(top))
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
  /** The wedge at a point, in the rack or on a ramp. */
  function wedgeAt(a: Point): number | null {
    const job = now()
    const q = p()
    // On a ramp: by the angle it is at, or by its tag.
    for (const [k, ramp] of q.ramps.entries()) {
      const pile = work.piles[k] ?? []
      const byTag = pile
        .map((i) => ({ i, d: Math.hypot((seen[i]?.tx ?? 0) - a.x, (seen[i]?.ty ?? 0) - a.y) }))
        .sort((x, y) => x.d - y.d)[0]
      if (byTag && byTag.d < 20 * q.u) return byTag.i
      const [dx, dy] = [(a.x - ramp.x) * ramp.way, ramp.y - a.y]
      const d = Math.hypot(dx, dy)
      if (d > ramp.R + NEAR || dy < -NEAR || dx < -NEAR) continue
      const angle = (Math.atan2(Math.max(0, dy), Math.max(0, dx)) * 180) / Math.PI
      let low = job.rock
      for (const i of pile) {
        const up = low + wedge(job, i)
        // A little over the top of the last one is still on it.
        const slack = i === pile.at(-1) ? (NEAR / Math.max(30, d)) * 57 : 0
        if (angle >= low && angle <= up + slack) return i
        low = up
      }
    }
    const near1 = q.slots.map((s, i) => ({ i, d: from(s.cell, a) })).sort((x, y) => x.d - y.d)[0]
    return near1 && near1.d < NEAR ? near1.i : null
  }
  /** FR-04: the ramp that a wedge dropped here goes to. */
  function dropAt(a: Point): number | null {
    const all = p().ramps.map((r, k) => ({ k, d: from(boxOf(r), a) }))
    const best = all.sort((x, y) => x.d - y.d)[0]
    return best && best.d < SNAP ? best.k : null
  }
  const finger: Finger = {
    atOnce: true,
    down(a) {
      held = null
      if (!can() || over) return
      const i = wedgeAt(a)
      if (i === null) {
        const q = p()
        if (picked !== null) {
          const k = dropAt(a) ?? q.goals.findIndex((r) => inside(r, a))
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
      held = { i, p: a, was: work, moved: false }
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
      const was = dropAt(held.p)
      held.p = a
      const k = dropAt(a)
      if (k !== null && k !== was && fits(now(), work, held.i, k)) shop.play('tick')
      stale = true
    },
    up(a, far1) {
      const h = held
      held = null
      if (!h || !can()) return
      if (!h.moved || !far1) {
        work = h.was
        tap(h.i)
        return
      }
      const k = dropAt(a)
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
            draw()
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
