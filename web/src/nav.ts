// Keeps the browser history a true back stack (specs/harness.md H-12): every screen change is one
// entry, and Menu goes *back* to the first entry rather than adding one, so Back from Home leaves
// the app. Each entry remembers its depth in history.state; the first entry has depth 0.

const KEY = 'mgDepth'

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
  let depth = 0
  let headingHome = false

  const record = (d: number): void => {
    depth = d
    history.replaceState({ ...((history.state as State) ?? {}), [KEY]: d }, '')
  }

  const isHome = (): boolean => ['', '#', '#/'].includes(win.location.hash)

  if (depthOf(history.state) === undefined) record(0)
  else depth = depthOf(history.state) ?? 0

  return {
    settle() {
      const known = depthOf(history.state)
      if (known === undefined) record(headingHome ? 0 : depth + 1)
      else depth = known
      if (!headingHome) return true
      if (depth > 0) return false // a back step of history.go() is still landing
      headingHome = false
      if (!isHome()) {
        // The first entry was a deep link: turn it into Home, keeping depth 0.
        headingHome = true
        win.location.replace('#/')
        return false
      }
      return true
    },
    goHome() {
      if (depth === 0) {
        if (isHome()) return
        headingHome = true
        win.location.replace('#/')
        return
      }
      headingHome = true
      history.go(-depth)
    },
  }
}
