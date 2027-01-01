// The three pictures of For real? (specs/stalls/w04-stained-glass.md SW-34, EW-04), as SVG text, each 258 by 150.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { at, n } from '../rope-and-tailor/ink.ts'
import { LEAD, TINT } from './glass.ts'
import type { Color } from './panes.ts'

/** A piece of a ring, from one turn to another, in parts of the whole. */
const sector = (r0: number, r1: number, a: number, b: number): string => {
  const p = (r: number, t: number): string =>
    `${n(Math.sin(t * 2 * Math.PI) * r)} ${n(-Math.cos(t * 2 * Math.PI) * r)}`
  return `M${p(r0, a)}L${p(r1, a)}A${n(r1)} ${n(r1)} 0 0 1 ${p(r1, b)}L${p(r0, b)}A${n(r0)} ${n(r0)} 0 0 0 ${p(r0, a)}Z`
}
/** A great round window: a middle, a ring of 16 and a ring of 32. */
function rose(): string {
  const ring = (many: number, r0: number, r1: number, colors: readonly Color[]): string =>
    Array.from({ length: many }, (_, i) =>
      path(sector(r0, r1, i / many, (i + 1) / many), {
        fill: TINT[colors[i % colors.length] ?? 'b'].fill,
        ink: LEAD,
        w: 2.2,
      }),
    ).join('')
  const dots = (many: number, r: number, s: number, c: Color): string =>
    Array.from({ length: many }, (_, i) => {
      const t = ((i + 0.5) / many) * 2 * Math.PI
      return oval(Math.sin(t) * r, -Math.cos(t) * r, s, s, {
        fill: TINT[c].pale,
        ink: LEAD,
        w: 1.6,
      })
    }).join('')
  return (
    box(0, 0, 258, 150, 0, { fill: '#8f8799', w: 0 }) +
    path(
      'M0 30H258M0 62H258M0 94H258M0 126H258M34 0V30M214 0V30M14 30V62M244 30V62M30 62V94M226 62V94M12 94V126M240 94V126M36 126V150M218 126V150',
      {
        ink: '#7b7385',
        w: 3,
      },
    ) +
    at(
      129,
      75,
      oval(0, 0, 73, 73, { fill: '#e9dfcf', ink: '#4f4657', w: 3.4 }) +
        ring(32, 45, 67, ['b', 'v', 'b', 'r']) +
        dots(32, 57, 3.6, 'y') +
        ring(16, 18, 43, ['r', 'b']) +
        dots(16, 32, 5, 'y') +
        oval(0, 0, 17, 17, { fill: TINT.y.fill, ink: LEAD, w: 2.6 }) +
        oval(0, 0, 8, 8, { fill: TINT.r.fill, ink: LEAD, w: 2.2 }),
    )
  )
}
/** A drawing of a flower, half of it covered with glass, and the lead that goes round it. */
function bench(): string {
  const petal = 'M0 -12C-17 -24 -15 -46 0 -52C15 -46 17 -24 0 -12Z'
  const petals = [0, 60, 120, 180, 240, 300]
  return (
    box(0, 0, 258, 150, 0, { fill: '#c98b4e', w: 0 }) +
    path('M0 38H258M0 84H258M0 126H258', { ink: '#a96f37', w: 3 }) +
    at(
      92,
      75,
      box(-68, -64, 136, 128, 3, { fill: '#fffaf0', ink: '#8a7a66', w: 3 }) +
        petals
          .map((d, i) =>
            at(
              0,
              0,
              i < 3
                ? path(petal, { fill: TINT[i % 2 ? 'v' : 'p'].fill, ink: LEAD, w: 3.6 }) +
                    path('M-5 -42q-4 9 0 18', { ink: '#fff', w: 3.4, more: 'opacity=".7"' })
                : path(petal, { ink: '#6b6473', w: 2.4 }),
              1,
              d,
            ),
          )
          .join('') +
        oval(0, 0, 12, 12, { fill: TINT.y.fill, ink: LEAD, w: 3.6 }),
      1,
      -4,
    ) +
    // One more petal, on its way, and the strips of lead: an H from the end.
    at(
      186,
      40,
      path(petal, { fill: TINT.v.fill, ink: INK, w: 3 }) +
        path('M-5 -42q-4 9 0 18', { ink: '#fff', w: 3.4, more: 'opacity=".7"' }),
      0.94,
      100,
    ) +
    [0, 1, 2]
      .map((i) =>
        at(
          178,
          88 + i * 19,
          path('M0 0H68', { ink: '#3f3a48', w: 12 }) +
            path('M0 0H68', { ink: '#a3a7b5', w: 7 }) +
            path('M0 0H68', { ink: '#6c7080', w: 2 }),
          1,
          -5,
        ),
      )
      .join('')
  )
}
/** A tube to look into, and the star that its mirrors make. */
function tube(): string {
  const wedge =
    path('M0 0L-15 -56H15Z', { fill: '#dff1fb', w: 0 }) +
    path('M0 0L-9 -33L6 -36Z', { fill: TINT.r.fill, w: 0 }) +
    path('M-9 -33L-15 -56L2 -56L6 -36Z', { fill: TINT.b.fill, w: 0 }) +
    path('M6 -36L2 -56H15Z', { fill: TINT.y.fill, w: 0 }) +
    path('M0 0L6 -36L10 -37Z', { fill: TINT.g.fill, w: 0 }) +
    oval(-3, -46, 4.4, 4.4, { fill: TINT.p.fill, w: 0 })
  const flipped = `<g transform="scale(-1 1)">${wedge}</g>`
  const star = Array.from({ length: 12 }, (_, i) =>
    at(0, 0, i % 2 ? flipped : wedge, 1, i * 30),
  ).join('')
  return (
    box(0, 0, 258, 150, 0, { fill: '#cfe3d3', w: 0 }) +
    box(0, 118, 258, 40, 0, { fill: '#b98352', ink: '#6e4320', w: 3 }) +
    at(
      70,
      84,
      oval(6, 30, 66, 6, { fill: 'rgba(50,30,20,.28)', w: 0 }) +
        box(-62, -22, 116, 46, 5, { fill: '#8a3f6f', ink: INK, w: 3.6 }) +
        path('M-58 -14H50', { ink: '#c77aa9', w: 5 }) +
        box(-48, -24, 14, 50, 2, { fill: '#fbc231', ink: INK, w: 3 }) +
        box(20, -24, 14, 50, 2, { fill: '#fbc231', ink: INK, w: 3 }) +
        oval(54, 1, 11, 23, { fill: '#dff1fb', ink: INK, w: 3.6 }) +
        path('M54 -12l6 9l-12 0ZM50 6l9 1l-5 9Z', { fill: TINT.r.fill, ink: INK, w: 1.6 }) +
        oval(-62, 1, 9, 23, { fill: '#6b2d54', ink: INK, w: 3.6 }),
      0.92,
      -6,
    ) +
    path('M128 62L142 44M128 92L142 110', {
      ink: '#5b7f66',
      w: 3.6,
      more: 'stroke-dasharray="6 7"',
    }) +
    at(
      196,
      75,
      oval(0, 0, 59, 59, { fill: '#2b2230', w: 0 }) + star + oval(0, 0, 58, 58, { ink: INK, w: 6 }),
    )
  )
}
export const PICTURES = [rose(), bench(), tube()] as const
