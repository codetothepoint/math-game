// specs/stalls/w04-bakery.md BK-92 and specs/harness.md H-25: the Bakery's builder controls on its
// Stall screen, labelled "Builder", never inside the game: start at a chosen challenge level, and
// start over (clears the stall's state, after a second tap to confirm). The star meter shows
// beside them; the challenge level shows only in the line confirming a control just used, never
// by default (D §6: level names are internal).
import { el } from '../../dom.ts'
import {
  BUILDER,
  builderLevelLine,
  STAR_WORDS,
  startAtLevel,
  type BakeryState,
} from './logic/index.ts'
import { createStore, localDay, type Store } from './store.ts'

/** How long the start-over button waits for its second tap (ms). */
export const CONFIRM_MS = 4000

export interface BuilderDeps {
  readonly store: Store
  readonly now: () => Date
}

function stars(n: number): string {
  return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n)
}

export function bakeryBuilder(
  deps: BuilderDeps = { store: createStore(), now: () => new Date() },
): HTMLElement {
  const { store } = deps
  const meter = el('span', { class: 'builder-stars', role: 'img', 'data-testid': 'builder-stars' })
  const status = el('p', {
    class: 'builder-status',
    'aria-live': 'polite',
    'data-testid': 'builder-status',
  })
  const show = (s: BakeryState, note?: string): void => {
    meter.textContent = stars(s.stars)
    meter.setAttribute('aria-label', STAR_WORDS[s.stars] ?? '')
    status.textContent = note ?? ''
  }

  const levels = [1, 2, 3, 4, 5].map((n) => {
    const b = el(
      'button',
      { type: 'button', 'data-testid': `builder-level-${String(n)}` },
      String(n),
    )
    b.addEventListener('click', () => {
      const s = startAtLevel(store.loadState(), n, localDay(deps.now()))
      store.saveState(s)
      show(s, builderLevelLine(n))
    })
    return b
  })

  const overLabel = BUILDER.startOver
  const over = el('button', { type: 'button', 'data-testid': 'builder-start-over' }, overLabel)
  let armed: ReturnType<typeof setTimeout> | undefined
  const disarm = (): void => {
    if (armed !== undefined) clearTimeout(armed)
    armed = undefined
    over.textContent = overLabel
    over.classList.remove('armed')
  }
  over.addEventListener('click', () => {
    if (armed === undefined) {
      over.textContent = BUILDER.confirmStartOver
      over.classList.add('armed')
      armed = setTimeout(disarm, CONFIRM_MS)
      return
    }
    disarm()
    store.clearState()
    show(store.loadState(), BUILDER.startedOver)
  })

  show(store.loadState())
  return el(
    'section',
    { class: 'builder', 'aria-label': BUILDER.heading, 'data-testid': 'builder' },
    el('h2', {}, BUILDER.heading),
    el('div', { class: 'builder-row' }, el('span', {}, BUILDER.starMeter), meter),
    status,
    el('div', { class: 'builder-row' }, el('span', {}, BUILDER.startAtLevel), ...levels),
    el('div', { class: 'builder-row' }, over),
  )
}
