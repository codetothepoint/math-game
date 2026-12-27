// specs/stalls/w04-loading-dock.md LD-15: what becomes of the crates that couldn't go round. It counts for nothing, so none of it
// is kept: only what is in the crates, and which signs still stand.
import { pick, type RandomSource } from '../../shared/random.ts'

import { share, type Load } from './rounds.ts'

export type Cargo = 'letters' | 'bricks' | 'oranges'
export const CARGOES: readonly Cargo[] = ['letters', 'bricks', 'oranges']
/** They wait for the next boat, a truck comes back for them, or what is inside is dealt out. In the order of their signs. */
export type Way = 'wait' | 'trip' | 'share'
export const WAYS: readonly Way[] = ['wait', 'trip', 'share']
/** The one that fits what Mary says of each cargo. */
export const FITS: Readonly<Record<Cargo, Way>> = {
  letters: 'trip',
  bricks: 'wait',
  oranges: 'share',
}

export interface Leftovers {
  readonly cargo: Cargo
  /** The signs that still stand. The one that fits is always among them, until it is chosen. */
  readonly signs: readonly Way[]
  /** The one that fits was chosen: there is nothing more to see to. */
  readonly settled: boolean
}
/** Within a visit a different cargo comes each time. `last`: the one before, or none yet. */
export const newLeftovers = (last: Cargo | null, random: RandomSource): Leftovers =>
  Object.freeze({
    cargo: pick(
      random,
      CARGOES.filter((c) => c !== last),
    ),
    signs: WAYS,
    settled: false,
  })

/** One that is silly takes its own sign away. The one that fits takes them all. */
export function choose(at: Leftovers, way: Way): Leftovers {
  if (!at.signs.includes(way)) return at
  const settled = FITS[at.cargo] === way
  return Object.freeze({
    ...at,
    signs: settled ? [] : at.signs.filter((w) => w !== way),
    settled,
  })
}

/**
 * **Open and share**: what is dealt to every truck's place. There are as many things in a crate as there were trucks, so each
 * place gets as many as there were crates, and nothing is over.
 */
export const dealt = (load: Load): { inside: number; each: number } => ({
  inside: load.trucks,
  each: share(load).left,
})
