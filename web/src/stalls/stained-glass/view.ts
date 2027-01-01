// Stained Glass up close (specs/stalls/w04-stained-glass.md): glass from a tray, put into a window so that its halves match across a
// fold line, which the player turns at one level. What is seen of it is in scene.ts, and its keys are in keys.ts.
import { CAST } from '../../places/compass-point/cast.js'
import type { Finger } from '../../town-games/stage.ts'
import type { Judged, Kind, Shop, ShopGame } from '../shop/kind.ts'
import { cellUnder, dropAt, from, onKnob, pieceAt, stopAt, turnTo } from './hands.ts'
import { keysOf } from './keys.ts'
import { art } from './lessons.ts'
import { colorOf, type Fold } from './panes.ts'
import { barOf, cellAt, fit, foldAt, place, plan, type Plan } from './plan.ts'
import { PICTURES } from './real.ts'
import { room } from './room.ts'
import {
  apart,
  back,
  complete,
  halves,
  nothing,
  open,
  put,
  read,
  ROUNDS,
  turned,
  type Job,
  type Work,
} from './rounds.ts'
import { blush, layersOf, moveOn, sceneOf, settle, type Scene } from './scene.ts'
import { result, still } from './show.ts'
import { CHANGE, footOf, GO, LESSONS, lineOf, NAME, OPENING, openingOf, REAL } from './words.ts'

/** The next way of the line, as a tap on the knob goes. */
const NEXT: Readonly<Record<Fold, Fold>> = { 0: 45, 45: 90, 90: 135, 135: 0 }

