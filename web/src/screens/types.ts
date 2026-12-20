import type { WorldsData } from '../data/worlds.ts'
import type { BuiltStall } from '../stalls/registry.ts'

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
  /** A stall's game: started once the screen is on the page, stopped when it leaves. */
  readonly mount?: (root: HTMLElement) => () => void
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
