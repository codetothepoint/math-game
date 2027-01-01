// What Bouncing light is drawn with (specs/games/w04-compass-point.md CO-201 to CO-205): the chalk knoll with its hollow, the lamp, the
// light, mirrors, rocks, crystals and the cave.
import { box as rect, INK, line, oval, path } from '../draw.ts'
import { n } from '../fair.ts'
import { fill } from '../scene.ts'
import type { View } from '../stage.ts'
import type { Critter } from './critters.ts'

export type Spot = readonly [x: number, y: number]
const g = (x: number, y: number, k: number, s: string, more = ''): string =>
  `<g transform="translate(${n(x)} ${n(y)}) scale(${k.toFixed(3)})${more}">${s}</g>`
const some = (i: number, by = 0.618): number => (i * by) % 1

/** The knoll on the headland from close by: chalk in bands with the grass hanging over it, the sea behind, and turf at its foot. */
export function knoll(v: View, top: number, foot: number): string {
  const [x, w] = [v.left - 10, v.right - v.left + 20]
  const band = (y: number, colour: string): string =>
    path(`M${n(x)} ${n(y)}${Array.from({ length: Math.ceil(w / 120) }, (_, i) => `q60 ${n(i % 2 ? 9 : -9)} 120 0`).join('')}V${n(foot + 20)}H${n(x)}Z`, { fill: colour, w: 0 }) // prettier-ignore
  const bands = Array.from({ length: Math.ceil((foot - top) / 84) }, (_, i) => band(top + 20 + i * 84, i % 2 ? '#fdf8ea' : '#f1e8d3')).join('') // prettier-ignore
  const cracks = Array.from({ length: 26 }, (_, i) => {
    const [cx, cy] = [x + some(i + 1) * w, top + 50 + some(i + 1, 0.7548) * (foot - top - 60)]
    return path(`M${n(cx)} ${n(cy)}l${n(10 + (i % 3) * 7)} ${n(i % 2 ? 6 : -5)}`, { ink: '#dccfb2', w: 4 }) // prettier-ignore
  }).join('')
  const hang = Array.from({ length: Math.ceil(w / 46) + 1 }, (_, i) => {
    const l = 20 + some(i + 2, 0.414) * 26
    return `l14 ${n(l)}q9 8 16 -4l16 ${n(-l + 4)}`
  }).join('')
  const blades = Array.from({ length: Math.ceil(w / 30) }, (_, i) => path(`M${n(x + i * 30)} ${n(top - 2)}l-4 -11M${n(x + i * 30)} ${n(top - 2)}l5 -14`, { ink: '#8ec977', w: 4 })).join('') // prettier-ignore
  const turf = Array.from({ length: 24 }, (_, i) => {
    const [tx, ty] = [x + some(i + 4) * w, foot + 14 + some(i + 4, 0.7548) * Math.max(10, v.bottom - foot - 20)] // prettier-ignore
    return i % 4
      ? path(`M${n(tx)} ${n(ty)}l-5 -11M${n(tx)} ${n(ty)}v-14M${n(tx)} ${n(ty)}l6 -10`, { ink: '#8ac873', w: 4 }) // prettier-ignore
      : oval(tx, ty, 5, 5, { fill: '#fffdf4', w: 0 }) + oval(tx, ty, 2.2, 2.2, { fill: '#f7d774', w: 0 }) // prettier-ignore
  }).join('')
  return (
    fill(v, '#c6e9f6') +
    fill(v, '#93cde6', top - 46, top + 30) +
    [0.1, 0.34, 0.52, 0.78, 0.93]
      .map((f, i) =>
        path(`M${n(x + w * f)} ${n(top - 32 + (i % 2) * 14)}q9 -7 18 0t18 0`, {
          ink: '#dff3fa',
          w: 4,
        }),
      )
      .join('') + // prettier-ignore
    bands +
    cracks +
    blades +
    path(`M${n(x)} ${n(top - 6)}${hang}H${n(x + w)}V${n(top - 6)}Z`, { fill: '#a5d48c', w: 0 }) + // prettier-ignore
    fill(v, '#b9e09f', foot) +
    path(
      `M${n(x)} ${n(foot + 2)}${Array.from({ length: Math.ceil(w / 60) }, (_, i) => `q15 ${n(-18 - (i % 3) * 7)} 30 0t30 0`).join('')}V${n(foot + 30)}H${n(x)}Z`,
      { fill: '#b9e09f', w: 0 },
    ) + // prettier-ignore
    turf
  )
}

