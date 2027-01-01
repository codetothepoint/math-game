// The three pictures of For real? (specs/stalls/w04-slide-repair.md SR-27), as SVG text, each 258 by 150.
import { box, INK, path, word } from '../../town-games/draw.ts'
import { go } from './ground.ts'
import { at, n, pt, tag } from './pen.ts'
import { rider } from './riders.ts'
import { slice } from './tool.ts'
import { pipe, PIPE } from './yard.ts'

const sky = (fill = '#cdebf7'): string => box(0, 0, 258, 150, 0, { fill, w: 0 })
/** A playground's own slide, as steep as one may be. */
const steep = ((): string => {
  const foot = { x: 146, y: 116 }
  const top = go(foot, 130, 102)
  return (
    sky() +
    box(0, 124, 258, 26, 0, { fill: '#f4d99a', ink: '#c9974a', w: 2.6 }) +
    path(`M${n(top.x - 42)} ${n(top.y + 4)}V126M${n(top.x - 6)} ${n(top.y + 4)}V126`, { w: 9 }) +
    path(`M${n(top.x - 42)} ${n(top.y + 4)}V126M${n(top.x - 6)} ${n(top.y + 4)}V126`, {
      ink: '#e4573d',
      w: 4.6,
    }) +
    path([0, 1, 2, 3, 4].map((i) => `M${n(top.x - 42)} ${n(112 - i * 14)}h36`).join(''), {
      ink: INK,
      w: 4,
    }) +
    box(top.x - 48, top.y + 1, 50, 8, 3, { fill: '#ffc93c', w: 3 }) +
    at(top.x - 24, top.y + 1, rider('otto', { mood: 'glad' }), 0.66) +
    slice(foot, 58, 130, 50, 'rgba(255,201,60,.75)', '#c98706') +
    path(`M${n(foot.x)} ${n(foot.y)}H74`, {
      ink: '#8a5a00',
      w: 3,
      more: 'stroke-dasharray="6 6"',
    }) +
    pipe([top, foot, { x: 212, y: 116 }], 15, PIPE) +
    tag(190, 62, '50° at most', 15, { edge: '#c98706', ink: '#7a5200' }) +
    path('M138 68Q118 72 112 84', { ink: '#c98706', w: 3 })
  )
})()
/** A pipe in the curved shoe of a bender, with its marks, and how far it is bent out of straight: that is what the tool counts. */
const bender = ((): string => {
  const c = { x: 104, y: 16 }
  const r = 98
  const mark = (d: number, text: string): string => {
    const at0 = go(c, 270 + d, r - 2)
    const p = go(c, 270 + d, r - 24)
    return (
      path(`M${pt(at0)}L${pt(go(c, 270 + d, r - 9))}`, { ink: '#fff', w: 3.4 }) +
      word(p.x, p.y + 4.4, 12.5, text, '#fff')
    )
  }
  const end = go(c, 315, r + 9)
  const along = go(end, 45, 62)
  const a = go(c, 315, r + 9)
  // Where the straight pipe and the bent one would meet.
  const v = { x: end.x - (c.y + r + 9 - end.y), y: c.y + r + 9 }
  return (
    sky('#f3e6cf') +
    box(0, 130, 258, 20, 0, { fill: '#d9b98b', ink: '#a27a45', w: 2.6 }) +
    path(`M${n(c.x - 10)} ${n(c.y + 40)}L${n(c.x - 46)} -14`, { w: 19 }) +
    path(`M${n(c.x - 10)} ${n(c.y + 40)}L${n(c.x - 46)} -14`, { ink: '#f2c230', w: 12.6 }) +
    path(
      `M${pt(go(c, 262, r))}A${n(r)} ${n(r)} 0 0 0 ${pt(go(c, 330, r))}L${pt(go(c, 330, 44))}Q${n(c.x + 10)} ${n(c.y + 20)} ${n(c.x - 24)} ${n(c.y + 34)}Z`,
      { fill: '#3f8fdc', w: 3.4 },
    ) +
    slice(v, 62, 0, 45, 'rgba(255,201,60,.75)', '#c98706') +
    path(`M${pt(v)}H250`, { ink: '#8a5a00', w: 3, more: 'stroke-dasharray="6 6"' }) +
    // The pipe, bent round it by 45 degrees.
    ((d: string): string =>
      path(d, { w: 15 }) + path(d, { ink: '#aeb9c6', w: 9 }) + path(d, { ink: '#e3e9ef', w: 3 }))(
      `M6 ${n(c.y + r + 9)}H${n(c.x)}A${n(r + 9)} ${n(r + 9)} 0 0 0 ${pt(a)}L${pt(along)}`,
    ) +
    path(`M${n(c.x - 30)} ${n(c.y + r - 8)}q-9 4 -9 17`, { w: 7 }) +
    mark(10, '10°') +
    mark(30, '30°') +
    mark(45, '45°') +
    tag(227, 94, '45°', 15, { edge: '#c98706', ink: '#7a5200' })
  )
})()
/** A slide wound round a red tower by the river. */
const tower = ((): string => {
  const turns = Array.from({ length: 12 }, (_, i) => i)
  const half = (i: number, front: boolean): string => {
    const y = 27 + i * 8.9
    const w = 38 - i * 1.1
    return front
      ? `M${n(128 - w)} ${n(y)}Q128 ${n(y + 11)} ${n(128 + w)} ${n(y + 4)}`
      : `M${n(128 + w)} ${n(y + 4)}Q128 ${n(y - 2)} ${n(128 - w)} ${n(y + 8.9)}`
  }
  const tube = (d: string): string =>
    path(d, { w: 6.6 }) + path(d, { ink: '#dfe6ee', w: 3.6 }) + path(d, { ink: '#fff', w: 1.2 })
  const lattice = `M112 140L120 22M144 140L136 22M112 140L138 112L117 88L137 64L121 42L135 24M144 140L118 112L139 88L119 64L135 42L121 24`
  return (
    sky() +
    path('M0 128V104h22V90h18v38h20v-22h16v22M182 128V98h16v-14h14v44h16v-26h30v26', {
      fill: '#a9c3d6',
      w: 0,
    }) +
    box(0, 128, 258, 22, 0, { fill: '#9bd277', ink: '#5f9c3e', w: 2.6 }) +
    tube(turns.map((i) => half(i, false)).join('')) +
    path(lattice, { w: 7.6 }) +
    path(lattice, { ink: '#d8342a', w: 4 }) +
    path('M98 22Q128 -4 158 22L150 34H106Z', { fill: '#d8342a', w: 3.2 }) +
    path('M108 22h40', { ink: '#ffd9c9', w: 4 }) +
    tube(turns.map((i) => half(i, true)).join('')) +
    tube('M102 133.8Q92 142 76 140') +
    at(58, 138, rider('mina', { mood: 'glad', up: 1, pose: 'stand' }), 0.5) +
    path('M176 58L160 70', { ink: '#5b6b7c', w: 3.4 }) +
    box(172, 32, 76, 42, 9, { fill: '#fffaf0', ink: '#5b6b7c', w: 2.8 }) +
    word(210, 50, 15, '584 feet', INK) +
    word(210, 67, 14, 'of slide', INK)
  )
})()
export const PICTURES: readonly string[] = [steep, bender, tower]
