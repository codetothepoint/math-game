// The three sticks' pieces (specs/games/w04-fairgrounds.md FF-201 to FF-204): giant vegetables, measuring sticks and their rack, and
// a mouse who looks after the tip.
import { box as rect, INK, oval, path } from '../draw.ts'
import { bunting, lawn, n, tents, text } from '../fair.ts'
import { fill } from '../scene.ts'
import type { View } from '../stage.ts'

export const VEGETABLES = ['carrot', 'cucumber', 'leek'] as const
/** A vegetable lying along from 0 to `w`, its tip exactly there, `r` high each way at its thickest. What grows at its other end
 *  is before 0. */
export function vegetable(kind: number, w: number, r: number): string {
  const p = (x: number, y: number): string => `${n(x * w)} ${n(y * r)}`
  const shadow = oval(w / 2, r * 0.98, w / 2 + 6, r * 0.24, { fill: 'rgba(70,40,20,.22)', w: 0 })
  const many = Math.max(2, Math.round(w / 95))
  if (kind === 0) {
    const leaf = (turn: number, long: number, c: string): string =>
      `<g transform="rotate(${String(turn)})">${path(`M4 0Q${n(-long * 0.4)} -13 ${n(-long)} -6Q${n(-long * 0.86)} 0 ${n(-long)} 7Q${n(-long * 0.4)} 13 4 0Z`, { fill: c, ink: '#1d4d24', w: 4.5 })}</g>` // prettier-ignore
    return (
      shadow +
      leaf(-24, 50, '#4fae54') +
      leaf(24, 48, '#4fae54') +
      leaf(0, 56, '#6cc766') +
      path(
        `M0 ${n(-r * 0.8)}C${p(0.3, -1.16)} ${p(0.72, -0.72)} ${p(1, 0)}C${p(0.72, 0.72)} ${p(0.3, 1.16)} 0 ${n(r * 0.8)}Q-13 0 0 ${n(-r * 0.8)}Z`,
        { fill: '#f58b36', ink: '#7a3a0c', w: 5.5 },
      ) + // prettier-ignore
      path(`M${p(0.04, -0.52)}C${p(0.3, -0.86)} ${p(0.55, -0.62)} ${p(0.8, -0.24)}`, {
        ink: '#ffb978',
        w: 7,
      }) + // prettier-ignore
      Array.from({ length: many }, (_, i) => {
        const x = (i + 0.7) / (many + 0.9)
        const y = (i % 2 ? 0.86 : -0.86) * (1 - x * x) * r
        return path(`M${n(x * w)} ${n(y)}q${n(i % 2 ? -7 : 7)} ${n(-y * 0.42)} 0 ${n(-y * 0.72)}`, { ink: '#c9641b', w: 4.5 }) // prettier-ignore
      }).join('')
    )
  }
  if (kind === 1) {
    const e = Math.min(r * 0.92, w * 0.42)
    return (
      shadow +
      path('M4 0Q-22 2 -30 -16', { w: 14 }) +
      path('M4 0Q-22 2 -30 -16', { ink: '#8cbf5a', w: 6 }) +
      path(`M${n(e)} ${n(-r * 0.9)}Q${n(w / 2)} ${n(-r)} ${n(w - e)} ${n(-r * 0.86)}C${n(w - e * 0.3)} ${n(-r * 0.78)} ${n(w)} ${n(-r * 0.4)} ${n(w)} 0C${n(w)} ${n(r * 0.4)} ${n(w - e * 0.3)} ${n(r * 0.78)} ${n(w - e)} ${n(r * 0.86)}Q${n(w / 2)} ${n(r)} ${n(e)} ${n(r * 0.9)}C0 ${n(r * 0.8)} 0 ${n(-r * 0.8)} ${n(e)} ${n(-r * 0.9)}Z`, { fill: '#4fa653', ink: '#1d4d24', w: 5.5 }) + // prettier-ignore
      path(`M${n(e)} ${n(-r * 0.5)}H${n(w - e)}M${n(e * 0.9)} ${n(r * 0.1)}H${n(w - e * 0.9)}M${n(e)} ${n(r * 0.6)}H${n(w - e)}`, { ink: '#8fd283', w: 6, more: 'stroke-dasharray="26 15"' }) + // prettier-ignore
      Array.from({ length: many * 2 }, (_, i) => oval(((i + 0.5) / (many * 2)) * (w - 40) + 20, (i % 2 ? 0.34 : -0.2) * r, 3, 3, { fill: '#2f7a3a', w: 0 })).join('') // prettier-ignore
    )
  }
  const white = Math.min(w * 0.42, 260)
  const root = [-9, 0, 9].map((y) => `M0 ${String(y)}q-18 ${String(y * 0.8)} -34 ${String(y * 1.5 + 3)}`).join('') // prettier-ignore
  const fan = w - Math.min(w * 0.46, 210)
  const leaf = (y: number, c: string, top: number): string =>
    path(`M${n(fan)} ${n(-r * 0.42)}Q${n((fan + w * top) / 2)} ${n(y - r * 0.34)} ${n(w * top)} ${n(y)}Q${n((fan + w * top) / 2)} ${n(y + r * 0.44)} ${n(fan)} ${n(r * 0.42)}Z`, { fill: c, ink: '#1d4d24', w: 5 }) // prettier-ignore
  return (
    shadow +
    path(root, { ink: '#8a7650', w: 7 }) +
    path(root, { ink: '#f4ecd0', w: 3 }) +
    leaf(-r * 0.86, '#4f9f52', 0.95) +
    leaf(r * 0.86, '#4f9f52', 0.95) +
    path(
      `M8 ${n(-r * 0.6)}H${n(fan)}Q${n(fan + 30)} 0 ${n(fan)} ${n(r * 0.6)}H8Q-12 0 8 ${n(-r * 0.6)}Z`,
      { fill: '#8ecb78', ink: '#1d4d24', w: 5 },
    ) + // prettier-ignore
    leaf(0, '#6fbb63', 1) +
    path(
      `M8 ${n(-r * 0.6)}H${n(white)}Q${n(white + 26)} 0 ${n(white)} ${n(r * 0.6)}H8Q-12 0 8 ${n(-r * 0.6)}Z`,
      { fill: '#fdfbea', ink: '#1d4d24', w: 5 },
    ) + // prettier-ignore
    path(`M14 ${n(-r * 0.24)}H${n(white * 0.9)}M14 ${n(r * 0.2)}H${n(white * 0.94)}`, {
      ink: '#dfe3bd',
      w: 5,
    }) + // prettier-ignore
    path(`M${n(white + 34)} 0H${n(w - 24)}`, { ink: '#3f8a46', w: 4 })
  )
}

