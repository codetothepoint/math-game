// The Bakery's builder controls on its Stall screen (specs/stalls/w04-bakery.md BK-92): the ones every stall has, on its state.
import type { StallState } from '../registry.ts'
import { builder } from '../shop/builder.ts'
import { freshState, LEVELS, readState, serializeState, startAtLevel } from './logic/index.ts'

export const bakeryBuilder = (store: StallState, now?: () => Date): HTMLElement =>
  builder(
    store,
    {
      levels: LEVELS,
      fresh: freshState,
      read: readState,
      write: serializeState,
      startAt: startAtLevel,
    },
    now,
  )
