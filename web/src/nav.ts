// Keeps the browser history a true back stack (specs/harness.md H-10, H-12): every screen change
// is one entry, and Menu goes *back* to the first entry rather than adding one, so Back from Home
// leaves the app. Each entry remembers its depth in history.state; the first entry has depth 0.
//
// While Menu is on its way home, a flag is kept in sessionStorage (mg-heading-home), because the
// steps back can cross a reload into a new document, which would otherwise forget where it was
// going. It lives only for this window and is cleared on arrival.

const KEY = 'mgDepth'
const HEADING_HOME = 'mg-heading-home'
// Longer than the service worker's 4-second page timeout, since a step back can load a page.
const LANDING_TIMEOUT_MS = 6000

type State = Readonly<Record<string, unknown>> | null

function depthOf(state: unknown): number | undefined {
  const value = (state as State)?.[KEY]
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 ? value : undefined
}

export interface Nav {
  /** Call on every hashchange and popstate before rendering. Returns false while Menu is still
   *  on its way home, so the caller skips rendering an intermediate screen. */
  settle(): boolean
  /** Menu and the Home crumb: back to depth 0, then make that entry Home. */
  goHome(): void
}

export function createNav(win: Window): Nav {
  const history = win.history
  const session = ((): Storage | null => {
    try {
      return win.sessionStorage
    } catch {
      return null
    }
  })()
  const flag = {
    get: (): boolean => session?.getItem(HEADING_HOME) === '1',
    set: (on: boolean): void => {
      try {
        if (on) session?.setItem(HEADING_HOME, '1')
        else session?.removeItem(HEADING_HOME)
      } catch {
        // storage refused: Menu still works within one document
      }
    },
  }
  let headingHome = flag.get()
  let depth = 0
  let hash = win.location.hash
  let landingTimer: ReturnType<typeof setTimeout> | undefined

  const setHeadingHome = (on: boolean): void => {
    headingHome = on
    flag.set(on)
    if (landingTimer !== undefined) clearTimeout(landingTimer)
    landingTimer = undefined
  }
  // A document being left must not act on its timer: the next document decides from the flag.
  win.addEventListener?.('pagehide', () => {
    if (landingTimer !== undefined) clearTimeout(landingTimer)
    landingTimer = undefined
  })

  const record = (d: number): void => {
    depth = d
    history.replaceState({ ...((history.state as State) ?? {}), [KEY]: d }, '')
  }

  const isHome = (): boolean => ['', '#', '#/'].includes(win.location.hash)

  const replaceWithHome = (): void => {
    setHeadingHome(true)
    win.location.replace('#/')
  }

  // A new document: a first visit, a reload, or a step back across a reload.
  const known = depthOf(history.state)
  if (known === undefined) record(0)
  else depth = known
  if (headingHome && depth === 0 && !isHome()) replaceWithHome()
  else if (headingHome) setHeadingHome(false) // already Home, or a stale flag from a reload

  return {
    settle() {
      const sameHash = win.location.hash === hash
      hash = win.location.hash
      const known = depthOf(history.state)
      if (known !== undefined) depth = known
      else if (headingHome && isHome())
        record(0) // Menu's own replace with Home
      else {
        // A new entry has no state yet. A fragment navigation to the same address replaces the
        // entry, so it keeps the depth; anything else is a link the player tapped: one deeper,
        // and it cancels a Menu step that never landed.
        if (headingHome) setHeadingHome(false)
        record(sameHash ? depth : depth + 1)
      }
      if (!headingHome) return true
      if (depth > 0) return false // a back step of history.go() is still landing
      if (!isHome()) {
        replaceWithHome() // the first entry was a deep link: turn it into Home, keeping depth 0
        return false
      }
      setHeadingHome(false)
      return true
    },
    goHome() {
      if (headingHome) return // already on the way (a second tap)
      if (depth === 0) {
        if (!isHome()) replaceWithHome()
        return
      }
      setHeadingHome(true)
      history.go(-depth)
      // If the step back goes nowhere (the browser dropped old entries), make this entry Home.
      const from = depth
      landingTimer = setTimeout(() => {
        landingTimer = undefined
        if (headingHome && depth === from) {
          record(0)
          replaceWithHome()
        }
      }, LANDING_TIMEOUT_MS)
    },
  }
}
