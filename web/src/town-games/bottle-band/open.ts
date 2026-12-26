// Bottle band up close (specs/games/w04-hearthbake.md HG-1001 to HG-1004).
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, oval, path } from '../draw.ts'
import { lerp, makeStage, near, type Point } from '../stage.ts'
import type { GameHost } from '../types.ts'
import { BOTTLES, fill, MARKS, NEW, noteOf, read, write } from './bottles.ts'

// A bottle, its middle at 0 and its foot at 0: a tap over it, a cork under it.
const TALL = 262
const HALF = 40
const JUICE = { foot: -10, step: 24.5 } as const // each mark is a step higher
const TAP = { y: -TALL - 48, r: 44 } as const
const CORK = { y: 48 } as const
/** One row and the mouse at its end, or two shelves of four with the mouse at the end of the lower one. */
const WIDE = { size: [900, 520] as const, pitch: 100, rows: [380], each: 8 }
const NARROW = { size: [600, 900] as const, pitch: 120, rows: [340, 780], each: 4 }
interface Spread {
  readonly size: readonly [number, number]
  readonly pitch: number
  readonly rows: readonly number[]
  readonly each: number
}
const BEAT = 0.42
const COLOURS = [
  '#e4574c',
  '#f0883a',
  '#f7bf3c',
  '#8dc63f',
  '#3fb59a',
  '#4a9fdc',
  '#7f77d8',
  '#d769b0',
] as const

const GLASS = `M${String(-HALF)} -8Q${String(-HALF)} 4 -28 4H28Q${String(HALF)} 4 ${String(HALF)} -8V-196C${String(HALF)} -222 15 -222 15 -244V-256H-15V-244C-15 -222 ${String(-HALF)} -222 ${String(-HALF)} -196Z`
const FAUCET =
  path('M-6 -34H-30V-20M-6 -34V-52M-20 -52H8', { w: 14 }) +
  path('M-6 -34H-30V-20M-6 -34V-52M-20 -52H8', { ink: '#d9b24a', w: 8 }) +
  path('M-38 -20h16v16h-16Z', { fill: '#d9b24a', w: 4 })
const STOPPER =
  path('M-15 -13H15L11 15H-11Z', { fill: '#c98e4e', w: 4 }) +
  path('M-15 -13H15V-4H-15Z', { fill: '#e0ab6b', w: 4 })
const MOUSE = (step: number, arm: number): string =>
  path(`M-34 -14C-70 -8 -64 22 -86 ${String(8 + step * 6)}`, { ink: '#c98a97', w: 6 }) +
  `<g transform="translate(-14 -52) scale(1 ${(0.35 + 0.65 * Math.abs(step)).toFixed(2)})">` +
  path('M0 12V-2C-26 -28 -30 4 0 -2C26 -28 30 4 0 -2', { fill: '#fbc84a', w: 5 }) +
  '</g>' +
  path('M-42 0C-42 -46 6 -52 26 -34Q48 -26 54 -8Q50 2 34 0Z', { fill: '#a9adbd' }) +
  oval(6, -40, 15, 16, { fill: '#a9adbd' }) +
  oval(7, -39, 8, 9, { fill: '#f0b3bd', w: 0 }) +
  oval(30, -20, 4.5, 5, { fill: '#2b2230', w: 0 }) +
  oval(54, -9, 5, 5, { fill: '#2b2230', w: 0 }) +
  oval(-24, 2, 11, 11, { fill: '#e2714f', w: 5 }) +
  oval(20, 2, 11, 11, { fill: '#e2714f', w: 5 }) +
  `<g transform="translate(24 -24) rotate(${(-28 + arm * 62).toFixed(1)})">` +
  path('M0 0V-52', { ink: '#8a5a2c', w: 7 }) +
  oval(0, -56, 11, 10, { fill: '#fff6dd', w: 5 }) +
  '</g>'

