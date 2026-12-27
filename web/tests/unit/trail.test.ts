// The back gesture inside the game (specs/game-flow.md GF-04, GF-21, GF-22): a small model of session history at one address,
// where history.go() lands later, as it does in a browser. Timers are faked.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createTrail, wasPlaying, type Trail } from '../../src/game/trail.ts'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

function setup(first: unknown = null) {
  const entries: unknown[] = ['another site', first]
  let i = 1
  const listeners = new Set<() => void>()
  const win = {
    history: {
      get state() {
        return entries[i]
      },
      pushState(state: unknown) {
        entries.splice(++i, Infinity, structuredClone(state))
      },
      replaceState(state: unknown) {
        entries[i] = structuredClone(state)
      },
      go(by: number) {
        setTimeout(() => {
          if (i + by < 0 || i + by >= entries.length) return
          i += by
          for (const f of listeners) f()
        }, 10)
      },
    },
    addEventListener: (_: string, f: () => void) => listeners.add(f),
    removeEventListener: (_: string, f: () => void) => listeners.delete(f),
  }
  /** Places the player has gone into, the innermost last. */
  const places: string[] = []
  const now = { ahead: 0, busy: false, spent: false, playing: true, slow: false }
  const make = (): Trail =>
    createTrail(win as unknown as Window, {
      depth: () => places.length,
      back: () => {
        if (now.slow)
          now.busy = true // the place stays until the next one opens
        else places.pop()
        trail.sync()
      },
      ahead: () => now.ahead,
      busy: () => now.busy,
      spent: () => now.spent,
      playing: () => now.playing,
    })
  let trail = make()
  return {
    places,
    now,
    win,
    entries,
    sync: () => {
      trail.sync()
      vi.advanceTimersByTime(50)
    },
    go: (place: string) => {
      places.push(place)
      trail.sync()
    },
    back: () => {
      win.history.go(-1)
      vi.advanceTimersByTime(50)
    },
    reopen: () => {
      trail.stop()
      trail = make()
    },
    outside: () => entries[i] === 'another site',
  }
}

describe('the back gesture in the game', () => {
  it('GF-21: goes out one place at a time, and from the start menu leaves the game', () => {
    const g = setup()
    for (const place of ['stars', 'valley', 'town', 'stall']) g.go(place)
    for (const left of [3, 2, 1, 0]) {
      g.back()
      expect([g.places.length, g.outside()]).toEqual([left, false])
    }
    g.back()
    expect(g.outside()).toBe(true)
  })

  it('GF-21: the chevron takes the step with it, so back never repeats it', () => {
    const g = setup()
    g.go('stars')
    g.go('valley')
    g.places.pop() // by the chevron
    g.sync()
    g.back()
    expect([g.places, g.outside()]).toEqual([[], false])
    g.back()
    expect(g.outside()).toBe(true)
  })

  it('a step back in the middle of a move waits for the move to end', () => {
    const g = setup()
    g.go('stars')
    g.go('valley')
    g.now.busy = true
    g.back()
    expect(g.places).toEqual(['stars', 'valley'])
    g.now.busy = false
    g.sync()
    expect(g.places).toEqual(['stars'])
    g.back()
    expect([g.places, g.outside()]).toEqual([[], false])
  })

  it('TS-55: while AST-3R goes aboard, one step out already, more of them do nothing', () => {
    const g = setup()
    for (const place of ['stars', 'valley', 'town']) g.go(place)
    g.now.busy = g.now.spent = true
    for (let n = 0; n < 4; n++) g.back()
    expect([g.places.length, g.outside()]).toEqual([3, false])
    g.places.pop()
    g.now.busy = g.now.spent = false
    g.sync()
    expect(g.places).toEqual(['stars', 'valley'])
    g.back()
    expect([g.places, g.outside()]).toEqual([['stars'], false])
  })

  it('GF-02, GF-04: a new game at the star chart is known, though New’s question was there before it', () => {
    const g = setup()
    const win = g.win as unknown as Window
    g.now.playing = false
    g.go('ask')
    expect(wasPlaying(win)).toBe(false)
    g.now.playing = true
    g.now.busy = true
    g.now.ahead = 1
    g.places.splice(0, 1, 'stars')
    g.sync()
    expect(wasPlaying(win)).toBe(true)
    g.now.busy = false
    g.sync()
    expect([wasPlaying(win), g.places.length]).toEqual([true, 1])
    // and Explore after it is not
    g.now.playing = false
    g.sync()
    expect(wasPlaying(win)).toBe(false)
    g.back()
    expect([g.places, g.outside()]).toEqual([[], false])
  })

  it('GF-21: no number of steps back during moves finds the edge of the app', () => {
    const g = setup()
    // Resume: the way back is there from the start of the move in.
    g.now.busy = true
    g.now.ahead = 4
    g.sync()
    g.places.push('stars', 'valley', 'town', 'stall')
    for (let n = 0; n < 6; n++) g.back()
    expect([g.places.length, g.outside()]).toEqual([4, false])
    g.now.busy = false
    g.sync() // they come to one step out
    expect([g.places.length, g.outside()]).toEqual([3, false])
    for (const left of [2, 1, 0]) {
      g.back()
      expect([g.places.length, g.outside()]).toEqual([left, false])
    }
    g.back()
    expect(g.outside()).toBe(true)
  })

  it('adds no step of its own on the way out: a browser may skip one with no touch behind it', () => {
    const g = setup()
    for (const place of ['stars', 'valley', 'town']) g.go(place)
    let pushed = 0
    const push = g.win.history.pushState.bind(g.win.history)
    g.win.history.pushState = (state: unknown) => {
      pushed++
      push(state)
    }
    g.now.slow = true
    g.back()
    expect(g.now.busy).toBe(true)
    g.sync()
    g.places.pop()
    g.now.busy = false
    g.sync()
    expect(pushed).toBe(0)
  })

  it('GF-22: a step back while the last correction is still landing is not lost', () => {
    const g = setup()
    for (const place of ['stars', 'valley', 'town', 'stall', 'menu']) g.go(place)
    // The menu closes and a lesson opens in its place, before the browser has caught up.
    g.places.pop()
    g.win.history.go(0)
    g.sync()
    g.go('lesson')
    g.back()
    expect(g.places.at(-1)).toBe('stall')
  })

  it('keeps going where the browser has dropped the steps', () => {
    const g = setup()
    g.go('stars')
    g.go('valley')
    g.win.history.go = () => undefined
    g.places.length = 0
    g.sync()
    vi.advanceTimersByTime(1100)
    g.go('stars')
    expect(g.win.history.state).toMatchObject({ mgIn: 1 })
  })

  it('GF-02: tells a page the phone brought back from one opened fresh', () => {
    const g = setup()
    const win = g.win as unknown as Window
    expect(wasPlaying(win)).toBe(false)
    g.go('stars')
    expect(wasPlaying(win)).toBe(true)
    g.reopen()
    g.places.length = 0
    g.sync()
    expect(wasPlaying(win)).toBe(false)
    g.now.playing = false // Explore is forgotten when the game closes (GF-06)
    g.go('stars')
    expect(wasPlaying(win)).toBe(false)
  })

  it('leaves the state of other parts of the app alone', () => {
    const g = setup({ mgDepth: 0 })
    g.go('stars')
    expect(g.win.history.state).toMatchObject({ mgDepth: 0, mgIn: 1 })
  })
})
