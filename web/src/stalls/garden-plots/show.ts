import type { Shop } from '../shop/kind.ts'
import type { Step } from '../../town-games/stage.ts'
import type { Plan } from './plan.ts'
import type { End, Garden, Work } from './rounds.ts'
export interface Showing {
  readonly steps: readonly Step[]
  draw(): void
}
export interface Given {
  shop: Shop
  layer: SVGGElement
  garden: Garden
  work: Work
  end: End
  seed: number
  plan(): Plan
  changed(): void
}
export const makeShow = (_: Given): Showing => ({ steps: [{ at: 1 }], draw: () => undefined })
