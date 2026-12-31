// Festival Planner up close (specs/stalls/w04-festival-planner.md): tickets that go on a stage, a track, a tank, a cart or a table until
// it is filled exactly. What a result shows is in show.ts.
import { CAST } from '../../places/fairgrounds/cast.js'
import { near, type Finger, type Key, type Point } from '../../town-games/stage.ts'
import type { Judged, Kind, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { move } from '../shop/look.ts'
import {
  between,
  board,
  card,
  CLOSED,
  dropHere,
  onGrass,
  place,
  sign,
  slate,
  ways,
} from './boards.ts'
import { art } from './lessons.ts'
import {
  complete,
  isOn,
  judge,
  MOST,
  nothing,
  putByTap,
  putOn,
  read,
  SIDE,
  takeOff,
  type Job,
  type Work,
} from './job.ts'
import { fits, plan, spots, type Plan } from './plan.ts'
import { PICTURES } from './real.ts'
import { room } from './room.ts'
import { ROUNDS } from './rounds.ts'
import { makeShow } from './show.ts'
import { ticket } from './ticket.ts'
import {
  ALSO,
  CHANGE,
  footOf,
  headingOf,
  LESSONS,
  NAME,
  OPENING,
  openingOf,
  REAL,
  resultOf,
} from './words.ts'

/** FR-04, in dp: how near a finger takes hold of a ticket, how near a board one goes on it, and how far over the finger it is held. */
const [HOLD, DROP, LIFT] = [16, 40, 12]
const TICKETS = 6

/** A ticket in hand. `from` is where its corner was, and `at` where it is. */
interface Held {
  readonly i: number
  readonly by: Point
  readonly from: Rect
  at: Point
  moved: boolean
  /** Where it would go. */
  over: { readonly b: number; readonly k: number; readonly left: boolean } | null
}
const middle = (r: Rect): Point => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 })
const gapTo = (r: Rect, a: Point): number =>
  Math.hypot(Math.max(r.x - a.x, 0, a.x - r.x - r.w), Math.max(r.y - a.y, 0, a.y - r.y - r.h))

