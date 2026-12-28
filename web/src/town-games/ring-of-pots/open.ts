// The ring of pots up close (specs/games/w04-cogsworth.md CG-201 to CG-205). The round bed is seen from the front and a good way above:
// the pots stand round its edge, and between every two of them is a bud.
import type { StallGame } from '../../stalls/types.ts'
import { oval, path, word } from '../draw.ts'
import { makeSign } from '../signs.ts'
import { ease, lerp, makeStage, near, type Point, type Step } from '../stage.ts'
import type { GameHost } from '../types.ts'
import { bed } from '../wheel.ts'
import { bird } from './hummingbird.ts'
import { mixed, NEW, next, open as openOf, read, type Ring, swap, whole, write } from './pots.ts'

const TAU = Math.PI * 2
const PETALS = [
  '#ff7f9f',
  '#ffb347',
  '#b58cf0',
  '#ff8f6b',
  '#6fb1f2',
  '#f7c62f',
  '#f58ad0',
  '#7fd0c4',
]
const round = (v: number): string => v.toFixed(1)

/** A pot with its number on a plate, its foot at 0, about 118 high with what grows in it. */
function pot(n: number): string {
  const leaf = (d: string): string => path(d, { fill: '#7fcf6f', w: 4 })
  return (
    oval(0, 2, 40, 11, { fill: '#5a3518', w: 0, more: 'opacity=".28"' }) +
    leaf('M0 -78Q-34 -84 -34 -112Q-6 -110 0 -78Z') +
    leaf('M0 -78Q34 -84 34 -112Q6 -110 0 -78Z') +
    leaf('M0 -76Q-12 -104 0 -124Q12 -104 0 -76Z') +
    path('M-38 -66L-29 -2Q0 8 29 -2L38 -66Z', { fill: '#dd7a52' }) +
    path('M-46 -82H46V-62Q0 -52 -46 -62Z', { fill: '#ee9468' }) +
    oval(0, -33, 28, 25, { fill: '#fffaf0', w: 4 }) +
    word(0, -17, 46, String(n), '#4a2318')
  )
}
/** The stone bath in the middle, where birds drink. */
const bath = (x: number, y: number): string =>
  oval(x, y + 6, 46, 14, { fill: '#8a5f3a', w: 0, more: 'opacity=".4"' }) +
  path(
    `M${round(x - 26)} ${round(y)}Q${round(x - 6)} ${round(y - 20)} ${round(x - 10)} ${round(y - 50)}h20Q${round(x + 6)} ${round(y - 20)} ${round(x + 26)} ${round(y)}Q${round(x)} ${round(y + 12)} ${round(x - 26)} ${round(y)}Z`,
    { fill: '#e4dccb', ink: '#a8987c', w: 4 },
  ) + // prettier-ignore
  path(
    `M${round(x - 58)} ${round(y - 66)}Q${round(x - 44)} ${round(y - 38)} ${round(x)} ${round(y - 38)}T${round(x + 58)} ${round(y - 66)}Z`,
    { fill: '#efe8d9', ink: '#a8987c', w: 4 },
  ) + // prettier-ignore
  oval(x, y - 66, 58, 17, { fill: '#efe8d9', ink: '#a8987c', w: 4 }) +
  oval(x, y - 65, 44, 11, { fill: '#a9dbee', w: 0 })
/** A flower between two pots, its foot at 0: a shut bud at 0 and wide open at 1, about 100 high. */
function flower(t: number, colour: string): string {
  const up = 52 + t * 22
  const stem = path(`M0 0Q-5 ${round(-up / 2)} 0 ${round(-up)}`, { w: 13 }) + path(`M0 0Q-5 ${round(-up / 2)} 0 ${round(-up)}`, { ink: '#6abf5c', w: 6 }) // prettier-ignore
  const leaves =
    path('M0 -8Q-26 -12 -34 -32Q-8 -32 0 -8Z', { fill: '#7fcf6f', w: 4 }) +
    path('M0 -8Q26 -12 34 -32Q8 -32 0 -8Z', { fill: '#7fcf6f', w: 4 })
  if (t < 0.05)
    return (
      leaves +
      stem +
      path(`M0 -88Q-17 -72 -15 -58Q0 -44 15 -58Q17 -72 0 -88Z`, { fill: '#8fd07c', w: 4 }) +
      path(`M0 -88Q-6 -80 -5 -72L0 -66L5 -72Q6 -80 0 -88Z`, { fill: colour, w: 3 }) +
      path('M-8 -52Q-9 -64 -5 -72M8 -52Q9 -64 5 -72', { w: 3 })
    )
  const long = 13 + 17 * t
  return (
    leaves +
    stem +
    `<g transform="translate(0 ${round(-up)})">` +
    Array.from({ length: 6 }, (_, i) => {
      const a = (i * 60 + 30 + (1 - t) * 40).toFixed(1)
      return `<g transform="rotate(${a})">${oval(0, -long * 0.95, 8 + 6 * t, long * 0.78, { fill: colour, w: 4 })}</g>`
    }).join('') +
    oval(0, 0, 9 + 4 * t, 9 + 4 * t, { fill: '#ffe07a', w: 4 }) +
    '</g>'
  )
}

