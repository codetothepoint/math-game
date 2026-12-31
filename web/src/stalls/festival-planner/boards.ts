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
import { CARD_PAD, type BoardAt, type Plan } from './plan.ts'
import { nameRows, tag } from './ticket.ts'
import { clock, dropOf } from './words.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)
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
  // In two bunches, so that they aren't taken for the marks of a scale.
  const each = w > 300 * dp ? 3 : 2
  let s = box(x, y, w, h, 3 * dp, { fill: '#dba25c', ink: EDGE, w: 2.6 * dp })
  for (let i = 0; i < each * 2; i++) {
    const cx = x + w * (i < each ? 0.27 : 0.73) + ((i % each) - (each - 1) / 2) * 19 * dp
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

function stage(j: Job, { all, in: r }: BoardAt, dp: number, { up, dark, bare }: Show): string {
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
    lamps(all.x - 4 * dp, all.y + all.h - foot, all.w + 8 * dp, foot, dp, up > 0) +
    // FV-19: with something in the middle of it, it is one stage still, from here to there.
    (j.pin && !bare ? times(j, all, all.y + all.h - foot / 2, dp) : '')
  )
}
/** When a stage opens and when it closes, at its two ends. */
function times(j: Job, all: Rect, y: number, dp: number): string {
  const { from = 0, cap = 0 } = j.boards[0] ?? {}
  const size = 15.5 * dp
  const look = { fill: '#ffe493', edge: EDGE }
  const half = (t: string): number => (widthOf(t, size, 700) + size * 0.8) / 2
  const [a, b] = [clock(from), clock(from + cap)]
  return (
    tag(all.x - 4 * dp + half(a), y, size, a, look) +
    tag(all.x + all.w + 4 * dp - half(b), y, size, b, look)
  )
}
/** One lane from `Start` to the finish: a track. */
function track(
  { all }: BoardAt,
  dp: number,
  ends: readonly [string, string],
  bare: boolean,
): string {
  const [top, foot] = [all.y + 6 * dp, all.y + all.h - 6 * dp]
  const [from, to] = [all.x + 14 * dp, all.x + all.w - 28 * dp]
  const side = (foot - top) / Math.round((foot - top) / (9 * dp))
  let checks = ''
  for (let i = 0; top + (i + 0.5) * side < foot; i++)
    checks += `M${n(to + (i % 2) * 9 * dp)} ${n(top + i * side)}h${n(9 * dp)}v${n(side)}h${n(-9 * dp)}Z`
  const half = (t: string): number => (widthOf(t, 15 * dp, 700) + 12 * dp) / 2
  // Under the tickets.
  const y = all.y + all.h - 13 * dp
  const look = { fill: '#fffaf0', edge: EDGE }
  return (
    box(all.x + 3 * dp, all.y + 6 * dp, all.w, all.h, 14 * dp, {
      fill: 'rgba(40,24,50,.22)',
      w: 0,
    }) +
    box(all.x, all.y, all.w, all.h, 14 * dp, { fill: '#dd8650', ink: EDGE, w: 3 * dp }) +
    path(
      `M${n(all.x + 7 * dp)} ${n(top)}H${n(all.x + all.w - 7 * dp)}M${n(all.x + 7 * dp)} ${n(foot)}H${n(all.x + all.w - 7 * dp)}`,
      { ink: '#ffe9d2', w: 3 * dp },
    ) +
    (bare
      ? ''
      : path(`M${n(from)} ${n(top)}V${n(foot)}`, { ink: '#fffaf0', w: 6 * dp }) +
        box(to, top, 18 * dp, foot - top, 0, { fill: '#fffaf0', ink: EDGE, w: 2.4 * dp }) +
        path(checks, { fill: '#33303a', w: 0 }) +
        tag(from + 9 * dp + half(ends[0]), y, 15 * dp, ends[0], look) +
        tag(to - 7 * dp - half(ends[1]), y, 15 * dp, ends[1], look))
  )
}
const GLASS = '#3f6f8a'
/** Pale arrows on a track, wherever it is free: which way it goes. */
export function ways(at: BoardAt, row: readonly Rect[], dp: number): string {
  const { x, y, w, h } = at.in
  const free = (row.length ? row : [{ x: x + w * 0.2, w: w * 0.6 }]).toSorted((a, b) => a.x - b.x)
  let d = ''
  let from = x
  for (const r of [...free, { x: x + w, w: 0 }]) {
    const many = Math.min(3, Math.floor((r.x - from - 12 * dp) / (13 * dp)))
    for (let i = 0; i < many; i++)
      d += `M${n((from + r.x) / 2 + ((i - (many - 1) / 2) * 13 - 5) * dp)} ${n(y + h / 2 - 11 * dp)}l${n(10 * dp)} ${n(11 * dp)}l${n(-10 * dp)} ${n(11 * dp)}`
    from = r.x + r.w
  }
  return path(d, { ink: '#f6c19b', w: 5 * dp })
}
/** A small tap, its pipe's end at 0, 0 on the glass: in the glass's own colors, so that it is no button. */
export const TAP =
  path('M0 -4H13V-6H20V4Q20 10 16 10H11Q8 10 8 6V4H0Z', { fill: '#b9d3df', ink: GLASS, w: 2.4 }) +
  path('M14 -6V-11M8 -11H20', { ink: GLASS, w: 3 })
