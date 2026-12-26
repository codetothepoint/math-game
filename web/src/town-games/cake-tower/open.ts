// Cake tower up close (specs/games/w04-hearthbake.md HG-1201 to HG-1205).
import type { StallGame } from '../../stalls/types.ts'
import { box as rect, line, oval, path, pigeon } from '../draw.ts'
import { awning, bricks, grass, paving, sky, trees } from '../scene.ts'
import { ease, lerp, makeStage, near, type Point, type Step } from '../stage.ts'
import type { GameHost } from '../types.ts'
import { type Cake, finished, fits, move, NEW, next, read, top, write } from './cake.ts'

const [W, H] = [900, 620]
const X = [152, 450, 748] as const
const PLATE = 440
const HIGH = 56
const WIDE = [104, 142, 180, 216, 250] as const
/** What a layer is called, in a cake of so many. */
const nameOf = (layer: number, of: number): string => {
  if (layer * 2 === of - 1) return 'middle'
  const [rank, end] = layer * 2 < of ? [layer, 'smallest'] : [of - 1 - layer, 'biggest']
  return rank ? `second ${end}` : end
}
const STAND = ['Left', 'Middle', 'Right'] as const
const SPONGE = ['#f6a6b8', '#f4c56a', '#8a5a3c', '#9fd6c4', '#c9a4e8'] as const
const ICING = ['#fff6ee', '#ff9db4', '#fff3e2', '#fff8d8', '#fdf0ff'] as const

function layer(i: number): string {
  const w = WIDE[i] ?? 100
  const r = w / 2
  const ry = 8 + w * 0.045
  const drips = Math.max(4, Math.round(w / 32))
  const step = w / drips
  let icing = `M${String(-r)} 0A${String(r)} ${String(ry)} 0 0 1 ${String(r)} 0`
  for (let k = 0; k < drips; k++)
    icing += `q${String(-step / 2)} ${String(k % 2 ? 30 : 17)} ${String(-step)} 0`
  return (
    path(
      `M${String(-r)} 0V${String(HIGH)}A${String(r)} ${String(ry)} 0 0 0 ${String(r)} ${String(HIGH)}V0Z`,
      { fill: SPONGE[i] ?? '#fff' },
    ) + path(`${icing}Z`, { fill: ICING[i] ?? '#fff' })
  )
}
const cherry =
  path('M0 -14q4 -22 22 -26', { w: 4 }) +
  oval(0, 0, 17, 17, { fill: '#dd3b4b' }) +
  oval(-6, -6, 4, 3, { fill: '#ff9aa4', w: 0 })
