// What comes of it when the roads are opened (specs/stalls/w04-road-crew.md §3): the beaver rolls the planned ones, everybody tries them, and then
// it is shown why each rule is kept.
import type { Effect } from '../../sound/clips.ts'
import { ease, type Step } from '../../town-games/stage.ts'
import type { Shop } from '../shop/kind.ts'
import { roller } from './crew.ts'
import { slices } from './corners.ts'
import { makeCrowd, type Standee } from './crowd.ts'
import { FOLKS, snail } from './folk.ts'
import { course, FIELD, unit } from './land.ts'
import { apart, mix, see, type Spot } from './pen.ts'
import { frameOf, ground, houses, pal, roadsOf, rules, signs, type Scene } from './scene.ts'
import { why, type Why } from './why.ts'

export interface Showing {
  readonly steps: readonly Step[]
  draw(): void
  /** Whether anything goes on moving by itself, and whether it has to be drawn now. */
  moving(t: number): 'now' | 'later' | 'no'
}
interface Given {
  readonly shop: Shop
  readonly layer: SVGGElement
  readonly scene: () => Scene
  changed(): void
}
/** What only turns or steps is drawn in so many steps. */
const inSteps = (v: number, by: number): number => Math.round(v / by) * by
/** How long one road takes the roller, and the traffic all of them, in seconds. */
const ROLL = 0.62
const DRIVE = 2.7
/** For so long the snail goes on, until it falls asleep. */
const CREEP = 9

/** So far along a way of several stretches, from 0 to 1, and how it goes there. */
function onWay(way: readonly Spot[], far: number): { readonly at: Spot; readonly u: Spot } {
  let left = far
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1], way[i]]
    if (!a || !b) break
    const long = apart(a, b)
    if (left <= long || i === way.length - 1)
      return { at: mix(a, b, long ? left / long : 0), u: unit(a, b) }
    left -= long
  }
  return { at: way[0] ?? { x: 0, y: 0 }, u: { x: 1, y: 0 } }
}
const longOf = (way: readonly Spot[]): number =>
  way.reduce((sum, b, i) => {
    const a = way[i - 1]
    return a ? sum + apart(a, b) : sum
  }, 0)

