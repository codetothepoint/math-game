// The three pictures of For real? (specs/stalls/w04-kite-shop.md KS-35, EW-04), as SVG text, each 258 by 150.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { at, n, text } from './pen.ts'

/** Somebody who looks at a leaf, and a key that forks and forks again. */
function key(): string {
  const leaf = (k: number, fill: string, edge: string): string =>
    at(
      0,
      0,
      path('M0 20V-2', { ink: edge, w: 3 }) +
        path('M0 8Q-20 0 -13 -16Q-8 -12 0 -24Q8 -12 13 -16Q20 0 0 8Z', {
          fill,
          ink: edge,
          w: 2.8,
        }) +
        path('M0 6V-14M0 2L-9 -6M0 2L9 -6', { ink: edge, w: 1.8 }),
      k,
    )
  const long = (k: number): string =>
    at(
      0,
      0,
      path('M0 22V0', { ink: '#1f5417', w: 3 }) +
        path('M0 10Q-12 -6 0 -26Q12 -6 0 10Z', { fill: '#a8e08f', ink: '#1f5417', w: 2.8 }) +
        path('M0 8V-16', { ink: '#1f5417', w: 1.8 }),
      k,
    )
  const fork = (x: number, y: number, dx: number, dy: number, yes: boolean): string =>
    path(`M${n(x)} ${n(y)}Q${n(x)} ${n(y + dy * 0.5)} ${n(x + dx)} ${n(y + dy)}`, {
      ink: yes ? '#2f9e44' : '#b9a58a',
      w: yes ? 6 : 4.4,
    })
  const ask = (x: number, y: number): string =>
    oval(x, y, 11, 11, { fill: '#fff', ink: '#1f6fb5', w: 3 }) + text(x, y, 15, '?', '#1f6fb5')
  return (
    box(0, 0, 258, 150, 0, { fill: '#dff2d2', w: 0 }) +
    path('M0 122Q70 108 140 122T258 118V150H0Z', { fill: '#a8d98c', w: 0 }) +
    // who looks
    path('M18 150Q18 104 50 104T82 150Z', { fill: '#f2683c', w: 3.4 }) +
    oval(50, 76, 25, 25, { fill: '#8a5a3c', w: 3.4 }) +
    path('M25 76Q20 44 50 45Q80 44 76 72Q66 58 48 62Q32 60 25 76Z', { fill: '#221617', w: 3 }) +
    oval(57, 78, 3, 4, { fill: INK, w: 0 }) +
    oval(70, 78, 2.6, 3.8, { fill: INK, w: 0 }) +
    path('M57 88q6 5 11 0', { w: 2.6 }) +
    path('M72 128Q92 128 96 110', { w: 15 }) +
    path('M72 128Q92 128 96 110', { ink: '#f2683c', w: 9 }) +
    at(99, 84, leaf(0.95, '#67bb54', '#1f5417')) +
    oval(98, 106, 7, 7, { fill: '#8a5a3c', w: 3 }) +
    // the key
    fork(184, 26, -32, 38, true) +
    fork(184, 26, 34, 38, false) +
    fork(152, 64, -20, 38, false) +
    fork(152, 64, 24, 38, true) +
    ask(184, 24) +
    ask(152, 62) +
    at(222, 84, long(0.84)) +
    at(130, 124, long(0.72)) +
    oval(178, 122, 23, 23, { fill: '#fff', ink: '#2f9e44', w: 4 }) +
    at(178, 124, leaf(0.84, '#67bb54', '#1f5417'))
  )
}

