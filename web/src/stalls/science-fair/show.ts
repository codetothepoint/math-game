// The judging (specs/stalls/w04-science-fair.md §3): what the player measured goes to the ruler once more, then the letters are read,
// and then the picture of why comes.
import type { Step } from '../../town-games/stage.ts'
import { ease } from '../../town-games/stage.ts'
import type { Shop } from '../shop/kind.ts'
import { goat } from './goat.ts'
import { patch } from './pen.ts'
import { foot, rect, type Plan } from './plan.ts'
import type { Look, Pose } from './plants.ts'
import type { Fair } from './rounds.ts'
import { rulerSpot, type Scene, type Spot } from './scene.ts'
import { whyArt } from './why.ts'
import type { Verdict, Work } from './work.ts'

export interface Show {
  readonly steps: readonly Step[]
  readonly work: Work
  readonly spots: readonly Spot[]
  readonly string: number
  readonly poses: ReadonlyMap<number, Pose>
  readonly ticks: ReadonlySet<number>
  layout(): void
  /** Runs while it answers true. */
  frame(dt: number): boolean
}
interface Given {
  readonly fair: Fair
  readonly work: Work
  readonly verdict: Verdict
  readonly looks: readonly Look[]
  plan(): Plan
  readonly shop: Shop
  readonly scene: Scene
  readonly whyG: SVGGElement
  stand(i: number): Spot
  dirty(): void
}
/** How long a plant is at the ruler, in seconds. */
const EACH = 0.78
export function begin(g: Given): Show {
  const { fair, verdict: v, shop, scene } = g
  const steps: Step[] = []
  const poses = new Map<number, Pose>()
  const ticks = new Set<number>()
  const come = { why: 0, ribbon: 0, act: 0, math: 0 }
  let work: Work = { ...g.work, sum: null }
  let string = 0
  let spots = fair.heights.map((_, i) => g.stand(i))
  const last = { i: -1, k: 0 }
  const add = (at: number, long: number, show: (t: number) => void, sound?: () => void): void => {
    steps.push({ at, for: long, show, ...(sound ? { sound } : {}) })
  }
  const place = (): void => {
    spots = fair.heights.map((_, i) => {
      const from = g.stand(i)
      if (last.i !== i) return from
      const to = rulerSpot(g.plan())
      const e = ease(last.k)
      const mix = (a: number, b: number): number => a + (b - a) * e
      return { x: mix(from.x, to.x), y: mix(from.y, to.y), inch: mix(from.inch, to.inch) }
    })
    g.dirty()
  }
  let t = 0.1
  if (fair.level !== 5) {
    work = { ...work, tab: 'stand', at: null }
    for (let i = fair.given; i < fair.heights.length; i++) {
      const off = v.how === 'height' && v.i === i
      add(
        t,
        0.26,
        (k) => {
          last.i = i
          last.k = k
          string = 0
          work = { ...work, at: null }
          place()
        },
        () => {
          shop.play('stone')
        },
      )
      add(t + 0.26, 0.16, (k) => {
        work = { ...work, at: i }
        string = k
        g.dirty()
      })
      if (off) {
        // It bends down to look at the mark, and shakes its leaves.
        add(
          t + 0.5,
          1.15,
          (k) => {
            const down = Math.min(1, k * 4, (1 - k) * 4)
            poses.set(i, { mood: 'look', bend: down * 58, shake: down * Math.sin(k * 30) * 14 })
            if (k >= 1) poses.delete(i)
            g.dirty()
          },
          () => {
            shop.play('wobble')
          },
        )
        t += 1.8
        break
      }
      add(
        t + 0.48,
        0.01,
        () => {
          ticks.add(i)
          g.dirty()
        },
        () => {
          shop.play('ding')
        },
      )
      t += EACH
    }
    if (fair.plot !== 'none' && v.how !== 'height') {
      add(
        t,
        0.01,
        () => {
          work = { ...work, tab: 'plot' }
          g.dirty()
        },
        () => {
          shop.play('card')
        },
      )
      t += 0.35
      for (let i = 0; i < fair.heights.length; i++) {
        if (v.how === 'plot' && v.i === i) break
        add(
          t,
          0.01,
          () => {
            ticks.add(i)
            g.dirty()
          },
          () => {
            shop.play('tick')
          },
        )
        t += 0.13
      }
      t += 0.2
    }
  } else {
    // The goat swallows, and has the hiccups.
    add(
      t,
      0.5,
      (k) => {
        swallow = k
        drawGoat()
      },
      () => {
        shop.play('gulp')
      },
    )
    t += 0.5
  }
  let swallow = 0
  let hic = 0
  let goatNow = ''
  function drawGoat(): void {
    if (fair.level !== 5) return
    const p = g.plan()
    const r = p.goat
    const k = Math.min(r.w / 164, r.h / 146, 1.3)
    const x = r.x + (r.w > 200 ? 76 * k : r.w / 2 - 16 * k)
    const gone = swallow >= 1
    const y = foot(r) - 2 - hic * 9
    const svg = goat(Math.round(swallow * 24) * 0.6, { cover: !gone, glad: gone })
    if (svg !== goatNow) scene.goat.innerHTML = `<g>${(goatNow = svg)}</g>`
    scene.goat.firstElementChild?.setAttribute(
      'transform',
      `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(3)})`,
    )
  }
  const draw = (): void => {
    const p = g.plan()
    const { after, scene: s, prizes } = p.frame
    // At level 5 the goat keeps its place, over the picture in an upright window.
    const top = fair.level === 5 && p.set === 'tall' ? foot(prizes) + 6 : after.y
    const r =
      p.set === 'square' && fair.level === 5 ? s : rect(after.x, top, after.w, foot(after) - top)
    g.whyG.style.opacity = come.why.toFixed(2)
    patch(
      g.whyG,
      whyArt({ ...g, work: g.work, r, ribbon: come.ribbon, act: come.act, math: come.math }),
    )
    scene.fade(1 - come.why)
  }
  const good = v.how === 'right'
  add(t, 0.35, (k) => {
    come.why = k
    draw()
  })
  t += 0.4
  const then = (what: 'ribbon' | 'act' | 'math', long: number, sound?: () => void): void => {
    add(
      t,
      long,
      (k) => {
        // Thirty pictures a second are enough for a phone, and for the eye.
        const step = Math.round(k * long * 30) / (long * 30)
        const next = k >= 1 ? 1 : step
        if (next === come[what] && k > 0) return
        come[what] = next
        draw()
      },
      sound,
    )
  }
  if (good) {
    then('math', 0.7)
    t += 0.7
    then('ribbon', 0.35, () => {
      shop.play('bell')
    })
    t += 0.4
    then('act', 1.7, () => {
      shop.play(fair.level === 5 ? 'hiccup' : 'patter')
      shop.play('star')
    })
  } else {
    come.ribbon = 1
    then('act', 1.3, () => {
      shop.play(v.how === 'ribbon' ? 'peck' : fair.level === 5 ? 'hiccup' : 'wobble')
    })
    t += 0.5
    then('math', 0.9)
  }
  if (fair.level === 5)
    add(t, 1.2, (k) => {
      hic = k >= 1 ? 0 : Math.max(0, Math.sin(k * Math.PI * 6)) * (1 - k)
      drawGoat()
    })
  return {
    steps,
    get work() {
      return work
    },
    get spots() {
      return spots
    },
    get string() {
      return string
    },
    poses,
    ticks,
    layout() {
      place()
      if (come.why > 0) draw()
      if (swallow > 0) drawGoat()
    },
    frame: () => false,
  }
}
