// The animals of Fourfair's surprises: a mouse, a goat on its hind legs, a goose in parts, and a small dog in a cap. Each looks along +z,
// its feet at 0.

/** A mouse standing up, about 0.62 high. */
export function mouse(k) {
  const fur = { c: '#b9b2b6', ink: '#4a4048', w: 0.7 },
    pink = { c: '#f2b3b0', ink: '#7a3f42', w: 0.5 }
  for (const s of [-1, 1])
    k.soft(s * 0.07, 0.03, 0.04, 0.05, 0.03, 0.09, 0.9, { ...pink, n: 7, m: 4 })
  k.soft(0, 0.2, 0, 0.13, 0.17, 0.12, 0.9, { ...fur, n: 10, m: 6 })
  k.ball(0, 0.19, 0.055, 0.09, { c: '#efe9ea', n: 8, m: 5, flat: 1, sy: 1.25 })
  k.ball(0, 0.42, 0.03, 0.125, { ...fur, n: 11, m: 7 })
  k.rod([0, 0.4, 0.11], [0, 0.385, 0.215], 0.06, 7, { ...fur, r1: 0.028 })
  k.ball(0, 0.39, 0.225, 0.026, { c: '#e0707a', ink: '#7a3f42', n: 6, m: 4, w: 0.4 })
  for (const s of [-1, 1]) {
    k.push().move(s * 0.115, 0.535, -0.01).rx(Math.PI / 2) // prettier-ignore
    k.cyl(0, -0.015, 0, 0.092, 0.092, 0.03, 11, { ...fur, w: 0.6 })
    k.cyl(0, 0.014, 0, 0.06, 0.06, 0.005, 9, { ...pink, w: 0 })
    k.pop()
    k.ball(s * 0.055, 0.45, 0.135, 0.021, { c: '#1d1718', n: 6, m: 4, flat: 1 })
  }
  k.tube([[0, 0.08, -0.1], [0.04, 0.05, -0.22], [0.12, 0.09, -0.3], [0.14, 0.2, -0.3]], 0.016, 5, { ...pink }) // prettier-ignore
}
/** A goat standing on its hind legs, about 1.3 high. */
export function goat(k) {
  const fur = { c: '#fffaf0', ink: '#5a4636', w: 0.8 },
    hoof = { c: '#4a3a34', ink: '#2a1c18', w: 0.6, rim: 0 }
  for (const s of [-1, 1]) {
    k.cyl(s * 0.12, 0, 0, 0.065, 0.055, 0.1, 7, hoof)
    k.cyl(s * 0.12, 0.09, 0, 0.055, 0.09, 0.34, 7, { ...fur, rim: 0 })
  }
  k.push().move(0, 0.68, 0.02).rx(-0.12) // prettier-ignore
  k.soft(0, 0, 0, 0.23, 0.36, 0.21, 0.86, { ...fur, n: 13, m: 8, at: (x, y) => (y > -0.35 && y < 0.35 && x > -0.2 ? '#c98a55' : '#fffaf0') }) // prettier-ignore
  k.pop()
  k.ball(0, 0.5, -0.23, 0.07, { ...fur, n: 7, m: 5, sy: 1.4 })
  k.rod([0, 0.92, 0], [0, 1.1, 0.06], 0.11, 8, { ...fur, r1: 0.09 })
  k.soft(0, 1.17, 0.1, 0.13, 0.135, 0.17, 0.86, { ...fur, n: 11, m: 7 })
  k.soft(0, 1.12, 0.27, 0.088, 0.078, 0.09, 0.86, { c: '#f2dcc2', ink: '#5a4636', n: 9, m: 6, w: 0.6 }) // prettier-ignore
  k.cyl(0, 0.9, 0.23, 0.008, 0.045, 0.16, 6, { c: '#c98a55', ink: '#5a4636', rim: 0, w: 0.5 })
  for (const s of [-1, 1]) {
    k.ball(s * 0.115, 1.21, 0.18, 0.03, { c: '#231512', n: 6, m: 4, flat: 1 })
    k.ball(s * 0.22, 1.22, 0.04, 0.09, { c: '#c98a55', ink: '#5a4636', n: 8, m: 5, sy: 0.45, sz: 0.55, w: 0.6 }) // prettier-ignore
    k.tube([[s * 0.05, 1.28, 0.08], [s * 0.07, 1.42, 0.02], [s * 0.1, 1.48, -0.09]], 0.026, 6, { c: '#d8c8a8', ink: '#5a4636', w: 0.5 }) // prettier-ignore
  }
}
/** Two arms held out in front, whose hands meet where a mallet is held: at 0, 0. */
export const arms = (k, wide, long, c, ink) => {
  for (const s of [-1, 1])
    k.rod([s * wide, 0, -long], [s * 0.03, 0, 0], 0.045, 6, { c, ink, w: 0.6 })
}

const WHITE = { c: '#ffffff', ink: '#5b6677', w: 0.8 },
  BEAK = { c: '#f59a2c', ink: '#7a3d08', w: 0.6 }
