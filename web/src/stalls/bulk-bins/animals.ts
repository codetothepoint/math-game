// Who comes to David's shop for oats (specs/stalls/w04-bulk-bins.md BB-01), and the mice who come for what is left. Each stands on
// y = 0, about 100 tall and 90 wide, facing us.
import { box, INK, oval, path } from '../../town-games/draw.ts'

/** calm: waiting. glad: their sack is full. sad: it isn't. */
export type Mood = 'calm' | 'glad' | 'sad'
const eyes = (x: number, y: number, gap: number, mood: Mood): string =>
  [-1, 1]
    .map((s) =>
      mood === 'glad'
        ? path(`M${String(x + s * gap - 6)} ${String(y + 2)}q6 -9 12 0`, { w: 4 })
        : oval(x + s * gap, y, 8, mood === 'sad' ? 10 : 9, { fill: '#fff', w: 3.5 }) +
          oval(x + s * gap, y + (mood === 'sad' ? 4 : 1), 3.6, 4.6, { fill: INK, w: 0 }),
    )
    .join('') +
  (mood === 'sad'
    ? path(
        `M${String(x - gap - 9)} ${String(y - 12)}l13 -5M${String(x + gap + 9)} ${String(y - 12)}l-13 -5`,
        { w: 3.5 },
      )
    : '')

export interface Animal {
  /** What a screen reader calls some of them. */
  readonly name: string
  draw(mood: Mood): string
}
const hen: Animal = {
  name: 'hens',
  draw: (mood) =>
    path('M-14 -6V0M14 -6V0M-24 0h18M6 0h18', { ink: '#e08a24', w: 6 }) +
    path('M-42 -34Q-46 -4 0 -4T42 -34Q40 -62 24 -78H-24Q-40 -62 -42 -34Z', {
      fill: '#fff6e6',
      w: 4.5,
    }) +
    path('M-42 -40Q-58 -30 -46 -16Q-36 -18 -34 -30ZM42 -40Q58 -30 46 -16Q36 -18 34 -30Z', {
      fill: '#f0dcc0',
      w: 4,
    }) +
    path('M-16 -92q-2 -14 8 -12q2 -10 9 -8q9 -4 9 7q10 -1 6 13Z', { fill: '#e0564a', w: 4 }) +
    oval(0, -74, 28, 25, { fill: '#fff6e6', w: 4.5 }) +
    path('M-7 -70H7L0 -58Z', { fill: '#f4a63a', w: 3.5 }) +
    path('M-5 -57q5 10 10 0', { fill: '#e0564a', w: 3 }) +
    eyes(0, -80, 13, mood),
}
const goat: Animal = {
  name: 'goats',
  draw: (mood) =>
    path('M-18 -10V-2M18 -10V-2', { w: 15 }) +
    path('M-18 -10V-2M18 -10V-2', { ink: '#d9cfc4', w: 7 }) +
    path('M-36 -30Q-40 -6 0 -6T36 -30Q34 -56 20 -62H-20Q-34 -56 -36 -30Z', {
      fill: '#e9e0d6',
      w: 4.5,
    }) +
    path('M-14 -96Q-22 -116 -34 -112Q-28 -102 -22 -88M14 -96Q22 -116 34 -112Q28 -102 22 -88', {
      fill: '#c9a878',
      w: 4,
    }) +
    path('M-24 -84Q-46 -88 -48 -74Q-36 -66 -22 -72ZM24 -84Q46 -88 48 -74Q36 -66 22 -72Z', {
      fill: '#d9cfc4',
      w: 4,
    }) +
    path('M-24 -84Q-24 -98 0 -98T24 -84Q24 -52 0 -50T-24 -84Z', { fill: '#f5eee6', w: 4.5 }) +
    path('M-8 -52Q0 -28 8 -52Z', { fill: '#fff', w: 3.5 }) +
    path('M-6 -64q6 5 12 0', { ink: '#8a6a5a', w: 4 }) +
    eyes(0, -80, 11, mood),
}
const pig: Animal = {
  name: 'pigs',
  draw: (mood) =>
    path('M-20 -10V-2M20 -10V-2', { w: 16 }) +
    path('M-20 -10V-2M20 -10V-2', { ink: '#f0a0a8', w: 8 }) +
    path('M-42 -34Q-44 -4 0 -4T42 -34Q40 -62 22 -66H-22Q-40 -62 -42 -34Z', {
      fill: '#f6b6bc',
      w: 4.5,
    }) +
    path('M-28 -88L-36 -108L-12 -98ZM28 -88L36 -108L12 -98Z', { fill: '#f0a0a8', w: 4 }) +
    oval(0, -76, 32, 26, { fill: '#f9c4c9', w: 4.5 }) +
    oval(0, -68, 13, 9, { fill: '#f0a0a8', w: 4 }) +
    path('M-4 -69v3M4 -69v3', { w: 4 }) +
    eyes(0, -83, 15, mood),
}
export const ANIMALS: readonly Animal[] = [hen, goat, pig]

