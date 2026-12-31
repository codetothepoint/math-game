// What fills a tank, a cart or a prize table in Festival Planner (specs/stalls/w04-festival-planner.md FV-18): jugs of lemonade, bales of
// hay and prizes. Each stands on 0, 0 and is about 100 wide and 105 high at most.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { at, head } from './critter.ts'

const LEMON = '#ffe25a'
const DEEP = '#e8b91c'
const n = (v: number): string => String(Math.round(v * 10) / 10)
const slice = (x: number, y: number, r = 10): string =>
  oval(x, y, r, r, { fill: '#ffd42e', w: 3 }) +
  oval(x, y, r * 0.66, r * 0.66, { fill: '#fff6b8', w: 0 }) +
  path(
    `M${n(x)} ${n(y - r * 0.6)}v${n(r * 1.2)}M${n(x - r * 0.55)} ${n(y - r * 0.3)}l${n(r * 1.1)} ${n(r * 0.6)}M${n(x + r * 0.55)} ${n(y - r * 0.3)}l${n(-r * 1.1)} ${n(r * 0.6)}`,
    { ink: '#e8b91c', w: 2 },
  )

/** `full`: whether there is lemonade in it still. */
const JUG: Readonly<Record<string, (full: boolean) => string>> = {
  cup: (full) =>
    oval(0, -3, 34, 6, { fill: '#fffaf0', w: 3.4 }) +
    path('M24 -36q17 0 14 12t-20 8', { w: 11 }) +
    path('M24 -36q17 0 14 12t-20 8', { ink: '#ffb3cd', w: 5 }) +
    path('M-26 -44H26Q26 -6 0 -6T-26 -44Z', { fill: '#ffb3cd', w: 3.8 }) +
    oval(0, -44, 26, 7, { fill: full ? LEMON : '#d67f9d', w: 3.4 }) +
    path('M-16 -28q4 12 12 15', { ink: '#ffdbe7', w: 4.4 }) +
    oval(10, -25, 3.6, 3.6, { fill: '#fff', w: 0 }),
  jug: (full) =>
    path('M20 -48q22 -2 18 18t-22 12', { w: 12 }) +
    path('M20 -48q22 -2 18 18t-22 12', { ink: '#7fb7e8', w: 5.4 }) +
    path('M-16 -66L-28 -72L-20 -54Q-30 -34 -24 -10Q0 0 24 -10Q30 -34 18 -54V-66Z', {
      fill: '#7fb7e8',
      w: 3.8,
    }) +
    oval(1, -66, 17, 5.4, { fill: full ? LEMON : '#4f86bb', w: 3.4 }) +
    path('M-24 -30Q0 -22 25 -30', { ink: '#fffaf0', w: 5.4 }) +
    path('M-17 -44q-4 6 -4 12', { ink: '#cfe6fa', w: 4.4 }),
  teapot: (full) =>
    path('M-32 -40Q-52 -36 -58 -62L-46 -60Q-42 -52 -30 -54Z', { fill: '#8fc77a', w: 3.8 }) +
    path('M32 -56q24 -4 20 18t-24 12', { w: 12 }) +
    path('M32 -56q24 -4 20 18t-24 12', { ink: '#8fc77a', w: 5.4 }) +
    oval(0, -35, 38, 31, { fill: '#8fc77a', w: 3.8 }) +
    (full
      ? oval(0, -63, 17, 5, { fill: LEMON, w: 3.2 })
      : oval(0, -63, 17, 5, { fill: '#5f9150', w: 3.2 })) +
    [0, 1, 2, 3, 4]
      .map((i) =>
        oval(Math.cos(i * 1.257) * 8, -34 + Math.sin(i * 1.257) * 8, 5.4, 5.4, {
          fill: '#fffaf0',
          w: 0,
        }),
      )
      .join('') +
    oval(0, -34, 5, 5, { fill: '#fbc231', w: 0 }) +
    path('M-26 -46q4 -10 12 -12', { ink: '#cdeabf', w: 4.4 }),
  vase: (full) =>
    path('M26 -70q26 2 22 28t-28 18', { w: 11 }) +
    path('M26 -70q26 2 22 28t-28 18', { ink: '#dff3fa', w: 4.8 }) +
    path('M-26 -84L-38 -90L-28 -70L-26 -4H26V-84Z', { fill: '#dff3fa', w: 3.8 }) +
    (full
      ? path('M-25 -66H24V-6H-24Z', { fill: LEMON, w: 0 }) +
        path('M-25 -66H24', { ink: '#fff6b8', w: 5 }) +
        slice(-6, -28) +
        slice(10, -47, 8)
      : '') +
    path('M-26 -84L-38 -90L-28 -70L-26 -4H26V-84Z', { w: 3.8 }) +
    path('M-17 -58V-16', { ink: '#fff', w: 5 }),
  boot: (full) =>
    path('M-20 -86H16V-38Q46 -34 46 -8Q46 -2 40 -2H-20Z', { fill: '#ffb52e', w: 3.8 }) +
    path('M-24 -2H46', { w: 10 }) +
    path('M-22 -2H44', { ink: '#8a5a1a', w: 4 }) +
    box(-24, -91, 44, 11, 5, { fill: '#ffd36b', w: 3.6 }) +
    oval(-2, -89, 18, 4.4, { fill: full ? LEMON : '#a86d12', w: 3 }) +
    path('M-11 -72V-24', { ink: '#ffdf94', w: 5 }) +
    path('M20 -30q14 3 17 14', { ink: '#ffdf94', w: 4.4 }),
  bucket: (full) =>
    path('M-32 -62Q0 -122 32 -62', { w: 5 }) +
    path('M-36 -64H36L27 -3H-27Z', { fill: '#a9bccb', w: 3.8 }) +
    oval(0, -64, 36, 9, { fill: full ? LEMON : '#6d8396', w: 3.6 }) +
    (full ? slice(8, -65, 9) : '') +
    path('M-32 -42Q0 -32 32 -42M-29 -18Q0 -8 29 -18', { ink: '#7d93a6', w: 4 }) +
    path('M-22 -48L-18 -14', { ink: '#dfe9f0', w: 5 }),
  can: (full) =>
    path('M-26 -66q-14 0 -14 14t12 12M26 -66q14 0 14 14t-12 12', { w: 6 }) +
    path('M-15 -92V-80Q-32 -74 -32 -56V-4H32V-56Q32 -74 15 -80V-92Z', { fill: '#cfd8e2', w: 3.8 }) +
    oval(0, -93, 18, 5.6, { fill: full ? LEMON : '#77899a', w: 3.4 }) +
    path('M-32 -52H32M-32 -16H32', { ink: '#8c9dae', w: 4 }) +
    path('M-21 -62V-12', { ink: '#fff', w: 5.4 }) +
    oval(4, -34, 13, 12, { fill: LEMON, ink: DEEP, w: 3 }) +
    path('M12 -44q6 -6 9 -1', { ink: '#5da05a', w: 5 }),
}