export function makeShow({ shop, layer, scene, changed }: Given): Showing {
  const { stage } = shop
  layer.replaceChildren()
  /** From the ground up. Each is only drawn again when it is different. */
  const layers = ['ground', 'roads', 'signs', 'folk', 'why', 'card', 'pal'] as const
  const drawn = new Map(layers.map((name) => [name, { g: stage.group(layer), svg: '' }]))
  const put = (name: (typeof layers)[number], svg: string): void => {
    const it = drawn.get(name)
    if (!it || it.svg === svg) return
    it.svg = svg
    it.g.innerHTML = svg
  }
  const folkG = drawn.get('folk')?.g ?? layer
  // They come and go at the field's edge.
  folkG.setAttribute('clip-path', FIELD)
  const crowd = makeCrowd(stage, folkG)
  const first = scene()
  const planned = first.roads.map((_, i) => i).filter((i) => !first.roads[i]?.built)
  const state = { rolled: 0, drive: 0, why: 0 }
  let began: number | null = null
  let clock = 0
  let beaten = -1
  const shift = first.seed
  const folk = first.roads.map((_, i) => FOLKS[(i * 5 + shift) % FOLKS.length] ?? FOLKS[0])

  const steps: Step[] = []
  const step = (
    from: number,
    lasts: number,
    set: (t: number) => void,
    ...sounds: Effect[]
  ): void => {
    steps.push({
      at: from,
      for: lasts,
      show: (t) => {
        set(t)
        changed()
      },
      sound: () => {
        for (const s of sounds) shop.play(s)
      },
    })
  }
  let now = 0.15
  planned.forEach((_, i) => {
    step(
      now,
      ROLL,
      (t) => {
        state.rolled = Math.max(state.rolled, i + t)
      },
      i === 0 ? 'windup' : 'thump',
    )
    now += ROLL
  })
  step(now - 0.05, 0.2, () => undefined, 'bell')
  step(now + 0.1, DRIVE, (t) => {
    state.drive = t
  })
  folk.forEach((who, i) => {
    step(now + 0.3 + i * 0.42, 0.1, () => undefined, who.sound)
  })
  now += DRIVE + 0.1
  step(
    now,
    0.5,
    (t) => {
      state.why = t
      if (t >= 1) began = null
    },
    'star',
  )

  let reasons: { readonly of: string; readonly it: Why } | null = null
  const why1 = (s: Scene): Why => {
    const of = Object.values(s.plan.field).join()
    if (reasons?.of !== of) reasons = { of, it: why(s) }
    return reasons.it
  }
  /** The way that somebody goes: along a road, or over the bridge from one road to the other. */
  function wayOf(s: Scene, i: number): readonly Spot[] {
    const [r, two] = [s.roads[i], s.seen[i]]
    if (!r || !two) return []
    const { field } = s.plan
    const [a, b] = course(r, two[0], two[1], field)
    if (r.sort !== 'bridge') return r.sort !== 'ray' && a.x > b.x + 1 ? [b, a] : [a, b]
    // Onto it from the nearer end of one road, and off it along the other.
    const ends = [0, 1].map((k) => {
      const [q, z] = [s.roads[k], s.seen[k]]
      return q && z ? course(q, z[0], z[1], field) : ([a, b] as const)
    })
    const nearer = (p: Spot): readonly [Spot, Spot] => {
      const on = ends.reduce((m, e) => (off(e, p) < off(m, p) ? e : m))
      return apart(on[0], p) < apart(on[1], p) ? on : [on[1], on[0]]
    }
    return [nearer(a)[0], a, b, nearer(b)[0]]
  }
  const off = ([a, b]: readonly [Spot, Spot], c: Spot): number => {
    const u = unit(a, b)
    return Math.abs((c.x - a.x) * -u.y + (c.y - a.y) * u.x)
  }

  let under = ''
  function draw(): void {
    const s = scene()
    const { s: k, field } = s.plan
    const key = [s.job.id, ...Object.values(field)].join()
    if (under !== key) {
      under = key
      put('ground', ground(s))
    }
    const done = (i: number): number => {
      const n = planned.indexOf(i)
      return n < 0 ? 1 : inSteps(Math.max(0, Math.min(1, state.rolled - n)), 1 / 20)
    }
    const all: Standee[] = []
    const near: Spot[] = []
    const upright = (id: string, c: Spot, u: Spot, svg: string, size: number): Standee => ({
      id,
      x: c.x,
      y: c.y + 7 * k,
      k: size * k,
      flip: u.x < -0.02,
      svg,
    })
    // The roller is on the road that is being built.
    const nth = Math.min(planned.length - 1, Math.floor(state.rolled))
    const here = planned[nth]
    if (state.rolled < planned.length && here !== undefined) {
      const t = state.rolled - nth
      const [r, two] = [s.roads[here], s.seen[here]]
      if (r && two) {
        const [a, b] = course(r, two[0], two[1], field)
        all.push(
          upright(
            'roller',
            mix(a, b, t),
            unit(a, b),
            roller(inSteps(t * 900, 40), inSteps(clock * 2, 0.25)),
            1.05,
          ),
        )
      }
    }
    if (state.drive > 0 && state.drive < 1)
      folk.forEach((who, i) => {
        const way = wayOf(s, i)
        if (way.length < 2) return
        const ray = s.roads[i]?.sort === 'ray'
        const late = (i % 3) * 0.07
        const t = Math.max(0, Math.min(1, (state.drive - late) / (1 - late)))
        const far =
          t * (longOf(way) + who.tail * k * 1.15 + (ray ? 0 : 30 * k)) - (ray ? 0 : 30 * k)
        if (t <= 0) return
        const { at: c, u } = onWay(way, far)
        near.push(c)
        // Those who start at the pond come up out of it.
        const size = ray ? Math.min(1, 0.3 + far / (60 * k)) : 1
        all.push(
          upright(
            `road ${String(i)}`,
            c,
            u,
            who.draw(inSteps((far / k / 64) % 1, 1 / 8)),
            1.12 * size,
          ),
        )
      })
    const last = why1(s)
    if (last.snail && state.drive > 0) {
      const c = last.snail
      const t = ease(Math.min(1, state.drive * 1.05))
      const on = began === null ? 0 : Math.min(1, (clock - began) / CREEP)
      const sleeps = state.why >= 1 && (shop.calm || on >= 1)
      const p = mix(c.from, c, t)
      const creep = (c.left ? -1 : 1) * on * 9 * k
      all.push(
        upright(
          'snail',
          { x: p.x + creep, y: p.y },
          { x: c.left ? -1 : 1, y: 0 },
          snail(shop.calm || sleeps ? 0 : inSteps((clock * 0.7) % 1, 1 / 12), sleeps),
          1.02,
        ),
      )
    }
    const joy = (i: number): number => {
      const h = s.job.homes[i]
      if (!h) return 0
      const c = s.plan.at(h)
      const pass = Math.max(0, ...near.map((q) => 1 - apart(q, c) / (58 * k)))
      return pass > 0 ? Math.abs(Math.sin(clock * 11 + i)) * Math.min(1, pass * 1.6) : 0
    }
    const kept: Scene = {
      ...s,
      signs: s.signs.filter((q) => q.what === 'river' || q.text === 'Pond'),
    }
    put('roads', slices(s) + roadsOf(s, done))
    put('signs', signs(kept))
    crowd([...houses(s, shop.calm ? 0.4 : clock, joy), ...all])
    put('why', see(state.why, last.svg) + frameOf(s))
    const up = shop.calm || state.why >= 1 ? 0 : Math.abs(Math.sin(clock * 5)) * 6
    put('card', rules(s))
    put('pal', pal(s, 'glad', false, up))
  }
  return {
    steps,
    draw,
    moving(t) {
      const beat = Math.floor(t * 12)
      const next = beat !== beaten
      beaten = beat
      clock = t
      if (state.why < 1) return 'now'
      began ??= t
      // In the end the snail and the smoke are slow.
      return shop.calm ? 'no' : next ? 'now' : 'later'
    },
  }
}
