// Everyone on the silly seesaw, each standing on (0, 0) and looking at the player or to the left, where the load is. `glad` shuts
// the eyes for joy; `wow` opens them wide.
import { INK, oval, path } from '../draw.ts'

export type Face = 'ok' | 'glad' | 'wow'
const eye = (x: number, y: number, face: Face, r = 5): string =>
  face === 'glad'
    ? path(`M${String(x - r - 2)} ${String(y + 2)}q${String(r + 2)} -9 ${String(2 * r + 4)} 0`, {
        w: 4,
      })
    : face === 'wow'
      ? oval(x, y, r + 4, r + 5, { fill: '#fff', w: 3 }) + oval(x, y, r - 1, r, { fill: INK, w: 0 })
      : oval(x, y, r, r + 1, { fill: INK, w: 0 }) +
        oval(x - r * 0.3, y - r * 0.4, 1.8, 1.8, { fill: '#fff', w: 0 })

const hen = (f: Face): string =>
  path('M-9 -12V0h-10M9 -12V0h-10', { ink: '#e09a35', w: 5 }) +
  path('M30 -34Q58 -58 50 -72Q34 -66 22 -46Z', { fill: '#a5552f' }) +
  path('M-34 -34C-40 -78 -14 -84 -6 -60Q14 -44 38 -46C42 -16 20 -8 0 -8S-32 -14 -34 -34Z', {
    fill: '#fff6ea',
  }) +
  path('M-2 -36q16 20 32 0q-16 -10 -32 0Z', { fill: '#e8d3b8', w: 4 }) +
  path('M-28 -76q-6 -14 4 -12q2 -12 10 -2q10 -4 6 10Z', { fill: '#d8353f', w: 4 }) +
  path('M-36 -64L-52 -58L-36 -52Z', { fill: '#f4b63f', w: 4 }) +
  oval(-32, -47, 5, 8, { fill: '#d8353f', w: 3 }) +
  eye(-23, -64, f, 4)

const cat = (f: Face): string =>
  path('M34 -14C70 -16 62 -52 46 -56', { ink: INK, w: 18 }) +
  path('M34 -14C70 -16 62 -52 46 -56', { ink: '#6d7286', w: 9 }) +
  path('M-34 0C-42 -46 -24 -60 0 -60S42 -46 34 0Z', { fill: '#6d7286' }) +
  path('M-14 0C-18 -30 -10 -38 0 -38S18 -30 14 0Z', { fill: '#e9e6f2', w: 0 }) +
  path('M-40 -64L-38 -98L-18 -84H18L38 -98L40 -64C40 -44 20 -38 0 -38S-40 -44 -40 -64Z', {
    fill: '#6d7286',
  }) +
  path('M-32 -76L-32 -86L-25 -81ZM32 -76L32 -86L25 -81Z', { fill: '#f0b3bd', w: 0 }) +
  eye(-16, -66, f) +
  eye(16, -66, f) +
  path('M-5 -56H5L0 -50Z', { fill: '#f0b3bd', w: 3 }) +
  path('M0 -50q-4 7 -10 4M0 -50q4 7 10 4M-28 -54l-18 -3M-28 -49l-17 4M28 -54l18 -3M28 -49l17 4', {
    w: 3,
  })

const pumpkin = (f: Face): string =>
  path('M-4 -72Q-6 -92 12 -96L18 -86Q8 -84 9 -72Z', { fill: '#5da244' }) +
  path('M12 -80Q36 -96 50 -78Q34 -64 12 -80Z', { fill: '#7cc05a', w: 4 }) +
  oval(-36, -37, 26, 34, { fill: '#e8792a' }) +
  oval(36, -37, 26, 34, { fill: '#e8792a' }) +
  oval(-16, -38, 27, 37, { fill: '#f0883a' }) +
  oval(16, -38, 27, 37, { fill: '#f0883a' }) +
  oval(0, -38, 21, 38, { fill: '#f79a4b' }) +
  eye(-16, -44, f) +
  eye(16, -44, f) +
  path('M-12 -28q12 12 24 0', { w: 4 }) +
  oval(-30, -32, 6, 4, { fill: '#f7b98a', w: 0 }) +
  oval(30, -32, 6, 4, { fill: '#f7b98a', w: 0 })

const goat = (f: Face): string =>
  path('M-34 -34V0M-14 -34V0M26 -34V0M44 -34V0', { ink: INK, w: 20 }) +
  path('M-34 -36V-5M-14 -36V-5M26 -36V-5M44 -36V-5', { ink: '#efe6d6', w: 11 }) +
  path('M-34 -5v2M-14 -5v2M26 -5v2M44 -5v2', { ink: '#7a6a5a', w: 11 }) +
  path('M54 -80q20 -10 18 -24q-14 2 -26 12Z', { fill: '#efe6d6' }) +
  path('M-48 -58C-48 -88 -20 -86 10 -86S62 -84 62 -56S40 -28 8 -28S-48 -34 -48 -58Z', {
    fill: '#fbf5e9',
  }) +
  path(
    'M-46 -118Q-34 -142 -12 -140Q-26 -128 -26 -112ZM-64 -118Q-60 -140 -42 -148Q-48 -132 -44 -114Z',
    { fill: '#c9b48c', w: 4 },
  ) +
  path('M-24 -108Q0 -118 8 -100Q-8 -90 -24 -96Z', { fill: '#efe6d6' }) +
  path('M-76 -96C-82 -122 -30 -128 -22 -104C-16 -84 -30 -66 -48 -66S-72 -74 -76 -96Z', {
    fill: '#fbf5e9',
  }) +
  path('M-58 -68q-2 16 8 24q8 -10 6 -24Z', { fill: '#efe6d6', w: 4 }) +
  path('M-74 -84q10 8 20 2', { w: 4 }) +
  eye(-56, -100, f) +
  eye(-36, -100, f)

