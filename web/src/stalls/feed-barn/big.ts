// The donkey and the big ones of Feed Barn (specs/stalls/w04-feed-barn.md FE-01, FE-16), drawn as the small ones are (small.ts).
import { oval, path } from '../../town-games/draw.ts'
import { eye, lips, n, put, type Face } from './face.ts'

/** A horse's long head and a donkey's: from its brow at 0, 0 down to its nose, turned to the right. */
function long(
  f: Face,
  c: { coat: string; shade: string; nose: string; ring?: string; blaze?: string },
): string {
  const drop = (f.jaw ?? 0) * 5
  return (
    // The lower jaw, behind.
    path(`M-19 44Q-20 ${n(88 + drop)} 1 ${n(88 + drop)}T21 44Z`, { fill: c.nose }) +
    path(
      'M-29 -4Q-31 -31 0 -31T29 -4Q28 22 23 42Q30 54 27 66Q22 80 0 80T-27 66Q-30 54 -23 42Q-28 22 -29 -4Z',
      { fill: c.coat },
    ) +
    path('M-22 -2Q-21 20 -17 38', { ink: c.shade, w: 7 }) +
    (c.blaze
      ? path('M-2 -20Q6 -22 8 -8Q7 20 12 46H-10Q-4 20 -7 -8Q-7 -18 -2 -20Z', {
          fill: c.blaze,
          w: 0,
        })
      : '') +
    path('M-24 44Q-12 36 0 38T24 44Q30 54 26 66Q22 79 0 79T-26 66Q-30 54 -24 44Z', {
      fill: c.nose,
      w: 0,
    }) +
    path('M-23 42Q-30 54 -27 66Q-22 80 0 80T27 66Q30 54 23 42', { w: 5 }) +
    oval(-11, 54, 4, 5.4, { fill: '#4a2c2a', w: 0 }) +
    oval(12, 54, 4, 5.4, { fill: '#4a2c2a', w: 0 }) +
    lips(1, 67 + drop * 0.5, 13, f) +
    (c.ring
      ? oval(-16, 0, 13.5, 15.5, { fill: c.ring, w: 0 }) +
        oval(17, 0, 13, 15.5, { fill: c.ring, w: 0 })
      : '') +
    eye(-16, 0, 10, f.eyes) +
    eye(17, 0, 10, f.eyes)
  )
}

export function donkey(f: Face, body = true): string {
  const up = f.ears ?? 0
  const c = { coat: '#a9a3b8', shade: '#8b849c', nose: '#fff3e2', ring: '#fff3e2' }
  const ear = (x: number, lean: number): string =>
    put(
      x,
      -122,
      path('M-11 8Q-19 -34 -1 -66Q18 -36 11 8Z', { fill: c.coat }) +
        path('M-4 2Q-9 -28 -1 -50Q9 -28 5 2Z', { fill: '#f0b3b3', w: 0 }) +
        path('M-7 -46Q-4 -58 -1 -64Q6 -54 9 -46Q1 -52 -7 -46Z', { fill: '#5b5468', w: 0 }),
      ` rotate(${n(lean * (1 - up * 0.7))})`,
    )
  return (
    (body
      ? path('M-42 44Q-44 -44 -18 -104L22 -78Q24 -30 34 44Z', { fill: c.coat }) +
        path('M-32 40Q-34 -20 -22 -60', { ink: c.shade, w: 8 }) +
        // The mane stands up like a brush.
        path(
          'M-44 30L-52 20L-43 8L-52 -4L-41 -16L-49 -30L-36 -38L-42 -54L-28 -60L-32 -78L-14 -80V-60Q-34 -20 -36 34Z',
          {
            fill: '#5b5468',
            w: 4.4,
          },
        )
      : '') +
    ear(-22, -26) +
    ear(17, 20) +
    path('M-12 -122L-12 -140L-3 -130L3 -143L8 -130L16 -137L14 -118Z', { fill: '#5b5468', w: 4 }) +
    put(0, -100, long(f, c), ' rotate(-13)')
  )
}

