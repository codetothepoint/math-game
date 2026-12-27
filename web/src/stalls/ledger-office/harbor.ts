// What Dorothy's crates end up in and who is about (specs/stalls/w04-ledger-office.md §3): the ship with its captain and its
// parrot, the office cat, and the gulls. Everything stands on x, y = 0 and faces right.
import { box, INK, line, oval, path } from '../../town-games/draw.ts'
import { sideFor, stand, standing } from './loads.ts'
import { load, type Size } from '../shop/tens.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
export const at = (x: number, y: number, inner: string, k = 1, turn = 0, flip = false): string =>
  `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(turn)}) scale(${(flip ? -k : k).toFixed(3)} ${k.toFixed(3)})">${inner}</g>`

// ── the ship: 440 wide, the water at y = 0 ──
export const DECK = -56
/** Where the cargo stands on the deck. */
export const HOLD = { x: -122, w: 206 } as const
/** Everything behind the cargo: the wheelhouse, the funnel and the mast. */
export function shipBack(): string {
  return (
    // the funnel
    path('M-196 -120V-172H-166V-120Z', { fill: '#fbc84a', w: 4.5 }) +
    path('M-196 -160h30v-12h-30Z', { fill: '#d95b45', w: 4.5 }) +
    // the wheelhouse
    box(-208, -126, 74, 74, 6, { fill: '#fffaf0', w: 4.5 }) +
    path('M-216 -126H-126L-134 -140H-208Z', { fill: '#2f9c93', w: 4.5 }) +
    box(-198, -112, 24, 22, 4, { fill: '#a9dcf3', w: 3.5 }) +
    box(-166, -112, 24, 22, 4, { fill: '#a9dcf3', w: 3.5 }) +
    path('M-193 -96l9 -11M-161 -96l9 -11', { ink: '#fff', w: 3 }) +
    // the mast at the bow, and its flag
    path('M176 -70V-150', { w: 5, ink: '#7a4522' }) +
    path('M178 -148L214 -138L178 -126Z', { fill: '#2f9c93', w: 4 })
  )
}
/** The hull, in front of the cargo's feet. */
export function hull(): string {
  return (
    path('M-222 -60L-208 8Q-204 30 -180 30H146Q184 30 202 -14L226 -84L150 -60Z', {
      fill: '#d95b45',
    }) +
    path('M-213 -14L-208 8Q-204 30 -180 30H146Q176 30 193 2L199 -14Z', { fill: '#8c2f22', w: 0 }) +
    path('M-218 -42H172L212 -56L221 -70L150 -48H-219Z', { fill: '#fff6e0', w: 0 }) +
    path('M-222 -60L-208 8Q-204 30 -180 30H146Q184 30 202 -14L226 -84L150 -60Z') +
    [-150, -90, -30, 30, 90]
      .map((x) => oval(x, -27, 8, 8, { fill: '#a9dcf3', ink: '#5c1a10', w: 4 }))
      .join('')
  )
}
/** Water, w wide either side of the middle and deep down. It looks the same moved along by 88. */
export function sea(w: number, deep: number): string {
  let d = `M${n(-w)} 4`
  for (let x = -w; x < w + 88; x += 44) d += `Q${n(x + 22)} -7 ${n(x + 44)} 4`
  let glints = ''
  for (let x = -w, i = 0; x < w + 88; x += 88, i++)
    for (const [dx, y] of [
      [12, 0.2],
      [50, 0.75],
    ] as const)
      glints += `M${n(x + dx)} ${n(18 + y * Math.max(8, deep - 40))}q10 -7 20 0t20 0`
  return (
    path(`${d}V${n(deep)}H${n(-w)}Z`, { fill: '#4fb0d9', ink: '#2a6f93', w: 4.5 }) +
    path(glints, { ink: '#a9dcf3', w: 3.5 })
  )
}
/** Puffs from the funnel as it toots. */
export function toot(t: number): string {
  if (t <= 0 || t >= 1) return ''
  return [0, 1, 2, 3]
    .map((i) => {
      const k = Math.max(0, Math.min(1, t * 1.9 - i * 0.22))
      if (k <= 0) return ''
      return `<g opacity="${n(Math.min(1, (1 - t) * 3))}">${oval(-181 - k * 34 - i * 5, -184 - k * 60, 8 + k * 17, 7 + k * 14, { fill: '#fffdf6', ink: '#8a94a6', w: 3.5 })}</g>`
    })
    .join('')
}

