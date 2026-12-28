// The Timber Lab up close (specs/stalls/w09-timber-lab.md): four boards with mold on them, a shelf to line them up on for a day to
// come, a small calculator, and the days that go by and show what came of it.
import { near, type Finger, type Point } from '../../town-games/stage.ts'
import { makeCalculator } from '../calculator/calculator.ts'
import { lessonsOf, TOWN, wall } from '../shop/hollow.ts'
import type { Judged, Kind, Layout, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { text } from '../shop/pen.ts'
import { countsOf, daysOf, NOTHING, typeOfCards, type Show } from './days.ts'
import * as D from './draw.ts'
import { art } from './lessons.ts'
import { boardOf, mostOf, outcome, spotsOn } from './mold.ts'
import { frameOf, planOf, RIM, type Frame, type Plan } from './plan.ts'
import { PICTURES } from './real.ts'
import { isFirstEver, ROUNDS, type Round } from './rounds.ts'
import { spotsFor, type Spot } from './spots.ts'
import {
  cameTo,
  goalOf,
  LESSONS,
  lineFor,
  NAME,
  OPENING,
  openingOf,
  REAL,
  SIGN,
  told,
} from './words.ts'
import {
  again,
  down,
  firstMove,
  fresh,
  isRight,
  placeOf,
  put,
  ready,
  restore,
  standing,
  waiting,
  type Work,
} from './work.ts'

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v))
const f = (v: number): string => String(Math.round(v * 100) / 100)
const middle = (r: Rect): Point => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 })
const within = (p: Point, r: Rect, by = 0): boolean =>
  p.x >= r.x - by && p.x <= r.x + r.w + by && p.y >= r.y - by && p.y <= r.y + r.h + by

/** What a finger that has come down is on. A board follows it only once it moves farther than a tap. */
interface Held {
  readonly board: number
  dx: number
  dy: number
  x: number
  y: number
  moved: boolean
}
type Catch = { readonly place: number } | 'under' | null
function room(at: Layout): string {
  return wall(at, '#ecdfcd', '#dfcbb2')
}

