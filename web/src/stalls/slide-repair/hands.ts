// A finger in Slide Repair: what it takes, where that goes, and what a tap does (specs/stalls/w04-slide-repair.md SR-03 to SR-06).
import type { Finger, Point } from '../../town-games/stage.ts'
import type { Rect, Shop } from '../shop/kind.ts'
import { DROP, type Desk, type Grip } from './desk.ts'
import { dirOf, gap, go, knobOf } from './ground.ts'
import { away, inside, offLine } from './pen.ts'
import * as w from './rounds.ts'
import { gripAt } from './scene.ts'
import { GRIP, gripOn, spotOf } from './spots.ts'
import { keep, knobAt, offBody } from './tool.ts'
import { NAME } from './words.ts'

/** FR-04: how far from a thing it can still be taken, in dp. */
const TAKE = 16
/** How far over the finger what is in hand comes, in dp. */
const LIFT = 18

export function hands(shop: Shop, desk: Desk, refresh: () => void) {
  const { d, now, made, p, live, dp, corners } = desk
  const { lay, keepTool, goal, done, heard, dock, turnTo, nextSide } = desk
  const { give, tapPiece, turnTab, pull, bendTo, nudge } = desk
  const near1 = (c: Point, a: Point, r: number): number => Math.max(0, gap(c, a) - r)
  function under1(a: Point): Omit<Grip, 'finger' | 'moved' | 'up' | 'start'> | null {
    const [s, m, q] = [now(), made(), p()]
    const g = q.ground
    const turn = d.tool.turn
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
      const k = knobAt(d.tool, g.r)
      // The nearest, and of two that are both under the finger the smaller one.
      all.push({ what: 'knob', i: 0, d: near1(k, a, knobOf(g.r).r) - 3, c: k })
      all.push({ what: 'tool', i: 0, d: offBody(d.tool, g.r, a), c: d.tool })
      const c = s.job === 'build' ? gripAt(g, s) : null
      if (c) all.push({ what: 'grip', i: 0, d: near1(c, a, GRIP) - 4, c })
      q.on.cards.forEach((r, i) => all.push({ what: 'piece', i, d: away(r, a) - 1, c: a }))
    }
    const best = all.sort((x, y) => x.d - y.d)[0]
    if (!best || best.d >= TAKE * dp()) return null
    return { what: best.what, i: best.i, turn, by: { x: best.c.x - a.x, y: best.c.y - a.y } }
  }
  function moveTool(g: Grip): void {
    const f = p().ground
    const raw = {
      x: g.finger.x + g.by.x,
      y: g.finger.y + g.by.y - g.up * LIFT * dp(),
      turn: d.tool.turn,
    }
    const spots = corners().map((_, i) => ({ i, d: gap(spotOf(f, i), raw) }))
    const best = spots.sort((a, b) => a.d - b.d)[0]
    const was = d.on
    d.on = best && best.d < DROP * dp() ? best.i : null
    d.tool = d.on === null ? keep(raw, f.r, f.scene) : { ...spotOf(f, d.on), turn: d.tool.turn }
    if (d.on !== was) shop.play(d.on === null ? 'lift' : 'peg')
    d.stale = true
  }
  const finger: Finger = {
    atOnce: true,
    down(a) {
      d.grip = null
      if (!live()) return
      const it = under1(a)
      if (it) d.grip = { ...it, start: a, finger: a, moved: false, up: shop.calm ? 1 : 0 }
    },
    move(a) {
      const g = d.grip
      if (!g || !live()) return
      g.finger = a
      if (!g.moved) {
        g.moved = true
        d.opens = Infinity
        if (g.what === 'piece' || g.what === 'tool') shop.play('lift')
        shop.begun()
      }
      const f = p().ground
      if (g.what === 'tool') moveTool(g)
      else if (g.what === 'knob') turnTo(g.turn + dirOf(d.tool, a) - dirOf(d.tool, g.start), true)
      else if (g.what === 'grip') {
        const to = { x: a.x + g.by.x, y: a.y + g.by.y }
        if (made().bench) {
          const way = dirOf(f.bench.at, to)
          // Under the table it stays at the end it was nearer to.
          bendTo(way > 270 ? w.TIGHTEST : Math.min(w.STRAIGHT, way))
        } else pullTo(to)
      }
      d.stale = true
    },
    up(a, far) {
      const g = d.grip
      d.grip = null
      if (!live()) return
      if (!g || !far) {
        if (g?.what === 'tool' && g.moved) lay()
        tap(a, g)
        d.stale = true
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
      else done(made().bench ? NAME.bent(made().bend) : NAME.pulled(d.on === 0, made().steep))
    },
    cancel() {
      if (!d.grip) return
      const g = d.grip
      d.grip = null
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
        const way = dirOf(f.bench.at, a)
        if (gap(a, f.bench.at) > f.bench.r * 0.5 && way <= w.STRAIGHT) bendTo(way)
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
    if (spot && spot.d < DROP * dp() && d.on !== spot.i) {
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
    const c = d.on === null ? undefined : all[d.on]
    if (c && gap(d.tool, a) > 20 * dp()) {
      const way = dirOf(d.tool, a)
      const side = [c.a, c.a + c.deg].toSorted((x, y) => w.apart(way, x) - w.apart(way, y))[0] ?? 0
      if (w.apart(way, side) < 13) turnTo(side, true)
    }
  }

  return { finger, moveTool }
}