type Part = 'tap' | 'cork' | 'juice'

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let marks = was ?? NEW
  let played = was !== null
  let set: Spread = WIDE

  const stage = makeStage(box, host, {
    name: 'Bottle band',
    wide: WIDE.size,
    tall: NARROW.size,
    // HG-1001: two shelves where eight in a row would be too thin for a finger
    upright: (w, h) => ((w - (h < 480 && w > h ? 120 : 12)) / WIDE.size[0]) * WIDE.pitch < 48,
    layout(v) {
      set = v.tall ? NARROW : WIDE
      const w = v.right - v.left + 20
      room.innerHTML =
        rect(v.left - 10, v.top - 10, w, v.bottom - v.top + 20, 0, { fill: '#cfe6ee', w: 0 }) +
        Array.from({ length: Math.ceil(w / 120) }, (_, i) =>
          rect(v.left + i * 120, v.top - 10, 58, v.bottom - v.top + 20, 0, {
            fill: '#c3dfe9',
            w: 0,
          }),
        ).join('') +
        set.rows
          .map(
            (y) =>
              rect(v.left - 10, y + 4, w, 82, 0, { fill: '#c98e4e' }) +
              rect(v.left - 10, y + 6, w, 14, 0, { fill: '#e3b074', w: 0 }),
          )
          .join('')
      band.forEach((b, i) => {
        const p = spot(i)
        put(b.node, p)
        b.play.at(p.x - set.pitch / 2, p.y - TALL, set.pitch, TALL)
        b.more.at(p.x - set.pitch / 2, p.y + TAP.y - 40, set.pitch, 80)
        b.less.at(p.x - set.pitch / 2, p.y + CORK.y - 40, set.pitch, 80)
      })
      const h = home()
      wind.at(set.each * set.pitch + 2, h.y - 90, set.pitch * 0.94, 110)
      if (!going) ride = h
      stage.wake()
    },
  })
  const put = (g: Element, p: Point, more = ''): void => {
    g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) ${more}`)
  }
  /** The middle of a bottle's foot. */
  const spot = (i: number): Point => ({
    x: ((i % set.each) + 0.5) * set.pitch,
    y: set.rows[Math.floor(i / set.each)] ?? 0,
  })
  const home = (): Point => ({
    x: (set.each + 0.45) * set.pitch,
    y: (set.rows.at(-1) ?? 0) + 2,
  })
  const room = stage.group()
  const band = COLOURS.map((colour, i) => {
    const node = stage.group()
    const id = `b${String(i)}`
    node.innerHTML =
      `<clipPath id="${id}"><path d="${GLASS}"/></clipPath>` +
      path(GLASS, { fill: '#f2fbfd', w: 0 }) +
      `<g clip-path="url(#${id})"></g>` +
      Array.from({ length: MARKS }, (_, k) =>
        path(
          `M${String(HALF - (k % 4 === 3 ? 26 : 17))} ${String(JUICE.foot - (k + 1) * JUICE.step)}H${String(HALF - 4)}`,
          {
            w: 3,
          },
        ),
      ).join('') +
      path('M-27 -30V-180', { ink: '#ffffff', w: 7, more: 'opacity=".75"' }) +
      path(GLASS) +
      `<g transform="translate(6 ${String(TAP.y + 44)})">${FAUCET}</g><g transform="translate(0 ${String(CORK.y)})">${STOPPER}</g>`
    const juice = node.querySelector('g')
    const spill = stage.group(node)
    put(spill, { x: 0, y: CORK.y })
    const rung = stage.group(
      node,
      path('M-26 -236l-13 -9M-24 -252l-10 -13M26 -236l13 -9M24 -252l10 -13', { w: 5 }),
    )
    return {
      node,
      juice,
      spill,
      rung,
      colour,
      level: marks[i] ?? 1, // as drawn
      ring: 0,
      drip: 0,
      play: stage.key('', () => {
        strike(i)
        tell(i)
      }),
      more: stage.key(`Fill bottle ${String(i + 1)} by one mark`, () => {
        turn(i, 1)
      }),
      less: stage.key(`Let one mark out of bottle ${String(i + 1)}`, () => {
        turn(i, -1)
      }),
    }
  })
  const mouse = stage.group()
  const say = (i: number): string => {
    const m = marks[i] ?? 1
    return m === MARKS
      ? 'full'
      : m === MARKS / 2
        ? 'half full'
        : `${String(m)} eighth${m > 1 ? 's' : ''} full`
  }
  function name(i: number): void {
    band[i]?.play.name(`Bottle ${String(i + 1)}, ${say(i)}`)
  }
  const tell = (i: number): void => {
    stage.say(`Bottle ${String(i + 1)} is ${say(i)}.`)
  }

  // ── the bottles ──
  /** HG-1001: it sounds the lower the fuller it is. */
  function strike(i: number): void {
    const b = band[i]
    if (!b) return
    played = true
    b.ring = 1
    host.begun()
    host.play('bottle', noteOf(marks[i] ?? 1))
    stage.wake()
  }
  function to(i: number, mark: number): boolean {
    const next = fill(marks, i, mark)
    if (next[i] === marks[i]) return false
    marks = next
    played = true
    host.write(write(marks))
    name(i)
    stage.wake()
    return true
  }
  /** The tap over a bottle, and the cork under it. */
  function turn(i: number, by: 1 | -1): void {
    const b = band[i]
    if (to(i, (marks[i] ?? 1) + by)) {
      if (b) b.drip = by
      host.play('glug')
    } else {
      // full already, or down to its last mark
      if (b) b.ring = 0.6
      host.play('tick')
    }
    tell(i)
  }

  // ── the mouse ──
  let going = false
  let beat = 0 // how many bottles it has come to, and how far it is to the next
  let ride: Point = { x: 0, y: 0 }
  let arm = 0
  const wind = stage.key('Wind up the mouse', () => {
    wound()
  })
  function wound(): void {
    going = !going
    beat = -0.6
    host.play(going ? 'windup' : 'tick')
    wind.name(going ? 'Stop the mouse' : 'Wind up the mouse')
    stage.say(going ? 'The mouse sets off along the bottles.' : 'The mouse stops.')
    stage.wake()
  }
  const inFront = (i: number): Point => {
    const p = spot(i)
    return { x: p.x - 22, y: p.y + 74 }
  }

  // ── by hand ──
  let hand: { i: number; part: Part; was: number } | null = null
  const byMouse = (p: Point): boolean =>
    (Math.abs(p.x - ride.x) < 52 && p.y > ride.y - 85 && p.y < ride.y + 24) ||
    (Math.abs(p.x - home().x) < set.pitch / 2 && Math.abs(p.y - home().y + 40) < 65)
  function at(p: Point): { i: number; part: Part } | null {
    const col = Math.floor(p.x / set.pitch)
    if (col < 0 || col >= set.each) return null
    const row = set.rows.findIndex((y) => p.y > y + TAP.y - 50 && p.y <= y + CORK.y + 44)
    const y = set.rows[row]
    if (y === undefined) return null
    return {
      i: row * set.each + col,
      part: p.y > y + 6 ? 'cork' : p.y < y - TALL + 4 ? 'tap' : 'juice',
    }
  }
  const markAt = (i: number, p: Point): number => (spot(i).y + JUICE.foot - p.y) / JUICE.step
  stage.finger({
    down(p) {
      hand = null
      if (byMouse(p)) return
      const on = at(p)
      if (!on) return
      hand = { ...on, was: marks[on.i] ?? 1 }
      // it sounds as it is touched, not as it is let go
      if (on.part === 'juice') strike(on.i)
    },
    move(p) {
      if (hand?.part !== 'juice') return
      if (to(hand.i, markAt(hand.i, p))) host.play('glug')
    },
    up(p, far) {
      const mine = hand
      hand = null
      if (!mine) {
        if (!far && byMouse(p)) wound()
        else if (!far) host.play('tick')
      } else if (mine.part === 'juice') {
        // a drag ends with the bottle's new note
        if (marks[mine.i] !== mine.was) strike(mine.i)
        tell(mine.i)
      } else if (!far) turn(mine.i, mine.part === 'tap' ? 1 : -1)
    },
    cancel() {
      hand = null
    },
    also(p) {
      const on = at(p)
      if (on?.part === 'juice') strike(on.i)
      else if (on) turn(on.i, on.part === 'tap' ? 1 : -1)
    },
  })
  for (let i = 0; i < BOTTLES; i++) name(i)

  stage.frame((dt, t) => {
    const calm = host.calm
    let busy = false
    if (going) {
      busy = true
      const last = beat
      beat += dt / BEAT
      const n = Math.floor(beat)
      if (n >= 0 && n > Math.floor(last)) {
        strike(n % BOTTLES)
        arm = 1
      }
      // it is in front of a bottle on the beat, and rolls to the next between two
      const [a, b] = [Math.floor(beat), Math.floor(beat) + 1]
      const from = a < 0 ? home() : inFront(a % BOTTLES)
      const goal = inFront(b % BOTTLES)
      const u = calm ? 0 : Math.max(0, (beat - a - 0.25) / 0.75)
      // at the end of a shelf it drives off, and comes in at the start of the next
      if (a >= 0 && b % set.each === 0) {
        const { left, right } = stage.view()
        ride =
          u < 0.5
            ? { x: lerp(from.x, right + 90, u * 2), y: from.y }
            : { x: lerp(left - 90, goal.x, u * 2 - 1), y: goal.y }
      } else ride = { x: lerp(from.x, goal.x, u), y: lerp(from.y, goal.y, u) }
    } else {
      const h = home()
      if (calm || Math.hypot(ride.x - h.x, ride.y - h.y) > 900) ride = h
      ride = { x: near(ride.x, h.x, dt, 7), y: near(ride.y, h.y, dt, 7) }
      if (ride.x !== h.x || ride.y !== h.y) busy = true
    }
    arm = Math.max(0, arm - dt * 5)
    // TG-25: until something is done, the mouse lifts its stick now and then.
    const call =
      !played && !going && !calm && Math.sin(t * 1.4) > 0.6 ? Math.abs(Math.sin(t * 8)) * 0.5 : 0
    if (!played && !calm) busy = true
    mouse.innerHTML = MOUSE(going && !calm ? Math.sin(t * 16) : 0.4, Math.max(arm, call))
    put(mouse, ride)
    band.forEach((b, i) => {
      b.level = calm ? (marks[i] ?? 1) : near(b.level, marks[i] ?? 1, dt, 12)
      b.ring = Math.max(0, b.ring - dt * 1.6)
      b.drip = Math.abs(b.drip) < 0.03 ? 0 : b.drip * Math.exp(-dt * 5)
      if (b.level !== marks[i] || b.ring > 0 || b.drip || hand?.i === i) busy = true
      const y = JUICE.foot - b.level * JUICE.step
      const wave = calm ? 0 : Math.sin(t * 26) * b.ring * 5
      if (b.juice)
        b.juice.innerHTML =
          path(
            `M-60 ${(y - wave).toFixed(1)}Q-20 ${(y - wave * 1.6).toFixed(1)} 0 ${y.toFixed(1)}T60 ${(y + wave).toFixed(1)}V20H-60Z`,
            { fill: b.colour, w: 4 },
          ) +
          (b.drip > 0.05 && !calm
            ? path(`M-26 ${String(-TALL)}V${y.toFixed(1)}`, { ink: b.colour, w: 9 })
            : '')
      b.rung.setAttribute('visibility', b.ring > 0.45 ? 'visible' : 'hidden')
      b.spill.innerHTML =
        b.drip < -0.05 && !calm
          ? [0, 1]
              .map((k) =>
                oval(k * 10 - 5, 26 + (1 + b.drip) * (30 + k * 14), 5, 7, { fill: b.colour, w: 3 }),
              )
              .join('')
          : ''
      const p = spot(i)
      const lean = calm ? 0 : Math.sin(b.ring * 34) * b.ring * 2.2
      put(b.node, p, `rotate(${lean.toFixed(2)})`)
    })
    return busy
  })
  return stage.game({
    rest() {
      going = false
      wind.name('Wind up the mouse')
      ride = home()
    },
  })
}
