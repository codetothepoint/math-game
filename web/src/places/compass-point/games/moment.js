/** TG-50: under reduce motion a tap shows one still moment of what would happen, for this many seconds, and then how it ends. */
const STILL = 2.6

/** The clock of a surprise. `at`: the moment that is shown under reduce motion, in its own seconds. */
export function makeClock(calm) {
  let shown = 99
  let at = 99
  const clock = {
    /** Seconds since it went off; far more than it lasts once it is over. */
    t: 99,
    start(moment) {
      shown = 0
      at = moment
      clock.t = calm ? moment : 0
    },
    end() {
      shown = clock.t = 99
    },
    step(dt) {
      shown += dt
      clock.t = calm ? (shown < STILL ? at : 99) : clock.t + dt
    },
  }
  return clock
}
