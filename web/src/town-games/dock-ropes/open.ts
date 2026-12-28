// The dock ropes up close (specs/games/w04-port-ledger.md PG-101 to PG-107).
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, oval, path, word } from '../draw.ts'
import { stone } from '../harbor.ts'
import { makeSign } from '../signs.ts'
import { ease, makeStage, type Point } from '../stage.ts'
import type { GameHost } from '../types.ts'
import {
  area,
  at as ropeAt,
  between,
  clear,
  high,
  lay,
  NEW,
  paint,
  read,
  right,
  type Rope,
  roped,
  type Ropes,
  SIDE,
  SLABS,
  slabsOf,
  take,
  wide,
  write,
} from './ropes.ts'

const CELL = 100
const EDGE = 26
const FLOOR = SIDE * CELL + 2 * EDGE
/** Seconds a rope's tag stays once the rope is laid. */
const STAYS = 1.6

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now: Ropes = was ?? NEW
  let played = was !== null && was.ropes.length > 0
  /** The slab chosen as a corner. */
  let corner: number | null = null
  /** The rope a finger is laying. */
  let hand: { readonly from: number; to: number } | null = null
  /** The slab a keyboard is on. */
  let aim: number | null = null
  /** The rope just laid, while its tag still shows, and for how long that is (PG-103). */
  let laid: Rope | null = null
  let left = 0

  const stage = makeStage(box, host, {
    name: 'Dock ropes',
    wide: [FLOOR + 230, FLOOR],
    tall: [FLOOR, FLOOR + 120],
    over: 40,
    layout(v) {
      ground.innerHTML = stone(v, v.top - 10, 330)
      if (v.tall) {
        again.at(EDGE, FLOOR + 30, 250, 78)
        other.at(FLOOR - EDGE - 330, FLOOR + 30, 330, 78)
      } else {
        again.at(FLOOR + 34, FLOOR - 230, 196, 82)
        other.at(FLOOR + 34, FLOOR - 118, 196, 82)
      }
      keys.forEach((k, i) => {
        const { x, y } = spot(i)
        k.at(x, y, CELL, CELL)
      })
    },
  })
  const spot = (i: number): Point => ({
    x: EDGE + (i % SIDE) * CELL,
    y: EDGE + Math.floor(i / SIDE) * CELL,
  })
  const ground = stage.group()
  stage.group(
    undefined,
    rect(0, 0, FLOOR, FLOOR, 14, { fill: '#cdb892', ink: '#8a6a45', w: 6 }) +
      Array.from({ length: SLABS }, (_, i) => {
        const { x, y } = spot(i)
        return rect(x + 2, y + 2, CELL - 4, CELL - 4, 7, {
          fill: ((i % SIDE) + Math.floor(i / SIDE)) % 2 ? '#fdf6e6' : '#f6ebd0',
          w: 0,
        })
      }).join(''),
  )
  const ropes = stage.group()
  const numbers = stage.group()
  const load = stage.group()
  const over = stage.group()
  const hint = stage.group()
  const crates = Array.from({ length: SLABS }, (_, i) => {
    const g = stage.group(
      load,
      rect(-37, -37, 74, 74, 9, { fill: '#efc286', w: 5 }) +
        path('M-37 -13H37M-37 13H37', { w: 4, ink: '#a5743f' }) +
        rect(-37, -37, 15, 74, 6, { fill: '#e2ac6c', w: 4 }) +
        rect(22, -37, 15, 74, 6, { fill: '#e2ac6c', w: 4 }),
    )
    g.setAttribute('visibility', 'hidden')
    const { x, y } = spot(i)
    return { g, x: x + CELL / 2, y: y + CELL / 2 }
  })
  function crate(i: number, t: number): void {
    const c = crates[i]
    if (!c) return
    c.g.setAttribute('visibility', t > 0 ? 'visible' : 'hidden')
    c.g.setAttribute(
      'transform',
      `translate(${String(c.x)} ${(c.y - (1 - ease(t)) * 90).toFixed(1)}) scale(${(0.6 + 0.4 * ease(t)).toFixed(3)})`,
    )
  }

  const keys = Array.from({ length: SLABS }, (_, i) =>
    stage.key('', () => {
      tap(i)
    }),
  )
  const again = makeSign(stage, 'Clear', 'Take up every rope', () => {
    if (!now.ropes.length) return void host.play('tick')
    corner = null
    laid = null
    change(clear(now), 'cloth')
    stage.say('Every rope is taken up.')
  })
  const other = makeSign(stage, 'New floor', 'Another floor', next)

  // ── drawing ──
  /** A rope laid round a space: green when it is right (PG-103). */
  function rope(r: Rope, how: 'laid' | 'right' | 'hand'): string {
    const { x, y } = spot(r.y0 * SIDE + r.x0)
    const [w, h] = [wide(r) * CELL - 18, high(r) * CELL - 18]
    const [in_, line, light] = {
      laid: ['#f8e2b4', '#d9a566', '#f3d3a0'],
      hand: ['#fdf1cf', '#e8bf84', '#fbe6bd'],
      right: ['#c9ebbd', '#5da244', '#a3d98f'],
    }[how]
    const to = (ink: string | undefined, width: number, more = ''): string =>
      rect(x + 9, y + 9, w, h, 20, { ink: ink ?? '', w: width, more })
    return (
      rect(x + 9, y + 9, w, h, 20, { fill: in_ ?? '', w: 0, more: 'opacity=".8"' }) +
      to('#5b3c1e', 17) +
      to(line, 10) +
      to(light, 4, 'stroke-dasharray="9 13"')
    )
  }
  function draw(): void {
    // one that is being laid, by a finger or from the corner chosen to where the keyboard is
    const to = hand ? hand.to : aim
    const from = hand ? hand.from : corner
    const mine = from !== null && to !== null && from !== to ? between(from, to) : null
    ropes.innerHTML =
      now.ropes.map((r) => rope(r, right(now.floor, r) ? 'right' : 'laid')).join('') +
      (mine ? rope(mine, 'hand') : '')
    numbers.innerHTML = now.floor
      .map((n, i) => {
        const { x, y } = spot(i)
        return n ? word(x + CELL / 2, y + CELL / 2 + 21, 58, String(n), '#174b48') : ''
      })
      .join('')
    over.innerHTML = ''
    if (corner !== null) {
      const { x, y } = spot(corner)
      over.innerHTML = oval(x + CELL / 2, y + CELL / 2, 33, 33, {
        ink: '#d95b45',
        w: 8,
        more: 'stroke-dasharray="14 9"',
      })
    }
    const said = mine ?? laid
    if (said) {
      const v = stage.view()
      const { x, y } = spot(said.y0 * SIDE + said.x0)
      const text = `${String(high(said))} × ${String(wide(said))} = ${String(area(said))}`
      const [w, h] = [190, 58]
      const [tx, ty] = [
        Math.max(v.left + 4, Math.min(v.right - w - 4, x + (wide(said) * CELL - w) / 2)),
        Math.max(v.top + 4, y - h + 4),
      ]
      over.innerHTML +=
        rect(tx, ty, w, h, 18, { fill: '#174b48', w: 5 }) +
        word(tx + w / 2, ty + h / 2 + 12, 34, text, '#fffaf0')
    }
  }
  const size = (r: Rope): string => `${String(high(r))} by ${String(wide(r))}`
  const place = (i: number): string =>
    `Row ${String(Math.floor(i / SIDE) + 1)}, column ${String((i % SIDE) + 1)}`
  function label(): void {
    const done = roped(now)
    keys.forEach((k, i) => {
      const n = now.floor[i] ?? 0
      const r = ropeAt(now, i)
      k.name(
        place(i) +
          (n ? `, number ${String(n)}` : '') +
          (r ? `, roped ${size(r)}${right(now.floor, r) ? ', right' : ''}` : '') +
          (i === corner ? ', chosen as a corner' : '') +
          (done ? '. All roped off. Another floor' : ''),
      )
      k.pressed(i === corner)
    })
  }

  // ── moves ──
  function change(to: Ropes, sound: 'cloth' | 'creak'): void {
    now = to
    played = true
    host.write(write(now))
    host.play(sound)
    if (!roped(now)) for (const i of crates.keys()) crate(i, 0)
    draw()
    label()
  }
  function tie(from: number, to: number): void {
    corner = null
    const r = between(from, to)
    laid = r
    left = STAYS
    change(lay(now, r), 'creak')
    if (roped(now)) return done()
    stage.say(
      `Roped ${size(r)}, ${String(area(r))} slabs${right(now.floor, r) ? ', and that is right' : ''}.`,
    )
    if (right(now.floor, r)) host.play('clack')
  }
  function tap(i: number): void {
    laid = null
    if (roped(now)) return next()
    if (corner !== null) {
      if (corner === i) {
        corner = null
        host.play('tick')
        stage.say('No corner chosen.')
      } else return tie(corner, i)
    } else {
      const r = ropeAt(now, i)
      if (r) {
        change(take(now, r), 'cloth')
        return void stage.say(`The rope round ${size(r)} is taken up.`)
      }
      corner = i
      host.begun()
      played = true
      host.play('peg')
      stage.say(`${place(i)} is one corner. Choose the one across from it.`)
    }
    draw()
    label()
  }
  /** PG-104: crates go down a space at a time, and a ship's bell rings. */
  function done(): void {
    stage.say('Every slab is roped off, and the crates go down. Press any slab for another floor.')
    const order = now.ropes.toSorted((a, b) => a.y0 - b.y0 || a.x0 - b.x0)
    const steps = order.flatMap((r, n) =>
      slabsOf(r).map((slab, k) => ({
        at: 0.25 + n * 0.17 + k * 0.025,
        for: 0.24,
        show: (t: number) => {
          crate(slab, t)
        },
        ...(k === 0 && {
          sound: () => {
            host.play('thump')
          },
        }),
      })),
    )
    const end = 0.6 + order.length * 0.17
    stage.react([
      ...steps,
      {
        at: end,
        for: 0.5,
        sound: () => {
          host.play('buoy', 1)
          host.play('star')
        },
      },
    ])
  }
  function next(): void {
    corner = null
    laid = null
    now = { floor: paint(Math.random, now.floor), ropes: [] }
    host.write(write(now))
    host.play('chalk')
    for (const i of crates.keys()) crate(i, 0)
    draw()
    label()
    stage.say(`Another floor, with ${String(now.floor.filter(Boolean).length)} numbers.`)
  }

  // ── by hand ──
  const slabAt = (p: Point, near = false): number | null => {
    let [x, y] = [Math.floor((p.x - EDGE) / CELL), Math.floor((p.y - EDGE) / CELL)]
    if (near) [x, y] = [Math.max(0, Math.min(SIDE - 1, x)), Math.max(0, Math.min(SIDE - 1, y))]
    return x >= 0 && y >= 0 && x < SIDE && y < SIDE ? y * SIDE + x : null
  }
  let down: number | null = null
  /** The finger has been on another slab since it came down. */
  let strayed = false
  stage.finger({
    down(p) {
      down = slabAt(p)
      strayed = false
      aim = null // a finger is at work now, wherever the keyboard was
    },
    move(p) {
      if (down === null || roped(now)) return
      const to = slabAt(p, true) ?? down
      if (hand?.to === to) return
      if (!hand) host.begun()
      hand = { from: down, to }
      played = true
      laid = null
      if (to !== down) {
        strayed = true
        host.play('peg')
      }
      draw()
    },
    up(p) {
      const mine = hand
      hand = null
      if (mine && mine.from !== mine.to) return tie(mine.from, mine.to)
      // out and back again: it was thought better of
      if (strayed) return draw()
      if (down !== null) tap(down)
      else if (!again.hit(p) && !other.hit(p)) host.play('tick')
    },
    cancel() {
      hand = null
      draw()
    },
  })
  keys.forEach((k, i) => {
    k.node.addEventListener(
      'focus',
      () => {
        aim = i
        if (corner !== null) draw()
      },
      { signal: stage.scope.signal },
    )
    k.node.addEventListener(
      'blur',
      () => {
        aim = null
        if (corner !== null) draw()
      },
      { signal: stage.scope.signal },
    )
    k.node.addEventListener(
      'keydown',
      (e) => {
        const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -SIDE, ArrowDown: SIDE }[e.key]
        if (!by) return
        e.preventDefault()
        const to = i + by
        if (Math.abs(by) === 1 && Math.floor(to / SIDE) !== Math.floor(i / SIDE)) return
        keys[to]?.node.focus()
      },
      { signal: stage.scope.signal },
    )
  })

  if (roped(now)) {
    host.begun() // it is all roped off
    for (const i of crates.keys()) crate(i, 1)
  }
  draw()
  label()
  /** Four slabs without a number, to show what can be done with a rope (TG-25). */
  const show = Array.from({ length: SLABS }, (_, i) => i).find(
    (i) =>
      i % SIDE < SIDE - 1 &&
      i < SLABS - SIDE &&
      slabsOf(between(i, i + SIDE + 1)).every((s) => !now.floor[s]),
  )
  stage.frame((dt, t) => {
    if (laid && (left -= dt) <= 0) {
      laid = null
      draw()
    }
    const call = !played && !host.calm && show !== undefined
    if (!call) {
      hint.innerHTML = ''
      return laid !== null
    }
    const u = (t % 3) / 3
    const k = ease(Math.max(0, Math.min(1, u * 2.4 - 0.4)))
    const { x, y } = spot(show)
    const long = 50 + 100 * k
    hint.setAttribute('opacity', String(u > 0.75 ? (1 - u) * 4 : Math.min(1, u * 6)))
    hint.innerHTML =
      rect(x + 25, y + 25, long, long, 14, {
        ink: '#d9a566',
        w: 9,
        more: 'stroke-dasharray="16 12"',
      }) + oval(x + 25 + long, y + 25 + long, 13, 13, { fill: '#d95b45', w: 5 })
    return true
  })

  return stage.game({
    rest() {
      stage.hurry()
      hand = null
      laid = null
      corner = null
      draw()
      label()
    },
  })
}
