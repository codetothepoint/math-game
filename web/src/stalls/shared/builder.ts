// The builder controls a stall puts on its Stall screen (specs/harness.md H-25), labelled "Builder", never inside the game:
// start at a level the build has, and start over, after a second tap.
import { el } from '../../dom.ts'

/** How long the start-over button waits for its second tap (ms). */
export const CONFIRM_MS = 4000

export function builderControls(on: {
  readonly levels: readonly number[]
  /** Rows of the stall's own, above the controls. */
  readonly rows?: readonly Node[]
  start(level: number): void
  /** Starts over, and says what that did. */
  over(): string
}): HTMLElement {
  const status = el('p', {
    class: 'builder-status',
    'aria-live': 'polite',
    'data-testid': 'builder-status',
  })
  const levels = on.levels.map((n) => {
    const b = el(
      'button',
      { type: 'button', 'data-testid': `builder-level-${String(n)}` },
      String(n),
    )
    b.addEventListener('click', () => {
      on.start(n)
      status.textContent = `Play starts at challenge level ${String(n)}.`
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
    status.textContent = on.over()
  })
  return el(
    'section',
    { class: 'builder', 'aria-label': 'Builder', 'data-testid': 'builder' },
    el('h2', {}, 'Builder'),
    ...(on.rows ?? []),
    status,
    el('div', { class: 'builder-row' }, el('span', {}, 'Start at level'), ...levels),
    el('div', { class: 'builder-row' }, over),
  )
}
