// Clock Tower up close (specs/stalls/w04-clock-tower.md): a clock whose hand is turned to its first ring, a cog that takes it on
// from there, and whoever lives in the little house over it.
import { CAST } from '../../places/cogsworth/cast.js'
import { near, type Finger, type Key, type Point } from '../../town-games/stage.ts'
import type { Judged, Kind, Shop, ShopGame } from '../shop/kind.ts'
import { angle, FACE_SPOT, markAt } from './touch.ts'
import { art } from './lessons.ts'
import { draughtsman, type Look } from './paint.ts'
import { nestAt, place, plan, type Plan } from './plan.ts'
import { room } from './room.ts'
import { OUT } from './face.ts'
import { PICTURES } from './real.ts'
import { FACE, onFace, ROUNDS, type Cog, type Job } from './rounds.ts'
import { result, still, type Show } from './show.ts'
import { footOf, label, LESSONS, NAME, OPENING, OPENINGS, REAL, rule } from './words.ts'

/** Levels 1 to 3: where the hand is, and which of the rack's cogs is on the axle. The others: a minute, for the owl or the flag. */
interface Work {
  readonly at: number
  readonly cog: number | null
}
/** At levels 1 to 3 the hand starts at 60, and nothing rings there. */
const START = FACE
const NOWHERE = 0
const fresh = (job: Job): Work => ({ at: job.kind === 'ring' ? START : NOWHERE, cog: null })
const whole = (x: unknown, lo: number, hi: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi
function read(was: unknown, job: Job): Work {
  if (typeof was !== 'object' || was === null) return fresh(job)
  const { at, cog } = was as { at?: unknown; cog?: unknown }
  if (job.kind === 'ring')
    return whole(at, 1, FACE) && (cog === null || whole(cog, 0, job.rack.length - 1))
      ? { at, cog }
      : fresh(job)
  const ok = job.kind === 'nests' ? job.nests.some((n) => n === at) : whole(at, 1, FACE)
  return ok && whole(at, 1, FACE) ? { at, cog: null } : fresh(job)
}
type Held =
  | { readonly what: 'hand' | 'flag'; at: Point; moved: boolean }
  | { readonly what: 'cog' | 'axle'; readonly i: number; at: Point; moved: boolean }
  | { readonly what: 'owl'; at: Point; moved: boolean }

function make(shop: Shop): ShopGame<Job> {
  const { stage } = shop
  const paint = draughtsman(stage)
  let round: Job | null = null
  let work: Work = { at: START, cog: null }
  let held: Held | null = null
  let ended = false
  let show: Show = still()
  /** Where the hand is drawn: it goes to its mark in a moment. */
  let seen = START
  let stale = false
  /** Seconds since the last cog went on. */
  let land = 1
  let clock = 0

  const now = (): Job => {
    if (!round) throw new Error('no round')
    return round
  }
  const p = (): Plan => plan(shop.at(), now())
  const cogOn = (): Cog | null => {
    const job = now()
    if (job.kind === 'nests') return job.cog
    return job.kind === 'ring' && work.cog !== null ? (job.rack[work.cog] ?? null) : null
  }
  const looks = (): Look => ({
    job: now(),
    at: work.at,
    cog: work.cog,
    on: cogOn(),
    seen,
    show,
    ended,
    land,
    clock,
    held: held?.moved ? { what: held.what, at: held.at, i: 'i' in held ? held.i : -1 } : null,
  })
  function draw(): void {
    stale = false
    paint(p(), looks())
  }

  // ── keys ──
  const turns = ([-5, -1, 1, 5] as const).map((by) => ({
    by,
    key: stage.key('', () => {
      turn(by)
    }),
  }))
  const cogKeys: Key[] = [0, 1, 2, 3].map((i) =>
    stage.key('', () => {
      putOn(i)
    }),
  )
  const axleKey = stage.key('', () => {
    putOn(null)
  })
  const nestKeys: Key[] = [0, 1, 2, 3].map((i) =>
    stage.key('', () => {
      if (round?.kind === 'nests') settle(round.nests[i] ?? NOWHERE)
    }),
  )
  function placeKeys(): void {
    const job = now()
    const q = p()
    const live = shop.live() && !ended
    const { x, y, r } = q.near
    turns.forEach(({ by, key }, i) => {
      key.node.hidden = ended || job.kind === 'nests'
      key.at(x + (i - 2) * r * 0.5, y - r * 0.25, r * 0.5, r * 0.5)
      key.on(live)
      const flag = job.kind === 'meet'
      const far = Math.abs(by)
      key.name(
        by > 0 ? (flag ? NAME.flagOn : NAME.on)(far) : (flag ? NAME.flagBack : NAME.back)(far),
      )
    })
    cogKeys.forEach((key, i) => {
      const [slot, c] = [q.slots[i], job.kind === 'ring' ? job.rack[i] : undefined]
      key.node.hidden = ended || !slot || !c
      if (!slot || !c) return
      key.at(slot.x, slot.y, slot.w, slot.h)
      key.on(live && work.cog !== i)
      key.name(NAME.cog(c))
    })
    const { axle } = q.near
    axleKey.node.hidden = ended || job.kind !== 'ring'
    axleKey.at(axle.x - axle.r, axle.y - axle.r, axle.r * 2, axle.r * 2)
    axleKey.on(live && work.cog !== null)
    axleKey.name(NAME.axle(cogOn()))
    nestKeys.forEach((key, i) => {
      const at = job.kind === 'nests' ? job.nests[i] : undefined
      key.node.hidden = ended || at === undefined
      if (at === undefined) return
      const n = nestAt(q.near, at)
      key.at(n.x - q.nest / 2, n.y - q.nest / 2, q.nest, q.nest)
      key.on(live)
      key.pressed(work.at === at)
      key.name(work.at === at ? NAME.home : NAME.nest(at))
    })
  }
  function refresh(): void {
    placeKeys()
    draw()
    shop.people([])
  }

  // ── moves ──
  function made(said: string): void {
    refresh()
    shop.changed()
    shop.say(said)
    stage.wake()
  }
  /** The hand, or the flag, to a mark. */
  function point(at: number): void {
    if (at === work.at) return
    work = { ...work, at }
    shop.play('tick')
    if (shop.calm) seen = at
    const job = now()
    const c = cogOn()
    const hand = NAME.hand(at)
    made(
      job.kind === 'meet'
        ? NAME.flag(at)
        : c && at !== START
          ? `${hand} ${rule({ start: at, cog: c })}.`
          : hand,
    )
  }
  function turn(by: number): void {
    if (!shop.live() || ended) return
    point(onFace((work.at || FACE) + by))
  }
  function putOn(i: number | null): void {
    const job = now()
    if (!shop.live() || ended || job.kind !== 'ring') return
    if (work.cog === i) {
      refresh()
      return
    }
    work = { ...work, cog: i }
    land = shop.calm ? 1 : 0
    shop.play(i === null ? 'back' : 'clack')
    const c = cogOn()
    made(
      c ? (work.at === START ? `${label(c)}.` : `${rule({ start: work.at, cog: c })}.`) : NAME.off,
    )
  }
  /** The owl to a nest, or home where it is in that one already. */
  function settle(at: number): void {
    if (!shop.live() || ended) return
    const home = at === NOWHERE || at === work.at
    if (home && work.at === NOWHERE) {
      refresh()
      return
    }
    work = { at: home ? NOWHERE : at, cog: null }
    land = shop.calm ? 1 : 0
    shop.play(home ? 'flap' : 'hop')
    made(home ? NAME.perch : NAME.owl(at))
  }

  // ── a finger ──
  const inside = (r: { x: number; y: number; w: number; h: number }, a: Point): boolean =>
    a.x > r.x && a.x < r.x + r.w && a.y > r.y && a.y < r.y + r.h
  const onAxle = (a: Point, by: number): boolean => {
    const { x, y, r } = p().near.axle
    return Math.hypot(a.x - x, a.y - y) < r * by
  }
  function nestUnder(a: Point): number | null {
    const job = now()
    if (job.kind !== 'nests') return null
    const q = p()
    const far = (at: number): number => {
      const n = nestAt(q.near, at)
      return Math.hypot(a.x - n.x, a.y - n.y + q.nest * 0.12)
    }
    const best = job.nests.toSorted((m, n) => far(m) - far(n))[0]
    return best !== undefined && far(best) < q.nest * 0.8 ? best : null
  }
  const finger: Finger = {
    down(a) {
      held = null
      if (!shop.live() || !round || ended) return
      const q = p()
      if (round.kind === 'nests') {
        const over = nestUnder(a)
        if (work.at === NOWHERE ? inside(q.rack, a) : over === work.at)
          held = { what: 'owl', at: a, moved: false }
        return
      }
      if (round.kind === 'ring') {
        const i = q.slots.findIndex((s, i) => inside(s, a) && i !== work.cog)
        if (i >= 0) {
          held = { what: 'cog', i, at: a, moved: false }
          return
        }
        if (onAxle(a, 1.15)) {
          if (work.cog !== null) held = { what: 'axle', i: work.cog, at: a, moved: false }
          return
        }
      }
      const what = round.kind === 'meet' ? 'flag' : 'hand'
      const mark = markAt(q.near, a)
      if (mark !== null) {
        held = { what, at: a, moved: false }
        point(mark)
      } else if (what === 'flag' && work.at === NOWHERE && inside(q.rack, a))
        held = { what, at: a, moved: false }
    },
    move(a) {
      if (!held) return
      if (!held.moved) {
        held.moved = true
        if (held.what !== 'hand') shop.play('lift')
        shop.begun()
      }
      held.at = a
      stale = true
      // Once it is being turned, it follows the finger wherever that goes.
      if (held.what === 'hand') point(angle(p().near, a))
      if (held.what === 'flag') {
        const mark = markAt(p().near, a, FACE_SPOT.drag)
        if (mark !== null) point(mark)
      }
    },
    up(a, far) {
      const h = held
      held = null
      if (!shop.live() || !round || ended) return
      if (h?.what === 'cog') {
        // Anywhere about the clock will do.
        const { near: c } = p()
        const there = Math.hypot(a.x - c.x, a.y - c.y) < c.r * 1.05 || onAxle(a, 2)
        if (!h.moved || !far || there) putOn(h.i)
        else {
          shop.play('back')
          refresh()
        }
      } else if (h?.what === 'axle') {
        if (!h.moved || !far || !onAxle(a, 2)) putOn(null)
        else refresh()
      } else if (round.kind === 'nests') {
        const over = nestUnder(a)
        if (h?.moved && far) {
          // Let go off the nests, it goes home. In its own nest it stays.
          if (over === null || over !== work.at) settle(over ?? NOWHERE)
          else refresh()
        } else if (over !== null && !far) settle(over)
        else if (h) shop.play('coo')
      } else refresh()
    },
    cancel() {
      if (!held) return
      held = null
      if (round && !ended) refresh()
    },
  }

  return {
    begin(next, was) {
      round = next
      work = read(was, next)
      held = null
      ended = false
      seen = work.at
      land = 1
      show = still(
        next.kind === 'meet'
          ? next.bells.map((b) => b.start + 2 * b.cog.n)
          : [next.kind === 'nests' ? next.start + 2 * next.cog.n : START],
      )
      if (next.kind === 'nests') show.marks[0] = [0, 1, 2].map((i) => next.start + i * next.cog.n)
      if (next.kind === 'meet')
        show.marks = next.bells.map((b) => [0, 1, 2].map((i) => b.start + i * b.cog.n))
    },
    opening: () => (round && round.kind !== 'ring' ? OPENINGS[round.kind] : OPENING),
    foot: () => (round ? footOf(round) : REAL.foot),
    told: () => (round ? NAME.job(round) : ''),
    work: () => work,
    ready: () =>
      now().kind === 'ring' ? work.at !== START && work.cog !== null : work.at !== NOWHERE,
    submit(): Judged {
      const job = now()
      held = null
      ended = true
      seen = work.at
      show = still(job.kind === 'ring' ? [work.at] : show.hands)
      if (job.kind !== 'ring') {
        const bells = job.kind === 'meet' ? job.bells : [job]
        show.marks = bells.map((b) => [0, 1, 2].map((i) => b.start + i * b.cog.n))
      }
      placeKeys()
      return result(
        job,
        { at: work.at, cog: cogOn() },
        show,
        () => {
          stale = true
        },
        shop.play,
      )
    },
    finger,
    layout() {
      held = null
      refresh()
    },
    frame(dt, t) {
      if (!round) return false
      clock = t
      let going = false
      if (!ended && round.kind === 'ring' && seen !== work.at) {
        // The short way round.
        const by = ((((work.at - seen) % FACE) + FACE * 1.5) % FACE) - FACE / 2
        const to = near(0, by, dt, 22)
        seen = Math.abs(by - to) < 0.04 ? work.at : seen + to
        going = true
      }
      if (land < 0.35) {
        land += dt
        going = true
      }
      // The owl breathes out while it sleeps.
      const sleeps = ended && round.kind === 'nests' && !shop.calm && show.shaken === 0
      // And while nobody has moved it, it shifts from foot to foot on its branch.
      const waits =
        !ended &&
        round.kind === 'nests' &&
        !shop.calm &&
        !held &&
        work.at === NOWHERE &&
        shop.live()
      if (going || stale || sleeps || waits) draw()
      return going || sleeps || waits
    },
    hint() {
      if (!round || held) return null
      const q = p().near
      if (round.kind === 'ring') {
        const to = (at: number): Point => {
          const a = (at / FACE) * Math.PI * 2
          const out = q.r * OUT.grip
          return { x: q.x + Math.sin(a) * out, y: q.y - Math.cos(a) * out }
        }
        return [to(START), to(round.start)]
      }
      return null
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const CLOCK: Kind<Job> = {
  name: 'Clock Tower',
  keeper: ['elsie', 'Elsie'],
  cast: CAST,
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  story: { ...REAL, panels: REAL.panels.map((p, i) => ({ ...p, art: PICTURES[i] ?? '' })) },
  place,
  room,
  make,
}
