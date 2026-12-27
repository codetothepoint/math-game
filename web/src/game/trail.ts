// The phone's back gesture inside the game (specs/game-flow.md GF-21, GF-22; specs/platform/web/README.md "Addresses").
// The places have no addresses, so each one the player goes into is a history entry of its own at the same address, and so
// is something opened over the start menu. A step back is then a real step the browser gives, and the last one, from the
// start menu with nothing open, leaves the app by itself.

const KEY = 'mgIn'
const PLAYING = 'mgPlaying'

export interface TrailHost {
  /** How many steps back there are from here before the app is left. */
  depth(): number
  /** The player stepped back: close what is open, or go one place out. */
  back(): void
  /** Between places. A step back waits until the move is over. */
  busy(): boolean
  /** During a move further in, how deep it goes. Its steps are there from its start. */
  ahead?(): number
  /** True where the move under way is a step back already, so that one more in the middle of it does nothing. */
  spent?(): boolean
  /** The saved game is being played, not Explore. */
  playing?(): boolean
}

export interface Trail {
  /** Brings the browser's history in line with where the player is. Call after anything that changes `depth`. */
  sync(): void
  stop(): void
}

function depthOf(state: unknown): number {
  const n = (state as Record<string, unknown> | null)?.[KEY]
  return typeof n === 'number' && Number.isInteger(n) && n > 0 ? n : 0
}

/**
 * True where this page load is the phone bringing back a page it had put away, with the saved game being played on it. The
 * player never left, so there is no intro and no start menu (GF-02).
 */
export function wasPlaying(win: Window): boolean {
  const { state } = win.history
  return depthOf(state) > 0 && (state as Record<string, unknown>)[PLAYING] === true
}

export function createTrail(win: Window, host: TrailHost): Trail {
  const { history } = win
  let here = depthOf(history.state)
  /** Our own step back, still landing: where it goes, and what to do if it never lands. */
  let going: { readonly to: number; readonly timer: ReturnType<typeof setTimeout> } | null = null
  let owed = false // the player stepped back during a move

  const arrived = (): void => {
    clearTimeout(going?.timer)
    going = null
  }
  const fill = (to: number): void => {
    while (here < to) {
      here++
      history.pushState(
        {
          ...(history.state as object | null),
          [KEY]: here,
          [PLAYING]: host.playing?.() ?? false,
        },
        '',
      )
    }
  }
  /** An entry can be older than the game it is part of: New's question is asked before there is one. */
  const stamp = (): void => {
    const state = history.state as Record<string, unknown> | null,
      now = host.playing?.() ?? false
    if (here > 0 && state?.[PLAYING] !== now) history.replaceState({ ...state, [PLAYING]: now }, '')
  }
  const sync = (): void => {
    if (going) return
    // On the way out nothing is added: the browser may skip an entry that no touch is behind.
    if (host.busy()) {
      fill(host.ahead?.() ?? 0)
      stamp()
      return
    }
    if (owed) {
      owed = false
      host.back()
      if (going || host.busy()) return
    }
    const want = host.depth()
    fill(want)
    if (here > want) {
      const by = want - here
      going = {
        to: want,
        // If the browser has dropped those entries the step lands nowhere, and this one is made the right one.
        timer: setTimeout(() => {
          arrived()
          here = want
          history.replaceState({ ...(history.state as object | null), [KEY]: want }, '')
          sync()
        }, 1000),
      }
      history.go(by)
    } else stamp()
  }
  const onPop = (): void => {
    let was = here
    here = depthOf(history.state)
    if (going) {
      if (here > going.to) return
      was = going.to
      arrived()
    }
    if (here < was) {
      // The player's step. During a move it waits for the end, and what it used up is put back at once.
      const busy = host.busy()
      if (!busy || !host.spent?.()) owed = true
      if (busy) fill(was)
    }
    sync()
  }
  win.addEventListener('popstate', onPop)
  return {
    sync,
    stop() {
      arrived()
      win.removeEventListener('popstate', onPop)
    },
  }
}
