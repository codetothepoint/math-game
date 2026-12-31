import type { Step } from '../../town-games/stage.ts'
import type { Job, Verdict, Work } from './job.ts'
import type { Plan } from './plan.ts'
import type { Shop } from '../shop/kind.ts'
export interface Showing {
  begin(j: Job, w: Work, v: Verdict): readonly Step[]
  draw(p: Plan): void
  clear(): void
}
export const makeShow = (_shop: Shop, _g: SVGGElement): Showing => ({
  begin: () => [{ at: 0, for: 1 }],
  draw: () => undefined,
  clear: () => undefined,
})
