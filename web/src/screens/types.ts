import type { WorldsData } from '../data/worlds.ts'
import type { BuiltStall } from '../stalls/registry.ts'
import type { StallState } from '../stalls/types.ts'
import type { BuiltGame } from '../town-games/registry.ts'

export interface Crumb {
  readonly text: string
  readonly href: string
}

export interface Screen {
  /** Shown as the page heading and the document title. */
  readonly title: string
  /** The path to this screen (H-11). Empty on Home. */
  readonly crumbs: readonly Crumb[]
  readonly body: readonly Node[]
  /** A stall's game to start (H-24). It fills the whole window: no bar, path or heading with it. */
  readonly play?: BuiltStall
  /** Where the game's chevron goes (H-24): the stall's Stall screen. */
  readonly leaveTo?: string
}

export interface RuntimeState {
  /** Running from the home screen in its own window, or in a browser tab. */
  readonly installed: boolean
  /** Whether a service worker controls the page (H-41). */
  readonly offline: 'ready' | 'not-yet' | 'off-in-dev' | 'unsupported'
}

export interface Context {
  readonly data: WorldsData
  readonly registry: readonly BuiltStall[]
  readonly games: readonly BuiltGame[]
  readonly runtime: RuntimeState
  /** A stall's state in the saved game, for its builder controls (H-25), which make one in its town where there is none. */
  readonly stateOf: (stall: string, town: string) => StallState
}
