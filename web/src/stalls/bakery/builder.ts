// specs/stalls/w04-bakery.md BK-92 and specs/harness.md H-25: the Bakery's builder controls on its Stall screen. They act on
// the saved game's state. The star meter shows beside them (BK-86); the level only in the line confirming a control.
import { el } from '../../dom.ts'
import type { StallState } from '../registry.ts'
import { builderControls } from '../shared/builder.ts'
import { localDay } from '../shared/day.ts'
import { loadState } from '../shared/state.ts'
import { freshState, LEVELS, readState, serializeState, startAtLevel } from './logic/index.ts'
import type { BakeryState, Level, Stars } from './logic/index.ts'

const STARS: Readonly<Record<Stars, string>> = {
  0: 'No stars yet',
  1: 'One star of three',
  2: 'Two stars of three',
  3: 'Three stars',
}

export function bakeryBuilder(store: StallState, now: () => Date = () => new Date()): HTMLElement {
  const meter = el('span', { class: 'builder-stars', role: 'img', 'data-testid': 'builder-stars' })
  const show = (s: BakeryState): void => {
    meter.textContent = '★★★'.slice(0, s.stars) + '☆☆☆'.slice(s.stars)
    meter.setAttribute('aria-label', STARS[s.stars])
  }
  const keep = (s: BakeryState): void => {
    store.write(serializeState(s))
    show(s)
  }
  const kept = store.read()
  show((kept === null ? null : readState(kept)) ?? freshState())
  return builderControls({
    levels: LEVELS,
    rows: [el('div', { class: 'builder-row' }, el('span', {}, 'Star meter'), meter)],
    start(n) {
      const state = loadState(store, readState, freshState)
      keep(startAtLevel(state, n as Level, localDay(now())))
    },
    over() {
      keep(freshState())
      return 'Started over: level 1, no stars, a clean slate.'
    },
  })
}
