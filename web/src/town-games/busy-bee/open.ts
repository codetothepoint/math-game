// The busy bee up close (specs/games/w04-cogsworth.md CG-201 to CG-205): the round bed from above, the lanes between its flowers, and
// the bee, which is led along them.
import type { StallGame } from '../../stalls/types.ts'
import { oval, path } from '../draw.ts'
import { makeSign } from '../signs.ts'
import { ease, makeStage, near, type Point, type Step } from '../stage.ts'
import type { GameHost } from '../types.ts'
import { bed } from '../wheel.ts'
import {
  bee as beeAt,
  canGo,
  fresh,
  gardenOf,
  GARDENS,
  isHome,
  joined,
  NEW,
  onward,
  read,
  tap,
  write,
} from './gardens.ts'
import { bloom, bud, buzz, colorOf, hive } from './insects.ts'

/** The middle of the bed, and how far out its earth goes. */
const WIDE = { size: [1100, 484], x: 550, y: 260, rx: 526, ry: 250 } as const
const TALL = { size: [640, 1010], x: 320, y: 470, rx: 334, ry: 464 } as const
/** The bee hovers so high over where it is. */
const OVER = 54
/** Seconds round the whole garden, when it has been to all of it. */
const LAP = 2.8
const n = (v: number): string => v.toFixed(1)
const list = (some: readonly string[]): string =>
  some.length < 2 ? some.join('') : `${some.slice(0, -1).join(', ')} and ${some.at(-1) ?? ''}`
