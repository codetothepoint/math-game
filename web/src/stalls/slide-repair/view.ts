// Slide Repair up close (specs/stalls/w04-slide-repair.md): the protractor is laid on a broken corner and turned, its number is read,
// and the piece with that number goes in. Then somebody tries the slide.
import { CAST } from '../../places/compass-point/cast.js'
import { near } from '../../town-games/stage.ts'
import type { Judged, Kind, Shop, ShopGame } from '../shop/kind.ts'
import { cartArt } from './cart.ts'
import { desk } from './desk.ts'
import { go } from './ground.ts'
import { hands } from './hands.ts'
import { keysOf } from './keys.ts'
import { art } from './lessons.ts'
import { patch } from './pen.ts'
import { fit, place } from './plan.ts'
import { PICTURES } from './real.ts'
import { CALLED, RIDERS } from './riders.ts'
import { room } from './room.ts'
import * as w from './rounds.ts'
import { ROUNDS, type Slide } from './rounds.ts'
import { bench, inHand, over, under } from './scene.ts'
import { begin as beginShow, type Show } from './show.ts'
import { spotOf } from './spots.ts'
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

  let show: Show | null = null
  const all = desk(
    shop,
    () => {
      refresh()
    },
    () => {
      placeKeys()
    },
  )
  const { d, now, made, p, corners, lay, seen, benchWaits } = all
  const placeKeys = keysOf(shop, all)
  function refresh(): void {
    placeKeys()
    draw()
  }
  const { finger, moveTool } = hands(shop, all, refresh)

  // ── drawing ──
  const noted = (): string => noteOf(now(), made(), corners(), d.on, d.tool.turn, d.grip !== null)
  function draw(): void {
    d.stale = false
    if (!d.round || !d.work || show) return
    const s = seen()
    patch(lowG, d.work.bench ? '' : under(s))
    patch(highG, d.work.bench ? bench(s) : over(s))
    patch(
      cartG,
      cartArt(p().on, {
        slide: d.round,
        work: d.work,
        note: noted(),
        held: s.piece?.i ?? null,
        next: benchWaits() ? s.beat : 0,
        pressed: d.lit > 0 ? d.pressed : null,
      }),
    )
    patch(heldG, inHand(s))
  }
  const waits = (): boolean =>
    !shop.calm &&
    (made().tool === null ||
      d.grip?.moved === true ||
      benchWaits() ||
      (made().bench && made().bend === w.STRAIGHT))

  return {
    begin(next, was) {
      d.round = next
      d.work = w.read(next, was) ?? w.fresh(next)
      d.who = RIDERS[Math.floor(shop.looks()() * RIDERS.length)] ?? 'mina'
      d.grip = null
      show = null
      d.missed = null
      d.opens = Infinity
      all.forget()
      d.shown = false
      d.on = d.work.tool?.on ?? null
      for (const g of Object.values(showG)) patch(g, '')
      d.stale = true
    },
    opening: () => (d.round ? openingOf(d.round) : OPENING),
    foot: () => (d.round ? footOf(d.round) : REAL.foot),
    told: () => (d.round ? NAME.job(d.round) : ''),
    called: () => ({ submit: SEND[d.round?.job ?? 'fit'] }),
    work: () => d.work,
    ready: () => d.round !== null && d.work !== null && w.complete(d.round, d.work),
    again: () => d.missed,
    submit(): Judged {
      const [s, m] = [now(), made()]
      d.grip = null
      d.opens = Infinity
      const end = w.judge(s, m)
      // Level 5: what has to be changed is open.
      d.missed = end.right
        ? null
        : w.fallen(s, s.job === 'bend' ? { ...m, bench: end.at === 1 } : m, end.at)
      if (m.bench) {
        d.work = { ...m, bench: false }
        draw()
      }
      patch(lowG, '')
      patch(highG, '')
      patch(heldG, '')
      d.shown = true
      show = beginShow({ slide: s, work: m, end, who: d.who, plan: p, shop, groups: showG })
      show.layout()
      placeKeys()
      return {
        right: end.right,
        line: resultOf(s, end),
        steps: show.steps,
        told: NAME.end(s, m, CALLED[d.who]),
        ...(end.right ? {} : { again: CHANGE }),
      }
    },
    finger,
    layout() {
      d.grip = null
      if (!d.round || !d.work) return
      if (show) {
        show.layout()
        placeKeys()
        return
      }
      lay()
      refresh()
    },
    frame(dt, t) {
      if (!d.round || !d.work) return false
      d.clock = t
      if (show) return show.frame(dt)
      let going = false
      if (d.grip?.moved && d.grip.up < 1) {
        d.grip.up = Math.min(1, near(d.grip.up, 1, dt, 16) + 0.01)
        if (d.grip.what === 'tool') moveTool(d.grip)
        going = d.stale = true
      }
      if (d.lit > 0) {
        d.lit = Math.max(0, d.lit - dt)
        going = d.stale = true
      }
      if (d.opens !== Infinity && !d.grip) {
        going = true
        d.opens -= dt
        if (d.opens <= 0) all.turnTab(true)
      }
      const glows = waits()
      if (d.stale || glows) draw()
      return going || glows
    },
    hint() {
      if (!d.round || !d.work || d.grip || d.work.tool !== null) return null
      const g = p().ground
      return [go(d.tool, d.tool.turn + 90, g.r * 0.28), spotOf(g, 0)]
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
