// A stall's builder controls on its Stall screen (specs/stalls/w04-bakery.md BK-92, specs/harness.md H-25,
// specs/stalls/w04-octus-shops.md SH-14), labelled "Builder", never inside the game: start at a level the build has (BK-28),
// and start over, after a second tap. They act on the saved game's state. The star meter shows beside them (BK-86); the level
// only in the line confirming a control.
import { el } from '../../dom.ts'
import { localDay } from '../bakery/day.ts'
import type { StallState } from '../registry.ts'
import { LEVELS, type Stars } from './climb.ts'
import { freshShop, readShop, startAtLevel, writeShop } from './state.ts'

/** How long the start-over button waits for its second tap (ms). */
export const CONFIRM_MS = 4000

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
  const load = (): S => {
    const text = store.read()
    const state = text === null ? null : kept.read(text)
    if (text !== null && state === null) store.setAside(text)
    return state ?? kept.fresh()
  }
  const meter = el('span', { class: 'builder-stars', role: 'img', 'data-testid': 'builder-stars' })
  const status = el('p', {
    class: 'builder-status',
    'aria-live': 'polite',
    'data-testid': 'builder-status',
  })
  const show = (s: S, note = ''): void => {
    meter.textContent = '★★★'.slice(0, s.stars) + '☆☆☆'.slice(s.stars)
    meter.setAttribute('aria-label', STARS[s.stars])
    status.textContent = note
  }

  const levels = kept.levels.map((n) => {
    const b = el(
      'button',
      { type: 'button', 'data-testid': `builder-level-${String(n)}` },
      String(n),
    )
    b.addEventListener('click', () => {
      const s = kept.startAt(load(), n, localDay(now()))
      store.write(kept.write(s))
      show(s, `Play starts at challenge level ${String(n)}.`)
    })
    return b
  })

  const label = 'Start over'
  const over = el('button', { type: 'button', 'data-testid': 'builder-start-over' }, label)
  let armed: ReturnType<typeof setTimeout> | undefined
  const disarm = (): void => {
    clearTimeout(armed)
    armed = undefined
    over.textContent = label
    over.classList.remove('armed')
  }
  over.addEventListener('click', () => {
    if (armed === undefined) {
      over.textContent = 'Tap again to start over'
      over.classList.add('armed')
      armed = setTimeout(disarm, CONFIRM_MS)
      return
    }
    disarm()
    const s = kept.fresh()
    store.write(kept.write(s))
    show(s, 'Started over: level 1, no stars, a clean slate.')
  })

  const text = store.read()
  show((text === null ? null : kept.read(text)) ?? kept.fresh())
  return el(
    'section',
    { class: 'builder', 'aria-label': 'Builder', 'data-testid': 'builder' },
    el('h2', {}, 'Builder'),
    el('div', { class: 'builder-row' }, el('span', {}, 'Star meter'), meter),
    status,
    el('div', { class: 'builder-row' }, el('span', {}, 'Start at level'), ...levels),
    el('div', { class: 'builder-row' }, over),
  )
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