function make(shop: Shop): ShopGame<Job> {
  const { stage } = shop
  const paint = layersOf(stage)
  let round: Job | null = null
  let s: Scene = sceneOf({ fold: null, at: [], turns: [] }, 0)
  let missedWork: Work | null = null
  let stale = false

  const now = (): Job => {
    if (!round) throw new Error('no round')
    return round
  }
  let kept: { key: string; plan: Plan } | null = null
  function p(): Plan {
    const l = shop.at()
    const { view: v, shape } = l
    const key = [now().id, shape, v.left, v.right, v.top, v.bottom, ...Object.values(v.safe)].join()
    if (kept?.key !== key) kept = { key, plan: plan(l, now()) }
    return kept.plan
  }
  const can = (): boolean => shop.live() && round !== null && !s.ended
  const turns = (): boolean => now().start !== null
  const inWindow = (i: number): boolean => (s.work.at[i] ?? null) !== null
  function draw(): void {
    stale = false
    if (round) paint(s, round, p())
  }
  const keys = keysOf(stage, {
    turn: () => {
      turnLine(NEXT[s.work.fold ?? 0])
    },
    slot: (i) => {
      if (can() && inWindow(i)) takeBack(i)
      else tap(i)
    },
    cell: (k) => {
      tapCell(k)
    },
  })
  const placeKeys = (): void => {
    keys(s, now(), p(), can())
  }

  // ── moves ──
  function after(said: string): void {
    if (shop.calm) settle(s, now(), p())
    placeKeys()
    draw()
    shop.changed()
    if (said) shop.say(said)
    stage.wake()
  }
  function lay(i: number, k: number): void {
    s.picked = null
    if (s.work.at[i] === k) {
      after('')
      return
    }
    s.work = put(s.work, i, k)
    shop.play('peg')
    after(NAME.placed(now(), s.work, i))
  }
  function takeBack(i: number): void {
    s.picked = null
    s.work = back(s.work, i)
    shop.play('back')
    after(NAME.placed(now(), s.work, i))
  }
  /** SW-04, SW-23: a tap on a piece, wherever it is. */
  function tap(i: number): void {
    if (!can()) return
    const j = now()
    shop.begun()
    if (halves(j)) {
      s.work = turned(s.work, i)
      s.picked = i
      const at = s.seen[i]
      if (at && !shop.calm) s.seen[i] = { ...at, spin: at.spin - 90 }
      shop.play('tick')
      after(NAME.picked(j, s.work, i))
    } else if (inWindow(i)) takeBack(i)
    else if (s.picked === i) {
      s.picked = null
      shop.play('back')
      after(NAME.placed(j, s.work, i))
    } else {
      s.picked = i
      shop.play('lift')
      after(NAME.picked(j, s.work, i))
    }
  }
  function tapCell(k: number): void {
    if (!can()) return
    const i = s.work.at.indexOf(k)
    if (i >= 0) tap(i)
    else if (s.picked !== null && open(now(), k)) lay(s.picked, k)
  }
  /** SW-05. `to`: where the bar comes to rest, which for a level line is at either side. */
  function turnLine(fold: Fold, to = barOf(fold)): void {
    if (!can() || !turns() || (s.work.fold === fold && s.rest === to)) return
    shop.begun()
    s.work = { ...s.work, fold }
    s.rest = to
    shop.play('snap')
    after(NAME.isNow(fold))
  }

  // ── a finger ──
  const finger: Finger = {
    atOnce: true,
    down(a) {
      s.held = null
      s.turning = null
      if (!can()) return
      const q = p()
      const i = pieceAt(q, s.work, a)
      if (onKnob(q, s.deg, a) && (i === null || cellUnder(q, a) === null)) {
        s.turning = { moved: false }
        shop.begun()
        stale = true
        return
      }
      if (i !== null) {
        s.held = { i, p: a, was: s.work, moved: false }
        shop.begun()
        stale = true
        return
      }
      const l = q.lizard
      if (l && Math.hypot(l.x - a.x, l.y - 34 * l.k - a.y) < 52 * l.k) {
        blush(s)
        shop.play('boing')
        stale = true
        stage.wake()
      }
    },
    move(a) {
      const q = p()
      if (s.turning) {
        s.turning.moved = true
        s.deg = turnTo(q, a)
        const fold = foldAt(s.deg)
        s.rest = Math.round(s.deg / 45) * 45
        if (fold !== s.work.fold) {
          s.work = { ...s.work, fold }
          shop.play('tick')
        }
        stale = true
        return
      }
      const { held } = s
      if (!held) return
      if (!held.moved) {
        held.moved = true
        s.picked = null
        s.work = back(s.work, held.i)
        shop.play('lift')
        placeKeys()
      }
      const was = dropAt(q, now(), held.p)
      held.p = a
      const k = dropAt(q, now(), a)
      if (k !== null && k !== was) shop.play('hover')
      stale = true
    },
    up(a, far) {
      const { turning, held } = s
      s.turning = null
      s.held = null
      if (!can()) return
      if (turning) {
        const { fold } = s.work
        if (fold === null) return
        if (turning.moved && far) {
          shop.play('snap')
          after(NAME.isNow(fold))
        } else turnLine(NEXT[fold])
        return
      }
      if (!held) {
        if (far) return
        const q = p()
        const k = cellUnder(q, a)
        const stop = stopAt(q, a)
        if (k !== null) tapCell(k)
        else if (stop !== null) turnLine(foldAt(stop), stop)
        else if (s.picked !== null) {
          const slot = q.slots[s.picked]
          if (slot && from(slot, a) < 16 && inWindow(s.picked)) takeBack(s.picked)
        }
        return
      }
      if (!held.moved || !far) {
        s.work = held.was
        tap(held.i)
        return
      }
      const k = dropAt(p(), now(), a)
      if (k === null) takeBack(held.i)
      else lay(held.i, k)
    },
    // What was taken away hasn't been done.
    cancel() {
      if (s.held) s.work = s.held.was
      s.held = null
      const { turning } = s
      s.turning = null
      if (turning && s.work.fold !== null && can()) shop.changed()
      if (!round || s.ended) return
      placeKeys()
      stale = true
    },
  }

  return {
    begin(next, was) {
      round = next
      const work = read(was, next) ?? nothing(next)
      s = { ...sceneOf(work, barOf(work.fold ?? next.folds[0] ?? 0)), coat: s.coat }
      missedWork = null
      kept = null
    },
    opening: () => (round ? openingOf(round) : OPENING),
    foot: () => (round ? footOf(round) : REAL.foot),
    told: () => (round ? NAME.job(round, s.work) : ''),
    work: () => s.work,
    ready: () => round !== null && complete(s.work),
    called: () => ({ submit: GO }),
    again: () => missedWork,
    submit(): Judged {
      const j = now()
      const { work } = s
      const right = apart(j, work).length === 0
      s = { ...s, held: null, picked: null, turning: null, ended: true, show: still() }
      missedWork = right ? null : work
      settle(s, j, p())
      placeKeys()
      draw()
      return {
        right,
        line: lineOf(j, work),
        steps: result(
          j,
          work,
          s.show,
          () => {
            stale = true
          },
          shop.play,
        ),
        told: NAME.end(j, work),
        ...(right ? {} : { again: CHANGE }),
      }
    },
    finger,
    layout() {
      // Nothing lies any more where a finger took hold of it.
      if (s.held) s.work = s.held.was
      s.held = null
      s.turning = null
      if (!round) return
      settle(s, round, p())
      placeKeys()
      draw()
    },
    frame(dt) {
      if (!round) return false
      const going = !s.ended && moveOn(s, p(), dt, shop.calm)
      if (going) stale = true
      if (stale) draw()
      return going
    },
    hint() {
      if (!round || s.held || s.picked !== null || s.work.at.some((k) => k !== null) || turns())
        return null
      const j = round
      const q = p()
      const slot = q.slots[0]
      const want = j.hand[0]
      const k = j.full.findIndex(
        (g, c) => open(j, c) && g !== '.' && want && colorOf(g) === colorOf(want),
      )
      if (!slot || k < 0) return null
      const r = cellAt(q.pane, k)
      return [
        { x: slot.x + slot.w / 2, y: slot.y + slot.h * 0.6 },
        { x: r.x + r.w / 2, y: r.y + r.h * 0.6 },
      ]
    },
    rest() {
      finger.cancel?.()
      s.picked = null
    },
  }
}
export const GLASS: Kind<Job> = {
  name: 'Stained Glass',
  keeper: ['vivienne', 'Vivienne'],
  cast: CAST,
  fit,
  place,
  opening: OPENING,
  reads: (job, work) => read(work, job) !== null,
  firstTry: true,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  story: { ...REAL, panels: REAL.panels.map((q, i) => ({ ...q, art: PICTURES[i] ?? '' })) },
  room,
  make,
}
