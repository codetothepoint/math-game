import type { Effect } from '../../../sound/clips.ts'
import type { StallGame, TopBar } from '../../types.ts'
import type { DockState } from '../logic/index.ts'

export function makeDock(
  host: HTMLElement,
  env: {
    readonly state: DockState
    readonly calm: boolean
    readonly random: () => number
    /** The device's calendar day, "YYYY-MM-DD". */
    day(): string
    save(state: DockState): void
    play(effect: Effect, step?: number): void
    topBar(bar: TopBar): void
  },
): StallGame
