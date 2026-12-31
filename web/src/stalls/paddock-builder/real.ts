// The three pictures of For real? (specs/stalls/w04-paddock-builder.md PB-27), as SVG text, each 258 by 150.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { at, beast, turned } from './beasts.ts'
import { roll, round } from './fence.ts'

const f = (v: number): string => v.toFixed(1)
const grass = (tufts: readonly (readonly [number, number])[]): string =>
  box(0, 0, 258, 150, 0, { fill: '#a9dd84', w: 0 }) +
  path(
    tufts.map(([x, y]) => `M${String(x)} ${String(y)}q-3 -3 -4 -8m4 8v-10m0 10q3 -3 4 -8`).join(''),
    {
      ink: '#74b752',
      w: 2.2,
    },
  )
const field = (x: number, y: number, w: number, h: number, u: number): string => {
  const r = round(x, y, w, h, u)
  return r.back + box(x, y, w * u, h * u, 0, { fill: '#5fba46', w: 0 }) + r.front
}
/** Both have 16 squares of room. One takes 16 of fence, and the other 20. */
const square =
  grass([
    [120, 24],
    [240, 34],
    [18, 140],
    [130, 142],
  ]) +
  field(16, 34, 4, 4, 17) +
  at(50, 86, beast('sheep', { how: 'lie', mood: 'doze' }), 0.62) +
  field(112, 50, 8, 2, 17) +
  at(180, 82, beast('sheep', { how: 'lie', mood: 'doze' }), 0.52) +
  at(46, 132, roll(0.36, false), 0.44) +
  at(172, 132, roll(1, false), 0.56)
const cows =
  grass([
    [24, 28],
    [226, 24],
    [40, 138],
    [150, 140],
    [234, 132],
  ]) +
  field(14, 58, 10, 2, 23) +
  at(48, 100, beast('cow', { mood: 'calm' }), 0.6) +
  at(108, 100, beast('cow', { mood: 'sad' }), 0.6) +
  at(166, 100, turned(beast('cow', { mood: 'sly' })), 0.6) +
  at(218, 100, beast('cow', { mood: 'calm' }), 0.6) +
  path('M16 128H242M26 120L14 128L26 136M232 120L244 128L232 136', { ink: '#fff', w: 8 }) +
  path('M16 128H242M26 120L14 128L26 136M232 120L244 128L232 136', { ink: '#1463a8', w: 4 })
function comb(): string {
  const r = 25
  const w = r * Math.sqrt(3)
  let s = box(0, 0, 258, 150, 0, { fill: '#ffe6a3', w: 0 })
  for (let j = 0; j < 5; j++)
    for (let i = -1; i < 7; i++) {
      const [cx, cy] = [i * w + (j % 2 ? w / 2 : 0) + 6, j * r * 1.5 + 2]
      const d =
        [0, 1, 2, 3, 4, 5]
          .map((k) => {
            const a = (k * Math.PI) / 3 + Math.PI / 6
            return `${k ? 'L' : 'M'}${f(cx + Math.cos(a) * r)} ${f(cy + Math.sin(a) * r)}`
          })
          .join('') + 'Z'
      const full = (i * 7 + j * 3) % 4 !== 1
      s +=
        path(d, { fill: full ? '#f6b02c' : '#8a5210', ink: '#fff0bd', w: 7 }) +
        path(d, { ink: '#b86f0c', w: 2 }) +
        (full ? path(`M${f(cx - 9)} ${f(cy - 7)}q4 -7 11 -7`, { ink: '#ffe08a', w: 3.4 }) : '')
    }
  return s
}
const bee = (x: number, y: number, k: number): string =>
  at(
    x,
    y,
    `<g transform="rotate(-12)">${oval(-4, -21, 9, 15, { fill: 'rgba(230,246,255,.9)', w: 2.6 })}${oval(10, -20, 8, 14, { fill: 'rgba(230,246,255,.9)', w: 2.6 })}` +
      `<clipPath id="pb-bee"><ellipse cx="0" cy="0" rx="25" ry="17"/></clipPath>${oval(0, 0, 25, 17, { fill: '#ffd23f', w: 0 })}<g clip-path="url(#pb-bee)">${path('M-14 -20V20M-1 -20V20', { w: 7.4 })}</g>${oval(0, 0, 25, 17, { w: 3 })}` +
      `${path('M-25 0l-7 2.4', { w: 3.4 })}${path('M20 -14q2 -10 9 -11M25 -9q6 -8 12 -6', { w: 2.4 })}` +
      `${oval(16, -4, 4, 4.6, { fill: '#fff', w: 2.2 })}${oval(17.4, -3.6, 1.9, 2.5, { fill: INK, w: 0 })}${path('M13 5q5 4 9 -1', { w: 2.2 })}</g>`,
    k,
  )
const honey = comb() + bee(176, 84, 1.25) + bee(64, 60, 0.8)

export const PICTURES: readonly string[] = [square, cows, honey]
