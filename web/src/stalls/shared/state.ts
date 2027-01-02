// Reading back what a stall stored (specs/stalls/w04-bakery.md BK-91), for the stall itself and for its builder controls, and
// what the game is told of how it goes.
import type { StallState } from '../registry.ts'
import type { StallHost } from '../types.ts'
import { IN_A_ROW } from './ladder.ts'

/** The stored state, or a fresh one; text this build can't read is kept aside first (BK-91). */
export function loadState<S>(
  store: Pick<StallState, 'read' | 'setAside'>,
  read: (text: string) => S | null,
  fresh: () => S,
): S {
  const text = store.read()
  const state = text === null ? null : read(text)
  if (text !== null && state === null) store.setAside(text)
  return state ?? fresh()
}

/** TS-68: this many misses in a row at the first level, below which there is nothing easier to fall to, bring the keeper's offer. */
const struggles = ({ level, fall }: { readonly level: number; readonly fall: number }): boolean =>
  level === 1 && fall >= IN_A_ROW

/** TS-14: every stall built so far has the same threshold, its second star (BK-83). Said on opening and before every save. */
export function tellDoneWell(
  host: Pick<StallHost, 'doneWell'>,
  { stars }: { readonly stars: number },
): void {
  if (stars >= 2) host.doneWell?.()
}
/** Before every save: how the player does here (TS-14, TS-68). */
export function tellHowItGoes(
  host: Pick<StallHost, 'doneWell' | 'struggles'>,
  state: { readonly stars: number; readonly level: number; readonly fall: number },
): void {
  tellDoneWell(host, state)
  host.struggles?.(struggles(state))
}
