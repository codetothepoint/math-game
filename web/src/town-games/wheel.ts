// What Evenwheel's games are drawn with up close: its town, its stone cogs, its garden and its barn behind them (specs/town-games.md
// TG-28), all of it paler than what is played with.
import { box as rect, line, oval, path } from './draw.ts'
import { fill, sky, trees } from './scene.ts'
import type { View } from './stage.ts'

const n = (v: number): string => v.toFixed(1)
const across = (v: View): [x: number, w: number] => [v.left - 10, v.right - v.left + 20]

/** The outline of a cog lying down, seen at a slant. */
export function lying(
  x: number,
  y: number,
  r: number,
  teeth: number,
  flat: number,
  turn = 0,
): string {
  const step = (Math.PI * 2) / teeth
  const size = r / teeth
  const p: [number, number][] = []
  for (let i = 0; i < teeth; i++)
    for (const [d, t] of [
      [-1.5, -0.32],
      [1.2, -0.17],
      [1.2, 0.17],
      [-1.5, 0.32],
    ] as const) {
      const a = turn + (i + t) * step
      p.push([x + Math.cos(a) * (r + d * size), y + Math.sin(a) * (r + d * size) * flat])
    }
  return line(p)
}

/** The great cogs of stone in the ground, tooth in tooth, from `y` down. */
export function ring(v: View, y: number): string {
  const [x, w] = across(v)
  const mid = x + w / 2
  const cog = (cx: number, cy: number, teeth: number, colour: string, turn: number): string => {
    const r = teeth * 17
    return (
      path(lying(cx, cy, r, teeth, 0.42, turn), { fill: colour, ink: '#c9a06c', w: 4 }) +
      oval(cx, cy, r * 0.74, r * 0.74 * 0.42, { fill: '#bfe3a4', ink: '#a3c98a', w: 4 }) +
      oval(cx, cy, r * 0.3, r * 0.3 * 0.42, { fill: colour, ink: '#d9b77c', w: 4 })
    )
  }
  return (
    fill(v, '#c6e6ac', y) +
    cog(mid - 560, y + 150, 30, '#fdeccb', 0) +
    cog(mid + 470, y + 138, 24, '#fadcb6', 0.1) +
    cog(mid - 330, y + 560, 18, '#fadcb6', 0.06) +
    cog(mid + 330, y + 560, 20, '#fdeccb', 0.12) +
    cog(mid - 120, y + 930, 24, '#fdeccb', 0.05) +
    cog(mid + 560, y + 930, 18, '#fadcb6', 0)
  )
}

/** The Clock Tower and the Town Hall across the ring, standing on `y`, with trees and sky. */
export function skyline(v: View, y: number, size = 1): string {
  const [x, w] = across(v)
  const [t, h] = [x + w * 0.2, x + w * 0.79]
  const s = (d: number): number => d * size
  const at = (cx: number, px: number, py: number): string => `${n(cx + s(px))} ${n(y - s(py))}`
  return (
    sky(v, y) +
    trees(v, y, 1.15 * size) +
    // the tower: brick, its works on the wall, its face, the open belfry and the copper roof
    rect(t - s(62), y - s(318), s(124), s(322), 0, { fill: '#edbba6', w: 0 }) +
    rect(t - s(70), y - s(330), s(140), s(14), 0, { fill: '#fdf3e0', w: 0 }) +
    [-1, 1]
      .map((e) =>
        rect(t + e * s(48) - s(14), y - s(400), s(28), s(74), 0, { fill: '#edbba6', w: 0 }),
      )
      .join('') + // prettier-ignore
    path(`M${at(t, -16, 344)}Q${at(t, -16, 384)} ${at(t, 0, 384)}T${at(t, 16, 344)}Z`, {
      fill: '#f3cf80',
      w: 0,
    }) +
    path(`M${at(t, -84, 398)}L${at(t, 0, 505)}L${at(t, 84, 398)}Z`, { fill: '#93c6b6', w: 0 }) +
    oval(t, y - s(252), s(46), s(46), { fill: '#fffdf4', ink: '#93c6b6', w: s(9) }) +
    path(`M${at(t, 0, 252)}L${at(t, 0, 284)}M${at(t, 0, 252)}L${at(t, 20, 244)}`, {
      ink: '#a08474',
      w: s(5),
    }) +
    path(lying(t - s(14), y - s(150), s(36), 14, 1), { fill: '#f6d58c', w: 0 }) +
    path(lying(t + s(31), y - s(128), s(16), 7, 1, 0.3), { fill: '#f0b98c', w: 0 }) +
    // the Hall: brick with a white porch
    rect(h - s(170), y - s(168), s(340), s(172), 0, { fill: '#efc0ab', w: 0 }) +
    path(`M${at(h, -186, 162)}L${at(h, -150, 222)}L${at(h, 150, 222)}L${at(h, 186, 162)}Z`, {
      fill: '#c3ccd6',
      w: 0,
    }) +
    [-132, 132]
      .map((d) => rect(h + s(d) - s(20), y - s(128), s(40), s(66), 0, { fill: '#e3f2f8', w: 0 }))
      .join('') + // prettier-ignore
    rect(h - s(92), y - s(136), s(184), s(140), 0, { fill: '#f3d2c2', w: 0 }) +
    rect(h - s(22), y - s(92), s(44), s(96), 0, { fill: '#b5cfc6', w: 0 }) +
    [-80, -42, 42, 80]
      .map((d) => rect(h + s(d) - s(8), y - s(134), s(16), s(138), 0, { fill: '#fffaf0', w: 0 }))
      .join('') + // prettier-ignore
    path(`M${at(h, -108, 132)}L${at(h, 0, 196)}L${at(h, 108, 132)}Z`, { fill: '#fffaf0', w: 0 })
  )
}

