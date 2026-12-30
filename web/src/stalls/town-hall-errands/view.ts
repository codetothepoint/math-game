// Town Hall Errands up close (specs/stalls/w04-town-hall-errands.md): the story on its cards, the lawn that everybody comes onto,
// and Maryam's pad, where the tally builds up to the number that the job is short of.
import { CAST } from '../../places/cogsworth/cast.js'
import { type Finger, type Key, type Point } from '../../town-games/stage.ts'
import type { Judged, Kind, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { cardArt, pictureHigh, type Look } from './cards.ts'
import { fair } from './fair.ts'
import { at } from './folk.ts'
import { room } from './hall.ts'
import { makeLawn } from './lawn.ts'
import { art } from './lessons.ts'
import { buttons, lines, pressesOf, sheet, type Open, type Press } from './pad.ts'
import { mostLines, plan, type Plan } from './plan.ts'
import { PICTURES } from './real.ts'
import { judge, OPS, ROUNDS, unitOf, type Errand, type Op } from './rounds.ts'
import { lotsOf, sceneOf } from './stand.ts'
import {
  bringIn,
  choose,
  isIn,
  KEEPS,
  NOTHING,
  pickOne,
  read,
  rowsOf,
  takeBack,
  type Keep,
  type Row,
  type Work,
} from './tally.ts'
import { CHANGE, footOf, LESSONS, NAME, OPENING, openingOf, REAL, RESULT } from './words.ts'

const inside = (r: Rect, p: Point, by = 0): boolean =>
  p.x > r.x - by && p.x < r.x + r.w + by && p.y > r.y - by && p.y < r.y + r.h + by
/** How far the frame's hand goes down from where it points, in dp. */
const HAND = 47
const CARDS = Math.max(...ROUNDS.pool(5).map((e) => e.cards.length))
const LINES = Math.max(...ROUNDS.pool(5).map(mostLines))

function make(shop: Shop): ShopGame<Errand> {
  const { stage } = shop
  const playG = stage.group()
  const layer = (): SVGGElement => stage.group(playG)
  const lawn = makeLawn(stage, layer())
  const cardGs = Array.from({ length: CARDS }, layer)
  const [padG, heldG] = [layer(), layer()] as const
  const show = fair(shop, stage.group())

  const drawn = new WeakMap<Element, string>()
  function put(g: Element, svg: string): void {
    if (drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }
  let round: Errand | null = null
  let work: Work = NOTHING
  /** A line that the player has opened again, and which of its buttons are out. */
  let reopened: { k: number; part: Row['part']; show: Open['show'] } | null = null
  /** A card in hand: `by` is where on it the finger is. */
  let held: { card: number; at: Point; by: Point; moved: boolean } | null = null
  let ended = false
  /** What was submitted, where it wasn't right: it is there to be changed (TE-13). */
  let missed: Work | null = null
  /** The frame asks for the first move of all, so the arrow is there too (TE-20). */
  let first = false

  const now = (): Errand => {
    if (!round) throw new Error('no round')
    return round
  }
  let kept: { key: string; plan: Plan } | null = null
  function p(): Plan {
    const l = shop.at()
    const { left, top, right, bottom } = l.view
    const key = [now().id, left, top, right, bottom].join()
    if (kept?.key !== key) kept = { key, plan: plan(l, now()) }
    return kept.plan
  }
  const rows = (): Row[] => rowsOf(now(), work)
  const total = (): number | null => rows().at(-1)?.goes ?? null

  /** The one line with its buttons out: the one the player opened, or else the last, while it is open or has three to pick from. */
  function open(all: readonly Row[]): Open | null {
    const i = all.findIndex((r) => r.k === reopened?.k && r.part === reopened.part)
    const last = all.at(-1)
    if (reopened && i >= 0) return { i, show: reopened.show }
    if (!last || last.part === 'only') return null
    if (!last.op) return { i: all.length - 1, show: 'signs' }
    return last.part === 'op' && last.out?.rest ? { i: all.length - 1, show: 'three' } : null
  }
  const presses = (all = rows()): Press[] => pressesOf(p().pad, all, open(all), p().dp)

  // ── drawing ──
  const faces = new Map<string, string>()
  function face(card: number, r: Rect, look: Look): string {
    const e = now()
    const key = [e.id, card, r.w, r.h, look].join()
    const c = e.cards[card]
    const svg = faces.get(key) ?? (c ? cardArt(e, c, r, p().dp, look) : '')
    faces.set(key, svg)
    return svg
  }
  function drawCards(): void {
    const { cards } = p()
    cardGs.forEach((g, i) => {
      const r = cards[i]
      const away = held?.moved && held.card === i
      put(g, r ? at(r.x, r.y, face(i, r, away || isIn(work, i) ? 'gone' : 'here')) : '')
    })
    const r = held?.moved ? cards[held.card] : undefined
    if (held && r) {
      const [x, y] = [held.at.x - held.by.x, held.at.y - held.by.y]
      put(heldG, face(held.card, r, 'held'))
      heldG.setAttribute(
        'transform',
        `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(-2 ${(r.w / 2).toFixed(1)} ${(r.h / 2).toFixed(1)})`,
      )
    }
    heldG.style.display = held && r ? '' : 'none'
  }
  function drawGround(): void {
    const { lawn: r, dp, cards } = p()
    const empty = work.in.length === 0
    lawn.ground(r, dp, sceneNow().rings, {
      hot: held?.moved === true,
      empty,
      guide: first && empty && !held?.moved ? (cards[0] ?? null) : null,
    })
  }
  const sceneNow = () => sceneOf(now(), lotsOf(now(), work), p().lawn, p().dp)
  function drawPad(): void {
    const e = now()
    const { pad, dp } = p()
    const all = rows()
    const out = open(all)
    put(
      padG,
      sheet(e, pad, total(), dp) +
        lines(e, pad, all, out, work.in[0]?.card ?? 0, dp) +
        buttons(presses(all), out ? all[out.i] : undefined, dp),
    )
  }
  function draw(moves: 'still' | 'on' | 'back'): void {
    if (!round || ended) return
    drawCards()
    drawGround()
    drawPad()
    lawn.show(round, sceneNow(), p().lawn, shop.calm ? 'still' : moves)
    placeKeys()
    stage.wake()
  }

  // ── keys ──
  const cardKeys: Key[] = Array.from({ length: CARDS }, (_, i) =>
    stage.key('', () => {
      tapCard(i)
    }),
  )
  const lineKeys: Key[] = Array.from({ length: LINES }, (_, i) =>
    stage.key('', () => {
      tapLine(i)
    }),
  )
  const signKeys = OPS.map((op) => ({
    op,
    key: stage.key(NAME.key[op], () => {
      press(op)
    }),
  }))
  const keepKeys = KEEPS.map((keep) => ({
    keep,
    key: stage.key('', () => {
      pick(keep)
    }),
  }))
  function placeKeys(): void {
    const e = now()
    const live = shop.live() && !ended
    const { cards } = p()
    const place = (key: Key, r: Rect | undefined): void => {
      key.node.hidden = !live || !r
      key.on(live && r !== undefined)
      if (r) key.at(r.x, r.y, r.w, r.h)
    }
    cardKeys.forEach((key, i) => {
      place(key, cards[i])
      const c = e.cards[i]
      if (c) key.name(isIn(work, i) ? NAME.back(e, c) : NAME.card(e, c))
    })
    const all = rows()
    const out = open(all)
    const there = presses(all)
    const row = out ? all[out.i] : undefined
    lineKeys.forEach((key, i) => {
      place(key, there.find((q) => q.what === 'line' && q.i === i)?.at)
      if (all[i]) key.name(NAME.line(all, i))
    })
    for (const { op, key } of signKeys) {
      place(key, there.find((q) => q.what === 'sign' && q.op === op)?.at)
      key.pressed(row?.op === op)
    }
    for (const { keep, key } of keepKeys) {
      place(key, there.find((q) => q.what === 'keep' && q.keep === keep)?.at)
      if (row?.out) key.name(NAME.three(row.out)[keep])
      key.pressed(row?.keep === keep)
    }
  }

  // ── moves ──
  const can = (): boolean => shop.live() && round !== null && !ended
  function set(next: Work, moves: 'on' | 'back' = 'on'): void {
    work = next
    reopened = null
    first = false
    draw(moves)
    shop.changed()
    shop.say(NAME.tally(rows()))
  }
  function comeIn(card: number): void {
    const e = now()
    shop.play('card')
    const crops = unitOf(e.kind) !== 'people'
    shop.play(crops ? 'tumble' : e.cards[card]?.each ? 'windup' : 'patter')
    set(bringIn(e, work, card))
  }
  function tapCard(card: number): void {
    if (!can() || !now().cards[card]) return
    if (isIn(work, card)) {
      shop.play('back')
      set(takeBack(now(), work, card), 'back')
    } else comeIn(card)
  }
  /** Opens a line again. The line that is open anyway has its buttons out already. */
  function tapLine(i: number): void {
    const all = rows()
    const r = all[i]
    if (!can() || !r || r.part === 'only') return
    const out = open(all)
    // Tapped once more, it is as it was.
    if (out?.i === i && out.show === 'signs') {
      if (!r.op) return
      reopened = null
    } else reopened = { k: r.k, part: r.part, show: 'signs' }
    shop.play('lift')
    draw('on')
    shop.say(reopened ? NAME.signs(r) : NAME.tally(rows()))
  }
  function press(op: Op): void {
    const all = rows()
    const out = open(all)
    const r = out ? all[out.i] : undefined
    if (!can() || !r || out?.show !== 'signs') return
    shop.play('write')
    // The sign it has already, again: what was picked of it stays, and can be picked anew.
    if (r.op === op) {
      reopened = r.out?.rest ? { k: r.k, part: r.part, show: 'three' } : null
      draw('on')
      shop.say(NAME.tally(all.slice(0, (out?.i ?? 0) + 1)))
      return
    }
    shop.play('hop')
    set(choose(now(), work, r, op))
  }
  function pick(keep: Keep): void {
    const all = rows()
    const out = open(all)
    const r = out ? all[out.i] : undefined
    if (!can() || !r || out?.show !== 'three') return
    shop.play('write')
    set(pickOne(now(), work, r, keep))
  }
  const finger: Finger = {
    down(a) {
      if (!can()) return
      const { cards } = p()
      const card = cards.findIndex((r) => inside(r, a))
      const r = cards[card]
      held = r ? { card, at: a, by: { x: a.x - r.x, y: a.y - r.y }, moved: false } : null
    },
    move(a) {
      // One that is in stays where it is: a tap takes it back.
      if (!held || isIn(work, held.card)) return
      const starts = !held.moved
      held = { ...held, at: a, moved: true }
      drawCards()
      if (!starts) return
      shop.play('lift')
      shop.begun()
      drawGround()
    },
    up(a, far) {
      const h = held
      held = null
      if (!can()) return
      const { cards, lawn: grass, pad, dp } = p()
      if (h?.moved) {
        const r = cards[h.card]
        const mid = r ? { x: a.x - h.by.x + r.w / 2, y: a.y - h.by.y + r.h / 2 } : a
        // The pad is as good as the lawn: some of the cards are right over it.
        const over = (on: Rect): boolean => inside(on, a, 8 * dp) || inside(on, mid)
        if (over(grass) || over(pad.all)) comeIn(h.card)
        else {
          shop.play('back')
          draw('on')
        }
        return
      }
      // What a drag leaves when the window changes under it is no tap.
      if (far) return
      if (h) {
        tapCard(h.card)
        return
      }
      if (!inside(pad.all, a)) return
      const there = presses()
      const button = there.find((q) => q.what !== 'line' && inside(q.at, a, 3 * p().dp))
      if (button?.what === 'sign') press(button.op)
      else if (button?.what === 'keep') pick(button.keep)
      else {
        // A line is thinner than a finger: the nearest one, where one is near enough.
        const near = there
          .flatMap((q) => (q.what === 'line' ? [q] : []))
          .map((q) => ({ i: q.i, d: Math.abs(q.at.y + q.at.h / 2 - a.y) }))
          .sort((x, y) => x.d - y.d)[0]
        if (near && near.d < 26 * p().dp) tapLine(near.i)
      }
    },
    cancel() {
      if (!held) return
      held = null
      if (round && !ended) draw('on')
    },
  }

  return {
    begin(next, was) {
      round = next
      work = read(was, next) ?? NOTHING
      reopened = null
      held = null
      ended = first = false
      missed = null
      playG.style.display = ''
      playG.style.opacity = ''
      show.clear()
      lawn.clear()
      faces.clear()
      kept = null
    },
    opening: () => (round ? openingOf(round) : OPENING),
    foot: () => (round ? footOf(round) : REAL.foot),
    told: () => (round ? NAME.story(round) + (work.in.length ? ` ${NAME.holds(rows())}` : '') : ''),
    work: () => work,
    ready: () => round !== null && total() !== null,
    again: () => missed,
    submit(): Judged {
      const e = now()
      const n = total() ?? 0
      const how = judge(e, n)
      held = null
      ended = true
      missed = how === 'right' ? null : work
      placeKeys()
      return {
        right: how === 'right',
        line: RESULT[how],
        steps: show.begin(e, n, how, playG),
        told: NAME.end(e, n),
        ...(how === 'right' ? {} : { again: CHANGE }),
      }
    },
    finger,
    layout() {
      held = null
      if (!round) return
      if (ended) {
        placeKeys()
        show.draw()
        return
      }
      draw('still')
    },
    frame(dt) {
      if (ended) show.frame()
      return round && !ended ? lawn.frame(dt) : false
    },
    hint() {
      if (!round || held || work.in.length) return null
      const { cards, lawn: grass, dp } = p()
      const [r, c] = [cards[0], round.cards[0]]
      if (!r || !c) return null
      if (!first) {
        first = true
        drawGround()
      }
      // On the picture, and with the whole of the hand over the words.
      const from = {
        x: r.x + r.w / 2,
        y: r.y + Math.max(8 * dp, pictureHigh(round, c, r, dp) - HAND * shop.at().view.dp),
      }
      // With reduce motion on it stays there, and the arrow on the grass shows the way.
      return [
        from,
        shop.calm ? from : { ...from, y: Math.min(grass.y + grass.h * 0.5, r.y + r.h + 96 * dp) },
      ]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const ERRANDS: Kind<Errand> = {
  name: 'Town Hall Errands',
  keeper: ['maryam', 'Maryam'],
  cast: CAST,
  opening: OPENING,
  stays: true,
  reads: (e, work) => read(work, e) !== null,
  firstTry: true,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  story: {
    title: REAL.title,
    panels: REAL.cards.map((c, i) => ({ ...c, art: PICTURES[i] ?? '' })),
    foot: REAL.foot,
  },
  room,
  make,
}