/** A load as it lies on the deck, and how it is piled: w wide, h high. */
export interface Pile {
  readonly w: number
  readonly h: number
  readonly svg: string
}
/** A shelf's crates as they are piled on the deck: each size as big as can be seen there, and never more than ten high. */
export function pile(size: Size, many: number, ink = 1): Pile {
  if (many === 0) return { w: 0, h: 0, svg: '' }
  const put = (
    each: readonly (readonly [number, number])[],
    w: number,
    h: number,
    u: number,
  ): Pile => ({
    w,
    h,
    svg: `<g opacity="${n(ink)}">${each.map(([x, y]) => load(size, x, y, u)).join('')}</g>`,
  })
  const places: [number, number][] = []
  if (size === 3) {
    const u = 3
    const [w, h] = [10 * u, 10 * u]
    const wide = many > 4 ? 3 : Math.min(2, many)
    for (let i = 0; i < many; i++) places.push([(i % wide) * w, -Math.floor(i / wide) * h])
    // The ones behind and under are drawn first.
    return put(places, wide * w + 3.4 * u, Math.ceil(many / wide) * h + 3 * u, u)
  }
  if (size === 0) {
    const u = 11
    const wide = many > 9 ? 5 : Math.min(3, many)
    for (let i = 0; i < many; i++) places.push([(i % wide) * u * 1.12, -Math.floor(i / wide) * u])
    return put(places, wide * u * 1.12 + 4, Math.ceil(many / wide) * u + 4, u)
  }
  const u = size === 2 ? 2.9 : 3.6
  const high = u * (size === 2 ? 1.7 : 1.5)
  const cols = Math.ceil(many / 10)
  const w = (size === 2 ? 13.6 : 11) * u
  for (let i = 0; i < many; i++) places.push([Math.floor(i / 10) * w, -(i % 10) * high])
  const own = (each: readonly (readonly [number, number])[]): string =>
    each.map(([x, y]) => (size === 2 ? slab(x, y, u, high) : bar(x, y, u, high))).join('')
  return {
    w: cols * w,
    h: Math.min(10, many) * high + (size === 2 ? 3 * u : u),
    svg: `<g opacity="${n(ink)}">${own(places)}</g>`,
  }
}
const WOOD = { front: '#e2ac6c', top: '#f2cb92', side: '#bf8648', ink: '#7a4522', cut: '#a8703a' }
/** One lying on others: only its top, its front and its end, high enough to be counted. */
function lying(
  x: number,
  y: number,
  w: number,
  h: number,
  dx: number,
  dy: number,
  cuts: string,
): string {
  const all =
    line([
      [x, y],
      [x + w, y],
      [x + w, y - h],
      [x, y - h],
    ]) +
    line([
      [x, y - h],
      [x + dx, y - h - dy],
      [x + w + dx, y - h - dy],
      [x + w, y - h],
    ]) +
    line([
      [x + w, y],
      [x + w + dx, y - dy],
      [x + w + dx, y - h - dy],
      [x + w, y - h],
    ])
  return (
    path(
      line([
        [x, y],
        [x + w, y],
        [x + w, y - h],
        [x, y - h],
      ]),
      { fill: WOOD.front, w: 0 },
    ) +
    path(
      line([
        [x, y - h],
        [x + dx, y - h - dy],
        [x + w + dx, y - h - dy],
        [x + w, y - h],
      ]),
      {
        fill: WOOD.top,
        w: 0,
      },
    ) +
    path(
      line([
        [x + w, y],
        [x + w + dx, y - dy],
        [x + w + dx, y - h - dy],
        [x + w, y - h],
      ]),
      {
        fill: WOOD.side,
        w: 0,
      },
    ) +
    path(cuts, { ink: WOOD.cut, w: 0.9 }) +
    path(all, { ink: WOOD.ink, w: 1.8 })
  )
}
function slab(x: number, y: number, u: number, h: number): string {
  const [w, dx, dy] = [10 * u, 3.4 * u, 3 * u]
  let cuts = ''
  for (let i = 2; i < 10; i += 2)
    cuts +=
      `M${n(x + i * u)} ${n(y)}v${n(-h)}l${n(dx)} ${n(-dy)}` +
      `M${n(x + (dx * i) / 10)} ${n(y - h - (dy * i) / 10)}h${n(w)}`
  return lying(x, y, w, h, dx, dy, cuts)
}
function bar(x: number, y: number, u: number, h: number): string {
  let cuts = ''
  for (let i = 1; i < 10; i++) cuts += `M${n(x + i * u)} ${n(y)}v${n(-h)}`
  return lying(x, y, 10 * u, h, 0.5 * u, 0.45 * u, cuts)
}

