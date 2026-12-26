// What a result's moments have in common in the port's stalls: when a press counts, and which sounds are still worth hearing.
/** A press this soon after the result shows, in ms, was meant for Submit (WF-11). */
export const SETTLE = 400
/** A sound this late is left out: the game was away, and they would all come at once. */
export const LATE = 200
/** Takes the events whose moment has come off the list, and gives back the ones still worth hearing. */
export function due(events, t) {
  const n = events.findIndex((e) => e.at > t)
  return events.splice(0, n < 0 ? events.length : n).filter((e) => t - e.at <= LATE)
}
