// What is drawn on the story's cards and at the pad's head (specs/stalls/w04-town-hall-errands.md TE-02, TE-09): as many of a
// thing as the number under it says, every one of them, so that the picture can be counted. More than ten are a crowd or a heap.
import { oval, path } from '../../town-games/draw.ts'
import { at, face, goat, pig, type Pose } from './folk.ts'
import { bring, crate, flag, kite, note, pie, plate, table, wagon, type Holder } from './goods.ts'
import { even } from './pack.ts'
import { unitOf, type Card, type Errand } from './rounds.ts'
import { firstOf, kid, one } from './who.ts'

/** A picture in a box: how wide and high it is, with its foot in the middle at 0, 0. */
export interface Pic {
  readonly w: number
  readonly h: number
  readonly svg: string
}
export const fit = (p: Pic, x: number, y: number, w: number, h: number, most = 2): string => {
  const k = Math.min(w / p.w, h / p.h, most)
  return at(x, y + (p.h * k) / 2, p.svg, k)
}
const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i)
interface Room {
  readonly w: number
  readonly h: number
}
/** One of the things that the number counts. */
const each = (x: number, y: number, inner: string, k = 1): string =>
  `<g data-one="" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${k === 1 ? '' : ` scale(${k.toFixed(3)})`}">${inner}</g>`

/**
 * `n` of a thing in rows, as big as they can be in a room. `w` and `h` are one of them, and `step` how far a row is behind the
 * next, where they stand close.
 */
function rows(
  n: number,
  draw: (i: number) => string,
  { w, h, step = h, shift = 0 }: { w: number; h: number; step?: number; shift?: number },
  room: Room,
): Pic {
  let best = { cols: 1, k: 0 }
  for (let cols = 1; cols <= n; cols++) {
    const deep = Math.ceil(n / cols)
    const k = Math.min(
      room.w / (cols * w + (deep > 1 ? shift : 0)),
      room.h / (h + (deep - 1) * step),
      1.6,
    )
    // As few rows as do, where it comes to nearly the same.
    if (k > best.k * 0.98) best = { cols, k }
  }
  const deep = Math.ceil(n / best.cols)
  // Each row about as long as the others.
  const cols = Math.ceil(n / deep)
  const svg = range(n)
    .map((i) => {
      const row = Math.floor(i / cols)
      const here = row < deep - 1 ? cols : n - cols * (deep - 1)
      const x = ((i % cols) - (here - 1) / 2) * w + (deep > 1 ? (row % 2 ? shift : -shift) / 2 : 0)
      return each(x, -(deep - 1 - row) * step, draw(i))
    })
    .join('')
  return { w: cols * w + (deep > 1 ? shift : 0), h: h + (deep - 1) * step, svg }
}
/** `n` of a thing in a heap: each row lies between the ones under it. */
function pile(
  n: number,
  draw: (i: number) => string,
  { w, h, step }: { w: number; h: number; step: number },
  room: Room,
): Pic {
  const deepOf = (base: number): number => {
    let [left, deep] = [n, 0]
    for (let b = base; left > 0 && b > 0; b--) [left, deep] = [left - b, deep + 1]
    return left > 0 ? Infinity : deep
  }
  let best = { base: n, k: 0 }
  for (let base = 1; base <= n; base++) {
    const k = Math.min(room.w / (base * w), room.h / (h + (deepOf(base) - 1) * step), 1.6)
    if (k > best.k) best = { base, k }
  }
  const out: string[] = []
  let [left, row] = [n, 0]
  for (let b = best.base; left > 0; b--, row++) {
    const here = Math.min(left, b)
    const y = -row * step
    for (const i of range(here)) out.push(each((i - (here - 1) / 2) * w, y, draw(n - left + i)))
    left -= here
  }
  // From the back to the front.
  return { w: best.base * w, h: h + (row - 1) * step, svg: out.reverse().join('') }
}
const holding = (h: Holder, what: (i: number) => string): Pic => ({
  w: h.w + 6,
  h: h.h,
  svg: h.under + h.seats.map((s, i) => each(s.x, s.y, what(i))).join('') + h.over,
})
/** With a place for each on top of it, and nobody there. */
const places = (h: Holder, place: string, high = h.h): Pic => ({
  w: h.w + 6,
  h: high,
  svg: h.under + h.over + h.seats.map((s) => each(s.x, s.y, place)).join(''),
})
const dashed = (d: string, ink: string): string =>
  path(d, { ink: 'rgba(255,253,246,.9)', w: 6 }) +
  path(d, { ink, w: 4.6, more: 'stroke-dasharray="6 7.6"' })
