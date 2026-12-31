import type { Step } from '../../town-games/stage.ts'
import type { Shop } from '../shop/kind.ts'
import type { Plan } from './plan.ts'
import type { End, Pen, Work } from './rounds.ts'
export interface Showing { readonly steps: readonly Step[]; draw(): void }
export interface Given {
  readonly shop: Shop
  readonly layer: SVGGElement
  readonly near: SVGGElement
  readonly pen: Pen
  readonly work: Work
  readonly end: End
  readonly plan: () => Plan
  changed(): void
}
export const makeShow = (_: Given): Showing => ({ steps: [{ at: 0.1 }], draw() {} })
