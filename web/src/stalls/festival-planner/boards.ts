// What the tickets go on (specs/stalls/w04-festival-planner.md FV-01, FV-16 to FV-19): a stage with its curtain down, a race track, a glass
// tank, a hay cart and a table of prizes, each with its name on a sign; and the card, the slate and what comes between two stages.
import { box, INK, oval, path, word } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import { rowAt, rowsOf } from '../shop/board.ts'
import type { Rect } from '../shop/kind.ts'
import { move } from '../shop/look.ts'
import { critter, handAt } from './critter.ts'
import type { Between, Job } from './job.ts'
import { picture } from './pictures.ts'
import { brief, CARD_PAD, type BoardAt, type Plan } from './plan.ts'
import { nameRows, tag } from './ticket.ts'
import { BETWEEN, cardOf, clock, dropOf } from './words.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
const clamp = (v: number): number => Math.max(0, Math.min(1, v))
const EDGE = '#4a2318'

/** The curtain of a stage: `up` is how far it is raised. */
export function curtain(r: Rect, up: number, dp: number): string {
  const k = 1 - up
  // Raised, it still hangs over the stage a little.
  const h = r.h * k + 13 * dp * up
  const folds = Math.max(4, Math.round(r.w / (34 * dp)))
  const w = r.w / folds
  let hem = ''
  let dark = ''
  let light = ''
  for (let i = folds; i > 0; i--)
    hem += `Q${n(r.x + (i - 0.5) * w)} ${n(r.y + h + 7 * dp)} ${n(r.x + (i - 1) * w)} ${n(r.y + h)}`
  for (let i = 0; i < folds; i++) {
    dark += `M${n(r.x + (i + 0.94) * w)} ${n(r.y)}V${n(r.y + h)}h${n(-w * 0.2)}Q${n(r.x + (i + 0.82) * w)} ${n(r.y + h * 0.4)} ${n(r.x + (i + 0.8) * w)} ${n(r.y)}Z`
    light += `M${n(r.x + (i + 0.3) * w)} ${n(r.y + 6 * dp)}V${n(r.y + h - 5 * dp)}`
  }
  const d = `M${n(r.x)} ${n(r.y)}H${n(r.x + r.w)}V${n(r.y + h)}${hem}Z`
  return (
    path(d, { fill: '#cf3b30', w: 0 }) +
    path(dark, { fill: '#a92a24', w: 0 }) +
    path(light, { ink: '#e2604f', w: 3.4 * dp }) +
    path(`M${n(r.x + r.w)} ${n(r.y + h)}${hem}`, { ink: EDGE, w: 6.4 * dp }) +
    path(`M${n(r.x + r.w)} ${n(r.y + h)}${hem}`, { ink: '#fbc231', w: 3 * dp })
  )
}
/** The front of the boards somebody stands on, with its lamps. */
const lamps = (x: number, y: number, w: number, h: number, dp: number, on: boolean): string => {
  const many = Math.max(4, Math.round(w / (52 * dp)))
  let s = box(x, y, w, h, 3 * dp, { fill: '#dba25c', ink: EDGE, w: 2.6 * dp })
  for (let i = 0; i < many; i++) {
    const cx = x + ((i + 0.5) * w) / many
    s += path(
      `M${n(cx - 7 * dp)} ${n(y + h * 0.72)}a${n(7 * dp)} ${n(7.6 * dp)} 0 0 1 ${n(14 * dp)} 0Z`,
      { fill: on ? '#fff2a8' : '#ffe07a', ink: EDGE, w: 2.2 * dp },
    )
  }
  return s
}
/** What is behind the curtain. */
export function backdrop(r: Rect, dark = 0): string {
  let s = box(r.x, r.y, r.w, r.h, 0, { fill: '#8fd0f0', w: 0 })
  const y = r.y + r.h
  s += path(
    `M${n(r.x)} ${n(y)}V${n(y - r.h * 0.3)}Q${n(r.x + r.w * 0.2)} ${n(y - r.h * 0.52)} ${n(r.x + r.w * 0.42)} ${n(y - r.h * 0.28)}T${n(r.x + r.w)} ${n(y - r.h * 0.34)}V${n(y)}Z`,
    { fill: '#a8dd95', w: 0 },
  )
  if (dark > 0)
    s += box(r.x, r.y, r.w, r.h, 0, { fill: `rgba(38,30,74,${(dark * 0.62).toFixed(2)})`, w: 0 })
  return s
}

