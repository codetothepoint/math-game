// The silly seesaw up close (specs/games/w04-hearthbake.md HG-1501 to HG-1506). The four stand on each other's backs, the
// heaviest at the bottom.
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, oval, path } from '../draw.ts'
import { ease, lerp, makeStage, near, type Point } from '../stage.ts'
import type { GameHost } from '../types.ts'
import { type Face, FOUR, LOADS } from './figures.ts'
import { after, fresh, over, read, type Seesaw, step, write } from './seesaw.ts'

const ARM = 190 // from the middle of the beam to either end
const HIGH = 118 // the middle of the beam over the ground
interface Set {
  readonly size: readonly [number, number]
  readonly mid: Point
  /** Where the four wait. */
  readonly wait: readonly [Point, Point, Point, Point]
}
const WIDE: Set = {
  size: [1040, 600],
  mid: { x: 290, y: 545 },
  wait: [
    { x: 610, y: 560 },
    { x: 712, y: 560 },
    { x: 826, y: 560 },
    { x: 962, y: 560 },
  ],
}
const TALL: Set = {
  size: [600, 960],
  mid: { x: 300, y: 660 },
  wait: [
    { x: 70, y: 900 },
    { x: 192, y: 900 },
    { x: 332, y: 900 },
    { x: 496, y: 900 },
  ],
}
/** How far the beam tips: further the bigger the difference, and never all the way over (HG-1502). */
export const tipOf = (by: number): number =>
  Math.sign(by) * 21 * (1 - Math.exp(-Math.abs(by) / 4.6))