/** A boy, a gorge with its falls, and the kite on the far side. */
function gorge(): string {
  const falls = [115, 122, 129, 136, 143]
    .map((x, i) => `M${n(x)} ${n(66 + (i % 2) * 3)}V88`)
    .join('')
  return (
    box(0, 0, 258, 150, 0, { fill: '#bfe6f7', w: 0 }) +
    path('M120 26q4 -12 16 -8q8 -10 18 0q12 0 10 10Z', { fill: '#fff', w: 0 }) +
    // the falls, far back: the bridge was some way down the river from them
    path('M84 62H176V120H84Z', { fill: '#8aa98d', w: 0 }) +
    path('M110 64H149V96H110Z', { fill: '#5fb8e0', w: 0 }) +
    path(falls, { ink: '#e9f8ff', w: 3.4 }) +
    path('M102 96q8 -9 14 -2q7 -9 14 0q8 -9 14 0q8 -6 14 2V150H102Z', { fill: '#eefaff', w: 0 }) +
    path('M104 98H156L178 156H82Z', { fill: '#3f9fcb', w: 0 }) +
    path('M118 112h16M108 126h22M134 136h26M100 142h20', { ink: '#bfe6f7', w: 2.8 }) +
    // two cliffs
    path('M-6 92H78L88 98L82 114L90 130L84 156H-6Z', { fill: '#b58a5c', ink: '#5d3511', w: 3.6 }) +
    path('M264 84H182L172 92L178 110L170 126L176 156H264Z', {
      fill: '#b58a5c',
      ink: '#5d3511',
      w: 3.6,
    }) +
    path('M-6 90H80', { ink: '#5da05a', w: 8 }) +
    path('M264 82H181', { ink: '#5da05a', w: 8 }) +
    // a tree that holds the other end
    path('M232 82V50', { ink: '#5d3511', w: 10 }) +
    oval(232, 38, 22, 20, { fill: '#67bb54', ink: '#1f5417', w: 3.4 }) +
    // the boy
    path('M28 88V68M38 88V68', { w: 10 }) +
    path('M28 86V68M38 86V68', { ink: '#4b5f86', w: 5 }) +
    path('M20 70Q20 46 33 46T46 70Z', { fill: '#fbc231', w: 3 }) +
    oval(33, 33, 13, 13, { fill: '#f2c49c', w: 3 }) +
    path('M18 29Q20 16 34 17Q46 17 47 27Z', { fill: '#7a5230', w: 3 }) +
    path('M44 28H55', { ink: '#7a5230', w: 4.6 }) +
    oval(38, 34, 1.9, 2.6, { fill: INK, w: 0 }) +
    path('M35 40q4 3 7 -1', { w: 2 }) +
    path('M42 54L58 48', { w: 9 }) +
    path('M42 54L58 48', { ink: '#fbc231', w: 4.4 }) +
    oval(59, 47, 4, 4, { fill: '#f2c49c', w: 2.4 }) +
    // string and kite
    path('M59 47Q128 66 196 34', { ink: INK, w: 2.4 }) +
    path('M196 8L210 22L196 46L182 22Z', { fill: '#ef5d43', ink: '#7d1f10', w: 3.2 }) +
    path('M196 8V46M182 22H210', { ink: '#7d1f10', w: 1.8 }) +
    path('M196 46q8 6 2 12t4 12', { w: 2 })
  )
}

/** A wall of small pyramids over a lake, and a man among them. */
function pyramids(): string {
  const S = 15
  const H = S * 0.87
  let cells = ''
  const ROWS = 6
  for (let row = 0; row < ROWS; row++) {
    const many = 14 - row
    for (let i = 0; i < many; i++) {
      const x = 129 - (many * S) / 2 + i * S
      const y = 20 + row * H
      // Each is a triangle with its two slanted faces.
      cells +=
        path(`M${n(x)} ${n(y)}H${n(x + S)}L${n(x + S / 2)} ${n(y + H)}Z`, {
          fill: '#f0634a',
          ink: '#7d1f10',
          w: 1.6,
        }) +
        path(`M${n(x + S / 2)} ${n(y + 4)}L${n(x + S)} ${n(y)}L${n(x + S / 2)} ${n(y + H)}Z`, {
          fill: '#c23a26',
          w: 0,
        })
    }
  }
  return (
    box(0, 0, 258, 150, 0, { fill: '#cdebf7', w: 0 }) +
    path('M0 104Q50 86 110 100T258 96V112H0Z', { fill: '#7fbf7a', w: 0 }) +
    box(0, 108, 258, 44, 0, { fill: '#3f9fcb', w: 0 }) +
    path('M14 120h26M60 132h34M180 118h30M206 136h34M120 142h24', { ink: '#8fd0ea', w: 3 }) +
    cells +
    // the man, lying in the middle
    box(112, 62, 34, 20, 4, { fill: '#7d1f10', w: 0 }) +
    oval(129, 71, 9, 9, { fill: '#f2c49c', w: 2.6 }) +
    path('M119 68Q120 58 129 58T139 68Z', { fill: '#5b4634', w: 2.4 }) +
    oval(126, 72, 1.5, 2, { fill: INK, w: 0 }) +
    oval(132.6, 72, 1.5, 2, { fill: INK, w: 0 }) +
    path('M126 76.4q3 2 6 0', { w: 1.6 }) +
    // the rope, and the boat that pulls
    path('M129 98Q160 122 206 116', { w: 2.2 }) +
    path('M200 116H244L236 130H208Z', { fill: '#fff6e0', w: 3 }) +
    box(214, 105, 15, 11, 2, { fill: '#8d5a3a', w: 2.6 }) +
    path('M226 105V94', { w: 5 }) +
    oval(232, 88, 5, 4, { fill: '#fff', w: 0 }) +
    oval(241, 82, 7, 5, { fill: '#fff', w: 0 })
  )
}
export const PICTURES: readonly string[] = [key(), gorge(), pyramids()]
