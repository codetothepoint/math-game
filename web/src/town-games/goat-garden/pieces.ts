// What Goat in the garden is drawn with up close (specs/games/w04-fairgrounds.md FF-901 to FF-903): the goat in its harness, the peg
// and its lead, weeds and roses, and the lawn.
import { box as rect, INK, oval, path } from '../draw.ts'
import { lawn, n, tents } from '../fair.ts'
import type { View } from '../stage.ts'

export type Spot = readonly [x: number, y: number]
export type Pose = 'stand' | 'trot' | 'eat' | 'sorry' | 'lie'

const FUR = '#fffaf0'
const TAN = '#d79a62'
const RED = '#e4573d'
/** Where the lead is clipped on, from the goat's feet, if it looks to the right: on the harness, in the middle of its back. */
export const CLIP: Spot = [-3, -45]
/** The same while it lies. */
export const CLIP_LOW: Spot = [-3, -33]

/** A goat looking to the right, its feet at 0, 0, about 78 wide and 84 high. `beat`: how far through its step, its bite or its breath. */
export function goat(pose: Pose, beat = 0): string {
  const lies = pose === 'lie'
  const swing = pose === 'trot' ? Math.sin(beat * Math.PI * 2) * 9 : 0
  const leg = (x: number, by: number, far = false): string => {
    const d = `M${n(x)} -20L${n(x + by)} -3`
    return (
      path(d, { w: 13 }) +
      path(`M${n(x)} -20L${n(x + by * 0.8)} -7`, { ink: far ? '#e5d8c2' : FUR, w: 6.5 }) +
      path(`M${n(x + by * 0.9)} -5L${n(x + by)} -3`, { ink: '#6a5148', w: 6.5 })
    )
  }
  const body =
    'M-29 -32C-30 -46 -16 -47 -2 -46C14 -46 26 -46 26 -33C26 -20 14 -16 -2 -16S-28 -18 -29 -32Z'
  const legs = lies
    ? path('M12 -17Q26 -13 34 -14M-20 -17Q-30 -12 -14 -12', { w: 13 }) +
      path('M12 -17Q26 -13 32 -14M-20 -17Q-30 -12 -16 -12', { ink: FUR, w: 6.5 }) +
      path('M33 -14h1M-14 -12h-1', { ink: '#6a5148', w: 6.5 })
    : ''
  // its head goes down to the grass to eat, hangs a little when it is sorry, and is up otherwise
  const nod = pose === 'eat' ? 74 + Math.sin(beat * Math.PI * 4) * 7 : pose === 'sorry' ? 26 : lies ? 4 : Math.sin(beat * Math.PI * 2) * 2 // prettier-ignore
  const eyes =
    pose === 'lie' || pose === 'eat'
      ? path('M9 -25q3.500 4.500 7 0', { w: 3 })
      : oval(13, -25, 3, 3.7, { fill: INK, w: 0 }) +
        oval(14, -26.4, 1, 1.2, { fill: '#ffffff', w: 0 }) +
        (pose === 'sorry' ? path('M7 -31l8 -3', { w: 2.8 }) : '')
  const mouth = pose === 'sorry' ? 'M25 -11q3.500 -4 7 -1' : 'M22 -12.500q5 4.500 10 -1'
  const head =
    path('M-11 -3Q-9 -20 3 -25L16 -12Q10 -2 8 6Z', { fill: FUR, w: 3.4 }) +
    path('M-10 1Q-7 -14 2 -21L12 -11Q8 -4 7 4Z', { fill: FUR, w: 0 }) +
    // horns, going back
    path('M5 -35Q0 -47 -11 -48M11 -36Q9 -48 -1 -52', { w: 8 }) +
    path('M5 -35Q0 -47 -11 -48M11 -36Q9 -48 -1 -52', { ink: '#e8d3a4', w: 3.2 }) +
    path('M28 -9Q29 2 24 7Q20 1 21 -8Z', { fill: TAN, w: 2.8 }) +
    path(
      'M-1 -25C-1 -37 10 -39 18 -34C27 -29 37 -22 36 -14C35 -7 25 -6 17 -9C7 -11 -1 -15 -1 -25Z',
      { fill: FUR, w: 3.4 },
    ) + // prettier-ignore
    path('M27 -24Q36 -20 34.500 -13Q31 -8 24 -9Q22 -18 27 -24Z', { fill: '#f6ddc0', w: 0 }) +
    oval(32, -19, 1.5, 1.8, { fill: '#8a5a4a', w: 0 }) +
    path(mouth, { w: 2.4 }) +
    path('M2 -29Q-14 -36 -19 -26Q-11 -19 2 -23Z', { fill: TAN, w: 3 }) +
    eyes +
    oval(12, -17.5, 3.6, 2.4, { fill: '#f5a79a', w: 0 })
  return `<g transform="translate(0 ${lies ? '12' : '0'})">${
    (lies ? '' : leg(-15, -swing, true) + leg(13, swing, true)) +
    path('M-27 -40Q-38 -44 -36 -54Q-26 -53 -22 -44Z', { fill: FUR, w: 3.2 }) +
    path(body, { fill: FUR, w: 0 }) +
    path('M-29 -30C-30 -46 -18 -46.500 -12 -46Q-8 -36 -15 -27Q-24 -20 -28 -25Z', {
      fill: TAN,
      w: 0,
    }) + // prettier-ignore
    oval(15, -25, 6, 4.5, { fill: TAN, w: 0 }) +
    path(body, { w: 3.4 }) +
    legs +
    (lies ? '' : leg(-22, swing) + leg(20, -swing)) +
    // the harness: a broad band round its middle, one before its chest, and one along its side. Nothing is round its neck
    path('M-5 -46.500Q-12 -31 -5 -15.500M26 -37Q16 -31 20 -19M-8.500 -31H19', { w: 10.5 }) +
    path('M-5 -46.500Q-12 -31 -5 -15.500M26 -37Q16 -31 20 -19M-8.500 -31H19', {
      ink: RED,
      w: 5.4,
    }) +
    oval(CLIP[0], CLIP[1] - 1, 4.6, 4.2, { fill: '#fbc231', w: 3 }) +
    `<g transform="translate(24 -38) rotate(${n(nod)})">${head}</g>`
  }</g>`
}

