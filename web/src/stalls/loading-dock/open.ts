// Loading Dock as the game opens it (specs/game-flow.md GF-28, specs/stalls/w04-loading-dock.md LD-50).
import { localDay } from '../shared/day.ts'
import { loadState, tellDoneWell, tellHowItGoes } from '../shared/state.ts'
import type { StallGame, StallHost } from '../types.ts'
import { freshState, readState, serializeState } from './logic/index.ts'
import { makeDock } from './view/dock.js'

export function open(box: HTMLElement, host: StallHost): StallGame {
  const state = loadState(host, readState, freshState)
  tellDoneWell(host, state)
  return makeDock(box, {
    state,
    calm: host.calm,
    random: Math.random,
    day: () => localDay(new Date()),
    save: (s) => {
      tellHowItGoes(host, s)
      host.write(serializeState(s))
    },
    play: (effect, step) => {
      host.play(effect, step)
    },
    shown: () => {
      host.shown?.()
    },
    topBar: (bar) => {
      host.topBar(bar)
    },
    ...(host.tools ? { tools: host.tools } : {}),
  })
}