/** The garden's round bed in the hub of its cog, seen from above: the paving, the lawns between its spokes, and good earth. */
export function bed(v: View, x: number, y: number, rx: number, ry: number): string {
  const k = ry / rx
  const [far, spokes] = [rx * 1.95, 5]
  const spoke = Array.from({ length: spokes }, (_, i) => {
    const a = (i / spokes) * Math.PI * 2 - Math.PI / 2 + 0.3
    const [c, s, w] = [Math.cos(a), Math.sin(a), 74]
    const at = (d: number, e: number): [number, number] => [
      x + (c * d - s * e) * 1,
      y + (s * d + c * e) * k,
    ]
    return path(line([at(rx, -w), at(far * 1.1, -w), at(far * 1.1, w), at(rx, w)]), {
      fill: '#fdeccb',
      w: 0,
    })
  }).join('')
  const tile = ['#8fcac3', '#fff8e6', '#eda999', '#fbdf95']
  const band = Array.from({ length: 56 }, (_, i) => {
    const [a, b] = [(i / 56) * Math.PI * 2, ((i + 0.88) / 56) * Math.PI * 2]
    const at = (t: number, d: number): [number, number] => [
      x + Math.cos(t) * rx * d,
      y + Math.sin(t) * ry * d,
    ]
    return path(line([at(a, 1.05), at(b, 1.05), at(b, 1.13), at(a, 1.13)]), {
      fill: tile[i % 4] ?? '',
      w: 0,
    })
  }).join('')
  return (
    fill(v, '#c9a884') +
    path(lying(x, y, rx * 2.35, 34, k, 0.05), { fill: '#fdeccb', ink: '#c9a06c', w: 5 }) +
    oval(x, y, far, far * k, { fill: '#bfe3a4', ink: '#a3c98a', w: 5 }) +
    spoke +
    oval(x, y, rx * 1.17, ry * 1.17, { fill: '#fdeccb', ink: '#d9b77c', w: 5 }) +
    band +
    oval(x, y, rx, ry, { fill: '#b98a5e', ink: '#8a5f3a', w: 6 }) +
    oval(x, y, rx * 0.8, ry * 0.8, { ink: '#a87a50', w: 5 }) +
    oval(x, y, rx * 0.52, ry * 0.52, { ink: '#a87a50', w: 5 })
  )
}

/** The Feed Barn and the paddock behind the dovecote, the grass from `y` down. */
export function farm(v: View, y: number): string {
  const [x, w] = across(v)
  const b = x + w * 0.2
  const p = (dx: number, dy: number): string => `${n(b + dx)} ${n(y - dy)}`
  const rail = { fill: '#fffdf6', ink: '#cdbfa6', w: 4 }
  return (
    sky(v, y) +
    trees(v, y, 1.2) +
    path(
      `M${p(-190, -4)}V${n(y - 170)}L${p(-150, 268)}L${p(0, 350)}L${p(150, 268)}L${p(190, 170)}V${n(y + 4)}Z`,
      { fill: '#eda493', w: 0 },
    ) + // prettier-ignore
    path(`M${p(-206, 160)}L${p(-160, 276)}L${p(0, 364)}L${p(160, 276)}L${p(206, 160)}`, {
      ink: '#fffaf0',
      w: 16,
    }) + // prettier-ignore
    rect(b - 66, y - 130, 132, 134, 0, { fill: '#cf8a72', w: 0 }) +
    path(`M${p(-66, 130)}H${n(b + 66)}V${n(y + 4)}M${p(-66, 130)}V${n(y + 4)}`, {
      ink: '#fffaf0',
      w: 10,
    }) + // prettier-ignore
    rect(b - 30, y - 262, 60, 62, 0, { fill: '#cf8a72', ink: '#fffaf0', w: 9 }) +
    fill(v, '#c3e6a6', y) +
    fill(v, '#cdeab2', y + 150) +
    rect(x, y - 44, w, 13, 0, rail) +
    rect(x, y - 14, w, 13, 0, rail) +
    Array.from({ length: Math.ceil(w / 120) }, (_, i) =>
      rect(x + 40 + i * 120, y - 62, 18, 74, 4, rail),
    ).join('') +
    Array.from({ length: 16 }, (_, i) => {
      const [tx, ty] = [
        x + ((i * 0.618) % 1) * w,
        y + 34 + ((i * 0.7548) % 1) * (v.bottom - y - 30),
      ]
      return v.bottom > y + 40
        ? path(`M${n(tx)} ${n(ty)}l-5 -12M${n(tx)} ${n(ty)}v-15M${n(tx)} ${n(ty)}l6 -11`, { ink: '#9ccf82', w: 4 }) // prettier-ignore
        : ''
    }).join('')
  )
}
