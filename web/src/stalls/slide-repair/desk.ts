// What the player has made of a round of Slide Repair, and the moves that change it (specs/stalls/w04-slide-repair.md §2).
import { gap, solve, type Ground } from './ground.ts'
import type { Shop } from '../shop/kind.ts'
import type { Point } from '../../town-games/stage.ts'
import { clamp, plan, type Plan } from './plan.ts'
import type { Rider } from './riders.ts'
import * as w from './rounds.ts'
import type { Slide, Work } from './rounds.ts'
import { names, type Seen } from './scene.ts'
import { cornersOf, homeOf, spotOf } from './spots.ts'
import { keep, type Laid } from './tool.ts'
import { NAME } from './words.ts'

export interface Grip {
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
/** SR-20: how long the piece for corner 1 is looked at before the bench opens by itself, in seconds. */
const OPENS = 0.9
/** FR-04: how far from a place a thing still goes there, in dp. */
export const DROP = 40

/** What changes while a round is played. */
interface State {
  round: Slide | null
  work: Work | null
  who: Rider
  /** The protractor as it is drawn, and the corner it is on. */
  tool: Laid
  on: number | null
  grip: Grip | null
  pressed: 'less' | 'more' | null
  lit: number
  clock: number
  opens: number
  stale: boolean
  missed: Work | null
  /** Somebody is trying the slide. */
  shown: boolean
}
export type Desk = ReturnType<typeof desk>
/** `refresh`: draws everything again, keys and all. */
export function desk(shop: Shop, refresh: () => void, placeKeys: () => void) {
  const { stage } = shop
  const d: State = {
    round: null,
    work: null,
    who: 'mina',
    tool: { x: 0, y: 0, turn: 0 },
    on: null,
    grip: null,
    pressed: null,
    lit: 0,
    clock: 0,
    opens: Infinity,
    stale: true,
    missed: null,
    shown: false,
  }
  const now = (): Slide => {
    if (!d.round) throw new Error('no round')
    return d.round
  }
  const made = (): Work => {
    if (!d.work) throw new Error('no round')
    return d.work
  }
  const beat = (): number =>
    shop.calm ? 0.5 : Math.round((0.5 + 0.5 * Math.sin(d.clock * 4.6)) * 8) / 8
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
  const live = (): boolean => shop.live() && d.round !== null && !d.shown
  const dp = (): number => shop.at().view.dp
  const corners = () => cornersOf(now(), made().steep)
  const step = (): number => (now().level === 5 ? 1 : 5)
  let home: { key: string; at: Laid } | null = null
  function homeNow(): Laid {
    const g = p().ground
    const key = `${now().id} ${String(g.scene.w)} ${String(g.scene.h)} ${String(made().steep)}`
    if (home?.key !== key) {
      const labels = names({ ...seen(), work: w.fresh(now()), idle: false }).map((l) => l.at)
      home = { key, at: homeOf(g, labels) }
    }
    return home.at
  }
  /** The protractor from what is kept of it. */
  function lay(): void {
    const t = made().tool
    const g = p().ground
    d.on = t?.on ?? null
    if (!t) d.tool = homeNow()
    else if (d.on !== null) d.tool = { ...spotOf(g, d.on), turn: t.turn }
    else {
      const { x, y, w: wide, h } = g.scene
      d.tool = keep({ x: x + t.x * wide, y: y + t.y * h, turn: t.turn }, g.r, g.scene)
    }
  }
  function keepTool(): void {
    const { x, y, w: wide, h } = p().ground.scene
    const part = (v: number): number => Math.round(clamp(v, 0, 1) * 1000) / 1000
    d.work = {
      ...made(),
      tool: {
        on: d.on,
        x: part((d.tool.x - x) / wide),
        y: part((d.tool.y - y) / h),
        turn: w.norm(Math.round(d.tool.turn)),
      },
    }
  }

  function pieceNow(): Seen['piece'] {
    if (d.grip?.what !== 'piece' || !d.grip.moved) return null
    return { i: d.grip.i, at: { x: d.grip.finger.x, y: d.grip.finger.y - d.grip.up * 26 * dp() } }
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
  function seen(): Seen {
    return {
      slide: now(),
      work: made(),
      ground: p().ground,
      tool: d.tool,
      on: d.on,
      held: d.grip?.moved && d.grip.what !== 'piece' ? d.grip.what : null,
      piece: pieceNow(),
      over: d.grip?.what === 'piece' && d.grip.moved ? goal(d.grip) : null,
      beat: beat(),
      idle: made().tool === null,
      who: d.who,
    }
  }
  const benchWaits = (): boolean =>
    now().job === 'bend' && !made().bench && made().picks[0] !== null && made().bend === w.STRAIGHT
  // ── moves ──
  function done(said: string): void {
    refresh()
    shop.changed()
    if (said) shop.say(said)
    stage.wake()
  }
  const heard = (): string =>
    NAME.laid(now(), d.on === null ? undefined : corners()[d.on], d.on, d.tool.turn)
  function dock(i: number): void {
    if (!live() || made().bench || !corners()[i]) return
    if (d.on !== i) shop.play('peg')
    d.on = i
    d.tool = { ...spotOf(p().ground, i), turn: d.tool.turn }
    keepTool()
    done(heard())
  }
  /** `snap`: pulled by a finger, which the sides of the corner catch. */
  function turnTo(to: number, snap: boolean): void {
    if (!live() || made().bench) return
    const c = d.on === null ? undefined : corners()[d.on]
    const next = snap ? w.turned(c, to, step()) : w.norm(Math.round(to / step()) * step())
    if (next === w.norm(d.tool.turn)) return
    const was = w.lies(c, { on: d.on, turn: d.tool.turn })
    d.tool = { ...d.tool, turn: next }
    if (d.on === null) d.tool = keep(d.tool, p().ground.r, p().ground.scene)
    const how = w.lies(c, { on: d.on, turn: next })
    shop.play(how !== 'free' && how !== 'off' && how !== was ? 'snap' : 'tick')
    keepTool()
    if (d.grip) {
      d.stale = true
      shop.changed()
    } else done(heard())
  }
  function nextSide(): void {
    const c = d.on === null ? undefined : corners()[d.on]
    if (c) turnTo(w.nextSide(c, d.tool.turn), true)
  }
  function give(i: number, to: number): void {
    const s = now()
    shop.play('card')
    const before = made()
    const next = w.give(before, i, to)
    d.work = next
    const given = next.picks[to] === i
    d.opens = s.job === 'bend' && given && next.bend === w.STRAIGHT ? OPENS : Infinity
    done(given ? NAME.given(s.rack[i] ?? 0, s, to) : NAME.home(s.rack[i] ?? 0))
  }
  function tapPiece(i: number): void {
    const [s, m] = [now(), made()]
    if (!live() || m.bench || s.rack[i] === undefined) return
    if (m.picks.includes(i)) {
      shop.play('back')
      d.opens = Infinity
      d.work = w.takeBack(m, i)
      done(NAME.home(s.rack[i] ?? 0))
      return
    }
    // SR-06: to the corner the protractor is on, or the first that has none, or the one that didn't fit.
    const empty = m.picks.indexOf(null)
    const next = empty >= 0 ? empty : Math.max(0, w.fellAt(s, m))
    give(i, d.on !== null && d.on < m.picks.length ? d.on : Math.min(next, m.picks.length - 1))
  }
  function turnTab(toBench: boolean): void {
    if (!live() || now().job !== 'bend' || made().bench === toBench) return
    d.opens = Infinity
    shop.play('card')
    d.work = { ...made(), bench: toBench }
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
    const along = d.on === 0 && w.lies(c, { on: d.on, turn: d.tool.turn }) === 'over'
    d.work = { ...made(), steep }
    shop.play('tick')
    if (d.on === 0) d.tool = { ...spotOf(p().ground, 0), turn: along ? steep : d.tool.turn }
    if (made().tool) keepTool()
    if (d.on === null && made().tool === null) d.tool = homeNow()
    const good = d.on === 0 && w.lies(corners()[0], { on: d.on, turn: d.tool.turn }) === 'good'
    if (d.grip) {
      d.stale = true
      placeKeys()
      shop.changed()
    } else done(NAME.pulled(good, steep))
  }
  function bendTo(to: number): void {
    if (!live() || !made().bench) return
    const bend = clamp(Math.round(to), w.TIGHTEST, w.STRAIGHT)
    if (bend === made().bend) return
    const was = made().bend
    d.work = { ...made(), bend }
    if (Math.floor(bend / 5) !== Math.floor(was / 5) || !d.grip) shop.play('tick')
    if (d.grip) {
      d.stale = true
      shop.changed()
    } else done(NAME.bent(bend))
  }
  function nudge(by: number): void {
    if (!live() || !made().bench) return
    d.pressed = by < 0 ? 'less' : 'more'
    d.lit = 0.16
    bendTo(made().bend + by)
    d.stale = true
    stage.wake()
  }

  return {
    d,
    now,
    made,
    p,
    live,
    dp,
    corners,
    step,
    lay,
    keepTool,
    goal,
    seen,
    benchWaits,
    done,
    heard,
    dock,
    turnTo,
    nextSide,
    give,
    tapPiece,
    turnTab,
    pull,
    bendTo,
    nudge,
    /** A new round: nothing of the last one is known any more. */
    forget(): void {
      kept = null
      home = null
    },
  }
}
