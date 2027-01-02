// What Share the water is drawn with (specs/games/w09-growth.md GG-901 to GG-904): the green hillside with its terraces, runnels of stone,
// gates of wood that turn on a wheel, glass tanks, and the gardens.
import { C } from '../../places/world-09/colors.js'
import { box as rect, INK, oval, path, word } from '../draw.ts'
import { n } from '../fair.ts'
import { fill } from '../scene.ts'
import type { View } from '../stage.ts'
import { ALL } from './hills.ts'
import type { At, Lie, Room } from './lay.ts'

const WATER = '#4fb0d0'
const LIGHT = '#c9eef6'
const GOLD = C.gold2
const some = (i: number, by = 0.618): number => (i * by) % 1

/** The hillside: a strip of sky and the rim, and under it one green terrace below another, each with its edge of layered rock. */
export function hillside(v: View, lie: Lie): string {
  const [x, w] = [v.left - 10, v.right - v.left + 20]
  const rim = Math.max(26, Math.min(92, (lie.gates[0]?.[1] ?? 90) - lie.r - 26))
  const wave = (y: number, i: number, deep: number): string => {
    const [a, b] = [i % 2 ? 6 : -6, i % 2 ? -5 : 7]
    return `M${n(x)} ${n(y)}Q${n(x + w * 0.25)} ${n(y + a)} ${n(x + w * 0.5)} ${n(y)}T${n(x + w)} ${n(y + b)}V${n(y + deep)}Q${n(x + w * 0.75)} ${n(y + deep + b)} ${n(x + w * 0.5)} ${n(y + deep)}T${n(x)} ${n(y + deep + a)}Z`
  }
  const greens = ['#c3dcae', '#cbe2b6', '#bcd8a8', '#c8dfb2']
  // never so far apart that the hill is bare between them
  const edges = [rim]
  for (const y of lie.steps) {
    const last = edges.at(-1) ?? rim
    const more = Math.floor((y - last) / 130)
    for (let j = 1; j <= more; j++) edges.push(last + ((y - last) * j) / (more + 1))
    edges.push(y)
  }
  const terraces = edges
    .map((y, i) => {
      const grass = fill(v, greens[i % 4] as string, y)
      const rock = path(wave(y - 4, i, 15), { fill: '#e7c0a4', w: 0 }) + path(wave(y + 4, i + 1, 5), { fill: '#d9a48c', w: 0 }) // prettier-ignore
      return grass + rock
    })
    .join('')
  // tufts and small flowers, wherever nothing stands
  const tufts = Array.from({ length: Math.ceil(w / 22) }, (_, i) => {
    const [a, b] = [x + some(i + 2, 0.5698) * w, rim + 26 + some(i + 3, 0.7548) * (v.bottom - rim - 20)] // prettier-ignore
    return i % 5
      ? path(`M${n(a)} ${n(b)}l-3 -7M${n(a)} ${n(b)}v-9M${n(a)} ${n(b)}l4 -6`, { ink: '#a3c790', w: 2.2 }) // prettier-ignore
      : oval(a, b, 2.8, 2.8, { fill: ['#fffaf0', '#f6dc9a', '#e9c3d6'][i % 3] ?? '', w: 0 })
  }).join('')
  return fill(v, '#f6e2c2', v.top - 10, rim + 8) + trees(v, rim) + terraces + tufts
}
/** The dark trees of the Hollow, small and pale along the top of the hill. */
function trees(v: View, y: number): string {
  const w = v.right - v.left
  return Array.from({ length: Math.ceil(w / 74) + 1 }, (_, i) => {
    const [x, h] = [v.left + 20 + i * 74 + some(i + 1) * 34, 24 + some(i, 0.37) * 18]
    return i % 3 === 1
      ? oval(x, y - 6, 17, 15, { fill: '#b6cfa4', w: 0 })
      : path(`M${n(x)} ${n(y - h)}Q${n(x + 9)} ${n(y - h * 0.3)} ${n(x + 6)} ${n(y + 2)}H${n(x - 6)}Q${n(x - 9)} ${n(y - h * 0.3)} ${n(x)} ${n(y - h)}Z`, { fill: '#9dc0ae', w: 0 }) // prettier-ignore
  }).join('')
}

