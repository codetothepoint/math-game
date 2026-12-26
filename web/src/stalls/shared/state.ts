// Reading back what a stall stored (specs/stalls/w04-bakery.md BK-91), for the stall itself and for its builder controls.
import type { StallState } from '../registry.ts'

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
