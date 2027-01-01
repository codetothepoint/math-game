// Somebody tries the slide (specs/stalls/w04-slide-repair.md §3): the pieces go in, the ride, where it ends, and why.
import type { Point, Step } from '../../town-games/stage.ts'
import { ease } from '../../town-games/stage.ts'
import type { Shop } from '../shop/kind.ts'
import { tintOf, whyArt, type Line } from './cart.ts'
import { dirOf, gap, go, type Ground } from './ground.ts'
import { path } from '../../town-games/draw.ts'
import { at, BLUE, fade, GREEN, MADE, n, patch, SLICE, tag } from './pen.ts'
import type { Plan } from './plan.ts'
import { plow, rider, stuck, type How, type Rider } from './riders.ts'
import { fitOf, pieceAt, type Corner, type End, type Slide, type Work } from './rounds.ts'
import { endOf, fitted, OUT, seated, watcher, yard } from './scene.ts'
import { cornersOf, post, spotOf } from './spots.ts'
import { slice } from './tool.ts'
import { cornerName, degrees, WHY } from './words.ts'
import { dashes, heap, spray } from './yard.ts'

export interface Show {
  readonly steps: readonly Step[]
  layout(): void
  /** Runs while it answers true. */
  frame(dt: number): boolean
}
interface Given {
  readonly slide: Slide
  readonly work: Work
  readonly end: End
  readonly who: Rider
  plan(): Plan
  readonly shop: Shop
  readonly groups: {
    readonly gull: Element
    readonly back: Element
    readonly ride: Element
    readonly front: Element
    readonly cart: Element
  }
}
/** Where whoever rides is: how far along (0 to 1), in the air after that (0 to 1), and down. */
interface Ride {
  on: number
  air: number
  down: number
}
/** How long feet wave and wings clap once it is over, in seconds. */
const WAVES = 3