/** The dark hollow in the chalk that the light bounces about in: so many places across and down, its corner at x, y. */
export function hollow(x: number, y: number, across: number, down: number, k: number): string {
  const [w, h] = [across * k, down * k]
  const rim = (by: number, jig: number, turn: number): string => {
    const p: Spot[] = []
    const side = (x0: number, y0: number, x1: number, y1: number): void => {
      const many = Math.round(Math.hypot(x1 - x0, y1 - y0) / 62)
      for (let i = 0; i < many; i++) {
        const t = (i + 0.5) / many
        const out = by + (some(p.length + turn, 0.618) - 0.5) * jig
        const [nx, ny] = [Math.sign(y1 - y0), -Math.sign(x1 - x0)]
        p.push([x0 + (x1 - x0) * t + nx * out, y0 + (y1 - y0) * t + ny * out])
      }
      // round the corner at its end
      const [ux, uy] = [Math.sign(x1 - x0), Math.sign(y1 - y0)]
      p.push([x1 + uy * by - ux * 7, y1 - ux * by - uy * 7], [x1 + ux * by + uy * (by - 11), y1 + uy * by - ux * (by - 11)]) // prettier-ignore
    }
    side(x, y, x + w, y)
    side(x + w, y, x + w, y + h)
    side(x + w, y + h, x, y + h)
    side(x, y + h, x, y)
    return line(p)
  }
  const floor: string[] = []
  for (let i = 0; i < across; i++)
    for (let j = 0; j < down; j++)
      floor.push(rect(x + i * k + 2.5, y + j * k + 2.5, k - 5, k - 5, k * 0.17, { fill: (i + j) % 2 ? '#545f90' : '#5d699b', w: 0 })) // prettier-ignore
  return (
    `<g transform="translate(0 7)">${path(rim(17, 9, 3), { fill: '#b9ab8c', ink: INK, w: 6 })}</g>` +
    path(rim(17, 9, 3), { fill: '#fdf8ea', ink: INK, w: 6 }) +
    path(rim(6, 4, 9), { fill: '#414b78', ink: '#8d8168', w: 5 }) +
    floor.join('')
  )
}

/** A boulder, in one of three shapes, its middle at x, y, in a place k wide. */
export const rock = (x: number, y: number, k: number, kind: number): string =>
  g(x, y, k / 82, [
      path('M-33 27Q-41 -4 -20 -21Q0 -37 21 -20Q40 -2 33 27Q0 34 -33 27Z', { fill: '#b7aebd', w: 5 }) + path('M-24 20Q-29 -3 -14 -16Q-6 -23 4 -24', { ink: '#d9d2dd', w: 6 }) + path('M8 6l12 7M14 -8l7 4', { ink: '#8d8397', w: 4 }), // prettier-ignore
      path('M-35 25Q-36 -14 -9 -29Q22 -31 35 2Q38 20 31 28Q0 33 -35 25Z', { fill: '#a9a3b6', w: 5 }) + path('M-26 17Q-25 -9 -7 -20', { ink: '#cfcadb', w: 6 }) + path('M6 -12q9 1 14 11M-4 12l10 3', { ink: '#7f788f', w: 4 }), // prettier-ignore
      path('M-36 28Q-36 4 -20 2Q-22 -26 4 -28Q26 -28 24 -4Q38 0 36 28Q0 34 -36 28Z', { fill: '#beb3b8', w: 5 }) + path('M-12 -6Q-12 -18 4 -19', { ink: '#e2d9dc', w: 6 }) + path('M-20 2Q-8 2 -4 14M24 -4Q12 -2 10 8', { ink: '#8f8389', w: 4 }), // prettier-ignore
    ][kind % 3] ?? '') // prettier-ignore

