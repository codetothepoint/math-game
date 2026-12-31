// Paddock Builder up close (specs/stalls/w04-paddock-builder.md): a paddock that is pulled out by its corner as far as the roll of fence goes,
// and those who wait to be let in. What a result shows is in show.ts.
import { CAST } from '../../places/fairgrounds/cast.js'
import { near, type Finger, type Key, type Point } from '../../town-games/stage.ts'
import type { Judged, Kind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { herdCard, onShelf, orderCard, rollCard, shelfCard, shelfRoll } from './cards.ts'
import {
  grip,
  hanger,
  plate,
  plateUp,
  plateWide,
  round as fenceRound,
  tag,
  tagWide,
} from './fence.ts'
import { edgeLabel, lawn, meadow, squares, wall } from './field.ts'
import { bare, farMark, hedge, hedgeTag, pale, rule, stepper } from './ground.ts'
import { art } from './lessons.ts'
import { fit, GRIP, gripAt, lettersOf, midGrip, OUT, place, plan, type Plan } from './plan.ts'
import { PICTURES } from './real.ts'
import {
  allowed,
  complete,
  judge,
  left,
  nearest,
  ROUNDS,
  RULE,
  START,
  startOf,
  type Pen,
  type Work,
} from './rounds.ts'
import { makeShow, type Showing } from './show.ts'
import {
  CHANGE,
  extraOf,
  footOf,
  LESSONS,
  MIDDLE,
  NAME,
  OPENING,
  openingOf,
  REAL,
  resultOf,
} from './words.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const within = (r: Rect, a: Point, by = 0): boolean =>
  a.x > r.x - by && a.x < r.x + r.w + by && a.y > r.y - by && a.y < r.y + r.h + by
const whole = (x: unknown, lo: number, hi: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi

/** What was kept, if it is something this round can have (SH-50). */
export function read(was: unknown, p: Pen): Work | null {
  if (typeof was !== 'object' || was === null) return null
  const { w, h, mid, far, pick } = was as Record<string, unknown>
  if (!whole(w, 1, 12) || !whole(h, 1, 7) || !whole(mid, 0, 11) || !whole(far, 0, RULE)) return null
  if (pick !== null && !whole(pick, 0, p.rolls.length - 1)) return null
  const it: Work = { w, h, mid, far, pick }
  if (p.job === 'sized') return far >= 1 && w === START.w && h === START.h && mid === 0 ? it : null
  if (far !== 0 || pick !== null || !allowed(p, w, h)) return null
  return (p.job === 'two' ? mid >= 1 && mid < w : mid === 0) ? it : null
}

/** FR-04: how far beside a thing a finger may come down, and how near to a place it may let go. */
const [NEAR_BY, DROP] = [16, 40]
/** How far over the finger a thing is while it is held, and how far a finger may move in a tap. */
const [LIFT, TAP] = [12, 9]
const apart = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y)
type Held =
  | {
      readonly what: 'corner' | 'mid' | 'far'
      /** From the finger to what it holds. */
      readonly dx: number
      readonly dy: number
      /** It came down on none of the grips, so there is nothing to follow it until it has gone further than a tap does. */
      readonly bare: boolean
      readonly was: Work
      readonly start: Point
      at: Point
      moved: boolean
      stuck: boolean
    }
  | { readonly what: 'roll'; readonly i: number; readonly start: Point; at: Point; moved: boolean }
  | { readonly what: 'less' | 'more'; at: Point; moved: boolean }

function make(shop: Shop): ShopGame<Pen> {
  const { stage } = shop
  const playG = stage.group()
  const [fieldG, penG, cardG, rollG, groundG, farG, stepG, midG, gripG, heldG] = Array.from(
    { length: 10 },
    () => stage.group(playG),
  ) as SVGGElement[] as [
    SVGGElement,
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
  /** In front of Wangari, for what comes that near to her. It is in the frame's own layer, which is in the window's pixels. */
  const ui = stage.scope.root.getElementById('ui')
  const nearG = stage.group(ui ?? undefined)
  const made = new WeakMap<Element, string>()
  /** A layer is only drawn again when what it is made from is different. */
  function once(g: Element, from: readonly unknown[], svg: () => string): void {
    const key = from.join()
    if (made.get(g) === key) return
    made.set(g, key)
    g.innerHTML = svg()
  }

  let pen: Pen | null = null
  let work: Work = START
  let q: Plan | null = null
  let held: Held | null = null
  /** The size the paddock is drawn at, on its way to the one it has, in squares as they are kept. */
  let size = { w: 2, h: 2, mid: 0, far: 0 }
  /** PB-03: how long the roll has still to rattle, in seconds. */
  let rattle = 0
  let show: Showing | null = null
  let missed: Work | null = null
  let stale = false
  let called = 0
  /** The job was told before there was a window, which says which way the field lies. */
  let blind = false

  const now = (): Pen => {
    if (!pen) throw new Error('no round')
    return pen
  }
  const p = (): Plan => (q ??= plan(shop.at(), now()))
  const live = (): boolean => shop.live() && pen !== null && show === null
  /** A paddock as it is seen: turned with its field. */
  const seen = (w: number, h: number): readonly [cols: number, rows: number] =>
    p().field.turned ? [h, w] : [w, h]

  // ── drawing ──
  function drawField(): void {
    const g = now()
    const { field: f, wall: w, label } = p()
    once(fieldG, [g.id, g.level, ...Object.values(f)], () =>
      g.job === 'sized' ? '' : squares(f) + (w ? wall(w) : '') + edgeLabel(label.x, label.y),
    )
  }
  function drawPen(): void {
    const g = now()
    const { field: f } = p()
    once(
      penG,
      [g.id, g.level, ...Object.values(size), work.w, work.h, work.mid, ...Object.values(f)],
      () => {
        if (g.job === 'sized') return ''
        const [c, r] = seen(size.w, size.h)
        const fence = fenceRound(f.x, f.y, c, r, f.s, { top: g.job !== 'wall', mid: size.mid })
        const handle = g.job === 'two' ? hanger(midGrip(f, size.mid, r), f.y + r * f.s) : ''
        return meadow(f, c, r) + fence.back + handle + fence.front + sides(c, r)
      },
    )
  }
  /** PB-01: how many yards, at two of its sides. */
  function sides(c: number, r: number): string {
    const { field: f } = p()
    const two = now().job === 'two'
    const letters = lettersOf(f.s)
    const [cols, rows] = seen(work.w, work.h)
    // By the barn's wall it is under that, on the grass.
    const y = f.y + (now().job === 'wall' ? letters * 0.73 + 4 : two ? -plateUp(f.s, letters) : -6)
    const left = Math.max(f.x - 10, 6 + tagWide(rows, letters) / 2)
    const middle = f.y + (r * f.s) / 2 + 2
    if (!two) {
      // Where the paddock is small the two stand side by side.
      const beside =
        Math.abs(middle - y) < letters * 1.6
          ? left + (tagWide(rows, letters) + tagWide(cols, letters)) / 2 + 3
          : f.x + tagWide(cols, letters) / 2 + 9
      return (
        tag(Math.max(f.x + (c * f.s) / 2, beside), y, cols, letters) +
        tag(left, middle, rows, letters)
      )
    }
    // PB-20: over each half whose it is, with its own number. Where the halves are small they stand apart as far as they have to.
    const [a, b] = [work.mid, work.w - work.mid]
    const [wa, wb] = [plateWide(a, letters) / 2 + 1, plateWide(b, letters) / 2 + 1]
    const x = f.x + size.mid * f.s
    const [one, other] = now().herds
    const l = Math.max(9 + wa, Math.min(f.x + (size.mid * f.s) / 2, x - wa))
    const m = Math.max(x + ((c - size.mid) * f.s) / 2, x + wb, l + wa + wb)
    return (
      plate(l, y, one?.who, a, letters) +
      plate(m, y, other?.who, b, letters) +
      tag(left, middle, rows, letters)
    )
  }
  function drawCards(): void {
    const g = now()
    const { herds, roll, order, shelf } = p()
    const all = [...herds, order, shelf].flatMap((r) => Object.values(r))
    const away = held?.what === 'roll' && held.moved ? held.i : null
    once(cardG, [g.id, g.level, ...all, work.pick, away], () =>
      g.job === 'sized'
        ? orderCard(order, g) + shelfCard(shelf, g, work.pick, away)
        : g.herds
            .map((h, i) => {
              const r = herds[i]
              return r ? herdCard(r, h, i * (g.herds[0]?.n ?? 0), undefined, extraOf(g) !== '') : ''
            })
            .join(''),
    )
    const shake = rattle > 0 && !shop.calm ? Math.sin(rattle * 46) * rattle * 2.4 : 0
    once(rollG, [g.id, g.level, ...Object.values(roll), left(g, work), shake.toFixed(2)], () =>
      g.job === 'sized'
        ? ''
        : rollCard(roll, left(g, work), g.roll, shake, g.job === 'two' ? MIDDLE : ''),
    )
  }
  function drawGround(): void {
    const g = now()
    const { ground: d, less, more, count } = p()
    const mine = g.job === 'sized'
    once(groundG, [mine, g.id, ...Object.values(d), size.far], () =>
      mine
        ? bare(d, g.side, size.far) +
          hedge(d, g.side) +
          pale(d, g.side, size.far).back +
          hedgeTag(d, g.side) +
          rule(d, size.far)
        : '',
    )
    once(farG, [mine, g.id, ...Object.values(d), size.far], () =>
      mine ? pale(d, g.side, size.far).front + farMark(d, size.far) : '',
    )
    once(stepG, [mine, ...Object.values(count), work.far], () =>
      mine ? stepper(less, count, more, work.far, [work.far > 1, work.far < RULE]) : '',
    )
  }
  /** Where the grips are: at the finger that holds one, but never further from its place than half a yard. */
  function drawGrips(): void {
    const g = now()
    const { field: f, ground: d } = p()
    const [c, r] = seen(size.w, size.h)
    const spot = (what: 'corner' | 'mid' | 'far'): Point =>
      what === 'corner'
        ? gripAt(f, c, r)
        : what === 'mid'
          ? midGrip(f, size.mid, r)
          : { x: d.x + size.far * d.s, y: d.foot - (g.side * d.s) / 2 }
    const wave =
      shop.calm || called > 9 || complete(g, work) ? 0 : Math.max(0, Math.sin(called * 3.6)) ** 2
    const put = (el: SVGGElement, what: 'corner' | 'mid' | 'far', on: boolean): void => {
      if (!on || show) {
        once(el, [], () => '')
        return
      }
      const mine = held?.what === what && held.moved ? held : null
      once(el, [what, mine !== null], () =>
        grip(what === 'corner' ? 'corner' : 'across', mine !== null),
      )
      let { x, y } = spot(what)
      if (mine && 'dx' in mine) {
        const u = (what === 'far' ? d.s : f.s) * 0.5
        const a = aim(mine)
        x = clamp(a.x, x - u, x + u)
        if (what === 'corner') y = clamp(a.y, y - u, y + u)
      }
      el.setAttribute(
        'transform',
        `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(1 + wave * 0.1 + (mine ? 0.1 : 0)).toFixed(3)})`,
      )
    }
    put(gripG, g.job === 'sized' ? 'far' : 'corner', true)
    put(midG, 'mid', g.job === 'two')
  }
  /** What a finger holds is a little over it, once it has gone further than a tap does: a finger that shakes changes nothing. */
  const aim = (h: Extract<Held, { dx: number }>): Point => {
    const up = h.what === 'corner' ? clamp(apart(h.at, h.start) - TAP, 0, LIFT) : 0
    return { x: h.at.x + h.dx, y: h.at.y + h.dy - up }
  }
  function drawHeld(): void {
    const h = held
    if (h?.what !== 'roll' || !h.moved || show) {
      once(heldG, [], () => '')
      return
    }
    const g = now()
    const r = onShelf(p().shelf, g.rolls.length)[h.i]
    if (!r) return
    const over = overGround(h)
    once(heldG, [h.i, over, ...Object.values(r)], () =>
      shelfRoll(r, g.rolls[h.i] ?? 0, Math.max(...g.rolls), over),
    )
    heldG.setAttribute(
      'transform',
      `translate(${(h.at.x - h.start.x).toFixed(1)} ${(h.at.y - h.start.y - LIFT).toFixed(1)})`,
    )
  }
  function draw(): void {
    stale = false
    if (!pen) return
    playG.style.display = show ? 'none' : ''
    if (show) {
      show.draw()
      return
    }
    drawField()
    drawPen()
    drawCards()
    drawGround()
    drawGrips()
    drawHeld()
  }

  // ── moves ──
  const same = (a: Work, b: Work): boolean =>
    Object.keys(a).every((k) => a[k as keyof Work] === b[k as keyof Work])
  function set(next: Work): boolean {
    if (same(next, work)) return false
    work = next
    if (shop.calm) size = { w: work.w, h: work.h, mid: work.mid, far: work.far }
    return true
  }
  /** A move that is over: it is kept, and said. */
  function done(): void {
    refresh()
    shop.changed()
    shop.say(NAME.made(now(), work, p().field.turned))
    stage.wake()
  }
  /** A click for a yard more, and another for a yard less. */
  const click = (was: Work): void => {
    const grew = left(now(), work) < left(now(), was) || work.far > was.far
    shop.play(grew ? 'clack' : 'tick')
  }
  /** The corner to a place, in squares as they are kept. In a drag the middle fence stays where that found it, as far as it can. */
  const corner = (w: number, h: number, mid = work.mid): Work => ({
    ...work,
    w,
    h,
    mid: now().job === 'two' ? clamp(mid, 1, w - 1) : 0,
  })
  /** What a finger holds is let go of, and all is as it was before. */
  function letGo(): void {
    const h = held
    held = null
    if (h && 'was' in h) set(h.was)
  }
  function step(next: Work): void {
    if (!live()) return
    const was = work
    if (!set(next)) return
    click(was)
    done()
  }
  function shake(): void {
    rattle = shop.calm ? 0 : 0.42
    shop.play('wobble')
    shop.say(NAME.out)
  }
  function toFar(n: number): void {
    step({ ...work, far: clamp(n, 1, RULE) })
  }
  function take(i: number): void {
    if (!live()) return
    if (work.pick === i) {
      shop.play('tick')
      refresh()
      return
    }
    set({ ...work, pick: i })
    shop.play('thump')
    done()
  }

  // ── keys (SH-33) ──
  /** Along and down as they are seen: each way a yard more and a yard less. */
  const sideKeys = (
    [
      [1, 0, NAME.wider],
      [-1, 0, NAME.narrower],
      [0, 1, NAME.deeper],
      [0, -1, NAME.shallower],
    ] as const
  ).map(([dx, dy, name]) => {
    const to = (): readonly [number, number] => {
      const [c, r] = seen(work.w, work.h)
      return seen(c + dx, r + dy)
    }
    return {
      dx,
      dy,
      to,
      key: stage.key(name, () => {
        const [w, h] = to()
        if (allowed(now(), w, h)) step(corner(w, h))
      }),
    }
  })
  const midKeys = ([-1, 1] as const).map((by) => ({
    by,
    key: stage.key(by < 0 ? NAME.midLeft : NAME.midRight, () => {
      step({ ...work, mid: work.mid + by })
    }),
  }))
  const farKeys = ([-1, 1] as const).map((by) => ({
    by,
    key: stage.key(by < 0 ? NAME.less : NAME.more, () => {
      toFar(work.far + by)
    }),
  }))
  const rollKeys: Key[] = [0, 1, 2].map((i) =>
    stage.key('', () => {
      take(i)
    }),
  )
  function placeKeys(): void {
    const g = now()
    const { field: f, less, more, shelf } = p()
    const on = live()
    const sized = g.job === 'sized'
    const [c, r] = seen(work.w, work.h)
    const [right, foot] = [f.x + c * f.s, f.y + r * f.s]
    for (const { dx, dy, to, key } of sideKeys) {
      key.node.hidden = sized || !on
      const [e, u] = [26, Math.max(48, f.s)]
      if (dx > 0) key.at(right + 2, f.y, e * 2, u)
      else if (dx < 0) key.at(f.x - 4, f.y, e * 2, u)
      else if (dy > 0) key.at(f.x, foot + 2, u, e * 2)
      else key.at(f.x, f.y - 4, u, e * 2)
      key.on(on && !sized && allowed(g, ...to()))
    }
    for (const { by, key } of midKeys) {
      key.node.hidden = g.job !== 'two' || !on
      const m = midGrip(f, work.mid, r)
      key.at(m.x + (by < 0 ? -48 : 0), m.y - 24, 48, 48)
      key.on(on && g.job === 'two' && work.mid + by >= 1 && work.mid + by < work.w)
    }
    for (const { by, key } of farKeys) {
      key.node.hidden = !sized || !on
      const b = by < 0 ? less : more
      key.at(b.x, b.y, b.w, b.h)
      key.on(on && sized && work.far + by >= 1 && work.far + by <= RULE)
    }
    const spots = onShelf(shelf, g.rolls.length)
    rollKeys.forEach((key, i) => {
      const [b, n] = [spots[i], g.rolls[i]]
      key.node.hidden = !b || n === undefined || !on
      if (!b || n === undefined) return
      key.at(b.x, b.y, b.w, b.h)
      key.on(on)
      key.pressed(work.pick === i)
      key.name(NAME.roll(n))
    })
  }
  function refresh(): void {
    placeKeys()
    draw()
  }

  // ── the finger ──
  const overGround = (h: Extract<Held, { what: 'roll' }>): boolean => {
    const { ground: d } = p()
    const high = now().side * d.s
    return within({ x: d.x - 40, y: d.foot - high, w: RULE * d.s + 40, h: high + 34 }, h.at, DROP)
  }
  /** What a finger comes down on: the nearest of the grips, or a roll. */
  function under(a: Point): 'corner' | 'mid' | 'far' | null {
    const g = now()
    const { field: f, ground: d } = p()
    if (g.job === 'sized') {
      const x = d.x + work.far * d.s
      const high = g.side * d.s
      return within({ x: x - 12, y: d.foot - high - 18, w: 24, h: high + 20 }, a, NEAR_BY)
        ? 'far'
        : null
    }
    const [c, r] = seen(work.w, work.h)
    const k = gripAt(f, c, r)
    const far = Math.hypot(a.x - k.x, a.y - k.y)
    const m = midGrip(f, work.mid, r)
    const off = g.job === 'two' ? Math.hypot(a.x - m.x, a.y - m.y) : Infinity
    if (Math.min(far, off) > GRIP + NEAR_BY) return null
    return off < far ? 'mid' : 'corner'
  }
  const finger: Finger = {
    atOnce: true, // FR-04
    down(a) {
      held = null
      if (!live()) return
      const g = now()
      const { field: f, ground: d, shelf, less, more } = p()
      if (g.job === 'sized')
        for (const [what, r] of [
          ['less', less],
          ['more', more],
        ] as const)
          if (within(r, a, 5)) {
            held = { what, at: a, moved: false }
            return
          }
      const what = under(a)
      const hold = (what: 'corner' | 'mid' | 'far', dx: number, dy: number, bare = false): void => {
        held = { what, dx, dy, bare, was: work, start: a, at: a, moved: false, stuck: false }
      }
      if (what) {
        const [c, r] = seen(work.w, work.h)
        const k =
          what === 'corner'
            ? gripAt(f, c, r)
            : what === 'mid'
              ? midGrip(f, work.mid, r)
              : { x: d.x + work.far * d.s, y: a.y }
        hold(what, k.x - a.x, k.y - a.y)
        return
      }
      if (g.job === 'sized') {
        const i = onShelf(shelf, g.rolls.length).findIndex((b) => within(b, a, 2))
        if (i >= 0) held = { what: 'roll', i, start: a, at: a, moved: false }
        else if (
          within({ x: d.x, y: d.foot - g.side * d.s, w: RULE * d.s, h: g.side * d.s + 33 }, a, 6)
        )
          hold('far', 0, 0, true)
        return
      }
      // PB-01: a drag can begin on any square.
      if (within({ x: f.x, y: f.y, w: f.cols * f.s, h: f.rows * f.s }, a, 4))
        hold('corner', f.out, OUT, true)
    },
    move(a) {
      const h = held
      if (!h || !live() || !('start' in h)) return
      if (!h.moved && 'bare' in h && h.bare && apart(a, h.start) <= TAP) return
      if (!h.moved) {
        h.moved = true
        shop.play('lift')
        shop.begun()
        if (h.what === 'roll') stale = true
      }
      h.at = a
      stale = true
      if (h.what === 'roll') return
      const g = now()
      const { field: f, ground: d } = p()
      const k = aim(h)
      const was = work
      // It goes over to the next yard a little past the middle of it, and comes back a little before.
      const to = (v: number, from: number): number =>
        Math.abs(v - from) < 0.58 ? from : Math.round(v)
      if (h.what === 'far') {
        if (set({ ...work, far: clamp(to((k.x - d.x) / d.s, work.far), 1, RULE) })) click(was)
        return
      }
      if (h.what === 'mid') {
        if (set({ ...work, mid: clamp(to((k.x - f.x) / f.s, work.mid), 1, work.w - 1) })) click(was)
        return
      }
      const [c0, r0] = seen(work.w, work.h)
      const c = clamp(to((k.x - f.out - f.x) / f.s, c0), 1, f.cols)
      const r = clamp(to((k.y - OUT - f.y) / f.s, r0), 1, f.rows)
      const [w, y] = seen(c, r)
      if (set(corner(...nearest(g, w, y), h.was.mid))) click(was)
      // PB-03: pulled on past what there is, the roll rattles once.
      const stuck = !allowed(g, w, y) && (g.job !== 'two' || w >= 2)
      if (stuck && !h.stuck) shake()
      h.stuck = stuck
    },
    up(a, far) {
      const h = held
      held = null
      if (!h || !live()) return
      stale = true
      const g = now()
      const { field: f, ground: d } = p()
      if (!('start' in h)) {
        const { less, more } = p()
        if (within(h.what === 'less' ? less : more, a, 14))
          toFar(work.far + (h.what === 'less' ? -1 : 1))
        return
      }
      if (h.what === 'roll') {
        if (!far || overGround({ ...h, at: a })) take(h.i)
        else {
          shop.play('back')
          refresh()
        }
        return
      }
      // Whatever it has changed is kept, however little it moved. Otherwise so little is a tap.
      if (h.moved && (far || !same(h.was, work))) {
        if (same(h.was, work)) refresh()
        else done()
        return
      }
      if (h.what === 'far') {
        toFar(Math.round((a.x - d.x) / d.s))
        return
      }
      if (h.what === 'mid') {
        // A tap on one of its two arrows.
        const by = a.x < midGrip(f, work.mid, 0).x ? -1 : 1
        if (work.mid + by >= 1 && work.mid + by < work.w) step({ ...work, mid: work.mid + by })
        return
      }
      // PB-01: a tap on a square puts the corner there, though the grip may lie over it.
      if (!within({ x: f.x, y: f.y, w: f.cols * f.s, h: f.rows * f.s }, a, 4)) return
      const [w, r] = seen(
        clamp(Math.ceil((a.x - f.x) / f.s), 1, f.cols),
        clamp(Math.ceil((a.y - f.y) / f.s), 1, f.rows),
      )
      shop.begun()
      if (!allowed(g, w, r) && (g.job !== 'two' || w >= 2)) shake()
      step(corner(...nearest(g, w, r)))
    },
    cancel() {
      const h = held
      letGo()
      if (pen && !show && h) refresh()
    },
  }

  function told(): string {
    if (!pen) return ''
    blind = q === null
    return `${NAME.job(pen)} ${NAME.made(pen, work, q?.field.turned ?? false)}`
  }

  return {
    begin(next, was) {
      pen = next
      work = read(was, next) ?? startOf(next)
      size = { w: work.w, h: work.h, mid: work.mid, far: work.far }
      q = null
      held = null
      show = null
      missed = null
      rattle = called = 0
      showG.replaceChildren()
      nearG.replaceChildren()
      shop.people([])
    },
    opening: () => openingOf(now()),
    foot: () => footOf(now()),
    told,
    reads: () => {
      const g = now()
      const { field: f, herds, roll, order, shelf, ground: d } = p()
      if (g.job === 'sized')
        return [
          order,
          shelf,
          { x: d.x - 66, y: d.foot - g.side * d.s, w: work.far * d.s + 66, h: g.side * d.s + 34 },
        ]
      const [c, r] = seen(work.w, work.h)
      return [...herds, roll, { x: f.x, y: f.y, w: c * f.s, h: r * f.s }]
    },
    work: () => work,
    ready: () => pen !== null && complete(pen, work),
    again: () => missed,
    submit(): Judged {
      const g = now()
      held = null
      const end = judge(g, work)
      missed = end.right ? null : work
      const { turned } = p().field
      show = makeShow({
        shop,
        layer: showG,
        near: nearG,
        pen: g,
        work,
        end,
        plan: p,
        changed() {
          stale = true
        },
      })
      placeKeys()
      draw()
      return {
        right: end.right,
        line: resultOf(g, end),
        steps: show.steps,
        told: NAME.end(g, work, end, turned),
        ...(end.right ? {} : { again: CHANGE }),
      }
    },
    finger,
    layout() {
      // Nothing lies any more where a finger took hold of it.
      letGo()
      q = null
      if (!pen) return
      refresh()
      if (blind && live()) shop.say(`${openingOf(pen)} ${told()}`)
    },
    frame(dt) {
      if (!pen) return false
      let going = false
      if (!show) {
        const to = (k: 'w' | 'h' | 'mid' | 'far'): number => {
          const v = shop.calm ? work[k] : near(size[k], work[k], dt, 24)
          if (v !== size[k]) going = true
          return v
        }
        size = { w: to('w'), h: to('h'), mid: to('mid'), far: to('far') }
        if (rattle > 0) {
          rattle = Math.max(0, rattle - dt)
          going = true
        }
        if (!shop.calm && called <= 9 && !complete(pen, work)) {
          called += dt
          going = true
        }
      }
      if (going || stale) draw()
      return going
    },
    hint() {
      const g = pen
      if (!g || held || show || g.level !== 1) return null
      const { field: f } = p()
      const [c, r] = seen(6, 4)
      return [gripAt(f, ...seen(2, 2)), gripAt(f, c, r)]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

const room = (l: Layout): string => lawn(l.view)

export const PADDOCK: Kind<Pen> = {
  name: 'Paddock Builder',
  keeper: ['wangari', 'Wangari'],
  cast: CAST,
  fit,
  place,
  opening: OPENING,
  stays: true,
  firstTry: true,
  reads: (p, work) => read(work, p) !== null,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  story: {
    ...REAL,
    panels: REAL.panels.map((it, i) => ({ ...it, art: PICTURES[i] ?? '' })),
  },
  room,
  make,
}
