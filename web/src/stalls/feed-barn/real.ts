// The drawings of Feed Barn's For real? page (specs/stalls/w04-feed-barn.md FE-24, EW-04): horses on a scale, and what each eats in
// a day. One for each card of `REAL` in words.ts.
import { box, oval, path } from '../../town-games/draw.ts'
import type { LessonArt } from '../bakery/view/lesson.js'
import { widthOf } from '../bakery/view/writing.js'
import { stepper } from '../shop/lesson.ts'
import { arrow, GIVEN, words } from '../shop/look.ts'
import { horse, type Coat } from './big.ts'
import { n, put } from './face.ts'
import { HAY, row } from './hay.ts'

const BAY: Coat = {
  coat: '#b8683a',
  shade: '#96502a',
  nose: '#edc29a',
  blaze: '#fff8ea',
  mane: '#4a2a20',
  shine: '#7d4a34',
}
const CREAM: Coat = {
  coat: '#f0c98a',
  shade: '#d3a562',
  nose: '#fff0d8',
  blaze: '#fffdf6',
  mane: '#fff8ea',
  shine: '#dcc7a2',
}
const DARK: Coat = {
  coat: '#7d5444',
  shade: '#603c2e',
  nose: '#d9b29a',
  blaze: '#fffdf6',
  mane: '#33252a',
  shine: '#5e4a50',
}
interface Build {
  readonly coat: Coat
  /** How long its legs are, and how thick; how deep its body is; how big its head is. */
  readonly leg: number
  readonly thick: number
  readonly deep: number
  readonly head: number
  /** Long hair over its hooves, as big workhorses have. */
  readonly feather: boolean
}
const RIDING: Build = { coat: BAY, leg: 88, thick: 21, deep: 84, head: 0.78, feather: false }
const PONY: Build = { coat: CREAM, leg: 46, thick: 23, deep: 92, head: 0.94, feather: false }
const WORK: Build = { coat: DARK, leg: 84, thick: 34, deep: 112, head: 0.86, feather: true }

/** A horse from its side, looking at us, its hooves on y = 0 and about 230 long. */
function steed(b: Build): string {
  const { coat: c, leg, thick, deep } = b
  const under = -leg
  const back = under - deep
  const limb = (x: number, far: boolean): string => {
    const fill = far ? c.shade : c.coat
    const w = thick / 2
    // It grows out of the body without a line; the far ones are behind it anyway.
    const left = `M${n(x - w - 4)} ${n(under - (far ? 20 : 3))}L${n(x - w)} ${n(-leg * 0.45)}V-8`
    const right = `L${n(x + w)} -8V${n(-leg * 0.45)}L${n(x + w + 4)} ${n(under - (far ? 20 : 3))}`
    return (
      path(`${left}${right}V${n(under - (far ? 20 : 12))}H${n(x - w - 4)}Z`, { fill, w: 0 }) +
      path(left + right.replace('L', 'M'), { w: 5 }) +
      path(`M${n(x - w - 3)} 0L${n(x - w + 1)} -13H${n(x + w - 1)}L${n(x + w + 4)} 0Z`, {
        fill: '#4a3d42',
      }) +
      (b.feather
        ? path(
            `M${n(x - w - 2)} -30Q${n(x - w - 12)} -12 ${n(x - w - 7)} -5L${n(x - 4)} -10L${n(x + 3)} -4L${n(x + w + 9)} -7Q${n(x + w + 8)} -20 ${n(x + w + 2)} -30Z`,
            { fill: '#fff8ea', w: 4 },
          )
        : '')
    )
  }
  return (
    // The tail, behind.
    path(
      `M-104 ${n(back + 22)}Q-146 ${n(back + 26)} -138 ${n(under + 6)}Q-140 ${n(under + 30)} -122 ${n(under + 34)}Q-108 ${n(under - 10)} -96 ${n(back + 44)}Z`,
      { fill: c.mane },
    ) +
    limb(-66, true) +
    limb(42, true) +
    path(
      `M-112 ${n(back + deep * 0.42)}Q-110 ${n(back)} -70 ${n(back)}Q-30 ${n(back + 10)} 10 ${n(back + 4)}Q92 ${n(back - 6)} 96 ${n(back + deep * 0.5)}Q94 ${n(under - 4)} 50 ${n(under + 2)}Q-20 ${n(under + 14)} -72 ${n(under - 2)}Q-110 ${n(under - 6)} -112 ${n(back + deep * 0.42)}Z`,
      { fill: c.coat },
    ) +
    path(`M-90 ${n(under - 14)}Q-20 ${n(under + 2)} 44 ${n(under - 12)}`, { ink: c.shade, w: 7 }) +
    limb(-88, false) +
    limb(58, false) +
    put(56, back + 34, neckless(b), ` scale(${String(b.head)})`)
  )
}
/** Its head and neck; the neck runs into its chest without a line. */
const neckless = (b: Build): string => {
  const id = `fb-neck-${b.coat.coat.slice(1)}`
  return `<clipPath id="${id}"><rect x="-120" y="-220" width="260" height="261"/></clipPath><g clip-path="url(#${id})">${horse({}, true, b.coat)}</g>`
}