/** What goes on by itself for a while after each turn: the light on the water runs down, and a duck swims from side to side. */
export const RUNS = `<style>.run{animation:run .7s linear 12}.swim{animation:swim 3.4s ease-in-out 4 alternate}
@keyframes run{to{stroke-dashoffset:-20px}}@keyframes swim{from{transform:translateX(-9px)}to{transform:translateX(9px)}}</style>`

/** How wide a stream is, for so many eighths. */
export const wideOf = (eighths: number, r: number): number =>
  eighths < 0.02 ? 0 : 1.6 + (eighths / ALL) * r * 0.86
/** An empty runnel: a groove between two rows of stone. */
export const groove = (d: string, r: number): string =>
  path(d, { ink: '#6f6272', w: r * 1.46 }) +
  path(d, { ink: '#f0e4d2', w: r * 1.46 - 4.4 }) +
  path(d, { ink: '#6f6272', w: r * 1.02 + 1.6 }) +
  path(d, { ink: '#b5a69a', w: r * 1.02 - 1.6 })
/** And the water in it. */
export function stream(d: string, eighths: number, r: number): string {
  const wide = wideOf(eighths, r)
  if (!wide) return ''
  return (
    path(d, { ink: C.waterI, w: wide + 2.4 }) +
    path(d, { ink: WATER, w: wide }) +
    path(d, {
      ink: LIGHT,
      w: Math.max(1, wide * 0.24),
      more: 'class="run" stroke-dasharray="7 13"',
    })
  )
}

/**
 * A gate: a wooden wheel with pegs round it, and on it a spout that the water runs down. lean: -1 to the left, 0 in the middle, 1 to the
 * right. held: a finger has it.
 */
export function gate([x, y]: At, r: number, lean: number, eighths: number, held: boolean): string {
  // prettier-ignore
  const turn = lean * 52
  const k = r / 24
  const pegs = Array.from({ length: 8 }, (_, i) => {
    const a = ((i * 45 + 22.5 + turn) * Math.PI) / 180
    return oval(x + Math.sin(a) * r * 1.02, y - Math.cos(a) * r * 1.02, 4.4 * k, 4.4 * k, { fill: '#e2ad62', w: 2.2 }) // prettier-ignore
  }).join('')
  const wide = wideOf(eighths, r)
  const spout = (w: number, l: Parameters<typeof path>[1]): string => path(`M${n(-w)} -14V12L0 ${n(12 + w * 0.8)}L${n(w)} 12V-14Z`, l) // prettier-ignore
  return (
    pegs +
    oval(x, y, r * 0.94, r * 0.94, { fill: held ? '#f2c983' : '#dba661', w: 3.2 }) +
    oval(x, y, r * 0.7, r * 0.7, { ink: '#b67f3e', w: 1.8 }) +
    `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(-turn)}) scale(${n(k * 100)}e-2)">` +
    spout(11, { fill: '#f7e3bd', w: 3 }) +
    (wide
      ? path('M0 -12V16', { ink: C.waterI, w: Math.min(15, wide / k + 2) }) +
        path('M0 -12V16', { ink: WATER, w: Math.min(13, wide / k) }) +
        path('M0 -12V16', { ink: LIGHT, w: Math.max(1, (wide / k) * 0.24), more: 'class="run" stroke-dasharray="7 13"' }) // prettier-ignore
      : '') +
    oval(0, -13, 3.4, 3.4, { fill: GOLD, w: 2 }) +
    '</g>'
  )
}

