// When things happen at Loading Dock, in ms (specs/stalls/w04-loading-dock.md §4, LD-02, LD-03, LD-12). Pure: what shows at any
// moment is worked out from the time alone, so a lesson can hold it, reduce motion can jump to its end, and a test can ask.
import { clamp } from '../../shared/pen.js'

/** How long a crate takes from the platform to its hook, and back. */
export const FLY = 300
export const RETURN = 420
/** LD-03: how long what ran short hangs there, to be seen. */
export const HANG = 900

/**
 * One pull of the crane for `trucks` hooks. `opens`: a stack or a row has to be opened first. `through`: there was enough. The
 * hooks fill one after another, and all go down together. From `free` on the wheels can be set for the next one: what this one came
 * to is there to be seen, and only the hooks are still on their way.
 */
export function lifting({ trucks, opens, through }) {
  const fill = opens ? 300 : 90,
    // Where the last ones will run short, it takes its time.
    each = through ? Math.min(90, 420 / trucks) : Math.min(210, 1050 / trucks),
    full = fill + each * (trucks - 1) + FLY
  const common = {
    opens: opens ? fill : 0,
    fill: (i) => fill + each * i,
    full,
  }
  if (through) {
    const down = full + 90,
      land = down + 400,
      up = land + 170
    return { ...common, through, down, land, free: land, up, total: up + 260 }
  }
  // Short: the hooks give a jerk, hang there to be seen, and it all goes back.
  const jerk = full + 40,
    back = jerk + HANG,
    free = back + RETURN
  return { ...common, through, jerk, back, free, total: free + 40 }
}

/** §4, right: four notes from the trucks, why it is fair, and off they go. */
export const RIGHT = {
  toot: 200,
  note: 230,
  why: 1450,
  line: 1050,
  lines: 3,
  roll: 4900,
  each: 130,
  away: 850,
}
/** §4, short: what is still there hops, and then what was shared. */
export const SHORT = { hop: 250, hops: 2300, why: 1500, line: 1050, lines: 2 }

/** LD-12: how many of the docket's last lines are written, and which of them is being pointed out. */
export function reasons(t, { why, line, lines }, calm = false) {
  if (calm) return { written: lines, lit: null, into: 0 }
  if (t < why) return { written: 0, lit: null, into: 0 }
  const n = Math.floor((t - why) / line)
  return {
    written: Math.min(lines, n + 1),
    lit: n < lines ? n : null,
    into: (t - why) % line,
  }
}

/** Which of the four notes a truck toots on: one after another, whatever their number. With fewer than four, all toot the last. */
export function notesOf(truck, trucks) {
  if (trucks < 4) return [0, 1, 2, 3].filter((n) => (n === 3 ? true : n % trucks === truck))
  return [Math.floor((truck * 4) / trucks)]
}
/** How far into a toot a truck is, 0 to 1, or null. */
export function tooting(t, truck, trucks) {
  for (const n of notesOf(truck, trucks)) {
    const k = (t - RIGHT.toot - n * RIGHT.note) / 300
    if (k >= 0 && k < 1) return k
  }
  return null
}
/** How far a truck has rolled off, 0 to 1. Under reduce motion it is there, and then it isn't. */
export function rolling(t, truck, calm = false) {
  if (calm) return t >= RIGHT.roll ? 1 : 0
  return clamp((t - RIGHT.roll - truck * RIGHT.each) / RIGHT.away, 0, 1)
}
/** When the last thing after a result has moved. */
export const over = (outcome, trucks) =>
  outcome === 'right'
    ? RIGHT.roll + RIGHT.each * (trucks - 1) + RIGHT.away
    : SHORT.why + SHORT.line * SHORT.lines
/** How high a left-over crate is in its hop, 0 to 1. */
export function hopping(t, i) {
  const on = t - SHORT.hop - (i % 7) * 60
  if (on < 0 || on > SHORT.hops) return 0
  return Math.max(0, Math.sin((on / 380) * Math.PI)) * (1 - on / (SHORT.hops * 1.6))
}