/** A sack held in front, standing on y = 0: `fill` of the way up to its line, and a little over never. */
export function sack(fill: number, colour: string): string {
  const high = 37 * Math.min(1, fill)
  const half = 28 - high * 0.08
  const wave = `q${String(half / 4)} -4 ${String(half / 2)} 0`.repeat(4)
  return (
    path('M-25 -44H25L29 -4Q29 2 22 2H-22Q-29 2 -29 -4Z', { fill: '#e9d3a4', w: 4.5 }) +
    (fill > 0
      ? path(`M${String(-half)} ${String(-1 - high)}${wave}L28 -3Q28 0 22 0H-22Q-28 0 -28 -3Z`, {
          fill: colour,
          w: 0,
        })
      : '') +
    path('M-25 -44H25L29 -4Q29 2 22 2H-22Q-29 2 -29 -4Z', { w: 4.5 }) +
    path('M-27 -44q6 -6 12 0t14 0t14 0t14 0', { ink: '#8a6a3a', w: 5 })
  )
}

/** A mouse in a party hat, dancing. Stands on y = 0, about 40 tall. */
export function mouse(t: number, i: number): string {
  const hop = Math.abs(Math.sin(t * 9 + i * 1.3)) * 11
  const lean = Math.sin(t * 9 + i * 1.3) * 14
  const hat = ['#8d63c9', '#e8628f', '#1fa08f', '#f2a93b'][i % 4] ?? ''
  return (
    `<g transform="translate(0 ${(-hop).toFixed(1)}) rotate(${lean.toFixed(1)})">` +
    path('M10 -6Q30 -2 26 -18', { ink: '#8a7a78', w: 4 }) +
    path('M-13 -14L-22 -26M13 -14L22 -26', { w: 4.5 }) +
    path('M-13 -2Q-16 -24 0 -26T13 -2Q0 3 -13 -2Z', { fill: '#b9aca8', w: 3.5 }) +
    oval(-9, -37, 7, 7, { fill: '#e8b8b4', w: 3 }) +
    oval(9, -37, 7, 7, { fill: '#e8b8b4', w: 3 }) +
    oval(0, -28, 12, 11, { fill: '#c9bdb8', w: 3.5 }) +
    path('M-7 -30q3 -4 5 0M2 -30q3 -4 5 0', { w: 2.6 }) +
    oval(0, -24, 2.4, 2, { fill: INK, w: 0 }) +
    path('M-7 -38L0 -58L7 -38Z', { fill: hat, w: 3 }) +
    oval(0, -58, 3.4, 3.4, { fill: '#ffd23f', w: 2 }) +
    '</g>'
  )
}
export const confetti = (t: number, w: number, h: number): string =>
  Array.from({ length: 22 }, (_, i) => {
    const x = ((i * 67) % 100) / 100
    const y = (((i * 41) % 100) / 100 + t * 0.6) % 1
    return box(x * w - w / 2, -h + y * h, 7, 5, 1, {
      fill: ['#e8628f', '#ffd23f', '#5b9bd5', '#1fa08f', '#8d63c9'][i % 5] ?? '',
      w: 0,
      more: `transform="rotate(${String((i * 47 + Math.round(t * 200)) % 360)} ${(x * w - w / 2).toFixed(1)} ${(-h + y * h).toFixed(1)})"`,
    })
  }).join('')
