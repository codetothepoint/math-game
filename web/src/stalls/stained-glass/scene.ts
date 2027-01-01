// What is seen of a round of Stained Glass from moment to moment (specs/stalls/w04-stained-glass.md §2, §3): its layers, and what
// moves by itself to where it belongs.
import { near, type Stage } from '../../town-games/stage.ts'
import { fade } from '../rope-and-tailor/ink.ts'
import { eyeOn, goalOf, type Held, type Seen } from './hands.ts'
import { GREEN, mixed, SKINS } from './lizard.ts'
import { barOf, foldAt, type Plan } from './plan.ts'
import { apart, pieceOf, type Job, type Work } from './rounds.ts'
import {
  foldOver,
  glazed,
  lizard,
  missed,
  overIt,
  sign,
  still,
  sunshine,
  type Show,
} from './show.ts'
import { lights, piece, trayArt } from './tray.ts'
import { bar, clue, easel, knob, tag, track, windowSvg } from './window.ts'

/** SW-10: how long the chameleon has another color, in seconds, and how fast that comes and goes. */
const BLUSH = 1.5
const QUICK = 0.25
/** Everything about a round that can be seen, but for the round itself. */
export interface Scene {
  work: Work
  seen: Seen[]
  held: Held | null
  picked: number | null
  /** Where the bar is, from -90 to 90, and where it comes to rest. */
  deg: number
  rest: number
  /** Whether a finger has the knob. */
  turning: { moved: boolean } | null
  /** SW-08: how much of the knob there is to see, and of the line's name and what is said of it. */
  shy: number
  named: number
  ended: boolean
  show: Show
  /** SW-10: which color, and how much longer. */
  coat: number
  blush: number
}
export const sceneOf = (work: Work, first: number): Scene => ({
  ...{ work, seen: [], held: null, picked: null, deg: first, rest: first, turning: null },
  ...{ shy: 1, named: 1, ended: false, show: still(), coat: 0, blush: 0 },
})
/** Where a bar comes to rest for its way of folding: level is level on the side where it was let go. */
export const restOf = (s: Scene): number => {
  const { fold } = s.work
  return fold === null || foldAt(s.rest) === fold ? s.rest : barOf(fold)
}
const goal = (s: Scene, q: Plan, i: number): Seen => goalOf(q, s.work, i, s.held)
/** Puts everything where it belongs, without a slide. */
export function settle(s: Scene, j: Job, q: Plan): void {
  s.seen = j.hand.map((_, i) => goal(s, q, i))
  if (!s.turning) s.deg = s.rest = restOf(s)
}
/** One moment: whether anything moved. */
export function moveOn(s: Scene, q: Plan, dt: number, calm: boolean): boolean {
  let going = false
  const go = (a: number, b: number, quick: number, least: number): number => {
    const v = near(a, b, dt, quick)
    const to = calm || Math.abs(v - b) < least ? b : v
    if (to !== a) going = true
    return to
  }
  s.seen = s.seen.map((was, i) => {
    const to = goal(s, q, i)
    const quick = s.held?.i === i ? 36 : 15
    return {
      x: go(was.x, to.x, quick, 0.3),
      y: go(was.y, to.y, quick, 0.3),
      s: go(was.s, to.s, quick, 0.3),
      spin: go(was.spin, 0, quick, 1),
    }
  })
  s.rest = restOf(s)
  if (!s.turning) s.deg = go(s.deg, s.rest, 14, 0.4)
  const away = s.held?.moved ?? false
  s.shy = go(s.shy, away ? 0 : 1, 16, 0.03)
  s.named = go(s.named, away || s.turning?.moved || s.deg !== s.rest ? 0 : 1, 16, 0.03)
  if (s.blush > 0) {
    s.blush = Math.max(0, s.blush - dt)
    going = true
  }
  return going
}
/** A tap on the chameleon: the next color, for a moment. */
export function blush(s: Scene): void {
  s.coat = (s.coat % (SKINS.length - 1)) + 1
  s.blush = BLUSH
}

export function layersOf(stage: Stage): (s: Scene, j: Job, q: Plan) => void {
  const layer = (): SVGGElement => stage.group()
  const [standG, sunG, windowG, trayG] = [layer(), layer(), layer(), layer()]
  const [restG, lineG, signG, lizardG, heldG] = [layer(), layer(), layer(), layer(), layer()]
  const drawn = new WeakMap<Element, string>()
  function set(g: Element, svg: string): void {
    if (drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }
  /** SW-03, SW-04: the glass, what lies still and what moves. */
  function glass(s: Scene, j: Job, q: Plan): void {
    let [rest, moving] = ['', '']
    s.seen.forEach((at, i) => {
      const to = goal(s, q, i)
      const slides = Math.hypot(at.x - to.x, at.y - to.y) > 1
      const mine = s.held?.i === i && s.held.moved
      const svg = piece(pieceOf(j, s.work, i), at.x, at.y, at.s, {
        loose: mine || slides || (s.work.at[i] ?? null) === null,
        lifted: mine || slides,
        picked: s.picked === i,
        spin: at.spin,
      })
      if (mine || slides) moving += svg
      else rest += svg
    })
    set(restG, rest)
    set(heldG, moving)
  }
  /** SW-02, SW-05, SW-24. */
  function line(s: Scene, j: Job, q: Plan): string {
    const g = q.pane
    if (j.start === null) {
      const all = j.folds.map(barOf)
      return (
        all.map((deg) => bar(g, deg, false)).join('') +
        fade(s.shy, all.map((deg) => tag(g, deg)).join(''))
      )
    }
    return (
      fade(s.shy, track(g)) +
      fade(s.named, tag(g, s.deg) + clue(g, s.deg)) +
      bar(g, s.deg, true) +
      fade(s.shy, knob(g, s.deg, s.turning !== null))
    )
  }
  return (s, j, q) => {
    const { show, work, ended } = s
    const good = ended && apart(j, work).length === 0
    set(standG, easel(q.pane))
    set(sunG, sunshine(q, j, show))
    sunG.setAttribute('opacity', show.sun.toFixed(2))
    const away = work.at.map((k, i) => k !== null || (s.held?.i === i && s.held.moved))
    const tray = ended ? 1 - Math.max(show.sun, show.marks) : 1
    set(trayG, ended && show.why > 0 ? '' : fade(tray, trayArt(q, away)))
    set(signG, !ended ? '' : good ? sign(q, j, show) : missed(q, j, work, show))
    const k = Math.min(1, s.blush / QUICK, (BLUSH - s.blush) / QUICK)
    set(
      lizardG,
      lizard(q, j, show, good, {
        eye: eyeOn(q, s.held ? (s.seen[s.held.i] ?? null) : null),
        skin: s.blush > 0 ? { fill: mixed(SKINS[s.coat] ?? SKINS[0], k) } : GREEN,
      }),
    )
    if (ended) {
      set(windowG, glazed(q, j, work, show))
      foldOver(windowG, q, j, work, show)
      set(restG, '')
      set(lineG, overIt(q, j, work, show))
      set(heldG, '')
      return
    }
    set(windowG, windowSvg(q.pane, j.win) + lights(q, j, work, s.held, s.picked))
    glass(s, j, q)
    set(lineG, line(s, j, q))
  }
}
