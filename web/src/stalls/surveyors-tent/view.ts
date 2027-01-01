// Surveyor's Tent up close (specs/stalls/w04-surveyors-tent.md): strings that are pointed by a compass, and what is dug up where they
// cross. What a result shows is in show.ts.
import { CAST } from '../../places/compass-point/cast.js'
import { near, type Finger, type Point } from '../../town-games/stage.ts'
import type { Judged, Kind, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { sheet, type Row, type Sheet } from './sheet.ts'
import { crossings, GRIP, reach, toEdge } from './field.ts'
import { makeRests, read, type Held, type Way } from './hold.ts'
import { makeKeys } from './keys.ts'
import { along, apart, bearing, OUT, type Spot } from './lay.ts'
import { art } from './lessons.ts'
import { fit, place, plan, type Plan } from './plan.ts'
import { PICTURES } from './real.ts'
import { room } from './room.ts'
import {
  fresh,
  judge,
  pulls,
  ROUNDS,
  settled,
  STEP,
  turned,
  writes,
  type Find,
  type Work,
} from './rounds.ts'
import { makeScene, type Now } from './scene.ts'
import { makeShow, type Showing } from './show.ts'
import {
  BOTH,
  CHANGE,
  DIG,
  footOf,
  LESSONS,
  lineOf,
  NAME,
  OPENING,
  OPENINGS,
  REAL,
  THERE,
} from './words.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const within = (r: Rect, a: Point, by = 0): boolean =>
  a.x > r.x - by && a.x < r.x + r.w + by && a.y > r.y - by && a.y < r.y + r.h + by
/** FR-04: how far beside a thing a finger may come down. */
const NEAR_BY = 16
/** The short way round from one direction to another. */
const between = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180

function make(shop: Shop): ShopGame<Find> {
  const { stage } = shop
  const scene = makeScene(shop)
  const showG = stage.group()

  let find: Find | null = null
  let work: Work = { at: [], wrote: [] }
  let active = 0
  let held: Held | null = null
  let q: Plan | null = null
  let page: Sheet | null = null
  /** Where each string is drawn, on its way to where it is, and how far out its handle is. */
  let seen: Way[] = []
  let show: Showing | null = null
  let missed: Work | null = null
  let stale = false
  let clock = 0
  /** How long the rooster has still to crow, from 1 to 0. */
  let crow = 0
  let called = 0

  const now = (): Find => {
    if (!find) throw new Error('no round')
    return find
  }
  const p = (): Plan => (q ??= plan(shop.at(), now()))
  const cardOf = (): Sheet => (page ??= sheet(p().card, now(), p().tall, p().small))
  const live = (): boolean => shop.live() && find !== null && show === null
  const step = (): number => STEP[now().level]
  const markAt = (i: number): Spot => p().marks[i] ?? { x: 0, y: 0 }
  const rests = makeRests()
  const spots = () => crossings(p(), work.at)
  const rested = () => rests(p(), now(), work.at)
  const settleAll = (): void => {
    seen = rested().map((s) => ({ ...s }))
  }

  const moment = (): Now => ({
    find: now(),
    plan: p(),
    card: cardOf(),
    work,
    active,
    held,
    seen,
    clock,
    crow,
    called,
  })
  function draw(): void {
    stale = false
    if (!find) return
    if (show) {
      show.draw()
      scene.clear()
      return
    }
    scene.draw(moment())
  }

  // ── moves ──
  function look(i: number): void {
    if (active === i) return
    active = i
    shop.play('tick')
    stale = true
  }
  /** A move that is over: it is kept, and said. */
  function done(i: number): void {
    refresh()
    shop.changed()
    const f = now()
    const [a, b] = [work.at[i], work.wrote[i]]
    const kind = f.marks[i]?.kind ?? 'oak'
    shop.say(
      typeof a === 'number'
        ? NAME.points(kind, a, reach(p(), i, a).barn) + NAME.cross(spots().length)
        : typeof b === 'number'
          ? NAME.wrote(kind, b)
          : '',
    )
    stage.wake()
  }
  const withAt = (i: number, deg: number): Work => ({
    ...work,
    at: work.at.map((d, j) => (j === i ? deg : d)),
  })
  const withWrote = (i: number, deg: number): Work => ({
    ...work,
    wrote: work.wrote.map((d, j) => (j === i ? deg : d)),
  })
  function stops(i: number, deg: number): void {
    if (!reach(p(), i, deg).barn) return
    if (crow <= 0) shop.play('cluck')
    crow = shop.calm ? 0 : 1
  }
  /** A string to one of its places. */
  function point(i: number, deg: number): void {
    if (!live() || !pulls(now(), i)) return
    const to = settled(deg, step())
    active = i
    const was = work.at[i]
    work = withAt(i, to)
    if (was !== to) {
      shop.play('clack')
      stops(i, to)
    }
    if (shop.calm) settleAll()
    done(i)
  }
  function write(i: number, deg: number): void {
    if (!live() || !writes(now(), i)) return
    active = i
    work = withWrote(i, turned(deg))
    shop.play('tick')
    done(i)
  }

  const keys = makeKeys(stage, {
    turn(i, way) {
      if (pulls(now(), i)) point(i, (work.at[i] ?? 0) + way * step())
      else write(i, (work.wrote[i] ?? 0) + way * step())
    },
    look(i) {
      if (!live()) return
      look(i)
      refresh()
    },
  })
  const placeKeys = (): void => {
    keys({ find: now(), plan: p(), rows: cardOf().rows, active, live: live() })
  }
  function refresh(): void {
    if (!find) return
    placeKeys()
    draw()
    shop.people([])
  }

  // ── a finger ──
  const angle = (i: number, a: Point): number => bearing(markAt(i), a)
  const onRow = (a: Point): Row | undefined => cardOf().rows.find((r) => within(r.box, a))
  function take(i: number, a: Point, by: number, dialed: boolean): void {
    const s = seen[i]
    held = {
      what: 'string',
      i,
      by,
      start: a,
      was: work,
      dialed,
      at: a,
      moved: false,
      deg: s?.deg ?? 0,
      far: s?.out ?? 0,
    }
    look(i)
  }
  /** What of a string a finger is on or near: its handle first, and then any part of it. */
  function stringAt(a: Point): number | null {
    const f = now()
    const mine = f.marks.map((_, i) => i).filter((i) => pulls(f, i))
    const handles = mine
      .map((i) => ({ i, d: apart(along(markAt(i), seen[i]?.deg ?? 0, seen[i]?.out ?? 0), a) }))
      .sort((x, y) => x.d - y.d)[0]
    if (handles && handles.d < GRIP + NEAR_BY) return handles.i
    const lines = mine
      .map((i) => {
        const d = apart(markAt(i), a)
        const off =
          Math.abs(Math.sin((between(seen[i]?.deg ?? 0, angle(i, a)) * Math.PI) / 180)) * d
        const ahead = Math.abs(between(seen[i]?.deg ?? 0, angle(i, a))) < 90
        return { i, d: ahead && d < (seen[i]?.reach ?? 0) + NEAR_BY ? off : Infinity }
      })
      .sort((x, y) => x.d - y.d)[0]
    return lines && lines.d < NEAR_BY ? lines.i : null
  }
  const finger: Finger = {
    atOnce: true,
    down(a) {
      held = null
      if (!live()) return
      const f = now()
      const row = onRow(a)
      if (row) {
        const { mark: i, less, more, num } = row
        if (row.what === 'write' && less && more && num) {
          if (within(less, a, 2) || within(more, a, 2)) {
            held = { what: 'key', way: within(less, a, 2) ? -1 : 1, i, since: 0, ran: false }
            stage.wake()
            return
          }
          if (within(num, a)) {
            held = { what: 'wheel', i, from: work.wrote[i] ?? 0, start: a, was: work, by: 0 }
            look(i)
            draw()
            return
          }
        }
        if (row.what !== 'given' && row.what !== 'shut') held = { what: 'mark', i }
        return
      }
      const plate = f.marks.findIndex((_, i) => apart(markAt(i), a) < p().mark + 4)
      const near1 = stringAt(a)
      const overHandle =
        near1 !== null &&
        apart(along(markAt(near1), seen[near1]?.deg ?? 0, seen[near1]?.out ?? 0), a) < GRIP + 4
      if (plate >= 0 && !overHandle) {
        held = { what: 'mark', i: plate }
        return
      }
      const inside = apart(markAt(active), a) < p().r + OUT + 4
      if (near1 !== null && (overHandle || !inside || near1 === active)) {
        take(near1, a, between(angle(near1, a), seen[near1]?.deg ?? 0), false)
        draw()
        return
      }
      if (inside && pulls(f, active)) {
        take(active, a, 0, true)
        draw()
      }
    },
    move(a) {
      const h = held
      if (!h) return
      if (h.what === 'wheel') {
        // Up or to the right is more. What is between two shows as the wheel rolling.
        const by = (h.start.y - a.y + (a.x - h.start.x)) / 15
        const whole = Math.round(by)
        h.by = (whole - by) * 8
        const to = turned(h.from + whole * step())
        if (Math.abs(by) > 0.4 && to !== (work.wrote[h.i] ?? -1)) {
          work = withWrote(h.i, to)
          shop.play('tick')
          shop.begun()
        }
        stale = true
        return
      }
      if (h.what !== 'string') return
      const far = apart(a, h.start)
      if (!h.moved && h.dialed && far < 9) return
      if (!h.moved && apart(markAt(h.i), a) < 8) return
      if (!h.moved) {
        h.moved = true
        shop.play('lift')
        shop.begun()
      }
      h.at = a
      // Right over the landmark every direction is the same.
      if (apart(markAt(h.i), a) > 14) {
        const before = settled(h.deg, step())
        h.deg = turned(angle(h.i, a) + h.by)
        h.far = apart(markAt(h.i), a)
        const after = settled(h.deg, step())
        if (before !== after || work.at[h.i] === null) {
          work = withAt(h.i, after)
          shop.play('tick')
          stops(h.i, after)
        }
      }
      follow(h)
      stale = true
    },
    up(a, far) {
      const h = held
      held = null
      if (!h || !live()) return
      if (h.what === 'mark') {
        look(h.i)
        refresh()
      } else if (h.what === 'key') {
        if (!h.ran) write(h.i, (work.wrote[h.i] ?? 0) + h.way * step())
      } else if (h.what === 'wheel') {
        if (work !== h.was) done(h.i)
        else refresh()
      } else if (!h.moved || (!far && !h.dialed && work.at[h.i] === h.was.at[h.i])) {
        // A tap on the compass points the string there. On the string it only brings the compass.
        if (h.dialed) point(h.i, angle(h.i, a))
        else {
          work = h.was
          refresh()
        }
      } else {
        shop.play('clack')
        if (shop.calm) settleAll()
        done(h.i)
      }
    },
    cancel() {
      const h = held
      held = null
      if (!h || !find || show) return
      if ('was' in h) work = h.was
      settleAll()
      refresh()
    },
  }
  /** What is held is where the finger is, at once. */
  function follow(h: Extract<Held, { what: 'string' }>): void {
    const s = seen[h.i]
    if (!s) return
    const { field, mark } = p()
    const { far } = reach(p(), h.i, h.deg)
    s.deg = h.deg
    s.reach = far
    s.out = clamp(
      h.far,
      mark + GRIP + 2,
      Math.max(mark + GRIP + 2, Math.min(far - 4, toEdge(markAt(h.i), h.deg, field, GRIP + 5))),
    )
  }

  return {
    begin(next, was) {
      find = next
      q = null
      page = null
      work = read(was, next) ?? fresh(next)
      held = null
      show = null
      crow = 0
      called = 0
      showG.replaceChildren()
      active = Math.max(
        0,
        next.marks.findIndex((_, i) => pulls(next, i) || writes(next, i)),
      )
      seen = []
    },
    opening: () => OPENINGS[now().job],
    foot: () => (find ? footOf(find) : REAL.foot),
    told: () => (find ? NAME.job(find) : ''),
    work: () => work,
    ready() {
      const f = now()
      if (f.marks.some((_, i) => writes(f, i) && work.wrote[i] === null)) return false
      // SV-07: once every string is pulled, or as soon as two of them cross.
      return f.marks.every((_, i) => !pulls(f, i) || work.at[i] !== null) || spots().length > 0
    },
    called: () => ({
      submit: find?.job === 'write' ? THERE : !find || find.job === 'dig' ? DIG : BOTH,
    }),
    again: () => missed,
    submit(): Judged {
      const f = now()
      held = null
      const v = judge(f, work)
      missed = v.right ? null : work
      settleAll()
      show = makeShow({
        shop,
        layer: showG,
        find: f,
        work,
        verdict: v,
        plan: p,
        ground: () => scene.ground(moment()),
        changed: () => {
          stale = true
        },
      })
      placeKeys()
      draw()
      return {
        right: v.right,
        line: lineOf(f, v),
        steps: show.steps,
        told: f.job === 'write' ? '' : NAME.dug(v.found.some(Boolean)),
        ...(v.right ? {} : { again: CHANGE }),
      }
    },
    finger,
    layout() {
      if (!find) return
      finger.cancel?.()
      q = null
      page = null
      if (!show) settleAll()
      refresh()
    },
    frame(dt, t) {
      if (!find) return false
      clock = t
      if (show) {
        const more = show.moving(t)
        if (stale || more) draw()
        return more
      }
      called += dt
      let going = false
      const h = held
      if (h?.what === 'key') {
        // Held down, it goes on.
        h.since += dt
        going = true
        if (h.since > 0.42) {
          h.since -= 0.085
          h.ran = true
          const was = work.wrote[h.i] ?? 0
          write(h.i, was + h.way * step())
        }
      }
      seen.forEach((s, i) => {
        if (!pulls(now(), i) || (h?.what === 'string' && h.i === i && h.moved)) return
        const to = rested()[i] ?? s
        const by = between(s.deg, to.deg)
        const [deg, out, far] = [
          near(0, by, dt, 20),
          near(s.out, to.out, dt, 16),
          near(s.reach, to.reach, dt, 14),
        ]
        if (Math.abs(by) < 0.05 && Math.abs(out - to.out) < 0.3 && Math.abs(far - to.reach) < 0.5) {
          s.deg = to.deg
          s.out = to.out
          s.reach = to.reach
          return
        }
        s.deg = turned(s.deg + deg)
        s.out = out
        // It never goes through the barn on its way.
        s.reach = Math.min(far, work.at[i] === null ? far : reach(p(), i, s.deg).far)
        going = true
      })
      if (crow > 0) {
        crow = Math.max(0, crow - dt * 1.3)
        going = true
      }
      const idle = !shop.calm && shop.live()
      if (going || stale || idle) draw()
      return going || idle
    },
    hint() {
      const f = find
      if (!f || held || f.job === 'write') return null
      const s = seen[0]
      const to = f.marks[0]?.to[0]
      if (!s || typeof to !== 'number') return null
      const out = Math.min(p().r + OUT + GRIP + 7, toEdge(markAt(0), to, p().field, GRIP + 5))
      return [along(markAt(0), s.deg, s.out), along(markAt(0), to, out)]
    },
    rest() {
      if (held?.what === 'string' && held.moved) finger.cancel?.()
      held = null
    },
  }
}

export const TENT: Kind<Find> = {
  name: "Surveyor's Tent",
  keeper: ['radhanath', 'Radhanath'],
  cast: CAST,
  opening: OPENING,
  rounds: ROUNDS,
  fit,
  place,
  reads: (f, w) => read(w, f) !== null,
  learn: { lessons: LESSONS, art },
  story: { ...REAL, panels: REAL.panels.map((c, i) => ({ ...c, art: PICTURES[i] ?? '' })) },
  room,
  make,
}
