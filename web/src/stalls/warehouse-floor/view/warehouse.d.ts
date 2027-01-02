import type { Effect } from '../../../sound/clips.ts'
import type { StallGame, TopBar } from '../../types.ts'
import type { FloorState } from '../logic/index.ts'

export function makeWarehouse(
  host: HTMLElement,
  env: {
    readonly state: FloorState
    readonly calm: boolean
    readonly random: () => number
    /** The device's calendar day, "YYYY-MM-DD". */
    day(): string
    save(state: FloorState): void
    play(effect: Effect, step?: number): void
    /** A submitted round's result has played out, and the player can go on. */
    shown(): void
    topBar(bar: TopBar): void
  },
): StallGame
