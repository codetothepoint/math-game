// When things happen after Submit, in ms (specs/stalls/w04-warehouse-floor.md WF-10, WF-13). Pure: what shows at any moment is
// worked out from the time alone, so a lesson can hold it, reduce motion can jump to its end, and a test can ask.
/** How long a piece takes to come down. */
export const FALL = 170
const LONGEST = 3000

/** WF-10: about half a second a part, 3 seconds at most. `counts`: how many pieces each part takes. */
export function laying(counts) {
  const each = Math.min(500, (LONGEST - FALL) / counts.length)
  return {
    total: each * counts.length + FALL,
    /** When piece `j` of part `i` starts to come down. */
    at: (i, j) => i * each + ((counts[i] ?? 1) > 1 ? (j / ((counts[i] ?? 2) - 1)) * each * 0.6 : 0),
    /** The part whose number is lit on the docket. */
    lit: (t) => Math.min(counts.length - 1, Math.floor(t / each)),
    /** How many parts are all down. */
    down: (t) => Math.max(0, Math.min(counts.length, Math.floor((t - FALL) / each))),
  }
}

/** §4 and WF-13: the floor is right, and she slides across it; or it is short or over, and she goes to look. */
export const SHOW = {
  /** The pictures come out of the slabs. */
  reveal: 700,
  runAt: 350,
  slideAt: 900,
  slideEnd: 1750,
  countAt: 2000,
  countEach: 650,
  walkEnd: 650,
  spareAt: 250,
  spareEach: 55,
  rowsAt: 1500,
  rowsEach: 2600,
  turnsAt: 900,
  turnEach: 900,
}

/** WF-13, right: the part that is lit and what the docket has counted up to, or null before it begins. */
export function counting(t, numbers) {
  if (t < SHOW.countAt) return null
  const n = Math.floor((t - SHOW.countAt) / SHOW.countEach),
    last = numbers.length - 1,
    i = Math.min(n, last)
  return {
    lit: n > last ? null : i,
    index: i,
    sum: numbers.slice(0, i + 1).reduce((a, b) => a + b, 0),
    done: n > last,
  }
}
/**
 * WF-13, after a missed total: which of the `count` parts is lit with its own number, one after another, over and over, with a
 * rest between two times round; null for none. `rest`: how long that stays so.
 */
export function turns(t, count) {
  const on = t - SHOW.turnsAt
  if (on < 0) return { lit: null, rest: -on }
  const turn = Math.floor(on / SHOW.turnEach) % (count + 1)
  return { lit: turn < count ? turn : null, rest: SHOW.turnEach - (on % SHOW.turnEach) }
}
/**
 * WF-13, after a miss: which of the `count` missed parts shows its rows, and how far they have come in. They take turns, and a
 * single one stays. WF-44: under reduce motion the rows are all there from the start.
 */
export function rowsShown(t, count, calm = false) {
  const on = calm ? t : t - SHOW.rowsAt
  if (!count || on < 0) return null
  const turn = Math.floor(on / SHOW.rowsEach)
  return {
    index: turn % count,
    k: calm || (count === 1 && turn) ? 1 : Math.min(1, (on % SHOW.rowsEach) / 900),
  }
}
/** How long the rows stay as they are, or 0 while they are still coming in; Infinity where nothing will move again. */
export function rowsRest(t, count, calm = false) {
  const on = calm ? t : t - SHOW.rowsAt,
    into = on % SHOW.rowsEach
  if (!calm && (on < SHOW.rowsEach || (count > 1 && into < 1000))) return 0
  return count > 1 ? SHOW.rowsEach - into : Infinity
}

export const spareShown = (t, n, calm = false) =>
  calm ? n : Math.max(0, Math.min(n, (t - SHOW.spareAt) / SHOW.spareEach))
