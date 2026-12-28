// What is drawn on the story's tags and on the order (specs/stalls/w04-town-hall-errands.md TE-08): as many of a thing as the
// number beside it says, every one of them, so that the picture can be counted. More than ten are a crowd or a heap.
import { box, oval, path } from '../../town-games/draw.ts'
import { at, face, goat, pig, villager, type Pose } from './folk.ts'
import {
  apple,
  basket,
  boat,
  crate,
  flag,
  furrow,
  kite,
  note,
  pie,
  plate,
  pumpkin,
  table,
  wagon,
  type Holder,
} from './goods.ts'
import { unitOf, type Errand, type Tag, type Unit } from './rounds.ts'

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
/** The room a picture has on a tag. */
export const ROOM = { w: 150, h: 77 } as const
const range = (n: number): number[] => Array.from({ length: n }, (_, i) => i)
/** One of the things that the number counts. */
const one = (x: number, y: number, inner: string, k = 1): string =>
  `<g data-one="" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})${k === 1 ? '' : ` scale(${k.toFixed(3)})`}">${inner}</g>`

/**
 * `n` of a thing in rows, as big as they can be in a room. `w` and `h` are one of them, and `step` how far a row is behind the
 * next, where they stand close.
 */
function rows(
  n: number,
  draw: (i: number) => string,
  { w, h, step = h, shift = 0 }: { w: number; h: number; step?: number; shift?: number },
  room: { readonly w: number; readonly h: number } = ROOM,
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
      return one(x, -(deep - 1 - row) * step, draw(i))
    })
    .join('')
  return { w: cols * w + (deep > 1 ? shift : 0), h: h + (deep - 1) * step, svg }
}
/** `n` of a thing in a heap: each row lies between the ones under it. */
function pile(
  n: number,
  draw: (i: number) => string,
  { w, h, step }: { w: number; h: number; step: number },
  room: { readonly w: number; readonly h: number } = ROOM,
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
    for (const i of range(here)) out.push(one((i - (here - 1) / 2) * w, y, draw(n - left + i)))
    left -= here
  }
  // From the back to the front.
  return { w: best.base * w, h: h + (row - 1) * step, svg: out.reverse().join('') }
}
const holding = (h: Holder, what: (i: number) => string): Pic => ({
  w: h.w + 6,
  h: h.h,
  svg: h.under + h.seats.map((s, i) => one(s.x, s.y, what(i))).join('') + h.over,
})
/** With a place for each on top of it, and nobody there. */
const places = (h: Holder, place: string, high = h.h): Pic => ({
  w: h.w + 6,
  h: high,
  svg: h.under + h.over + h.seats.map((s) => one(s.x, s.y, place)).join(''),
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

const cropOf = (unit: Unit, second = false): string =>
  unit === 'pumpkins' ? pumpkin(second) : apple(second)
const sizeOf = (unit: Unit): { w: number; h: number; step: number } =>
  unit === 'pumpkins' ? { w: 27, h: 27, step: 18 } : { w: 23, h: 26, step: 17 }
/** How far apart the chairs of a small table are. */
const CLOSE = 34
/** So many people. Up to ten stand there whole; a crowd is heads and shoulders. */
function people(n: number, pose: Pose, kid: (i: number) => boolean, room: Room = ROOM): Pic {
  if (n <= 10)
    return rows(
      n,
      (i) => villager(i + 2, { pose: pose === 'cheer' && i % 2 ? 'wave' : pose, kid: kid(i) }),
      kid(0) && kid(1)
        ? { w: 34, h: 54, step: 38, shift: 12 }
        : { w: 38, h: 66, step: 44, shift: 12 },
      room,
    )
  return rows(
    n,
    (i) => {
      const small = kid(i)
      const body = at(
        0,
        0,
        path('M-14 3Q-14 -10 0 -10T14 3Z', { fill: COATS[(i * 3 + (i >> 2)) % 7] ?? '', w: 2.6 }) +
          at(0, -19, face(i, i % 3 ? 'calm' : 'glad', small)),
        small ? 0.84 : 1,
      )
      return body
    },
    { w: 28, h: 38, step: 23, shift: 14 },
    room,
  )
}
interface Room {
  readonly w: number
  readonly h: number
}
const COATS = ['#e4573d', '#2f9c93', '#fbc231', '#4b8fdc', '#e8628f', '#8d63c9', '#5da05a'] as const
const crops = (n: number, unit: Unit, second = false, room: Room = ROOM): Pic =>
  pile(n, () => cropOf(unit, second), sizeOf(unit), room)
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
/** A row of the patch, seen from far off, with every one of its pumpkins. */
function strip(k: number): string {
  const [dx, w] = [10.4, k * 10.4 + 10]
  return (
    box(-w / 2, -8, w, 8, 4, { fill: '#a9714a', ink: '#6e4a2a', w: 2.2 }) +
    range(k)
      .map((i) =>
        at(
          (i - (k - 1) / 2) * dx,
          -8.4,
          path('M0 -4v-2.6', { ink: '#3f7a2c', w: 2.4 }) +
            oval(0, 0, 5, 4.4, { fill: '#f58a2c', ink: '#6e3208', w: 1.7 }),
        ),
      )
      .join('')
  )
}

/** TE-08: what is under a tag's number. */
export function picture(e: Errand, { n, what }: Tag): Pic {
  const unit = unitOf(e.kind)
  const each = e.come.way === 'groups' ? e.come.each : 3
  const grown = (): boolean => false
  const child = (): boolean => true
  const mixed = (i: number): boolean => i % 4 === 1
  switch (what) {
    case 'wagon': {
      const pulled = n <= 4
      const it = wagon(2, false, 0, pulled)
      return rows(n, () => it.under + it.over, { w: it.w + 8, h: pulled ? 64 : 46 })
    }
    case 'boat': {
      const it = boat(2)
      return rows(n, () => it.under + it.over, { w: it.w + 10, h: 50 })
    }
    case 'row':
      return rows(n, () => strip(each), { w: each * 10.4 + 18, h: 17 })
    case 'basket': {
      const it = basket(3)
      const handle = 'M-34 -30Q-32 -58 0 -58T34 -30'
      const art =
        path(handle, { w: 9 }) + path(handle, { ink: '#c98546', w: 4 }) + it.under + it.over
      return rows(n, () => art, { w: it.w + 8, h: 66 })
    }
    case 'each': {
      const by = e.come.way === 'groups' ? e.come.by : 'wagon'
      if (by === 'row') return holding(furrow(n), () => cropOf(unit))
      if (by === 'basket') return holding(basket(n), () => cropOf(unit))
      const sit = (i: number): string => villager(i + 1, { pose: 'sit', kid: mixed(i) })
      const it = by === 'wagon' ? wagon(n, false, 0, false) : boat(n)
      return holding({ ...it, h: by === 'wagon' ? 94 : 84 }, sit)
    }
    case 'first':
      return unit === 'people' ? people(n, 'stand', grown) : crops(n, unit)
    case 'second':
      return unit === 'people' ? people(n, 'cheer', child) : crops(n, unit, true)
    case 'lot':
      return unit === 'people' ? people(n, 'stand', mixed) : crops(n, unit)
    case 'more':
      return unit === 'people' ? people(n, 'walk', mixed) : crops(n, unit)
    case 'fewer':
      return unit === 'people'
        ? beside(scaled(people(n, 'walk', mixed, { w: 100, h: 75 }), 100, 75), HOME, 4)
        : beside(
            scaled({ w: 84, h: 80, svg: at(-4, 0, goat('glad')) }, 72, 76),
            scaled(crops(n, unit, false, { w: 74, h: 74 }), 74, Math.min(74, 24 + n * 9)),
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
      )
    case 'flags':
      return rows(n, (i) => flag(-12, 0, ['#e4573d', '#fbc231', '#4b8fdc'][i % 3] ?? ''), {
        w: 34,
        h: 44,
      })
    case 'kites':
      return rows(
        n,
        (i) => kite(0, -44, ['#e8628f', '#fbc231', '#5db0e8'][i % 3] ?? '', i % 2 ? -10 : 12),
        { w: 38, h: 74, step: 54, shift: 10 },
      )
  }
  return { w: 1, h: 1, svg: '' }
}
/** An empty dish: what goes in it is the player's to find out. */
const DISH =
  path('M-30 -17H30Q27 -1 14 0H-14Q-27 -1 -30 -17Z', { fill: '#8fb8d8', w: 3.2 }) +
  oval(0, -17, 31, 7.4, { fill: '#d9ebf6', w: 3.2 }) +
  oval(0, -15.8, 22, 4, { fill: '#a9cbe0', w: 0 })
/** What is on the order: one of the thing that is wanted, with as many places as it has where they are seen. */
export function wantedPic(e: Errand): Pic {
  const unit = unitOf(e.kind)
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
      return holding(crate(e.size), () => cropOf(unit))
    case 'pies':
      return holding(pie(e.size, true), () => cropOf(unit))
  }
}
/** The same, in a box round x, y. */
export const wantedAt = (e: Errand, x: number, y: number, w: number, h: number): string =>
  fit(wantedPic(e), x, y, w, h)