const called = (i: number): string => (i ? `flower ${String(i)}` : 'the hive')

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let now = was ?? NEW
  let shape: typeof WIDE | typeof TALL = WIDE

  const stage = makeStage(box, host, {
    name: 'Busy bee',
    wide: WIDE.size,
    tall: TALL.size,
    over: 24,
    letsGo: true,
    layout(v) {
      shape = v.tall ? TALL : WIDE
      back.innerHTML = bed(v, shape.x, shape.y, shape.rx, shape.ry)
      if (v.tall) sign.at(215, 928, 210, 78)
      else sign.at(908, 408, 186, 72)
      fly = over(beeAt(now))
      plant()
    },
  })
  const back = stage.group()
  const lanes = stage.group()
  const plants = stage.group()
  const air = stage.group()
  const sign = makeSign(
    stage,
    'Next garden',
    'Next garden',
    () => {
      now = fresh(now.garden + 1)
      host.write(write(now))
      host.play('cloth')
      honey = 0
      fly = over(0)
      plant()
      stage.say(`Another garden, of ${String(gardenOf(now).n - 1)} flowers. ${tells()}`)
    },
    { fill: '#7ccf6b' },
  )

  const spot = (i: number): Point => {
    const [x, y] = gardenOf(now)[shape === TALL ? 'tall' : 'wide'][i] ?? [0, 0]
    return { x: shape.x + x, y: shape.y + y }
  }
  const over = (i: number): Point => ({ x: spot(i).x, y: spot(i).y - (i ? OVER : OVER + 24) })
  const lane = (some: readonly number[]): string =>
    some.map((i, k) => `${k ? 'L' : 'M'}${n(spot(i).x)} ${n(spot(i).y)}`).join('')

  // ── what stands in the bed ──
  interface Plant {
    readonly ring: SVGGElement
    readonly body: SVGGElement
    /** What is drawn in it now. */
    has: string
    /** It shakes its head, and springs open: how much of each is left. */
    shake: number
    pop: number
  }
  let bodies: Plant[] = []
  let honey = isHome(now) ? 1 : 0
  /** The whole garden, where it goes in this window. */
  function plant(): void {
    const g = gardenOf(now)
    plants.innerHTML = ''
    bodies = []
    // the lower ones over the higher
    for (const i of Array.from({ length: g.n }, (_, k) => k).sort(
      (a, b) => spot(a).y - spot(b).y,
    )) {
      const { x, y } = spot(i)
      const size = g.n > 14 ? 1 : 1.16
      const all = stage.group(plants)
      all.setAttribute('transform', `translate(${n(x)} ${n(y)}) scale(${String(size)})`)
      if (i) stage.group(all, oval(0, 5, 32, 27, { fill: '#a9774b', ink: '#8a5f3a', w: 4 }))
      const ring = stage.group(
        all,
        oval(0, 0, 39, 39, { fill: 'rgba(255,255,255,.5)', ink: '#ffffff', w: 6 }),
      )
      bodies[i] = { ring, body: stage.group(all), has: '', shake: 0, pop: 0 }
    }
    draw()
  }
  function draw(): void {
    const g = gardenOf(now)
    const all = g.lanes.map((l) => lane(l)).join('')
    lanes.innerHTML =
      path(all, { ink: '#8a5f3a', w: 17 }) +
      path(all, { ink: '#e9cfa2', w: 10 }) +
      (now.way.length > 1
        ? path(lane(now.way), { ink: '#7a4a10', w: 21 }) +
          path(lane(now.way), { ink: '#ffcf3a', w: 13 })
        : '')
    const home = isHome(now)
    bodies.forEach((p, i) => {
      p.ring.setAttribute('visibility', canGo(now, i) ? 'visible' : 'hidden')
      const has = !i ? hive(honey) : now.way.includes(i) ? bloom(i, home) : bud(i)
      if (has !== p.has) p.body.innerHTML = p.has = has
    })
    sign.show(home && !stage.reacting())
    keys.forEach((k, i) => {
      k.on(!home)
      k.node.hidden = i >= g.n
      if (i >= g.n) return
      const { x, y } = spot(i)
      k.at(x - 36, y - 38, 72, 72)
      const to = Array.from({ length: g.n }, (_, j) => j).filter((j) => joined(g, i, j))
      const state = beeAt(now) === i ? 'the bee is here' : now.way.includes(i) ? 'visited' : i ? 'not visited yet' : 'home' // prettier-ignore
      k.name(
        `${i ? `Flower ${String(i)}, ${colorOf(i)[1]}` : 'The hive'}, ${state}. Lanes to ${list(to.map(called))}`,
      )
    })
  }
  const tells = (): string => {
    const to = onward(now)
    return to.length
      ? `From here the bee can go to ${list(to.map(called))}.`
      : 'There is no lane left to go on. Go back a little.'
  }

  // ── moves ──
  /** To a corner, at a tap on it, or as a finger leads: then only on, or back to where it just came from. */
  function to(i: number, tapped: boolean): void {
    if (isHome(now)) return
    const here = beeAt(now)
    const next = tapped || canGo(now, i) || (i !== here && now.way.at(-2) === i) ? tap(now, i) : now
    if (next === now) {
      if (!tapped) return
      const p = bodies[i]
      if (i === here) hop = 1
      else if (p && !host.calm) p.shake = 1
      host.play(i === here ? 'hop' : 'wobble')
      stage.say(i === here ? tells() : `No lane goes to ${called(i)} from here. ${tells()}`)
      return stage.wake()
    }
    const on = next.way.length > now.way.length
    now = next
    host.write(write(now))
    if (isHome(now)) return home()
    if (on) {
      const p = bodies[i]
      if (p && !host.calm) p.pop = 1
      host.play('bloom', Math.min(4, Math.floor(((now.way.length - 1) / gardenOf(now).n) * 5)))
      if (!onward(now).length) {
        lost = 1
        host.play('sigh')
      }
    } else host.play('tick')
    draw()
    stage.wake()
    stage.say(`${on ? 'On' : 'Back'} to ${called(beeAt(now))}. ${tells()}`)
  }
  /** CG-203: it flies the whole round once more, and the honey runs. */
  function home(): void {
    lap = 0
    honey = 0
    stage.say('Every flower has been visited, and the bee is home. Honey runs over the hive.')
    const steps: Step[] = [
      { at: 0, for: LAP, show: (t) => (lap = t), sound: () => host.play('dance') },
      {
        at: LAP,
        for: 0.8,
        show: (t) => {
          honey = ease(t)
          const p = bodies[0]
          if (p) p.body.innerHTML = p.has = hive(honey)
        },
        sound: () => host.play('star'),
      },
    ]
    stage.react(steps, () => {
      lap = 1
      honey = 1
      draw()
    })
    draw()
  }

  // ── by hand ──
  let led = false
  /** It was on the bee that the finger came down: let go there, it goes one back (CG-202). */
  let onBee = false
  /** The nearest corner to a finger; the bee is as good as where it is. */
  function hit(p: Point, reach: number): number {
    let [best, least] = [-1, reach]
    for (let i = 0; i < gardenOf(now).n; i++) {
      const [a, b] = [spot(i), i === beeAt(now) ? fly : null]
      const d = Math.min(
        Math.hypot(p.x - a.x, p.y - a.y),
        b ? Math.hypot(p.x - b.x, p.y - b.y) : Infinity,
      )
      if (d < least) [best, least] = [i, d]
    }
    return best
  }
  stage.finger({
    down(p) {
      if (sign.hit(p)) return
      const i = hit(p, Math.max(56, 26 * stage.view().dp))
      led = !isHome(now)
      onBee = i === beeAt(now)
      if (i >= 0 && !onBee) to(i, true)
      else if (i < 0) host.play('tick')
    },
    move(p) {
      const i = led ? hit(p, 44) : -1
      if (i >= 0) to(i, false)
    },
    up(_, far) {
      if (onBee && !far) to(beeAt(now), true)
      led = onBee = false
    },
    cancel() {
      led = onBee = false
    },
  })
  const most = Math.max(...GARDENS.map((g) => g.n))
  const keys = Array.from({ length: most }, (_, i) =>
    stage.key('', () => {
      to(i, true)
    }),
  )

  // ── the bee ──
  let fly: Point = { x: 0, y: 0 }
  let [face, hop, lost, lap] = [1, 0, 0, 1]
  if (isHome(now)) host.begun()
  stage.frame((dt, t) => {
    let aim = over(beeAt(now))
    const round = isHome(now) && lap < 1
    if (round) {
      const k = Math.min(now.way.length - 1.001, lap * (now.way.length - 1))
      const [a, b] = [over(now.way[Math.floor(k)] ?? 0), over(now.way[Math.floor(k) + 1] ?? 0)]
      aim = { x: a.x + (b.x - a.x) * (k % 1), y: a.y + (b.y - a.y) * (k % 1) }
    }
    if (Math.abs(aim.x - fly.x) > 3) face = aim.x > fly.x ? 1 : -1
    const speed = host.calm ? 1e4 : round ? 30 : 12
    fly = { x: near(fly.x, aim.x, dt, speed), y: near(fly.y, aim.y, dt, speed) }
    const fade = (v: number, by: number): number => (host.calm ? 0 : Math.max(0, v - dt * by))
    hop = fade(hop, 2)
    // it looks about for a way on
    const looks = lost > 0 && !host.calm ? (Math.sin(lost * 12) > 0 ? 1 : -1) : face
    const none = !isHome(now) && !onward(now).length
    lost = fade(lost, 0.8)
    // till it is led anywhere it hops over its hive (TG-25)
    const waits = now.way.length < 2 && !host.calm ? Math.abs(Math.sin(t * 2.6)) * 12 : 0
    const y = fly.y - waits - Math.sin(hop * Math.PI) * 26 + (host.calm ? 0 : Math.sin(t * 5) * 3)
    air.innerHTML = `<g transform="translate(${n(fly.x + Math.sin(lost * 40) * lost * 8)} ${n(y)}) scale(${n(looks * 1.1)} 1.1)">${buzz(host.calm ? 0 : Math.sin(t * 60), isHome(now) ? 'glad' : none ? 'lost' : 'calm')}</g>`
    const dances = isHome(now) && !host.calm
    bodies.forEach((p, i) => {
      p.shake = fade(p.shake, 1.7)
      p.pop = fade(p.pop, 3)
      const up = dances && i ? Math.abs(Math.sin(t * 5.4 + i)) * 9 : 0
      const turn = Math.sin(p.shake * 26) * p.shake * 16 + (dances && i ? Math.sin(t * 5.4 + i) * 7 : 0) // prettier-ignore
      const size = 1 - Math.sin(p.pop * Math.PI) * 0.12 - p.pop ** 2 * 0.6
      p.body.setAttribute('transform', `translate(0 ${n(-up)}) rotate(${n(turn)} 0 26) scale(${size.toFixed(3)})`) // prettier-ignore
      const beat = host.calm ? 1 : 0.72 + 0.28 * Math.sin(t * 4.4)
      p.ring.setAttribute('opacity', beat.toFixed(2))
      p.ring.setAttribute('transform', `scale(${(0.94 + beat * 0.07).toFixed(3)})`)
    })
    return !host.calm
  })

  return stage.game({
    rest() {
      led = onBee = false
      stage.hurry()
    },
  })
}