/** A crystal, in a place k wide; `on`: the light is in it. */
export const crystal = (x: number, y: number, k: number, on: boolean, turn = 0): string =>
  (on ? oval(x, y, k * 0.56, k * 0.56, { fill: 'rgba(150,240,255,.28)', w: 0 }) + Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + turn; return path(`M${n(x + Math.cos(a) * k * 0.45)} ${n(y + Math.sin(a) * k * 0.45)}L${n(x + Math.cos(a) * k * (i % 2 ? 0.54 : 0.62))} ${n(y + Math.sin(a) * k * (i % 2 ? 0.54 : 0.62))}`, { ink: '#d6fbff', w: 4 }) }).join('') : '') + // prettier-ignore
  `<g data-crystal="${on ? 'lit' : 'dark'}" transform="translate(${n(x)} ${n(y)}) scale(${(k / 82).toFixed(3)})">${
    path('M0 -33L22 -9L11 30H-11L-22 -9Z', { fill: on ? '#8ff0ff' : '#5b87b4', w: 5 }) +
    path('M-22 -9L0 -33L-7 -9Z', { fill: on ? '#e2fdff' : '#86aed3', w: 0 }) +
    path('M7 -9L22 -9L11 30L2 30Z', { fill: on ? '#57cfe8' : '#3f6a98', w: 0 }) +
    path('M-22 -9H22M0 -33L-7 -9L-2 30M0 -33L7 -9L2 30', { w: 2.6 }) +
    path('M0 -33L22 -9L11 30H-11L-22 -9Z', { w: 5 })
  }</g>`

/** The cave: an arch of chalk with the dark in it, and two eyes, till it is lit. `blink`: 0 open, 1 shut. */
export function cave(
  x: number,
  y: number,
  k: number,
  who: Critter,
  { lit = 0, blink = 0, look = [0, 0] as Spot, shake = 0, out = 0 } = {},
): string {
  // prettier-ignore
  const [apart, high, size, colour] = who.eyes
  const eyes = [-1, 1]
    .map(
      (s) =>
        oval(s * apart * 0.5 + shake, 30 - high * 0.94, size, Math.max(1, size * 1.15 * (1 - blink)), { fill: colour, w: 0 }) + // prettier-ignore
        (blink > 0.6
          ? ''
          : oval(
              s * apart * 0.5 + shake + look[0] * size * 0.4,
              30 - high * 0.94 + look[1] * size * 0.4,
              size * 0.48,
              size * 0.62,
              { fill: '#1d1426', w: 0 },
            )),
    ) // prettier-ignore
    .join('')
  return g(
    x,
    y,
    k / 82,
    (lit ? oval(0, 2, 58, 52, { fill: `rgba(255,214,96,${(0.55 * lit).toFixed(2)})`, w: 0 }) : '') +
      // whoever comes out stands alone in the light: the arch goes as they come
      (out
        ? oval(0, 37, 36, 7, {
            fill: `rgba(60,40,70,${(0.45 * Math.min(1, out)).toFixed(2)})`,
            w: 0,
          })
        : '') + // prettier-ignore
      `<g opacity="${Math.max(0, 1 - out * 1.5).toFixed(2)}">` +
      path('M-40 36Q-47 -36 0 -40Q47 -36 40 36Z', { fill: '#fdf6e3', w: 5 }) +
      path('M-37 8l9 3M-33 -14l9 5M-18 -31l5 8M37 8l-9 3M33 -14l-9 5M18 -31l-5 8M0 -38v8', {
        ink: '#cbbd9c',
        w: 4,
      }) + // prettier-ignore
      path('M-27 36Q-31 -20 0 -24Q31 -20 27 36Z', {
        fill: lit > 0.5 ? '#ffe48a' : '#22182e',
        w: 4.5,
      }) + // prettier-ignore
      (lit > 0.5 ? '' : eyes) +
      path('M-44 36q6 -12 15 -3q4 -6 10 3ZM22 36q7 -11 14 -3q6 -4 9 3Z', {
        fill: '#d9ccb0',
        w: 4,
      }) +
      '</g>',
  )
}