export function open(box: HTMLElement, host: GameHost): StallGame {
  const kept = host.read()
  const was = kept === null ? null : read(kept)
  if (kept !== null && !was) host.setAside(kept)
  let ring: Ring = was ?? NEW
  /** What shows: while the bird is here, the ring it came for. */
  let shown = ring
  let played = was !== null
  let [cx, cy, rx, ry] = [0, 0, 1, 1]

  const stage = makeStage(box, host, {
    name: 'Ring of pots',
    wide: [1060, 574],
    tall: [660, 890],
    over: 20,
    upright: (w, h) => w < h * 1.4,
    layout(v) {
      ;[cx, cy, rx, ry] = v.tall ? [330, 410, 270, 280] : [530, 322, 440, 190]
      ground.innerHTML = bed(v, cx, cy, rx + 60, ry + 48)
      if (v.tall) mix.at(cx - 128, 806, 256, 76)
      else mix.at(842, 500, 218, 68)
      const [bx, by] = [cx, cy + 20]
      ground.innerHTML += bath(bx, by)
      if (pots.length) {
        for (const p of pots) p.at = p.to = spot(shown.indexOf(p.n))
        lay()
      }
    },
  })
  const ground = stage.group()
  const things = stage.group()
  const air = stage.group()
  const mix = makeSign(stage, 'Mix them up', 'Mix them up', () => {
    ring = shown = mixed(Math.random, shown.length, shown)
    host.write(write(ring))
    host.play('mix')
    picked = null
    played = true
    settle()
    stage.say(`All mixed up. ${tells()}`)
  })
  const guest = stage.group()

  // ── where things are ──
  /** The ith pot. Six have one at the top; eight have a bud there, or pots at the sides would stand one behind the other. */
  const spot = (i: number): Point => {
    const a = ((i + (shown.length > 6 ? 0.5 : 0)) / shown.length) * TAU - TAU / 4
    return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry }
  }
  /** The buds stand a little further in. */
  const between = (i: number): Point => {
    const [a, b] = [spot(i), spot(i + 1)]
    const m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    // beside the lower pot and not behind it: further in where two of them stand one over the other
    const inward = Math.abs(a.x - b.x) < 100 ? 0.2 : -0.02
    return { x: lerp(m.x, cx, inward), y: m.y + 16 }
  }

  interface Pot {
    readonly n: number
    readonly node: SVGGElement
    readonly key: ReturnType<typeof stage.key>
    at: Point
    to: Point
    hop: number
    sway: number
  }
  interface Bud {
    readonly node: SVGGElement
    /** How far it is open, and how far that is drawn. */
    t: number
    drawn: number
    shake: number
  }
  let pots: Pot[] = []
  let buds: Bud[] = []
  let picked: number | null = null
  let held: { n: number; dx: number; dy: number; over: number | null } | null = null

  function build(): void {
    const on = pots.some((p) => p.key.node === stage.scope.root.activeElement)
    for (const p of pots) p.key.node.remove()
    things.innerHTML = air.innerHTML = ''
    const open = openOf(shown)
    buds = shown.map((_, i) => ({
      node: stage.group(things),
      t: open[i] ? 1 : 0,
      drawn: -1,
      shake: 0,
    }))
    pots = shown.map((n, i) => ({
      n,
      node: stage.group(things, pot(n)),
      key: stage.key('', () => {
        tap(n)
      }),
      at: spot(i),
      to: spot(i),
      hop: 0,
      sway: 0,
    }))
    lay()
    label()
    if (on) pots[0]?.key.node.focus()
  }
  function lay(): void {
    // the keys go round the bed whatever stands where, so that a keyboard goes round with them: the one in use stays where it is, and
    // the others are put before and after it, or it would lose its place
    const keys = shown.flatMap((n) => potOf(n)?.key.node ?? [])
    const at = keys.findIndex((k) => k === stage.scope.root.activeElement)
    keys.forEach((k, i) => {
      if (i < at) k.parentNode?.insertBefore(k, keys[at] ?? null)
      else if (i > at) k.parentNode?.append(k)
    })
    for (const p of pots) {
      const { x, y } = p.to
      p.key.at(x - 46, y - 104, 92, 110)
    }
    sort()
  }
  /** What is further back is behind. */
  function sort(): void {
    const all = [
      ...pots.map((p) => ({ y: p.to.y, node: p.node })),
      ...buds.map((b, i) => ({ y: between(i).y, node: b.node })),
    ].toSorted((a, b) => a.y - b.y)
    for (const { node } of all) if (node.parentNode !== air) things.append(node)
  }
  function label(): void {
    const open = openOf(shown)
    for (const p of pots) {
      const i = shown.indexOf(p.n)
      const last = (i + shown.length - 1) % shown.length
      p.key.name(
        `Pot ${String(p.n)}, place ${String(i + 1)} of ${String(shown.length)}. ` +
          `The flower before it is ${open[last] ? 'open' : 'shut'}, the one after it ${open[i] ? 'open' : 'shut'}`,
      )
      p.key.pressed(picked === p.n)
    }
  }
  const tells = (): string => {
    const open = openOf(shown)
    const n = open.filter(Boolean).length
    return `The pots go ${shown.join(', ')}. ${n === open.length ? 'Every flower is open.' : n ? `${String(n)} of ${String(open.length)} flowers ${n === 1 ? 'is' : 'are'} open.` : 'No flower is open.'}`
  }
  /** Every pot is on its way to where the rules have it. */
  function settle(): void {
    for (const p of pots) p.to = spot(shown.indexOf(p.n))
    lay()
    label()
    stage.wake()
  }

  // ── moves ──
  function tap(n: number): void {
    if (picked === null) {
      picked = n
      host.begun()
      played = true
      host.play('peg')
      stage.say(`Pot ${String(n)} is picked. Choose the one to swap it with.`)
      label()
    } else if (picked === n) {
      picked = null
      host.play('card')
      label()
    } else trade(picked, n)
    stage.wake()
  }
  function trade(a: number, b: number): void {
    picked = null
    const before = openOf(ring)
    ring = shown = swap(ring, shown.indexOf(a), shown.indexOf(b))
    played = true
    for (const p of pots) if (p.n === a || p.n === b) p.hop = 1
    host.play('hop')
    settle()
    const after = openOf(ring)
    const more = after.filter((o, i) => o && !before[i]).length
    if (whole(ring)) return visit()
    host.write(write(ring))
    if (more) host.play('bloom', Math.min(4, more))
    stage.say(`${String(a)} and ${String(b)} swap. ${tells()}`)
  }
  /** CG-202, CG-203: a hummingbird comes to each of them, the pots dance, and another ring comes. */
  function visit(): void {
    ring = next(Math.random, ring)
    host.write(write(ring))
    const n = shown.length
    stage.say(
      `Every flower is open! A hummingbird visits each of them, and the pots dance. Then come ${String(ring.length)} pots: ${ring.join(', ')}.`,
    )
    host.play('bloom', 4)
    const v = stage.view()
    const from = { x: v.left - 80, y: cy - ry - 60 }
    const stops = [
      from,
      ...Array.from({ length: n }, (_, i) => {
        const p = between(i)
        return { x: p.x - 46, y: p.y - 88 }
      }),
      { x: v.right + 120, y: cy - ry - 120 },
    ]
    const leg = 0.36
    const steps: Step[] = stops.slice(1).map((to, i) => ({
      at: 0.5 + i * leg,
      for: leg,
      show: (t) => {
        const a = stops[i] ?? to
        const u = ease(Math.min(1, t * 1.5))
        const x = lerp(a.x, to.x, u)
        const y = lerp(a.y, to.y, u) - Math.sin(u * Math.PI) * 30
        guest.innerHTML = t >= 1 && i === n ? '' : bird((i + t) * 9)
        guest.setAttribute(
          'transform',
          `translate(${round(x)} ${round(y)}) scale(${to.x < a.x - 4 && u < 0.9 ? '-1' : '1'} 1)`,
        )
        const b = buds[i]
        if (b && t > 0.6) b.shake = Math.max(b.shake, 0.5)
      },
      sound: () => {
        host.play(i < n ? 'stone' : 'flap', i < n ? Math.min(9, i + 1) : undefined)
      },
    }))
    const total = 0.5 + (n + 1) * leg
    steps.push(
      {
        at: 0.7,
        for: total - 0.4,
        show: (t) => {
          pots.forEach((p, i) => {
            const s = t < 1 ? t * (total - 0.4) * 5 + i * Math.PI : 0
            p.sway = t < 1 ? Math.sin(s) * 9 : 0
            p.hop = t < 1 ? Math.abs(Math.sin(s)) * 0.35 : 0
          })
        },
        sound: () => {
          host.play('dance')
        },
      },
      { at: total - 0.3, sound: () => host.play('star') },
      { at: total + 0.7 },
    )
    stage.react(
      steps,
      () => {
        guest.innerHTML = ''
        shown = ring
        build()
        for (const p of pots) p.hop = 0.8
        host.play('pack')
      },
      0.5,
    )
  }

  // ── by hand ──
  const potAt = (p: Point, but: number | null = null): number | null => {
    const near = pots
      .filter((o) => o.n !== but)
      .map((o) => ({ n: o.n, d: Math.hypot(p.x - o.to.x, (p.y - o.to.y + 50) * 0.8) }))
      .toSorted((a, b) => a.d - b.d)[0]
    return near && near.d < Math.max(62, 30 * stage.view().dp) ? near.n : null
  }
  const potOf = (n: number): Pot | undefined => pots.find((p) => p.n === n)
  stage.finger({
    down(p) {
      const n = potAt(p)
      const it = n === null ? undefined : potOf(n)
      held = it ? { n: it.n, dx: it.at.x - p.x, dy: it.at.y - p.y, over: null } : null
    },
    move(p) {
      const it = held && potOf(held.n)
      if (!held || !it) return
      if (it.node.parentNode !== air) {
        air.append(it.node)
        host.begun()
        played = true
        picked = null
        host.play('peg')
        label()
      }
      it.at = { x: p.x + held.dx, y: p.y + held.dy - 10 }
      held.over = potAt({ x: it.at.x, y: it.at.y - 50 }, held.n)
    },
    up(p, far) {
      const mine = held
      held = null
      const it = mine && potOf(mine.n)
      if (it && far) {
        things.append(it.node)
        sort()
        if (mine.over !== null) return trade(mine.n, mine.over)
        host.play('wobble')
        return
      }
      if (mine) return tap(mine.n)
      if (mix.hit(p)) return
      // a flower shakes, and so do the two pots it stands between: whatever ails it has to do with those
      const i = buds.findIndex((_, k) => {
        const b = between(k)
        return Math.hypot(p.x - b.x, p.y - b.y + 45) < 52
      })
      const b = buds[i]
      if (!b) return host.play('tick')
      b.shake = 1
      for (const n of [shown[i], shown[(i + 1) % shown.length]]) {
        const o = pots.find((q) => q.n === n)
        if (o) o.hop = 0.6
      }
      host.play(b.t > 0.5 ? 'pop' : 'cloth')
      stage.wake()
    },
    cancel() {
      const it = held && potOf(held.n)
      if (it) things.append(it.node)
      held = null
      sort()
    },
  })

  build()
  stage.frame((dt, t) => {
    let busy = held !== null
    const call = !played && !host.calm
    const open = openOf(shown)
    pots.forEach((p) => {
      const mine = held?.n === p.n
      if (!mine) {
        p.at = host.calm ? p.to : { x: near(p.at.x, p.to.x, dt, 9), y: near(p.at.y, p.to.y, dt, 9) }
      }
      if (!stage.reacting()) p.hop = host.calm ? 0 : Math.max(0, p.hop - dt * 1.9)
      busy ||= p.at.x !== p.to.x || p.at.y !== p.to.y || p.hop > 0
      const up =
        picked === p.n || (mine && p.node.parentNode === air) || held?.over === p.n ? 16 : 0
      // two of them lean toward each other, again and again, until someone has begun (TG-25)
      const first = call && (p.n === shown[0] || p.n === shown[2])
      const lean = first ? Math.max(0, Math.sin(t * 2.6)) * 9 * (p.n === shown[0] ? 1 : -1) : 0
      const hop = Math.sin(Math.min(1, p.hop) * Math.PI) * 34
      p.node.setAttribute(
        'transform',
        `translate(${round(p.at.x)} ${round(p.at.y - up - hop)}) rotate(${(p.sway + lean).toFixed(1)})`,
      )
    })
    buds.forEach((b, i) => {
      // a flower waits until the pots are there
      const there = pots.every((p) => Math.hypot(p.at.x - p.to.x, p.at.y - p.to.y) < 30 || held)
      const to = open[i] ? 1 : 0
      if (there || host.calm) b.t = host.calm ? to : near(b.t, to, dt, 7)
      if (Math.abs(b.t - to) < 0.01) b.t = to
      busy ||= b.t !== to || b.shake > 0
      if (b.drawn !== b.t) {
        b.node.innerHTML = flower(b.t, PETALS[i % PETALS.length] ?? '#ff7f9f')
        b.drawn = b.t
      }
      b.shake = host.calm ? 0 : Math.max(0, b.shake - dt * 1.6)
      const { x, y } = between(i)
      const sway = host.calm ? 0 : Math.sin(t * 1.3 + i * 2) * 2 + Math.sin(b.shake * 22) * b.shake * 12 // prettier-ignore
      b.node.setAttribute(
        'transform',
        `translate(${round(x)} ${round(y)}) rotate(${sway.toFixed(1)})`,
      )
    })
    return busy || !host.calm
  })

  return stage.game({
    rest() {
      held = null
      picked = null
      stage.hurry()
      sort()
      label()
    },
  })
}