const HAY = '#f3c64c'
const DARK = '#b8851b'
const straws = (w: number, h: number): string => {
  let d = ''
  for (let i = 0; i < 16; i++) {
    const x = -w / 2 + 9 + ((i * 37) % (w - 26))
    d += `M${n(x)} ${n(-8 - ((i * 23) % (h - 18)))}l10 ${i % 2 ? 3 : -3}`
  }
  return (
    path(d, { ink: '#d9a22c', w: 3 }) +
    path(
      `M${n(-w / 2)} ${n(-h * 0.3)}l-8 3M${n(w / 2)} ${n(-h * 0.6)}l8 -4M${n(w / 2)} ${n(-h * 0.25)}l7 3M${n(-w / 2)} ${n(-h * 0.7)}l-7 -4M-14 ${n(-h)}l-3 -7M12 ${n(-h)}l4 -7`,
      { ink: DARK, w: 3.4 },
    )
  )
}
const block = (w: number, h: number, string: string): string =>
  box(-w / 2, -h, w, h, 9, { fill: HAY, w: 3.8 }) +
  straws(w, h) +
  path(`M${n(-w * 0.24)} ${n(-h)}V0M${n(w * 0.24)} ${n(-h)}V0`, { w: 8 }) +
  path(`M${n(-w * 0.24)} ${n(-h + 2)}V-2M${n(w * 0.24)} ${n(-h + 2)}V-2`, { ink: string, w: 3.6 })
