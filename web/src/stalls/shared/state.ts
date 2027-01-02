// Reading back what a stall stored (specs/stalls/w04-bakery.md BK-91), for the stall itself and for its builder controls, and
// what its stars say to the game.
import type { StallState } from '../registry.ts'
import type { StallHost } from '../types.ts'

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

/** TS-14: every stall built so far has the same threshold, its second star (BK-83). Said on opening and before every save. */
export function tellDoneWell(
  host: Pick<StallHost, 'doneWell'>,
  { stars }: { readonly stars: number },
): void {
  if (stars >= 2) host.doneWell?.()
}
