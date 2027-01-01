// Stained Glass up close (specs/stalls/w04-stained-glass.md): glass from a tray, put into a window so that its halves match across a
// fold line, which the player turns at one level.
import { CAST } from '../../places/compass-point/cast.js'
import { near, type Finger } from '../../town-games/stage.ts'
import { fade } from '../rope-and-tailor/ink.ts'
import type { Judged, Kind, Shop, ShopGame } from '../shop/kind.ts'
import { oval } from '../../town-games/draw.ts'
import { lit, TINT } from './glass.ts'
import {
  cellUnder,
  dropAt,
  from,
  goalOf,
  onKnob,
  pieceAt,
  turnTo,
  type Held,
  type Seen,
} from './hands.ts'
import { art } from './lessons.ts'
import { GREEN, SKINS } from './lizard.ts'
import { CELLS, colorOf, type Fold } from './panes.ts'
import { barOf, cellAt, fit, foldAt, knobAt, place, plan, type Plan } from './plan.ts'
import { PICTURES } from './real.ts'
import { room } from './room.ts'
import {
  apart,
  back,
  complete,
  halves,
  nothing,
  open,
  pieceOf,
  put,
  read,
  ROUNDS,
  turned,
  type Job,
  type Work,
} from './rounds.ts'
import {
  foldOver,
  glazed,
  lizard,
  missed,
  overIt,
  result,
  sign,
  still,
  sunshine,
  type Show,
} from './show.ts'
import { piece, trayArt } from './tray.ts'
import { bar, easel, knob, tag, windowSvg } from './window.ts'
import {
  CHANGE,
  footOf,
  GO,
  LESSONS,
  lineOf,
  NAME,
  OPENING,
  openingOf,
  REAL,
  two,
} from './words.ts'

const MOST = 8
/** The next way of the line, as a tap on the knob goes. */
const NEXT: Readonly<Record<Fold, Fold>> = { 0: 45, 45: 90, 90: 135, 135: 0 }