export interface Show {
  /** How far the curtain is up. */
  readonly up: number
  readonly hot: boolean
  readonly dark: number
  /** A track whose finish is drawn with its result. */
  readonly bare?: boolean
}
export const CLOSED: Show = { up: 0, hot: false, dark: 0 }

function stage({ all, in: r }: BoardAt, dp: number, { up, dark }: Show): string {
  const foot = 15 * dp
  const wide = {
    x: all.x + 5 * dp,
    y: all.y + 4 * dp,
    w: all.w - 10 * dp,
    h: r.y + r.h - all.y + 5 * dp - 4 * dp,
  }
  return (
    box(all.x + 3 * dp, all.y + 6 * dp, all.w, all.h, 12 * dp, {
      fill: 'rgba(40,24,50,.26)',
      w: 0,
    }) +
    box(all.x, all.y, all.w, all.h, 12 * dp, { fill: '#e9a63b', ink: EDGE, w: 3 * dp }) +
    (up > 0 ? backdrop(wide, dark) : '') +
    curtain(wide, up, dp) +
    path(`M${n(wide.x)} ${n(wide.y)}H${n(wide.x + wide.w)}V${n(wide.y + wide.h)}H${n(wide.x)}Z`, {
      ink: EDGE,
      w: 2.6 * dp,
    }) +
    lamps(all.x - 4 * dp, all.y + all.h - foot, all.w + 8 * dp, foot, dp, up > 0)
  )
}
/** `Start` and the end of a track, on posts at its two ends. */
function track(
  { all }: BoardAt,
  dp: number,
  ends: readonly [string, string],
  bare: boolean,
): string {
  const y = all.y + all.h
  const lane = (k: number): string =>
    `M${n(all.x + 20 * dp)} ${n(all.y + all.h * k)}H${n(all.x + all.w - 20 * dp)}`
  const checks = Array.from({ length: Math.floor((all.h - 8 * dp) / (9 * dp)) }, (_, i) =>
    [0, 1]
      .map((c) =>
        (i + c) % 2
          ? ''
          : `M${n(all.x + all.w - (23 - c * 9) * dp)} ${n(all.y + (4 + i * 9) * dp)}h${n(9 * dp)}v${n(9 * dp)}h${n(-9 * dp)}Z`,
      )
      .join(''),
  ).join('')
  return (
    box(all.x + 3 * dp, all.y + 6 * dp, all.w, all.h, 14 * dp, {
      fill: 'rgba(40,24,50,.22)',
      w: 0,
    }) +
    box(all.x, all.y, all.w, all.h, 14 * dp, { fill: '#dd8650', ink: EDGE, w: 3 * dp }) +
    path(lane(0.34) + lane(0.66), {
      ink: '#ffe9d2',
      w: 3 * dp,
      more: `stroke-dasharray="${n(16 * dp)} ${n(12 * dp)}"`,
    }) +
    path(`M${n(all.x + 5 * dp)} ${n(all.y + 4 * dp)}V${n(y - 4 * dp)}`, {
      ink: '#fffaf0',
      w: 5 * dp,
    }) +
    (bare
      ? ''
      : box(all.x + all.w - 23 * dp, all.y + 3 * dp, 18 * dp, all.h - 6 * dp, 0, {
          fill: '#fffaf0',
          w: 0,
        }) + path(checks, { fill: '#33303a', w: 0 })) +
    box(all.x, all.y, all.w, all.h, 14 * dp, { ink: EDGE, w: 3 * dp }) +
    (bare
      ? ''
      : tag(all.x + 36 * dp, y - 11 * dp, 14.5 * dp, ends[0], { fill: '#fffaf0', edge: EDGE }) +
        tag(all.x + all.w - 32 * dp, y - 11 * dp, 14.5 * dp, ends[1], {
          fill: '#fffaf0',
          edge: EDGE,
        }))
  )
}
function tank({ all }: BoardAt, dp: number): string {
  const y = all.y + all.h
  return (
    box(all.x + 8 * dp, y - 9 * dp, all.w - 16 * dp, 13 * dp, 5 * dp, {
      fill: '#7b8a99',
      ink: EDGE,
      w: 2.6 * dp,
    }) +
    path(
      `M${n(all.x)} ${n(all.y)}V${n(y - 18 * dp)}q0 ${n(12 * dp)} ${n(12 * dp)} ${n(12 * dp)}H${n(all.x + all.w - 12 * dp)}q${n(12 * dp)} 0 ${n(12 * dp)} ${n(-12 * dp)}V${n(all.y)}Z`,
      { fill: '#d9f2fb', ink: '#3f6f8a', w: 4 * dp },
    ) +
    path(`M${n(all.x + 11 * dp)} ${n(all.y + 14 * dp)}V${n(y - 26 * dp)}`, {
      ink: '#fff',
      w: 5 * dp,
    }) +
    path(`M${n(all.x - 4 * dp)} ${n(all.y)}H${n(all.x + all.w + 4 * dp)}`, {
      ink: '#3f6f8a',
      w: 9 * dp,
    }) +
    path(`M${n(all.x - 4 * dp)} ${n(all.y)}H${n(all.x + all.w + 4 * dp)}`, {
      ink: '#bfe3f2',
      w: 4 * dp,
    })
  )
}
export const wheel = (x: number, y: number, r: number, dp: number, turn = 0): string => {
  let spokes = ''
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4 + turn
    spokes += `M${n(x - Math.cos(a) * r)} ${n(y - Math.sin(a) * r)}L${n(x + Math.cos(a) * r)} ${n(y + Math.sin(a) * r)}`
  }
  return (
    oval(x, y, r, r, { fill: '#f7dfb4', ink: EDGE, w: 6.4 * dp }) +
    path(spokes, { ink: EDGE, w: 3 * dp }) +
    oval(x, y, r, r, { ink: '#e4573d', w: 2.2 * dp }) +
    oval(x, y, r * 0.24, r * 0.24, { fill: '#fbc231', ink: EDGE, w: 2.4 * dp })
  )
}
function cart({ all }: BoardAt, dp: number): string {
  const y = all.y + all.h
  let slats = ''
  for (let i = 1; i < 5; i++)
    slats += `M${n(all.x + 5 * dp)} ${n(all.y + (all.h * i) / 5.4)}H${n(all.x + all.w - 5 * dp)}`
  const nails = [0, 1, 2, 3, 4]
    .flatMap((i) =>
      [all.x + 11 * dp, all.x + all.w - 11 * dp].map((x) =>
        oval(x, all.y + all.h * (0.09 + i * 0.185), 2 * dp, 2 * dp, { fill: '#6e3c17', w: 0 }),
      ),
    )
    .join('')
  return (
    box(all.x, all.y, all.w, all.h - 6 * dp, 7 * dp, { fill: '#d8975a', ink: EDGE, w: 3 * dp }) +
    path(slats, { ink: '#a9693a', w: 2.6 * dp }) +
    nails +
    [0.16, 0.84].map((k) => wheel(all.x + all.w * k, y - 10 * dp, 12 * dp, dp)).join('')
  )
}
function table({ all }: BoardAt, dp: number): string {
  const many = Math.round(all.w / (30 * dp))
  const w = all.w / many
  const top = all.y + all.h - 17 * dp
  let flags = ''
  for (let i = 0; i < many; i++)
    flags += path(
      `M${n(all.x + i * w)} ${n(top)}h${n(w)}v${n(9 * dp)}q${n(-w / 2)} ${n(13 * dp)} ${n(-w)} 0Z`,
      { fill: i % 2 ? '#fffaf0' : '#4b8fdc', ink: EDGE, w: 2.4 * dp },
    )
  return (
    box(all.x + 3 * dp, all.y + 6 * dp, all.w, all.h - 6 * dp, 10 * dp, {
      fill: 'rgba(40,24,50,.22)',
      w: 0,
    }) +
    box(all.x, all.y, all.w, all.h - 10 * dp, 10 * dp, { fill: '#7fb5ea', ink: EDGE, w: 3 * dp }) +
    box(all.x + 5 * dp, all.y + 5 * dp, all.w - 10 * dp, all.h - 25 * dp, 7 * dp, {
      ink: '#b5d7f7',
      w: 2.6 * dp,
    }) +
    flags
  )
}
export function board(j: Job, at: BoardAt, dp: number, show: Show): string {
  if (j.kind === 'race')
    return track(
      at,
      dp,
      ['Start', `${String((j.boards[0]?.cap ?? 0) / 1000)} km`],
      show.bare === true,
    )
  if (j.kind === 'tank') return tank(at, dp)
  if (j.kind === 'cart') return cart(at, dp)
  if (j.kind === 'prize') return table(at, dp)
  return stage(at, dp, show)
}
/** What the words on an empty board are written in. */
const ON: Readonly<Record<Job['kind'], string>> = {
  stage: '#ffe9c7',
  day: '#ffe9c7',
  race: '#5a2410',
  tank: '#2f6480',
  cart: '#4f2a10',
  prize: '#173f6e',
}
/** FV-01, in a part of a board that is still empty, as big as it goes. */
export function dropHere(j: Job, r: Rect, dp: number): string {
  let size = 22 * dp
  let rows = nameRows(dropOf(j), r.w - 14 * dp, size)
  while (size > 14 * dp + 0.01 && rows.some((t) => widthOf(t, size, 700) > r.w - 14 * dp))
    rows = nameRows(dropOf(j), r.w - 14 * dp, (size -= 0.5 * dp))
  return rows
    .map((t, i) =>
      word(
        r.x + r.w / 2,
        r.y + r.h / 2 + (i - (rows.length - 1) / 2) * size * 1.2 + size * 0.35,
        size,
        t,
        ON[j.kind],
      ),
    )
    .join('')
}
/** Where one goes: lit while something is held. */
export const place = (r: Rect, dp: number, strong: boolean): string =>
  box(r.x + dp, r.y + dp, r.w - 2 * dp, r.h - 2 * dp, 10 * dp, {
    fill: strong ? 'rgba(255,246,190,.55)' : 'rgba(255,246,190,.2)',
    ink: '#fff3b0',
    w: 3 * dp,
    more: `stroke-dasharray="${n(8 * dp)} ${n(7 * dp)}"`,
  })