/** The tank beside a garden: how much is in it, and the line it has to come to. got: how far that has turned to gold. */
export function tank(
  { x, y, w, h }: Room,
  eighths: number,
  needs: number,
  got: number,
  k: number,
): string {
  // prettier-ignore
  const at = (e: number): number => y + h - (h * e) / ALL
  const level = at(eighths)
  const goal = at(needs)
  const marks = Array.from({ length: ALL - 1 }, (_, i) => {
    const long = (i + 1) % 4 === 0 ? 0.42 : (i + 1) % 2 === 0 ? 0.3 : 0.2
    return `M${n(x)} ${n(at(i + 1))}h${n(w * long)}`
  }).join('')
  const size = 12.6 * k
  const flag = 31 * k
  const [fx, fy] = [x + w + 2, Math.max(y + 1, Math.min(y + h - size * 1.3, goal - size * 0.68))]
  return (
    rect(x - 3, y + h - 1, w + 6, 8, 3, { fill: '#b9aab0', w: 2.6 }) +
    rect(x, y, w, h, 4, { fill: '#f4fbfb', w: 0 }) +
    (eighths > 0.02
      ? rect(x, level, w, y + h - level, 3, { fill: WATER, w: 0 }) +
        rect(x, level, w, Math.min(4, y + h - level), 2, { fill: LIGHT, w: 0 })
      : '') +
    path(marks, { ink: '#4b5a72', w: 1.6 }) +
    path(`M${n(x + w - 6)} ${n(y + 7)}V${n(y + h - 10)}`, {
      ink: '#ffffff',
      w: 3,
      more: 'opacity=".7"',
    }) + // prettier-ignore
    path(`M${n(x)} ${n(y)}V${n(y + h)}H${n(x + w)}V${n(y)}`, { ink: INK, w: 3 }) +
    // the goal: dashes, and gold all the way once it is reached
    (got > 0.5
      ? path(`M${n(x - 4)} ${n(goal)}H${n(x + w + 4)}`, { ink: INK, w: 7.5 }) +
        path(`M${n(x - 4)} ${n(goal)}H${n(x + w + 4)}`, { ink: GOLD, w: 4.4 })
      : path(`M${n(x - 4)} ${n(goal)}H${n(x + w + 4)}`, { ink: '#fffaf0', w: 5, more: 'opacity=".8"' }) + // prettier-ignore
        path(`M${n(x - 3)} ${n(goal)}H${n(x + w + 3)}`, {
          ink: INK,
          w: 2.8,
          more: 'stroke-dasharray="5 5.5"',
        })) + // prettier-ignore
    rect(fx, fy, flag, size * 1.36, 5, { fill: got > 0.5 ? GOLD : '#fffaf0', w: 2.2 }) +
    word(fx + flag / 2, fy + size * 0.98, size, 'goal')
  )
}

const HEADS = [
  ['#f4b93f', '#7a4a18'],
  ['#e2705c', '#fbe39a'],
  ['#8f7fd6', '#fbe39a'],
  ['#ee93b4', '#fffaf0'],
] as const
/** One plant, its foot at 0, 0. up: 0 hangs its head, 1 stands up. bloom: 0 is a bud. */
function plant(
  kind: number,
  high: number,
  up: number,
  bloom: number,
  side: number,
  k: number,
): string {
  // prettier-ignore
  const [petal, eye] = HEADS[kind % HEADS.length] ?? HEADS[0]
  const bend = (1 - up) * side
  const [hx, hy] = [bend * high * 0.27, -high * (0.52 + 0.48 * up)]
  // it goes up, and where there is too little water over and down again
  const tip: At = [hx + bend * 5 * k, hy + (1 - up) * high * 0.26]
  const leaf = (y: number, d: number): string => {
    const lift = (0.9 - 1.7 * (1 - up)) * 7 * k
    return path(`M0 ${n(y)}q${n(d * 7 * k)} ${n(-lift - 4)} ${n(d * 14 * k)} ${n(-lift)}q${n(-d * 5 * k)} ${n(8 * k)} ${n(-d * 14 * k)} ${n(lift)}Z`, { fill: up > 0.6 ? '#6fb56a' : '#a5b069', w: 2 }) // prettier-ignore
  }
  const green = up > 0.6 ? '#4d8f55' : '#8a9455'
  const r = (4.6 + 3.2 * bloom) * k
  const head =
    bloom > 0.1
      ? Array.from({ length: 7 }, (_, i) => {
          const a = (i / 7) * 2 * Math.PI
          return oval(tip[0] + Math.sin(a) * r * 1.05, tip[1] - Math.cos(a) * r * 1.05, r * 0.72 * bloom, r * 0.72 * bloom, { fill: petal, w: 1.8 }) // prettier-ignore
        }).join('') + oval(tip[0], tip[1], r * 0.74, r * 0.74, { fill: eye, w: 1.8 })
      : oval(tip[0], tip[1], 4.4 * k, 6 * k, { fill: petal, w: 1.8 })
  return (
    path(`M0 0Q0 ${n(-high * 0.9)} ${n(hx)} ${n(hy)}L${n(tip[0])} ${n(tip[1])}`, { ink: green, w: 3.4 * k }) + // prettier-ignore
    leaf(-high * 0.2, 1) +
    leaf(-high * 0.34, -1) +
    head
  )
}
/** A small yellow duck, its keel at 0, 0. */
const duck = (k: number): string =>
  `<g transform="scale(${n(k * 100)}e-2)">` +
  path(
    'M-15 -4Q-20 -12 -14 -13Q-6 -8 2 -11Q0 -24 10 -24Q19 -23 18 -14Q16 -9 13 -7Q12 2 0 2Q-12 2 -15 -4Z',
    { fill: '#fbd75e', w: 2.2 },
  ) + // prettier-ignore
  path('M18 -17L26 -14L17 -12Z', { fill: '#ee8a3a', w: 1.8 }) +
  path('M-9 -5Q-2 -1 4 -6', { w: 1.8 }) +
  oval(12, -18, 1.7, 2.1, { fill: INK, w: 0 }) +
  '</g>'