/** A goose without her neck and her legs: her neck begins at 0, 0.62, 0.24. */
export function gooseBody(k) {
  k.soft(0, 0.5, 0, 0.23, 0.225, 0.4, 0.9, { ...WHITE, n: 14, m: 8 })
  k.push().move(0, 0.56, -0.36).rx(0.5) // prettier-ignore
  k.soft(0, 0, -0.06, 0.12, 0.06, 0.17, 0.9, { ...WHITE, n: 9, m: 5 })
  k.pop()
  for (const s of [-1, 1]) {
    k.push().move(s * 0.21, 0.53, -0.04).rz(s * 0.12) // prettier-ignore
    k.soft(0, 0, 0, 0.055, 0.15, 0.3, 0.9, { ...WHITE, c: '#eef1f4', n: 9, m: 6, w: 0.6 })
    for (const y of [-0.04, 0.03]) k.seg([s * 0.056, y, -0.2], [s * 0.056, y - 0.01, 0.12], '#b9c2cc', 0.6) // prettier-ignore
    k.pop()
  }
}
/** Her leg, from her hip at 0, 0. */
export function gooseLeg(k) {
  k.rod([0, 0.02, 0], [0, -0.28, 0.01], 0.026, 6, BEAK)
  k.solid([[-0.02, -0.3, -0.04], [0.02, -0.3, -0.04], [0.09, -0.3, 0.13], [0, -0.3, 0.16], [-0.09, -0.3, 0.13], [0, -0.25, 0]], [[0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 4, 5], [4, 0, 5], [4, 3, 2, 1, 0]], BEAK) // prettier-ignore
}
/** Her neck, straight up from 0, 0, so high. */
export const NECK = 0.42
export function gooseNeck(k) {
  k.rod([0, -0.08, -0.04], [0, NECK, 0], 0.115, 9, { ...WHITE, r1: 0.066 })
}
/** Her head, from the top of her neck, looking along +z. */
export function gooseHead(k) {
  k.soft(0, 0.05, 0.03, 0.095, 0.095, 0.13, 0.9, { ...WHITE, n: 11, m: 7, w: 0.7 })
  k.push().move(0, 0.035, 0.14).rx(Math.PI / 2 + 0.06) // prettier-ignore
  k.cyl(0, 0, 0, 0.062, 0.034, 0.17, 7, { ...BEAK, rim: 0 })
  k.pop()
  for (const s of [-1, 1])
    k.ball(s * 0.08, 0.08, 0.075, 0.02, { c: '#17141d', n: 6, m: 4, flat: 1 })
}

/** A small brown dog, sitting up or lying down; the cap of a steward on its head. */
export function dog(k, lies) {
  const fur = { c: '#a8713f', ink: '#46240f', w: 0.75 },
    pale = { c: '#f3dcb8', ink: '#46240f', w: 0.6 },
    y = lies ? 0.15 : 0.34
  if (lies) for (const [x, z] of [[-0.1, 0.3], [0.1, 0.3]]) k.rod([x, 0.05, z - 0.12], [x, 0.045, z + 0.1], 0.045, 6, pale) // prettier-ignore
  k.soft(0, y, 0, 0.15, 0.145, 0.3, 0.9, { ...fur, n: 12, m: 7 })
  k.tube(
    [
      [0, y + 0.06, -0.28],
      [0.03, y + 0.2, -0.38],
      [0.02, y + 0.32, -0.36],
    ],
    0.03,
    5,
    { ...fur },
  )
  k.push().move(0, y + (lies ? 0.09 : 0.24), 0.3)
  k.rod([0, -0.1, -0.1], [0, 0.05, 0], 0.09, 7, fur)
  k.ball(0, 0.08, 0.03, 0.14, { ...fur, n: 11, m: 7 })
  k.soft(0, 0.04, 0.17, 0.07, 0.06, 0.1, 0.9, { ...pale, n: 9, m: 5 })
  k.ball(0, 0.075, 0.265, 0.03, { c: '#231512', n: 6, m: 4, flat: 1 })
  for (const s of [-1, 1]) {
    k.push().move(s * 0.125, 0.12, 0).rz(s * 0.25) // prettier-ignore
    k.soft(0, -0.07, 0, 0.03, 0.1, 0.065, 0.9, { ...fur, c: '#7a4a24', n: 8, m: 5 })
    k.pop()
    if (lies)
      k.path([[s * 0.03, 0.115, 0.158], [s * 0.055, 0.1, 0.16], [s * 0.08, 0.115, 0.145]], '#231512', 0.9) // prettier-ignore
    else k.ball(s * 0.055, 0.12, 0.15, 0.021, { c: '#231512', n: 6, m: 4, flat: 1 })
  }
  k.cyl(0, 0.185, 0.02, 0.105, 0.115, 0.07, 11, { c: '#3f7fcb', ink: '#12305a', w: 0.65 })
  k.box(0, 0.185, 0.12, 0.16, 0.015, 0.09, { c: '#12305a', ink: '#12305a', w: 0.5, edge: 0 })
  k.ball(0, 0.225, 0.13, 0.022, { c: '#fbc231', ink: '#7a4c05', n: 6, m: 4, w: 0.4 })
  k.pop()
}