function make(shop: Shop): ShopGame<Job> {
  const { stage } = shop
  const layer = (): SVGGElement => stage.group()
  const [standG, sunG, windowG, trayG] = [layer(), layer(), layer(), layer()]
  const [restG, lineG, signG, lizardG, heldG] = [layer(), layer(), layer(), layer(), layer()]
  const drawn = new WeakMap<Element, string>()
  function set(g: Element, svg: string): void {
    if (drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }
  let round: Job | null = null
  let work: Work = { fold: null, at: [], turns: [] }
  let seen: Seen[] = []
  let held: Held | null = null
  let picked: number | null = null
  /** Where the bar is, from -90 to 90, and whether a finger has it. */
  let deg = 0
  let knobHeld: { moved: boolean } | null = null
  /** SW-08: how much of the knob and its name there is to see. */
  let shy = 1
  let ended = false
  let missedWork: Work | null = null
  let show: Show = still()
  let stale = false
  let coat = 0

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
  const can = (): boolean => shop.live() && round !== null && !ended
  const turns = (): boolean => now().start !== null
  const goal = (i: number): Seen => goalOf(p(), work, i, held)
  function settleAll(): void {
    seen = now().hand.map((_, i) => goal(i))
    if (work.fold !== null && !knobHeld) deg = barOf(work.fold)
  }

  // ── drawing ──
  function draw(): void {
    stale = false
    if (!round) return
    const j = round
    const q = p()
    const g = q.pane
    set(standG, easel(g))
    const good = ended && apart(j, work).length === 0
    set(sunG, sunshine(q, j, show))
    sunG.setAttribute('opacity', show.sun.toFixed(2))
    const away = work.at.map((k, i) => k !== null || (held?.i === i && held.moved))
    set(
      trayG,
      ended && show.why > 0
        ? ''
        : fade(ended ? 1 - Math.max(show.sun, show.marks) : 1, trayArt(q, away)),
    )
    set(signG, !ended ? '' : good ? sign(q, j, show) : missed(q, j, work, show))
    const eye = lookAt(q)
    set(
      lizardG,
      lizard(q, j, show, good, { eye, skin: coat ? { fill: SKINS[coat] ?? SKINS[0] } : GREEN }),
    )
    if (ended) {
      set(windowG, glazed(q, j, work, show))
      foldOver(windowG, q, j, work, show)
      set(restG, '')
      set(lineG, overIt(q, j, work, show))
      set(heldG, '')
      return
    }
    set(windowG, windowSvg(g, j.win) + lights(q))
    let rest = ''
    let moving = ''
    const sliding = (i: number): boolean => {
      const [s, to] = [seen[i], goal(i)]
      return !s || Math.hypot(s.x - to.x, s.y - to.y) > 1
    }
    seen.forEach((s, i) => {
      const mine = held?.i === i && held.moved
      const inWindow = (work.at[i] ?? null) !== null && !mine
      const svg = piece(pieceOf(j, work, i), s.x, s.y, s.s, {
        loose: !inWindow || sliding(i),
        lifted: mine || sliding(i),
        picked: picked === i,
        spin: s.spin,
      })
      if (mine || sliding(i)) moving += svg
      else rest += svg
    })
    set(restG, rest)
    const line = turns()
      ? bar(g, deg, true) + fade(shy, tag(g, deg, false) + knob(g, deg, knobHeld !== null))
      : j.folds.map((f) => bar(g, barOf(f), false)).join('') +
        fade(shy, tag(g, two(j) ? 0 : barOf(j.folds[0] ?? 0), two(j)))
    set(lineG, line)
    set(heldG, moving)
  }
  /** Where a piece that is held would go, or where the one that is picked can. */
  function lights(q: Plan): string {
    const j = now()
    if (held?.moved) {
      const k = dropAt(q, j, held.p)
      return k === null ? '' : lit(cellAt(q.pane, k))
    }
    if (picked === null) return ''
    const c = TINT[colorOf(j.hand[picked] ?? 'r')]
    let s = ''
    for (let k = 0; k < CELLS; k++) {
      if (!open(j, k) || work.at.includes(k)) continue
      const r = cellAt(q.pane, k)
      s += oval(r.x + r.w / 2, r.y + r.h / 2, r.w * 0.17, r.w * 0.17, {
        fill: '#fff',
        ink: c.deep,
        w: 3,
      })
    }
    return s
  }
  function lookAt(q: Plan): readonly [number, number] {
    const at = q.lizard
    const i = held?.i
    const s = i === undefined ? null : seen[i]
    if (!at || !s) return [-0.6, 0.1]
    const [dx, dy] = [s.x - at.x + 40 * at.k, s.y - at.y + 46 * at.k]
    const far = Math.max(1, Math.hypot(dx, dy))
    return [dx / far, dy / far]
  }

  // ── keys ──
  const knobKey = stage.key('', () => {
    turnLine(NEXT[work.fold ?? 0])
  })
  const trayKeys = Array.from({ length: MOST }, (_, i) =>
    stage.key('', () => {
      if (can() && work.at[i] !== null) takeBack(i)
      else tap(i)
    }),
  )
  const cellKeys = Array.from({ length: CELLS }, (_, k) =>
    stage.key('', () => {
      tapCell(k)
    }),
  )
  function placeKeys(): void {
    const j = now()
    const q = p()
    const live = can()
    const turnable = halves(j)
    knobKey.node.hidden = !turns() || ended
    knobKey.on(live && turns())
    if (turns()) {
      const c = knobAt(q.pane, barOf(work.fold ?? 0))
      knobKey.at(c.x - 24, c.y - 24, 48, 48)
      knobKey.name(NAME.line(work.fold ?? 0))
    }
    trayKeys.forEach((key, i) => {
      const s = q.slots[i]
      const away = (work.at[i] ?? null) !== null
      // SW-23: a half pane that is picked in the window can go back to its place.
      const shown = s && !ended && (!away || (turnable && picked === i))
      key.node.hidden = !shown
      key.on(live && !!shown)
      if (!s) return
      key.at(s.x, s.y, s.w, s.h)
      key.name(
        away ? NAME.back(j, work, i) : turnable ? NAME.turn(j, work, i) : NAME.pick(j, work, i),
      )
      key.pressed(picked === i)
    })
    cellKeys.forEach((key, k) => {
      const i = work.at.indexOf(k)
      const shown = !ended && open(j, k) && (i >= 0 || picked !== null)
      key.node.hidden = !shown
      key.on(live && shown)
      const r = cellAt(q.pane, k)
      key.at(r.x, r.y, r.w, r.h)
      key.name(
        i < 0 ? NAME.put(k) : turnable ? NAME.turnAt(j, work, i, k) : NAME.take(j, work, i, k),
      )
    })
  }

  // ── moves ──
  function after(said: string): void {
    if (shop.calm) settleAll()
    placeKeys()
    draw()
    shop.changed()
    if (said) shop.say(said)
    stage.wake()
  }
  function lay(i: number, k: number): void {
    picked = null
    if (work.at[i] === k) {
      after('')
      return
    }
    work = put(work, i, k)
    shop.play('peg')
    after(NAME.placed(now(), work, i))
  }
  function takeBack(i: number): void {
    picked = null
    work = back(work, i)
    shop.play('back')
    after(NAME.placed(now(), work, i))
  }
  /** SW-04, SW-23: a tap on a piece, wherever it is. */
  function tap(i: number): void {
    if (!can()) return
    const j = now()
    shop.begun()
    if (halves(j)) {
      work = turned(work, i)
      picked = i
      const s = seen[i]
      if (s && !shop.calm) seen[i] = { ...s, spin: s.spin - 90 }
      shop.play('tick')
      after(NAME.picked(j, work, i))
    } else if ((work.at[i] ?? null) !== null) takeBack(i)
    else if (picked === i) {
      picked = null
      shop.play('back')
      after(NAME.placed(j, work, i))
    } else {
      picked = i
      shop.play('lift')
      after(NAME.picked(j, work, i))
    }
  }
  function tapCell(k: number): void {
    if (!can()) return
    const i = work.at.indexOf(k)
    if (i >= 0) tap(i)
    else if (picked !== null && open(now(), k)) lay(picked, k)
  }
  /** SW-05. */
  function turnLine(to: Fold): void {
    if (!can() || !turns() || work.fold === to) return
    shop.begun()
    work = { ...work, fold: to }
    shop.play('snap')
    after(NAME.isNow(to))
  }

  // ── a finger ──
  const finger: Finger = {
    atOnce: true,
    down(a) {
      held = null
      knobHeld = null
      if (!can()) return
      const q = p()
      const i = pieceAt(q, work, a)
      if (onKnob(q, deg, a) && (i === null || cellUnder(q, a) === null)) {
        knobHeld = { moved: false }
        shop.begun()
        stale = true
        return
      }
      if (i !== null) {
        held = { i, p: a, was: work, moved: false }
        shop.begun()
        stale = true
        return
      }
      const l = q.lizard
      if (l && Math.hypot(l.x - a.x, l.y - 34 * l.k - a.y) < 52 * l.k) {
        coat = (coat + 1) % SKINS.length
        shop.play('boing')
        stale = true
        stage.wake()
      }
    },
    move(a) {
      const q = p()
      if (knobHeld) {
        knobHeld.moved = true
        deg = turnTo(q, a)
        const to = foldAt(deg)
        if (to !== work.fold) {
          work = { ...work, fold: to }
          shop.play('tick')
        }
        stale = true
        return
      }
      if (!held) return
      if (!held.moved) {
        held.moved = true
        picked = null
        work = back(work, held.i)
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
      if (knobHeld) {
        const { moved } = knobHeld
        knobHeld = null
        if (!can() || work.fold === null) return
        if (moved && far) {
          shop.play('snap')
          after(NAME.isNow(work.fold))
        } else turnLine(NEXT[work.fold])
        return
      }
      const h = held
      held = null
      if (!can()) return
      if (!h) {
        const q = p()
        const k = cellUnder(q, a)
        if (k !== null && !far) tapCell(k)
        else if (!far && picked !== null) {
          const slot = q.slots[picked]
          if (slot && from(slot, a) < 16 && (work.at[picked] ?? null) !== null) takeBack(picked)
        }
        return
      }
      if (!h.moved || !far) {
        work = h.was
        tap(h.i)
        return
      }
      const k = dropAt(p(), now(), a)
      if (k === null) {
        takeBack(h.i)
        return
      }
      lay(h.i, k)
    },
    // What was taken away hasn't been done.
    cancel() {
      if (held) work = held.was
      held = null
      if (knobHeld && work.fold !== null) {
        knobHeld = null
        if (can()) shop.changed()
      }
      knobHeld = null
      if (!round || ended) return
      placeKeys()
      stale = true
    },
  }

  return {
    begin(next, was) {
      round = next
      work = read(was, next) ?? nothing(next)
      held = null
      picked = null
      knobHeld = null
      ended = false
      missedWork = null
      show = still()
      kept = null
      seen = []
      shy = 1
      deg = barOf(work.fold ?? next.folds[0] ?? 0)
    },
    opening: () => (round ? openingOf(round) : OPENING),
    foot: () => (round ? footOf(round) : REAL.foot),
    told: () => (round ? NAME.job(round, work) : ''),
    work: () => work,
    ready: () => round !== null && complete(work),
    called: () => ({ submit: GO }),
    again: () => missedWork,
    submit(): Judged {
      const j = now()
      const right = apart(j, work).length === 0
      held = null
      picked = null
      knobHeld = null
      ended = true
      missedWork = right ? null : work
      show = still()
      settleAll()
      placeKeys()
      draw()
      return {
        right,
        line: lineOf(j, work),
        steps: result(
          j,
          work,
          show,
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
      if (held) work = held.was
      held = null
      knobHeld = null
      if (!round) return
      settleAll()
      placeKeys()
      draw()
    },
    frame(dt) {
      if (!round) return false
      let going = false
      if (!ended) {
        seen = seen.map((s, i) => {
          const to = goal(i)
          const quick = held?.i === i ? 36 : 15
          const go = (a: number, b: number, least: number): number => {
            const v = near(a, b, dt, quick)
            return Math.abs(v - b) < least ? b : v
          }
          const next = {
            x: go(s.x, to.x, 0.3),
            y: go(s.y, to.y, 0.3),
            s: go(s.s, to.s, 0.3),
            spin: go(s.spin, 0, 1),
          }
          if (next.x !== s.x || next.y !== s.y || next.s !== s.s || next.spin !== s.spin)
            going = stale = true
          return next
        })
        if (work.fold !== null && !knobHeld) {
          const to = barOf(work.fold)
          // Level on the one side is level on the other.
          const end = to === 90 && deg < -60 ? -90 : to
          if (deg !== end) {
            const v = near(deg, end, dt, 14)
            deg = Math.abs(v - end) < 0.4 ? end : v
            going = stale = true
          }
        }
        const wants = held?.moved ? 0 : 1
        if (shy !== wants) {
          shy = shop.calm
            ? wants
            : Math.abs(near(shy, wants, dt, 16) - wants) < 0.03
              ? wants
              : near(shy, wants, dt, 16)
          going = stale = true
        }
      }
      if (stale) draw()
      return going
    },
    hint() {
      if (!round || held || picked !== null || work.at.some((k) => k !== null) || turns())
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
      picked = null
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
