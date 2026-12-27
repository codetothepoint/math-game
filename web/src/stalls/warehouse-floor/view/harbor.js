// The edge of the harbor outside, seen from above, where a long quay is tiled (specs/stalls/w04-warehouse-floor.md WF-18): the
// water along the back, the big stones at its edge with their bollards, and flagstones up to the player.
import { at, box, clamp, INK, oval, seeded, shape, stroke } from '../../shared/pen.js'
import { totalsOf } from './layout.js'

const EDGE = 14 // how deep the stones at the water's edge are
const IRON = '#3f4c5c',
  WET = '#5fb8e2'

/** A gull over the water, its shadow under it. */
const gull = (c) => {
  shape(c, 'M-18 14q8 -7 17 0q9 -7 17 0q-9 -2 -17 5q-8 -7 -17 -5z', 'rgba(30,80,120,.2)')
  shape(c, 'M-19 -3q10 -10 19 0q9 -10 19 0q-10 -2 -19 6q-9 -8 -19 -6z', '#fff', INK, 2)
  shape(c, 'M-2.6 -4q2.6 -4 5.2 0l-1 10h-3.2z', '#fff', INK, 1.8)
  shape(c, 'M-1 -7l1 -4l1.4 4z', '#fbc84a', INK, 1.2)
}
/** A small cargo boat from above, her bow to the right. */
const boat = (c) => {
  shape(c, 'M-70 6q60 16 128 0l-6 16h-114z', 'rgba(30,80,120,.2)')
  shape(c, 'M-66 -20H26q30 4 44 20q-14 16 -44 20H-66q-7 -20 0 -40z', '#e0564a', '#6b1a14', 3.4)
  shape(c, 'M-60 -13H24q22 3 33 13q-11 10 -33 13H-60q-4 -13 0 -26z', '#f3cd94', '#6b1a14', 2.4)
  shape(c, box(-52, -10, 26, 20, 3), '#fff', '#6e7488', 2.4)
  shape(c, oval(-39, 0, 5), '#fbc84a', '#7d4a0c', 2.4)
  for (const [x, y, face, line] of [
    [-18, -10, '#45b3a8', '#174b48'],
    [-18, 1, '#fbc84a', '#7d4a0c'],
    [3, -10, '#ee8a63', '#7a2c14'],
    [3, 1, '#45b3a8', '#174b48'],
  ])
    shape(c, box(x, y, 18, 9, 1.5), face, line, 2)
}
/** What a boat ties up to, from above: an iron post with a turn of rope. */
const bollard = (c) => {
  shape(c, oval(2, 3.4, 9, 7.6), 'rgba(60,40,25,.28)')
  shape(c, oval(0, 0, 8.4), '#d9b77a', '#7a5a32', 2)
  shape(c, oval(0, 0, 5.4), IRON, '#1d2630', 2.2)
  shape(c, oval(-1.4, -1.8, 1.9, 1.3), '#8a97a3')
}

export function drawHarbor(c, M) {
  const { W, H, wall, scene, bay } = M,
    q = seeded(17)
  // the water
  const g = c.createLinearGradient(0, 0, 0, wall)
  g.addColorStop(0, '#3f9ccb')
  g.addColorStop(1, WET)
  c.fillStyle = g
  c.fillRect(0, 0, W, wall)
  for (let i = 0; i < (W * wall) / 1500; i++) {
    const x = q() * W,
      y = 6 + q() * (wall - 14),
      w = 9 + q() * 15
    stroke(
      c,
      `M${x} ${y}q${w / 4} -4 ${w / 2} 0t${w / 2} 0`,
      `rgba(214,241,252,${0.35 + q() * 0.4})`,
      2.2,
    )
  }
  // Only where the top bar leaves them to be seen.
  const free = wall - M.top - 60
  if (free > 58) {
    const k = clamp(free / 90, 0.7, 1.5)
    at(c, scene.x + scene.w * 0.72, wall - 34 * k, k, boat)
    at(c, scene.x + scene.w * 0.2, M.top + 62 + free * 0.4, clamp(free / 100, 0.8, 1.3), gull)
    at(c, scene.x + scene.w * 0.36, M.top + 62 + free * 0.16, clamp(free / 130, 0.6, 1), gull)
  }
  // the ground: flagstones, in courses that don't line up
  shape(c, box(0, wall, W, H - wall, 0), '#ddd0ba')
  const tall = 34,
    long = 76
  for (let r = 0; wall + EDGE + r * tall < H; r++) {
    const y = wall + EDGE + r * tall
    stroke(c, `M0 ${y}H${W}`, 'rgba(120,96,66,.2)', 1.8)
    for (let i = 0; i * long < W + long; i++) {
      const x = i * long - (r % 2) * long * 0.5 + (q() - 0.5) * 22
      stroke(c, `M${x} ${y}v${tall}`, 'rgba(120,96,66,.2)', 1.8)
      if (q() < 0.3) shape(c, box(x + 3, y + 3, long - 26, tall - 6, 3), 'rgba(255,250,236,.4)')
    }
  }
  // the stones at the water's edge
  c.fillStyle = 'rgba(30,70,100,.35)'
  c.fillRect(0, wall - 5, W, 5)
  shape(c, box(-4, wall, W + 8, EDGE, 0), '#c7b697', '#6b5333', 2.6)
  c.fillStyle = 'rgba(255,250,236,.55)'
  c.fillRect(0, wall + 2, W, 3)
  for (let x = 24; x < W; x += 58 + q() * 14)
    stroke(c, `M${x} ${wall + 1}v${EDGE - 2}`, 'rgba(107,83,51,.6)', 2)
  const [{ box: tag }] = totalsOf(M),
    n = Math.max(2, Math.round(bay.w / 170))
  for (let i = 0; i < n; i++) {
    const x = scene.x + ((i + 0.5) * scene.w) / n
    // not behind the width's tag, or the top bar's button
    if (
      [tag, M.learn].some(
        (b) => x > b.x - 14 && x < b.x + b.w + 14 && wall + EDGE > b.y && wall < b.y + b.h,
      )
    )
      continue
    at(c, x, wall + EDGE / 2 - 1, 1.05, bollard)
  }
}
