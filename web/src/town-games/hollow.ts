// What Halflife Hollow's games are drawn with up close: the cabinet in the Culture Room's wall, and the Timber Lab's bay (specs/town-games.md TG-28).
import { box as rect, INK, oval, path, word } from './draw.ts'
import { fill, grass } from './scene.ts'
import type { View } from './stage.ts'

const N = (v: number): string => v.toFixed(0)
const wide = (v: View): [x: number, w: number] => [v.left - 10, v.right - v.left + 20]

/** The layered rock under the rim, down to `y`, each layer a little uneven. */
function rock(v: View, y: number, high = 170): string {
  const [x, w] = wide(v)
  const layers = ['#f0d9b4', '#e8b9a0', '#e2a48b', '#f3e4cb', '#dc9a84']
  const step = high / layers.length
  return (
    fill(v, '#e8b9a0', v.top - 10, y) +
    fill(v, '#f4dcae', v.top - 10, y - high + 4) +
    layers
      .map((c, i) => {
        const top = y - high + i * step
        return path(
          `M${N(x)} ${N(top + (i % 2 ? 6 : -4))}Q${N(x + w * 0.3)} ${N(top - 9)} ${N(x + w * 0.55)} ${N(top + 3)}T${N(x + w)} ${N(top - 5)}V${N(y)}H${N(x)}Z`,
          { fill: c, w: 0 },
        )
      })
      .join('')
  )
}
/** Tall dark trees and round ones, standing on `y`. */
function cypresses(v: View, y: number): string {
  const [x, w] = wide(v)
  return Array.from({ length: Math.ceil(w / 210) + 1 }, (_, i) => {
    const cx = x + 60 + i * 210 + ((i * 67) % 50)
    return i % 3 === 1
      ? rect(cx - 7, y - 40, 14, 44, 0, { fill: '#b79a86', w: 0 }) +
          oval(cx, y - 84, 50, 50, { fill: '#b9cfa6', w: 0 }) +
          oval(cx - 10, y - 98, 30, 28, { fill: '#cadbb7', w: 0 })
      : rect(cx - 5, y - 20, 10, 24, 0, { fill: '#b79a86', w: 0 }) +
          path(
            `M${N(cx)} ${N(y - 190)}Q${N(cx + 34)} ${N(y - 70)} ${N(cx + 20)} ${N(y - 14)}H${N(cx - 20)}Q${N(cx - 34)} ${N(y - 70)} ${N(cx)} ${N(y - 190)}Z`,
            { fill: '#93b9a8', w: 0 },
          )
  }).join('')
}
/**
 * Inside the cabinet in the Culture Room's wall, its door open: the lit back wall down to `back`, and the wire shelf from there on.
 * Where the window is wide the open door is beside it, from `door` on; where it is tall, the shelf ends at `front` and the slats of
 * the cooler are under it.
 */
