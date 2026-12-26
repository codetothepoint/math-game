// specs/harness.md H-25: Warehouse Floor's builder controls on its Stall screen, on the saved game's own state.
import type { StallState } from '../registry.ts'
import { builderControls } from '../shared/builder.ts'
import { localDay } from '../shared/day.ts'
import { loadState } from '../shared/state.ts'
import {
  freshState,
  LEVELS,
  readState,
  serializeState,
  startAtLevel,
  type Level,
} from './logic/index.ts'

export function warehouseBuilder(
  store: StallState,
  now: () => Date = () => new Date(),
): HTMLElement {
  return builderControls({
    levels: LEVELS,
    start(n) {
      const state = loadState(store, readState, freshState)
      store.write(serializeState(startAtLevel(state, n as Level, localDay(now()))))
    },
    over() {
      store.write(serializeState(freshState()))
      return 'Started over: level 1, from the first floor.'
    },
  })
}