const stand = (x: number): string =>
  oval(x, PLATE + 96, 66, 14, { fill: '#e9d9c0' }) +
  path(
    line([
      [x - 15, PLATE + 8],
      [x + 15, PLATE + 8],
      [x + 22, PLATE + 92],
      [x - 22, PLATE + 92],
    ]),
    { fill: '#fff6dd' },
  ) +
  oval(x, PLATE + 9, 136, 21, { fill: '#e9d9c0' }) +
  oval(x, PLATE, 136, 21, { fill: '#fffaf0' })

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let cake: Cake = was ?? NEW
  /** What is drawn: the cake just finished, until its cherry is gone. */
  let shown = cake
  let hand: { from: number; at: Point | null; tapped: boolean } | null = null
  let played = was !== null
  const save = (): void => {
    host.write(write(cake))
  }

  const stage = makeStage(box, host, {
    name: 'Cake tower',
    wide: [W, H],
    tall: [W, H],
    layout(v) {
      const w = v.right - v.left + 20
      // by the corner of the Bakery, with the trees past it, and the paving in front
      const corner = v.left + (v.right - v.left) * 0.56
      room.innerHTML =
        sky(v, 520) +
        trees(v, 500, v.tall ? 1.1 : 0.9) +
        grass(v, 490) +
        bricks(v, 600, corner) +
        rect(corner, v.top - 10, 14, 610 - v.top, 0, { fill: '#fbeed6', ink: '#d9b98f', w: 3 }) +
        awning(v, v.top + (v.tall ? 190 : 60), '#ef8f80', corner - 40) +
        paving(v, 600) +
        rect(v.left - 10, 548, w, 66, 0, { fill: '#c98e4e' }) +
        rect(v.left - 10, 548, w, 20, 0, { fill: '#dfa968', w: 0 })
    },
  })
  const room = stage.group()
  const stands = X.map((x) => ({ node: stage.group(undefined, stand(x)), shake: 0 }))
  const pieces = WIDE.map((_, i) => ({
    node: stage.group(undefined, layer(i)),
    x: 0,
    y: 0,
    shake: 0,
    placed: false,
  }))
  const top3 = stage.group(undefined, cherry)
  const bird = stage.group()
  for (const g of [top3, bird]) g.setAttribute('visibility', 'hidden')
  const put = (g: Element, x: number, y: number, more = ''): void => {
    g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) ${more}`)
  }
  // The smallest is drawn last, over what it stands on.
  for (const p of pieces.toReversed()) top3.before(p.node)

  /** Where a layer rests in the cake that is drawn. */
  function rest(i: number): Point {
    const on = shown.on[i] ?? 0
    const under = shown.on.slice(i + 1).filter((s) => s === on).length
    return { x: X[on] ?? 0, y: PLATE - (under + 1) * HIGH }
  }
  let clock = 0
  stage.frame((dt, t) => {
    let busy = false
    clock = t
    for (const [i, s] of stands.entries()) {
      if (s.shake > 0) busy = true
      s.shake = Math.max(0, s.shake - dt * 2.2)
      const lean = host.calm ? 0 : Math.sin(s.shake * 30) * s.shake * 3
      s.node.setAttribute(
        'transform',
        `rotate(${lean.toFixed(2)} ${String(X[i])} ${String(PLATE + 96)})`,
      )
    }
    pieces.forEach((p, i) => {
      const there = i < shown.on.length
      p.node.setAttribute('visibility', there ? 'visible' : 'hidden')
      if (!there) {
        p.placed = false
        return
      }
      let to = rest(i)
      const mine = hand && top(cake, hand.from) === i
      if (hand && mine) {
        const { at } = hand
        to = at
          ? { x: at.x, y: Math.min(at.y - HIGH / 2, PLATE - HIGH) }
          : { x: to.x, y: Math.min(to.y, PLATE - HIGH * shown.on.length) - 34 }
      } else if (!played && !host.calm && i === 0) {
        // TG-25: until the first move, the top layer hops now and then.
        to = {
          x: to.x,
          y: to.y - 20 * Math.max(0, Math.sin(t * 5)) * (Math.sin(t * 1.25) > 0.6 ? 1 : 0),
        }
        busy = true
      }
      const speed = mine && hand?.at ? 40 : 15
      const jump = host.calm || !p.placed
      p.x = jump ? to.x : near(p.x, to.x, dt, speed)
      p.y = jump ? to.y : near(p.y, to.y, dt, speed)
      p.placed = true
      p.shake = Math.max(0, p.shake - dt * 2.2)
      if (p.x !== to.x || p.y !== to.y || p.shake > 0) busy = true
      const lean = host.calm ? 0 : Math.sin(p.shake * 26) * p.shake * 9
      put(p.node, p.x + lean, p.y, `rotate(${(lean / 3).toFixed(2)})`)
    })
    return busy
  })

  /** HG-1203: the stand a finger is over, however high above it, or null over nothing. */
  function over(p: Point): number | null {
    const i = X.findIndex((x) => Math.abs(p.x - x) <= W / 6)
    return i < 0 || p.y > 548 + 24 ? null : i
  }
  /** TG-04: a touch that lifts nothing rattles a stand. */
  function rattle(i: number): void {
    const s = stands[i]
    if (s) s.shake = 1
    host.play('wobble')
  }
  function lift(from: number, tapped: boolean): boolean {
    if (top(cake, from) === null) return false
    hand = { from, at: null, tapped }
    host.begun()
    host.play('lift')
    return true
  }
  /** Null is over nothing. */
  function drop(to: number | null): void {
    if (!hand) return
    const { from } = hand
    const i = top(cake, from) ?? 0
    hand = null
    if (to === from) {
      host.play('cake')
      tell()
      return
    }
    if (to === null || !fits(cake, from, to)) {
      const p = pieces[i]
      if (p) p.shake = 1
      host.play('wobble')
      tell(to === null ? 'It goes back.' : 'Too big to go on that one. It goes back.')
      return
    }
    played = true
    cake = move(cake, from, to)
    shown = cake
    host.play('cake')
    if (finished(cake)) celebrate()
    else
      tell(
        `The ${nameOf(i, cake.on.length)} layer is on the ${(STAND[to] ?? '').toLowerCase()} stand.`,
      )
    save()
  }
  /** HG-1201: the cherry lands, a pigeon steals it, and a bigger layer slides in underneath. */
  function celebrate(): void {
    const old = cake
    cake = next(cake)
    const x = X[cake.from] ?? 0
    const y = PLATE - HIGH * old.on.length - 14
    const grows = cake.on.length > old.on.length
    const show = (g: Element, yes: boolean): void => {
      g.setAttribute('visibility', yes ? 'visible' : 'hidden')
    }
    let mood = ''
    const fly = (px: number, py: number, now: 'ok' | 'glad'): void => {
      if (mood !== now) bird.innerHTML = pigeon(now)
      mood = now
      const flap = host.calm ? 0 : Math.sin(clock * 30) * 7
      put(bird, px, py + flap, 'scale(.62)')
    }
    const v = stage.view()
    const steps: Step[] = [
      {
        at: 0.25,
        for: 0.45,
        show(t) {
          show(top3, true)
          put(top3, x, lerp(y - 340, y, t * t))
        },
      },
      {
        at: 0.7,
        sound: () => {
          host.play('cherry')
        },
      },
      {
        at: 1.25,
        for: 0.7,
        show(t) {
          show(bird, true)
          fly(lerp(v.left - 90, x - 62, ease(t)), lerp(y - 190, y + 30, ease(t)), 'ok')
        },
        sound: () => {
          host.play('flap')
        },
      },
      {
        at: 2.0,
        sound: () => {
          host.play('coo')
        },
      },
      {
        at: 2.05,
        for: 0.95,
        show(t) {
          const [bx, by] = [lerp(x - 62, v.right + 120, t * t), lerp(y + 30, y - 260, t * t)]
          fly(bx, by, 'glad')
          put(top3, bx + 66, by - 28)
          if (t === 1) for (const g of [bird, top3]) show(g, false)
        },
        sound: () => {
          host.play('flap')
        },
      },
      {
        at: 2.6,
        show() {
          shown = cake
          const grown = pieces[cake.on.length - 1]
          // It comes in from the side, and the rest of the cake is lifted onto it.
          if (grows && grown)
            Object.assign(grown, { placed: true, x: v.left - 160, y: PLATE - HIGH })
          stage.wake()
        },
        sound: () => {
          host.play('cake')
        },
      },
      { at: 3.2 },
    ]
    stage.react(steps, () => {
      shown = cake
      tell()
    })
    stage.say('The cake is on its new stand. A cherry lands on top, and a pigeon steals it.')
  }

  const keys = X.map((x, i) => {
    const key = stage.key('', () => {
      if (hand) drop(i)
      else if (lift(i, true)) tell()
      else rattle(i)
    })
    key.at(x - 140, 60, 280, 500)
    return key
  })
  function tell(first?: string): void {
    const held = hand ? top(cake, hand.from) : null
    keys.forEach((key, i) => {
      const on = cake.on.flatMap((s, l) =>
        s === i && l !== held ? [nameOf(l, cake.on.length)] : [],
      )
      key.name(
        `${STAND[i] ?? ''} stand: ${on.length ? `${on.join(', ')}, from the top down` : 'empty'}`,
      )
    })
    stage.say(first ?? (held === null ? '' : `Holding the ${nameOf(held, cake.on.length)} layer.`))
  }

  stage.finger({
    down(p) {
      const i = over(p)
      if (!hand && i !== null) lift(i, false)
    },
    move(p) {
      if (hand) hand.at = p
    },
    up(p, far) {
      if (!hand) {
        if (!far) rattle(over(p) ?? 1)
      } else if (far || hand.tapped) drop(over(p))
      else {
        // A tap picks the layer up; the next one puts it down.
        hand.tapped = true
        tell()
      }
    },
    cancel() {
      if (hand) drop(hand.from)
    },
  })
  tell()
  return stage.game({
    rest() {
      stage.hurry()
      if (hand) drop(hand.from)
    },
  })
}