export function begin(g: Given): Show {
  const { slide: d, work: w, end, who, shop, groups } = g
  const build = d.job === 'build'
  const pieces = build ? [] : d.corners.map(() => ({ down: 0, bolts: 0 }))
  const ride: Ride = { on: 0, air: 0, down: 0 }
  let ready = 0
  let why = 0
  let clock = 0
  let over = Infinity
  /** Under the sand, or stuck halfway. */
  const how = build
    ? end.right
      ? 'right'
      : end.how === 'low'
        ? 'stops'
        : 'plows'
    : end.right
      ? 'right'
      : 'flies'

  /** The places the rider goes by. */
  function route(f: Ground): Point[] {
    const from = { x: f.seat.x, y: f.seat.y + f.thick * 0.5 }
    const [first, ...rest] = f.way
    const way = [from, first as Point, ...rest]
    if (build) {
      const foot = f.way[1] as Point
      if (how === 'stops') {
        const k = 0.5
        return [from, first as Point, mix(first as Point, foot, k)]
      }
      return how === 'plows' ? [from, first as Point, foot] : way.slice(0, 4)
    }
    if (how === 'right') return way
    const c = d.corners[end.at]
    const v = spotOf(f, end.at)
    if (!c) return way
    return [...way.slice(0, end.at + 2), v, go(v, endOf(c, pieceAt(d, w, end.at)), f.miss * 1.05)]
  }
  /** Where they come down. */
  function landing(f: Ground, last: Point, dir: number): Point {
    if (how === 'right') return f.land
    const s = f.scene
    const [l, r] = [s.x + 46 * f.k, s.x + s.w - 46 * f.k]
    if (how === 'plows') return { x: l, y: f.stand + 10 * f.k }
    const side = Math.cos((dir * Math.PI) / 180) >= 0 ? 1 : -1
    let x = last.x + side * 124 * f.k
    if (x < l || x > r) x = last.x - side * 124 * f.k
    const want = Math.max(l, Math.min(r, x))
    // Well in front of it all, where there is sand enough.
    const low = s.y + s.h - 14
    const y = Math.min(low, Math.max(f.stand + 26 * f.k, Math.min(f.stand + 66 * f.k, low - 8)))
    // Where neither the slide nor the gull is behind them, as near to there as that can be.
    const full = (at0: number): number => {
      let near = Math.abs(at0 - post(f).x) < 62 * f.k ? 300 : 0
      for (let i = 0; i + 1 < f.way.length; i++)
        for (let k = 0; k <= 1; k += 0.1) {
          const q = mix(f.way[i] as Point, f.way[i + 1] as Point, k)
          if (Math.abs(q.x - at0) < 46 * f.k + f.thick / 2 && q.y > y - 84 * f.k) near += 40
        }
      return near + Math.abs(at0 - want)
    }
    let [x0, least] = [want, full(want)]
    for (let i = 0; i <= 24; i++) {
      const at0 = l + ((r - l) * i) / 24
      const cost = full(at0)
      if (cost < least) [x0, least] = [at0, cost]
    }
    return { x: x0, y }
  }
  function someone(f: Ground): string {
    const way = route(f)
    const all = way.slice(1).map((p, i) => gap(p, way[i] as Point))
    const long = all.reduce((a, b) => a + b, 0)
    const spot = along(way, all, ride.on * long)
    const face: 1 | -1 = Math.cos((spot.dir * Math.PI) / 180) >= -0.05 ? 1 : -1
    const turn = norm180(face === 1 ? -spot.dir : 180 - spot.dir)
    const off = { x: spot.p.x + spot.up.x * f.thick * 0.5, y: spot.p.y + spot.up.y * f.thick * 0.5 }
    if (ride.on < 1 || ride.air <= 0) {
      const mood: How =
        ride.on <= 0
          ? ready > 0
            ? { mood: 'glad', up: ready }
            : {}
          : how === 'stops' && ride.on >= 1
            ? { mood: 'dizzy' }
            : how === 'flies' && ride.on > 0.82
              ? { mood: 'wow', up: 1 }
              : { mood: how === 'plows' ? 'wow' : 'glad', up: 1 }
      const scoot = how === 'stops' && over !== Infinity ? Math.abs(Math.sin(clock * 5)) * 3 : 0
      const at0 = ride.on <= 0 ? f.seat : { x: off.x, y: off.y - scoot }
      return seated(f, at0, rider(who, mood), ride.on <= 0 ? f.face : face, ride.on <= 0 ? 0 : turn)
    }
    const to = landing(f, off, spot.dir)
    if (how === 'plows') {
      const x = off.x + (to.x - off.x) * ease(ride.air)
      const y = to.y
      const going = ride.air < 1
      return (
        at(x, y - 8 * f.k, spray(going ? 0.2 + ((ride.air * 5) % 0.6) : 0.56, f.k * 1.5)) +
        seated(f, { x, y }, plow(who, clock + ride.air * 2, !going), -1) +
        trail(off.x, x - 34 * f.k, y, f.k)
      )
    }
    const t = ride.air
    const x = off.x + (to.x - off.x) * t
    const high = (how === 'right' ? 26 : 74) * f.k
    const y = Math.max(
      f.scene.y + 34 * f.k,
      off.y + (to.y - off.y) * t * t - Math.sin(Math.PI * t) * high,
    )
    if (t < 1) {
      const spin = how === 'right' ? turn * (1 - t) : turn + face * 540 * t
      return seated(
        f,
        { x, y: y - (how === 'right' ? 20 * f.k * t : 0) },
        rider(who, {
          mood: how === 'right' ? 'glad' : 'wow',
          up: 1,
          pose: t > 0.6 && how === 'right' ? 'stand' : 'sit',
        }),
        face,
        spin,
      )
    }
    if (how === 'right')
      return (
        seated(
          f,
          { x: to.x, y: to.y - 20 * f.k },
          rider(who, { mood: 'glad', up: 1, pose: 'stand' }),
          face,
        ) + at(to.x, to.y, spray(ride.down, f.k))
      )
    const wave = over === Infinity || clock - over < WAVES ? clock : 0
    return (
      // The sand they threw up hangs in the air a moment longer than it should.
      at(to.x, to.y - 14 * f.k, spray(Math.min(0.56, 0.1 + ride.down), f.k * 1.8)) +
      at(to.x, to.y, stuck(who, wave), f.k) +
      at(to.x, to.y, heap(84 * f.k, 25 * f.k))
    )
  }
  /** The corners themselves, under the pieces that are in them, so that a piece stays as bright as it was. */
  function slices(f: Ground): string {
    if (why <= 0) return ''
    if (build)
      return slice(
        f.way[1] as Point,
        f.r * 0.72,
        0,
        w.steep * why,
        end.right ? SLICE : 'rgba(255,150,70,.6)',
        end.right ? BLUE : '#c05a12',
      )
    return d.corners
      .map((c, i) => {
        const p = pieceAt(d, w, i)
        if (p === c.deg) return slice(spotOf(f, i), around(f), c.a, c.deg * why)
        if (i !== end.at) return ''
        const [fill, edge] = tintOf(d, w, i)
        return slice(spotOf(f, i), around(f), begins(c, p), p * why, `${fill}88`, edge)
      })
      .join('')
  }
  /** How far from a corner its slice goes: past the ends of the piece. */
  const around = (f: Ground): number => f.miss * OUT + f.thick * 0.3
  /** Where a piece's own slice begins, on the side it is bolted to or at its free end. */
  const begins = (c: Corner, p: number): number =>
    (endOf(c, p) - c.from + 360) % 360 < 180 ? c.from : endOf(c, p)
  function reasons(f: Ground): string {
    if (why <= 0) return ''
    const size = Math.max(15, 17 * Math.sqrt(f.k))
    const named = (
      v: Point,
      dir: number,
      far: number,
      text: string,
      edge: string,
      ink: string,
    ): string => {
      const p = go(v, dir, far)
      return fade(why, tag(p.x, p.y, text, size, { edge, ink }))
    }
    /** Where the numbers begin: under that side, clear of what is on it. */
    const start = (v: Point, a: number, g1: Ground): string => {
      const p = go(v, a, g1.miss * 0.9)
      return fade(
        why,
        tag(p.x, p.y + g1.thick * 1.3, 'START 0', size, {
          fill: GREEN,
          edge: '#12521f',
          ink: '#fff',
        }),
      )
    }
    if (build) {
      const foot = f.way[1] as Point
      return named(
        foot,
        w.steep / 2,
        f.r * 0.72 + 30 * f.k,
        degrees(w.steep),
        end.right ? BLUE : '#c05a12',
        end.right ? MADE : '#8a3a08',
      )
    }
    return d.corners
      .map((c, i) => {
        const v = spotOf(f, i)
        const p = pieceAt(d, w, i)
        const fit = fitOf(c, p)
        const r = around(f)
        if (fit === 'right')
          return named(v, c.a + c.deg / 2, r + 20 * f.k, degrees(c.deg), BLUE, MADE)
        // Only the corner where they came off is looked at.
        if (i !== end.at) return ''
        const [, edge, ink] = tintOf(d, w, i)
        return (
          fade(why, dashes(go(v, c.to, 8), go(v, c.to, f.miss * 1.7), 5)) +
          named(v, begins(c, p) + p / 2, r + 20 * f.k, degrees(p), edge, ink) +
          (fit === 'back' ? start(v, c.a, f) : '')
        )
      })
      .join('')
  }
  function lines(): Line[] {
    if (build)
      return [
        {
          head: null,
          rows: [
            [WHY.slide, w.steep, end.right ? MADE : '#8a3a08'],
            [WHY.plan, d.plan, '#3a2c3f'],
          ],
          ok: end.right,
          more: null,
        },
      ]
    return d.corners.map((c, i) => {
      const p = pieceAt(d, w, i)
      const ok = p === c.deg
      const mine = [WHY.piece, p, tintOf(d, w, i)[2]] as const
      return {
        head: d.corners.length > 1 ? cornerName(i) : null,
        rows: ok ? [[WHY.corner, c.deg, MADE] as const, mine] : [mine],
        ok,
        more: ok ? null : p < c.deg ? WHY.wider : WHY.narrower,
      }
    })
  }
  function draw(): void {
    const p = g.plan()
    const f = p.ground
    const claps = how === 'right' && ride.air >= 1
    const up = !claps
      ? 0
      : over !== Infinity && clock - over > WAVES
        ? 0.5
        : 0.35 + 0.65 * Math.abs(Math.sin(clock * 11))
    patch(groups.gull, watcher(f, Math.round(up * 8) / 8, claps))
    patch(
      groups.back,
      slices(f) +
        yard(
          f,
          d,
          cornersOf(d, w.steep),
          d.corners.map((c, i) => build || pieceAt(d, w, i) === c.deg),
        ) +
        pieces
          .map((q, i) =>
            q.down > 0 ? fitted({ slide: d, work: w, ground: f }, i, ease(q.down), q.bolts) : '',
          )
          .join(''),
    )
    patch(groups.ride, someone(f))
    // The reasons take the place of what is on the cart.
    if (why > 0) patch(groups.cart, '')
    patch(groups.front, reasons(f) + (why > 0 ? fade(why, whyArt(p.why, lines(), why)) : ''))
  }

  const steps: Step[] = []
  const add = (a: number, long: number, show: (t: number) => void, sound?: () => void): void => {
    steps.push({
      at: a,
      for: long,
      show: (t) => {
        show(t)
        draw()
      },
      ...(sound ? { sound } : {}),
    })
  }
  let t = 0.08
  pieces.forEach((q, i) => {
    add(
      t,
      0.3,
      (k) => {
        q.down = k
      },
      () => {
        shop.play('peg')
      },
    )
    add(
      t + 0.32,
      0.34,
      (k) => {
        q.bolts = k
      },
      () => {
        shop.play('cog')
      },
    )
    t += i + 1 < pieces.length ? 0.5 : 0.72
  })
  add(
    t,
    0.25,
    (k) => {
      ready = k
    },
    () => {
      shop.play('windup')
    },
  )
  t += 0.34
  const long = how === 'plows' ? 0.55 : how === 'stops' ? 1.1 : 1.05
  add(
    t,
    long,
    (k) => {
      ride.on = how === 'stops' ? 1 - (1 - k) * (1 - k) : k * (0.4 + 0.6 * k)
    },
    () => {
      shop.play('slide')
    },
  )
  t += long
  if (how === 'stops')
    add(
      t,
      0.01,
      () => undefined,
      () => {
        shop.play('squeak')
      },
    )
  else {
    const air = how === 'right' ? 0.42 : how === 'plows' ? 1 : 0.85
    add(
      t,
      air,
      (k) => {
        ride.air = k
      },
      () => {
        shop.play(how === 'right' ? 'hop' : how === 'plows' ? 'dig' : 'boing')
      },
    )
    t += air
    add(
      t,
      0.5,
      (k) => {
        ride.down = k
      },
      () => {
        shop.play(how === 'right' ? 'clap' : 'thump')
        if (how === 'right') shop.play('star')
      },
    )
  }
  t += 0.55
  add(
    t,
    0.45,
    (k) => {
      why = k
      if (k >= 1 && over === Infinity) over = clock
    },
    end.right
      ? () => {
          shop.play('ding')
        }
      : undefined,
  )
  return {
    steps,
    layout: draw,
    frame(dt) {
      clock += dt
      const going = over !== Infinity && clock - over < WAVES + 0.1 && !shop.calm
      if (going) draw()
      return going || over === Infinity
    },
  }
}
const mix = (a: Point, b: Point, k: number): Point => ({
  x: a.x + (b.x - a.x) * k,
  y: a.y + (b.y - a.y) * k,
})
const norm180 = (d: number): number => ((((d + 180) % 360) + 360) % 360) - 180
/** So far along some places: where that is, which way it goes there, and which way is up from it. */
function along(
  way: readonly Point[],
  all: readonly number[],
  far: number,
): { readonly p: Point; readonly dir: number; readonly up: Point } {
  let s = far
  let i = 0
  while (i < all.length - 1 && s > (all[i] ?? 0)) s -= all[i++] ?? 0
  const [a, b] = [way[i], way[i + 1]] as [Point, Point]
  const long = all[i] ?? 1
  const dir = dirOf(a, b)
  const p = mix(a, b, long > 0 ? Math.min(1, s / long) : 1)
  const r = ((dir + (Math.cos((dir * Math.PI) / 180) >= 0 ? 90 : -90)) * Math.PI) / 180
  return { p, dir, up: { x: Math.cos(r), y: -Math.sin(r) } }
}
/** The furrow they leave, from `x0` on to the heap in front of them at `x1`. */
const trail = (x0: number, x1: number, y: number, k: number): string => {
  const long = Math.max(0, x0 - x1)
  const bumps = Math.max(2, Math.round(long / (30 * k)))
  const w = long / bumps
  let top = ''
  for (let i = 0; i < bumps; i++)
    top += `q${n(-w / 2)} ${n((i === bumps - 1 ? -34 : -8 - (i % 2) * 5) * k)} ${n(-w)} 0`
  return path(`M${n(x0)} ${n(y)}${top}q${n(long / 2)} ${n(9 * k)} ${n(long)} 0Z`, {
    fill: '#f6dc9c',
    ink: '#a9782c',
    w: 3.2,
  })
}
