// Right turns only up close (specs/games/w04-compass-point.md CO-901 to CO-908): AST-3R and an ice cream cart that can't turn left.
import { CAST } from '../../places/compass-point/cast.js'
import type { StallGame } from '../../stalls/types.ts'
import { card, legible, redrawn, type Sheet, sheetFor, text } from '../fair.ts'
import { lanes } from '../lamplighter/pieces.ts'
import { makeOnlooker, type Onlooker } from '../person.ts'
import { makeSign } from '../signs.ts'
import { makeStage, type Point, type View } from '../stage.ts'
import type { GameHost } from '../types.ts'
import * as rules from './cart.ts'
import { type At, between, type Lie, lieOf, type Room } from './lay.ts'
import { ORDERS, WAYS } from './orders.ts'
import {
  arrow,
  block,
  cart,
  cone,
  DAY,
  dots,
  green,
  INK,
  mat,
  plant,
  sign,
  wish,
} from './pieces.ts'

/** Seconds for a step, and for each scoop. */
const PACE = { on: 0.46, right: 0.66, scoop: 0.3 } as const
/** How near to an arrow, a lane or the cart a finger may be, in dp. */
const NEAR = { arrow: 36, lane: 20, cart: 40 } as const
const SIDES = ['up', 'to the right', 'down', 'to the left'] as const
/** As many as the child likes. */
const scoopsOf = (order: number): number => 3 + ((order * 2) % 5)

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : rules.read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now = was ?? rules.NEW
  let played = now.steps.length > 0
  let sheet: Sheet = { shape: 'wide', w: 980, h: 474 }
  let view: View | null = null
  let lie: Lie | null = null
  let board: Room = { x: 0, y: 0, w: 1, h: 1 }

  const stage = makeStage(box, host, {
    name: 'Right turns only',
    wide: [980, 474],
    tall: [640, 1300],
    letsGo: true,
    fit(w, h, safe) {
      const s = sheetFor(w, h, safe)
      sheet = s.sheet
      return s.fit
    },
    layout(v) {
      view = v
      lay()
    },
  })
  const ground = stage.group()
  const moving = stage.group()
  const side = stage.group()
  const kids: Readonly<Record<'chandra' | 'inge', Onlooker>> = {
    chandra: makeOnlooker(stage, host, CAST.chandra),
    inge: makeOnlooker(stage, host, CAST.inge),
  }
  const blue = { fill: '#bfe0f5' }
  const undo = makeSign(stage, 'Back a step', 'Back a step', () => goBack(), blue)
  const again = makeSign(stage, 'Start over', 'Start over', () => startOver(), blue)
  const more = makeSign(stage, 'Next order', 'Next order', () => {
    now = rules.next(now)
    move = null
    scoops = 0
    keep()
    host.play('patter')
    lay()
    stage.say(`Another order. ${tells()}`)
  }, { fill: '#7ccf6b' }) // prettier-ignore
  const dp = (): number => stage.view().dp
  const who = (): 'chandra' | 'inge' => rules.orderOf(now).who
  const nameOf = (): string => (who() === 'inge' ? 'Inge' : 'Chandra')

  // ── what stays where it is ──
  function lay(): void {
    if (!view) return
    const { shape, w, h } = sheet
    let all: Room
    let signs: Room[]
    if (shape === 'wide') {
      const x = w - 196
      all = { x: 6, y: 60, w: x - 20, h: h - 64 }
      board = { x, y: 62, w: 192, h: 232 }
      signs = [{ x, y: h - 162, w: 192, h: 70 }, { x, y: h - 80, w: 192, h: 70 }, { x, y: h - 128, w: 192, h: 84 }] // prettier-ignore
    } else if (shape === 'roomy') {
      const [x, y] = [w - 262, h - 172]
      all = { x: 8, y: 6, w: w - 16, h: h - 192 }
      board = { x: 18, y, w: x - 40, h: 158 }
      signs = [{ x, y, w: 246, h: 74 }, { x, y: y + 84, w: 246, h: 74 }, { x, y: y + 32, w: 246, h: 94 }] // prettier-ignore
    } else {
      const y = h - 262
      const half = (w - 42) / 2
      all = { x: 4, y: 4, w: w - 8, h: h - 276 }
      board = { x: 14, y, w: w - 28, h: 138 }
      signs = [{ x: 14, y: y + 154, w: half, h: 92 }, { x: 28 + half, y: y + 154, w: half, h: 92 }, { x: w / 2 - 170, y: y + 154, w: 340, h: 92 }] // prettier-ignore
    }
    for (const [i, s] of [undo, again, more].entries()) {
      const q = signs[i] as Room
      s.at(q.x, q.y, q.w, q.h)
    }
    const order = rules.orderOf(now)
    lie = lieOf(order, shape, all)
    const k = lie.lanes
    const small = (p: At): At => [p[0] / k, p[1] / k]
    ground.innerHTML =
      green(view) +
      around(view, lie, [board, ...signs]) +
      `<g transform="scale(${k.toFixed(4)})">${lanes(
        lie.lines.map((l) => l.map(small)),
        lie.rounds.map(small),
        22,
        [],
        DAY,
      )}</g>` + // prettier-ignore
      mat(lie.at(...order.to), lie.half + 5) +
      lie.blocks.map((b) => block(b.at, b.w, b.h, b.i + now.order)).join('')
    label()
    draw()
  }
  /** Trees and gorse on the grass round the lanes, wherever there is room for one. */
  function around(v: View, l: Lie, keep: readonly Room[]): string {
    const [xs, ys] = [l.rounds.map((p) => p[0]), l.rounds.map((p) => p[1])]
    const far = l.half + 8
    const taken: Room[] = [
      ...keep,
      {
        x: Math.min(...xs) - far,
        y: Math.min(...ys) - far,
        w: Math.max(...xs) - Math.min(...xs) + 2 * far,
        h: Math.max(...ys) - Math.min(...ys) + 2 * far,
      },
    ]
    const all: [number, number, boolean][] = []
    for (let i = 0; i < 90; i++) {
      const tall = i % 3 !== 1
      const [w, h] = tall ? [64, 78] : [50, 30]
      const x = v.left + ((i * 0.618) % 1) * (v.right - v.left)
      const y = v.top + ((i * 0.7548 + 0.2) % 1) * (v.bottom - v.top + 30)
      const q = { x: x - w / 2, y: y - h, w, h }
      // clear of the corner buttons and the opening line too
      const top = y - h < v.top + 64 * v.dp
      if (top || taken.some((o) => q.x < o.x + o.w + 6 && o.x < q.x + q.w + 6 && q.y < o.y + o.h + 6 && o.y < q.y + q.h + 6)) continue // prettier-ignore
      taken.push(q)
      all.push([x, y, tall])
    }
    return all.sort((a, b) => a[1] - b[1]).map(([x, y, tall]) => plant(x, y, tall)).join('') // prettier-ignore
  }

  // ── the cart on its way ──
  /** The step that is being shown: from one crossing to the next, and whether it goes on or back. */
  let move: { a: rules.Spot; b: rules.Spot; t: number; on: boolean } | null = null
  /** How many scoops are on the cone. */
  let scoops = rules.isDone(now) ? scoopsOf(now.order) : 0
  let shake = { t: 0, left: false }
  let pulse = 0
  const put = redrawn()
  const place = (): { at: At; turn: number } => {
    const l = lie as Lie
    const at = rules.where(now)
    return move ? between(l, move.a, move.b, move.t) : between(l, at, at, 1)
  }
  /** Where it has been: a little to the right of the middle of each lane, so that there and back are two lines. */
  function been(): At[] {
    const l = lie as Lie
    const all = [...rules.spots(now), ...(move && !move.on ? [move.b] : [])]
    if (all.length < 2) return []
    const aside = 7 * l.size
    const right = (s: rules.Spot): At => WAYS[(l.way(s[2]) + 1) % 4] ?? [0, 0]
    return all.map((s, i): At => {
      // round a corner it is the inside of both lanes
      const [a, b] = [right(all[Math.max(1, i)] as rules.Spot), all[i + 1]]
      const last = i === all.length - 1
      const [x, y] = last ? place().at : l.at(s[0], s[1])
      const [u, v] = b && i > 0 && b[2] !== s[2] ? right(b) : [0, 0]
      return [x + (a[0] + u) * aside, y + (a[1] + v) * aside]
    })
  }
  const targets = (): { s: rules.Step; to: rules.Spot; at: At }[] => {
    const here = rules.where(now)
    return rules.ways(now).flatMap((s) => {
      const to = rules.step(rules.orderOf(now), here, s)
      return to && lie ? [{ s, to, at: lie.at(to[0], to[1]) }] : []
    })
  }
  const round = (): number => Math.max(24 * dp(), 25 * (lie?.size ?? 1))
  function draw(): void {
    if (!lie) return
    const { at, turn } = place()
    const k = lie.size
    const [x, y] = lie.child
    const wobble = shake.t > 0 ? Math.sin(shake.t * 34) * shake.t * (shake.left ? 0.2 : 0.1) : 0
    const beat = host.calm || played ? 0 : Math.sin(pulse * 4) * 2
    const look = lie.way(rules.where(now)[2])
    const done = rules.isDone(now) && !move
    put(
      moving,
      dots(been(), k) +
        (done || scoops > 0
          ? cone(x + lie.side * 31 * k, y - 8 * k, scoops, 1.05 * k, host.calm ? 0 : Math.sin(pulse * 3.2) * 0.8) // prettier-ignore
          : wish(x + lie.side * 43 * k, y - 52 * k, 0.92 * k, lie.side)) +
        (move
          ? ''
          : targets()
              .map((t) => arrow(t.at, round() + beat, look, t.s === 'right'))
              .join('')) + // prettier-ignore
        cart(at, turn + wobble, k),
    )
    beside()
    const child = kids[who()]
    kids[who() === 'inge' ? 'chandra' : 'inge'].show(false)
    child.show(true)
    child.mood('glad', !done || scoops < scoopsOf(now.order))
    child.at(x, y, 0.72 * k, lie.side * 0.35)
  }
  /** The card: the cart's sign, and who the ice cream is for, or what there is to do. */
  function beside(): void {
    const { x, y, w, h } = board
    const slim = w < 240
    const stuck = rules.isStuck(now) && !move
    const rows: [string, number, string][] = [
      ['Right turns only', slim ? 20 : 34, INK],
      ...(rules.isDone(now) && !move
        ? [['Delivered!', slim ? 24 : 36, '#2f7a43'] as const]
        : stuck
          ? slim
            ? [['No way on.', 19, '#a8431f'] as const, ['Take a step back.', 19, '#a8431f'] as const] // prettier-ignore
            : [['No way on. Take a step back.', 27, '#a8431f'] as const]
          : slim
            ? [['Ice cream', 19, INK] as const, [`for ${nameOf()}`, 19, INK] as const]
            : [[`Ice cream for ${nameOf()}`, 27, INK] as const]),
    ].map(([t, size, ink]) => [t as string, Math.max(size as number, legible(dp())), ink as string])
    const r = slim ? 36 : 42
    const gap = slim ? 9 : 14
    const high = rows.reduce((s, [, size]) => s + size + gap, -gap)
    const mid = slim ? x + w / 2 : x + (w + 2 * r + 30) / 2
    let foot = slim ? y + 2 * r + 28 + (h - 2 * r - 30 - high) / 2 : y + (h - high) / 2 - 2
    put(
      side,
      card(x, y, w, h) +
        sign(slim ? mid : x + r + 24, slim ? y + r + 20 : y + h / 2, r) +
        rows
          .map(([t, size, ink]) => {
            foot += size + gap
            return text(mid, foot - gap - size * 0.14, size, t, ink)
          })
          .join(''),
    )
  }

  // ── names, for a keyboard and a screen reader ──
  const spotName = ([x, y]: readonly number[]): string => `row ${String((y ?? 0) + 1)}, crossing ${String((x ?? 0) + 1)}` // prettier-ignore
  const tells = (): string => {
    const here = rules.where(now)
    const o = rules.orderOf(now)
    if (rules.isDone(now)) return `Delivered! ${nameOf()} gets a cone with ${String(scoopsOf(now.order))} scoops.` // prettier-ignore
    const can = rules.ways(now)
    const open = can.length === 2 ? 'It can go straight on or turn right.' : can[0] === 'on' ? 'It can go straight on.' : can[0] === 'right' ? 'It can turn right.' : 'No way on. Take a step back.' // prettier-ignore
    return `The cart is at ${spotName(here)}, and looks ${SIDES[lie?.way(here[2]) ?? here[2]] ?? ''}. ${nameOf()} is at ${spotName(o.to)}. ${open}` // prettier-ignore
  }
  const keys = {
    on: stage.key('Straight on', () => take('on')),
    right: stage.key('Turn right', () => take('right')),
  }
  function label(): void {
    const can = targets()
    for (const s of ['on', 'right'] as const) {
      const t = can.find((c) => c.s === s)
      const key = keys[s]
      key.node.hidden = rules.isDone(now)
      key.node.setAttribute('aria-disabled', String(!t))
      const [x, y] = t?.at ?? place().at
      key.at(x - 26, y - 26, 52, 52)
    }
    const done = rules.isDone(now)
    more.show(done && !stage.reacting())
    undo.show(!done)
    again.show(!done)
    undo.rest(!now.steps.length)
    again.rest(!now.steps.length)
  }

  // ── moves ──
  let saved = rules.write(now)
  function keep(): void {
    const words = rules.write(now)
    if (words !== saved) host.write(words)
    saved = words
  }
  /** It counts at once, and the cart goes there (TG-26). A step that is still being shown is at its end. */
  function take(s: rules.Step): void {
    const a = rules.where(now)
    const on = rules.go(now, s)
    if (on === now) return refuse(s === 'on' ? a[2] : (a[2] + 1) % 4)
    now = on
    move = host.calm ? null : { a, b: rules.where(now), t: 0, on: true }
    shake.t = 0
    played = true
    host.begun()
    keep()
    host.play(rules.isStuck(now) ? 'sigh' : 'hop')
    if (rules.isDone(now)) finish()
    else stage.say(tells())
    label()
    draw()
    stage.wake()
  }
  /** It can't go that way: to the left, round, or where there is no lane. */
  function refuse(way: number): void {
    if (rules.isDone(now)) return
    const turn = (way - rules.where(now)[2] + 4) % 4
    move = null
    shake = { t: host.calm ? 0 : 1, left: turn === 3 }
    host.play(turn === 3 ? 'squeak' : 'tick')
    stage.say(turn === 3 ? 'The cart can’t turn left.' : turn === 2 ? 'The cart can’t turn round.' : 'There is no lane that way.') // prettier-ignore
    draw()
    stage.wake()
  }
  function goBack(): void {
    if (!now.steps.length || rules.isDone(now)) return
    const b = rules.where(now)
    now = rules.back(now)
    move = host.calm ? null : { a: rules.where(now), b, t: 1, on: false }
    keep()
    host.play('patter')
    stage.say(tells())
    label()
    draw()
    stage.wake()
  }
  function startOver(): void {
    if (!now.steps.length || rules.isDone(now)) return
    now = rules.over(now)
    move = null
    keep()
    host.play('patter')
    stage.say(tells())
    label()
    draw()
  }
  /** CO-904: one scoop after another, as many as the child likes. */
  function finish(): void {
    const all = scoopsOf(now.order)
    const first = move ? 0.75 : 0.1
    stage.say(tells())
    stage.react(
      [
        ...Array.from({ length: all }, (_, i) => ({
          at: first + i * PACE.scoop,
          for: PACE.scoop,
          show: (t: number) => (scoops = i + Math.max(0.001, t)),
          sound: () => host.play('cherry', i),
        })),
        { at: first + all * PACE.scoop, for: 0.5, sound: () => host.play('cheer') },
      ],
      () => {
        move = null
        scoops = all
        label()
        draw()
      },
    )
  }

  // ── by hand ──
  /** The cart is held: where it was when the finger took it, or after the last step it took along. */
  let grip: { from: At; refused: number } | null = null
  /** The finger came down on none of the signs. */
  let free = true
  /** The finger pushes the cart one of the four ways, once it is far enough from it. */
  function shove(p: Point, least: number): void {
    if (!grip || !lie || rules.isDone(now)) return
    const [dx, dy] = [p.x - grip.from[0], p.y - grip.from[1]]
    const across = Math.abs(dx) > Math.abs(dy)
    if (Math.abs(across ? dx : dy) < least * (across ? lie.gap[0] : lie.gap[1])) return
    const drawn = across ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0
    const here = rules.where(now)
    const turn = (drawn - lie.way(here[2]) + 4) % 4
    const s = turn === 0 ? 'on' : turn === 1 ? 'right' : null
    if (s && rules.ways(now).includes(s)) {
      take(s)
      const at = rules.where(now)
      grip = { from: lie.at(at[0], at[1]), refused: -1 }
    } else if (grip.refused !== drawn) {
      grip.refused = drawn
      // it has just come from there
      if (turn !== 2 || !now.steps.length) refuse((here[2] + turn) % 4)
    }
  }
  const reach = (a: At, b: At, p: Point): number => {
    const [ux, uy] = [b[0] - a[0], b[1] - a[1]]
    const t = Math.max(0.3, Math.min(1, ((p.x - a[0]) * ux + (p.y - a[1]) * uy) / (ux * ux + uy * uy || 1))) // prettier-ignore
    return Math.hypot(a[0] + ux * t - p.x, a[1] + uy * t - p.y)
  }
  stage.finger({
    atOnce: true,
    down(p) {
      grip = null
      free = !(undo.hit(p) || again.hit(p) || more.hit(p))
      if (!free || !lie || rules.isDone(now)) return
      const at = rules.where(now)
      const from = lie.at(at[0], at[1])
      if (Math.hypot(p.x - from[0], p.y - from[1]) < NEAR.cart * dp()) grip = { from, refused: -1 }
    },
    move(p) {
      shove(p, 0.42)
    },
    up(p, far) {
      const held = grip
      if (held && far) shove(p, 0.24)
      grip = null
      if (held || far || !free || !lie || rules.isDone(now)) return
      const at = rules.where(now)
      const here = lie.at(at[0], at[1])
      // an arrow, or the lane that goes to it
      const [best] = targets()
        .map((t) => ({ t, d: Math.hypot(t.at[0] - p.x, t.at[1] - p.y), on: reach(here, t.at, p) }))
        .filter(({ d, on }) => d < Math.max(NEAR.arrow * dp(), round()) || on < NEAR.lane * dp())
        .sort((a, b) => a.on - b.on)
      if (best) return take(best.t.s)
      // another crossing beside the cart
      const way = [0, 1, 2, 3].find((w) => {
        const [dx, dy] = WAYS[w] ?? [0, 0]
        const [u, v] = (lie as Lie).at(at[0] + dx, at[1] + dy)
        return Math.hypot(u - p.x, v - p.y) < NEAR.arrow * dp()
      })
      if (way !== undefined) refuse(way)
    },
    cancel() {
      grip = null
    },
  })
  let resting = false
  stage.scope.addEventListener('keydown', (e: KeyboardEvent) => {
    if (resting || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
    const s = ({ ArrowUp: 'on', ArrowRight: 'right' } as const)[e.key as 'ArrowUp' | 'ArrowRight']
    const way = { ArrowLeft: 3, ArrowDown: 2 }[e.key]
    if (!s && way === undefined) return
    e.preventDefault()
    // held down it goes one step, not through the whole town
    if (e.repeat || stage.taken()) return
    if (s) take(s)
    else if (way !== undefined) refuse((rules.where(now)[2] + way) % 4)
  })

  if (rules.isDone(now)) host.begun()
  stage.frame((dt) => {
    pulse += dt
    shake.t = Math.max(0, shake.t - dt * 2.2)
    if (move) {
      const turns = move.a[2] !== move.b[2]
      move.t += ((move.on ? 1 : -1) * dt) / (turns ? PACE.right : PACE.on)
      if (move.t >= 1 || move.t <= 0) move = null
    }
    draw()
    return (
      move !== null || shake.t > 0 || stage.reacting() || (!host.calm && (!played || scoops > 0))
    )
  })
  const game = stage.game({
    rest() {
      resting = true
      stage.hurry()
      move = null
      label()
      draw()
    },
  })
  return {
    ...game,
    front() {
      resting = false
      game.front()
    },
  }
}
/** For the tests: how many orders there are, and how many scoops each child likes. */
export const SCOOPS = ORDERS.map((_, i) => scoopsOf(i))