/** The soft lead, from the peg to the harness: so much of it as isn't needed lies in a curve on the grass. */
export function lead(a: Spot, b: Spot, slack: number): string {
  const low = Math.min(70, slack * 0.55)
  const d = `M${n(a[0])} ${n(a[1])}Q${n((a[0] + b[0]) / 2)} ${n((a[1] + b[1]) / 2 + low)} ${n(b[0])} ${n(b[1])}`
  return path(d, { w: 9.5 }) + path(d, { ink: '#5aa7e6', w: 5 })
}

/** A wooden peg in the ground, its point at 0, 0, with an arrow each way where it can go. `held`: it is in hand, and out of the grass. */
export function peg(held: boolean, arrows: readonly Spot[]): string {
  const up = held ? -12 : 0
  return (
    oval(0, 0, 27, 27, { fill: held ? '#ffffff' : 'rgba(255,255,255,.72)', w: 0 }) +
    arrows
      .map(
        ([x, y]) =>
          `<g transform="rotate(${n((Math.atan2(y, x) * 180) / Math.PI)}) translate(${y < 0 ? '50' : '39'} 0)">${path('M-6 -9L6 0L-6 9Z', { fill: '#ffffff', w: 4 })}</g>`,
      )
      .join('') +
    oval(0, 3, 12, 5, { fill: 'rgba(40,70,30,.35)', w: 0 }) +
    `<g transform="translate(0 ${String(up)})">${
      path('M-6 -25H6L5 -2L0 5L-5 -2Z', { fill: '#c98a4a', w: 3.6 }) +
      path('M1.500 -23H4L3 -3L1.500 0Z', { fill: '#a4662f', w: 0 }) +
      path('M-11 -36H11V-25H-11Z', { fill: '#e2b074', w: 3.6 }) +
      path('M-6 -20.500H6', { ink: '#5aa7e6', w: 5 })
    }</g>`
  )
}

/** A dandelion with its leaves, standing on 0, 0, about 44 wide. In reach it stands up, and its flowers are open. */
export function weed(near: boolean): string {
  const leaf = (flip: 1 | -1): string =>
    path(`M0 1Q${n(flip * 6)} -9 ${n(flip * 11)} -7L${n(flip * 12)} -13L${n(flip * 18)} -8L${n(flip * 24)} -11Q${n(flip * 22)} 0 ${n(flip * 12)} 2Z`, { fill: '#5fae46', w: 3 }) // prettier-ignore
  const bloom = (x: number, y: number, r: number): string =>
    near
      ? path(
          `M${Array.from({ length: 20 }, (_, i) => {
            const [a, d] = [(i / 20) * Math.PI * 2, i % 2 ? r * 0.72 : r]
            return `${n(x + Math.cos(a) * d)} ${n(y + Math.sin(a) * d)}`
          }).join('L')}Z`,
          { fill: '#ffd23e', w: 3 },
        ) + oval(x, y, r * 0.36, r * 0.36, { fill: '#f2a51f', w: 0 })
      : oval(x, y, r * 0.55, r * 0.8, { fill: '#5fae46', w: 3 }) +
        path(`M${n(x - 3)} ${n(y - r * 0.7)}l3 -5l3 5Z`, { fill: '#ffd23e', w: 2.4 })
  return (
    path('M0 0Q-3 -14 -9 -23M0 0Q3 -18 8 -34', { w: 7.5 }) +
    path('M0 0Q-3 -14 -9 -23M0 0Q3 -18 8 -34', { ink: '#7cc45c', w: 2.8 }) +
    leaf(-1) +
    leaf(1) +
    bloom(-10, -27, 9) +
    bloom(9, -39, 11.5)
  )
}