export interface Coat {
  readonly coat: string
  readonly shade: string
  readonly nose: string
  readonly blaze: string
  readonly mane: string
  readonly shine: string
}
const CHESTNUT: Coat = {
  coat: '#c97b3f',
  shade: '#a85f2a',
  nose: '#f0c79c',
  blaze: '#fff8ea',
  mane: '#5b2d1c',
  shine: '#8a4a2c',
}
export function horse(f: Face, body = true, c: Coat = CHESTNUT): string {
  const up = f.ears ?? 0
  const { mane } = c
  const ear = (x: number, lean: number): string =>
    put(
      x,
      -127,
      path('M-10 8Q-14 -14 0 -30Q14 -14 10 8Z', { fill: c.coat }) +
        path('M-4 4Q-6 -9 0 -18Q7 -9 4 4Z', { fill: c.shine, w: 0 }),
      ` rotate(${n(lean * (1 - up))})`,
    )
  return (
    (body
      ? path('M-48 44Q-50 -52 -20 -116L24 -80Q26 -30 38 44Z', { fill: c.coat }) +
        path('M-16 40Q-20 -10 -4 -36', { ink: c.shade, w: 7 }) +
        path(
          'M-8 -134Q-38 -128 -46 -96Q-58 -88 -54 -68Q-66 -54 -58 -36Q-68 -18 -58 -2Q-64 18 -54 34Q-30 34 -26 10Q-16 -4 -24 -22Q-12 -40 -20 -58Q-10 -76 -14 -96Z',
          { fill: mane },
        ) +
        path('M-42 -84Q-34 -70 -38 -52M-46 -34Q-38 -20 -44 -2', { ink: c.shine, w: 4 })
      : path('M-8 -134Q-38 -128 -42 -96Q-50 -76 -40 -60L-14 -96Z', { fill: mane })) +
    ear(-21, -18) +
    ear(16, 16) +
    put(
      0,
      -102,
      long(f, c) +
        // The forelock falls between its eyes.
        path(
          'M-17 -30Q-4 -40 14 -31Q18 -18 8 -4Q6 -14 1 -14Q0 -2 -8 4Q-8 -10 -12 -12Q-18 -20 -17 -30Z',
          {
            fill: mane,
            w: 4,
          },
        ),
      ' rotate(-15)',
    )
  )
}

/** A cow's broad head and an ox's, looking a little to the right. */
function broad(f: Face, c: { coat: string; nose: string; dark: string }, marks = ''): string {
  const drop = (f.jaw ?? 0) * 5
  return (
    path(`M-20 -44Q-20 ${n(-12 + drop)} 8 ${n(-12 + drop)}T36 -44Z`, { fill: c.nose }) +
    path(
      'M-34 -92Q-36 -122 4 -122T43 -92Q43 -72 35 -58Q42 -46 38 -36Q32 -20 8 -20T-23 -36Q-28 -46 -22 -58Q-33 -72 -34 -92Z',
      { fill: c.coat },
    ) +
    marks +
    path('M-22 -57Q-8 -64 7 -64T35 -57Q43 -46 38 -35Q32 -20 8 -20T-23 -35Q-28 -46 -22 -57Z', {
      fill: c.nose,
    }) +
    oval(-5, -48, 4.6, 6, { fill: c.dark, w: 0, more: 'transform="rotate(20 -5 -48)"' }) +
    oval(20, -48, 4.6, 6, { fill: c.dark, w: 0, more: 'transform="rotate(-20 20 -48)"' }) +
    lips(8, -33 + drop * 0.5, 14, f)
  )
}