export type Mood = 'calm' | 'glad' | 'oh'
/** The captain, 74 high: `up` lifts an arm, `slide` sits her down. */
export function captain(mood: Mood, up = 0, seat = false): string {
  const NAVY = '#2f4674'
  const face =
    mood === 'oh'
      ? oval(5, -47, 2.6, 3.4, { fill: INK, w: 0 }) +
        oval(-5, -47, 2.6, 3.4, { fill: INK, w: 0 }) +
        oval(0, -39.5, 3.4, 4, { fill: '#7a2a22', w: 2 })
      : mood === 'glad'
        ? path('M-8 -47q3 -4 6 0M3 -47q3 -4 6 0', { w: 2.6 }) +
          path('M-6 -42q6 8 12 0Z', { fill: '#fff', w: 2.4 })
        : oval(5.5, -47, 2.2, 2.8, { fill: INK, w: 0 }) +
          oval(-4.5, -47, 2.2, 2.8, { fill: INK, w: 0 }) +
          path('M-4 -40q5 3 9 0', { w: 2.4 })
  const legs = seat
    ? path('M-6 -5H22M-6 -1H20', { w: 11 }) + path('M-6 -5H22M-6 -1H20', { ink: '#3a4a6a', w: 6 })
    : path('M-6 -14V-2h7M6 -14V-2h7', { w: 10 }) +
      path('M-6 -14V-3M6 -14V-3', { ink: '#3a4a6a', w: 5 })
  const lift = (side: number, k: number): string => {
    const [hx, hy] = [side * (17 + k * 5), -20 - k * 34]
    const arm = `M${n(side * 10)} -29Q${n(side * 18)} ${n(-28 - k * 2)} ${n(hx)} ${n(hy)}`
    return (
      path(arm, { w: 11 }) +
      path(arm, { ink: NAVY, w: 6 }) +
      oval(hx, hy, 4.6, 4.6, { fill: '#8a5534', w: 2.6 })
    )
  }
  return (
    legs +
    lift(-1, mood === 'oh' ? up : 0) +
    path('M-12 -10Q-15 -32 -7 -34H7Q15 -32 12 -10Z', { fill: NAVY, w: 4 }) +
    path('M0 -32V-11', { ink: '#1b2b4c', w: 2.4 }) +
    [-26, -19].map((y) => oval(4.5, y, 1.7, 1.7, { fill: '#fbc84a', w: 0 })).join('') +
    // curls under the cap
    [-12, -13, 12, 13]
      .map((x, i) => oval(x, i % 2 ? -42 : -50, 6, 6, { fill: '#2a1c1a', w: 3 }))
      .join('') +
    oval(0, -46, 13, 13, { fill: '#8a5534', w: 3.6 }) +
    face +
    path('M-15 -53Q-17 -68 0 -68T15 -53Z', { fill: '#fffdf6', w: 3.6 }) +
    path('M-15 -53Q0 -58 17 -52L18 -48Q2 -52 -14 -49Z', { fill: NAVY, w: 3 }) +
    oval(0, -60, 3.4, 3.4, { fill: '#fbc84a', w: 2 }) +
    lift(1, up)
  )
}
/** The ship's parrot, 40 high. `look` is which way it turns its head, from -1 to 1. */
export function parrot(look: number, flap = 0): string {
  const x = look * 3
  const wing = flap
    ? path(`M-4 -20Q-22 ${n(-24 - flap * 16)} -28 ${n(-16 - flap * 22)}Q-20 -8 -6 -10Z`, {
        fill: '#2f9c93',
        w: 3,
      })
    : path('M-7 -22Q-14 -12 -6 -4Q0 -10 -1 -20Z', { fill: '#2f9c93', w: 3 })
  return (
    path('M-6 -4L-16 8L-6 5L-3 -2Z', { fill: '#3f7fc4', w: 3 }) +
    path('M-3 0v4M4 0v4', { ink: '#7a4522', w: 3 }) +
    path('M-10 -10Q-13 -30 1 -32Q14 -30 11 -10Q8 1 0 1T-10 -10Z', { fill: '#5fbf5a', w: 3.6 }) +
    wing +
    oval(x, -30, 11, 10.5, { fill: '#e0564a', w: 3.6 }) +
    oval(x + look * 4, -32, 4.4, 4.8, { fill: '#fff', w: 2 }) +
    oval(x + look * 5.4, -32, 2, 2.6, { fill: INK, w: 0 }) +
    path(
      look >= 0
        ? `M${n(x + 8)} -33Q${n(x + 20)} -32 ${n(x + 15)} -21Q${n(x + 13)} -26 ${n(x + 8)} -27Z`
        : `M${n(x - 8)} -33Q${n(x - 20)} -32 ${n(x - 15)} -21Q${n(x - 13)} -26 ${n(x - 8)} -27Z`,
      { fill: '#fbc84a', w: 3 },
    )
  )
}