/** A small rose bush with three roses, standing on 0, 0, about 46 wide. */
export function rose(): string {
  const bloom = (x: number, y: number, r: number, c: string): string =>
    oval(x, y, r, r * 0.94, { fill: c, w: 3.2 }) +
    path(`M${n(x - r * 0.5)} ${n(y)}q${n(r * 0.1)} ${n(-r * 0.7)} ${n(r * 0.6)} ${n(-r * 0.5)}q${n(r * 0.5)} ${n(r * 0.4)} ${n(-r * 0.05)} ${n(r * 0.75)}M${n(x - r * 0.55)} ${n(y + r * 0.35)}q${n(r * 0.6)} ${n(r * 0.5)} ${n(r * 1.1)} ${n(-r * 0.2)}`, { ink: '#8f1f45', w: 2.4 }) // prettier-ignore
  return (
    path('M-21 -7Q-27 -20 -15 -25Q-10 -37 2 -33Q17 -37 20 -24Q29 -16 20 -6Q12 3 0 1Q-14 3 -21 -7Z', { fill: '#3f8f4b', w: 3.4 }) + // prettier-ignore
    path('M-15 -9q4 5 9 3M6 -3q7 1 10 -5M-3 -14q4 3 8 0', { ink: '#2c6b38', w: 3 }) +
    bloom(-10, -19, 9.5, '#f4739b') +
    bloom(11, -14, 8.5, '#f79ab6') +
    bloom(4, -32, 10, '#ee5585')
  )
}
/** Over a rose that the goat could reach (FF-902). */
export const mind = (): string =>
  path('M-13 -15Q-13 -27 0 -27T13 -15T4 -4L0 4L-4 -4Q-13 -5 -13 -15Z', { fill: '#fffdf6', w: 3.6 }) + // prettier-ignore
  path('M0 -22V-14', { ink: '#d32c4b', w: 5 }) +
  oval(0, -8.2, 2.7, 2.7, { fill: '#d32c4b', w: 0 })
export const heart = (): string =>
  path('M0 11C-21 -4 -10 -19 0 -7C10 -19 21 -4 0 11Z', { fill: '#f2647f', w: 4 }) +
  path('M-8 -6q1 -4 4 -4', { ink: '#ffd3dc', w: 3 })

/** One square of the lawn, for the card that says how big they are. */
export const square = (x: number, y: number, a: number): string =>
  rect(x, y, a, a, 3, { fill: '#a9dc90', w: 3.5 })
/** What is behind: the fair's grass, and its tents where there is sky to be seen. `sky`: where the grass begins. */
export const behind = (v: View, sky: number | null): string =>
  sky === null ? lawn(v, v.top - 10) : tents(v, sky, 0.62) + lawn(v, sky)
/** The lawn in its two greens, in a border of pale stones, `u` to a square. */
export function bed(x: number, y: number, across: number, down: number, u: number): string {
  const [w, h, edge] = [across * u, down * u, 15]
  const some = Array.from({ length: across * down }, (_, i) => [i % across, Math.floor(i / across)] as const) // prettier-ignore
  const joints = [
    ...Array.from({ length: across * 2 }, (_, i) => `M${n(x + (i + 0.5) * (u / 2))} ${n(y - edge)}v${String(edge)}m0 ${n(h)}v${String(edge)}`), // prettier-ignore
    ...Array.from({ length: down * 2 }, (_, i) => `M${n(x - edge)} ${n(y + (i + 0.5) * (u / 2))}h${String(edge)}m${n(w)} 0h${String(edge)}`), // prettier-ignore
  ]
  return (
    rect(x - edge, y - edge + 8, w + 2 * edge, h + 2 * edge, 16, { fill: '#8f8166', w: 5 }) +
    rect(x - edge, y - edge, w + 2 * edge, h + 2 * edge, 16, { fill: '#efe3c8', w: 5 }) +
    path(joints.join(''), { ink: '#bba983', w: 3.5 }) +
    rect(x, y, w, h, 4, { fill: '#b6e49e', w: 0 }) +
    path(
      some
        .filter(([i, j]) => (i + j) % 2)
        .map(([i, j]) => `M${n(x + i * u)} ${n(y + j * u)}h${n(u)}v${n(u)}h${n(-u)}Z`)
        .join(''),
      { fill: '#a3d98a', w: 0 },
    ) + // prettier-ignore
    rect(x, y, w, h, 4, { ink: '#6f9c55', w: 4 })
  )
}