export function sign({ sign: r, rows, size }: BoardAt, dp: number): string {
  const h = r.h / rows.length
  return (
    box(r.x + 2 * dp, r.y + 4 * dp, r.w, r.h, 9 * dp, { fill: 'rgba(40,24,50,.28)', w: 0 }) +
    box(r.x, r.y, r.w, r.h, 9 * dp, { fill: '#22507f', ink: '#10294a', w: 2.8 * dp }) +
    rows
      .map((row, i) => {
        const text = row.map(([t]) => t).join(' ')
        let x = r.x + r.w / 2 - widthOf(text, size, 700) / 2
        const y =
          r.y +
          h * (i + 0.5) * (rows.length > 1 ? 0.94 : 1) +
          size * 0.355 +
          (rows.length > 1 ? r.h * 0.03 : 0)
        return row
          .map(([t, limit]) => {
            const s = `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" fill="${limit ? '#ffe27a' : '#fff'}">${t}</text>`
            x += widthOf(`${t} `, size, 700)
            return s
          })
          .join('')
      })
      .join('')
  )
}

/** FV-04: what is wanted, and what two units have to do with each other. */
export function card(j: Job, p: Plan): string {
  const { x, y, w, h, size } = p.card
  const { dp } = p
  const rows = rowsOf(cardOf(j, brief(p)), w - 2 * CARD_PAD * dp, size)
  const high = rows.length * size * 1.36
  return (
    box(x + 2 * dp, y + 4 * dp, w, h, 11 * dp, { fill: 'rgba(40,24,50,.24)', w: 0 }) +
    box(x, y, w, h, 11 * dp, { fill: '#fffaf0', ink: '#8a5426', w: 2.8 * dp }) +
    rows
      .map((r, i) =>
        rowAt(r, x + CARD_PAD * dp, y + h / 2 - high / 2 + (i + 0.5) * size * 1.36, size, {
          ink: INK,
          edge: '#c4861d',
        }),
      )
      .join('')
  )
}
export function slate(p: Plan): string {
  const { x, y, w, h, rows, size } = p.slate
  const { dp } = p
  return (
    box(x + 2 * dp, y + 4 * dp, w, h, 9 * dp, { fill: 'rgba(40,24,50,.24)', w: 0 }) +
    box(x, y, w, h, 9 * dp, { fill: '#c98546', ink: EDGE, w: 2.6 * dp }) +
    box(x + 4.6 * dp, y + 4.6 * dp, w - 9.2 * dp, h - 9.2 * dp, 5 * dp, { fill: '#33504a', w: 0 }) +
    rows
      .map((r, i) =>
        word(
          x + w / 2,
          y + h / 2 + (i - (rows.length - 1) / 2) * size * 1.24 + size * 0.35,
          size,
          r,
          '#f4fbef',
        ),
      )
      .join('')
  )
}

