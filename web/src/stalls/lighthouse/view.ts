// Lighthouse up close (specs/stalls/w04-lighthouse.md): a lamp that is turned round a dial, and boats that call from the fog. What comes of a
// flash is in show.ts. A flash that finds nobody doesn't end the round (LH-07), so the big button does two things: it flashes, and
// only when the third boat is found does it settle the round.
import { CAST } from '../../places/compass-point/cast.js'
import { near, type Finger, type Point } from '../../town-games/stage.ts'
import type { Judged, Kind, Shop, ShopGame } from '../shop/kind.ts'
import { callCard, whyCard } from './card.ts'
import { arm, face, knob, lamp, numbers, slice } from './dial.ts'
import { art } from './lessons.ts'
import { fit, KNOB, out, place, placeOf, plan, type Plan } from './plan.ts'
import { PICTURES } from './real.ts'
import {
  countsFor,
  finds,
  FULL,
  MOST_LOOKED,
  onDial,
  read,
  ROUNDS,
  START,
  STEP,
  turnTo,
  type Job,
  type Work,
} from './rounds.ts'
import { beamOf, cleared, clearSea, gallery, room, shore, signs } from './sea.ts'
import {
  boatAt,
  flashAt,
  fogAt,
  joyAt,
  PARADE,
  parade,
  party,
  part,
  rescue,
  TIMES,
  VISIT,
  VISITS,
  visit,
  VOICE,
  waiting,
  type Sprite,
} from './show.ts'
import {
  FLASH,
  foundLine,
  footOf,
  LESSONS,
  missLine,
  NAME,
  OPENING,
  openingOf,
  REAL,
  RESULT,
} from './words.ts'

/** FR-04: how far beside the knob a finger may come down. */
const NEAR_BY = 16
interface Held {
  /** From the finger's place on the dial to the knob's. */
  readonly by: number
  readonly was: Work
  moved: boolean
}
/** What comes of a flash, as long as it can be seen. */
interface Flash {
  readonly what: 'find' | 'miss'
  /** Where the lamp pointed, and which boat or which visitor comes up. */
  readonly place: number
  readonly i: number
  t: number
  rang: boolean
}

