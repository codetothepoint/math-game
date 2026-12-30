// The Vine Wall up close (specs/stalls/w09-vine-wall.md): photos on a board of planks, two pins with a gold string between them,
// and a paper that writes what they compare. Then the photos slide to their real days, and every string shows how steep it is.
import { ease, near, type Finger, type Key, type Point } from '../../town-games/stage.ts'
import { lessonsOf, card, MEANS, TOWN, wall } from '../shop/hollow.ts'
import type { Judged, Kind, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { dot, see, text } from '../shop/pen.ts'
import type { Split } from '../shop/split.ts'
import { GOLD, INK } from '../shop/world-09.ts'
import { answers, DAYS, isRight } from './average.ts'
import {
  blank,
  board,
  footOf,
  photo,
  pin as pinArt,
  squared,
  stout,
  string,
  vine,
  type Look,
} from './draw.ts'
import {
  axes,
  barred,
  climbedOf,
  grewOf,
  grownOf,
  ground,
  legs,
  strung,
  type Show,
} from './graph.ts'
import { art } from './lessons.ts'
import { cameOf, letterOf, paperOf } from './paper.ts'
import {
  blanksOf,
  lettersOf,
  paneOf,
  photosOf,
  planOf,
  squaresOf,
  type Board,
  type Squares,
} from './plan.ts'
import { PICTURES } from './real.ts'
import { isFirstEver, ROUNDS, type Vine } from './rounds.ts'
import { sheet } from './sheet.ts'
import { stepsOf, type End } from './steps.ts'
import {
  cameTo,
  goalOf,
  LESSONS,
  lineFor,
  NAME,
  OPENING,
  REAL,
  secondOf,
  SIGN,
  told,
} from './words.ts'
import { again, pin, pinsFor, placesOf, ready, restore, type Work } from './work.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const mix = (a: number, b: number, k: number): number => a + (b - a) * k
/** How far from a dot a finger may come down on it, and from a photo or a dot a pin still finds it, in dp. */
const TAKE = 46
const CATCH = 52
/** A pin that is held is this far over the finger, so that the finger doesn't hide it. */
const OVER = 46

/** What is under the finger. Until it has moved further than a tap, nothing is lifted. */
interface Held {
  readonly i: number
  /** It was pinned, so its pin has been picked up; or its string is being drawn to another. */
  readonly was: boolean
  lifted: boolean
  x: number
  y: number
  over: number | null
}
/** A pin on its way: it glides when it is moved, and comes down from above when it is new. */
interface Pin {
  i: number
  x: number
  y: number
  /** How far down it has come. */
  down: number
}
function make(shop: Shop): ShopGame<Vine> {
  const { stage } = shop
  const G = (): SVGGElement => stage.group()
  const on = {
    board: G(),
    behind: G(),
    cards: G(),
    graph: G(),
    string: G(),
    result: G(),
    pins: G(),
    paper: G(),
    top: G(),
  }
  const drawn = new Map<SVGGElement, string>()
  function paint(g: SVGGElement, html: string): void {
    if (drawn.get(g) === html) return
    drawn.set(g, html)
    g.innerHTML = html
  }

  let round: Vine | null = null
  let work: Work | null = null
  let held: Held | null = null
  let pins: Pin[] = []
  /** Each card's or dot's own looks, on their way to what they should be. */
  let looks: { on: number; glow: number; down: number }[] = []
  /** The number on the paper that came last, landing. */
  let pop = 1
  let show: Show | null = null
  let end: End | null = null
  let stale = true

  const n = (): Vine => {
    if (!round) throw new Error('no round')
    return round
  }
  const w = (): Work => {
    if (!work) throw new Error('no round')
    return work
  }
  let plan: Split | null = null
  let cards1: Board | null = null
  let squares1: Squares | null = null
  const p = (): Split => (plan ??= planOf(shop.at().view, shop.at().shape))
  const hung = (): Board => (cards1 ??= n().level === 5 ? blanksOf(p().scene) : photosOf(p().scene))
  const paper4 = (): Squares => {
    const r = n()
    if (r.level !== 4) throw new Error('no squares')
    return (squares1 ??= squaresOf(p().scene, r))
  }
  const cardAt = (i: number): Rect => hung().cards[i] ?? { x: 0, y: 0, w: 1, h: 1 }
  /** Where a pin goes in. */
  function holeOf(i: number): Point {
    const r = n()
    const d = r.level === 4 ? r.dots[i] : null
    if (d) return paper4().at(d)
    const c = cardAt(i)
    return { x: c.x + c.w / 2, y: c.y + 1 }
  }
  const sameRow = (a: number, b: number): boolean =>
    n().level === 4 || a < hung().row === b < hung().row

  // ── the board ──
  const lookAt = (i: number): Look => looks[i] ?? { on: 0, glow: 0, down: 0 }
  function drawBoard(): void {
    const r = n()
    const dark = r.level === 4 ? 0 : ease(clamp((show?.slide ?? 0) * 1.5, 0, 1))
    paint(on.board, board(p().scene, dark))
  }
  /** A photo on its way to its day, smaller and fainter as it goes. */
  const leaving = (c: Rect, to: Point, k: number, small: number, inner: string): string => {
    const [cx, cy] = [c.x + c.w / 2, c.y + c.h / 2]
    const size = Math.round(mix(1, small, k) * 1000) / 1000
    return see(
      clamp(1.15 - k * 1.3, 0, 1),
      `<g transform="translate(${mix(cx, to.x, k).toFixed(1)} ${mix(cy, to.y, k).toFixed(1)}) scale(${String(size)}) translate(${(-cx).toFixed(1)} ${(-cy).toFixed(1)})">${inner}</g>`,
    )
  }
  /** The first to go are the first that were taken. */
  const wayOf = (i: number, many: number): number =>
    ease(clamp((show?.slide ?? 0) * 1.35 - (i / many) * 0.35, 0, 1))
  function drawCards(): void {
    const r = n()
    if (r.level === 4) {
      paint(on.cards, squared(paper4(), r.dots) + dots())
      return
    }
    let s = ''
    const order = Array.from({ length: placesOf(r) }, (_, i) => i)
    // One that has been lifted lies over the others.
    order.sort((a, b) => lookAt(a).glow - lookAt(b).glow)
    for (const i of order) {
      const c = cardAt(i)
      const look = lookAt(i)
      if (r.level === 5) {
        const one = blank(c, DAYS[i] ?? 0, look)
        if (!show || end?.kind !== 'bars') s += one
        else {
          const { bars } = end
          const to = { x: (bars.x(i) + bars.x(i + 1)) / 2, y: bars.base - 10 }
          const k = wayOf(i, 8)
          if (k < 0.9) s += leaving(c, to, k, 0.3, one)
        }
        continue
      }
      const it = r.photos[i]
      if (!it) continue
      const eaten = r.ask === 'shrink' && (r.photos[i - 1]?.cm ?? 0) > it.cm
      if (!show || end?.kind !== 'photos') s += photo(c, it, look, eaten)
      else {
        const { graph } = end
        const k = wayOf(i, 5)
        const to = { x: graph.x(it.day), y: graph.base - (graph.u * it.cm) / 2 }
        if (k < 0.9) s += leaving(c, to, k, 0.45, photo(c, it, look, eaten, true))
      }
    }
    paint(on.cards, s)
  }
  const letters = (): string => {
    const { size, letters: spots } = paper4()
    return spots.map(({ x, y }, i) => text(x, y, size, letterOf(i), { halo: '#fffdf6' })).join('')
  }
  /** Level 4's dots, each with its letter by it. */
  function dots(): string {
    const r = n()
    if (r.level !== 4) return ''
    const { at } = paper4()
    const all = r.dots
      .map((d, i) => {
        const { x, y } = at(d)
        const { on: gold, glow, down } = lookAt(i)
        const big = 7 + 2.5 * glow - down
        return (
          (glow > 0
            ? dot(x, y, 17, {
                fill: '#fff3cf',
                ink: GOLD,
                w: 3,
                more: `opacity="${glow.toFixed(2)}"`,
              })
            : '') +
          see(gold, dot(x, y, 12.5, { fill: GOLD, ink: INK, w: 1.8 })) +
          dot(x, y, big, { fill: '#fff', ink: INK, w: 2.6 })
        )
      })
      .join('')
    return all + (show ? '' : letters())
  }

  // ── the pins and the gold string ──
  /** Where a pin is drawn: still over its hole while it comes down. */
  const pinned = (q: Pin): Point => ({ x: q.x, y: q.y - (1 - ease(q.down)) * 26 })
  function drawPins(): void {
    const r = n()
    if (show) {
      drawGoing(show)
      return
    }
    const h = held?.lifted ? held : null
    const rest = pins.filter((q) => !(h?.was && q.i === h.i))
    let string1 = ''
    let under = ''
    let top = ''
    const slack = (a: Point, b: Point): number =>
      r.level === 4 ? 0 : Math.min(9, Math.hypot(b.x - a.x, b.y - a.y) * 0.05)
    if (h) {
      // To the pin in hand, from the one that stays, or from the photo that the finger started on.
      const from = h.was ? rest[0] : null
      const start = h.was ? (from ? pinned(from) : null) : pinsFor(r) === 2 ? holeOf(h.i) : null
      const tip = { x: h.x, y: h.y }
      if (start) top += string(start, tip, slack(start, tip)) + pinArt(start.x, start.y)
      top += pinArt(tip.x, tip.y, 1.5, 1)
    }
    const stay = h && !h.was ? [] : rest
    const [a, b] = stay
    if (a && b && !h) {
      const [from, to] = [pinned(a), pinned(b)]
      const line = string(from, to, slack(from, to), r.level === 4 ? 2.4 : 3.4)
      if (sameRow(a.i, b.i)) string1 = line
      else under = line
    }
    paint(on.behind, under)
    paint(on.string, string1)
    paint(
      on.pins,
      stay
        .map((q) => {
          const { x, y } = pinned(q)
          return see(clamp(q.down * 3, 0, 1), pinArt(x, y, 1 + 0.35 * (1 - q.down)))
        })
        .join(''),
    )
    paint(on.top, top)
  }
  /** The string goes with its photos, and is straight by the time they are there. */
  function drawGoing(s: Show): void {
    paint(on.behind, '')
    paint(on.top, '')
    if (!end || end.kind === 'bars' || s.slide >= 1) {
      paint(on.string, '')
      paint(on.pins, '')
      return
    }
    const [i, j] = [end.theirs.from, end.theirs.to]
    const many = placesOf(n())
    const at = (k: number): Point => {
      const [a, b] = [holeOf(k), end && end.kind !== 'bars' ? end.spots[k] : undefined]
      const way = wayOf(k, many)
      return b ? { x: mix(a.x, b.x, way), y: mix(a.y, b.y, way) } : a
    }
    const [a, b] = [at(i), at(j)]
    paint(on.string, string(a, b, (1 - s.slide) * 8))
    paint(on.pins, pinArt(a.x, a.y) + pinArt(b.x, b.y))
  }

  // ── what comes of it ──
  function drawResult(): void {
    const r = n()
    const s = show
    if (!s || !end) {
      paint(on.graph, '')
      paint(on.result, '')
      return
    }
    if (end.kind === 'bars') {
      paint(on.graph, ground(end, ease(clamp(s.slide * 2 - 1, 0, 1))))
      paint(on.result, s.slide >= 1 ? barred(end, s, shop.calm) : '')
      return
    }
    if (end.kind === 'squares') {
      paint(on.graph, legs(end, s))
      paint(on.result, strung(end, s, true) + letters())
      return
    }
    if (r.level === 4 || r.level === 5) return
    const { graph } = end
    const days = r.photos.map((q) => q.day)
    let vines = ''
    r.photos.forEach((q, i) => {
      const c = cardAt(i)
      const k = wayOf(i, 5)
      const foot = footOf(c)
      const u = mix(paneOf(c).u, graph.u, k)
      const thick = clamp(graph.u / 6, 0.5, 0.9)
      vines += vine(
        mix(foot.x, graph.x(q.day), k),
        mix(foot.y, graph.base, k),
        q.cm,
        u,
        mix(stout(c), thick, k),
      )
    })
    paint(on.graph, axes(graph, days, ease(clamp(s.slide * 2 - 1, 0, 1))) + vines)
    paint(on.result, strung(end, s, false))
  }

  // ── the paper ──
  function drawPaper(): void {
    const r = n()
    const { paper } = p()
    const { pins: on1 } = w()
    paint(
      on.paper,
      card(paper) +
        sheet(paper, {
          paper: paperOf(r, on1),
          came: show ? cameOf(r, on1) : null,
          seen: show ? ease(show.met) : 0,
          right: show !== null && isRight(r, on1),
          pop,
        }),
    )
  }
  function draw(): void {
    if (!round || !work) return
    stale = false
    drawBoard()
    drawCards()
    drawResult()
    drawPins()
    drawPaper()
  }

  // ── what the player does ──
  /** The pins as they are now, each where the one it was before stood. */
  function follow(next: readonly number[], from: Point | null): void {
    const stay = pins.filter((q) => next.includes(q.i))
    const spare = pins.filter((q) => !next.includes(q.i))
    pins = next.map((i) => {
      const same = stay.find((q) => q.i === i)
      if (same) return same
      const moved = spare.shift()
      if (from) return { i, ...from, down: 1 }
      if (moved) return { i, x: moved.x, y: moved.y, down: 1 }
      return { i, ...holeOf(i), down: 0 }
    })
  }
  function setPins(next: Work, from: Point | null = null): void {
    const before = w().pins
    if (next.pins.length === before.length && next.pins.every((v, k) => v === before[k])) return
    const more = next.pins.some((i) => !before.includes(i))
    shop.play(more ? 'peg' : 'pop')
    // The string is pulled tight.
    if (more && next.pins.length === 2) shop.play('cloth')
    work = next
    pop = 0
    follow(next.pins, from)
    stale = true
    nameKeys()
    shop.changed()
  }
  const tapped = (i: number): void => {
    setPins(pin(n(), w(), i))
  }

  /** How far a point is from a photo or a dot, in dp: 0 on it. */
  function away(q: Point, i: number): number {
    const { dp } = shop.at().view
    if (n().level === 4) {
      const { x, y } = holeOf(i)
      return Math.hypot(q.x - x, q.y - y) / dp
    }
    const c = cardAt(i)
    return (
      Math.hypot(Math.max(c.x - q.x, 0, q.x - c.x - c.w), Math.max(c.y - q.y, 0, q.y - c.y - c.h)) /
      dp
    )
  }
  function nearest(q: Point, reach: number): number | null {
    let best: number | null = null
    let least = reach
    for (let i = 0; i < placesOf(n()); i++) {
      const d = away(q, i)
      if (d <= least && (best === null || d < least)) [best, least] = [i, d]
    }
    return best
  }
  function hold(h: Held, q: Point): void {
    const { dp } = shop.at().view
    const { whole } = p()
    h.x = clamp(q.x, whole.x + 14, whole.x + whole.w - 14)
    h.y = clamp(q.y - OVER * dp, whole.y + 14, whole.y + whole.h - 30)
    // A dot is small, so there it is the needle that points, and not the finger.
    const tip = n().level === 4 ? { x: h.x, y: h.y + 33 } : q
    const over = nearest(tip, CATCH)
    if (over !== h.over && over !== null && over !== h.i) shop.play('hover')
    h.over = over
  }
  const finger: Finger = {
    down(q) {
      if (!round || !shop.live()) return
      const i = nearest(q, n().level === 4 ? TAKE : 7)
      if (i === null) return
      held = { i, was: w().pins.includes(i), lifted: false, x: q.x, y: q.y, over: i }
      stale = true
    },
    move(q) {
      const h = held
      if (!h) return
      if (!h.lifted) {
        h.lifted = true
        shop.play('lift')
        shop.begun()
      }
      hold(h, q)
      stale = true
    },
    up(q, far) {
      const h = held
      if (!h) return
      if (h.lifted) hold(h, q)
      held = null
      stale = true
      if (!far || (!h.was && h.over === h.i)) {
        tapped(h.i)
        return
      }
      const { over } = h
      const at = { x: h.x, y: h.y }
      const now = w().pins
      if (over === null || over === h.i || (h.was && now.includes(over))) {
        // Nowhere to go: it is as it was, and a pin that was picked up goes back to its hole.
        shop.play('back')
        const mine = h.was ? pins.find((k) => k.i === h.i) : null
        if (mine) Object.assign(mine, at)
        return
      }
      if (h.was) {
        const rest = now.filter((v) => v !== h.i)
        setPins({ ...w(), pins: [...rest, over] }, at)
      } else setPins({ ...w(), pins: pinsFor(n()) === 2 ? [h.i, over] : [over] }, at)
    },
    cancel() {
      const h = held
      held = null
      stale = true
      const mine = h?.lifted && h.was ? pins.find((k) => k.i === h.i) : null
      if (h && mine) Object.assign(mine, { x: h.x, y: h.y })
    },
  }

  // ── the keyboard and the screen reader (VW-41) ──
  const keys: readonly Key[] = DAYS.map((i) =>
    stage.key('', () => {
      if (!shop.live() || !round) return
      tapped(i)
      shop.say(NAME.pinned(round, i, w().pins.includes(i)))
    }),
  )
  function nameKeys(): void {
    const r = n()
    keys.forEach((key, i) => {
      const there = i < placesOf(r) && !show
      key.node.hidden = !there
      if (there) key.name(NAME.pinned(r, i, w().pins.includes(i)))
    })
  }
  function placeKeys(): void {
    const r = n()
    keys.forEach((key, i) => {
      if (i >= placesOf(r)) return
      if (r.level === 4) {
        const { x, y } = holeOf(i)
        key.at(x - 14, y - 14, 28, 28)
        return
      }
      const c = cardAt(i)
      key.at(c.x, c.y, c.w, c.h)
    })
  }

  // ── the result (§3) ──
  function endOf(r: Vine, on1: readonly number[]): End {
    const { scene } = p()
    const right = isRight(r, on1)
    if (r.level === 5) return { kind: 'bars', ...grewOf(scene, r, on1, right) }
    if (r.level === 4) return { kind: 'squares', ...climbedOf(scene, r, on1, right) }
    return { kind: 'photos', ...grownOf(scene, r, on1, right) }
  }
  return {
    begin(next, kept) {
      round = next
      work = restore(next, kept)
      held = null
      show = null
      end = null
      pop = 1
      plan = cards1 = squares1 = null
      looks = Array.from({ length: placesOf(next) }, (_, i) => ({
        on: work?.pins.includes(i) ? 1 : 0,
        glow: 0,
        down: 0,
      }))
      // They are put in their holes when it is known where those are.
      pins = work.pins.map((i) => ({ i, x: NaN, y: NaN, down: 1 }))
      stale = true
      nameKeys()
    },
    work: () => work,
    ready: () => round !== null && work !== null && ready(round, work),
    opening: () => secondOf(n()),
    goal: () => goalOf(n()),
    told: () => told(n()),
    submit(): Judged {
      const r = n()
      const done = w()
      finger.cancel?.()
      const right = isRight(r, done.pins)
      end = endOf(r, done.pins)
      pop = 1
      looks = looks.map((l) => ({ ...l, glow: 0, down: 0 }))
      const { show: from, steps } = stepsOf(end, right, shop.play, () => {
        stale = true
      })
      show = from
      nameKeys()
      return { right, line: lineFor(r, done), steps, told: cameTo(r, done) }
    },
    again: () => (round && work ? again(round, work) : null),
    finger,
    facts() {
      const r = round
      if (!r || show || r.level === 5) return null
      if (r.level === 4)
        return {
          title: '',
          all: r.dots.slice(1).map((d, i) => {
            const from = r.dots[i] ?? d
            const [a, b] = [paper4().at(from), paper4().at(d)]
            const [x, y] = [Math.min(a.x, b.x) - 12, Math.min(a.y, b.y) - 12]
            return {
              lines: [
                SIGN.dots(letterOf(i), letterOf(i + 1)),
                SIGN.along(d.along - from.along),
                SIGN.up(d.up - from.up),
              ],
              inks: [INK, MEANS.times, MEANS.much],
              at: { x, y, w: Math.max(a.x, b.x) + 12 - x, h: Math.max(a.y, b.y) + 12 - y },
            }
          }),
        }
      return {
        title: '',
        all: r.photos.map(({ cm, day }, i) => {
          const c = cardAt(i)
          const { big, small } = lettersOf(c)
          const h = (big + small) * 1.3
          return {
            lines: [SIGN.cm(cm), SIGN.day(day)],
            inks: [MEANS.much, MEANS.times],
            at: { x: c.x, y: c.y + c.h - h, w: c.w, h },
          }
        }),
      }
    },
    layout() {
      held = null
      plan = cards1 = squares1 = null
      if (!round || !work) return
      if (show) end = endOf(round, work.pins)
      pins = pins.map((q) => ({ i: q.i, ...holeOf(q.i), down: 1 }))
      placeKeys()
      draw()
    },
    frame(dt) {
      if (!round || !work) return false
      let going = false
      const to = (v: number, aim: number, speed: number): number => {
        const next = shop.calm ? aim : near(v, aim, dt, speed)
        going ||= next !== v
        return next
      }
      const h = held
      const own = work.pins
      looks.forEach((l, i) => {
        const caught = h?.lifted === true && h.over === i
        // While a pin is in the hand its photo is no longer its own.
        const gold = h?.lifted
          ? h.was
            ? i !== h.i && own.includes(i)
            : i === h.i && pinsFor(n()) === 2
          : own.includes(i)
        l.on = to(l.on, gold ? 1 : 0, 16)
        l.glow = to(l.glow, caught && !gold ? 1 : 0, 20)
        l.down = to(l.down, h && !h.lifted && h.i === i ? 1 : 0, 26)
      })
      for (const q of pins) {
        const hole = holeOf(q.i)
        q.x = to(q.x, hole.x, 15)
        q.y = to(q.y, hole.y, 15)
        q.down = shop.calm ? 1 : Math.min(1, q.down + dt * 6)
        going ||= q.down < 1
      }
      if (pop < 1) {
        pop = shop.calm ? 1 : Math.min(1, pop + dt * 4)
        going = true
      }
      if (going || stale) draw()
      return going
    },
    hint() {
      const r = round
      if (!r || !isFirstEver(r) || held || !work || work.pins.length > 0) return null
      const c = cardAt(answers(r)[0]?.[0] ?? 0)
      const to = { x: c.x + c.w * 0.5, y: c.y + c.h * 0.5 }
      return [{ x: to.x + c.w * 0.5, y: to.y + c.h * 0.42 }, to]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const VINE_WALL: Kind<Vine> = {
  ...TOWN,
  name: 'Vine Wall',
  keeper: ['lise', 'Lise'],
  place: planOf,
  opening: OPENING,
  rounds: ROUNDS,
  learn: lessonsOf(LESSONS, art),
  story: {
    title: REAL.title,
    panels: REAL.panels.map((it, i) => ({ ...it, art: PICTURES[i] ?? '' })),
    foot: REAL.foot,
  },
  room: (at) => wall(at, '#dbe7e1', '#c8dad3'),
  make,
}
