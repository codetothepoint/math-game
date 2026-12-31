// The goat that ate the ledger (specs/stalls/w04-science-fair.md SN-18): it stands there with the cover in its mouth, chewing.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import { n } from './pen.ts'

/** About 124 wide and 128 high, its hooves at y = 0 and its middle at x = 0. It looks to the right. `chew` goes round and round. */
export function goat(
  chew = 0,
  { cover = true, glad = false }: { cover?: boolean; glad?: boolean } = {},
): string {
  const jaw = Math.sin(chew) * 2.4
  const side = Math.cos(chew) * 1.6
  const coat = { fill: '#fbf7ef', ink: INK, w: 3.6 }
  const leg = (x: number, far: boolean): string =>
    path(`M${n(x - 6)} -44V-8h12V-44Z`, { ...coat, fill: far ? '#d9d1c4' : '#fbf7ef' }) +
    path(`M${n(x - 7)} -9H${n(x + 7)}V0H${n(x - 7)}Z`, { fill: '#5b4a4e', w: 3 })
  const book =
    `<g transform="translate(${n(43 + side)} ${n(-62 + jaw)}) rotate(9)">` +
    path('M-4 0L38 -6L44 34L4 40L2 30L7 25L0 19L4 12L-3 8Z', {
      fill: '#b5402e',
      ink: '#5e170d',
      w: 3.2,
    }) +
    path('M40 -2L46 -3L51 33L45 34Z', { fill: '#fffaea', ink: '#5e170d', w: 2.4 }) +
    `<g transform="rotate(-8 24 16)">${word(24, 20, 10.6, 'Ledger', '#fff3d6')}</g></g>`
  return (
    leg(-34, true) +
    leg(8, true) +
    path('M-58 -72Q-66 -84 -56 -92Q-50 -84 -46 -80Z', coat) +
    path('M-52 -46Q-58 -84 -34 -86H10Q34 -86 30 -58Q28 -40 14 -38H-38Q-50 -38 -52 -46Z', coat) +
    path('M-40 -44Q-34 -36 -28 -44Q-22 -36 -16 -44Q-10 -36 -4 -44', { ink: '#cfc5b5', w: 3 }) +
    leg(-22, false) +
    leg(20, false) +
    // Its neck, then horns behind its ears, its long face and its beard.
    path('M4 -66Q8 -96 22 -102L44 -84Q36 -66 28 -56Z', { ...coat, ink: 'none' }) +
    path('M5 -84Q10 -96 20 -100M31 -57Q33 -64 38 -72', { w: 3.6 }) +
    path('M20 -112Q8 -136 -10 -132Q2 -124 9 -106Z', { fill: '#c9a878', ink: '#5b4326', w: 3.2 }) +
    path('M30 -114Q22 -140 4 -142Q14 -130 19 -110Z', { fill: '#e2c496', ink: '#5b4326', w: 3.2 }) +
    path('M14 -100Q-8 -104 -14 -92Q-4 -84 16 -92Z', { fill: '#f3c9c0', w: 3.2 }) +
    path(`M40 ${n(-62 + jaw)}Q38 -44 30 -38Q46 -40 52 ${n(-60 + jaw)}Z`, {
      ...coat,
      fill: '#e9e0d2',
    }) +
    (cover ? book : '') +
    path(
      `M14 -98Q18 -118 36 -116Q52 -112 62 -86Q68 -70 58 -64Q46 -58 34 -70Q18 -80 14 -98Z`,
      coat,
    ) +
    path(`M60 ${n(-66 + jaw * 0.4)}Q50 ${n(-60 + jaw)} 41 ${n(-66 + jaw)}`, { w: 3 }) +
    oval(59, -79, 2.4, 3.2, { fill: '#5b4a4e', w: 0 }) +
    (glad
      ? path('M30 -98q6 -9 12 0', { w: 3.4 })
      : oval(36, -99, 7.6, 7.6, { fill: '#ffd45f', w: 3 }) +
        box(31.4, -100.8, 9.2, 3.8, 1.8, { fill: INK, w: 0 })) +
    path('M24 -112Q30 -106 40 -114Q34 -122 24 -112Z', { fill: '#e9e0d2', w: 2.6 })
  )
}