export function cow(f: Face, body = true): string {
  const up = f.ears ?? 0
  const [coat, patch] = ['#fffdf6', '#4a4152']
  const ear = (side: 1 | -1, fill: string): string =>
    put(
      side * 34 + 4,
      -96,
      path('M-4 -9Q22 -20 38 -4Q43 4 34 9Q14 16 -4 8Z', { fill }) +
        path('M8 -3Q22 -8 31 1Q18 8 8 4Z', { fill: '#f3a7b0', w: 0 }) +
        (side > 0 ? path('M22 4h15v15h-15Z', { fill: '#ffd23f', w: 3.4 }) : ''),
      ` scale(${String(side)} 1) rotate(${n(12 - up * 34)})`,
    )
  const horn = (side: 1 | -1): string =>
    put(
      side * 21 + 4,
      -117,
      path('M-10 4Q-6 -8 2 -22Q18 -16 9 6Z', { fill: '#fff0cf' }) +
        path('M1 -20Q12 -16 9 -8Q3 -8 -3 -12Z', { fill: '#b69a76', w: 0 }),
      ` scale(${String(side)} 1)`,
    )
  return (
    (body
      ? path('M-46 44Q-46 -34 -20 -60H34Q54 -34 52 44Z', { fill: coat }) +
        path('M-44 44Q-46 -4 -36 -26Q-14 -20 -14 2Q-16 26 -30 44Z', { fill: patch, w: 0 }) +
        path('M-46 44Q-46 -34 -20 -60', { w: 5 }) +
        path('M26 44Q20 22 36 12Q50 10 51 24L52 44Z', { fill: patch, w: 0 }) +
        path('M34 -60Q54 -34 52 44', { w: 5 })
      : '') +
    ear(-1, patch) +
    ear(1, coat) +
    horn(-1) +
    horn(1) +
    broad(
      f,
      { coat, nose: '#ffb3bd', dark: '#a84a5c' },
      path('M-32 -90Q-34 -118 -4 -120Q2 -100 -4 -80Q-12 -62 -24 -64Q-31 -76 -32 -90Z', {
        fill: patch,
        w: 0,
      }) +
        path('M-34 -92Q-36 -122 4 -122', { w: 5 }) +
        path('M-22 -58Q-33 -72 -34 -92', { w: 5 }),
    ) +
    path('M-8 -122Q2 -108 6 -104Q8 -112 14 -108Q18 -116 18 -122Q4 -130 -8 -122Z', {
      fill: patch,
      w: 4,
    }) +
    eye(-13, -83, 10, f.eyes, { lash: true }) +
    eye(25, -83, 10, f.eyes, { lash: true })
  )
}

export function ox(f: Face, body = true): string {
  const up = f.ears ?? 0
  const [coat, shade, hair] = ['#a4552f', '#7f3c1c', '#c9713a']
  const ear = (side: 1 | -1): string =>
    put(
      side * 33 + 4,
      -90,
      path('M-4 -8Q18 -14 34 4Q36 14 26 14Q10 16 -4 9Z', { fill: coat }) +
        path('M-2 10l4 9l5 -7l5 9l5 -8l7 7l2 -9', { ink: hair, w: 5 }),
      ` scale(${String(side)} 1) rotate(${n(22 - up * 40)})`,
    )
  // The horns are most of him: out, and up.
  const horn = (side: 1 | -1): string =>
    put(
      side * 24 + 4,
      -112,
      path('M-6 9Q34 14 42 -34Q44 -40 49 -34Q58 22 2 28Q-8 24 -6 9Z', { fill: '#fff0cf' }) +
        path('M42 -30Q44 -41 49 -34Q52 -22 49 -12Q43 -12 39 -16Z', { fill: '#7d6a55', w: 0 }),
      ` scale(${String(side)} 1)`,
    )
  return (
    (body
      ? path('M-52 44Q-54 -36 -24 -62H38Q60 -36 58 44Z', { fill: coat }) +
        path('M-42 40Q-44 -8 -30 -32', { ink: shade, w: 8 }) +
        path('M-18 -16l6 14l7 -10l8 14l8 -13l8 12l6 -15', { ink: shade, w: 5 })
      : '') +
    ear(-1) +
    ear(1) +
    horn(-1) +
    horn(1) +
    broad(f, { coat, nose: '#e9b58c', dark: '#6b3420' }) +
    // A ring in his nose.
    path('M1 -41Q-1 -25 8 -25T15 -41', { w: 7.4 }) +
    path('M1 -41Q-1 -25 8 -25T15 -41', { ink: '#ffd23f', w: 3.4 }) +
    eye(-13, -80, 9.5, f.eyes) +
    eye(26, -80, 9.5, f.eyes) +
    // Hair over his eyes: he never minds.
    path(
      'M-32 -112Q-10 -138 22 -126Q42 -120 41 -100Q36 -92 32 -96Q32 -84 25 -88Q21 -80 15 -90Q10 -78 3 -88Q-2 -72 -10 -86Q-16 -72 -21 -84Q-28 -78 -30 -90Q-36 -100 -32 -112Z',
      { fill: hair },
    ) +
    path('M-18 -116Q-20 -102 -17 -94M0 -122Q-2 -106 1 -96M18 -120Q18 -106 21 -98', {
      ink: '#e89a5c',
      w: 4,
    })
  )
}
