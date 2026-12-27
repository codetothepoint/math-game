// When things happen at Loading Dock, in ms (specs/stalls/w04-loading-dock.md LD-02 to LD-04, LD-12, LD-23). Pure: what shows at
// any moment is worked out from the time alone, so reduce motion can jump to its end, and a test can ask.
import { clamp, ease } from '../../shared/pen.js'

/** How long a crate takes from the platform to its hook, and back. */
export const FLY = 260
export const RETURN = 350
/** LD-03: how long what ran short hangs there, to be seen. */
export const HANG = 600
/** How long a hook that is still on its way home takes to turn back for the next lift. */
export const BACK = 180

/**
 * One pull of the crane for `trucks` hooks. `opens`: a stack or a row has to be opened first. `good`: there was enough. The
 * hooks fill one after another, and all go down together. At `land` the crates are down and every number changes. From `free` on
 * the wheels and the lever work again: only the empty hooks are still on their way.
 */
export function lifting({ trucks, opens, good }) {
  const fill = opens ? 130 : 60,
    // Where the last ones will run short, it takes its time.
    each = good ? Math.min(50, 200 / trucks) : Math.min(110, 440 / trucks),
    full = fill + each * (trucks - 1) + FLY
  const common = {
    opens: opens ? fill : 0,
    fill: (i) => fill + each * i,
    full,
  }
  if (good) {
    const down = full + 40,
      land = down + 280,
      free = land + 90
    return { ...common, good, down, land, free, total: free + 240 }
  }
  // Short: the hooks give a jerk, hang there to be seen, and it all goes back.
  const jerk = full + 30,
    back = jerk + HANG,
    free = back + RETURN
  return { ...common, good, jerk, back, free, total: free }
}

/** How far `t` is from `from` to `to`, 0 to 1, slow at both ends. */
export const part = (t, from, to) => ease(clamp((t - from) / (to - from), 0, 1))

/**
 * LD-02: the live problem breaks in two on the docket, from the moment the crates are down. The lines make room; the number
 * parts into the one that is done and the one that is left; the first goes to its own line and the other to the next; and both
 * are written out.
 */
export const SPLIT = { room: 140, part: 380, hold: 640, settle: 850, done: 1000 }
/** The first split of level 2's first round takes its time: it is the first that is the player's own. */
export const SLOW = 1.8
export function splitting(t, whole = false) {
  // Nothing is left of it: the line is done, and the one that waited is next.
  if (whole)
    return { room: 1, gone: 0, part: 1, settle: 1, done: part(t, 0, 160), next: part(t, 160, 420) }
  const { room, part: apart, hold, settle, done } = SPLIT
  return {
    room: part(t, 0, room),
    gone: part(t, 0, 110),
    part: part(t, room, apart),
    settle: part(t, hold, settle),
    done: part(t, settle - 40, done - 40),
    next: part(t, settle, done),
  }
}

/** LD-04: how long the trucks' one short toot is. */
export const TOOT = 320
/** How long a new number is bigger than it was (LD-42, LD-45). */
export const BUMP = 300
export const bumped = (since) =>
  since < 0 || since >= BUMP ? 0 : Math.sin((Math.PI * since) / BUMP)

/** LD-07, LD-12: four notes from the trucks, the docket puts it together, and off they go. */
export const END = {
  toot: 100,
  note: 180,
  /** The answers of the done parts go down and are added up; then the job at the top gets its answer. */
  sum: 1350,
  answer: 2450,
  roll: 4100,
  each: 130,
  away: 850,
}
/**
 * LD-12: from level 4 the player has written the sum already, or there was none, so the job gets its answer soon, and the trucks
 * go as long after it as ever.
 */
export const SOON = { ...END, sum: -1000, answer: 1000, roll: 2650 }
/** How long the joy of a load done in the fewest lifts lasts (LD-23). */
export const JOY = 2600
/** From the opening of a round that was left with nothing more to do, to its end (LD-50). */
export const BREATH = 700

/** Which of the four notes a truck toots on: one after another, whatever their number. With fewer than four, all toot the last. */
export function notesOf(truck, trucks) {
  if (trucks < 4) return [0, 1, 2, 3].filter((n) => (n === 3 ? true : n % trucks === truck))
  return [Math.floor((truck * 4) / trucks)]
}
/** How far into a toot of the tune a truck is, 0 to 1, or null. */
export function tooting(t, truck, trucks) {
  for (const n of notesOf(truck, trucks)) {
    const k = (t - END.toot - n * END.note) / 300
    if (k >= 0 && k < 1) return k
  }
  return null
}
/** How far a truck has rolled off, 0 to 1. Under reduce motion it is there, and then it isn't. */
export function rolling(t, truck, calm = false, end = END) {
  if (calm) return t >= end.roll ? 1 : 0
  return clamp((t - end.roll - truck * end.each) / end.away, 0, 1)
}
/** When the last thing at the end has moved. */
export const over = (trucks, end = END) => end.roll + end.each * (trucks - 1) + end.away

/** LD-20: on the docket the answers of the done lines come down to be added up once the last split has been told. */
export const ADD = { from: SPLIT.done - 60, to: SPLIT.done + 360 }
/** LD-20: how a truck is counted: each kind lights for a while, the largest first, and after the last it starts over. */
export const COUNT = { kind: 1000, lit: 860, rest: 900 }
/** Which kind lights `t` ms after the count began, 0 the largest of the `kinds` there are wheels for, or null in between. */
export function counting(t, kinds) {
  const u = t % (COUNT.kind * kinds + COUNT.rest),
    i = Math.floor(u / COUNT.kind)
  return t >= 0 && i < kinds && u - i * COUNT.kind < COUNT.lit ? i : null
}

/**
 * LD-15: the leftovers. The crates grow and the signs come up; a sign's scene plays, and Mary says what came of it; and where it
 * was silly it all goes back.
 */
export const LEFT = { grow: 450, up: 300, rise: 420, play: 2050, says: 900, back: 380, hold: 1700 }
/** LD-23: how high Mary is in her jump, 0 to 1. */
export const jumping = (t) =>
  t < 100 || t > 1660 ? 0 : Math.abs(Math.sin((Math.PI * (t - 100)) / 520))

/** LD-22: how strong the glow is round the next thing to touch, `t` ms after the player should have. It comes and goes. */
export const PULSE = { every: 2600, long: 1300 }
export const pulsing = (t) =>
  t < 0 ? 0 : Math.max(0, Math.sin((Math.PI * (t % PULSE.every)) / PULSE.long))
