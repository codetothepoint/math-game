// The three pictures of For real? (specs/stalls/w04-festival-planner.md FV-26), as SVG text, each 258 by 150.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import { at, critter, handAt } from './critter.ts'
import { face } from './lessons.ts'
import { STILL, picture } from './pictures.ts'
import { STRONG } from './ticket.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
/** A station's wall with five towns' clocks, no two of them alike, and somebody with a train to catch. */
const station = ((): string => {
  let boards = ''
  for (let x = 14; x < 258; x += 30) boards += `M${n(x)} 0V112`
  const clocks = (
    [
      [36, 36, 11, 58],
      [83, 28, 12, 0],
      [131, 36, 12, 3],
      [179, 28, 11, 55],
      [225, 36, 12, 9],
    ] as const
  )
    .map(
      ([x, y, h, m]) =>
        path(`M${n(x)} ${n(y - 34)}V${n(y - 20)}`, { w: 4 }) + face(x, y, 21, h, m, '', false),
    )
    .join('')
  return (
    box(0, 0, 258, 150, 0, { fill: '#f7e3bd', w: 0 }) +
    path(boards, { ink: '#ecd29d', w: 3 }) +
    box(-4, 112, 266, 44, 0, { fill: '#c98f55', ink: '#8a5426', w: 3.4 }) +
    clocks +
    // A train that is leaving, by one of them.
    path('M150 124V84H176V98H214Q224 98 224 108V124Z', { fill: '#d9402f', w: 3.4 }) +
    box(156, 90, 13, 14, 3, { fill: '#cdeefb', w: 2.6 }) +
    path('M202 98V84H198V78H214V84H210V98Z', { fill: '#3b3358', w: 3 }) +
    [162, 188, 210].map((x) => oval(x, 126, 8, 8, { fill: '#fbc231', w: 3 })).join('') +
    path('M224 108H262', { w: 6 }) +
    oval(222, 70, 9, 7, { fill: '#fff', ink: '#c9bda4', w: 2.6 }) +
    oval(236, 62, 7, 5.6, { fill: '#fff', ink: '#c9bda4', w: 2.4 }) +
    at(
      84,
      146,
      critter('sheep', { mood: 'wide', arms: [138, 34], shirt: '#2f9c93', tilt: -7 }),
      0.74,
    ) +
    box(104, 124, 25, 19, 4, { fill: '#a9713e', w: 3 }) +
    path('M111 124v-5h11v5', { w: 3 })
  )
})()
/** Noon, and noon again: a dog who has lunch at both. */
const noons = ((): string => {
  const lunch = (x: number, glad: boolean): string => {
    const { x: hx, y: hy } = handAt(1, 70)
    return at(
      x,
      147,
      critter('dog', {
        mood: glad ? 'glad' : 'wide',
        arms: [28, 70],
        shirt: '#4b8fdc',
        open: glad ? 0 : 0.5,
      }) +
        path(`M${n(hx - 12)} ${n(hy + 2)}L${n(hx + 3)} ${n(hy - 22)}L${n(hx + 18)} ${n(hy + 2)}Z`, {
          fill: '#f7d79b',
          w: 3.4,
        }) +
        path(`M${n(hx - 6)} ${n(hy - 5)}h18`, { ink: '#5da05a', w: 4.6 }),
      0.66,
    )
  }
  return (
    box(0, 0, 258, 150, 0, { fill: '#bfe6f7', w: 0 }) +
    path('M0 150V116Q60 100 129 114T258 110V150Z', { fill: '#a5d99a', ink: '#6fae62', w: 3.4 }) +
    oval(129, 20, 13, 13, { fill: '#ffd84f', ink: '#d99b16', w: 3 }) +
    path('M129 1v-6M110 20h-7M148 20h7M116 33l-5 5M142 33l5 5', { ink: '#d99b16', w: 3.6 }) +
    [58, 190]
      .map(
        (x) =>
          path(`M${n(x)} 60V142`, { w: 10 }) +
          path(`M${n(x)} 60V142`, { ink: '#6d8a86', w: 4 }) +
          face(x, 40, 30, 12, 0, '', false),
      )
      .join('') +
    path('M98 58H134M125 50L136 58L125 67', { ink: '#c23b14', w: 5.4 }) +
    lunch(92, true) +
    lunch(223, false)
  )
})()
/** Six of them, on legs as long as they were. */
const relay = ((): string => {
  const legs = [5, 10, 5, 10, 5, 7.195]
  const who = ['run', 'hop', 'egg', 'skip', 'sack', 'back']
  const all = legs.reduce((a, b) => a + b, 0)
  const z = 242 / all
  let x = 8
  let strip = ''
  let folk = ''
  legs.forEach((leg, i) => {
    const w = leg * z
    strip +=
      box(x, 112, w, 18, 3, { fill: STRONG[i] ?? '', w: 2.6 }) +
      word(x + w / 2, 126, leg === 7.195 ? 13 : 14, String(leg), '#fff')
    folk += at(x + w / 2, i % 2 ? 106 : 84, picture(who[i] ?? '', STILL), 0.42)
    x += w
  })
  return (
    box(0, 0, 258, 150, 0, { fill: '#bfe6f7', w: 0 }) +
    path('M0 60Q50 34 110 52T258 44V150H0Z', { fill: '#a5d99a', w: 0 }) +
    path('M-4 66H262V150H-4Z', { fill: '#dd8650', ink: '#8a4a20', w: 3.4 }) +
    path('M0 88H258', { ink: '#ffe9d2', w: 2.6, more: 'stroke-dasharray="12 9"' }) +
    folk +
    strip +
    word(129, 145, 13, 'kilometers', '#fff3e2') +
    path('M249 28V112', { ink: INK, w: 5 }) +
    path('M249 30h-26v16h26Z', { fill: '#fffaf0', w: 2.8 }) +
    path('M223 30h8.6v8h-8.6ZM240.400 30h8.600v8h-8.600ZM231.700 38h8.700v8h-8.700Z', {
      fill: '#33303a',
      w: 0,
    })
  )
})()
export const PICTURES = [station, noons, relay] as const
