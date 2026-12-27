// Looking about a town: how far the view may go, and what two fingers on it mean. specs/towns-and-stalls.md TS-52, TS-54.

const near0 = (a) => Math.atan2(Math.sin(a), Math.cos(a))

/**
 * The view may look at anything between the places AST-3R can stand, so its land always runs past every edge of the screen (TS-46).
 * b: the floor AST-3R rolls on (./floors.js). spare: how much further it may look than the furthest of them.
 * Gives (x, z) back as it is, or as near to it as the view may come.
 */
export function makeLimits({ x0, z0, nx, nz, s }, b, spare) {
  // the ends of every row are enough to go round all of them
  const ends = []
  for (let j = 0; j < nz; j++) {
    let l = -1,
      r = -1
    for (let i = 0; i < nx; i++)
      if (!b[j * nx + i]) {
        if (l < 0) l = i
        r = i
      }
    if (l >= 0) for (const i of [l, r]) ends.push([x0 + i * s, z0 + j * s])
  }
  ends.sort((p, q) => p[0] - q[0] || p[1] - q[1])
  const turn = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]),
    half = (list) => {
      const h = []
      for (const p of list) {
        while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 0) h.pop()
        h.push(p)
      }
      return h.slice(0, -1)
    },
    round = [...half(ends), ...half([...ends].reverse())]
  return (x, z) => {
    let best = [x, z],
      bd = 1e9,
      out = false
    round.forEach((p, i) => {
      const q = round[(i + 1) % round.length],
        dx = q[0] - p[0],
        dz = q[1] - p[1]
      if (turn(p, q, [x, z]) >= 0) return
      out = true
      const t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz))),
        n = [p[0] + dx * t, p[1] + dz * t],
        d = Math.hypot(n[0] - x, n[1] - z)
      if (d < bd) {
        bd = d
        best = n
      }
    })
    if (!out || bd <= spare) return [x, z]
    return best.map((v, i) => v + (([x, z][i] - v) * spare) / bd)
  }
}

// How much two fingers must do before it counts as meant: a swipe is never quite level, and a pinch never quite still.
// Once they swipe it takes more, so that the view doesn't sway on the way.
const SWIPE = 10, // each finger, the same way, in dp
  TWIST = [0.1, 0.25], // in radians: about 6 degrees, and 14
  PINCH = [0.1, 0.2] // about a tenth further apart or closer, and a fifth

/**
 * Two fingers from where they are now. Each time they move it gives what to do since the last time: move the view by dx, dy on
 * the screen, turn it, and zoom it by so many times. Both fingers going the same way move it; a thumb held still never does.
 *
 * On a slow screen one finger's news can come a picture before the other's, and for that long a level swipe looks like a twist
 * and a pinch. So neither counts until a second look finds it still there: `unsure` asks for that look, moved again or not.
 */
export function twoFingers(a, b) {
  const from = [{ ...a }, { ...b }],
    read = (a, b) => ({
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      far: Math.log(Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))),
      way: Math.atan2(b.y - a.y, b.x - a.x),
    })
  let last = read(a, b),
    swiping = false,
    twist = 0,
    twisting = false,
    twistSeen = 0,
    pinch = 0,
    pinching = false,
    pinchSeen = 0
  /** What there is so far, less what it took to count. */
  const past = (v, least) => v - Math.sign(v) * least
  /** Which way it is more than what counts, or 0. */
  const over = (v, least) => (Math.abs(v) > least ? Math.sign(v) : 0)
  return (a, b) => {
    const now = read(a, b),
      did = { dx: 0, dy: 0, turn: 0, zoom: 1, unsure: false },
      turned = near0(now.way - last.way),
      apart = now.far - last.far
    if (swiping) {
      did.dx = now.x - last.x
      did.dy = now.y - last.y
    } else {
      const [p, q] = [a, b].map((f, i) => [f.x - from[i].x, f.y - from[i].y]),
        [m, n] = [Math.hypot(...p), Math.hypot(...q)]
      swiping = Math.min(m, n) > SWIPE && p[0] * q[0] + p[1] * q[1] > 0.5 * m * n
    }
    const least = swiping ? 1 : 0
    if (twisting) did.turn = turned
    else {
      const seen = over((twist += turned), TWIST[least])
      twisting = seen !== 0 && seen === twistSeen
      if (twisting) did.turn = past(twist, TWIST[least])
      else if (seen) did.unsure = true
      twistSeen = seen
    }
    if (pinching) did.zoom = Math.exp(apart)
    else {
      const seen = over((pinch += apart), PINCH[least])
      pinching = seen !== 0 && seen === pinchSeen
      if (pinching) did.zoom = Math.exp(past(pinch, PINCH[least]))
      else if (seen) did.unsure = true
      pinchSeen = seen
    }
    last = now
    return did
  }
}
