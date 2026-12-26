// The six plants of the thirsty pots, each standing on (0, 0): `up` is 0 for a thirsty one and 1 in bloom.
import { INK, oval, path } from '../draw.ts'
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t

const n = (v: number): string => (Math.round(v * 10) / 10).toString()
const STEM = '#4d9a45'
const LEAF = '#7cc05a'
const petals = (count: number, r: number, x: number, y: number, fill: string, wide = 0.5): string =>
  Array.from({ length: count }, (_, i) => {
    const a = (i / count) * 360
    return `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(a)})">${oval(0, -r * 0.62, r * wide * 0.6, r * 0.42, { fill, w: 4 })}</g>`
  }).join('')
/** Each head, about 40 wide, its middle at (0, 0), so far open. */
const HEADS: readonly ((o: number) => string)[] = [
  // a daisy
  (o) => petals(11, 14 + 30 * o, 0, 0, '#ffffff') + oval(0, 0, 14, 14, { fill: '#fbc23f', w: 4 }),
  // a tulip
  (o) =>
    path(
      `M${n(-12 - 14 * o)} ${n(-30)}Q-30 26 0 26T${n(12 + 14 * o)} -30Q12 -22 ${n(8 * o)} -6Q0 -40 0 -40Q0 -40 ${n(-8 * o)} -6Q-12 -22 ${n(-12 - 14 * o)} -30Z`,
      { fill: '#ff7a8c' },
    ),
  // a sunflower
  (o) =>
    petals(16, 18 + 34 * o, 0, 0, '#ffd23f', 0.42) +
    oval(0, 0, 21, 21, { fill: '#8a5a2c', w: 4 }) +
    path('M-10 -4h.1M0 -10h.1M10 -4h.1M-6 7h.1M6 7h.1M0 0h.1', { ink: '#5a3418', w: 6 }),
  // a bluebell
  (o) =>
    path('M0 -34Q26 -30 22 2', { ink: STEM, w: 6 }) +
    [
      [-20, 0],
      [22, 8],
      [2, 22],
    ]
      .map(([x, y]) =>
        path(
          `M${n((x ?? 0) - 9 - 5 * o)} ${n((y ?? 0) + 16)}Q${n((x ?? 0) - 12)} ${n((y ?? 0) - 14)} ${n(x ?? 0)} ${n((y ?? 0) - 14)}T${n((x ?? 0) + 9 + 5 * o)} ${n((y ?? 0) + 16)}q-6 -6 ${n(-9 - 5 * o)} 0t${n(-9 - 5 * o)} 0Z`,
          { fill: '#7f8fe8', w: 4 },
        ),
      )
      .join(''),
  // a cactus with a flower on its head
  (o) =>
    petals(7, 8 + 22 * o, 0, -16, '#ff8fc0', 0.7) + oval(0, -16, 7, 7, { fill: '#fbc23f', w: 3 }),
  // a rose
  (o) =>
    oval(0, 0, 18 + 12 * o, 17 + 11 * o, { fill: '#e4574c' }) +
    path(
      `M${n(-8 - 6 * o)} -2Q-4 ${n(-14 - 6 * o)} ${n(8 + 4 * o)} -8Q${n(16 + 4 * o)} 4 4 ${n(8 + 4 * o)}Q-8 8 -4 -1Q2 -8 6 0`,
      { ink: '#a02c2c', w: 4 },
    ),
]

export function plant(kind: number, up: number, sway = 0): string {
  const head = HEADS[kind] ?? HEADS[0]
  if (!head) return ''
  if (kind === 4) {
    // the cactus stands by itself, thinner while it is thirsty
    const w = lerp(20, 29, up)
    const h = lerp(82, 104, up)
    return (
      `<g transform="rotate(${n(sway * 4)})">` +
      path(`M${n(w - 6)} -40H${n(w + 14)}V-62M${n(6 - w)} -28H${n(-w - 12)}V-52`, { w: 24 }) +
      path(`M${n(w - 6)} -40H${n(w + 14)}V-62M${n(6 - w)} -28H${n(-w - 12)}V-52`, {
        ink: '#5da244',
        w: 14,
      }) +
      path(`M${n(-w)} 0V${n(w - h)}A${n(w)} ${n(w)} 0 0 1 ${n(w)} ${n(w - h)}V0Z`, {
        fill: '#5da244',
      }) +
      path(`M${n(-w * 0.4)} -8V${n(-h + w)}M${n(w * 0.4)} -8V${n(-h + w)}`, {
        ink: '#83c566',
        w: 4,
      }) +
      `<g transform="translate(0 ${n(-h + 6)})">${head(up)}</g></g>`
    )
  }
  // thirsty, it hangs over; in bloom, it stands
  const bend = lerp(64, 0, up) + sway * 6
  const tall = lerp(74, 112, up)
  const drop = lerp(26, 0, up)
  const [x, y] = [bend, -tall + drop]
  const leaf = (k: 1 | -1): string =>
    path(
      `M0 -22Q${n(k * 30)} ${n(lerp(-14, -52, up))} ${n(k * 52)} ${n(lerp(4, -46, up))}Q${n(k * 34)} ${n(lerp(10, -16, up))} 0 -16Z`,
      { fill: LEAF, w: 4 },
    )
  return (
    path(`M0 0Q${n(-bend * 0.25)} ${n(-tall)} ${n(x)} ${n(y)}`, { ink: INK, w: 13 }) +
    path(`M0 0Q${n(-bend * 0.25)} ${n(-tall)} ${n(x)} ${n(y)}`, { ink: STEM, w: 6 }) +
    leaf(-1) +
    leaf(1) +
    `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(lerp(80, 0, up) + sway * 10)})">${head(up)}</g>`
  )
}
