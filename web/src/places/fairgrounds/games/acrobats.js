// The ten acrobats of Fourfair, in the order they come out (specs/games/w04-fairgrounds.md FF-802). Each is named after somebody who
// had to do with numbers in triangles, or with counting, and no two look alike. Drawn by the town's own puppet (../cast.js).
const RED = ['#e4573d', '#c03f28', '#641709'],
  YELLOW = ['#fbc231', '#dc9c14', '#7a4c05'],
  CREAM = '#fff6e0'
const suit = (i) => ({
  ...(i % 2
    ? { shirt: YELLOW, stripes: CREAM, legs: YELLOW, shoe: ['#d9402f', '#520f08'] }
    : { shirt: RED, stripes: CREAM, legs: RED, shoe: ['#fbc231', '#7a4c05'] }),
  collar: CREAM,
  cuff: CREAM,
  size: 0.74,
  leg: 15,
})
export const ACROBATS = [
  { name: 'Blaise', skin: 'fair', style: 'short', neat: 1, hair: '#b5652b', hairLine: '#5e2c0d', hairHi: '#e39a5c', tuft: 1 }, // prettier-ignore
  { name: 'Gladys', skin: 'deep', style: 'afro', hair: '#2a1c1a', hairLine: '#0d0605', hairHi: '#5f463f', lash: 1 }, // prettier-ignore
  { name: 'Pingala', skin: 'tan', style: 'short', neat: 1, hair: '#1f1715', hairLine: '#0a0504', hairHi: '#56423b', moustache: '#1f1715', thickBrow: 1, wide: 21 }, // prettier-ignore
  { name: 'Ingrid', skin: 'fair', style: 'braid', two: 1, neat: 1, hair: '#efc86a', hairLine: '#8a611a', hairHi: '#fff0bd', lash: 1, brow: '#b08432' }, // prettier-ignore
  { name: 'Jia', skin: 'gold', style: 'bun', neat: 1, hair: '#231d24', hairLine: '#0c090d', hairHi: '#5c5262', wide: 20 }, // prettier-ignore
  { name: 'Karaji', skin: 'olive', style: 'short', neat: 1, hair: '#3b2a22', hairLine: '#170d08', hairHi: '#77594a', beard: '#4a342a', trim: 1, thickBrow: 1, wide: 22 }, // prettier-ignore
  { name: 'Argelia', skin: 'ada', style: 'puffs', hair: '#241a17', hairLine: '#0c0605', hairHi: '#5f4a42', lash: 1, wide: 19 }, // prettier-ignore
  { name: 'Tadashi', skin: 'gold', style: 'short', neat: 1, fringe: 1, hair: '#1d1a22', hairLine: '#08070b', hairHi: '#565066', glasses: '#3b3440', wide: 21 }, // prettier-ignore
  { name: 'Florence', skin: 'fair', style: 'bob', noEar: 1, neat: 1, hair: '#dcd9dc', hairLine: '#77707c', hairHi: '#ffffff', old: 1, lash: 1, brow: '#9a929c', wide: 20 }, // prettier-ignore
  { name: 'Theano', skin: 'olive', style: 'tail', hair: '#5a2f1c', hairLine: '#28120a', hairHi: '#94603f', tie: '#3f7fcb', lash: 1, wide: 20 }, // prettier-ignore
].map((look, i) => ({ ...look, ...suit(i) }))
