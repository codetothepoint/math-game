// The Bakery as the game opens it (specs/game-flow.md GF-28, specs/stalls/w04-bakery.md BK-01, BK-90, BK-91).
import type { StallGame, StallHost } from '../types.ts'
import { localDay } from '../shared/day.ts'
import { loadState } from '../shared/state.ts'
import { freshState, readState, serializeState } from './logic/index.ts'
import { makeBakery } from './view/bakery.js'

export function open(box: HTMLElement, host: StallHost): StallGame {
  return makeBakery(box, {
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