export interface Figure {
  readonly name: string
  readonly high: number
  readonly draw: (f: Face) => string
}
/** In the order of the rules: 1, 2, 4 and 8. */
export const FOUR: readonly Figure[] = [
  { name: 'hen', high: 82, draw: hen },
  { name: 'cat', high: 84, draw: cat },
  { name: 'pumpkin', high: 72, draw: pumpkin },
  { name: 'goat', high: 86, draw: goat },
]

const trunk = (): string =>
  path('M-78 -62V0H78V-62Z', { fill: '#a5642f' }) +
  path('M-78 -62Q-78 -106 -40 -106H40Q78 -106 78 -62Z', { fill: '#c98e4e' }) +
  path('M-46 -105V0M46 -105V0', { ink: INK, w: 20 }) +
  path('M-46 -103V-2M46 -103V-2', { ink: '#fbc23f', w: 11 }) +
  path('M-15 -74H15V-46Q0 -36 -15 -46Z', { fill: '#fbc23f' }) +
  oval(0, -61, 4, 5, { fill: INK, w: 0 })
const snowman = (f: Face): string =>
  oval(0, -40, 48, 42, { fill: '#ffffff' }) +
  path('M-34 -88L-76 -112M-62 -104l-4 -14M34 -88L76 -112M62 -104l4 -14', { ink: '#7a4a24', w: 6 }) +
  oval(0, -108, 34, 32, { fill: '#ffffff' }) +
  path('M-30 -86Q0 -70 30 -86L34 -74Q18 -64 14 -66L22 -40H8L2 -64Q-18 -62 -34 -74Z', {
    fill: '#e4574c',
    w: 4,
  }) +
  path('M-36 -134H36M-23 -136V-168H23V-136Z', { fill: '#3b3a4a', w: 8 }) +
  eye(-12, -114, f, 4) +
  eye(12, -114, f, 4) +
  path('M0 -108L-24 -102L0 -98Z', { fill: '#f0883a', w: 3 }) +
  path('M0 -46h.1M0 -28h.1', { w: 9 })
const tuba = (): string =>
  path('M-16 0Q-58 0 -58 -40V-86Q-58 -112 -34 -112T-10 -88V-34H22V-128', { ink: INK, w: 34 }) +
  path('M-16 0Q-58 0 -58 -40V-86Q-58 -112 -34 -112T-10 -88V-34H22V-128', {
    ink: '#fbc23f',
    w: 24,
  }) +
  path('M-22 -6H40Q70 -8 70 -40V-120', { ink: INK, w: 34 }) +
  path('M-22 -6H40Q70 -8 70 -40V-120', { ink: '#f7b52c', w: 24 }) +
  path('M58 -110Q56 -138 22 -160H118Q84 -138 82 -110Z', { fill: '#fbc23f' }) +
  oval(70, -160, 48, 13, { fill: '#a86a14' }) +
  path('M8 -78H36M8 -62H36', { w: 6 }) +
  path('M22 -130H6', { w: 12 })
const cow = (f: Face): string =>
  path('M70 -44Q98 -40 92 -10', { w: 7 }) +
  oval(92, -6, 7, 9, { fill: '#7a4a24', w: 4 }) +
  path('M-60 0C-84 -10 -70 -78 6 -78S92 -30 78 0Z', { fill: '#ffffff' }) +
  path('M10 -77Q44 -76 56 -56Q36 -36 12 -52ZM40 0Q30 -26 58 -30Q80 -28 78 0Z', {
    fill: '#6a4a3a',
    w: 0,
  }) +
  path('M-60 0C-84 -10 -70 -78 6 -78S92 -30 78 0Z') +
  path('M-28 0q4 -16 28 -12q10 2 8 12Z', { fill: '#ffffff' }) +
  path('M-88 -70q-20 -4 -22 10q14 8 26 2ZM-34 -74q20 -10 28 2q-10 12 -26 8Z', {
    fill: '#6a4a3a',
    w: 4,
  }) +
  path('M-80 -84q-8 -12 2 -20M-44 -86q8 -12 -2 -20', { ink: INK, w: 16 }) +
  path('M-80 -84q-8 -12 2 -20M-44 -86q8 -12 -2 -20', { ink: '#e0cda6', w: 7 }) +
  path('M-92 -56C-92 -92 -32 -94 -32 -58C-30 -22 -92 -20 -92 -56Z', { fill: '#ffffff' }) +
  oval(-62, -36, 30, 19, { fill: '#f5b9b0' }) +
  path('M-72 -38h.1M-52 -38h.1', { w: 7 }) +
  // asleep, unless something wakes it
  (f === 'wow'
    ? eye(-75, -64, f, 4) + eye(-49, -64, f, 4)
    : path('M-82 -64q7 6 14 0M-56 -64q7 6 14 0', { w: 4 }))
/** What the loads look like, in the order of `LOOKS`. */
export const LOADS: readonly { readonly name: string; readonly draw: (f: Face) => string }[] = [
  { name: 'trunk', draw: trunk },
  { name: 'snowman', draw: snowman },
  { name: 'tuba', draw: tuba },
  { name: 'sleepy cow', draw: cow },
]