const flower = (x: number, y: number, petal: string, eye: string, k = 1): string =>
  at(
    x,
    y,
    [0, 1, 2, 3, 4, 5]
      .map((i) =>
        oval(Math.cos(i * 1.047) * 7, Math.sin(i * 1.047) * 7, 4.8, 4.8, { fill: petal, w: 2.2 }),
      )
      .join('') + oval(0, 0, 5, 5, { fill: eye, w: 2.2 }),
    k,
  )
const BALE: Readonly<Record<string, () => string>> = {
  daisy: () => block(66, 44, '#e8628f') + flower(0, -46, '#fff', '#fbc231', 1.25),
  straw: () =>
    block(74, 50, '#4b8fdc') +
    path('M-6 -50Q-14 -72 -22 -76M0 -50Q0 -74 2 -82M6 -50Q14 -70 24 -74', { w: 7 }) +
    path('M-6 -50Q-14 -72 -22 -76M0 -50Q0 -74 2 -82M6 -50Q14 -70 24 -74', { ink: '#f7dc86', w: 3 }),
  clover: () =>
    block(80, 54, '#5da05a') +
    at(
      0,
      -66,
      path('M0 4Q2 14 0 20', { ink: '#3f7d3c', w: 5 }) +
        [-1, 0, 1]
          .map((i) => oval(i * 12, i ? 0 : -11, 9, 8.6, { fill: '#7cc458', w: 3 }))
          .join('') +
        oval(0, 1, 4, 4, { fill: '#7cc458', w: 0 }),
    ),
  poppy: () =>
    block(86, 58, '#e4573d') +
    flower(-22, -62, '#ff6f5a', '#3b3358', 1.1) +
    flower(4, -67, '#8fb8f5', '#fbc231', 1.2) +
    flower(27, -62, '#ffd84f', '#a8620f', 1.05),
  oat: () => at(20, -76, head('mouse', 'calm'), 0.6) + block(92, 62, '#8d63c9'),
  round: () =>
    oval(0, -44, 46, 44, { fill: HAY, w: 3.8 }) +
    path('M-34 -44A34 32 0 1 1 6 -12.6M-22 -40A22 21 0 1 1 8 -24M-11 -42A11 10 0 1 1 6 -34.6', {
      ink: DARK,
      w: 4,
    }) +
    path('M-46 -40l-8 2M44 -58l8 -4M-26 -82l-5 -6M30 -78l6 -5', { ink: DARK, w: 3.4 }),
}