const FLY = 1.15
const BOUNCES = 6

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now: Seesaw = was ?? fresh()
  if (!was) host.write(write(now)) // the same load is there the next time
  /** What shows: a load that has been balanced stays until everyone has bounced. */
  let seen: Seesaw = now
  let played = was !== null && (was.first > 0 || was.on.includes(true))
  let set = WIDE

  const stage = makeStage(box, host, {
    name: 'Silly seesaw',
    wide: WIDE.size,
    tall: TALL.size,
    layout(v) {
      set = v.tall ? TALL : WIDE
      const w = v.right - v.left + 20
      const land = set.mid.y - 60
      const hill = (y: number, high: number, fill: string, by: number): string =>
        path(
          `M${String(v.left - 10)} ${String(y)}` +
            Array.from({ length: 4 }, (_, i) => {
              const x = v.left - 10 + (i * w) / 4
              return `Q${String(x + w / 8)} ${String(y - high * (i % 2 ? 1 : by))} ${String(x + w / 4)} ${String(y)}`
            }).join('') +
            `V${String(v.bottom + 10)}H${String(v.left - 10)}Z`,
          { fill, w: 0 },
        )
      field.innerHTML =
        rect(v.left - 10, v.top - 10, w, v.bottom - v.top + 20, 0, { fill: '#bfe6f5', w: 0 }) +
        [0.14, 0.62, 0.9]
          .map((f, i) => {
            const [x, y] = [v.left + f * w, v.top + 90 + (i % 2) * 70]
            return path(
              `M${String(x - 60)} ${String(y)}q-6 -30 26 -32q12 -28 44 -16q32 -6 32 24q22 4 10 24Z`,
              { fill: '#ffffff', w: 0 },
            )
          })
          .join('') +
        hill(land - 24, 110, '#b9e3a2', 0.5) +
        hill(land, 60, '#a5d98d', 1.3) +
        rect(v.left - 10, land, w, v.bottom - land + 20, 0, { fill: '#a5d98d', w: 0 }) +
        Array.from({ length: 22 }, (_, i) => {
          const [x, y] = [
            v.left + ((i * 0.618) % 1) * w,
            lerp(land + 24, v.bottom, (i * 0.7548) % 1),
          ]
          return path(
            `M${x.toFixed(0)} ${y.toFixed(0)}l-5 -12M${x.toFixed(0)} ${y.toFixed(0)}v-15M${x.toFixed(0)} ${y.toFixed(0)}l6 -11`,
            { ink: '#86c26e', w: 4 },
          )
        }).join('')
      place(post, set.mid)
      four.forEach((f, i) => {
        if (!f.key) return
        f.at = target(i)
      })
      keyed()
      stage.wake()
    },
  })
  const place = (g: Element, p: Point, more = ''): void => {
    g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) ${more}`)
  }
  const field = stage.group()
  const post = stage.group(
    undefined,
    oval(0, 4, 74, 14, { fill: '#8bc474', w: 0 }) +
      path(`M-52 0L-14 ${String(-HIGH)}H14L52 0Z`, { fill: '#d9603f' }) +
      path('M-34 -34H34M-24 -68H24', { ink: '#f4b63f', w: 9 }),
  )
  const beam = stage.group(
    undefined,
    rect(-ARM - 62, -13, 2 * ARM + 124, 26, 12, { fill: '#fbc84a' }) +
      path(`M${String(-ARM - 40)} -3H${String(ARM + 40)}`, { ink: '#ffe49a', w: 6 }) +
      oval(0, 0, 13, 13, { fill: '#6d7f92' }),
  )
  const load = stage.group()
  const four = FOUR.map((f, i) => ({
    ...f,
    node: stage.group(),
    at: { x: 0, y: 0 } as Point,
    turn: 0,
    face: '' as Face | '',
    key: null as ReturnType<typeof stage.key> | null,
    i,
  }))
  const stars = stage.group()

  // ── where everyone stands ──
  let tip = tipOf(over(seen)) // as it shows
  let speed = 0
  let hop = 0 // bouncing in time, for joy
  /** The end of the beam, over the ground and to the side. */
  function end(side: 1 | -1): Point & { a: number } {
    const a = (tip * Math.PI) / 180
    const [c, s] = [Math.cos(a), Math.sin(a)]
    const [x, y] = [side * ARM, -13]
    return { x: set.mid.x + x * c - y * s, y: set.mid.y - HIGH + x * s + y * c, a }
  }
  /** How high on the pile one of the four is: on the backs of the heavier ones. */
  const under = (i: number): number =>
    FOUR.reduce((sum, f, k) => sum + (k > i && seen.on[k] ? f.high : 0), 0)
  function target(i: number): Point & { turn: number } {
    if (!seen.on[i]) return { ...(set.wait[i] ?? set.mid), turn: 0 }
    const e = end(1)
    const up = under(i)
    // the pile leans a little against the slope, or it would look about to slide off
    const lean = e.a * 0.55
    // on the goat's back they sit behind its horns
    const back = seen.on[3] && i < 3 ? 17 : 0
    return {
      x: e.x + Math.sin(lean) * up + back,
      y: e.y - Math.cos(lean) * up,
      turn: (lean * 180) / Math.PI,
    }
  }
  function keyed(): void {
    four.forEach((f, i) => {
      const p = target(i)
      const w = i === 3 ? 150 : 104
      f.key?.at(p.x - w / 2, p.y - f.high - 14, w, f.high + 14)
    })
    const e = end(-1)
    heavy?.at(e.x - 90, e.y - 170, 180, 175)
  }

  // ── moves ──
  const how = (): string => {
    const by = over(now)
    const much =
      ['', 'a touch', 'a little', 'a little'][Math.abs(by)] ??
      (Math.abs(by) < 8 ? 'a lot' : 'very much')
    return by < 0
      ? `The ${LOADS[now.look]?.name ?? 'load'} is ${much} heavier`
      : `The friends are ${much} heavier`
  }
  function label(): void {
    four.forEach((f, i) => {
      f.key?.name(
        `${f.name.charAt(0).toUpperCase()}${f.name.slice(1)}, ${now.on[i] ? 'on the seesaw' : 'waiting'}`,
      )
      f.key?.pressed(now.on[i] === true)
    })
    heavy?.name(`${how()}.`)
  }
  let fly = -1 // how long the load has been in the air, in seconds
  function go(i: number): void {
    const on = !now.on[i]
    const { seesaw, came } = step(now, i)
    played = true
    const name = FOUR[i]?.name ?? ''
    if (came === 'balance') {
      seen = seesaw
      now = after(seesaw)
      balance()
    } else {
      now = seen = seesaw
      stage.say(
        `The ${name} gets ${on ? 'on' : 'off'}. ${came === 'fling' ? 'Up it flies, and lands again. ' : ''}${how()}.`,
      )
    }
    host.write(write(now))
    host.play((['cluck', 'meow', 'wobble', 'bleat'] as const)[i] ?? 'tick')
    host.play('creak')
    if (came === 'fling') {
      fly = 0
      host.play('fling')
    }
    label()
    stage.wake()
  }
  /** HG-1504: everyone bounces in time, and after a while the next load comes. */
  function balance(): void {
    stage.say(`Balanced! Next comes a ${LOADS[now.look]?.name ?? 'load'}.`)
    const beat = 0.36
    stage.react(
      [
        {
          at: 0.7,
          sound: () => {
            host.play('star')
          },
        },
        {
          at: 0.7,
          for: beat * BOUNCES,
          show(t) {
            hop = Math.abs(Math.sin(t * BOUNCES * Math.PI))
            joy = t < 1
          },
        },
        ...Array.from({ length: BOUNCES - 1 }, (_, i) => ({
          at: 0.7 + beat * (i + 1),
          sound: () => {
            host.play('boing')
          },
        })),
        {
          at: 1 + beat * BOUNCES,
          for: 0.6,
          show(t: number) {
            away = t
          },
        },
      ],
      () => {
        seen = now
        away = hop = 0
        joy = false
        fly = -1
        drop = host.calm ? 1 : 0
        if (!host.calm) host.play('hop')
        label()
        stage.wake()
      },
    )
  }
  let joy = false
  let away = 0 // the load that has been balanced goes off to the side
  let drop = 1 // the next one comes down

  four.forEach((f, i) => {
    f.key = stage.key('', () => {
      go(i)
    })
  })
  const heavy: ReturnType<typeof stage.key> | null = stage.key('', () => {
    nudge()
  })
  let shake = 0
  function nudge(): void {
    shake = 1
    host.play('creak')
    stage.say(`${how()}.`)
  }

  // ── by hand ──
  let hand: { i: number; at: Point | null } | null = null
  const whoAt = (p: Point): number | null => {
    let best: number | null = null
    let least = 1
    four.forEach((f, i) => {
      const at = target(i)
      const w = i === 3 ? 92 : 62
      const d = Math.hypot((p.x - at.x) / w, (p.y - at.y + f.high / 2) / (f.high / 2 + 16))
      if (d < least * 1.05) [best, least] = [i, Math.min(1, d)]
    })
    return best
  }
  stage.finger({
    down(p) {
      const i = whoAt(p)
      hand = i === null ? null : { i, at: null }
    },
    move(p) {
      if (!hand) return
      host.begun()
      hand.at = { x: p.x, y: p.y + (FOUR[hand.i]?.high ?? 80) / 2 }
    },
    up(p, far) {
      const mine = hand
      hand = null
      if (!mine) {
        const e = end(-1)
        if (!far && Math.abs(p.x - e.x) < 105 && p.y > e.y - 185 && p.y < e.y + 40) nudge()
        else if (!far) host.play('tick')
      } else if (!far) go(mine.i)
      else {
        // anywhere over the empty end, however high, is on it; anywhere else is off
        const on = p.x > set.mid.x + 20 && p.x < set.mid.x + ARM + 95 && p.y < set.mid.y + 20
        if (on !== now.on[mine.i]) go(mine.i)
        else host.play('hop')
      }
    },
    cancel() {
      hand = null
    },
  })
  label()
  keyed()

  stage.frame((dt, t) => {
    const calm = host.calm
    let busy = hand !== null
    // the beam swings to where it belongs, and a little past it
    const to = tipOf(over(seen))
    if (calm) tip = to
    else {
      speed += ((to - tip) * 60 - speed * 7) * dt
      tip += speed * dt
      if (Math.abs(to - tip) < 0.03 && Math.abs(speed) < 0.3) [tip, speed] = [to, 0]
      else busy = true
    }
    const wobble = calm ? 0 : Math.sin(shake * 24) * shake * 1.5
    place(beam, { x: set.mid.x, y: set.mid.y - HIGH }, `rotate(${(tip + wobble).toFixed(2)})`)

    // the load
    const e = end(-1)
    let [up, turn] = [0, 0]
    if (fly >= 0) {
      fly += dt / FLY
      if (calm || fly >= 1) {
        fly = -1
        if (!calm) {
          host.play('thump')
          speed += 34
        }
      } else {
        up = 4 * 250 * fly * (1 - fly)
        turn = -360 * ease(fly)
      }
      busy = true
    }
    if (drop < 1) {
      drop = Math.min(1, drop + dt * 2.2)
      up += (1 - drop * drop) * 420
      if (drop === 1) {
        host.play('thump')
        speed -= 30
      }
      busy = true
    }
    const jump = hop * 26
    const face: Face = joy ? 'glad' : up > 20 ? 'wow' : 'ok'
    if (load.dataset['is'] !== `${String(seen.look)}${face}`) {
      load.dataset['is'] = `${String(seen.look)}${face}`
      load.innerHTML = LOADS[seen.look]?.draw(face) ?? ''
    }
    const off = ease(away)
    place(
      load,
      { x: e.x - off * 460, y: e.y - up - jump - Math.sin(off * Math.PI) * 90 },
      `rotate(${(tip * 0.8 + wobble).toFixed(1)}) translate(0 -75) rotate(${turn.toFixed(1)}) translate(0 75)`,
    )

    // the four
    const call =
      !played && !calm ? Math.max(0, Math.sin(t * 7)) * (Math.sin(t * 1.4) > 0.55 ? 1 : 0) : 0
    four.forEach((f, i) => {
      const aim = target(i)
      const mine = hand?.i === i ? hand.at : null
      const goal = mine ?? aim
      // Once it is there, it rides along; on its way it hops over.
      const far = Math.hypot(f.at.x - goal.x, f.at.y - goal.y)
      const rides = seen.on[i] && !mine && far < 26
      f.at =
        calm || rides
          ? goal
          : {
              x: near(f.at.x, goal.x, dt, mine ? 50 : 9),
              y: near(f.at.y, goal.y, dt, mine ? 50 : 9),
            }
      f.turn = mine ? 0 : calm ? aim.turn : near(f.turn, aim.turn, dt, 14)
      if (Math.hypot(f.at.x - goal.x, f.at.y - goal.y) > 0.4 || f.turn !== (mine ? 0 : aim.turn))
        busy = true
      const arc = mine || calm ? 0 : Math.min(70, far * 0.35)
      const look: Face = joy ? 'glad' : fly >= 0 || mine ? 'wow' : 'ok'
      if (f.face !== look) {
        f.face = look
        f.node.innerHTML = f.draw(look)
      }
      const bounce = joy ? jump * (seen.on[i] ? 1 + 0.12 * (3 - i) : 0.7) : 0
      place(
        f.node,
        { x: f.at.x, y: f.at.y - arc - bounce - (i === 1 ? call * 14 : 0) },
        `rotate(${f.turn.toFixed(1)})`,
      )
    })
    shake = Math.max(0, shake - dt * 2)
    if (shake > 0) busy = true
    stars.innerHTML = joy
      ? Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * 2 * Math.PI + 0.3
          const r = 250 + 24 * hop
          const [x, y] = [
            set.mid.x + Math.cos(a) * r,
            set.mid.y - HIGH - 90 + Math.sin(a) * r * 0.8,
          ]
          return path(
            `M${x.toFixed(1)} ${(y - 15).toFixed(1)}l4 11 11 4 -11 4 -4 11 -4 -11 -11 -4 11 -4Z`,
            { fill: '#ffd23f', w: 4 },
          )
        }).join('')
      : ''
    if (!busy) keyed()
    return busy || (!played && !calm)
  })
  return stage.game({
    rest() {
      stage.hurry()
      fly = -1
      drop = 1
      stage.wake()
    },
  })
}
