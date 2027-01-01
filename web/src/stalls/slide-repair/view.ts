// Slide Repair up close (specs/stalls/w04-slide-repair.md): the protractor is laid on a broken corner and turned, its number is read,
// and the piece with that number goes in. Then somebody tries the slide.
import { CAST } from '../../places/compass-point/cast.js'
import { near, type Finger, type Key, type Point } from '../../town-games/stage.ts'
import type { Judged, Kind, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { cartArt } from './cart.ts'
import { dirOf, gap, go, knobOf, type Ground } from './ground.ts'
import { art } from './lessons.ts'
import { away, inside, offLine, patch } from './pen.ts'
import { clamp, fit, place, plan, rect, type Plan } from './plan.ts'
import { PICTURES } from './real.ts'
import { CALLED, RIDERS, type Rider } from './riders.ts'
import { room } from './room.ts'
import * as w from './rounds.ts'
import { ROUNDS, type Slide, type Work } from './rounds.ts'
import { bench, gripAt, inHand, names, over, under, type Seen } from './scene.ts'
import { begin as beginShow, type Show } from './show.ts'
import { solve } from './ground.ts'
import { cornersOf, GRIP, gripOn, homeOf, spotOf } from './spots.ts'
import { keep, knobAt, offBody, type Laid } from './tool.ts'
import {
  CHANGE,
  footOf,
  LESSONS,
  NAME,
  noteOf,
  OPENING,
  openingOf,
  REAL,
  resultOf,
  SEND,
} from './words.ts'

/** FR-04: how far from a thing it can still be taken, and from a place it still goes there, in dp. */
export const TAKE = 16
export const DROP = 40
/** How far over the finger what is in hand comes, in dp. */
const LIFT = 18
/** SR-20: how long the piece for corner 1 is looked at before the bench opens by itself, in seconds. */
const OPENS = 0.9

interface Grip {
  readonly what: 'tool' | 'knob' | 'grip' | 'piece'
  readonly i: number
  /** Where the finger took it, and where on it that was. */
  readonly start: Point
  readonly by: Point
  finger: Point
  /** START's turn as the knob was taken. */
  readonly turn: number
  moved: boolean
  up: number
}

function make(shop: Shop): ShopGame<Slide> {
  const { stage } = shop
  const [lowG, highG, cartG, heldG] = [0, 1, 2, 3].map(() => stage.group()) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  const showG = {
    gull: stage.group(),
    back: stage.group(),
    ride: stage.group(),
    front: stage.group(),
    cart: cartG,
  }

  let round: Slide | null = null
  let work: Work | null = null
  let who: Rider = 'mina'
  /** The protractor as it is drawn, and the corner it is on. */
  let tool: Laid = { x: 0, y: 0, turn: 0 }
  let on: number | null = null
  let grip: Grip | null = null
  let pressed: 'less' | 'more' | null = null
  let lit = 0
  let clock = 0
  let opens = Infinity
  let stale = true
  let show: Show | null = null
  let missed: Work | null = null

  const now = (): Slide => {
    if (!round) throw new Error('no round')
    return round
  }
  const made = (): Work => {
    if (!work) throw new Error('no round')
    return work
  }
  // ── where everything is ──
  let kept: { key: string; plan: Plan } | null = null
  function p(): Plan {
    const at = shop.at()
    const { left, top, right, bottom } = at.view
    const key = [now().id, made().steep, left, top, right, bottom].join()
    if (kept?.key === key) return kept.plan
    const all = plan(at, now())
    // Level 3: the slide as it has been pulled.
    const ground: Ground =
      now().job === 'build' ? solve(all.scene, all.shore, now(), made().steep) : all.ground
    kept = { key, plan: { ...all, ground } }
    return kept.plan
  }
  const live = (): boolean => shop.live() && round !== null && show === null
  const dp = (): number => shop.at().view.dp
  const corners = () => cornersOf(now(), made().steep)
  const step = (): number => (now().level === 5 ? 1 : 5)
  let home: { key: string; at: Laid } | null = null
  function homeNow(): Laid {
    const g = p().ground
    const key = `${now().id} ${String(g.scene.w)} ${String(g.scene.h)} ${String(made().steep)}`
    if (home?.key !== key) {
      const labels = names({ ...seen(), work: w.fresh(now()) }).map((l) => l.at)
      home = { key, at: homeOf(g, labels) }
    }
    return home.at
  }
  /** The protractor from what is kept of it. */
  function lay(): void {
    const t = made().tool
    const g = p().ground
    on = t?.on ?? null
    if (!t) tool = homeNow()
    else if (on !== null) tool = { ...spotOf(g, on), turn: t.turn }
    else {
      const { x, y, w: wide, h } = g.scene
      tool = keep({ x: x + t.x * wide, y: y + t.y * h, turn: t.turn }, g.r, g.scene)
    }
  }
  function keepTool(): void {
    const { x, y, w: wide, h } = p().ground.scene
    const part = (v: number): number => Math.round(clamp(v, 0, 1) * 1000) / 1000
    work = {
      ...made(),
      tool: {
        on,
        x: part((tool.x - x) / wide),
        y: part((tool.y - y) / h),
        turn: w.norm(Math.round(tool.turn)),
      },
    }
  }

  // ── drawing ──
  const beat = (): number =>
    shop.calm ? 0.5 : Math.round((0.5 + 0.5 * Math.sin(clock * 4.6)) * 8) / 8
  function pieceNow(): Seen['piece'] {
    if (grip?.what !== 'piece' || !grip.moved) return null
    return { i: grip.i, at: { x: grip.finger.x, y: grip.finger.y - grip.up * 26 * dp() } }
  }
  function seen(): Seen {
    return {
      slide: now(),
      work: made(),
      ground: p().ground,
      tool,
      on,
      held: grip?.moved && grip.what !== 'piece' ? grip.what : null,
      piece: pieceNow(),
      over: grip?.what === 'piece' && grip.moved ? goal(grip) : null,
      beat: beat(),
      idle: made().tool === null,
      who,
    }
  }
  const noted = (): string => noteOf(now(), made(), corners(), on, tool.turn)
  function draw(): void {
    stale = false
    if (!round || !work || show) return
    const s = seen()
    patch(lowG, work.bench ? '' : under(s))
    patch(highG, work.bench ? bench(s) : over(s))
    patch(
      cartG,
      cartArt(p().on, {
        slide: round,
        work,
        note: noted(),
        held: s.piece?.i ?? null,
        next: benchWaits() ? s.beat : 0,
        pressed: lit > 0 ? pressed : null,
      }),
    )
    patch(heldG, inHand(s))
  }
  const benchWaits = (): boolean =>
    now().job === 'bend' && !made().bench && made().picks[0] !== null && made().bend === w.STRAIGHT
  const waits = (): boolean =>
    !shop.calm &&
    (made().tool === null ||
      grip?.moved === true ||
      benchWaits() ||
      (made().bench && made().bend === w.STRAIGHT))

  // ── keys ──
  const key = (press: () => void): Key => stage.key('', press)
  const layKeys = [0, 1].map((i) =>
    key(() => {
      dock(i)
    }),
  )
  const turnKey = key(() => {
    nextSide()
  })
  const onKey = key(() => {
    turnTo(tool.turn + step(), false)
  })
  const backKey = key(() => {
    turnTo(tool.turn - step(), false)
  })
  const pieceKeys = [0, 1, 2, 3, 4, 5].map((i) =>
    key(() => {
      tapPiece(i)
    }),
  )
  const tabKeys = [0, 1].map((i) =>
    key(() => {
      turnTab(i === 1)
    }),
  )
  const flatKey = key(() => {
    pull(made().steep - 5)
  })
  const steepKey = key(() => {
    pull(made().steep + 5)
  })
  const lessKey = key(() => {
    nudge(-1)
  })
  const moreKey = key(() => {
    nudge(1)
  })
  function placeKeys(): void {
    const [s, m, q] = [now(), made(), p()]
    const live1 = live()
    const set = (
      k: Key,
      r: Rect | null | undefined,
      name: string,
      down?: boolean,
      can = true,
    ): void => {
      k.node.hidden = !live1 || !r
      k.on(live1 && !!r && can)
      if (r) k.at(r.x, r.y, r.w, r.h)
      k.name(name)
      if (down !== undefined) k.pressed(down)
    }
    const yard = !m.bench
    const g = q.ground
    const about = (c: Point, r: number): Rect => rect(c.x - r, c.y - r, r * 2, r * 2)
    layKeys.forEach((k, i) => {
      set(k, yard && corners()[i] ? about(spotOf(g, i), 26) : null, NAME.lay(s, i), on === i)
    })
    const t = knobAt(tool, g.r)
    set(turnKey, yard ? about(t, knobOf(g.r).r) : null, NAME.turn, undefined, on !== null)
    set(onKey, yard ? about(go(tool, tool.turn + 60, g.r * 0.6), 24) : null, NAME.on)
    set(backKey, yard ? about(go(tool, tool.turn + 120, g.r * 0.6), 24) : null, NAME.back)
    pieceKeys.forEach((k, i) => {
      set(k, yard ? q.on.cards[i] : null, NAME.piece(s.rack[i] ?? 0), m.picks.includes(i))
    })
    tabKeys.forEach((k, i) => {
      set(k, q.on.tabs?.[i as 0 | 1], NAME.tabs[i] ?? '', m.bench === (i === 1))
    })
    const grip1 = s.job === 'build' ? gripAt(g, s) : null
    const [least, most] = w.tilts(s)
    const beside = (by: number): Rect | null =>
      grip1 &&
      (s.pull === 'foot'
        ? about({ x: grip1.x + by * 30, y: grip1.y }, 24)
        : about({ x: grip1.x, y: grip1.y - by * 30 }, 24))
    set(flatKey, beside(-1), NAME.flatter, undefined, m.steep > least)
    set(steepKey, beside(1), NAME.steeper, undefined, m.steep < most)
    set(lessKey, m.bench ? q.on.less : null, NAME.less, undefined, m.bend > w.TIGHTEST)
    set(moreKey, m.bench ? q.on.more : null, NAME.more, undefined, m.bend < w.STRAIGHT)
  }

  // ── moves ──
  function done(said: string): void {
    refresh()
    shop.changed()
    if (said) shop.say(said)
    stage.wake()
  }
  function refresh(): void {
    placeKeys()
    draw()
  }
  const heard = (): string =>
    NAME.laid(now(), on === null ? undefined : corners()[on], on, tool.turn)
  function dock(i: number): void {
    if (!live() || made().bench || !corners()[i]) return
    if (on !== i) shop.play('peg')
    on = i
    tool = { ...spotOf(p().ground, i), turn: tool.turn }
    keepTool()
    done(heard())
  }
  /** `snap`: pulled by a finger, which the sides of the corner catch. */
  function turnTo(to: number, snap: boolean): void {
    if (!live() || made().bench) return
    const c = on === null ? undefined : corners()[on]
    const next = snap ? w.turned(c, to, step()) : w.norm(Math.round(to / step()) * step())
    if (next === w.norm(tool.turn)) return
    const was = w.lies(c, { on, turn: tool.turn })
    tool = { ...tool, turn: next }
    if (on === null) tool = keep(tool, p().ground.r, p().ground.scene)
    const how = w.lies(c, { on, turn: next })
    shop.play(how !== 'free' && how !== 'off' && how !== was ? 'snap' : 'tick')
    keepTool()
    if (grip) {
      stale = true
      shop.changed()
    } else done(heard())
  }
  function nextSide(): void {
    const c = on === null ? undefined : corners()[on]
    if (c) turnTo(w.nextSide(c, tool.turn), true)
  }
  function give(i: number, to: number): void {
    const s = now()
    shop.play('card')
    const before = made()
    const next = w.give(before, i, to)
    work = next
    const given = next.picks[to] === i
    opens = s.job === 'bend' && given && next.bend === w.STRAIGHT ? OPENS : Infinity
    done(given ? NAME.given(s.rack[i] ?? 0, s, to) : NAME.home(s.rack[i] ?? 0))
  }
  function tapPiece(i: number): void {
    const [s, m] = [now(), made()]
    if (!live() || m.bench || s.rack[i] === undefined) return
    if (m.picks.includes(i)) {
      shop.play('back')
      opens = Infinity
      work = w.takeBack(m, i)
      done(NAME.home(s.rack[i] ?? 0))
      return
    }
    const here = on !== null && on < m.picks.length ? on : null
    const empty = m.picks.indexOf(null)
    give(i, here !== null && m.picks[here] === null ? here : empty >= 0 ? empty : (here ?? 0))
  }
  function turnTab(toBench: boolean): void {
    if (!live() || now().job !== 'bend' || made().bench === toBench) return
    opens = Infinity
    shop.play('card')
    work = { ...made(), bench: toBench }
    done(NAME.tabs[toBench ? 1 : 0])
  }
  function pull(to: number): void {
    const s = now()
    if (!live() || s.job !== 'build') return
    const [least, most] = w.tilts(s)
    const steep = clamp(Math.round(to / 5) * 5, least, most)
    if (steep === made().steep) return
    const c = corners()[0]
    // START goes with the side it is on.
    const along = on === 0 && w.lies(c, { on, turn: tool.turn }) === 'over'
    work = { ...made(), steep }
    shop.play('tick')
    if (on === 0) tool = { ...spotOf(p().ground, 0), turn: along ? steep : tool.turn }
    if (made().tool) keepTool()
    if (on === null && made().tool === null) tool = homeNow()
    const good = on === 0 && w.lies(corners()[0], { on, turn: tool.turn }) === 'good'
    if (grip) {
      stale = true
      placeKeys()
      shop.changed()
    } else done(NAME.pulled(good, steep))
  }
  function bendTo(to: number): void {
    if (!live() || !made().bench) return
    const bend = clamp(Math.round(to), w.TIGHTEST, w.STRAIGHT)
    if (bend === made().bend) return
    const was = made().bend
    work = { ...made(), bend }
    if (Math.floor(bend / 5) !== Math.floor(was / 5) || !grip) shop.play('tick')
    if (grip) {
      stale = true
      shop.changed()
    } else done(NAME.bent(bend))
  }
  function nudge(by: number): void {
    if (!live() || !made().bench) return
    pressed = by < 0 ? 'less' : 'more'
    lit = 0.16
    bendTo(made().bend + by)
    stale = true
    stage.wake()
  }

  // ── a finger ──
  const near1 = (c: Point, a: Point, r: number): number => Math.max(0, gap(c, a) - r)
  function under1(a: Point): Omit<Grip, 'finger' | 'moved' | 'up' | 'start'> | null {
    const [s, m, q] = [now(), made(), p()]
    const g = q.ground
    const turn = tool.turn
    const all: { what: Grip['what']; i: number; d: number; c: Point }[] = []
    if (m.bench) {
      const c = gripOn(g, m.bend)
      all.push({ what: 'grip', i: 0, d: near1(c, a, GRIP), c })
      // The arm itself is taken as well.
      all.push({
        what: 'grip',
        i: 0,
        d: offLine(a, go(g.bench.at, m.bend, g.bench.r * 0.4), c) - g.thick / 2 + 4,
        c,
      })
    } else {
      const k = knobAt(tool, g.r)
      // The nearest, and of two that are both under the finger the smaller one.
      all.push({ what: 'knob', i: 0, d: near1(k, a, knobOf(g.r).r) - 3, c: k })
      all.push({ what: 'tool', i: 0, d: offBody(tool, g.r, a), c: tool })
      const c = s.job === 'build' ? gripAt(g, s) : null
      if (c) all.push({ what: 'grip', i: 0, d: near1(c, a, GRIP) - 4, c })
      q.on.cards.forEach((r, i) => all.push({ what: 'piece', i, d: away(r, a) - 1, c: a }))
    }
    const best = all.sort((x, y) => x.d - y.d)[0]
    if (!best || best.d >= TAKE * dp()) return null
    return { what: best.what, i: best.i, turn, by: { x: best.c.x - a.x, y: best.c.y - a.y } }
  }
  /** The corner a piece in hand goes to. */
  function goal(g: Grip): number | null {
    const s = now()
    const f = p().ground
    const at1 = { x: g.finger.x, y: g.finger.y - g.up * 26 * dp() }
    const all = Array.from({ length: w.takes(s) }, (_, i) => ({
      i,
      d: Math.min(gap(spotOf(f, i), at1), gap(spotOf(f, i), g.finger)),
    })).sort((a, b) => a.d - b.d)
    const best = all[0]
    return best && best.d < (DROP + f.miss * 0.6) * dp() ? best.i : null
  }
  function moveTool(g: Grip): void {
    const f = p().ground
    const raw = {
      x: g.finger.x + g.by.x,
      y: g.finger.y + g.by.y - g.up * LIFT * dp(),
      turn: tool.turn,
    }
    const spots = corners().map((_, i) => ({ i, d: gap(spotOf(f, i), raw) }))
    const best = spots.sort((a, b) => a.d - b.d)[0]
    const was = on
    on = best && best.d < DROP * dp() ? best.i : null
    tool = on === null ? keep(raw, f.r, f.scene) : { ...spotOf(f, on), turn: tool.turn }
    if (on !== was) shop.play(on === null ? 'lift' : 'peg')
    stale = true
  }
  const finger: Finger = {
    atOnce: true,
    down(a) {
      grip = null
      if (!live()) return
      const it = under1(a)
      if (it) grip = { ...it, start: a, finger: a, moved: false, up: shop.calm ? 1 : 0 }
    },
    move(a) {
      const g = grip
      if (!g || !live()) return
      g.finger = a
      if (!g.moved) {
        g.moved = true
        opens = Infinity
        if (g.what === 'piece' || g.what === 'tool') shop.play('lift')
        shop.begun()
      }
      const f = p().ground
      if (g.what === 'tool') moveTool(g)
      else if (g.what === 'knob') turnTo(g.turn + dirOf(tool, a) - dirOf(tool, g.start), true)
      else if (g.what === 'grip') {
        const to = { x: a.x + g.by.x, y: a.y + g.by.y }
        if (made().bench) {
          const d = dirOf(f.bench.at, to)
          // Under the table it stays at the end it was nearer to.
          bendTo(d > 270 ? w.TIGHTEST : Math.min(w.STRAIGHT, d))
        } else pullTo(to)
      }
      stale = true
    },
    up(a, far) {
      const g = grip
      grip = null
      if (!live()) return
      if (!g || !far) {
        if (g?.what === 'tool' && g.moved) lay()
        tap(a, g)
        stale = true
        refresh()
        return
      }
      g.finger = a
      if (g.what === 'tool') {
        keepTool()
        done(heard())
      } else if (g.what === 'piece') {
        const to = goal(g)
        if (to !== null && made().picks[to] !== g.i) give(g.i, to)
        else {
          shop.play(to === null ? 'back' : 'card')
          refresh()
        }
      } else if (g.what === 'knob') done(heard())
      else done(made().bench ? NAME.bent(made().bend) : NAME.pulled(on === 0, made().steep))
    },
    cancel() {
      if (!grip) return
      const g = grip
      grip = null
      if (live()) {
        if (g.what === 'tool') lay()
        refresh()
      }
    },
  }
  /** SR-18: as steep as it is with its grip here. */
  function pullTo(to: Point): void {
    const g = p().ground
    const [top, foot] = g.way as [Point, Point]
    const steep =
      now().pull === 'foot'
        ? dirOf({ x: Math.min(to.x, top.x - 1), y: foot.y }, top)
        : dirOf(foot, { x: top.x, y: Math.min(to.y, foot.y - 1) })
    pull(steep)
  }
  function tap(a: Point, g: Grip | null): void {
    const [s, m, q] = [now(), made(), p()]
    const by = 3 * dp()
    const hit = (r: Rect | null | undefined): boolean => !!r && inside(r, a, by)
    const tab = q.on.tabs?.findIndex((r) => hit(r)) ?? -1
    if (tab >= 0) {
      turnTab(tab === 1)
      return
    }
    const f = q.ground
    if (m.bench) {
      if (hit(q.on.less)) nudge(-1)
      else if (hit(q.on.more)) nudge(1)
      else if (inside(f.scene, a) && g === null) {
        const d = dirOf(f.bench.at, a)
        if (gap(a, f.bench.at) > f.bench.r * 0.5 && d <= w.STRAIGHT) bendTo(d)
      }
      return
    }
    if (g?.what === 'piece') {
      tapPiece(g.i)
      return
    }
    if (!inside(f.scene, a)) return
    if (g?.what === 'knob') {
      nextSide()
      return
    }
    if (g?.what === 'grip') return
    const all = corners()
    const spot = all.map((_, i) => ({ i, d: gap(spotOf(f, i), a) })).sort((x, y) => x.d - y.d)[0]
    if (spot && spot.d < DROP * dp() && on !== spot.i) {
      dock(spot.i)
      return
    }
    if (s.job === 'build' && f.run) {
      const { from, to } = f.run
      if (offLine(a, from, to) < 26 * dp()) {
        pullTo(a)
        return
      }
    }
    // A part of the slide: START goes there.
    const c = on === null ? undefined : all[on]
    if (c && gap(tool, a) > 20 * dp()) {
      const d = dirOf(tool, a)
      const side = [c.a, c.a + c.deg].toSorted((x, y) => w.apart(d, x) - w.apart(d, y))[0] ?? 0
      if (w.apart(d, side) < 13) turnTo(side, true)
    }
  }

  return {
    begin(next, was) {
      round = next
      work = w.read(next, was) ?? w.fresh(next)
      who = RIDERS[Math.floor(shop.looks()() * RIDERS.length)] ?? 'mina'
      grip = null
      show = null
      missed = null
      opens = Infinity
      kept = null
      home = null
      on = work.tool?.on ?? null
      for (const g of Object.values(showG)) patch(g, '')
      stale = true
    },
    opening: () => (round ? openingOf(round) : OPENING),
    foot: () => (round ? footOf(round) : REAL.foot),
    told: () => (round ? NAME.job(round) : ''),
    called: () => ({ submit: SEND[round?.job ?? 'fit'] }),
    work: () => work,
    ready: () => round !== null && work !== null && w.complete(round, work),
    again: () => missed,
    submit(): Judged {
      const [s, m] = [now(), made()]
      grip = null
      opens = Infinity
      const end = w.judge(s, m)
      // Level 5: what has to be changed is open.
      missed = end.right ? null : s.job === 'bend' ? { ...m, bench: end.at === 1 } : m
      if (m.bench) {
        work = { ...m, bench: false }
        draw()
      }
      patch(lowG, '')
      patch(highG, '')
      patch(heldG, '')
      show = beginShow({ slide: s, work: m, end, who, plan: p, shop, groups: showG })
      show.layout()
      placeKeys()
      return {
        right: end.right,
        line: resultOf(s, end),
        steps: show.steps,
        told: NAME.end(s, m, CALLED[who]),
        ...(end.right ? {} : { again: CHANGE }),
      }
    },
    finger,
    layout() {
      grip = null
      if (!round || !work) return
      if (show) {
        show.layout()
        placeKeys()
        return
      }
      lay()
      refresh()
    },
    frame(dt, t) {
      if (!round || !work) return false
      clock = t
      if (show) return show.frame(dt)
      let going = false
      if (grip?.moved && grip.up < 1) {
        grip.up = Math.min(1, near(grip.up, 1, dt, 16) + 0.01)
        if (grip.what === 'tool') moveTool(grip)
        going = stale = true
      }
      if (lit > 0) {
        lit = Math.max(0, lit - dt)
        going = stale = true
      }
      if (opens !== Infinity && !grip) {
        going = true
        opens -= dt
        if (opens <= 0) turnTab(true)
      }
      const glows = waits()
      if (stale || glows) draw()
      return going || glows
    },
    hint() {
      if (!round || !work || grip || work.tool !== null) return null
      const g = p().ground
      return [go(tool, tool.turn + 90, g.r * 0.28), spotOf(g, 0)]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const SLIDE: Kind<Slide> = {
  name: 'Slide Repair',
  keeper: ['caroline', 'Caroline'],
  cast: CAST,
  opening: OPENING,
  firstTry: true,
  reads: (s, work) => w.read(s, work) !== null,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  story: { ...REAL, panels: REAL.panels.map((c, i) => ({ ...c, art: PICTURES[i] ?? '' })) },
  fit,
  place,
  room,
  make,
}
