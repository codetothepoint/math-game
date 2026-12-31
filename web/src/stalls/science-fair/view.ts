// Science Fair up close (specs/stalls/w04-science-fair.md): the player is the judge. A plant goes to the ruler, its height into the
// ledger, its letter onto the line plot, and the ribbon to who has earned it.
import { CAST } from '../../places/fairgrounds/cast.js'
import { near, type Finger, type Key, type Point } from '../../town-games/stage.ts'
import type { Judged, Kind, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { shuffled } from '../shop/say.ts'
import { art } from './lessons.ts'
import { away, inside, patch } from './pen.ts'
import { BASE, fit, growing, markX, place, plan, POINT, rect, right, type Plan } from './plan.ts'
import { KINDS, hookOf, POTS, type Look, type Pose, type Size } from './plants.ts'
import { badgeAt, nearest } from './plot.ts'
import { PICTURES } from './real.ts'
import { room } from './room.ts'
import { INCH, LETTERS, ROUNDS, winners, type Fair } from './rounds.ts'
import {
  makeScene,
  potFoot,
  rulerSpot,
  seatsNow,
  standSpot,
  teamBadgeAt,
  type Held,
  type Seen,
  type Spot,
} from './scene.ts'
import { begin as beginShow, type Show } from './show.ts'
import { CHANGE, footOf, LESSONS, NAME, OPENING, OPENINGS, REAL, SAYS } from './words.ts'
import * as w from './work.ts'

/** FR-04: how far from a thing it can still be taken, and from a place it still goes there, in dp. */
export const TAKE = 16
export const DROP = 40
/** How far a finger that taps may stray, in dp. */
const STRAY = 9
/** How long the ledger is looked at before the plot opens by itself, in seconds. */
const OPENS = 0.9
/** How long its tab glows, once, as it comes to be of use. */
const GLOWS = 1.6

interface Grip {
  readonly what: 'plant' | 'letter' | 'ribbon'
  readonly i: number
  /** The finger, and where on the thing it took hold. */
  finger: Point
  readonly by: Point
  /** It has left its place, as it does from the finger's first movement. */
  moved: boolean
  /** It went further than a tap does. */
  far: boolean
  /** It has come up from under the finger. */
  up: number
}

/** SN-01: who is who. Which pot, which kind and how high it stands say nothing about how tall it is. */
export function looksOf(f: Fair, random: () => number): { looks: Look[]; high: number[] } {
  const n = f.heights.length
  const five = shuffled(KINDS, random)
  const kinds = [...five, ...five]
  const clay = shuffled([0, 1, 2, 3, 4, 5], random)
  const sizes = shuffled([0, 1, 2, 0, 1, 2], random)
  const high = shuffled([0, 1, 2, 2, 1, 0].slice(0, Math.max(3, n)), random)
  return {
    looks: f.heights.map((_, i) => ({
      kind: kinds[i] ?? 'bean',
      size: (sizes[i] ?? 0) as Size,
      clay: clay[i] ?? 0,
      letter: LETTERS[i] ?? '',
    })),
    high,
  }
}

function make(shop: Shop): ShopGame<Fair> {
  const { stage } = shop
  const root = stage.group()
  const scene = makeScene(stage, root)
  const whyG = stage.group()

  let round: Fair | null = null
  let work: w.Work | null = null
  let looks: Look[] = []
  let high: number[] = []
  let spots: Spot[] = []
  let grip: Grip | null = null
  let over: number | null = null
  let picked: Seen['picked'] = null
  let string = 0
  let stale = true
  let clock = 0
  /** Until the plot opens by itself. */
  let opens = Infinity
  /** What is left of the glow on its tab, in seconds. */
  let glows = 0
  let missed: w.Work | null = null
  let show: Show | null = null

  const now = (): Fair => {
    if (!round) throw new Error('no round')
    return round
  }
  const made = (): w.Work => {
    if (!work) throw new Error('no round')
    return work
  }
  let kept: { key: string; plan: Plan } | null = null
  function p(): Plan {
    const at = shop.at()
    const { left, top, right: r, bottom } = at.view
    const key = [now().id, high.join(''), left, top, r, bottom].join()
    if (kept?.key !== key) kept = { key, plan: plan(at, now(), high) }
    return kept.plan
  }
  const live = (): boolean => shop.live() && round !== null && show === null
  const dp = (): number => shop.at().view.dp

  // ── where the plants are ──
  const goal = (i: number): Spot =>
    made().at === i ? rulerSpot(p()) : standSpot(p(), looks, i, now().given)
  /** In hand it is as big as it would be there: small over the stand and full size at the ruler. */
  function heldSpot(g: Grip): Spot {
    const { bench, stand } = p()
    const from = standSpot(p(), looks, g.i, now().given)
    const x = g.finger.x + g.by.x
    const inch = growing((x - from.x) / Math.max(1, bench.rim.x - from.x), stand.inch, bench.inch)
    const start = made().at === g.i ? bench.inch : stand.inch
    return { x, y: g.finger.y + (g.by.y * inch) / start - g.up * 20 * dp(), inch }
  }
  function boxOf(i: number): Rect {
    const s = spots[i] ?? goal(i)
    const look = looks[i]
    const pot = look ? POTS[look.size] : POTS[0]
    const k = s.inch / BASE
    const tall = ((now().heights[i] ?? 0) * s.inch) / INCH
    const wide = Math.max(pot[0], 60) * k
    return rect(s.x - wide / 2, s.y - tall, wide, tall + pot[1] * k)
  }

  // ── drawing ──
  const heldNow = (): Held =>
    grip?.moved
      ? {
          what: grip.what,
          i: grip.i,
          at:
            grip.what === 'plant'
              ? grip.finger
              : {
                  x: grip.finger.x,
                  y: grip.finger.y - grip.up * (grip.what === 'letter' ? 30 : 26) * dp(),
                },
        }
      : null
  function seen(): Seen {
    // In steps, so that what glows is not drawn again in every frame.
    const beat = shop.calm ? 0.6 : Math.round((0.5 + 0.5 * Math.sin(clock * 4.4)) * 8) / 8
    return {
      fair: now(),
      work: show?.work ?? made(),
      looks,
      spots: show?.spots ?? spots,
      held: heldNow(),
      over,
      picked,
      string: show ? show.string : string,
      pulse: beat,
      next: waitsForPlot(),
      // It swells and goes again, in steps.
      glow: Math.round(Math.sin((glows / GLOWS) * Math.PI) * 10) / 10,
      poses: show?.poses ?? NOBODY,
      ticks: show?.ticks ?? NOTHING,
      ended: show !== null,
      chew: shop.calm ? 0 : Math.round(clock * 12) * 0.42,
    }
  }
  function draw(): void {
    stale = false
    if (!round) return
    scene.draw(seen(), p())
  }
  const waitsForPlot = (): boolean => {
    const f = now()
    const m = made()
    return (
      show === null &&
      (f.plot === 'empty' || f.plot === 'given') &&
      m.tab === 'stand' &&
      w.allWritten(f, m) &&
      !w.allPlotted(m)
    )
  }

  // ── keys ──
  const key = (press: () => void): Key => stage.key('', press)
  const plantKeys = LETTERS.map((_, i) =>
    key(() => {
      tapPlant(i)
    }),
  )
  const lineKeys = LETTERS.map((_, i) =>
    key(() => {
      tapLine(i)
    }),
  )
  const wholeKeys = Array.from({ length: 7 }, (_, i) =>
    key(() => {
      press('w', i)
    }),
  )
  const partKeys = Array.from({ length: 7 }, (_, i) =>
    key(() => {
      press('p', i + 1)
    }),
  )
  const tabKeys = (['stand', 'plot'] as const).map((tab) => ({
    tab,
    key: key(() => {
      turn(tab)
    }),
  }))
  const letterKeys = LETTERS.map((_, i) =>
    key(() => {
      tapLetter(i)
    }),
  )
  const markKeys = Array.from({ length: 17 }, (_, i) =>
    key(() => {
      if (picked?.what === 'letter') plot(picked.i, INCH + i)
    }),
  )
  const sumKeys = [0, 1].map((i) =>
    key(() => {
      tapSum(i)
    }),
  )
  const prizeKeys = [0, 1].map((r) =>
    key(() => {
      tapPrize(r)
    }),
  )
  function placeKeys(): void {
    const [f, m, q] = [now(), made(), p()]
    const on = live()
    const lit = w.litOf(f, m)
    const slot = w.litSlot(f, m)
    const ribbon = picked?.what === 'ribbon' ? picked.i : null
    const letter = picked?.what === 'letter' ? picked.i : null
    const set = (k: Key, r: Rect | null | undefined, name: string, pressed?: boolean): void => {
      k.node.hidden = !on || !r
      k.on(on && !!r)
      if (r) k.at(r.x, r.y, r.w, r.h)
      k.name(name)
      if (pressed !== undefined) k.pressed(pressed)
    }
    const stands = f.level !== 5 && m.tab === 'stand'
    const asks = w.asksAmount(f, m)
    plantKeys.forEach((k, i) => {
      const there = f.level !== 5 && i >= f.given && i < f.heights.length
      // In the tray whoever isn't measured yet has a place, from where it goes to the ruler.
      const unknown = there && w.lineOf(f, m, i) === null ? q.tray?.cells[i]?.all : null
      set(
        k,
        !there ? null : stands ? boxOf(i) : unknown,
        ribbon !== null && stands ? NAME.give(f, ribbon, i) : NAME.plant(i),
        m.at === i,
      )
    })
    wholeKeys.forEach((k, i) => {
      set(k, lit ? q.keys[0]?.[i] : null, NAME.whole(i), slot.w === i)
    })
    partKeys.forEach((k, i) => {
      set(k, lit ? q.keys[1]?.[i] : null, NAME.part(i + 1), slot.p === i + 1)
    })
    lineKeys.forEach((k, i) => {
      const l = stands ? q.book.lines[i] : undefined
      set(k, l?.touch, NAME.line(i, w.lineOf(f, m, i), lit?.what === 'line' && lit.i === i))
    })
    for (const { tab, key: k } of tabKeys)
      set(k, q.tabs?.[tab === 'stand' ? 0 : 1], NAME.tab[tab], m.tab === tab)
    letterKeys.forEach((k, i) => {
      const there =
        i < f.heights.length && f.plot !== 'none' && f.plot !== 'all' && m.tab === 'plot'
      const free = there && !w.isFixed(f, i) && w.lineOf(f, m, i) !== null
      const seat = there ? seatsNow(seen(), q)[i] : null
      // With a ribbon in hand every letter on the plot is somebody who can get it.
      const gets = ribbon !== null && seat !== null && seat !== undefined
      set(
        k,
        seat && (free || gets)
          ? rect(seat.x - q.plot.w / 2, seat.y - seat.h / 2, q.plot.w, seat.h)
          : free
            ? q.tray?.cells[i]?.all
            : null,
        gets ? NAME.give(f, ribbon, i) : NAME.letter(i),
        letter === i,
      )
    })
    markKeys.forEach((k, i) => {
      const h = INCH + i
      set(
        k,
        letter === null
          ? null
          : rect(markX(q.plot, h) - q.plot.step / 2, q.plot.y - 24, q.plot.step, 48),
        letter === null ? '' : NAME.mark(letter, h),
      )
    })
    sumKeys.forEach((k, i) => {
      const s = f.level === 5 || asks ? q.sums[i] : undefined
      set(
        k,
        s?.touch,
        ribbon !== null && f.level === 5 ? NAME.give(f, ribbon, i) : NAME.sum(f, i, m.sums[i]),
        lit?.what === 'sum' && lit.i === i,
      )
    })
    prizeKeys.forEach((k, r) => {
      const card = q.prizes[r]
      set(k, card?.all, card ? NAME.ribbon(f, r) : '', ribbon === r)
      k.on(on && !!card && w.ribbonsLit(f, m))
    })
  }

  // ── moves ──
  /** Whether the plot was what came next before this move too, or was open. */
  let waited = false
  /** `full`: this wrote the half of a line that was missing, so that nobody is still looking for it. */
  function set(next: w.Work, said: string, full = false): void {
    work = next
    over = null
    opens = Infinity
    const waits = waitsForPlot()
    if (waits && !waited) glows = GLOWS
    // Coming back from the plot is no news.
    waited = waits || next.tab === 'plot'
    if (waits && full) opens = OPENS
    refresh()
    shop.changed()
    if (said) shop.say(said)
    stage.wake()
  }
  function refresh(): void {
    placeKeys()
    draw()
  }
  function bring(i: number): void {
    const m = made()
    picked = null
    if (m.at !== i) {
      string = 0
      shop.play('stone')
    } else shop.play('tick')
    set(w.bring(m, i), NAME.atRuler(i, now().heights[i] ?? 0))
    if (shop.calm) settle()
  }
  function tapPlant(i: number): void {
    if (!live()) return
    if (picked?.what === 'ribbon') give(picked.i, i)
    else bring(i)
  }
  function tapLine(i: number): void {
    if (!live() || i >= now().heights.length) return
    if (picked?.what === 'ribbon') give(picked.i, i)
    // Who was measured before is not on the stand.
    else if (i >= now().given) bring(i)
  }
  function press(half: 'w' | 'p', n: number): void {
    const [f, m] = [now(), made()]
    const lit = w.litOf(f, m)
    if (!live() || !lit) return
    shop.play('write')
    const next = w.press(f, m, half, n)
    const slot = w.litSlot(f, next)
    // A height that is written anew may want its other half changed as well. One put right on the way to the plot doesn't stop it.
    const full = w.isFull(slot) && (!w.isFull(w.litSlot(f, m)) || opens !== Infinity)
    const said = lit.what === 'sum' ? `${NAME.sum(f, lit.i, slot)}.` : NAME.wrote(lit.i, slot)
    set(next, said, full)
  }
  function turn(tab: w.Work['tab']): void {
    if (!live() || made().tab === tab) return
    picked = null
    shop.play('card')
    set(w.turnTo(made(), tab), '')
  }
  function tapSum(i: number): void {
    if (!live()) return
    if (picked?.what === 'ribbon' && now().level === 5) {
      give(picked.i, i)
      return
    }
    shop.play('lift')
    set(w.light(made(), i), `${NAME.sum(now(), i, made().sums[i])}.`)
  }
  function tapPrize(r: number): void {
    const [f, m] = [now(), made()]
    if (!live() || !w.ribbonsLit(f, m) || r >= f.ribbons) return
    picked = picked?.what === 'ribbon' && picked.i === r ? null : { what: 'ribbon', i: r }
    shop.play('lift')
    shop.begun()
    refresh()
    if (picked) shop.say(NAME.held(f, r))
  }
  function give(r: number, who: number): void {
    picked = null
    shop.play('bell')
    shop.play('peg')
    set(w.pin(made(), r, who), NAME.given(now(), r, who))
  }
  function tapLetter(i: number): void {
    const [f, m] = [now(), made()]
    if (!live() || m.tab !== 'plot') return
    if (picked?.what === 'ribbon' && m.plot[i] !== null) {
      give(picked.i, i)
      return
    }
    if (w.isFixed(f, i) || w.lineOf(f, m, i) === null) return
    const same = picked?.what === 'letter' && picked.i === i
    shop.play('lift')
    picked = same ? null : { what: 'letter', i }
    refresh()
    if (picked) shop.say(NAME.taken(i))
  }
  function plot(i: number, h: number | null): void {
    if (!live()) return
    picked = null
    shop.play(h === null ? 'back' : 'peg')
    set(w.plotAt(made(), i, h), h === null ? NAME.home : NAME.over(i, h))
  }

  // ── a finger ──
  /** What is nearest to a finger, of all that can be taken there. */
  function under(a: Point): Omit<Grip, 'finger' | 'moved' | 'far' | 'up'> | null {
    const [f, m, q] = [now(), made(), p()]
    const all: { what: Grip['what']; i: number; d: number; by: Point }[] = []
    const add = (what: Grip['what'], i: number, r: Rect, first = 0): void => {
      all.push({ what, i, d: away(r, a) - first, by: { x: 0, y: 0 } })
    }
    if (w.ribbonsLit(f, m))
      q.prizes.forEach((prize, r) => {
        const who = m.pins[r]
        if (who === null || who === undefined) add('ribbon', r, prize.all)
        for (const at of badgesOf(r)) add('ribbon', r, rect(at.x - 12, at.y - 12, 24, 30), 4)
      })
    if (f.level !== 5 && m.tab === 'stand')
      f.heights.forEach((_, i) => {
        if (i < f.given) return
        const s = spots[i] ?? goal(i)
        all.push({ what: 'plant', i, d: away(boxOf(i), a), by: { x: s.x - a.x, y: s.y - a.y } })
      })
    if (q.tray && m.tab === 'plot') {
      const seats = seatsNow(seen(), q)
      f.heights.forEach((_, i) => {
        if (w.isFixed(f, i) || w.lineOf(f, m, i) === null) return
        const seat = seats[i]
        if (seat)
          add('letter', i, rect(seat.x - q.plot.w / 2, seat.y - seat.h / 2, q.plot.w, seat.h))
        const cell = q.tray?.cells[i]
        if (cell && m.plot[i] === null) add('letter', i, cell.all)
      })
    }
    const best = all.sort((x, y) => x.d - y.d)[0]
    return best && best.d < TAKE * dp() ? best : null
  }
  /** Where a ribbon that has been given can be taken again. */
  function badgesOf(r: number): Point[] {
    const [f, m, q] = [now(), made(), p()]
    const who = m.pins[r]
    if (who === null || who === undefined) return []
    if (f.level === 5) {
      const s = q.sums[who]
      return s ? [teamBadgeAt(s)] : []
    }
    const out: Point[] = []
    const line = m.tab === 'stand' ? q.book.lines[who] : undefined
    if (line) out.push(line.pin)
    if (m.tab === 'plot') {
      const seat = badgeAt(seatsNow(seen(), q), who, q.plot)
      if (seat) out.push(seat)
    } else {
      const [s, look] = [spots[who], looks[who]]
      if (s && look) {
        const [x, y] = hookOf(look.size, m.at === who)
        const k = s.inch / BASE
        out.push({ x: s.x + x * k, y: s.y + y * k })
      }
    }
    return out
  }
  /** Who a ribbon in hand would go to: whoever it is seen over, or the finger is. A tap has only the finger. */
  function whoUnder(a: Point, tapped = false): number | null {
    const [f, m, q] = [now(), made(), p()]
    const seenAt = { x: a.x, y: a.y - 26 * dp() }
    const far = (r: Rect): number =>
      tapped ? away(r, a) : Math.min(away(r, seenAt), away(r, a) + 10 * dp())
    const all: { i: number; d: number }[] = []
    if (f.level === 5) q.sums.forEach((s, i) => all.push({ i, d: far(s.all) }))
    else {
      if (m.tab === 'stand') q.book.lines.forEach((l, i) => all.push({ i, d: far(l.all) }))
      const seats = m.tab === 'plot' ? seatsNow(seen(), q) : []
      f.heights.forEach((_, i) => {
        const seat = seats[i]
        if (seat)
          all.push({
            i,
            d: far(rect(seat.x - q.plot.w / 2, seat.y - seat.h / 2, q.plot.w, seat.h)),
          })
        if (m.tab === 'stand' && i >= f.given) all.push({ i, d: far(boxOf(i)) })
      })
    }
    const best = all.sort((x, y) => x.d - y.d)[0]
    return best && best.d < DROP * dp() ? best.i : null
  }
  const nearRuler = (g: Grip): boolean => {
    const { bay, ruler } = p().bench
    const all = rect(bay.x, bay.y, right(ruler) - bay.x, bay.h)
    const s = heldSpot(g)
    return Math.min(away(all, g.finger), away(all, s)) < DROP * dp()
  }
  const finger: Finger = {
    atOnce: true,
    down(a) {
      grip = null
      if (!live()) return
      const it = under(a)
      if (it) grip = { ...it, finger: a, moved: false, far: false, up: 0 }
    },
    move(a, start) {
      if (!grip) return
      grip.finger = a
      if (!grip.moved) {
        grip.moved = true
        if (shop.calm) grip.up = 1
        if (grip.what === 'plant' && made().at === grip.i) string = 0
      }
      // What a tap would do is still to be done until then.
      if (!grip.far && Math.hypot(a.x - start.x, a.y - start.y) > STRAY * dp()) {
        grip.far = true
        picked = null
        opens = Infinity
        shop.play('lift')
        shop.begun()
      }
      if (grip.what === 'plant') spots[grip.i] = heldSpot(grip)
      const was = over
      if (grip.what === 'ribbon') over = whoUnder(a)
      if (grip.what === 'letter') {
        const { paper } = p().plot
        over =
          away(paper, a) < DROP * dp() && !inside(p().frame.tray, a) ? nearest(p().plot, a.x) : null
      }
      if (grip.far && over !== was && over !== null)
        shop.play(grip.what === 'letter' ? 'tick' : 'hover')
      stale = true
    },
    up(a, far) {
      const g = grip
      grip = null
      over = null
      if (!live()) return
      if (far) {
        picked = null
        if (g) drop(g, a)
        return
      }
      // What had left its place with the finger goes back there, and it is a tap as any other.
      if (g?.moved) stale = true
      tap(a, g)
      if (g?.moved && shop.calm) settle()
    },
    cancel() {
      if (!grip) return
      grip = null
      over = null
      if (live()) refresh()
    },
  }
  function back(): void {
    shop.play('back')
    refresh()
    stage.wake()
  }
  function drop(g: Grip, a: Point): void {
    const m = made()
    g.finger = a
    if (g.what === 'plant') {
      if (nearRuler(g)) bring(g.i)
      else if (m.at === g.i) {
        shop.play('back')
        set({ ...m, at: null }, NAME.home)
      } else back()
    } else if (g.what === 'ribbon') {
      const who = whoUnder(a)
      if (who === null) back()
      else give(g.i, who)
    } else {
      const { plot: q, frame } = p()
      if (away(q.paper, a) < DROP * dp() && !inside(frame.tray, a)) plot(g.i, nearest(q, a.x))
      else if (m.plot[g.i] !== null && inside(frame.tray, a)) plot(g.i, null)
      else back()
    }
    if (shop.calm) settle()
  }
  function tap(a: Point, g: Grip | null): void {
    const [f, m, q] = [now(), made(), p()]
    const by = 3 * dp()
    const hit = (r: Rect | null | undefined, more = by): boolean => !!r && inside(r, a, more)
    if (picked?.what === 'ribbon') {
      const { i } = picked
      const who = whoUnder(a, true)
      if (who !== null && !hit(q.prizes[i]?.all, 0)) {
        give(i, who)
        return
      }
    }
    if (picked?.what === 'letter' && hit(q.plot.paper, 0) && g?.what !== 'letter') {
      plot(picked.i, nearest(q.plot, a.x))
      return
    }
    if (w.litOf(f, m))
      for (const [k, list] of q.keys.entries()) {
        const i = list.findIndex((r) => hit(r))
        if (i >= 0) {
          press(k ? 'p' : 'w', k ? i + 1 : i)
          return
        }
      }
    const prize = q.prizes.findIndex((c) => hit(c.all))
    if (prize >= 0) {
      tapPrize(prize)
      return
    }
    const tab = q.tabs?.findIndex((r) => hit(r)) ?? -1
    if (tab >= 0) {
      turn(tab ? 'plot' : 'stand')
      return
    }
    const sum = f.level === 5 ? q.sums.findIndex((s) => hit(s.touch)) : -1
    if (sum >= 0) {
      tapSum(sum)
      return
    }
    if (g?.what === 'letter') {
      tapLetter(g.i)
      return
    }
    if (m.tab === 'plot') {
      const cell = q.tray?.cells.findIndex((c) => hit(c?.all, 0)) ?? -1
      if (cell >= 0 && w.lineOf(f, m, cell) === null) {
        bring(cell)
        return
      }
    }
    if (f.level !== 5 && m.tab === 'stand' && hit(q.book.all, 0)) {
      const line = q.book.lines.findIndex((l) => hit(l.touch, 0))
      if (line >= 0) tapLine(line)
      return
    }
    if (g?.what === 'plant') tapPlant(g.i)
    else if (picked) {
      picked = null
      refresh()
    }
  }
  /** Everything at once where it is going. */
  function settle(): void {
    if (!round) return
    spots = round.heights.map((_, i) => goal(i))
    string = made().at === null ? 0 : 1
    refresh()
  }

  return {
    begin(next, was) {
      round = next
      work = w.read(next, was) ?? w.fresh(next)
      ;({ looks, high } = looksOf(next, shop.looks()))
      grip = null
      over = null
      picked = null
      missed = null
      show = null
      opens = Infinity
      glows = 0
      waited = waitsForPlot()
      kept = null
      spots = []
      string = work.at === null ? 0 : 1
      patch(whyG, '')
      scene.fade(1)
      scene.forget()
    },
    opening: () => (round ? OPENINGS[round.level] : OPENING),
    foot: () => (round && work ? footOf(round, work) : REAL.foot),
    told: () => (round ? NAME.job(round) : ''),
    work: () => work,
    ready: () => round !== null && work !== null && w.ready(round, work),
    again: () => missed,
    submit(): Judged {
      const [f, m] = [now(), made()]
      grip = null
      picked = null
      over = null
      const v = w.judge(f, m)
      const good = v.how === 'right'
      missed = good ? null : w.mend(m, v)
      spots = f.heights.map((_, i) => goal(i))
      const best = winners(f)[0] ?? 0
      const line = {
        right: () => (f.level === 5 ? SAYS.more(best) : SAYS.wins(best)),
        height: () => SAYS.height('i' in v ? v.i : 0),
        plot: () => SAYS.plot('i' in v ? v.i : 0),
        total: () => SAYS.total('i' in v ? v.i : 0),
        ribbon: () => SAYS.taller,
        amount: () => SAYS.amount,
        team: () => SAYS.team,
      }[v.how]()
      const next = beginShow({
        fair: f,
        work: m,
        verdict: v,
        looks,
        plan: p,
        shop,
        scene,
        whyG,
        stand: (i) => standSpot(p(), looks, i, now().given),
        dirty: () => {
          stale = true
        },
      })
      show = next
      placeKeys()
      const told = NAME.end(f, m, v)
      return {
        right: good,
        line,
        steps: next.steps,
        ...(told ? { told } : {}),
        ...(good ? {} : { again: CHANGE }),
      }
    },
    finger,
    layout() {
      grip = null
      over = null
      if (!round || !work) return
      if (show) {
        spots = round.heights.map((_, i) => goal(i))
        show.layout()
        placeKeys()
        draw()
        return
      }
      settle()
    },
    /** What the round needs that has no words in it: the plant at the ruler, and the glass. */
    reads() {
      const m = made()
      const { bench, plot: q, frame } = p()
      if (now().level === 5 || m.tab === 'plot') {
        // Its letters and its numbers. There is room over them.
        const up = 3 * (q.h + 2) + POINT
        return [
          rect(q.paper.x, q.y - up, q.paper.w, up),
          rect(q.paper.x, q.y, q.paper.w, 50),
          ...(p().tray ? [frame.tray] : []),
        ]
      }
      return [bench.bay, bench.ruler, bench.lens, frame.ledger]
    },
    frame(dt, t) {
      if (!round || !work) return false
      clock = t
      let going = false
      if (show) {
        if (stale) draw()
        return show.frame(dt)
      }
      if (grip?.moved && grip.up < 1) {
        grip.up = Math.min(1, near(grip.up, 1, dt, 16) + 0.01)
        if (grip.what === 'plant') spots[grip.i] = heldSpot(grip)
        going = stale = true
      }
      for (const [i, s] of spots.entries()) {
        if (grip?.moved && grip.what === 'plant' && grip.i === i) continue
        const to = goal(i)
        if (Math.hypot(to.x - s.x, to.y - s.y) + Math.abs(to.inch - s.inch) < 0.4) {
          spots[i] = to
          continue
        }
        const go = (a: number, b: number): number => near(a, b, dt, 13)
        spots[i] = { x: go(s.x, to.x), y: go(s.y, to.y), inch: go(s.inch, to.inch) }
        going = stale = true
      }
      const here = work.at
      const there = here !== null && !(grip?.moved && grip.what === 'plant' && grip.i === here)
      const s = here === null ? undefined : spots[here]
      if (there && s && string < 1 && Math.hypot(s.x - goal(here).x, s.y - goal(here).y) < 3) {
        if (string === 0) shop.play('snap')
        string = Math.min(1, string + dt * 4)
        going = stale = true
      }
      if (opens !== Infinity) {
        going = true
        opens -= dt
        if (opens <= 0) {
          opens = Infinity
          if (waitsForPlot() && !grip) turn('plot')
        }
      }
      if (glows > 0) {
        glows = Math.max(0, glows - dt)
        going = stale = true
      }
      if (!going) placeOnce()
      // What waits to be done glows, and the goat chews.
      const m = work
      const waits =
        !shop.calm &&
        (round.level === 5 ||
          (m.at === null && m.lines.every((l) => l === null)) ||
          (w.ribbonsLit(round, m) && m.pins.some((x) => x === null)))
      if (stale || waits) draw()
      return going || waits
    },
    hint() {
      if (!round || !work || grip || work.at !== null) return null
      const q = p()
      const s = spots[0] ?? goal(0)
      const look = looks[0]
      const pot = look ? potFoot(look, s.inch) : 20
      return [
        { x: s.x, y: s.y + pot * 0.6 },
        { x: q.bench.rim.x, y: q.bench.rim.y + 30 },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
  /** The plants' keys go with them. */
  function placeOnce(): void {
    if (live())
      for (const [i, k] of plantKeys.entries())
        if (!k.node.hidden) {
          const r = boxOf(i)
          k.at(r.x, r.y, r.w, r.h)
        }
  }
}
const NOBODY: ReadonlyMap<number, Pose> = new Map()
const NOTHING: ReadonlySet<number> = new Set()

export const SCIENCE: Kind<Fair> = {
  name: 'Science Fair',
  keeper: ['percy', 'Percy'],
  cast: CAST,
  opening: OPENING,
  stays: true,
  firstTry: true,
  reads: (f, work) => w.read(f, work) !== null,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  story: { ...REAL, panels: REAL.panels.map((c, i) => ({ ...c, art: PICTURES[i] ?? '' })) },
  fit,
  place,
  room,
  make,
}
