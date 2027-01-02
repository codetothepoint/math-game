import { WHALE } from '../../../town-games/fish-story/story.ts'
import { C } from '../../world-09/look.js'
// The fish as people picture it (specs/games/w09-growth.md GG-801 to GG-803), for the bubble over somebody's head: always the same
// jolly orange fish, as the basin's own is, as big as they think it is. The biggest is a whale.
export const ORANGE = '#f0883e',
  CREAM = '#fff1d6'
const SVG = 'http://www.w3.org/2000/svg',
  // as big as the real one is drawn, in CSS pixels from nose to tail
  TINY = 11

/** What is drawn in a box 100 wide. Each: a path, what it is filled with, and whether it is outlined. */
const FISH = [
  ['M69 30Q84 10 97 9Q88 30 97 51Q84 50 69 30z', C.gold2, 1],
  ['M30 14Q44 -3 60 13z', C.gold2, 1],
  ['M4 32Q18 7 44 8T78 30Q66 53 42 54T4 32z', ORANGE, 1],
  ['M50 9Q58 30 48 53.6Q41 54.4 37 53.9Q46 30 39 8.2Q45 7.4 50 9z', CREAM, 0],
  ['M44 36Q56 32 58 42Q50 48 44 36z', C.gold2, 1],
]
const BIG = [
  // it blows, from the top of its head
  ['M29 30C29 17 27 12 19 11C14 10.6 11 14 12 18M31 30C31 15 34 9 43 9C49 9 51 13 50 17', null, 2],
  ['M78 50Q86 39 80 29Q89 27 92 35Q97 28 100 31Q100 46 87 58z', ORANGE, 1],
  ['M3 56Q5 31 34 31Q60 31 73 46Q79 52 86 48L89 57Q76 84 40 84Q3 84 3 56z', ORANGE, 1],
  ['M4 61Q20 69 40 66Q50 72 66 78Q55 84 40 84Q8 84 4 61z', CREAM, 0],
  ['M20 67Q24 76 32 83M33 67.4Q38 76 47 83', null, 1],
  ['M47 62Q61 60 62 72Q50 75 47 62z', C.gold2, 1],
]
/** Its eye, and its smile: where the middle of the eye is, how big, and the smile's line. */
const FACE = {
  fish: [21, 25, 4.4, 'M7 36Q15 43 23 37'],
  whale: [20, 53, 3.6, 'M4.5 60Q14 69 28 62'],
}

/** big: how many times as long as the real one. small: for a narrow window, where all of them are smaller, this much. */
export function picture(big, small = 1) {
  const whale = big >= WHALE,
    size = TINY * big * small,
    tall = whale ? 88 : 60,
    svg = document.createElementNS(SVG, 'svg'),
    // its lines are as thick as the town's are, and a little thinner where it is tiny
    line = (100 / size) * Math.min(2.6, 1 + size / 40)
  const draw = (tag, of) => {
    const e = document.createElementNS(SVG, tag)
    for (const [key, v] of Object.entries(of)) e.setAttribute(key, v)
    svg.append(e)
  }
  for (const [key, v] of Object.entries({
    ...{ viewBox: `0 0 100 ${tall}`, width: size, height: (size * tall) / 100 },
    ...{ overflow: 'visible', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' },
  }))
    svg.setAttribute(key, v)
  for (const [d, fill, ink] of whale ? BIG : FISH) {
    if (ink === 2) draw('path', { d, fill: 'none', stroke: C.waterI, 'stroke-width': line * 3.2 })
    draw('path', {
      ...{ d, fill: fill ?? 'none', stroke: ink === 2 ? C.water2 : ink ? C.ink : 'none' },
      'stroke-width': ink === 2 ? line * 1.5 : fill ? line : line * 0.6,
    })
  }
  const [x, y, r, smile] = FACE[whale ? 'whale' : 'fish']
  draw('circle', { cx: x, cy: y, r: Math.max(r, line * 0.9), fill: C.ink })
  if (big > 1) {
    draw('circle', { cx: x - r * 0.3, cy: y - r * 0.35, r: r * 0.35, fill: '#fff' })
    draw('path', { d: smile, fill: 'none', stroke: C.ink, 'stroke-width': line * 0.8 })
  }
  // two small puffs under the bubble, toward whoever thinks this
  for (const [down, r] of [
    [17, 4.2],
    [26, 2.5],
  ])
    draw('circle', {
      ...{ cx: 50, cy: tall + (down * 100) / size, r: (r * 100) / size, fill: '#fffdf6' },
      ...{ stroke: 'var(--line)', 'stroke-width': 240 / size },
    })
  return svg
}