const FUR = '#8a8fa3'
const DARK = '#666b80'
/** The office cat asleep, 34 high. `t` is its breath. */
export function catAsleep(t: number): string {
  const b = Math.sin(t * Math.PI * 2) * 0.8
  return (
    path(`M-30 0Q-36 ${n(-26 - b)} -4 ${n(-28 - b)}T30 -6Q30 0 22 0Z`, { fill: FUR, w: 4 }) +
    path('M-14 -26q-2 7 2 10M-3 -28q-2 7 2 10', { ink: DARK, w: 3.5 }) +
    path('M-28 -4Q-20 4 8 0T26 -4', { w: 10 }) +
    path('M-28 -4Q-20 4 8 0T26 -4', { ink: FUR, w: 4.5 }) +
    path('M8 -20L9 -33L18 -26ZM24 -26L34 -31L33 -18Z', { fill: FUR, w: 3.4 }) +
    oval(21, -15, 14, 12, { fill: FUR, w: 4 }) +
    path('M12 -15q4 4 7 0M23 -15q4 4 7 0', { w: 2.6 }) +
    path('M19.5 -10.5h3l-1.5 2Z', { fill: '#e8a0a0', w: 1.6 })
  )
}
/** The cat on its toes with a lantern held out in front, 52 high. `step` goes round once for every two paws. */
export function catLooking(step: number): string {
  const s = Math.sin(step * Math.PI * 2) * 5
  return (
    path(`M-28 -22Q-46 -24 -42 -44Q-40 -52 -34 -48`, { w: 9 }) +
    path(`M-28 -22Q-46 -24 -42 -44Q-40 -52 -34 -48`, { ink: FUR, w: 4 }) +
    path(`M-20 -14L${n(-20 + s)} 0M-10 -14L${n(-10 - s)} 0M12 -14L${n(12 + s)} 0`, { w: 10 }) +
    path(`M-20 -14L${n(-20 + s)} -1M-10 -14L${n(-10 - s)} -1M12 -14L${n(12 + s)} -1`, {
      ink: FUR,
      w: 5,
    }) +
    path('M-30 -14Q-32 -32 -8 -32H12Q26 -30 22 -14Q0 -6 -30 -14Z', { fill: FUR, w: 4 }) +
    path('M-20 -31v8M-10 -32v9M0 -32v8', { ink: DARK, w: 3.5 }) +
    // the paw with the lantern
    path('M20 -20L38 -28', { w: 10 }) +
    path('M20 -20L38 -28', { ink: FUR, w: 5 }) +
    path('M12 -48L12 -62L22 -54ZM30 -55L40 -61L38 -47Z', { fill: FUR, w: 3.4 }) +
    oval(25, -42, 15, 13.5, { fill: FUR, w: 4 }) +
    oval(19, -43, 4.4, 5.2, { fill: '#f6f2c0', w: 2 }) +
    oval(32, -43, 4.4, 5.2, { fill: '#f6f2c0', w: 2 }) +
    oval(20.4, -43, 1.8, 3.8, { fill: INK, w: 0 }) +
    oval(33.4, -43, 1.8, 3.8, { fill: INK, w: 0 }) +
    path('M24.5 -36.5h4l-2 2.6Z', { fill: '#e8a0a0', w: 1.6 })
  )
}
/** Its lantern, hanging from where the paw is, with the light it throws, r across. */
export const lantern = (r: number): string =>
  `<g opacity=".5">${oval(0, 14, r, r, { fill: '#ffe98a', w: 0 })}</g>` +
  path('M0 -6v7M-6 1Q0 -7 6 1', { w: 3 }) +
  box(-7, 2, 14, 18, 3, { fill: '#ffe066', w: 3.4 }) +
  path('M-9 2h18M-9 20h18', { w: 4.5, ink: '#5c4a2a' })