/**
 * A garden in its bed. up, bloom: as for a plant. wet: how deep in a puddle they stand, 0 to 1, with a duck on it.
 */
export function garden(
  { x, y, w, h }: Room,
  i: number,
  up: number,
  bloom: number,
  wet: number,
  k: number,
): string {
  // prettier-ignore
  const foot = y + h - 12
  const mid = x + w / 2
  const wide = Math.min(w, 116 * k)
  const high = Math.min(h - 32, 74 * k)
  const size = Math.min(k, wide / 78)
  const bed =
    rect(mid - wide / 2, foot - 5, wide, 17, 7, { fill: '#a9754c', w: 2.8 }) +
    rect(mid - wide / 2 + 5, foot - 3, wide - 10, 6, 3, { fill: '#8a5a3a', w: 0 })
  const all = [-1, 0, 1]
    .map((p) => {
      const tall = high * (p ? 0.8 : 1)
      return `<g transform="translate(${n(mid + p * wide * 0.3)} ${n(foot)})">${plant(i, tall, up, bloom, p || 1, size)}</g>`
    })
    .join('')
  const puddle =
    wet > 0.03
      ? `<g opacity="${n(Math.min(1, wet * 3))}">` +
        oval(mid, foot + 3, wide * (0.34 + 0.2 * wet), 8 + 5 * wet, {
          fill: '#7cc6dd',
          ink: C.waterI,
          w: 2.4,
        }) + // prettier-ignore
        oval(mid - wide * 0.14, foot + 1, wide * 0.1, 2, { fill: LIGHT, w: 0 }) +
        `<g transform="translate(${n(mid)} ${n(foot + 4)})"><g class="swim">${duck(size * 0.95)}</g></g></g>`
      : ''
  return bed + all + puddle
}
/** How high the flowers of a garden come, where bees are. */
export const flowers = ({ y, h }: Room, k: number): number => y + h - 20 - Math.min(h - 32, 74 * k)
/** What a garden has and what it needs. */
export function card(
  { x, y, w, h }: Room,
  two: boolean,
  has: string,
  needs: string,
  right: boolean,
  k: number,
): string {
  // prettier-ignore
  const mid = x + w / 2
  const size = 13.4 * k
  return (
    rect(x, y, w, h, 7, { fill: right ? '#fbe7b0' : '#fffaf0', w: 2.6 }) +
    (two
      ? word(mid, y + h * 0.42, size, `Has ${has},`) +
        word(mid, y + h * 0.83, size, `needs ${needs}`)
      : word(mid, y + h / 2 + size * 0.35, size, `Has ${has}, needs ${needs}`))
  )
}
/** A bee, at 0, 0, on its way to the right. flap: its wings. */
export const bee = (flap: number): string =>
  oval(-2, -6, 4, 6 + flap * 2, { fill: '#eaf7fb', w: 1.4 }) +
  oval(3, -6, 4, 6 - flap * 2, { fill: '#eaf7fb', w: 1.4 }) +
  oval(0, 0, 8, 5.4, { fill: '#fbd34f', w: 1.8 }) +
  path('M-2.500 -4.800V4.800M2 -5V5', { w: 2 }) +
  oval(6, -1, 1.1, 1.3, { fill: INK, w: 0 })