/** Light on glass, in slanted bands. */
export const shine = (x: number, y: number, w: number, h: number): string => {
  const lean = Math.min(h * 0.3, w)
  const band = (from: number, wide: number): string =>
    `M${n(x + from + lean)} ${n(y)}h${n(wide)}L${n(x + from + wide)} ${n(y + h)}h${n(-wide)}Z`
  return path(band(0, w * 0.6) + band(w * 0.76, w * 0.18), { fill: 'rgba(255,255,255,.62)', w: 0 })
}
function tank({ all }: BoardAt, dp: number): string {
  const y = all.y + all.h - 5 * dp
  const [l, r] = [all.x + 3 * dp, all.x + all.w - 3 * dp]
  const c = 24 * dp
  const glass = `M${n(l)} ${n(all.y)}V${n(y - c)}q0 ${n(c)} ${n(c)} ${n(c)}H${n(r - c)}q${n(c)} 0 ${n(c)} ${n(-c)}V${n(all.y)}`
  const [i, q] = [7 * dp, 17 * dp]
  const inner = `M${n(l + i)} ${n(all.y + 9 * dp)}V${n(y - c)}q0 ${n(q)} ${n(q)} ${n(q)}H${n(r - i - q)}q${n(q)} 0 ${n(q)} ${n(-q)}V${n(all.y + 9 * dp)}`
  const foot = (x: number): string =>
    box(x - 22 * dp, y - 3 * dp, 44 * dp, 10 * dp, 4 * dp, {
      fill: '#8b6a4f',
      ink: EDGE,
      w: 2.6 * dp,
    })
  return (
    foot(all.x + all.w * 0.16) +
    foot(all.x + all.w * 0.7) +
    path(`${glass}Z`, { fill: '#c3e8f6', w: 0 }) +
    path(`${inner}Z`, { fill: '#e6f7fd', w: 0 }) +
    shine(l + 16 * dp, all.y + 12 * dp, 46 * dp, all.h - 36 * dp) +
    shine(r - 76 * dp, all.y + 12 * dp, 30 * dp, all.h - 36 * dp) +
    path(inner, { ink: '#8cc4dc', w: 2.2 * dp }) +
    path(glass, { ink: GLASS, w: 4 * dp }) +
    // Its open top, with a thick rim.
    oval(all.x + all.w / 2, all.y + 1 * dp, all.w / 2 + 3 * dp, 7 * dp, {
      fill: '#f3fcff',
      ink: GLASS,
      w: 3.4 * dp,
    }) +
    oval(all.x + all.w / 2, all.y + 1.4 * dp, all.w / 2 - 6 * dp, 3 * dp, {
      fill: '#8cc4dc',
      ink: GLASS,
      w: 1.8 * dp,
    }) +
    move(r - 40 * dp, y - 6 * dp, TAP, ` scale(${(0.9 * dp).toFixed(3)})`)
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
      ['Start', `Finish: ${String((j.boards[0]?.cap ?? 0) / 1000)} km`],
      show.bare === true,
    )
  if (j.kind === 'tank') return tank(at, dp)
  if (j.kind === 'cart') return cart(at, dp)
  if (j.kind === 'prize') return table(at, dp)
  return stage(j, at, dp, show)
}
/** Words that would be on the grass, on a pale strip of their own. */
export function onGrass(
  x: number,
  y: number,
  size: number,
  text: string,
  dp: number,
  at: 'middle' | 'start' = 'middle',
): string {
  const w = widthOf(text, size, 700) + 14 * dp
  const mid = at === 'middle' ? x : x + w / 2
  return (
    box(mid - w / 2, y - size * 0.64, w, size * 1.28, size * 0.5, { fill: '#effadf', w: 0 }) +
    word(mid, y + size * 0.355, size, text, '#17300f')
  )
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
export function dropHere(j: Job, r: Rect, dp: number, text = dropOf(j)): string {
  let size = 22 * dp
  let rows = nameRows(text, r.w - 14 * dp, size)
  while (size > 14 * dp + 0.01 && rows.some((t) => widthOf(t, size, 700) > r.w - 14 * dp))
    rows = nameRows(text, r.w - 14 * dp, (size -= 0.5 * dp))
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
export function card(p: Plan): string {
  const { x, y, w, h, size } = p.card
  const { dp } = p
  const rows = rowsOf(p.card.words, w - 2 * CARD_PAD * dp, size)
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
/** `inner`: '' for what is written alone, where a result has the picture. */
export function between(j: Job, p: Plan, inner: string | null = null): string {
  const r = p.between
  if (!r || !j.between) return ''
  const { dp } = p
  const { x, y, k } = r.art
  const wide = (all: readonly string[]): number =>
    Math.max(...all.map((t) => widthOf(t, r.size, 700)))
  const lines = r.under ? r.rows : r.rows.slice(1)
  const line = r.size * 1.2
  const [w, h] = [wide(lines) + r.size * 0.9, lines.length * line + 6 * dp]
  return (
    oval(x, y, 34 * k, 6 * k, { fill: 'rgba(40,60,20,.25)', w: 0 }) +
    move(x, y, inner ?? betweenArt(j.between), ` scale(${k.toFixed(3)})`) +
    (r.under ? '' : onGrass(x, y + 11 * dp, 15.5 * dp, r.rows[0] ?? '', dp)) +
    box(r.plate.x - w / 2, r.plate.y - h / 2, w, h, 7 * dp, {
      fill: '#fff3c4',
      ink: EDGE,
      w: 2.2 * dp,
    }) +
    lines
      .map((t, i) =>
        word(
          r.plate.x,
          r.plate.y + (i - (lines.length - 1) / 2) * line + r.size * 0.355,
          r.size,
          t,
          INK,
        ),
      )
      .join('')
  )
}