function make(shop: Shop): ShopGame<Round> {
  const { stage } = shop
  const G = (parent?: Element): SVGGElement => stage.group(parent)
  const on = { shelf: G(), homes: G(), cards: G(), signs: G(), glow: G() }
  const boardsG = G()
  const calc = makeCalculator(shop, makeWay)
  // What is in the hand is over everything, the calculator too.
  const topG = G()
  const boards = [0, 1, 2, 3].map(() => {
    const g = G(boardsG)
    return { g, shade: G(g), ring: G(g), wood: G(g), mold: G(g), tag: G(g) }
  })
  const drawn = new Map<Element, string>()
  function paint(g: Element, html: string): void {
    if (drawn.get(g) === html) return
    drawn.set(g, html)
    g.innerHTML = html
  }

  let round: Round | null = null
  let work: Work | null = null
  let plan: Plan | null = null
  let held: Held | null = null
  let onCalc = false
  /** The board that was tapped, and waits for a place. */
  let picked: number | null = null
  let show: Show | null = null
  let card: ((why: string) => D.CardType) | null = null
  let spots: (readonly Spot[])[] = []
  /** How many spots each board is drawn with. */
  let molded: (number | null)[] = []
  let seed = 1
  /** Where each board is drawn, and how far it is lifted. */
  let at: { x: number; y: number; up: number }[] = []
  let glow: { catcher: Catch; k: number } = { catcher: null, k: 0 }
  let stale = true

  const r = (): Round => {
    if (!round) throw new Error('no round')
    return round
  }
  const w = (): Work => {
    if (!work) throw new Error('no round')
    return work
  }
  const frame = (): Frame => frameOf(shop.at().view, shop.at().shape)
  const p = (): Plan => (plan ??= planOf(frame(), r(), calc.isOpen() && !show))

  // ── where the boards are ──
  const restAt = (i: number): Point => {
    const q = p()
    const k = q.reads ? null : placeOf(w(), i)
    return middle((k === null ? q.homes[i] : q.places[k]) ?? q.shelf)
  }
  function aim(i: number): { x: number; y: number; up: number } {
    if (held?.board === i && held.moved) {
      const { view } = shop.at()
      const [hw, hh] = [p().w * 0.52 + 6, p().h * 0.52 + 6]
      // Over the finger, which would hide it.
      return {
        x: clamp(held.x + held.dx, view.left + hw, view.right - hw),
        y: clamp(
          Math.min(held.y + held.dy, held.y - p().h * 0.36),
          view.top + hh,
          view.bottom - hh,
        ),
        up: 1,
      }
    }
    const rest = restAt(i)
    if (picked === i) return { x: rest.x, y: rest.y - 1.5, up: 0.4 }
    return { ...rest, up: held?.board === i ? 0.35 : 0 }
  }
  /** What would take a board whose middle is here: the nearest place, or the boards under the shelf. */
  function catcherOf(q: Point): Catch {
    const { places, homes, w: bw, h: bh } = p()
    const far = (r: Rect): number => {
      const m = middle(r)
      const [dx, dy] = [(q.x - m.x) / (bw + 10), (q.y - m.y) / (bh + 10)]
      return Math.abs(dx) < 0.85 && Math.abs(dy) < 0.85 ? Math.hypot(dx, dy) : Infinity
    }
    let best: { it: Catch; d: number } = {
      it: within(q, p().waiting, 10) ? 'under' : null,
      d: 0.95,
    }
    places.forEach((r, k) => {
      if (far(r) < best.d) best = { it: { place: k }, d: far(r) }
    })
    for (const r of homes) if (far(r) < best.d) best = { it: 'under', d: far(r) }
    return best.it
  }

  // ── drawing ──
  function drawShelf(): void {
    const q = p()
    if (q.reads) {
      paint(on.shelf, '')
      paint(on.homes, '')
      return
    }
    const set = w()
    const s = show
    paint(
      on.shelf,
      D.shelf(q, {
        names: [0, 1, 2, 3].map(SIGN.place),
        ends: SIGN.ends(r()),
        full: set.shelf.map((b) => b !== null && !(held?.moved && held.board === b)),
        open: s ? s.open : 0,
      }),
    )
    const lying = waiting(set)
    const clear = s ? 1 - s.open : 1
    paint(
      on.homes,
      clear <= 0
        ? ''
        : q.homes
            .map((h, i) =>
              lying.includes(i) && !(held?.moved && held.board === i) ? '' : D.home(h),
            )
            .join('') +
            (q.hint && lying.length
              ? text(q.hint.x, q.hint.y, 15, SIGN.waiting, { fill: '#5d4d6b', at: 'start' })
              : ''),
    )
  }
  function drawGlow(): void {
    const q = p()
    let html = ''
    if (picked !== null && !show) {
      const mine = placeOf(w(), picked)
      q.places.forEach((r, k) => {
        if (k !== mine) html += D.invites(r)
      })
      const back = q.homes[picked]
      if (mine !== null && back) html += D.invites(back)
    }
    const { catcher, k } = glow
    const to =
      catcher === 'under' && held
        ? q.homes[held.board]
        : catcher && typeof catcher === 'object'
          ? q.places[catcher.place]
          : null
    if (to) html += D.catches(to, k)
    paint(on.glow, html)
  }
  function drawBoards(): void {
    const q = p()
    boards.forEach((b, i) => {
      const { x, y, up } = at[i] ?? { x: 0, y: 0, up: 0 }
      const k = 1 + up * 0.05
      b.g.setAttribute(
        'transform',
        `translate(${f(x - (q.w * k) / 2)} ${f(y - (q.h * k) / 2)}) scale(${f(k)})`,
      )
      const at1 = placeOf(w(), i)
      const free = q.reads || at1 === null || up > 0.02
      paint(b.shade, free ? D.shade(q.w, q.h, Math.round(up * 10) / 10) : '')
      paint(b.ring, picked === i ? D.lifted(q.w, q.h) : '')
      const day = show?.day ?? 0
      const old = boardOf(r(), i).beam
      const many = spotsOn(r(), i, day)
      if (molded[i] !== many) {
        molded[i] = many
        paint(b.mold, D.molds(spots[i] ?? [], many, old))
      }
      paint(
        b.tag,
        (q.wood > 0 && (tagged() || old)
          ? D.tagSvg(D.tagOf(q.w, tagWords(i, day)), tagWords(i, day))
          : '') +
          // Where there is no shelf, what place of it is its.
          (q.reads && at1 !== null && q.wood >= 22
            ? D.tagSvg(D.placeTag(SIGN.place(at1)), SIGN.place(at1))
            : ''),
      )
    })
    // The one in the hand is on top, and one that has been put down stays there until it has settled.
    const first = held?.moved ? held.board : (picked ?? null)
    boards.forEach((b, i) => {
      const parent = held?.moved && held.board === i ? topG : boardsG
      if (b.g.parentNode !== parent || (first === i && parent.lastChild !== b.g)) parent.append(b.g)
    })
  }
  /** With little wood to see there is no tag that says today, which is in the banner. */
  const tagged = (): boolean => p().wood >= 42 && p().w >= 120
  const tagWords = (i: number, day: number): string =>
    boardOf(r(), i).beam ? SIGN.beam : SIGN.day(Math.floor(day + 1e-6))
  function drawCards(): void {
    const s = show
    const { cards, signs } =
      s && s.open > 0 ? countsOf(p(), r(), s, (card ??= typeOfCards(p(), r()))) : NOTHING
    paint(on.cards, cards)
    paint(on.signs, signs)
  }
  function draw(): void {
    if (!round || !work) return
    stale = false
    drawShelf()
    drawGlow()
    drawBoards()
    drawCards()
  }
  /** What of a board stays as it is until the window or the round changes. */
  function drawStill(): void {
    const q = p()
    boards.forEach((b, i) => {
      const { beam } = boardOf(r(), i)
      paint(
        b.wood,
        D.plank(
          q.w,
          q.wood,
          q.h,
          beam,
          q.wood > 0
            ? q.labels.draw(i, 0, q.h - q.labels.h)
            : q.labels.draw(i, RIM, (q.h - q.labels.h) / 2),
        ),
      )
    })
    // TL-01: as many as there are, all of one size, and none behind a tag.
    const all = Math.max(...r().boards.map((_, i) => mostOf(r(), i)))
    const words = r().boards.map((_, i) =>
      [SIGN.today, SIGN.day(r().day), tagWords(i, 0)].reduce((a, b) =>
        a.length > b.length ? a : b,
      ),
    )
    molded = []
    spots = r().boards.map((b, i) => {
      if (q.wood <= 0) return []
      const tag = D.tagOf(q.w, words[i] ?? '')
      return spotsFor({
        x: 4,
        y: 4,
        w: q.w - 8,
        h: q.wood - 9,
        most: all,
        ...(tagged() || b.beam
          ? { behind: { x: tag.x - 1, y: tag.y - 1, w: tag.w + 2, h: tag.h + 2 } }
          : {}),
        seed: seed + i,
      })
    })
  }

  /** TL-44: the calculator has been opened or put away, and the boards glide to where they are then. */
  function makeWay(): void {
    if (!round || show) return
    plan = null
    const q = p()
    calc.layout(q.calc, q.room)
    drawStill()
    nameKeys()
    stale = true
    stage.wake()
  }

  // ── what the player does ──
  function change(next: Work, sound: () => void): void {
    const was = work
    picked = null
    stale = true
    if (next === was) {
      shop.play('back')
      nameKeys()
      return
    }
    work = next
    sound()
    nameKeys()
    shop.changed()
  }
  function place(i: number, k: number): void {
    const taken = w().shelf[k] ?? null
    change(put(w(), i, k), () => {
      shop.play('thump')
      shop.play(taken === null ? 'clack' : 'blocks')
    })
  }
  function lower(i: number): void {
    change(down(w(), i), () => {
      shop.play('back')
    })
  }
  function take(i: number | null): void {
    picked = i
    stale = true
    shop.play(i === null ? 'back' : 'lift')
    if (i !== null) shop.begun()
    nameKeys()
  }
  /** TL-02: a board, and then the place. On one that stands on the shelf, it is that place. */
  function press(i: number): void {
    // Beside the calculator there may be no place to put it: then that goes first.
    if (p().reads) calc.close()
    if (picked === i) take(null)
    else {
      const k = placeOf(w(), i)
      if (picked !== null && k !== null) place(picked, k)
      else take(i)
    }
  }

  const finger: Finger = {
    down(q) {
      if (!round) return
      onCalc = calc.down(q)
      if (onCalc) return
      const { w: bw, h: bh } = p()
      // The nearest of the boards under the finger, or a little beside it.
      let best: { i: number; d: number } | null = null
      for (const i of [0, 1, 2, 3]) {
        const m = restAt(i)
        const [dx, dy] = [Math.abs(q.x - m.x), Math.abs(q.y - m.y)]
        const d = Math.hypot(dx, dy)
        if (dx <= bw / 2 + 6 && dy <= Math.max(24, bh / 2 + 5) && (!best || d < best.d))
          best = { i, d }
      }
      if (!best) return
      // From where it is set, though it may still be on its way there.
      const m = restAt(best.i)
      held = { board: best.i, dx: m.x - q.x, dy: m.y - q.y, x: q.x, y: q.y, moved: false }
      stale = true
    },
    move(q) {
      if (onCalc) {
        calc.move(q)
        return
      }
      const h = held
      if (!h) return
      if (!h.moved) {
        h.moved = true
        picked = null
        if (p().reads) {
          calc.close()
          // It is another size now, and is held by its middle.
          h.dx = clamp(h.dx, -p().w * 0.3, p().w * 0.3)
          h.dy = 0
        }
        shop.play('lift')
        shop.begun()
        nameKeys()
      }
      h.x = q.x
      h.y = q.y
      const to = catcherOf(aim(h.board))
      const was = glow.catcher
      const same =
        to && typeof to === 'object' && was && typeof was === 'object'
          ? to.place === was.place
          : to === was
      if (!same) {
        glow = { catcher: to, k: 0 }
        if (to && typeof to === 'object') shop.play('hover')
      }
      stale = true
    },
    up(q, far) {
      if (onCalc) {
        onCalc = false
        calc.up(q)
        return
      }
      const h = held
      held = null
      glow = { catcher: null, k: 0 }
      stale = true
      if (h && far) {
        h.x = q.x
        h.y = q.y
        held = { ...h, moved: true }
        const to = catcherOf(aim(h.board))
        held = null
        if (to === 'under' && placeOf(w(), h.board) !== null) lower(h.board)
        else if (to && typeof to === 'object') place(h.board, to.place)
        else shop.play('back')
        return
      }
      if (h) {
        press(h.board)
        return
      }
      if (picked === null) return
      const { places, waiting: under } = p()
      const k = places.findIndex((r) => within(q, r, 5))
      if (k >= 0) place(picked, k)
      else if (within(q, under, 4) && placeOf(w(), picked) !== null) lower(picked)
      else take(null)
    },
    cancel() {
      calc.cancel()
      onCalc = false
      if (held?.moved) shop.play('back')
      held = null
      glow = { catcher: null, k: 0 }
      stale = true
    },
    // Another finger: what is held goes back to where it was.
    also() {
      if (held) finger.cancel?.()
    },
  }

  // ── the keyboard and the screen reader (TL-42) ──
  const boardKeys = [0, 1, 2, 3].map((i) =>
    stage.key('', () => {
      if (!shop.live()) return
      press(i)
      stage.say(picked === i ? NAME.taken : says(i))
    }),
  )
  const placeKeys = [0, 1, 2, 3].map((k) =>
    stage.key('', () => {
      const i = picked
      if (!shop.live() || i === null) return
      onward(i)
      place(i, k)
      stage.say(says(i))
    }),
  )
  const underKey = stage.key(NAME.under, () => {
    const i = picked
    if (!shop.live() || i === null) return
    boardKeys[i]?.node.focus()
    lower(i)
    stage.say(says(i))
  })
  const says = (i: number): string => `${NAME.board(r(), i)}, ${NAME.where(w(), i)}`
  /** The keyboard goes on to the next board that still lies under the shelf, or stays with this one. */
  function onward(i: number): void {
    const next = waiting(w()).find((b) => b !== i) ?? i
    boardKeys[next]?.node.focus()
  }
  function nameKeys(): void {
    if (!round || !work || !plan) return
    const q = plan
    boardKeys.forEach((key, i) => {
      key.name(says(i))
      key.pressed(picked === i)
      const m = restAt(i)
      key.at(m.x - q.w / 2, m.y - q.h / 2, q.w, q.h)
    })
    const from = picked === null ? null : placeOf(w(), picked)
    placeKeys.forEach((key, k) => {
      const r0 = q.places[k] ?? q.shelf
      key.node.hidden = picked === null || k === from
      key.name(NAME.place(r(), w(), k))
      key.at(r0.x, r0.y, r0.w, r0.h)
    })
    underKey.node.hidden = from === null
    const back = q.homes[picked ?? 0] ?? q.waiting
    underKey.at(back.x, back.y, back.w, back.h)
  }

  return {
    begin(next, kept) {
      round = next
      work = restore(next, kept)
      held = null
      picked = null
      show = null
      card = null
      plan = null
      at = []
      glow = { catcher: null, k: 0 }
      seed = 1 + Math.floor(shop.looks()() * 1e6)
      calc.away(false)
      stale = true
    },
    work: () => work ?? fresh(r()),
    ready: () => ready(r(), w()),
    opening: () => openingOf(r()),
    goal: () => goalOf(r()),
    told: () => told(r()),
    submit(): Judged {
      const set = w()
      const now = r()
      held = null
      picked = null
      // HS-20: it stays open until here. The counts need its place.
      calc.away(true)
      at = [0, 1, 2, 3].map((i) => ({ ...restAt(i), up: 0 }))
      nameKeys()
      const out = outcome(now, standing(set) ?? [])
      show = { out, open: 0, day: 0, known: 0, met: 0, end: 0 }
      const steps = daysOf(now, show, shop, () => {
        stale = true
      })
      return {
        right: isRight(now, set),
        line: lineFor(now, set),
        steps,
        told: cameTo(now, set),
      }
    },
    again: () => (round && work ? again(round, work) : null),
    finger,
    layout() {
      held = null
      plan = null
      card = null
      if (!round) return
      const q = p()
      calc.layout(q.calc, q.room)
      at = [0, 1, 2, 3].map(aim)
      drawStill()
      nameKeys()
      draw()
    },
    frame(dt) {
      if (!round || !work || !plan) return false
      let going = false
      at = at.map((was, i) => {
        const to = aim(i)
        if (shop.calm) return to
        const speed = held?.board === i && held.moved ? 26 : 14
        const next = {
          x: near(was.x, to.x, dt, speed),
          y: near(was.y, to.y, dt, speed),
          up: near(was.up, to.up, dt, 18),
        }
        going ||= next.x !== was.x || next.y !== was.y || next.up !== was.up
        return next
      })
      if (glow.catcher !== null && glow.k < 1) {
        glow = { ...glow, k: shop.calm ? 1 : Math.min(1, glow.k + dt * 8) }
        going = true
      }
      if (going || stale) draw()
      return calc.frame(dt) || going
    },
    hint() {
      if (!round || !work || !isFirstEver(round) || held || picked !== null || p().reads)
        return null
      const { board, place: k } = firstMove(round)
      const to = p().places[k]
      return to ? [restAt(board), middle(to)] : null
    },
    rest() {
      finger.cancel?.()
      if (picked !== null) take(null)
    },
  }
}

export const TIMBER_LAB: Kind<Round> = {
  ...TOWN,
  name: 'Timber Lab',
  keeper: ['emmett', 'Emmett'],
  place: frameOf,
  opening: OPENING,
  rounds: ROUNDS,
  learn: lessonsOf(LESSONS, art),
  story: {
    title: REAL.head,
    panels: REAL.pictures.map((it, i) => ({ ...it, art: PICTURES[i] ?? '' })),
    foot: [REAL.last],
  },
  room,
  make,
}
