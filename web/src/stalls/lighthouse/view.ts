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
  part,
  rescue,
  TIMES,
  VISIT,
  VISITS,
  visit,
  VOICE,
  waiting,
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
  const layers = Array.from({ length: 8 }, () => stage.group())
  const [fogG, landG, dialG, sliceG, boatG, lampG, overG, cardG] = layers as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  const made = new WeakMap<Element, string>()
  /** A layer is only drawn again when what it is made from is different. */
  function once(g: Element, from: readonly unknown[], svg: () => string): void {
    const key = from.join()
    if (made.get(g) === key) return
    made.set(g, key)
    g.innerHTML = svg()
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
  function drawFog(): void {
    const [job, t] = [now(), flash?.t ?? 0]
    const miss = flash?.what === 'miss'
    const find = flash?.what === 'find' ? flash : null
    const gone = end === null ? 0 : 1 - fogAt(end)
    const bright = end !== null ? flashAt(end) : flash ? flashAt(t) : 0
    once(
      fogG,
      [window, job.id, ...work.looked, seen, flash?.what, t, bright, gone, end !== null],
      () => {
        const g = p()
        const points = job.from + seen
        let s = `<clipPath id="lh-sea"><rect x="${String(g.view.left - 20)}" y="${String(g.sea.y - 14)}" width="${String(g.w + 60)}" height="${String(g.h + 60)}"/></clipPath><g clip-path="url(#lh-sea)">`
        work.looked.forEach((d, i) => {
          const last = miss && i === work.looked.length - 1
          s += cleared(g, d, job.beam, last ? part(t, 0, 0.25) : 1)
        })
        if (find)
          s += cleared(g, find.place, job.beam, part(t, 0, 0.2) - part(t, TIMES.joy, TIMES.home))
        if (end !== null) s += cleared(g, pointsAt(), job.beam, part(end, 0, 0.2))
        if (gone > 0) s += `<g opacity="${gone.toFixed(2)}">${clearSea(g)}</g>`
        else if (find && t < TIMES.hold) s += beamOf(g, find.place, job.beam, bright)
        else
          s += beamOf(g, points, job.beam, find ? 0 : bright, work.looked.includes(onDial(points)))
        return s + '</g>'
      },
    )
  }
  function draw(): void {
    stale = false
    if (!round) return
    const [job, g] = [round, p()]
    drawFog()
    const left = end === null ? 1 : fogAt(end)
    once(
      landG,
      [window, job.id, left > 0],
      () => shore(g) + (left > 0 ? signs(g, g.buoy) : '') + gallery(g),
    )
    const call = job.calls[work.found]
    once(dialG, [window, job.id, left], () =>
      left > 0 ? `<g opacity="${left.toFixed(2)}">${face(g, job.marks, job.from)}</g>` : '',
    )
    once(sliceG, [window, job.id, seen, left, call?.back], () =>
      left > 0
        ? `<g opacity="${left.toFixed(2)}">${slice(g, job.from, seen, call?.back ?? false)}</g>`
        : '',
    )
    const there = flash?.what === 'find' ? work.found - 1 : work.found
    once(boatG, [window, job.id, there, end !== null], () =>
      end === null ? waiting(g, job, there) : '',
    )
    const wave =
      shop.calm || called > 9 || work.turned !== 0 || flash
        ? 0
        : Math.max(0, Math.sin(called * 3.6)) ** 2
    const [points, hand] = [job.from + seen, held !== null]
    once(
      lampG,
      [window, job.id, seen, hand, wave.toFixed(2), left],
      () =>
        (left > 0
          ? `<g opacity="${left.toFixed(2)}">${arm(g, points) + numbers(g, job.from) + knob(g, points, hand, wave)}</g>`
          : '') + lamp(g, points, true),
    )
    const more = again ? ([again.i, again.t] as const) : null
    once(overG, [window, job.id, flash?.what, flash?.i, flash?.t, end, more], () =>
      end !== null
        ? parade(g, job, end, more)
        : flash?.what === 'find'
          ? rescue(g, job, flash.i, flash.t)
          : flash
            ? visit(g, flash.place, flash.i, flash.t)
            : '',
    )
    const pop = flash?.what === 'find' ? part(flash.t, TIMES.call, TIMES.call + 0.3) : 1
    const found = end === null ? work.found : 3
    const why = end === null ? null : [0, 1, 2].map((i) => part(end ?? 0, joyAt(i), joyAt(i) + 0.6))
    once(cardG, [window, job.id, found, pop, why], () =>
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