/** Its colors: light, dark, and the writing on it. */
export const LOOKS = [
  ['#ec6a52', '#b63a25', '#ffffff'],
  ['#3fada3', '#1f746c', '#ffffff'],
  ['#ffd04d', '#c98f12', INK],
] as const
/** A measuring stick with nothing marked on it, from 0, 0: its wood, and what is written on it, apart, so that a line can go between.
 *  `way` puts an arrow on it; its name is on it, or beside it on that side. */
export function stick(
  which: number,
  feet: string,
  w: number,
  h: number,
  way: 1 | -1 | 0,
  beside: 1 | -1 | 0,
  lifted = false,
): readonly [wood: string, words: string] {
  const [light, dark, ink] = LOOKS[which] ?? LOOKS[0]
  const deep = lifted ? 14 : 6
  const wood =
    (lifted ? rect(8, 20, w - 4, h, 12, { fill: 'rgba(60,35,15,.28)', w: 0 }) : '') +
    rect(2.5, deep > 6 ? 6 : deep, w - 5, h - 2, 11, { fill: dark, w: 5 }) +
    rect(2.5, 0, w - 5, h - 7, 11, { fill: light, w: 5 }) +
    path(`M14 ${n(h * 0.16)}H${n(w - 14)}`, { ink: 'rgba(255,255,255,.45)', w: 6 }) +
    (w > 130
      ? oval(17, h * 0.45, 5, 5, { fill: dark, w: 3 }) +
        oval(w - 17, h * 0.45, 5, 5, { fill: dark, w: 3 })
      : '')
  const mid = h * 0.45
  /** Its name where it goes: along it, or over the arrow where it is short. */
  const along = w > 180
  const size = Math.min(along ? 36 : 32, h * (way && !along ? 0.36 : 0.5), (w - (w > 130 ? 52 : 14)) / (feet.length * 0.56)) // prettier-ignore
  const arrow = (x: number, y: number, k: number): string => {
    const s = way * k
    return path(`M${n(x - 20 * s)} ${n(y - 6 * k)}H${n(x + 3 * s)}V${n(y - 15 * k)}L${n(x + 23 * s)} ${n(y)}L${n(x + 3 * s)} ${n(y + 15 * k)}V${n(y + 6 * k)}H${n(x - 20 * s)}Z`, { fill: '#fffdf6', w: 4 }) // prettier-ignore
  }
  const named = !beside
  const out = (c: string): string => text(beside > 0 ? w + 12 : -12, mid + 11, 32, feet, c, beside > 0 ? 'start' : 'end') // prettier-ignore
  const name =
    !way && named && w < 90
      ? // too narrow for a line of its own: its number over its foot
        text(w / 2, h * 0.42, h * 0.42, feet.slice(0, 1), ink) +
        text(w / 2, h * 0.75, Math.min(h * 0.32, (w - 12) / 2.3), feet.slice(2), ink)
      : named
        ? text(w / 2, (way && !along ? h * 0.33 : mid) + size * 0.34, size, feet, ink)
        : `<g stroke="#fff6dc" stroke-width="9" stroke-linejoin="round">${out('#fff6dc')}</g>${out(INK)}`
  const k = Math.min(1, (w - 10) / 46)
  return [
    wood,
    name +
      (way
        ? along && named
          ? arrow(way > 0 ? w - 54 : 54, mid, 1.05)
          : arrow(w / 2, named ? h * 0.66 : mid, named ? Math.min(k, h / 88) : k)
        : ''),
  ]
}
/** Where a stick can go: its outline, and the way it would go. */
export function place(w: number, h: number, way: 1 | -1 | 0, best: boolean): string {
  const s = way * Math.min(1, w / 50)
  return (
    rect(3, 2, w - 6, h - 5, 12, {
      fill: best ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.4)',
      ink: best ? '#1f746c' : '#8a6a42',
      w: best ? 6 : 4.5,
      more: 'stroke-dasharray="13 9"',
    }) +
    (way
      ? path(`M${n(w / 2 - 14 * s)} ${n(h / 2 - 17)}L${n(w / 2 + 12 * s)} ${n(h / 2 - 1)}L${n(w / 2 - 14 * s)} ${n(h / 2 + 15)}`, { ink: best ? '#1f746c' : '#a98a5e', w: best ? 9 : 7 }) // prettier-ignore
      : '')
  )
}

