// Rope and Tailor up close (specs/stalls/w04-rope-and-tailor.md): rope pulled along a ruler that is in inches, cut, and strung
// up between the poles that it was ordered for.
import { CAST } from '../../places/fairgrounds/cast.js'
import { near, type Finger, type Key, type Point } from '../../town-games/stage.ts'
import type { Judged, Kind, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { bench, further, lit, marksOf, pulled, rule, spool, why } from './counter.ts'
import { at, scissors } from './ink.ts'
import { art } from './lessons.ts'
import { controls, loopsIn, slate, sums } from './panel.ts'
import { backOf, picture, pieceAt, placeIn, type Place } from './pictures.ts'
import { place, plan, xAt, type Counter, type Plan } from './plan.ts'
import { PICTURES } from './real.ts'
import { room } from './room.ts'
import {
  complete,
  HOLDS,
  leftOn,
  mostOut,
  nothing,
  offBy,
  read,
  rollOf,
  ropesOf,
  ROUNDS,
  stuck,
  turnOf,
  type Job,
  type Work,
} from './rounds.ts'
import { result, still, strungOf, type Show } from './show.ts'
import { CHANGE, footOf, LESSONS, lineOf, NAME, OPENING, openingOf, REAL, STUCK } from './words.ts'

const MOST = 3
const inside = (r: Rect, p: Point, by = 0): boolean =>
  p.x > r.x - by && p.x < r.x + r.w + by && p.y > r.y - by && p.y < r.y + r.h + by
/** FR-04: so near is on it, in dp. */
const NEAR = 16
type Held =
  | { readonly what: 'rope'; readonly by: number; readonly was: number; moved: boolean }
  | { readonly what: 'button'; readonly at: Rect; press(): void }

function make(shop: Shop): ShopGame<Job> {
  const { stage } = shop
  const [benchG, picturesG, ropeG, frontG] = [1, 2, 3, 4].map(() => stage.group()) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  /** For each picture, what stays as it is and what moves. */
  const pictureGs = Array.from(
    { length: MOST },
    () => [stage.group(picturesG), stage.group(picturesG)] as const,
  )
  const drawn = new WeakMap<Element, string>()
  function put(g: Element, svg: string): void {
    if (drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }
  let round: Job | null = null
  let work: Work = { out: 0, cuts: [], held: [] }
  /** Where the rope's end is drawn: after a cut it goes back to the roll in a moment. */
  let seen = 0
  let held: Held | null = null
  let ended = false
  /** What was submitted, where it wasn't right: it is there to be changed (RO-11). */
  let missed: Work | null = null
  let show: Show = { snip: 0, pictures: [], down: 0, mark: 0, of: 0 }
  let stale = false
  /** Who the customers are: the same ones for as long as the round is. */
  let folk: readonly number[] = []

  const now = (): Job => {
    if (!round) throw new Error('no round')
    return round
  }
  let kept: { key: string; plan: Plan; places: readonly Place[] } | null = null
  function p(): Plan {
    const l = shop.at()
    const { view: v, shape } = l
    const key = [now().id, shape, v.left, v.right, v.top, v.bottom, ...Object.values(v.safe)].join()
    if (kept?.key !== key) {
      const [job, all] = [now(), plan(l, now())]
      kept = { key, plan: all, places: all.pictures.map((r) => placeIn(r, job.orders)) }
    }
    return kept.plan
  }
  const places = (): readonly Place[] => (p(), kept?.places ?? [])
  const can = (): boolean => shop.live() && round !== null && !ended

  // ── drawing ──
  /** Beside a long rope's reason all of it is in sight, so the ruler is seen from further off (RO-18). */
  function counterNow(): { c: Counter; marks: ReturnType<typeof marksOf> } {
    const job = now()
    const { counter } = p()
    if (job.kind !== 'long' || show.down <= 0) return { c: counter, marks: marksOf(job) }
    const long = Math.max(ropesOf(job, work)[0] ?? 0, job.orders[0]?.long ?? 0)
    const to = Math.max(120, Math.ceil(long / 10) * 10)
    return { c: { ...counter, k: (counter.k * counter.reach) / to, reach: to }, marks: further(to) }
  }
  function drawPictures(): void {
    const job = now()
    const turn = turnOf(job, work)
    const many = job.orders.length > 1
    const hot = !ended && stuck(job, work)
    pictureGs.forEach(([back, front], i) => {
      const [q, order] = [places()[i], job.orders[i]]
      if (!q || !order || (p().onCard && !ended)) {
        put(back, '')
        put(front, '')
        return
      }
      put(back, backOf(q, i))
      const { go } = show.pictures[i] ?? { go: 0 }
      put(
        front,
        picture(
          q,
          {
            order,
            who: folk[i] ?? i,
            unit: job.unit,
            lit: !many ? null : ended ? (show.down > 0 ? i === show.of : null) : i === turn,
            piece: work.cuts[i] ?? null,
            hot,
            strung: ended && go > 0 ? strungOf(job, work, show, i) : null,
          },
          !many,
        ),
      )
    })
  }
  function drawCounter(): void {
    const job = now()
    const q = p()
    const { c, marks } = counterNow()
    const { unit } = job
    put(benchG, bench(q) + slate(q.slate, unit) + rule(c, marks, unit))
    const roll = spool(q.counter, unit, job.kind === 'roll' ? leftOn(job, work) / rollOf(job) : 1)
    if (ended) {
      const order = job.orders[show.of]
      const rope = ropesOf(job, work)[show.of] ?? 0
      const y = c.lane.y + c.lane.h / 2
      const cutting =
        show.down > 0 || !order
          ? ''
          : job.kind === 'roll'
            ? ''
            : pulled(c, work.out, unit, false, false) +
              (show.snip < 1 && work.out
                ? at(
                    xAt(c, work.out) + 4,
                    y - 26 + show.snip * 22,
                    scissors(1 - show.snip),
                    0.95,
                    90,
                  )
                : '')
      put(
        ropeG,
        cutting +
          (show.down > 0 && order
            ? why(c, {
                order,
                rope,
                pulls: job.kind === 'long' ? [...work.held, work.out] : [],
                unit,
                down: show.down,
                mark: show.mark,
              })
            : '') +
          roll,
      )
      return
    }
    const rope = held?.what === 'rope'
    // With nothing left to pull there is nothing on the ruler.
    const there = mostOut(job, work) > 0 || seen > 0
    put(ropeG, (rope ? lit(c) : '') + (there ? pulled(c, seen, unit, rope) : '') + roll)
  }
  function drawFront(): void {
    const job = now()
    const order = job.orders[show.of]
    if (!ended) put(frontG, controls(p(), job, work))
    else
      put(
        frontG,
        order && (job.kind !== 'roll' || show.down > 0)
          ? sums(p(), job, work, { order, rope: ropesOf(job, work)[show.of] ?? 0 }, show.down)
          : '',
      )
  }
  function draw(): void {
    stale = false
    if (!round) return
    drawPictures()
    drawCounter()
    drawFront()
  }

  // ── keys ──
  const TENS = 10
  const steps = ([1, -1, TENS, -TENS] as const).map((by) => ({
    by,
    key: stage.key('', () => {
      pull(work.out + by)
    }),
  }))
  const actKey = stage.key('', act)
  const pieceKeys: Key[] = Array.from({ length: MOST }, (_, i) =>
    stage.key('', () => {
      putBack(i)
    }),
  )
  const loopKeys: Key[] = Array.from({ length: HOLDS }, (_, i) =>
    stage.key('', () => {
      takeBack(i)
    }),
  )
  const pieceRects = (): (Rect | null)[] =>
    places().map((q, i) => (work.cuts[i] == null ? null : pieceAt(q)))
  const loopRects = (): readonly Rect[] => {
    const { note } = p()
    return now().kind === 'long' && note ? loopsIn(note, work.held.length).loops : []
  }
  const canAct = (): boolean =>
    work.out > 0 && now().kind !== 'one' && (now().kind !== 'long' || work.held.length < HOLDS)
  function placeKeys(): void {
    const job = now()
    const q = p()
    const live = can()
    const set = (key: Key, r: Rect | null | undefined, on: boolean): void => {
      key.node.hidden = ended || !r
      key.on(live && !!r && on)
      if (r) key.at(r.x, r.y, r.w, r.h)
    }
    const { all } = q.counter
    const half = (i: number): Rect => ({ ...all, x: all.x + (i * all.w) / 2, w: all.w / 2 })
    const most = mostOut(job, work)
    for (const { by, key } of steps) {
      const far = Math.abs(by) === TENS
      // Where there are no buttons for ten at a time the keyboard has them all the same (SH-33).
      const r = far ? (q.tens?.[by < 0 ? 0 : 1] ?? half(by < 0 ? 0 : 1)) : by < 0 ? q.less : q.more
      set(key, r, by < 0 ? work.out > 0 : work.out < most)
      key.name((by < 0 ? NAME.less : NAME.more)(Math.abs(by), job.unit))
    }
    set(actKey, q.act, canAct())
    const order = job.orders[turnOf(job, work) ?? 0]
    if (order) actKey.name(job.kind === 'long' ? NAME.add : NAME.snip(order))
    const pieces = pieceRects()
    pieceKeys.forEach((key, i) => {
      const [o, cut] = [job.orders[i], work.cuts[i]]
      set(key, pieces[i], true)
      if (o && cut) key.name(NAME.back(o, cut))
    })
    const loops = loopRects()
    loopKeys.forEach((key, i) => {
      set(key, loops[i], true)
      key.name(NAME.loop(work.held[i] ?? 0))
    })
  }

  // ── moves ──
  function made(next: Work, said: string): void {
    work = next
    if (shop.calm || held) seen = work.out
    placeKeys()
    draw()
    shop.changed()
    shop.say(stuck(now(), next) ? `${said} ${STUCK}` : said)
    stage.wake()
  }
  /** The end of the rope to an inch. */
  function pull(to: number): void {
    if (!can()) return
    const job = now()
    const out = Math.max(0, Math.min(mostOut(job, work), Math.round(to)))
    if (out === work.out) return
    shop.play('tick')
    made({ ...work, out }, NAME.yours(job, out))
  }
  /** Snip, or Add this pull. */
  function act(): void {
    const job = now()
    if (!can() || !canAct()) return
    if (job.kind === 'long') {
      const added = [...work.held, work.out]
      shop.play('peg')
      made({ ...work, held: added, out: 0 }, NAME.soFar(added))
      return
    }
    const turn = turnOf(job, work)
    const order = turn === null ? undefined : job.orders[turn]
    if (!order) return
    shop.play('slice')
    const cuts = work.cuts.map((c, i) => (i === turn ? work.out : c))
    const next = { ...work, cuts, out: 0 }
    made(next, NAME.given(order, work.out, leftOn(job, next)))
  }
  function putBack(i: number): void {
    const job = now()
    if (!can() || work.cuts[i] == null) return
    shop.play('back')
    // A rope that is out already stays, for whoever's turn it is now.
    const next = { ...work, cuts: work.cuts.map((c, k) => (k === i ? null : c)) }
    made(next, NAME.returned(leftOn(job, next)))
  }
  function takeBack(i: number): void {
    if (!can() || work.held[i] === undefined) return
    shop.play('back')
    const left = work.held.filter((_, k) => k !== i)
    made({ ...work, held: left }, NAME.soFar(left))
  }

  // ── a finger ──
  function buttonAt(a: Point): Held | null {
    const q = p()
    const all: readonly (readonly [Rect | null | undefined, () => void])[] = [
      ...steps.map(
        ({ by }) =>
          [
            Math.abs(by) === 1 ? (by < 0 ? q.less : q.more) : q.tens?.[by < 0 ? 0 : 1],
            () => pull(work.out + by),
          ] as const,
      ),
      [q.act, act],
      ...pieceRects().map((r, i) => [r, () => putBack(i)] as const),
      ...loopRects().map((r, i) => [r, () => takeBack(i)] as const),
    ]
    const found = all.find(([r]) => r && inside(r, a, 3))
    return found?.[0] ? { what: 'button', at: found[0], press: found[1] } : null
  }
  const finger: Finger = {
    atOnce: true,
    down(a) {
      held = null
      if (!can()) return
      held = buttonAt(a)
      if (held) return
      const job = now()
      const { counter: c } = p()
      if (!inside(c.all, a, NEAR) || mostOut(job, work) === 0) return
      const end = xAt(c, work.out)
      const onGrip = Math.abs(a.x - end) < c.grip + NEAR
      // The roll is as good as the grip while the grip is right beside it.
      if (!onGrip && a.x < c.x0 - c.grip && work.out > 0) return
      held = {
        what: 'rope',
        by: onGrip || a.x < c.x0 ? a.x - end : 0,
        was: work.out,
        moved: false,
      }
      shop.play('lift')
      shop.begun()
      if (!onGrip) pull((a.x - c.x0) / c.k)
      stale = true
    },
    move(a) {
      if (held?.what !== 'rope') return
      held.moved = true
      const { counter: c } = p()
      pull((a.x - held.by - c.x0) / c.k)
    },
    up(a) {
      const h = held
      held = null
      if (!can() || !h) return
      if (h.what === 'button') {
        if (inside(h.at, a, 10)) h.press()
      } else if (h.moved) shop.play('snap')
      stale = true
    },
    // What was taken away hasn't been done: the rope is as long as before.
    cancel() {
      const h = held
      held = null
      if (h?.what === 'rope') pull(h.was)
      stale = true
    },
  }

  return {
    begin(next, was) {
      round = next
      work = read(was, next) ?? nothing(next)
      seen = work.out
      held = null
      ended = false
      missed = null
      show = still(next)
      kept = null
      const looks = shop.looks()
      const first = Math.floor(looks() * 40)
      folk = next.orders.map((_, i) => first + i * 5)
    },
    opening: () => (!round ? OPENING : stuck(round, work) ? STUCK : openingOf(round)),
    foot: () => (round ? footOf(round) : REAL.foot),
    told: () => (round ? NAME.job(round) : ''),
    work: () => work,
    ready: () => round !== null && complete(round, work),
    again: () => missed,
    submit(): Judged {
      const job = now()
      const off = offBy(job, work)
      const miss = off.findIndex((n) => n !== 0)
      const right = miss < 0
      held = null
      ended = true
      missed = right ? null : work
      show = still(job, Math.max(0, miss))
      placeKeys()
      draw()
      return {
        right,
        line: lineOf(job, work),
        steps: result(
          job,
          work,
          show,
          () => {
            stale = true
            draw()
          },
          shop.play,
        ),
        told: NAME.end(job, work),
        ...(right ? {} : { again: CHANGE }),
      }
    },
    finger,
    layout() {
      held = null
      if (!round) return
      placeKeys()
      draw()
    },
    /** The counter is there to be read and worked at, all of it: an open notepad keeps off it where it can. */
    reads: () => (round ? [p().counter.all] : []),
    frame(dt) {
      if (!round) return false
      let going = false
      if (!ended && seen !== work.out) {
        const quick = held?.what === 'rope' ? 60 : 16
        seen = near(seen, work.out, dt, quick)
        if (Math.abs(seen - work.out) < 0.2) seen = work.out
        going = stale = true
      }
      if (stale) draw()
      return going
    },
    hint() {
      if (!round || held || work.out) return null
      const { counter: c } = p()
      const y = c.lane.y + c.lane.h / 2
      return [
        { x: c.x0, y },
        { x: xAt(c, round.orders[0]?.long ?? 0), y },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const ROPE: Kind<Job> = {
  name: 'Rope and Tailor',
  keeper: ['rayhan', 'Rayhan'],
  cast: CAST,
  // The drawing is as big as the window without its edges, so that a unit is a dp.
  fit: (w, h, safe) => [w - safe.left - safe.right, h - safe.top - safe.bottom, 0, 0, 0],
  place,
  opening: OPENING,
  stays: true,
  reads: (job, work) => read(work, job) !== null,
  firstTry: true,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  story: { ...REAL, panels: REAL.panels.map((q, i) => ({ ...q, art: PICTURES[i] ?? '' })) },
  room,
  make,
}