export function cabinet(v: View, back: number, { door, front }: { door?: number; front?: number }) {
  const [x, w] = wide(v)
  const [right, low] = [door ?? x + w, front ?? v.bottom + 10]
  const side = Math.max(x, -96) // its left side, where the window is wide enough to show it
  const mid = (side + right) / 2
  const shelf = (dx: number): number => mid + dx * 1.12
  const wires = Array.from({ length: 41 }, (_, i) => (i - 20) * 54)
    .filter((d) => mid + d > side - 60 && mid + d < right + 60)
    .map((d) => `M${N(mid + d)} ${N(back)}L${N(shelf(d))} ${N(low)}`)
    .join('')
  const glow = Math.min(v.top + 34, back - 34)
  return (
    fill(v, '#ffedc2', v.top - 10, back) +
    // the lamp, and its light on the wall
    rect(side + 40, glow - 20, right - side - 80, 74, 37, { fill: '#fff6dc', w: 0 }) +
    rect(side + 84, glow, right - side - 168, 22, 11, { fill: '#ffffff', w: 0 }) +
    // under the shelf it is dimmer, and the wires lie over that
    rect(x, back, w, low - back, 0, { fill: '#f3e2bb', w: 0 }) +
    path(wires, { ink: '#ccd3d6', w: 11 }) +
    path(wires, { ink: '#eef2f2', w: 3 }) +
    [back + 5, back + (low - back) * 0.34, back + (low - back) * 0.72]
      .map(
        (y) =>
          rect(x, y - 7, w, 14, 0, { fill: '#c0c9ce', w: 0 }) +
          rect(x, y - 5, w, 4, 0, { fill: '#eef2f2', w: 0 }),
      )
      .join('') +
    (side > x
      ? // the cabinet's side, its teal frame, and the old stone of the arch round it
        path(
          `M${N(side)} ${N(v.top - 10)}V${N(back)}L${N(side - 60)} ${N(low)}H${N(x)}V${N(v.top - 10)}Z`,
          {
            fill: '#f7dfa9',
            w: 0,
          },
        ) +
        path(`M${N(side)} ${N(v.top - 10)}V${N(back)}L${N(side - 60)} ${N(low)}`, {
          ink: '#e4c88e',
          w: 6,
        }) +
        rect(x, v.top - 10, Math.max(0, side - 76 - x), v.bottom - v.top + 20, 0, {
          fill: '#8fcac2',
          w: 0,
        }) +
        rect(x, v.top - 10, Math.max(0, side - 104 - x), v.bottom - v.top + 20, 0, {
          fill: '#efe5d6',
          w: 0,
        }) +
        path(
          Array.from(
            { length: 9 },
            (_, i) => `M${N(x)} ${N(v.top + 60 + i * 120)}H${N(side - 106)}`,
          )
            .filter(() => side - 106 > x)
            .join(''),
          { ink: '#dccfbd', w: 5 },
        )
      : '') +
    (door === undefined
      ? ''
      : // the inside of the door: enamel, with the soft teal seal round its edge
        rect(door, v.top - 10, x + w - door, v.bottom - v.top + 20, 0, { fill: '#e3d3ae', w: 0 }) +
        rect(door + 14, v.top - 30, x + w, v.bottom - v.top + 60, 30, { fill: '#8fcac2', w: 0 }) +
        rect(door + 30, v.top - 30, x + w, v.bottom - v.top + 60, 20, { fill: '#f6eedc', w: 0 })) +
    (front === undefined
      ? ''
      : rect(x, front, w, v.bottom - front + 10, 0, { fill: '#f6eedc', w: 0 }) +
        rect(x, front, w, 18, 0, { fill: '#c0c9ce', w: 0 }) +
        rect(x, front + 3, w, 5, 0, { fill: '#eef2f2', w: 0 }) +
        rect(v.left + 26, front + 236, v.right - v.left - 52, 400, 26, { fill: '#a9d6cf', w: 0 }) +
        path(
          Array.from(
            { length: 9 },
            (_, i) => `M${N(v.left + 60)} ${N(front + 270 + i * 34)}H${N(v.right - 60)}`,
          ).join(''),
          { ink: '#8fc4bc', w: 8 },
        ))
  )
}
/** A dial with how cool it is in there. */
export const dial = (x: number, y: number, r: number): string => {
  const at = (deg: number, f: number): string => {
    const a = (deg * Math.PI) / 180
    return `${N(x + Math.sin(a) * r * f)} ${N(y - Math.cos(a) * r * f)}`
  }
  return (
    oval(x, y, r, r, { fill: '#fffaf0', ink: '#6f7d8c', w: 5 }) +
    path(`M${at(-120, 0.8)}A${N(r * 0.8)} ${N(r * 0.8)} 0 0 1 ${at(-20, 0.8)}`, {
      ink: '#7fc0cc',
      w: 7,
    }) +
    path(`M${N(x)} ${N(y)}L${at(-55, 0.68)}`, { ink: '#d9705a', w: 5 }) +
    oval(x, y, 4.5, 4.5, { fill: '#6f7d8c', w: 0 }) +
    word(x, y + r * 0.68, r * 0.6, '18°C', '#4a5568')
  )
}
/**
 * Inside the Timber Lab's open bay: its back wall down to `y`, the gym floor from there on, the open side with the rock beyond on the
 * left, and the shop's own wall from `shop` on. The floor ends at `front`, where the window is tall, with the grass before it.
 */