/** What something weighs, on a plate. */
function plate(x: number, y: number, text: string, size: number, k = 1): string {
  const w = widthOf(text, size, 700) + size
  return (
    `<g opacity="${k.toFixed(2)}">` +
    box(x - w / 2, y, w, size * 1.5, 8, { fill: '#fffaf0', ink: '#54281a', w: 4 }) +
    words(x - w / 2 + size / 2, y + size * 1.1, size, text, GIVEN) +
    '</g>'
  )
}
/** A platform to be weighed on: its top at y. */
const scale = (x: number, y: number, w: number): string =>
  box(x - w / 2, y, w, 12, 5, { fill: '#b9c3d6', w: 4 }) +
  path(`M${n(x - w * 0.42)} ${n(y + 12)}l6 10M${n(x + w * 0.42)} ${n(y + 12)}l-6 10`, { w: 5 })
/** Hay, `count` bales of ten pounds in rows of two. */
const hay = (x: number, y: number, s: number, count: number): string =>
  Array.from({ length: count }, (_, i) => {
    const per = count > 1 ? 2 : 1
    const [col, up] = [i % per, Math.floor(i / per)]
    return row(x - (per * s) / 2 + col * s, y - up * s, s, s, 1, HAY)
  }).join('')

/** One card: who is weighed, what that comes to, and the hay for it on a scale of its own. */
const card =
  (build: Build, size: number, weight: string, food: string, bales: number): LessonArt =>
  (_book, _page, a, t, calm) => {
    const step = stepper(t, calm)
    const letters = Math.max(14, Math.min(26, a.w * 0.05, a.h * 0.09))
    const foot = letters * 1.5 + 40
    // The biggest is about 260 long and 300 high with its ears up.
    const k = Math.min((a.w * 0.6) / 262, (a.h - foot) / 304) * size
    const floor = a.y + a.h - foot
    const x = a.x + a.w * 0.34
    const hx = a.x + a.w * 0.855
    const s = Math.min(a.w * 0.125, (a.h - foot) / 3)
    const ride = widthOf(weight, letters, 700) + letters
    return (
      oval(x, floor + 24, a.w * 0.32, 9, { fill: 'rgba(90,60,30,.16)', w: 0 }) +
      scale(x, floor, 236 * k) +
      put(x + 6 * k, floor, steed(build), ` scale(${k.toFixed(3)})`) +
      plate(Math.max(x, a.x + ride / 2), floor + 28, weight, letters, step(0)) +
      `<g opacity="${step(1).toFixed(2)}">` +
      scale(hx, floor, s * 2.3) +
      (bales > 0 ? hay(hx, floor, s, bales) : handful(hx, floor, s)) +
      '</g>' +
      plate(hx, floor + 28, food, letters, step(2)) +
      `<g opacity="${step(1).toFixed(2)}">${arrow(a.x + a.w * 0.635, floor - 14, a.x + a.w * 0.695, floor - 14)}</g>`
    )
  }
/** Two pounds: an armful. */
const handful = (x: number, y: number, s: number): string =>
  path(
    `M${n(x - s * 0.8)} ${n(y - 2)}Q${n(x - s * 0.7)} ${n(y - s * 0.5)} ${n(x - s * 0.2)} ${n(y - s * 0.56)}Q${n(x + s * 0.5)} ${n(y - s * 0.7)} ${n(x + s * 0.8)} ${n(y - 2)}Z`,
    { fill: HAY.fill },
  ) +
  path(
    `M${n(x - s * 0.5)} ${n(y - s * 0.14)}l${n(s * 0.3)} ${n(-s * 0.16)}M${n(x)} ${n(y - s * 0.2)}l${n(s * 0.34)} ${n(-s * 0.1)}M${n(x - s * 0.7)} ${n(y - s * 0.28)}l${n(-s * 0.2)} ${n(-s * 0.1)}M${n(x + s * 0.5)} ${n(y - s * 0.46)}l${n(s * 0.2)} ${n(-s * 0.14)}`,
    { ink: HAY.twine, w: 3.6 },
  )

/** One for each card, in the order of `REAL.cards`. `book` and `page` say nothing here. */
export const REAL_ART: readonly LessonArt[] = [
  card(RIDING, 0.92, 'every 100 pounds', '2 pounds', 0),
  card(PONY, 0.68, '500 pounds', '10 pounds', 1),
  card(WORK, 1, '2,000 pounds', '40 pounds', 4),
]