/** A gull in the air, its feet at 0, 0. */
export function gull(flap: number): string {
  const up = flap * 26
  return (
    path('M-3 -10V0M4 -10V0', { ink: '#e8973a', w: 3.5 }) +
    path(`M-6 -22Q-26 ${n(-26 - up)} -50 ${n(-20 - up)}Q-32 -10 -4 -14Z`, {
      fill: '#c9d3de',
      w: 3.6,
    }) +
    path('M-24 -14Q-10 -30 10 -27Q22 -24 18 -14Q2 -4 -24 -14Z', { fill: '#fffdf8', w: 4 }) +
    path('M-22 -14L-36 -16L-24 -8Z', { fill: '#c9d3de', w: 3.4 }) +
    oval(18, -28, 10, 9.5, { fill: '#fffdf8', w: 4 }) +
    path('M26 -30L42 -26L26 -23Z', { fill: '#fbc84a', w: 3.2 }) +
    oval(20, -30, 2.2, 2.8, { fill: INK, w: 0 }) +
    path(`M2 -22Q22 ${n(-30 - up)} 40 ${n(-34 - up)}Q32 -14 8 -14Z`, { fill: '#e8eef4', w: 3.6 })
  )
}
/** A crate-shaped nothing: where one would be if there were one. */
export function ghost(size: Size, w: number, h: number): string {
  const u = sideFor(size, w, h)
  const { w: gw, h: gh } = standing(size, u)
  return box(-gw / 2, -gh, gw, gh, 4, {
    fill: 'rgba(255,255,255,.55)',
    ink: '#7a6a8a',
    w: 3,
    more: 'stroke-dasharray="6 6"',
  })
}
export { stand }