/** Where somebody can sit: a head and shoulders in dashes. */
const NOBODY = dashed(
  'M-12 -42a12 12 0 1 1 24 0a12 12 0 1 1 -24 0M-12 -10Q-13 -26 -6 -29M12 -10Q13 -26 6 -29',
  '#5d3312',
)
const NOTHING = (r: number, ink: string, fill = 'none'): string =>
  oval(0, -9, r, r * 0.86, { fill, ink, w: 2.8, more: 'stroke-dasharray="3.4 4.6"' })

/** How far apart the chairs of a small table are. */
const CLOSE = 34
const COATS = ['#e4573d', '#2f9c93', '#fbc231', '#4b8fdc', '#e8628f', '#8d63c9', '#5da05a'] as const
/** So many of them, from the one with the number `from`. Up to ten people stand there whole; a crowd is heads and shoulders. */
function many(e: Errand, n: number, from: number, pose: Pose, room: Room): Pic {
  const unit = unitOf(e.kind)
  if (unit !== 'people')
    return pile(
      n,
      (i) => one(e, from + i),
      unit === 'pumpkins' ? { w: 27, h: 27, step: 18 } : { w: 23, h: 26, step: 17 },
      room,
    )
  if (n <= 10)
    return rows(
      n,
      (i) => one(e, from + i, pose),
      kid(e, from) && kid(e, from + 1)
        ? { w: 34, h: 54, step: 38, shift: 12 }
        : { w: 38, h: 66, step: 44, shift: 12 },
      room,
    )
  return rows(
    n,
    (i) => {
      const small = kid(e, from + i)
      return at(
        0,
        0,
        path('M-14 3Q-14 -10 0 -10T14 3Z', { fill: COATS[(i * 3 + (i >> 2)) % 7] ?? '', w: 2.6 }) +
          at(0, -19, face(from + i, i % 3 ? 'calm' : 'glad', small)),
        small ? 0.84 : 1,
      )
    },
    { w: 28, h: 38, step: 23, shift: 14 },
    room,
  )
}
/** One picture beside another, with their feet on one line. */
function beside(a: Pic, b: Pic, gap = 6): Pic {
  const w = a.w + gap + b.w
  return {
    w,
    h: Math.max(a.h, b.h),
    svg: at(-w / 2 + a.w / 2, 0, a.svg) + at(w / 2 - b.w / 2, 0, b.svg),
  }
}
const scaled = (p: Pic, w: number, h: number): Pic => {
  const k = Math.min(w / p.w, h / p.h)
  return { w: p.w * k, h: p.h * k, svg: at(0, 0, p.svg, k) }
}
/** Home, under the moon. */
const HOME: Pic = {
  w: 50,
  h: 76,
  svg:
    path('M-17 -2V-32L0 -48L17 -32V-2Z', { fill: '#f7d7b0', w: 3 }) +
    path('M-23 -29L0 -51L23 -29', { ink: '#c8452f', w: 6 }) +
    path('M-6 -2V-20H7V-2Z', { fill: '#8a5426', w: 2.6 }) +
    path('M-8 -76a9 9 0 1 0 11 11a10 10 0 0 1 -11 -11Z', {
      fill: '#ffe07a',
      ink: '#c98706',
      w: 2.4,
    }),
}
/** What comes in equal groups: every wagon, boat, row or basket, with everybody in it. */
function groups(e: Errand, n: number, room: Room): Pic {
  if (e.come.way !== 'groups') return { w: 1, h: 1, svg: '' }
  const { by, each: k } = e.come
  const art = bring(by, k)
  const svg = even(n, art, { x: -room.w / 2, y: -room.h, ...room }, 11, 1)
    .map((p, g) => at(p.x, p.y, holding(art, (i) => one(e, g * k + i, 'sit')).svg, p.k))
    .join('')
  return { ...room, svg }
}

