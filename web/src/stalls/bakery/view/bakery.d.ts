import type { TopBar } from '../../types.ts'
import type { Effect } from '../../../sound/clips.ts'
import type { BakeryState, BatchEnd, Round, Written } from '../logic/index.ts'

export interface Bakery {
  back(): boolean
  front(): void
  rest(): void
  covered(): boolean
  stop(): void
  /** For tests. */
  readonly probe: {
    readonly at: {
      readonly M: Readonly<Record<string, unknown>>
      readonly L: Readonly<Record<string, unknown>>
      readonly phase: 'build' | 'bake' | 'why'
      readonly round: Round
      readonly state: BakeryState
      readonly end: BatchEnd | null
      readonly written: Written
    }
  }
}
export function makeBakery(
  host: HTMLElement,
  env: {
    readonly state: BakeryState
    readonly calm: boolean
    readonly random: () => number
    /** The device's calendar day, "YYYY-MM-DD". */
    day(): string
    save(state: BakeryState): void
    play(effect: Effect, step?: number): void
    /** A submitted round's result has played out, and the player can go on. */
    shown(): void
    topBar(bar: TopBar): void
  },
): Bakery
