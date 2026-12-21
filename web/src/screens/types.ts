import type { WorldsData } from '../data/worlds.ts'
import type { BuiltStall, StallHost } from '../stalls/registry.ts'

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
  /** A stall's game: started once the screen is on the page, stopped when it leaves. It fills
   *  the whole window (H-24): no bar, path or heading is shown with it. */
  readonly mount?: (root: HTMLElement, host: StallHost) => () => void
  /** Where the game's Leave goes (H-24): the stall's Stall screen. */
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
  readonly runtime: RuntimeState
}
