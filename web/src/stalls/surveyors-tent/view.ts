// Surveyor's Tent up close (specs/stalls/w04-surveyors-tent.md): strings that are pointed by a compass, and what is dug up where they
// cross. What a result shows is in show.ts.
import { CAST } from '../../places/compass-point/cast.js'
import { near, type Finger, type Key, type Point } from '../../town-games/stage.ts'
import type { Judged, Kind, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { list, sheet, type Row, type Sheet } from './card.ts'
import { dial, marks as ring, sweep } from './compass.ts'
import { peek, sit } from './dog.ts'
import {
  crossings,
  flag,
  FLAG,
  flagAt,
  glow,
  grass,
  reach,
  slack,
  string,
  toEdge,
} from './field.ts'
import { barn, chest } from './finds.ts'
import { landmark } from './landmarks.ts'
import { along, apart, bearing, OUT, type Spot } from './lay.ts'
import { art } from './lessons.ts'
import { mole } from './mole.ts'
import { at, name, STRING } from './pen.ts'
import { fit, place, plan, type Plan } from './plan.ts'
import { PICTURES } from './real.ts'
import { room } from './room.ts'
import {
  fresh,
  judge,
  pulls,
  ROUNDS,
  seenChest,
  settled,
  STEP,
  turned,
  writes,
  type Find,
  type Work,
} from './rounds.ts'
import { makeShow, type Showing } from './show.ts'
import {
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
  WHERE,
} from './words.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const within = (r: Rect, a: Point, by = 0): boolean =>
  a.x > r.x - by && a.x < r.x + r.w + by && a.y > r.y - by && a.y < r.y + r.h + by
/** FR-04: how far beside a thing a finger may come down. */
const NEAR_BY = 16
/** The short way round from one direction to another. */
const between = (a: number, b: number): number => ((((b - a) % 360) + 540) % 360) - 180

/** What was kept, if it is something this round can have (SH-50). */
export function read(was: unknown, f: Find): Work | null {
  if (typeof was !== 'object' || was === null) return null
  const { at: a, wrote: b } = was as Record<string, unknown>
  const step = STEP[f.level]
  const ok = (x: unknown, may: (i: number) => boolean): x is (number | null)[] =>
    Array.isArray(x) &&
    x.length === f.marks.length &&
    x.every(
      (d: unknown, i) =>
        d === null ||
        (may(i) &&
          typeof d === 'number' &&
          Number.isInteger(d) &&
          d >= 0 &&
          d < 360 &&
          d % step === 0),
    )
  return ok(a, (i) => pulls(f, i)) && ok(b, (i) => writes(f, i))
    ? { at: [...a], wrote: [...b] }
    : null
}

type Held =
  | {
      readonly what: 'string'
      readonly i: number
      /** From the finger's direction to the string's: none, where the compass itself was touched. */
      readonly by: number
      readonly start: Point
      readonly was: Work
      /** It came down on the compass: a tap there points the string. */
      readonly dialed: boolean
      at: Point
      moved: boolean
      /** Where it really is, between two places where it can stay. */
      deg: number
      far: number
    }
  | { readonly what: 'key'; readonly way: -1 | 1; readonly i: number; since: number; ran: boolean }
  | {
      readonly what: 'wheel'
      readonly i: number
      readonly from: number
      readonly start: Point
      readonly was: Work
      by: number
    }
  | { readonly what: 'mark'; readonly i: number }

/** A string as it is drawn: which way, how far out its flag is, and how far it runs. */
interface Way {
  deg: number
  out: number
  reach: number
}

function make(shop: Shop): ShopGame<Find> {
  const { stage } = shop
  const playG = stage.group()
  const [groundG, dialG, stringG, ringG, markG, glowG, flagG, cardG, dogG] = Array.from(
    { length: 9 },
    () => stage.group(playG),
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
  const showG = stage.group()
  const drawn = new WeakMap<Element, string>()
  /** A layer is only drawn again when what it is made from is different. */
  function once(g: Element, from: readonly unknown[], svg: () => string): void {
    const key = from.join('|')
    if (drawn.get(g) === key) return
    drawn.set(g, key)
    g.innerHTML = svg()
  }

  let find: Find | null = null
  let work: Work = { at: [], wrote: [] }
  let active = 0
  let held: Held | null = null
  let q: Plan | null = null
  let page: Sheet | null = null
  /** Where each string is drawn, on its way to where it is, and how far out its flag is. */
  let seen: Way[] = []
  let laidOut: { q: Plan; all: readonly Way[] } | null = null
  let rest: { q: Plan; key: string; all: readonly Way[] } | null = null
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
  /** Every string as it stands: pulled, or laid already to the chest that can be seen. */
  const laid = (i: number): number | null => {
    const f = now()
    if (pulls(f, i)) return work.at[i] ?? null
    const c = seenChest(f)
    return f.marks[i]?.to[c] ?? null
  }
  const spots = () => crossings(p(), work.at)
  /** How every string lies before it is pulled. */
  const loose = (): readonly Way[] => {
    if (laidOut?.q === p()) return laidOut.all
    const taken: Spot[] = []
    const all = now().marks.map((_, i) => {
      const deg = pulls(now(), i) ? slack(p(), i, taken) : 0
      const out = Math.min(p().r + OUT + FLAG + 7, toEdge(markAt(i), deg, p().field, FLAG + 5))
      if (pulls(now(), i)) taken.push(along(markAt(i), deg, out))
      return { deg, out, reach: out }
    })
    laidOut = { q: p(), all }
    return all
  }
  /** Where every string is when nobody holds it. No flag lies over another. */
  function rested(): readonly Way[] {
    const key = [...work.at, p().r].join()
    if (rest?.q === p() && rest.key === key) return rest.all
    const taken: Spot[] = spots().map((s) => s.at)
    const all = now().marks.map((_, i): Way => {
      const d = work.at[i] ?? null
      const way: Way =
        d === null
          ? (loose()[i] ?? { deg: 0, out: 0, reach: 0 })
          : { deg: d, out: flagAt(p(), i, d, taken), reach: reach(p(), i, d).far }
      if (pulls(now(), i)) taken.push(along(markAt(i), way.deg, way.out))
      return way
    })
    rest = { q: p(), key, all }
    return all
  }
  const settleAll = (): void => {
    seen = rested().map((s) => ({ ...s }))
  }

  // ── drawing ──
  function drawGround(): void {
    const f = now()
    const { field, marks, chests, mark, barn: b, mole: hill } = p()
    once(groundG, [f.id, f.level, ...Object.values(field), mark], () => {
      const all = [
        ...marks,
        ...chests,
        ...(b ? [{ x: b.x + b.w / 2, y: b.y + b.h / 2 }] : []),
        { x: hill.x, y: hill.y - 20 },
      ]
      const c = chests[seenChest(f)]
      let s = grass(field, all, 46)
      f.marks.forEach((_, i) => {
        const d = laid(i)
        const to = c ?? null
        if (pulls(f, i) || d === null || !to) return
        const { far, barn: stop } = reach(p(), i, d)
        s += string(markAt(i), d, stop ? far : apart(markAt(i), to), i)
      })
      return s
    })
  }
  /** The chest that is in sight. */
  function drawChest(): string {
    const c = p().chests[seenChest(now())]
    return c
      ? at(c.x, c.y + p().chest * 0.42, chest(0, now().job === 'mixed' ? '2' : ''), p().chest / 30)
      : ''
  }
  function drawCompass(): void {
    const f = now()
    const { r } = p()
    const m = markAt(active)
    const mine = held?.what === 'string' && held.i === active
    const d = laid(active)
    const deg = d === null && !mine ? null : pulls(f, active) ? turned(seen[active]?.deg ?? 0) : d
    const lit =
      mine && pulls(f, active) ? settled(held && 'deg' in held ? held.deg : 0, step()) : null
    once(dialG, [f.id, active, deg?.toFixed(1), r, m.x, m.y], () => dial(m.x, m.y, r, deg))
    once(
      ringG,
      [f.id, active, deg?.toFixed(1), lit, r, m.x, m.y],
      () => sweep(m.x, m.y, r, deg) + ring(m.x, m.y, r, step() === 5 ? 5 : 10, lit),
    )
  }
  function drawStrings(): void {
    const f = now()
    const from = seen.flatMap((s, i) => (pulls(f, i) ? [s.deg.toFixed(2), s.reach.toFixed(1)] : []))
    const { mark, marks, r, barn: b, mole: hill } = p()
    once(stringG, [f.id, mark, marks[0]?.x, marks[0]?.y, ...from], () =>
      f.marks
        .map((_, i) =>
          pulls(f, i) ? string(markAt(i), seen[i]?.deg ?? 0, seen[i]?.reach ?? 0, i) : '',
        )
        .join(''),
    )
    const size = r < 58 ? 11.5 : clamp(r * 0.2, 14, 19)
    once(
      markG,
      [f.id, mark, marks[0]?.x, marks[0]?.y, active, crow.toFixed(2), b?.x, hill.x, hill.shown],
      () =>
        drawChest() +
        (b ? at(b.x, b.y, barn(b.w, b.h, crow)) : '') +
        f.marks
          .map((m, i) =>
            landmark(m.kind, markAt(i).x, markAt(i).y, mark, STRING[i] ?? '', i === active, size),
          )
          .join('') +
        (hill.shown
          ? at(hill.x, hill.y, mole('ask'), r < 60 ? 0.8 : 1) +
            name(hill.x, hill.y - (r < 60 ? 54 : 66), r < 60 ? 12 : 14.5, WHERE)
          : ''),
    )
  }
  function drawLive(): void {
    const f = now()
    const moving = held?.what === 'string'
    const all = moving ? crossings(p(), seenAt()) : spots()
    // Each is only drawn again when something has changed that can be seen.
    const beat = shop.calm ? 0 : Math.round(Math.sin(clock * 4) * 2.4) / 2
    once(glowG, [beat, ...all.flatMap(({ at: a }) => [a.x.toFixed(1), a.y.toFixed(1)])], () =>
      all.map(({ at: a }) => glow(a.x, a.y, beat)).join(''),
    )
    const wave =
      shop.calm || called > 9 || work.at.some((d) => d !== null)
        ? 0
        : Math.round(Math.max(0, Math.sin(called * 3.4)) ** 2 * 8) / 8
    const flags = f.marks.flatMap((_, i) => {
      const s = seen[i]
      if (!pulls(f, i) || !s) return []
      const mine = held?.what === 'string' && held.i === i && held.moved
      const a = along(markAt(i), s.deg, s.out)
      return [{ i, x: a.x, y: a.y, mine, k: mine ? 1.12 : 1 + (i === active ? wave * 0.1 : 0) }]
    })
    once(
      flagG,
      flags.flatMap((o) => [o.x.toFixed(1), o.y.toFixed(1), o.mine, o.k]),
      () => flags.map((o) => at(o.x, o.y, flag(o.i, o.mine), o.k)).join(''),
    )
  }
  /** Where the strings really are while one is being turned: the held one between its places as well. */
  const seenAt = (): (number | null)[] =>
    work.at.map((d, i) => (held?.what === 'string' && held.i === i ? held.deg : d))
  function drawCard(): void {
    const f = now()
    const { card, small, dog } = p()
    const roll = held?.what === 'wheel' ? { mark: held.i, by: clamp(held.by, -7, 7) } : null
    once(
      cardG,
      [f.id, f.level, ...Object.values(card), ...work.wrote, active, roll?.by.toFixed(1)],
      () => list(card, cardOf(), f, small, { work, active, roll }),
    )
    const blink = clock % 4.3 > 4.15
    once(dogG, [dog.x, dog.y, dog.k, dog.over, blink], () =>
      at(dog.x, dog.y, dog.over ? peek('wait', blink) : sit('wait', 0, blink), dog.k),
    )
  }
  function draw(): void {
    stale = false
    if (!find) return
    playG.style.display = show ? 'none' : ''
    if (show) {
      show.draw()
      return
    }
    drawGround()
    drawStrings()
    drawCompass()
    drawLive()
    drawCard()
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

  // ── keys (SH-33) ──
  const turns = [0, 1, 2].map((i) =>
    ([-1, 1] as const).map((way) => ({
      way,
      key: stage.key('', () => {
        const f = now()
        if (pulls(f, i)) point(i, (work.at[i] ?? 0) + way * step())
        else write(i, (work.wrote[i] ?? 0) + way * step())
      }),
    })),
  )
  const looks: Key[] = [0, 1, 2].map((i) =>
    stage.key('', () => {
      if (live()) {
        look(i)
        refresh()
      }
    }),
  )
  function placeKeys(): void {
    const f = now()
    const on = live()
    const rows = cardOf().rows
    turns.forEach((pair, i) => {
      const kind = f.marks[i]?.kind
      const row = rows.find((r) => r.mark === i && r.what === 'write')
      for (const { way, key } of pair) {
        key.node.hidden = !on || !kind || (!pulls(f, i) && !row)
        key.on(on)
        if (!kind) continue
        const by = step()
        if (row?.less && row.more) {
          const r = way < 0 ? row.less : row.more
          key.at(r.x, r.y, r.w, r.h)
          key.name((way < 0 ? NAME.less : NAME.more)(kind, by))
        } else {
          const m = markAt(i)
          key.at(m.x + (way < 0 ? -50 : 2), m.y - 24, 48, 48)
          key.name((way < 0 ? NAME.back : NAME.on)(kind, by))
        }
      }
    })
    looks.forEach((key, i) => {
      const kind = f.marks[i]?.kind
      const row = rows.find((r) => r.mark === i && r.what === 'write')
      key.node.hidden = !on || !kind || !row
      key.on(on)
      if (!kind) return
      const m = markAt(i)
      key.at(m.x - 24, m.y - 24, 48, 48)
      key.name(NAME.compass(kind))
      key.pressed(active === i)
    })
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
  /** What of a string a finger is on or near: its flag first, and then any part of it. */
  function stringAt(a: Point): number | null {
    const f = now()
    const mine = f.marks.map((_, i) => i).filter((i) => pulls(f, i))
    const flags = mine
      .map((i) => ({ i, d: apart(along(markAt(i), seen[i]?.deg ?? 0, seen[i]?.out ?? 0), a) }))
      .sort((x, y) => x.d - y.d)[0]
    if (flags && flags.d < FLAG + NEAR_BY) return flags.i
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
      const overFlag =
        near1 !== null &&
        apart(along(markAt(near1), seen[near1]?.deg ?? 0, seen[near1]?.out ?? 0), a) < FLAG + 4
      if (plate >= 0 && !overFlag) {
        held = { what: 'mark', i: plate }
        return
      }
      const inside = apart(markAt(active), a) < p().r + OUT + 4
      if (near1 !== null && (overFlag || !inside || near1 === active)) {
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
      mark + FLAG + 2,
      Math.max(mark + FLAG + 2, Math.min(far - 4, toEdge(markAt(h.i), h.deg, field, FLAG + 5))),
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
      playG.style.display = ''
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
    called: () => ({ submit: find?.job === 'write' ? THERE : DIG }),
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
        ground: () => {
          drawn.delete(groundG)
          drawGround()
          return groundG.innerHTML
        },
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
      const out = Math.min(p().r + OUT + FLAG + 7, toEdge(markAt(0), to, p().field, FLAG + 5))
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
