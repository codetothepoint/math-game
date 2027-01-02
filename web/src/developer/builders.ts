// H-25: the builder controls on each built stall's Stall screen, labelled "Builder".
import { bakeryBuilder } from '../stalls/bakery/builder.ts'
import { dockBuilder } from '../stalls/loading-dock/builder.ts'
import { shopBuilder } from '../stalls/shop/builder.ts'
import type { StallState } from '../stalls/types.ts'
import { warehouseBuilder } from '../stalls/warehouse-floor/builder.ts'

/** The stalls that were built before the shops' common frame have controls of their own. */
const OWN: Readonly<Record<string, (state: StallState) => Node>> = {
  bakery: bakeryBuilder,
  'warehouse-floor': warehouseBuilder,
  'loading-dock': dockBuilder,
}
export const builderFor = (stall: string): ((state: StallState) => Node) =>
  OWN[stall] ?? shopBuilder
