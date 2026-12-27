// The counter wheels under a finger and from a keyboard (specs/counter-wheels.md CW-03, CW-09), for the stalls that have them.
import { SLIP } from './bench.js'

/** A finger let a wheel go. A tap that slid a little is still a tap: `hit` says which way it turns. */
export function letWheelGo(counter, { hit, far, turned, most }) {
  counter.release()
  if (!far || (!turned && most <= SLIP + 4)) counter.turn(hit.wheel, hit.by)
}

/**
 * A button over each wheel. `names`: what each place counts, the largest first; `name(place, counts, digit)` reads one out;
 * `turned()` is called after each change. `off`: they can't be set. `waits`: not for a moment, and `early(i, turn)` is told of what
 * was pressed meanwhile. `shut(i)`: this one can't be set, and the keys go past it; `name` is told so. `key(e)` is true for a key
 * it took.
 */
export function wheelKeys(
  put,
  page,
  counter,
  { names, name, turned, key, waits = false, early, off, shut = () => false },
) {
  const mine = names.slice(-counter.digits.length)
  counter.digits.forEach((digit, i) => {
    const go = (turn) => {
      if (waits) return early?.(i, turn)
      turn()
      turned()
    }
    put(
      `wheel-${String(i)}`,
      name(mine[i].place, mine[i].counts, digit, shut(i)),
      page.M.counter.wheels[i],
      () => go(() => counter.turn(i, 1)),
      {
        waits,
        off: off || shut(i),
        key: (e) => {
          if (key?.(e) || (waits && e.repeat)) return
          const by = { ArrowUp: 1, ArrowDown: -1 }[e.key]
          if (by) go(() => counter.turn(i, by))
          else if (/^\d$/.test(e.key)) go(() => counter.set(i, Number(e.key)))
          else {
            const way = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
            let to = i + (way ?? 0)
            while (way && mine[to] && shut(to)) to += way
            if (way && mine[to]) page.focusOn(`wheel-${String(to)}`)
            return
          }
          e.preventDefault()
        },
      },
    )
  })
}
