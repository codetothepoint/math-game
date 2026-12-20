// Keeps the browser history a true back stack (specs/harness.md H-10, H-12): every screen change
// is one entry, and Menu goes *back* to the first entry rather than adding one, so Back from Home
// leaves the app. Each entry remembers its depth in history.state; the first entry has depth 0.
//
// While Menu is on its way home, a flag is kept in sessionStorage (mg-heading-home), because the
// steps back can cross a reload into a new document, which would otherwise forget where it was
// going. It lives only for this window and is cleared on arrival.

const KEY = 'mgDepth'
const HEADING_HOME = 'mg-heading-home'
const LANDING_TIMEOUT_MS = 1500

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
  else if (headingHome && depth === 0) setHeadingHome(false)

  return {
    settle() {
      const sameHash = win.location.hash === hash
      hash = win.location.hash
      const known = depthOf(history.state)
      if (known !== undefined) depth = known
      // A new entry has no state yet. Landing home, it is depth 0; a fragment navigation to the
      // same address replaces the entry, so it keeps the depth; anything else is one deeper.
      else record(headingHome ? 0 : sameHash ? depth : depth + 1)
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
      // If the step back goes nowhere (history shorter than recorded), give up waiting.
      landingTimer = setTimeout(() => {
        if (headingHome && depth > 0) setHeadingHome(false)
      }, LANDING_TIMEOUT_MS)
    },
  }
}