const PRIZE: Readonly<Record<string, () => string>> = {
  yoyo: () =>
    path('M0 -46Q-28 -70 -6 -84T20 -98', { w: 3.4 }) +
    path('M20 -98a6 6 0 1 1 8 5', { w: 3.4 }) +
    oval(0, -28, 28, 28, { fill: '#e4483a', w: 3.8 }) +
    oval(0, -28, 17, 17, { fill: '#ffd84f', w: 3 }) +
    path('M0 -39l3.4 7.4l8 .8l-6 5.4l1.8 8l-7.2 -4.2l-7.2 4.2l1.8 -8l-6 -5.4l8 -.8Z', {
      fill: '#fffaf0',
      w: 2.2,
    }),
  duck: () =>
    path(
      'M-38 -26Q-46 -42 -34 -44Q-22 -34 -6 -36Q-18 -72 10 -78Q36 -80 36 -56Q34 -44 26 -38Q40 -28 34 -12Q28 0 -4 0Q-34 0 -38 -26Z',
      { fill: '#ffd84f', w: 3.8 },
    ) +
    path('M34 -62Q52 -62 50 -54Q42 -46 33 -50Z', { fill: '#f58a2e', w: 3.2 }) +
    oval(20, -60, 3.8, 5, { fill: INK, w: 0 }) +
    oval(21.4, -62, 1.4, 1.6, { fill: '#fff', w: 0 }) +
    path('M-20 -24Q-8 -10 10 -20', { ink: '#d99b16', w: 4 }),
  lolly: () =>
    path('M0 -36V-3', { w: 10 }) +
    path('M0 -36V-3', { ink: '#fffaf0', w: 4 }) +
    oval(0, -64, 32, 32, { fill: '#ff8fb5', w: 3.8 }) +
    path('M0 -64m0 0q10 -8 12 4t-16 12t-16 -20t24 -18t22 26t-18 22', { ink: '#fff', w: 6 }) +
    path('M-14 -28L0 -34L14 -28L12 -18L0 -28L-12 -18Z', { fill: '#4b8fdc', w: 3 }),
  kite: () =>
    path('M0 -30Q-22 -20 -6 -12T-10 0', { w: 3.4 }) +
    path('M-20 -20l12 2l-9 8ZM2 -10l-12 -1l8 9Z', { fill: '#fbc231', w: 2.4 }) +
    path('M4 -104L38 -68L0 -28L-30 -72Z', { fill: '#4b8fdc', w: 3.8 }) +
    path('M4 -104L38 -68L2 -70Z', { fill: '#ffd84f', w: 0 }) +
    path('M2 -70L0 -28L-30 -72Z', { fill: '#e4573d', w: 0 }) +
    path('M4 -104L38 -68L0 -28L-30 -72ZM4 -104L0 -28M-30 -72L38 -68', { w: 3.6 }),
  drum: () =>
    path('M-36 -50V-12Q0 8 36 -12V-50Z', { fill: '#e4483a', w: 3.8 }) +
    path('M-36 -46L-18 -6L0 -40L18 -6L36 -46', { ink: '#fffaf0', w: 4 }) +
    path('M-36 -14Q0 6 36 -14', { ink: '#fbc231', w: 6 }) +
    oval(0, -50, 36, 11, { fill: '#fffaf0', w: 3.8 }) +
    path('M-22 -92L6 -54M34 -90L-2 -56', { w: 9 }) +
    path('M-22 -92L6 -54M34 -90L-2 -56', { ink: '#e0a85e', w: 4 }) +
    oval(7, -53, 5, 5, { fill: '#e0a85e', w: 3 }) +
    oval(-3, -55, 5, 5, { fill: '#e0a85e', w: 3 }),
  bear: () =>
    oval(-20, -7, 12, 9, { fill: '#d9a066', w: 3.6 }) +
    oval(20, -7, 12, 9, { fill: '#d9a066', w: 3.6 }) +
    path('M-20 -44Q-38 -36 -32 -24M20 -44Q38 -36 32 -24', { w: 16 }) +
    path('M-20 -44Q-38 -36 -32 -24M20 -44Q38 -36 32 -24', { ink: '#d9a066', w: 9 }) +
    oval(0, -28, 24, 24, { fill: '#d9a066', w: 3.8 }) +
    oval(0, -25, 13, 14, { fill: '#f6dcae', w: 0 }) +
    at(0, -72, head('bear', 'calm'), 0.86) +
    path('M-13 -52L0 -46L13 -52V-40L0 -46L-13 -40Z', { fill: '#e4483a', w: 3 }),
  tophat: () =>
    path('M-24 -16L-29 -82Q0 -92 29 -82L24 -16Z', { fill: '#463d63', w: 3.8 }) +
    path('M-26 -40Q0 -32 26 -40L24.4 -22Q0 -14 -24.4 -22Z', { fill: '#e4483a', w: 3 }) +
    oval(0, -12, 46, 11, { fill: '#463d63', w: 3.8 }) +
    path('M-24 -17Q0 -9 24 -17', { w: 3.4 }) +
    path('M-17 -74L-14 -46', { ink: '#8479ab', w: 5 }),
  boat: () =>
    path('M2 -26V-98', { w: 7 }) +
    path('M8 -92Q44 -66 40 -34H8Z', { fill: '#fffaf0', w: 3.6 }) +
    path('M-4 -82Q-34 -60 -34 -36H-4Z', { fill: '#ffd84f', w: 3.6 }) +
    path('M-46 -26H48Q42 -2 24 -2H-24Q-40 -2 -46 -26Z', { fill: '#e4483a', w: 3.8 }) +
    path('M-41 -17H43', { ink: '#fffaf0', w: 5 }) +
    path('M2 -98l14 5l-14 6Z', { fill: '#4b8fdc', w: 2.8 }),
}
/** A jug, a bale or a prize. An empty jug has nothing left in it. */
export const goodOf = (who: string, full = true): string =>
  JUG[who]?.(full) ?? BALE[who]?.() ?? PRIZE[who]?.() ?? ''
