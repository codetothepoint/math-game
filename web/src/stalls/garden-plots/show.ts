// What a result shows at Garden Plots (specs/stalls/w04-garden-plots.md §3), as steps in time and a drawing for where they are. The
// beds of levels 1 to 3 and 5 are in show-beds.ts, the planter's rows in show-rows.ts.
import type { Step } from '../../town-games/stage.ts'
import type { Shop } from '../shop/kind.ts'
import type { Plan } from './plan.ts'
import type { End, Garden, Work } from './rounds.ts'
import type { Sprite } from './scene.ts'
import { showBeds } from './show-beds.ts'
import { showRows } from './show-rows.ts'

export interface Showing {
  readonly steps: readonly Step[]
  draw(): void
}
export interface Given {
  readonly shop: Shop
  readonly layer: SVGGElement
  readonly garden: Garden
  readonly work: Work
  readonly end: End
  readonly seed: number
  readonly plan: () => Plan
  /** Something has moved: it is drawn in the next frame. */
  changed(): void
}

type Sound = readonly [effect: Parameters<Shop['play']>[0], step?: number]
/** The steps of a result, one after another. */
export interface Score {
  readonly steps: Step[]
  /** From `at` on, for so long, `set` goes from 0 to 1. */
  step(at: number, lasts: number, set: (t: number) => void, ...sounds: readonly Sound[]): void
  sound(at: number, ...sounds: readonly Sound[]): void
}
export function score({ shop, changed }: Given): Score {
  const steps: Step[] = []
  const play = (all: readonly Sound[]) => (): void => {
    for (const [effect, step] of all) shop.play(effect, step)
  }
  return {
    steps,
    step(at, lasts, set, ...sounds) {
      steps.push({
        at,
        for: lasts,
        show: (t) => {
          set(t)
          changed()
        },
        sound: play(sounds),
      })
    },
    sound(at, ...sounds) {
      steps.push({ at, sound: play(sounds) })
    },
  }
}
/** Layers that are only drawn again when what they are made from is different. */
export function layers({ shop, layer }: Given, n: number) {
  layer.replaceChildren()
  const made = new Map<number, string>()
  const all = Array.from({ length: n }, () => shop.stage.group(layer))
  return {
    all,
    put(i: number, from: readonly unknown[], svg: () => string, opacity = 1): void {
      const g = all[i]
      if (!g) return
      const seen = opacity.toFixed(2)
      if (g.getAttribute('opacity') !== seen) g.setAttribute('opacity', seen)
      const key = opacity <= 0 ? '' : `${from.join()}|`
      if (made.get(i) === key) return
      made.set(i, key)
      g.innerHTML = key ? svg() : ''
    },
  }
}

/** Many things that move in one layer. Each keeps its own group, so that a frame only says where it is. */
export function troupe({ shop }: Given, layer: SVGGElement | undefined) {
  const here = new Map<string, { g: SVGGElement; look: string }>()
  return (all: readonly Sprite[]): void => {
    const now = new Set(all.map((o) => o.id))
    for (const [id, { g }] of here)
      if (!now.has(id)) {
        g.remove()
        here.delete(id)
      }
    for (const { id, look, svg, at } of all) {
      let it = here.get(id)
      if (!it) here.set(id, (it = { g: shop.stage.group(layer), look: '' }))
      if (it.look !== look) {
        it.look = look
        it.g.innerHTML = svg()
      }
      if (it.g.getAttribute('transform') !== at) it.g.setAttribute('transform', at)
    }
  }
}

export const makeShow = (given: Given): Showing =>
  given.garden.job === 'planter' ? showRows(given) : showBeds(given)