export function bay(v: View, y: number, shop: number, front = v.bottom + 20): string {
  const [x, w] = wide(v)
  const post = Math.max(x - 60, -78)
  const ups = (from: number, to: number, step: number, end: number): string =>
    Array.from(
      { length: Math.max(0, Math.floor((to - from) / step)) },
      (_, i) => `M${N(from + (i + 1) * step)} ${N(v.top - 10)}V${N(end)}`,
    ).join('')
  const eave = v.top + 30
  const panel = (at: number, high: number, long: number, c: string, l: string): string =>
    path(`M${N(at)} ${N(y + 8)}l${N(-26)} ${N(-high)}h${N(long)}l26 ${N(high)}Z`, {
      fill: c,
      ink: l,
      w: 5,
    }) +
    path(
      [1, 2, 3]
        .map((i) => `M${N(at + (long * i) / 4)} ${N(y + 4)}l${N(-26)} ${N(8 - high)}`)
        .join(''),
      { ink: l, w: 3 },
    )
  const row = 26
  const planks = Array.from({ length: Math.ceil((front - y) / row) }, (_, i) => {
    const top = y + i * row
    const joints = Array.from({ length: Math.ceil(w / 300) + 1 }, (_, n) => {
      const at = x + n * 300 + ((i * 137) % 300)
      return `M${N(at)} ${N(top)}V${N(Math.min(front, top + row))}`
    }).join('')
    return `M${N(x)} ${N(top)}H${N(x + w)}${joints}`
  }).join('')
  return (
    rock(v, y - 26, 190) +
    grass(v, y - 30, '#c3d3a4') +
    cypresses({ ...v, right: post - 120 }, y - 20) +
    // the back wall
    rect(post, v.top - 10, shop - post, y - v.top + 10, 0, { fill: '#e3cdb6', w: 0 }) +
    path(ups(post, shop, 62, y), { ink: '#d6bca2', w: 4 }) +
    panel(shop - 118, 330, 104, '#d8bba5', '#c7a48c') +
    panel(shop - 226, 306, 104, '#ecd3a6', '#dcbd8a') +
    panel(shop - 330, 280, 100, '#cfd9da', '#b9c7ca') +
    // the shop's own wall
    rect(shop, v.top - 10, x + w - shop, y - v.top + 10, 0, { fill: '#d3b49d', w: 0 }) +
    path(ups(shop, x + w, 48, y), { ink: '#c5a289', w: 4 }) +
    rect(shop, y - 46, x + w - shop, 48, 0, { fill: '#e6dccf', w: 0 }) +
    path(`M${N(shop)} ${N(v.top - 10)}V${N(y)}`, { ink: '#b99680', w: 6 }) +
    // the floor: maple, varnished, with the court's lines painted on
    rect(x, y, w, front - y, 0, { fill: '#f6dcab', w: 0 }) +
    path(planks, { ink: '#ebcb93', w: 3 }) +
    path(`M${N(shop - 520)} ${N(y)}Q${N(shop - 300)} ${N(y + 46)} ${N(shop - 60)} ${N(y)}`, {
      ink: '#fffdf6',
      w: 9,
    }) +
    rect(x, y - 5, w, 9, 0, { fill: '#cfae86', w: 0 }) +
    // the outer post, and the eave with its shingles
    rect(post, v.top - 10, 40, y - v.top + 24, 0, { fill: '#c9a686', w: 0 }) +
    path(`M${N(post + 40)} ${N(v.top + 150)}L${N(post + 130)} ${N(eave)}`, {
      ink: '#c9a686',
      w: 22,
    }) +
    Array.from({ length: Math.ceil(w / 92) }, (_, i) =>
      rect(x + i * 92, v.top - 40, 88, eave - v.top + 40 + (i % 2) * 7, 6, {
        fill: i % 2 ? '#d9a888' : '#e2b595',
        w: 0,
      }),
    ).join('') +
    (front < v.bottom
      ? rect(x, front, w, 20, 0, { fill: '#d8ae78', w: 0 }) + grass(v, front + 20, '#c3d3a4')
      : '')
  )
}

/** An amoeba about 28 across, its middle at 0. How it bulges goes by which one it is. */
export function amoeba(i: number, mood: 'ok' | 'glad' = 'ok'): string {
  const bulge = (n: number): number => 13 + 2.6 * Math.sin(i * 2.3 + n * 1.9)
  const points = Array.from({ length: 7 }, (_, n) => {
    const [a, r] = [(n / 7) * Math.PI * 2, bulge(n)]
    return [Math.cos(a) * r, Math.sin(a) * r] as const
  })
  const mid = (n: number): string => {
    const [a, b] = [points[n % 7] ?? [0, 0], points[(n + 1) % 7] ?? [0, 0]]
    return `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`
  }
  const body = points
    .map((_, n) => {
      const p = points[(n + 1) % 7] ?? [0, 0]
      return `Q${p[0].toFixed(1)} ${p[1].toFixed(1)} ${mid(n + 1)}`
    })
    .join('')
  return (
    path(`M${mid(0)}${body}Z`, { fill: '#7cc7a6', ink: '#256350', w: 2.2 }) +
    oval(2, 5, 3.6, 3, { fill: '#4fa283', w: 0 }) +
    (mood === 'glad'
      ? path('M-6.500 -2q2 -3.400 4 0M2.500 -2q2 -3.400 4 0', { ink: INK, w: 1.6 })
      : oval(-4.4, -2.6, 1.5, 1.9, { fill: INK, w: 0 }) +
        oval(4.4, -2.6, 1.5, 1.9, { fill: INK, w: 0 }))
  )
}
/** A dropper pointing down, its tip at 0. */
export const dropper = (): string =>
  path('M-3 0L-10 -34V-150H10V-34L3 0Z', { fill: '#e9f4f4', w: 4 }) +
  rect(-15, -162, 30, 18, 5, { fill: '#8c97a8', w: 4 }) +
  path('M-15 -162Q-26 -212 0 -226Q26 -212 15 -162Z', { fill: '#d9705a', w: 4 }) +
  path('M-5 -48V-130', { ink: '#ffffff', w: 4 })
