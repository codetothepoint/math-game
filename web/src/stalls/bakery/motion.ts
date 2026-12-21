// specs/stalls/w04-bakery.md BK-110, BK-111 and tier-adventure §3.4: short tweens on
// requestAnimationFrame, all cancelled at once when the game stops, and a 120 ms crossfade in
// place of every beat under prefers-reduced-motion. The clock is injectable for tests.

export interface Clock {
  now(): number
  frame(cb: () => void): number
  cancelFrame(id: number): void
  timer(cb: () => void, ms: number): number
  cancelTimer(id: number): void
}

export function browserClock(win: Window = window): Clock {
  return {
    now: () => win.performance.now(),
    frame: (cb) => win.requestAnimationFrame(() => cb()),
    cancelFrame: (id) => win.cancelAnimationFrame(id),
    timer: (cb, ms) => win.setTimeout(cb, ms),
    cancelTimer: (id) => win.clearTimeout(id),
  }
}

/** tier-adventure §3.4: the reduce-motion crossfade. */
export const CROSSFADE_MS = 120

/** Thrown into a beat's await when the game stops; beats let it end them quietly. */
export class Stopped extends Error {
  constructor() {
    super('stopped')
    this.name = 'Stopped'
  }
}

export type Ease = (t: number) => number
export const linear: Ease = (t) => t
export const easeOut: Ease = (t) => 1 - (1 - t) * (1 - t)
export const easeInOut: Ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)
/** tier-adventure §3.4's settle: ease out with a small overshoot (about 1.03). */
export const easeOutBack: Ease = (t) => {
  const c = 0.6
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

/** A hop from a to b that rises `height` at its middle (world pixels; up is negative y). */
export function arc(a: number, b: number, height: number, t: number): number {
  return lerp(a, b, t) - height * 4 * t * (1 - t)
}

export interface Motion {
  readonly reduced: boolean
  /** Runs `update` each frame with eased progress 0..1 over `ms`; resolves at 1. */
  tween(ms: number, update: (p: number) => void, ease?: Ease): Promise<void>
  wait(ms: number): Promise<void>
  /** Throws Stopped if the game has stopped. */
  check(): void
  readonly stopped: boolean
  /** Cancels every frame and timer; pending tweens and waits reject with Stopped. */
  stop(): void
}

export function createMotion(clock: Clock, reduced: boolean): Motion {
  const frames = new Set<number>()
  const timers = new Set<number>()
  const rejects = new Set<(e: Error) => void>()
  let stopped = false

  const guard = <T>(run: (resolve: (v: T) => void, reject: (e: Error) => void) => void) =>
    new Promise<T>((resolve, reject) => {
      if (stopped) {
        reject(new Stopped())
        return
      }
      const r = (e: Error): void => {
        rejects.delete(r)
        reject(e)
      }
      rejects.add(r)
      run((v) => {
        rejects.delete(r)
        resolve(v)
      }, r)
    })

  return {
    reduced,
    get stopped() {
      return stopped
    },
    check() {
      if (stopped) throw new Stopped()
    },
    tween(ms, update, ease = easeOut) {
      return guard<undefined>((resolve) => {
        const start = clock.now()
        const step = (): void => {
          const p = ms <= 0 ? 1 : Math.min(1, (clock.now() - start) / ms)
          update(ease(p))
          if (p >= 1) {
            resolve(undefined)
            return
          }
          const id = clock.frame(() => {
            frames.delete(id)
            step()
          })
          frames.add(id)
        }
        step()
      })
    },
    wait(ms) {
      return guard<undefined>((resolve) => {
        const id = clock.timer(() => {
          timers.delete(id)
          resolve(undefined)
        }, ms)
        timers.add(id)
      })
    },
    stop() {
      stopped = true
      for (const id of frames) clock.cancelFrame(id)
      for (const id of timers) clock.cancelTimer(id)
      frames.clear()
      timers.clear()
      for (const r of [...rejects]) r(new Stopped())
    },
  }
}

/** Run a beat; a Stopped error ends it quietly, anything else is rethrown. */
export async function quietly(beat: () => Promise<void>): Promise<void> {
  try {
    await beat()
  } catch (e) {
    if (!(e instanceof Stopped)) throw e
  }
}