/** How wide each word's tag is, to the size of its letters. */
export const TAG = { back: 3.1, forward: 4.8 } as const
/** The word for the way an outline goes, on a tag across its edge: from `x` on, its middle at `y`. */
export function tag(
  word: keyof typeof TAG,
  x: number,
  y: number,
  size: number,
  best: boolean,
): string {
  const [w, h] = [TAG[word] * size, size * 1.36]
  return (
    rect(x, y - h / 2, w, h, h * 0.4, { fill: best ? '#1f746c' : '#fffaf0', w: 3.5 }) +
    text(x + w / 2, y + size * 0.33, size, word, best ? '#ffffff' : INK)
  )
}

/** The mouse in a straw hat, feet at 0, 0, looking left at the tip, about 58 high. `up`: it holds up its arms. */
export function mouse(glad: boolean): string {
  const arm = glad ? 'M-9 -24L-20 -38M9 -24L20 -38' : 'M-9 -23L-23 -21M9 -22L15 -12'
  return (
    path('M10 -6Q30 2 28 -14', { w: 7 }) +
    path('M10 -6Q30 2 28 -14', { ink: '#e9b3ad', w: 3 }) +
    path('M-6 -4h-6M7 -4h-6', { w: 7 }) +
    path(arm, { w: 9 }) +
    path(arm, { ink: '#c3bbb6', w: 4.5 }) +
    path('M-12 -5Q-14 -28 0 -28T12 -5Q0 0 -12 -5Z', { fill: '#4b8fdc', w: 3.8 }) +
    oval(-13, -44, 8, 8.5, { fill: '#c3bbb6', w: 3.5 }) +
    oval(13, -44, 8, 8.5, { fill: '#c3bbb6', w: 3.5 }) +
    path('M-17 -32Q-12 -47 2 -46Q15 -45 14 -33Q13 -24 0 -24Q-12 -24 -17 -32Z', {
      fill: '#d5cec9',
      w: 3.8,
    }) + // prettier-ignore
    oval(-17, -32, 3, 2.7, { fill: '#e58c8c', w: 2 }) +
    (glad
      ? path('M-10 -35q3 -5 6 0M2 -35q3 -5 6 0', { w: 2.8 })
      : oval(-7, -36, 2.2, 3, { fill: INK, w: 0 }) + oval(4, -36, 2.2, 3, { fill: INK, w: 0 })) +
    path(glad ? 'M-10 -30q4 5 8 0' : 'M-10 -29q3 2 6 0', { w: 2.4 }) +
    path('M-11 -44Q-9 -58 1 -58T13 -44Z', { fill: '#f0cf7a', w: 3.5 }) +
    path('M-10 -47H12', { ink: '#e4573d', w: 4 }) +
    path('M-21 -43Q1 -51 23 -43Q1 -38 -21 -43Z', { fill: '#f0cf7a', w: 3.5 })
  )
}