/** TE-09: what is on a card, for the room it has there. */
export function picture(e: Errand, card: Card, room: Room): Pic {
  const { n, what } = card
  const people = unitOf(e.kind) === 'people'
  const from = firstOf(e, card)
  switch (what) {
    case 'wagon':
    case 'boat':
    case 'row':
    case 'basket':
      return groups(e, n, room)
    case 'first':
    case 'lot':
      return many(e, n, from, 'stand', room)
    case 'second':
      return many(e, n, from, 'cheer', room)
    case 'more':
      return many(e, n, from, 'walk', room)
    case 'fewer':
      return people
        ? beside(scaled(many(e, n, from, 'walk', { w: 100, h: 75 }), 100, 75), HOME, 4)
        : beside(
            scaled({ w: 84, h: 80, svg: at(-4, 0, goat('glad')) }, 72, 76),
            scaled(many(e, n, from, 'stand', { w: 74, h: 74 }), 74, Math.min(74, 24 + n * 9)),
            4,
          )
    case 'size':
      switch (e.kind) {
        case 'plates':
          return { w: 40, h: 26, svg: at(0, -10, plate(true, 18)) }
        case 'tables': {
          const it = table(n, false, 0, CLOSE)
          return places({ ...it, h: 66 }, at(0, -17, plate(false, 13)))
        }
        case 'wagons':
          return places({ ...wagon(n, true, 0, false), h: 86 }, NOBODY)
        case 'crates':
          return places(crate(n), NOTHING(10, '#ffeccb'))
        case 'pies': {
          const it = pie(n)
          return places(it, NOTHING(9.4, '#8a4a12', '#fffaf0'), it.h - 8)
        }
      }
      break
    case 'songs':
      return rows(
        n,
        (i) => note(0, -12, ['#e4573d', '#fbc231', '#4b8fdc'][i % 3] ?? '', i % 2 === 0),
        { w: 28, h: 30, shift: 8 },
        room,
      )
    case 'flags':
      return rows(
        n,
        (i) => flag(-12, 0, ['#e4573d', '#fbc231', '#4b8fdc'][i % 3] ?? ''),
        { w: 34, h: 44 },
        room,
      )
    case 'kites':
      return rows(
        n,
        (i) => kite(0, -44, ['#e8628f', '#fbc231', '#5db0e8'][i % 3] ?? '', i % 2 ? -10 : 12),
        { w: 38, h: 74, step: 54, shift: 10 },
        room,
      )
  }
  return { w: 1, h: 1, svg: '' }
}
/** An empty dish: what goes in it is the player's to find out. */
const DISH =
  path('M-30 -17H30Q27 -1 14 0H-14Q-27 -1 -30 -17Z', { fill: '#8fb8d8', w: 3.2 }) +
  oval(0, -17, 31, 7.4, { fill: '#d9ebf6', w: 3.2 }) +
  oval(0, -15.8, 22, 4, { fill: '#a9cbe0', w: 0 })
/** What is at the pad's head: one of the thing that is wanted, with as many places as it has where they are seen. */
export function wantedPic(e: Errand): Pic {
  if (e.ask === 'left') return { w: 132, h: 60, svg: at(-30, 0, pig()) + at(34, 0, DISH) }
  switch (e.kind) {
    case 'plates':
      return { w: 74, h: 40, svg: at(0, -16, plate(true, 34)) }
    case 'tables':
      return { ...places(table(e.size, false, 0, CLOSE), at(0, -17, plate(false, 13))), h: 68 }
    case 'wagons': {
      const it = wagon(3, true)
      return { w: it.w + 6, h: 66, svg: it.under + it.over }
    }
    case 'crates':
      return holding(crate(e.size), (i) => one(e, i))
    case 'pies':
      return holding(pie(e.size, true), (i) => one(e, i))
  }
}
/** The same, in a box round x, y. */
export const wantedAt = (e: Errand, x: number, y: number, w: number, h: number): string =>
  fit(wantedPic(e), x, y, w, h)