// ── what comes between ──
/** A balloon and its basket, its foot at 0, 0, about 116 high. `up` is how far it has gone, and `fire` how high its flame is. */
export function balloon(fire = 0, face: 'calm' | 'glad' | 'wide' = 'calm'): string {
  return (
    path('M-13 -22L-22 -56M13 -22L22 -56', { w: 3 }) +
    (fire > 0
      ? path(
          `M-6 -38Q-9 ${n(-46 - fire * 8)} 0 ${n(-54 - fire * 10)}Q9 ${n(-46 - fire * 8)} 6 -38Z`,
          { fill: '#ffb52e', w: 2.6 },
        )
      : '') +
    `<g transform="translate(0 -22) scale(.42)">${critter('mouse', { mood: face, arms: [120, 24], shirt: '#fbc231' })}</g>` +
    path('M-15 -24H15L12 0H-12Z', { fill: '#d29a55', w: 3.4 }) +
    path('M-13 -16H13M-12 -8H12', { ink: '#9a6630', w: 2.6 }) +
    path('M-13 -56Q-40 -74 -38 -94Q-34 -124 0 -124T38 -94Q40 -74 13 -56Z', {
      fill: '#e4483a',
      w: 3.8,
    }) +
    path('M-5 -56Q-22 -76 -20 -96Q-17 -122 0 -124Q17 -122 20 -96Q22 -76 5 -56Z', {
      fill: '#fff3d6',
      w: 3,
    }) +
    path('M-13 -56H13', { w: 4 }) +
    path('M-28 -100q3 -12 12 -16', { ink: '#ff9c8d', w: 4 })
  )
}
export function betweenArt(
  b: Between,
  t = 0,
  go = 0,
  face: 'calm' | 'glad' | 'wide' = 'calm',
): string {
  if (b === 'balloon') return balloon(go * (0.6 + 0.4 * Math.sin(t * 22)), face)
  if (b === 'parade')
    return `<g transform="scale(.98)">${picture('pigs', { t, go, mood: face === 'calm' ? undefined : face === 'glad' ? 'glad' : 'sad' })}</g>`
  const hand = handAt(-1, 74)
  return (
    `<g transform="translate(4 0) scale(.9)">` +
    critter('dog', {
      mood: face === 'calm' ? 'glad' : face,
      arms: [74, 40],
      feet: [Math.max(0, Math.sin(t * 16)) * 10 * go, Math.max(0, -Math.sin(t * 16)) * 10 * go],
      belt: path('M-13 -60Q0 -53 13 -60', { ink: '#e4483a', w: 7 }),
    }) +
    path(`M${n(hand.x)} ${n(hand.y)}q-16 4 -12 18t10 12`, { w: 7 }) +
    path(`M${n(hand.x)} ${n(hand.y)}q-16 4 -12 18t10 12`, { ink: '#e4483a', w: 3 }) +
    '</g>'
  )
}
export function between(j: Job, p: Plan, inner: string | null = null): string {
  const r = p.between
  if (!r || !j.between) return ''
  const { dp } = p
  const [a] = j.boards
  const when = clock((a?.from ?? 0) + (a?.cap ?? 0))
  const size = 15 * dp
  if (r.beside)
    return move(
      r.x + r.w / 2,
      r.y + r.h,
      inner ?? betweenArt(j.between),
      ` scale(${(r.h / 126).toFixed(3)})`,
    )
  const k = Math.min(r.w / 100, (r.h - 50 * dp) / 126)
  const y = r.y + r.h - 42 * dp
  return (
    oval(r.x + r.w / 2, y, 34 * k, 6 * k, { fill: 'rgba(40,60,20,.25)', w: 0 }) +
    move(r.x + r.w / 2, y, inner ?? betweenArt(j.between), ` scale(${k.toFixed(3)})`) +
    word(r.x + r.w / 2, y + 17 * dp, 14.5 * dp, BETWEEN[j.between].name, '#23401c') +
    tag(r.x + r.w / 2, y + 32 * dp, size, when, { fill: '#fff3c4', edge: EDGE })
  )
}
export { clamp }