/** Behind and under it: the tents across the lawn, the table's top at `table` with its cloth down to `ground`, the sand where the
 *  sticks are laid, and the lawn from `foot` on. */
export function behind(v: View, table: number, ground: number, foot: number): string {
  const [x, w] = [v.left - 10, v.right - v.left + 20]
  const high = table - v.top
  const size = Math.max(0.42, Math.min(1.35, high / 330))
  const cloth = Array.from({ length: Math.ceil(w / 44) }, (_, i) =>
    i % 2 ? rect(x + i * 44, table, 44, ground - table, 0, { fill: '#f3ddd2', w: 0 }) : '',
  ).join('')
  const straw = Array.from({ length: 30 }, (_, i) => {
    const [sx, sy] = [x + ((i * 0.618) % 1) * w, ground + 22 + ((i * 0.7548) % 1) * (foot - ground - 40)] // prettier-ignore
    const a = i * 2.4
    return path(`M${n(sx)} ${n(sy)}l${n(Math.cos(a) * 17)} ${n(Math.sin(a) * 7)}`, { ink: i % 2 ? '#dcbf80' : '#f9ecc6', w: 5 }) // prettier-ignore
  }).join('')
  return (
    tents(v, table - 34 * size, size) +
    lawn(v, table - 34 * size) +
    (high > 200 ? bunting(x, v.top + 44, w, 34) : '') +
    fill(v, '#f3dca9', ground, foot) +
    straw +
    fill(v, '#fffaf0', table, ground) +
    cloth +
    rect(x, table - 26, w, 30, 0, { fill: '#f7ead0', ink: '#b99a70', w: 4 }) +
    rect(x, ground - 5, w, 8, 0, { fill: '#cfa877', w: 0 }) +
    lawn(v, foot)
  )
}
/** The rack the sticks lie on. */
export const rack = (x: number, y: number, w: number, h: number): string =>
  rect(x, y + 7, w, h, 16, { fill: '#8a5426', w: 5.5 }) +
  rect(x, y, w, h, 16, { fill: '#c98d4c', w: 5.5 }) +
  path(`M${n(x + 18)} ${n(y + h * 0.12)}H${n(x + w - 18)}`, { ink: '#e0ac6c', w: 5 })
/** Where a stick lies on it, while it is somewhere else. */
export const hollow = (x: number, y: number, w: number, h: number): string =>
  rect(x + 2, y, w - 4, h - 3, 12, { fill: '#a36a33', ink: '#7a4a1e', w: 4 })
