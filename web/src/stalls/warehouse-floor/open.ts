// Warehouse Floor as the game opens it (specs/game-flow.md GF-28, specs/stalls/w04-warehouse-floor.md WF-50).
import { localDay } from '../shared/day.ts'
import { loadState } from '../shared/state.ts'
import type { StallGame, StallHost } from '../types.ts'
import { freshState, readState, serializeState } from './logic/index.ts'
import { makeWarehouse } from './view/warehouse.js'

export function open(box: HTMLElement, host: StallHost): StallGame {
  return makeWarehouse(box, {
    state: loadState(host, readState, freshState),
    calm: host.calm,
    random: Math.random,
    day: () => localDay(new Date()),
    save: (s) => {
      host.write(serializeState(s))
    },
    play: (effect, step) => {
      host.play(effect, step)
    },
    topBar: (bar) => {
      host.topBar(bar)
    },
    ...(host.tools ? { tools: host.tools } : {}),
  })
}