function make(shop: Shop): ShopGame<Job> {
  const { stage } = shop
  const layer = (): SVGGElement => stage.group()
  /** The fog: the whole window of water under it (§3), what the player has cleared, what is being cleared, and the beam. */
  const fogG = layer()
  const [waterG, lookedG, freshG, beamG] = Array.from({ length: 4 }, () => stage.group(fogG)) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  const landG = layer()
  /** The dial: its face, the turn so far, the arm, the numbers and the knob. Those who wait are between them. */
  const [faceG, sliceG, waitG, armG, numberG, knobG, lampG] = Array.from({ length: 7 }, layer) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  const overG = layer()
  const [partyG, cardG] = [layer(), layer()]
  const made = new WeakMap<Element, string>()
  /** A layer is only drawn again when what it is made from is different. */
  function once(g: Element, from: readonly unknown[], svg: () => string): void {
    const key = from.join()
    if (made.get(g) === key) return
    made.set(g, key)
    g.innerHTML = svg()
  }
  const shown = (g: SVGGElement, k: number): void => {
    g.style.display = k > 0 ? '' : 'none'
    g.style.opacity = k < 1 ? k.toFixed(2) : ''
  }
  /** Everybody in a layer, each in a group of their own. */
  function crowd(parent: SVGGElement, all: readonly Sprite[]): void {
    while (parent.children.length < all.length) stage.group(parent)
    for (const [i, g] of [...(parent.children as unknown as Iterable<SVGGElement>)].entries()) {
      const s = all[i]
      if (!s) {
        once(g, [], () => '')
        continue
      }
      once(g, [s.key], s.svg)
      shown(g, s.shows ?? 1)
      g.setAttribute(
        'transform',
        `translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})${s.turn ? ` rotate(${s.turn.toFixed(1)})` : ''} scale(${s.k.toFixed(3)})`,
      )
    }
  }

  let round: Job | null = null
  let work: Work = START
  let q: Plan | null = null
  let held: Held | null = null
  let flash: Flash | null = null
  /** How far round the lamp is drawn, on its way to where it is. */
  let seen = 0
  /** LH-26: what came of the last flash, as long as it stands there. */
  let talk: string | null = null
  /** Seconds into the result, once there is one. */
  let end: number | null = null
  /** A boat at the pier that does it again, because somebody asked. */
  let again: { readonly i: number; t: number } | null = null
  /** Seconds that the knob has been asking to be taken. */
  let called = 0
  let stale = false
  /** Goes up with each window, so that everything is drawn again. */
  let window = 0

  const now = (): Job => {
    if (!round) throw new Error('no round')
    return round
  }
  const p = (): Plan => (q ??= plan(shop.at(), now().from))
  const live = (): boolean => shop.live() && round !== null && end === null
  const pointsAt = (): number => onDial(now().from + work.turned)

  // ── drawing ──
  function drawFog(g: Plan, job: Job, left: number): void {
    const [miss, find] = [flash?.what === 'miss', flash?.what === 'find' ? flash : null]
    const t = end ?? flash?.t ?? 0
    once(
      landG,
      [window, job.id, left > 0],
      () => shore(g) + (left > 0 ? signs(g, g.buoy) : '') + gallery(g),
    )
    if (left < 1) once(waterG, [window], () => clearSea(g))
    shown(waterG, 1 - left)
    // The last one looked at is still clearing.
    const old = miss ? work.looked.slice(0, -1) : work.looked
    once(lookedG, [window, job.id, ...old], () => old.map((d) => cleared(g, d, job.beam)).join(''))
    const fresh =
      end !== null ? pointsAt() : (find?.place ?? (miss ? work.looked.at(-1) : undefined))
    if (fresh !== undefined)
      once(freshG, [window, job.id, fresh], () => cleared(g, fresh, job.beam))
    shown(
      freshG,
      fresh === undefined
        ? 0
        : find
          ? part(t, 0, 0.2) - part(t, TIMES.joy, TIMES.home)
          : part(t, 0, 0.2),
    )
    const lit = end !== null || flash ? flashAt(t) : 0
    const still = find && t < TIMES.hold ? find.place : null
    const at = still ?? job.from + seen
    const clear = work.looked.includes(onDial(Math.round(at)))
    const bright = find && still === null ? 0 : Math.round(lit * 12) / 12
    once(beamG, [window, job.id, at, bright, clear], () => beamOf(g, at, job.beam, bright, clear))
    shown(beamG, left)
  }
  function draw(): void {
    stale = false
    if (!round) return
    const [job, g] = [round, p()]
    const left = end === null ? 1 : fogAt(end)
    drawFog(g, job, left)
    const key = [window, job.id]
    const call = job.calls[work.found]
    const points = job.from + seen
    once(faceG, key, () => face(g, job.marks, job.from))
    once(sliceG, [...key, seen, call?.back], () => slice(g, job.from, seen, call?.back ?? false))
    once(armG, [...key, seen], () => arm(g, points))
    once(numberG, key, () => numbers(g, job.from))
    const wave =
      shop.calm || called > 9 || work.turned !== 0 || flash
        ? 0
        : Math.max(0, Math.sin(called * 3.6)) ** 2
    once(knobG, [...key, seen, held !== null, wave.toFixed(2)], () =>
      knob(g, points, held !== null, wave),
    )
    for (const it of [faceG, sliceG, armG, numberG, knobG]) shown(it, left)
    once(lampG, [...key, seen], () => lamp(g, points, true))
    const find = flash?.what === 'find' ? flash : null
    crowd(waitG, end === null ? waiting(g, job, work.found - (find ? 1 : 0)) : [])
    crowd(
      overG,
      end !== null
        ? parade(g, job, end, again && [again.i, again.t])
        : find
          ? rescue(g, job, find.i, find.t)
          : flash
            ? visit(g, flash.place, flash.i, flash.t)
            : [],
    )
    const fall = end === null ? 0 : Math.round(end * 25) / 25
    once(partyG, [window, fall], () => (fall ? party(g, fall) : ''))
    const pop = find ? part(find.t, TIMES.call, TIMES.call + 0.3) : 1
    const found = end === null ? work.found : 3
    const why =
      end === null
        ? null
        : [0, 1, 2].map((i) => Math.round(part(end ?? 0, joyAt(i), joyAt(i) + 0.6) * 16) / 16)
    once(cardG, [...key, found, pop, why?.[0] ? why : 0], () =>
      why?.[0] ? whyCard(g, job, why) : callCard(g, job, found, end === null ? pop : 0),
    )
  }

  // ── moves ──
  /** LH-03: the lamp to so many degrees from where the turn starts. */
  function set(turned: number): boolean {
    if (turned === work.turned) return false
    // Past the top the slice begins again.
    if (Math.abs(turned - work.turned) > FULL / 2 || shop.calm) seen = turned
    work = { ...work, turned }
    called = 10
    if (turned % 10 === 0) shop.play('tick')
    // A find has been told, and the next boat is looked for.
    if (talk !== null && !work.looked.length) talk = null
    return true
  }
  function done(): void {
    refresh()
    shop.changed()
    shop.say(NAME.turned(work.turned))
    stage.wake()
  }
  function turn(by: number): void {
    if (!live()) return
    flash = flash?.what === 'find' && flash.t < TIMES.joy ? flash : null
    if (set(turnTo(now(), work.turned, pointsAt() + by))) done()
  }
  function letGo(): void {
    const was = held
    held = null
    if (was) set(was.was.turned)
  }

  // ── keys (LH-25) ──
  const keys = [STEP, 30, -STEP, -30].map((by) => ({
    by,
    key: stage.key((by > 0 ? NAME.on : NAME.back)(Math.abs(by)), () => {
      turn(by)
    }),
  }))
  function placeKeys(): void {
    const g = p()
    for (const { by, key } of keys) {
      key.node.hidden = end !== null
      key.on(live())
      const at = out(g, Math.abs(by) > STEP ? g.ring : g.ring * 0.55, pointsAt() + by)
      key.at(at.x - 24, at.y - 24, 48, 48)
    }
  }
  function refresh(): void {
    placeKeys()
    draw()
  }

  // ── the finger ──
  const onSea = (a: Point): boolean => {
    const { sea, card, shape, stand } = p()
    const within = a.y > sea.y && a.y < sea.y + sea.h + 4
    return within && (shape !== 'wide' || (a.x > stand.x && a.x < card.x - 2))
  }
  const finger: Finger = {
    atOnce: true, // FR-04
    down(a) {
      held = null
      if (!live()) return
      const g = p()
      // The lamp is where it is, however far it has swung back.
      const k = out(g, g.ring, pointsAt())
      const on = Math.hypot(a.x - k.x, a.y - k.y) < KNOB + NEAR_BY
      if (!on && (!onSea(a) || Math.hypot(a.x - g.x, a.y - g.y) < 14)) return
      if (flash?.what === 'miss') flash = null
      held = { by: on ? pointsAt() - placeOf(g, a) : 0, was: work, moved: false }
      shop.play('lift')
      shop.begun()
      stale = true
      if (!on) follow(a)
    },
    move: (a) => {
      follow(a)
    },
    up(a) {
      follow(a)
      const was = held
      held = null
      if (!was || !live()) return
      stale = true
      if (was.was.turned !== work.turned) done()
      else refresh()
    },
    cancel() {
      if (!held) return
      letGo()
      if (round && end === null) refresh()
    },
  }
  function follow(a: Point): void {
    if (!held || !live()) return
    held.moved = true
    if (set(turnTo(now(), work.turned, placeOf(p(), a) + held.by))) stale = true
  }

  /** LH-07, LH-08: a flash that leaves the round going. */
  function shine(): boolean {
    const job = now()
    const call = job.calls[work.found]
    if (!call) return false
    const place = pointsAt()
    const hit = finds(job, call, work.turned)
    if (hit && work.found === 2) return false
    shop.play('snap')
    if (hit) {
      flash = { what: 'find', place, i: work.found, t: 0, rang: false }
      talk = foundLine(call.who)
      work = { ...work, found: work.found + 1, turned: 0, looked: [] }
    } else {
      flash = { what: 'miss', place, i: work.missed % VISITS.length, t: 0, rang: false }
      talk = missLine(job, call, work.turned)
      work = {
        ...work,
        looked: [...work.looked, place].slice(-MOST_LOOKED),
        missed: work.missed + 1,
      }
    }
    if (shop.calm) {
      ring(flash)
      flash = null
      seen = work.turned
    }
    refresh()
    const said = talk
    shop.changed()
    shop.say(NAME.line(hit ? `${said} ${NAME.call(job, work)}` : said))
    stage.wake()
    return true
  }
  const voice = (i: number): void => {
    const who = now().calls[i]?.who
    if (who) shop.play(VOICE[who], who === 'duck' ? 1 : undefined)
  }
  function ring(f: Flash): void {
    f.rang = true
    if (f.what === 'find') voice(f.i)
    else shop.play(VISITS[f.i] ?? 'gull')
  }

  return {
    begin(next, was) {
      round = next
      work = read(was, next) ?? START
      seen = work.turned
      q = null
      held = null
      flash = again = null
      talk = null
      end = null
      called = 0
      shop.people([])
    },
    opening: () => talk ?? openingOf(now()),
    foot: () => footOf(now()),
    told: () => (round && talk === null ? NAME.job(round) + NAME.call(round, work) : ''),
    work: () => work,
    // LH-06: turned away from the start, and not to where the last flash was.
    ready: () => round !== null && work.turned !== 0 && work.looked.at(-1) !== pointsAt(),
    called: () => ({ submit: FLASH }),
    pressed: shine,
    submit(): Judged {
      const job = now()
      held = null
      flash = null
      talk = null
      end = 0
      placeKeys()
      draw()
      return {
        right: true,
        counts: countsFor(work),
        line: RESULT.right,
        told: NAME.end(job),
        steps: [
          {
            at: 0,
            for: PARADE,
            show(t) {
              end = t * PARADE
              draw()
            },
            sound() {
              shop.play('snap')
            },
          },
          {
            at: TIMES.up,
            sound() {
              voice(2)
            },
          },
          {
            at: TIMES.joy + 0.1,
            sound() {
              shop.play('stream')
            },
          },
          ...[0, 1, 2].map((i) => ({
            at: joyAt(i),
            sound() {
              if (i === 2) shop.play('star')
              voice(i)
            },
          })),
        ],
      }
    },
    finger,
    asks(a) {
      const i = round && boatAt(p(), round, a)
      if (i === null) return
      voice(i)
      if (shop.calm) return
      again = { i, t: 0 }
      stage.wake()
    },
    layout() {
      // Nothing lies any more where a finger took hold of it.
      letGo()
      q = null
      window++
      if (round) refresh()
    },
    frame(dt) {
      if (!round) return false
      let going = false
      if (flash) {
        flash.t += dt
        if (!flash.rang && flash.t >= TIMES.up) ring(flash)
        if (flash.t >= (flash.what === 'find' ? TIMES.home : VISIT)) flash = null
        going = true
      }
      // After a find the lamp stands for a moment, and then swings back.
      const still = flash?.what === 'find' && flash.t < TIMES.hold && !held
      if (seen !== work.turned && !still) {
        seen = near(seen, work.turned, dt, held || !flash ? 26 : 9)
        if (Math.abs(seen - work.turned) < 0.2) seen = work.turned
        going = true
      }
      if (again) {
        again.t += dt / 0.8
        if (again.t >= 1) again = null
        going = true
      }
      if (live() && !shop.calm && called <= 9 && work.turned === 0) {
        called += dt
        going = true
      }
      if (going || stale) draw()
      return going
    },
    hint() {
      if (!round || held || end !== null || round.level !== 1 || work.found > 0) return null
      const g = p()
      return [out(g, g.ring, 0), out(g, g.ring, 90)]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const LIGHTHOUSE: Kind<Job> = {
  name: 'Lighthouse',
  keeper: ['hasan', 'Hasan'],
  cast: CAST,
  fit,
  place,
  opening: OPENING,
  firstTry: true,
  reads: (job, work) => read(work, job) !== null,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  story: {
    ...REAL,
    panels: REAL.panels.map((it, i) => ({ ...it, art: PICTURES[i] ?? '' })),
  },
  room: (at) => room(at.view),
  make,
}
