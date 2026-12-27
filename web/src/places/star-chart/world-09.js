// World 9's globe on the star chart (specs/design/universe.md §3): its canyons and its lake, and what stands on it.
import { C as W9 } from '../world-09/colors.js'
import { S } from '../world-09/land.js'

const { PI } = Math

/** Equilibria's ball: its cliffs' layers all the way round, a dry upland and the lake (specs/design/world-09/look.md §3). */
export function paint9(c, wave) {
  c.fillStyle = S.top
  c.fillRect(0, 0, 1024, 512)
  c.strokeStyle = S.ink
  c.lineWidth = 6
  // two canyons, each with the same layers in the same order
  for (const [top, p] of [
    [92, 0.4],
    [322, 2.2],
  ]) {
    const layers = [S.grey, S.redD, S.cream, S.rose, S.ochre, S.red]
    layers.forEach((color, i) => {
      wave(top + i * 17, 15, 3, p)
      for (let x = 1034; x >= -10; x -= 8)
        c.lineTo(
          x,
          top +
            (i + 1) * 17 +
            Math.sin((x / 1024) * 6 * PI + p) * 15 +
            Math.sin((x / 1024) * 12 * PI + p * 2) * 5.25,
        )
      c.closePath()
      c.fillStyle = color
      c.fill()
      if (i === 0) {
        wave(top, 15, 3, p)
        c.stroke()
      }
    })
    wave(top + layers.length * 17, 15, 3, p)
    c.stroke()
  }
  for (const x of [150, 640]) {
    c.beginPath()
    c.ellipse(x, 256, 96, 34, -0.06, 0, 7)
    c.fillStyle = W9.water2
    c.fill()
    c.strokeStyle = W9.waterI
    c.stroke()
  }
  for (const [x, y] of [
    [330, 262],
    [880, 250],
    [470, 232],
  ]) {
    c.beginPath()
    c.ellipse(x, y, 58, 20, 0.1, 0, 7)
    c.fillStyle = S.sage
    c.fill()
  }
}

/** on(lat, lon, size, f) puts what f makes on the globe; P(color, more) is how a thing there is drawn. */
export function dress9(k, on, P) {
  on(0.85, 0.2, 1, () => {
    const p = []
    for (let i = 0; i <= 14; i++) {
      const x = -1 + i / 7
      p.push([x * 0.55, 0.62 * (1 - x * x), 0])
    }
    k.tube(p, 0.045, 7, P(W9.gold2, { edge: 0 }))
    for (const x of [-0.3, 0, 0.3])
      k.rod([x, 0, 0], [x, 0.62 * (1 - (x / 0.55) ** 2), 0], 0.02, 5, P(W9.stone, { edge: 0 }))
    k.box(0, 0.0, 0, 1.05, 0.04, 0.16, P(W9.stone2))
  })
  on(0.1, 2.7, 1, () => {
    for (let i = 0; i < 5; i++)
      k.box(-0.3 + i * 0.15, 0, 0, 0.12, 0.05 * 2 ** i * 0.5, 0.12, P(W9.clay))
  })
  // a balance, level, with a small thing and a big light one on its pans
  on(0.72, -1.15, 1.05, () => {
    k.cyl(0, 0, 0, 0.09, 0.05, 0.5, 8, P(W9.stone))
    k.rod([-0.4, 0.5, 0], [0.4, 0.5, 0], 0.026, 6, P(W9.gold, { edge: 0 }))
    k.ball(0, 0.54, 0, 0.055, P(W9.gold2, { n: 10, m: 6 }))
    for (const x of [-0.38, 0.38]) {
      k.rod([x, 0.5, 0], [x, 0.24, 0], 0.012, 5, P(W9.gold, { edge: 0 }))
      k.cyl(x, 0.2, 0, 0.1, 0.17, 0.05, 12, P(W9.gold2))
    }
    k.box(-0.38, 0.25, 0, 0.16, 0.16, 0.16, P(W9.slate))
    k.ball(0.38, 0.35, 0, 0.11, P(S.rose, { n: 10, m: 7 }))
  })
  // rocks on rocks, and a few slim trees
  for (const [lat, lon, s] of [
    [0.15, -0.55, 1],
    [-0.35, 1.5, 0.9],
    [0.5, 2.3, 1.1],
  ])
    on(lat, lon, s, () => {
      k.cyl(0, 0, 0, 0.13, 0.11, 0.12, 9, P(S.redD))
      k.cyl(0, 0.12, 0, 0.1, 0.07, 0.12, 9, P(S.cream))
      k.ball(0, 0.32, 0, 0.17, P(S.red, { n: 11, m: 7, sy: 0.6 }))
    })
  for (const [lat, lon] of [
    [0.42, 0.95],
    [0.3, 1.1],
    [-0.3, 0.3],
    [-0.42, 0.1],
    [0.2, 5.6],
  ])
    on(lat, lon, 1, () => k.cyl(0, 0, 0, 0.055, 0.004, 0.3, 7, P(W9.cyp, { edge: 0 })))
}