function make(shop: Shop): ShopGame<Job> {
  const { stage } = shop
  const playG = stage.group()
  const layer = (parent: Element = playG): SVGGElement => stage.group(parent)
  const [backG, homesG, litG, headG] = [layer(), layer(), layer(), layer()]
  const pinG = layer()
  const ticketGs = Array.from({ length: TICKETS }, () => layer())
  const heldG = layer()
  const show = makeShow(shop, stage.group())
  const drawn = new WeakMap<Element, string>()
  function put(g: Element, svg: string): void {
    if (drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }

  let round: Job | null = null
  let work: Work = { on: [], before: 0 }
  let held: Held | null = null
  let ended = false
  /** What was submitted, where it wasn't right: it is there to be changed (FV-11). */
  let missed: Work | null = null
  /** Where each ticket is drawn: it slides to where it goes. */
  let seen: Rect[] = []

  const now = (): Job => {
    if (!round) throw new Error('no round')
    return round
  }
  let kept: { key: string; plan: Plan } | null = null
  function p(): Plan {
    const l = shop.at()
    const { x, y, w, h } = l.play
    const key = [now().id, l.view.dp, x, y, w, h, l.view.right, l.view.bottom].join()
    if (kept?.key !== key) kept = { key, plan: plan(l, now()) }
    return kept.plan
  }
  /** A board's tickets without the one in hand, and with room for it where it would go. */
  function rowNow(b: number): {
    readonly at: readonly (readonly [number, Rect])[]
    readonly pin: Rect | null
    readonly free: Rect | null
  } {
    const j = now()
    const out = held?.moved ? held.i : -1
    const row = (work.on[b] ?? []).filter((i) => i !== out)
    const before = b === 0 ? takeOff(j, work, out).before : 0
    const over = held?.over?.b === b ? held.over : null
    const left =
      over !== null && j.pin !== null && (over.k < before || (over.k === before && over.left))
    const s = spots(
      p(),
      j,
      b,
      row.length + (over ? 1 : 0),
      before + (left || (over !== null && j.pin?.at === 'end') ? 1 : 0),
    )
    const at = row.map((i, k) => [i, s.at[over && k >= over.k ? k + 1 : k] ?? s.at[0]] as const)
    return {
      at: at.flatMap(([i, r]) => (r ? [[i, r] as const] : [])),
      pin: s.pin,
      free: over ? (s.at[over.k] ?? null) : null,
    }
  }
  /** Where every ticket goes. */
  function goals(): Rect[] {
    const { homes } = p()
    const to = [...homes]
    now().boards.forEach((_, b) => {
      for (const [i, r] of rowNow(b).at) to[i] = r
    })
    return to
  }

  // ── drawing ──
  function drawBack(): void {
    const j = now()
    const q = p()
    const { dp } = q
    const hot = held !== null
    put(
      backG,
      q.boards.map((at) => board(j, at, dp, CLOSED) + sign(at, dp)).join('') +
        between(j, q) +
        (q.card ? card(q.card, dp) : '') +
        slate(q),
    )
    let lit = ''
    q.boards.forEach((at, b) => {
      const { at: there, pin, free } = rowNow(b)
      if (j.kind === 'race')
        lit += ways(at, [...there.map(([, r]) => r), ...(free ? [free] : [])], dp)
      if (hot)
        lit += place(
          { x: at.in.x - 4 * dp, y: at.in.y - 4 * dp, w: at.in.w + 8 * dp, h: at.in.h + 8 * dp },
          dp,
          held?.over?.b === b && !free,
        )
      if (free) lit += place(free, dp, true)
      const all = [...there.map(([, r]) => r), ...(free ? [free] : [])]
      if (!pin) {
        if (!all.length) lit += dropHere(j, at.in, dp)
        return
      }
      // What is on no side of a break yet can go there, also while the other has some (FV-19).
      const gap = 6 * dp
      const sides = [
        { ...at.in, w: pin.x - at.in.x - gap },
        { ...at.in, x: pin.x + pin.w + gap, w: at.in.x + at.in.w - pin.x - pin.w - gap },
      ].filter((side) => side.w > 76 * dp)
      const bare = sides.filter(
        (side) => !all.some((r) => r.x + r.w > side.x && r.x < side.x + side.w),
      )
      bare.forEach((side, i) => {
        lit += dropHere(j, side, dp, all.length || i ? ALSO : undefined)
      })
    })
    put(litG, lit)
    // Nothing is in the way of a ticket in hand (FR-03).
    const { x, y, size, mid } = q.heading
    put(headG, held?.moved ? '' : onGrass(x, y, size, headingOf(j), dp, mid ? 'middle' : 'start'))
    put(
      homesG,
      q.homes
        .map((r, i) => {
          const f = q.faces[i]
          return f && (isOn(work, i) || (held?.moved && held.i === i))
            ? move(r.x, r.y, ticket(f, r.w, r.h, q.style, 'gone'))
            : ''
        })
        .join(''),
    )
  }
  function drawTickets(): void {
    const q = p()
    const pin = q.pin && rowNow(0).pin
    put(pinG, q.pin && pin ? ticket(q.pin, pin.w, pin.h, q.style, 'home') : '')
    if (pin) pinG.setAttribute('transform', `translate(${pin.x.toFixed(1)} ${pin.y.toFixed(1)})`)
    ticketGs.forEach((g, i) => {
      const [f, r] = [q.faces[i], seen[i]]
      const mine = held?.i === i
      put(g, f && r && !mine ? ticket(f, r.w, r.h, q.style, isOn(work, i) ? 'here' : 'home') : '')
      if (r) g.setAttribute('transform', `translate(${r.x.toFixed(1)} ${r.y.toFixed(1)})`)
    })
    const f = held && q.faces[held.i]
    if (!held || !f) {
      put(heldG, '')
      return
    }
    const home = q.homes[0]
    const [w, h] = [home?.w ?? 0, home?.h ?? 0]
    put(heldG, ticket(f, w, h, q.style, 'held'))
    heldG.setAttribute(
      'transform',
      `translate(${held.at.x.toFixed(1)} ${held.at.y.toFixed(1)}) rotate(${held.moved ? '-2' : '0'} ${(w / 2).toFixed(1)} ${(h / 2).toFixed(1)})`,
    )
  }
  function arrive(): void {
    seen = goals()
  }
  function draw(jump = false): void {
    if (!round || ended) return
    if (jump || shop.calm || seen.length !== round.tickets.length) arrive()
    drawBack()
    drawTickets()
    placeKeys()
    stage.wake()
  }

  // ── keys ──
  const keys: Key[] = Array.from({ length: TICKETS }, (_, i) =>
    stage.key('', () => {
      tap(i)
    }),
  )
  const acrossKeys: Key[] = Array.from({ length: TICKETS }, (_, i) =>
    stage.key('', () => {
      if (!can()) return
      const b = work.on.findIndex((row) => row.includes(i))
      if (b >= 0) set(putOn(now(), work, i, 1 - b, MOST, false, p().most))
    }),
  )
  function placeKeys(): void {
    const j = now()
    const live = shop.live() && !ended
    const to = goals()
    keys.forEach((key, i) => {
      const r = to[i]
      key.node.hidden = !live || !r
      key.on(live && r !== undefined)
      if (!r) return
      key.at(r.x, r.y, r.w, r.h)
      key.name(isOn(work, i) ? NAME.off(j, i) : NAME.put(j, i))
    })
    acrossKeys.forEach((key, i) => {
      const r = p().homes[i]
      const b = work.on.findIndex((row) => row.includes(i))
      const there = live && j.boards.length > 1 && b >= 0 && r !== undefined
      key.node.hidden = !there
      key.on(there)
      if (!there) return
      key.at(r.x, r.y, r.w, r.h)
      key.name(NAME.across(j, i, 1 - b))
    })
  }

  // ── moves ──
  const can = (): boolean => shop.live() && round !== null && !ended
  /** What was made is kept, or a board that is full says no. */
  function set(next: Work | null, sound: 'card' | 'back' = 'card'): void {
    if (!next) {
      shop.play('wobble')
      draw()
      shop.say(NAME.full)
      return
    }
    work = next
    shop.play(sound)
    draw()
    shop.changed()
    shop.say(NAME.now(now(), work))
  }
  function tap(i: number): void {
    if (!can() || !now().tickets[i]) return
    if (isOn(work, i)) set(takeOff(now(), work, i), 'back')
    else set(putByTap(now(), work, i, p().most))
  }
  /** Where a ticket held at a point would go: the nearest board within reach, and between which two of those on it. */
  function overAt(h: Held): Held['over'] {
    const q = p()
    const j = now()
    const home = q.homes[0]
    if (!home) return null
    const mid = { x: h.at.x + home.w / 2, y: h.at.y + home.h / 2 }
    const finger = { x: h.at.x + h.by.x, y: h.at.y + h.by.y + LIFT * q.dp }
    const near1 = q.boards
      .map((at, b) => ({ b, d: Math.min(gapTo(at.all, mid), gapTo(at.all, finger)) }))
      .sort((a, b) => a.d - b.d)[0]
    if (!near1 || near1.d > DROP * q.dp || !fits(q, work, near1.b, h.i)) return null
    const { b } = near1
    const off = takeOff(j, work, h.i)
    const row = off.on[b] ?? []
    const s = spots(q, j, b, row.length, b === 0 ? off.before : 0)
    let k = s.at.filter((r) => middle(r).x < mid.x).length
    if (!s.pin || j.pin?.at !== 'middle') return { b, k, left: false }
    // The side of the break it is over, or the other where that has all it takes (FV-19).
    const left = mid.x < middle(s.pin).x ? off.before < SIDE : row.length - off.before >= SIDE
    k = left ? Math.min(k, off.before) : Math.max(k, off.before)
    return { b, k, left }
  }
  const finger: Finger = {
    // FR-04.
    atOnce: true,
    down(a) {
      if (!can()) return
      const q = p()
      const best = goals()
        .map((r, i) => ({ i, r, d: gapTo(r, a) }))
        .sort((x, y) => x.d - y.d)[0]
      if (!best || best.d > HOLD * q.dp) return
      const home = q.homes[0] ?? best.r
      // On a full board a ticket is narrower than it is in hand: the finger stays at the same part of it.
      const by = {
        x: Math.max(0, Math.min(1, (a.x - best.r.x) / best.r.w)) * home.w,
        y: Math.max(0, Math.min(1, (a.y - best.r.y) / best.r.h)) * home.h,
      }
      held = {
        i: best.i,
        by,
        from: best.r,
        at: { x: a.x - by.x, y: a.y - by.y - 4 * q.dp },
        moved: false,
        over: null,
      }
      shop.play('lift')
      draw()
    },
    move(a) {
      if (!held) return
      const q = p()
      const starts = !held.moved
      held.moved = true
      held.at = { x: a.x - held.by.x, y: a.y - held.by.y - LIFT * q.dp }
      const was = held.over
      const over = overAt(held)
      const other = over?.b !== was?.b || over?.k !== was?.k || over?.left !== was?.left
      held.over = other ? over : was
      if (starts) shop.begun()
      if (other && over) shop.play('hover')
      if (starts || other) {
        drawBack()
        if (shop.calm) arrive()
      }
      drawTickets()
      stage.wake()
    },
    up(a, far) {
      const h = held
      if (!h) return
      // A quick flick can come up a long way off with no movement told in between.
      if (far && !h.moved) finger.move?.(a, a)
      const { over } = h
      held = null
      if (!can()) return
      const home = p().homes[0]
      if (!shop.calm && home) seen[h.i] = { x: h.at.x, y: h.at.y, w: home.w, h: home.h }
      // It went with the finger, but no further than a tap may shake.
      if (!far) {
        tap(h.i)
        return
      }
      if (over) set(putOn(now(), work, h.i, over.b, over.k, over.left))
      else if (isOn(work, h.i)) set(takeOff(now(), work, h.i), 'back')
      else {
        shop.play('back')
        draw()
      }
    },
    cancel() {
      if (!held) return
      held = null
      draw()
    },
  }

  return {
    begin(next, was) {
      round = next
      work = read(was, next) ?? nothing(next)
      held = null
      ended = false
      missed = null
      kept = null
      seen = []
      playG.style.display = ''
      show.clear()
    },
    opening: () => (round ? openingOf(round) : OPENING),
    foot: () => (round ? footOf(round) : REAL.foot),
    told: () =>
      round
        ? NAME.story(round) + (work.on.some((b) => b.length) ? ` ${NAME.now(round, work)}` : '')
        : '',
    work: () => work,
    ready: () => round !== null && complete(work),
    again: () => missed,
    submit(): Judged {
      const j = now()
      const v = judge(j, work)
      held = null
      ended = true
      missed = v.right ? null : work
      placeKeys()
      const steps = show.begin(j, work, v, p)
      playG.style.display = 'none'
      show.draw()
      return {
        right: v.right,
        line: resultOf(j, v),
        steps,
        told: NAME.end(j, work, v),
        ...(v.right ? {} : { again: CHANGE }),
      }
    },
    finger,
    layout() {
      held = null
      if (!round) return
      if (ended) {
        placeKeys()
        show.draw()
        return
      }
      draw(true)
    },
    frame(dt) {
      if (!round || ended || shop.calm) return false
      const to = goals()
      let more = false
      const slide = (r: Rect, g: Rect | null | undefined): Rect => {
        if (!g) return r
        const next = {
          x: near(r.x, g.x, dt, 20),
          y: near(r.y, g.y, dt, 20),
          w: near(r.w, g.w, dt, 20),
          h: near(r.h, g.h, dt, 20),
        }
        const off =
          Math.abs(next.x - g.x) +
          Math.abs(next.y - g.y) +
          Math.abs(next.w - g.w) +
          Math.abs(next.h - g.h)
        if (off < 0.6) return g
        more = true
        return next
      }
      seen = seen.map((r, i) => (held?.i === i ? r : slide(r, to[i])))
      drawTickets()
      return more
    },
    hint() {
      if (!round || held || complete(work)) return null
      const q = p()
      const [r, at] = [q.homes[0], q.boards[0]]
      if (!r || !at) return null
      const from = middle(r)
      return [
        from,
        { x: Math.min(from.x, at.in.x + at.in.w - r.w / 2), y: at.in.y + at.in.h * 0.55 },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

/** Hedy, whose hat is tall: in a low window all of it is under what she says. */
const hedyAt: NonNullable<Kind<Job>['stand']> = ({ shape, view, play }) => {
  const left = view.left + view.safe.left * view.dp
  if (shape !== 'wide')
    return shape === 'tall'
      ? { x: left + 84, y: view.bottom + 38 * 2.55, k: 2.55 }
      : { x: left + 104, y: view.bottom + 38 * 2.6, k: 2.6 }
  const low = play.h < 480 * view.dp
  return {
    x: left + 122,
    y: view.bottom - (view.safe.bottom + (low ? 2 : 6)) * view.dp,
    k: low ? 2.62 : 3.05,
  }
}

export const FESTIVAL: Kind<Job> = {
  name: 'Festival Planner',
  keeper: ['hedy', 'Hedy'],
  cast: CAST,
  opening: OPENING,
  stays: true,
  reads: (j, work) => read(work, j) !== null,
  firstTry: true,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  story: { ...REAL, panels: REAL.panels.map((s, i) => ({ ...s, art: PICTURES[i] ?? '' })) },
  room,
  stand: hedyAt,
  make,
}
