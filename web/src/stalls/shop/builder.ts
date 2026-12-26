// A stall's builder controls on its Stall screen (specs/stalls/w04-bakery.md BK-92, specs/harness.md H-25,
// specs/stalls/w04-octus-shops.md SH-14), labelled "Builder", never inside the game: start at a level the build has (BK-28),
// and start over, after a second tap. They act on the saved game's state. The star meter shows beside them (BK-86); the level
// only in the line confirming a control.
import { el } from '../../dom.ts'
import type { StallState } from '../registry.ts'
import { builderControls } from '../shared/builder.ts'
import { localDay } from '../shared/day.ts'
import { loadState } from '../shared/state.ts'
import { LEVELS, type Stars } from './climb.ts'
import { freshShop, readShop, startAtLevel, writeShop } from './state.ts'

const STARS: Readonly<Record<Stars, string>> = {
  0: 'No stars yet',
  1: 'One star of three',
  2: 'Two stars of three',
  3: 'Three stars',
}

/** What the controls need to know of a stall's state. */
export interface Kept<S extends { readonly stars: Stars }, L extends number> {
  readonly levels: readonly L[]
  fresh(): S
  read(text: string): S | null
  write(state: S): string
  startAt(state: S, level: L, day: string): S
}

export function builder<S extends { readonly stars: Stars }, L extends number>(
  store: StallState,
  kept: Kept<S, L>,
  now: () => Date = () => new Date(),
): HTMLElement {
  const meter = el('span', { class: 'builder-stars', role: 'img', 'data-testid': 'builder-stars' })
  const show = (s: S): void => {
    meter.textContent = '★★★'.slice(0, s.stars) + '☆☆☆'.slice(s.stars)
    meter.setAttribute('aria-label', STARS[s.stars])
  }
  const keep = (s: S): void => {
    store.write(kept.write(s))
    show(s)
  }
  const text = store.read()
  show((text === null ? null : kept.read(text)) ?? kept.fresh())
  return builderControls({
    levels: kept.levels,
    rows: [el('div', { class: 'builder-row' }, el('span', {}, 'Star meter'), meter)],
    start(n) {
      const state = loadState(
        store,
        (t) => kept.read(t),
        () => kept.fresh(),
      )
      keep(kept.startAt(state, n as L, localDay(now())))
    },
    over() {
      keep(kept.fresh())
      return 'Started over: level 1, no stars, a clean slate.'
    },
  })
}

/** The seven shops' own (SH-14). */
export const shopBuilder = (store: StallState): HTMLElement =>
  builder(store, {
    levels: LEVELS,
    fresh: freshShop,
    read: (text) => readShop(text, null),
    write: writeShop,
    startAt: startAtLevel,
  })