/** The way of the light: a glow, a beam, and a bright middle. */
export function light(way: readonly Spot[], k: number, over: number): string {
  const d = line(way, false)
  return (
    path(d, { ink: 'rgba(255,221,110,.3)', w: k * 0.36 }) +
    path(d, { ink: '#ffd95c', w: k * 0.17 }) +
    path(d, { ink: '#fffbe0', w: k * 0.07 }) +
    `<path d="${d}" fill="none" stroke="#ffffff" stroke-width="${n(k * 0.07)}" stroke-linecap="round" stroke-dasharray="${n(k * 0.14)} ${n(k * 0.9)}" stroke-dashoffset="${n(-over * k)}"/>` // prettier-ignore
  )
}
/** Where it stops: a spot of light on the stone. */
export const splash = (x: number, y: number, k: number): string =>
  oval(x, y, k * 0.24, k * 0.24, { fill: 'rgba(255,236,150,.55)', w: 0 }) +
  oval(x, y, k * 0.12, k * 0.12, { fill: '#fffbe0', w: 0 })

/** The lamp on its post: a red lantern whose brass mouth looks along `turn` degrees. Its middle at x, y. */
export const lantern = (x: number, y: number, k: number, turn: number, on = true): string =>
  g(
    x,
    y,
    k / 82,
    `<g transform="rotate(${n(turn)})">${path('M14 -15L37 -22V22L14 15Z', { fill: '#e8b23c', w: 4.5 }) + path('M31 -19V19', { ink: on ? '#fffbe0' : '#a98a4a', w: 6 })}</g>` + // prettier-ignore
      oval(0, 0, 27, 27, { fill: '#e4573d', w: 5 }) +
      oval(0, 0, 17, 17, { fill: on ? '#fff0a8' : '#8d97a8', w: 4.5 }) +
      (on ? oval(0, 0, 8, 8, { fill: '#ffb03a', w: 0 }) : '') +
      path('M-9 -32H9L6 -25H-6Z', { fill: '#e8b23c', w: 4 }),
  )

/** A mirror on its round foot, in a place k wide. `turns`: it has the little arrow that says a tap turns it. `lean`: degrees. */
export function mirror(
  x: number,
  y: number,
  k: number,
  lean: number,
  { up = false, turns = false, ring = false } = {},
): string {
  // prettier-ignore
  const a = 31
  return (
    (up ? oval(x + 4, y + 11, k * 0.42, k * 0.42, { fill: 'rgba(20,20,50,.32)', w: 0 }) : '') +
    g(
      x,
      y,
      k / 82,
      (ring ? oval(0, 0, 40, 40, { fill: 'rgba(255,255,255,.25)', ink: '#ffffff', w: 6 }) : '') +
        oval(0, 0, 22, 22, { fill: '#8a93bd', w: 4.5 }) +
        oval(0, 0, 12, 12, { fill: '#a9b1d4', w: 0 }) +
        `<g transform="rotate(${n(lean)})">` +
        rect(-a - 5, -11, 2 * a + 10, 22, 8, { fill: '#e8b23c', w: 4.5 }) +
        rect(-a, -6.5, 2 * a, 13, 4, { fill: '#a9e2f7', w: 2.5 }) +
        path('M-24 -1.5H-6M2 -1.5H8', { ink: '#ffffff', w: 4.5 }) +
        '</g>' +
        (turns
          ? `<g data-turns="" transform="translate(28 -28)">${oval(0, 0, 13, 13, { fill: '#fffdf6', w: 3.6 }) + path('M-5.500 2A6 6 0 1 1 2 5.500', { ink: '#2f6fb5', w: 3.6 }) + path('M-9 -2.500L-5.500 3.500L-1 -1.500', { ink: '#2f6fb5', w: 3.2 })}</g>` // prettier-ignore
          : ''),
    )
  )
}
/** The tray that the mirrors wait in, with a place for each: an empty one is an outline in dashes. */
export const tray = (x: number, y: number, w: number, h: number): string =>
  rect(x, y + 7, w, h, 16, { fill: '#8a5426', w: 5 }) +
  rect(x, y, w, h, 16, { fill: '#e2b074', w: 5 })
export const slot = (x: number, y: number, s: number, empty: boolean): string =>
  `<g data-slot="${empty ? 'empty' : 'full'}">${rect(x - s / 2, y - s / 2, s, s, s * 0.2, empty ? { fill: '#d3a066', ink: '#8a5426', w: 3.5, more: 'stroke-dasharray="8 9"' } : { fill: '#b98247', ink: '#8a5426', w: 3.5 })}</g>` // prettier-ignore
