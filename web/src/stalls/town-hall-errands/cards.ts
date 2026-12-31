// The cards round the lawn (specs/stalls/w04-town-hall-errands.md §2): who is coming, the purse, and what there is to tap.
import { widthOf, wrap } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { box } from '../../town-games/draw.ts'
import {
  BERRY,
  BLUE,
  BROWN,
  card,
  coin,
  EDGE,
  loadArt,
  NOTE,
  PILE,
  piles,
  SOFT,
  wareArt,
  WOOD,
  words,
} from './art.ts'
import { at, villager } from '../shared/folk.ts'
import { under, type Plan } from './plan.ts'
import type { Festival, Group, Load, Ware } from './rounds.ts'
import {
  coins,
  eatsLine,
  groupLine,
  groupLines,
  LABEL,
  leftLine,
  leftShort,
  loadName,
  noteOf,
  purseLine,
  wareName,
} from './words.ts'

/** As big as asked, or as big as goes in so much room. */
const fitted = (t: string, size: number, room: number): number =>
  Math.min(size, (size * room) / Math.max(1, widthOf(t, size, 700)))
/** Words over a card, at its left, and more at its right where there is room for both. */
function heading(
  r: Rect,
  size: number,
  left: string,
  fill: string,
  right = '',
  small = size,
): string {
  const y = r.y + size * 1.12
  const a = fitted(left, size, r.w - 24)
  const room = r.w - 36 - widthOf(left, a, 700)
  return (
    words(r.x + 12, y, a, left, fill) +
    (right && widthOf(right, small, 700) <= room
      ? words(r.x + r.w - 12, y, small, right, SOFT, 'end')
      : '')
  )
}

/** In as many rows as it needs, and no row much shorter than the rest. */
export function evenRows(t: string, w: number, size: number): string[] {
  const n = wrap(t, w, size).length
  let best = w
  for (let less = w; less > w * 0.4 && wrap(t, less, size).length === n; less -= 6) best = less
  return wrap(t, best, size)
}

// ── who is coming ──
interface Piece {
  readonly svg: string
  readonly w: number
  readonly h: number
}
function groupArt(g: Group, i: number): Piece {
  if (g.how === 'wagon' || g.how === 'boat') {
    const a = loadArt({ how: g.how, size: g.each, who: 'grown' }, i * 5)
    return { svg: at(a.w / 2, 0, a.svg), w: a.w, h: a.h }
  }
  if (g.how === 'foot') {
    const step = 28
    return {
      svg: Array.from({ length: g.many }, (_, j) => at(16 + j * step, 0, villager(j * 3 + 2))).join(
        '',
      ),
      w: 32 + (g.many - 1) * step,
      h: 70,
    }
  }
  const kid = g.how === 'child'
  return { svg: at(20, 0, villager(kid ? 4 : 5, { kid, pose: 'wave' })), w: 40, h: kid ? 56 : 70 }
}
/** How small a picture of people may be, and still be counted. */
const LEAST = 0.5
/** One sort of them in its room: what they come in, and how many. */
function groupIn(g: Group, i: number, r: Rect, size: number, brief = false): string {
  const art = groupArt(g, i)
  const lines = brief ? [groupLine(g)] : groupLines(g)
  const s = Math.min(...lines.map((t) => fitted(t, size, r.w - 4)))
  const beside = g.how === 'grown' || g.how === 'child'
  if (beside) {
    const k = Math.min(1, (r.h - 6) / art.h)
    const t = lines[0] ?? ''
    const big = fitted(t, size * 1.12, r.w - art.w * k - 14)
    return (
      at(r.x, r.y + r.h / 2 + (art.h * k) / 2 - 2, art.svg, k) +
      words(r.x + art.w * k + 10, r.y + r.h / 2 + big * 0.36, big, t)
    )
  }
  const text = lines.length * s * 1.16
  const k = Math.min(1.15, (r.w - 6) / art.w, (r.h - text - 4) / art.h)
  // A picture too small to count is no picture: the words take one row then.
  if (k < LEAST && !brief) return groupIn(g, i, r, size, true)
  const y = r.y + (r.h - text - art.h * k) / 2 + art.h * k - 3
  return (
    at(r.x + 2, y, art.svg, k) +
    lines.map((t, j) => words(r.x + 2, y + s * (1.12 + j * 1.16), s, t)).join('')
  )
}
export function whoCard(f: Festival, p: Plan): string {
  const r = p.who
  if (!r) return ''
  if (f.job === 'both') return card(r, WOOD) + heading(r, p.big, LABEL.invite, BROWN)
  const note = noteOf(f)
  let out = card(r) + heading(r, p.big, LABEL.coming, BLUE)
  let room = under(r, p.big * 1.5)
  if (note) {
    // Beside the heading in a wide card, and at the foot of a narrow one.
    const free = r.w - widthOf(LABEL.coming, p.big, 700) - 44
    const one = widthOf(note, p.small, 700) + 20
    const rows = p.across && one <= free ? [note] : evenRows(note, room.w - 14, p.small)
    const high = rows.length * p.small * 1.18 + 8
    const n =
      p.across && one <= free
        ? { x: r.x + r.w - one - 10, y: r.y + 7, w: one, h: high }
        : { x: room.x - 2, y: room.y + room.h - high + 3, w: room.w + 4, h: high }
    out +=
      box(n.x, n.y, n.w, n.h, 9, { fill: NOTE, w: 0 }) +
      rows
        .map((t, i) =>
          words(n.x + n.w / 2, n.y + p.small * (1.05 + i * 1.18), p.small, t, BROWN, 'middle'),
        )
        .join('')
    if (!(p.across && one <= free)) room = { ...room, h: room.h - high - 4 }
  }
  const n = f.groups.length
  f.groups.forEach((g, i) => {
    const part = p.across
      ? { ...room, x: room.x + (room.w / n) * i, w: room.w / n - 8 }
      : { ...room, y: room.y + (room.h / n) * i, h: room.h / n - 4 }
    out += groupIn(g, i, part, p.small)
  })
  return out
}

// ── the purse ──
export function purseCard(left: number, all: number, p: Plan): string {
  const r = p.purse
  if (!r) return ''
  const line = purseLine(left, all)
  const size = fitted(line, p.big, r.w - 24)
  const wide = Math.max(1, Math.ceil(all / 10)) * PILE.w
  const low = r.h < p.big * 5
  // In a low card the coins are at the right of the words.
  const beside = low
    ? Math.max(widthOf(LABEL.purse, p.big, 700), widthOf(coins(all) + ' left', p.big, 700)) + 30
    : 12
  const high = low ? r.h - 16 : r.h - p.big * 3.1
  const k = Math.min(1.25, (r.w - beside - 14) / wide, high / PILE.h)
  return (
    card(r) +
    heading(r, p.big, LABEL.purse, BLUE) +
    (k < 0.4
      ? ''
      : at(
          r.x + beside,
          r.y + (low ? r.h - 9 : p.big * 1.5 + high * 0.5 + (PILE.h * k) / 2),
          piles(left),
          k,
        )) +
    words(r.x + 12, r.y + r.h - 12, size, line)
  )
}

// ── what there is to tap ──
export const shelfCard = (f: Festival, p: Plan): string =>
  card(p.shelf, WOOD) +
  heading(
    p.shelf,
    p.big,
    f.job === 'invite' ? LABEL.invite : LABEL.market,
    BROWN,
    LABEL.undo,
    p.small,
  )
const face = (r: Rect): string => box(r.x, r.y, r.w, r.h, 12, { fill: '#fffdf6', ink: EDGE, w: 3 })
/** How the cards of the market are written: letters as big on every one of them as they can be on the narrowest. */
interface Lettering {
  readonly size: number
  /** In the narrowest windows the coin beside a price says what it is, without the word. */
  readonly word: boolean
}
export function letteringOf(wares: readonly Ware[], all: readonly Rect[], p: Plan): Lettering {
  const at = (word: boolean): number =>
    Math.min(
      ...wares.map((w, i) => {
        const wide = all[i]?.w ?? 0
        return Math.min(
          fitted(wareName(w), p.big, wide - 10),
          fitted(word ? coins(w.cost) : String(w.cost), p.big, wide - 14 - p.big * 1.1),
        )
      }),
    )
  const size = at(true)
  return size < p.small ? { size: at(false), word: false } : { size, word: true }
}
/** `can`: whether the purse has enough for it. */
export function wareCard(w: Ware, r: Rect, { size, word }: Lettering, can: boolean): string {
  const a = wareArt(w)
  const [name, cost] = [wareName(w), word ? coins(w.cost) : String(w.cost)]
  const text = size * 2.7
  const k = Math.min(1.1, (r.w - 14) / a.w, (r.h - text - 10) / a.h)
  const mid = r.x + r.w / 2
  const wide = widthOf(cost, size, 700) + size * 1.15
  const y = r.y + r.h - size * 0.5
  return (
    `<g opacity="${can ? '1' : '.55'}">` +
    face(r) +
    at(mid, r.y + (r.h - text) / 2 + (a.h * k) / 2 + 2, a.svg, k) +
    words(mid, y - size * 1.14, size, name, BROWN, 'middle') +
    at(mid - wide / 2 + size * 0.45, y - size * 0.35, coin(size * 0.44)) +
    words(mid - wide / 2 + size * 1.12, y, size, cost, '#7d5a08') +
    '</g>'
  )
}
/** The cards of the guests to invite, all of them set out alike. */
export function loadCards(
  all: readonly Load[],
  waits: readonly number[],
  spots: readonly Rect[],
  p: Plan,
): string {
  const r = spots[0]
  if (!r) return ''
  const full = p.small * 1.06
  const said = all.map((l, i) => {
    const n = waits[i] ?? 0
    return { who: loadName(l), eats: eatsLine(l), left: leftLine(n, l.how), short: leftShort(n) }
  })
  const smallest = (room: (t: (typeof said)[number]) => readonly [string, number][]): number =>
    Math.min(...said.flatMap((t) => room(t).map(([text, w]) => fitted(text, full, w))))
  const beside = smallest(({ who, eats, left }) =>
    [who, eats, left].map((t) => [t, r.w * 0.5 - 12]),
  )
  const under = smallest(({ who, eats }) => [who, eats].map((t) => [t, r.w - 16]))
  // How high somebody in a wagon is, and how much of that there is room for under so many rows of words.
  const share = (rows: number): number => (r.h - full * rows - 12) / 92
  // Where the cards are low the words are beside the picture, or if they are narrow too, how many are left is. In the lowest
  // there are only words.
  const look =
    share(3.5) >= 0.5
      ? 'under'
      : beside >= p.small
        ? 'beside'
        : share(2.35) >= 0.25
          ? 'corner'
          : 'words'
  const size =
    look === 'beside'
      ? beside
      : look === 'under'
        ? Math.min(
            under,
            smallest(({ left }) => [[left, r.w - 16]]),
          )
        : look === 'corner'
          ? under
          : Math.min(
              under,
              r.h / 2.6,
              smallest(({ who, short }) => [[who + short, r.w - 28]]),
            )
  return all
    .map((l, i) => {
      const [at, text] = [spots[i], said[i]]
      if (!at || !text) return ''
      const can = (waits[i] ?? 0) > 0
      return `<g opacity="${can ? '1' : '.55'}">${face(at)}${loadCard(loadArt(l, i * 4), text, at, size, look)}</g>`
    })
    .join('')
}
function loadCard(
  a: Piece,
  { who, eats, left, short }: Readonly<Record<'who' | 'eats' | 'left' | 'short', string>>,
  r: Rect,
  size: number,
  look: 'under' | 'beside' | 'corner' | 'words',
): string {
  const right = (t: string, y: number): string => words(r.x + r.w - 10, y, size, t, SOFT, 'end')
  if (look === 'words') {
    const y = r.y + r.h / 2
    return (
      words(r.x + 10, y - size * 0.24, size, who) +
      right(short, y - size * 0.24) +
      words(r.x + 10, y + size * 0.96, size, eats, BERRY)
    )
  }
  const beside = look === 'beside'
  const room = beside ? r.w * 0.5 : r.w
  const corner = look === 'corner' ? widthOf(short, size, 700) + 10 : 0
  const text = beside ? 0 : size * (corner ? 2.35 : 3.5)
  const k = Math.min(1, (room - 14 - corner) / a.w, (r.h - text - 12) / a.h)
  const x = beside ? r.x + room + 4 : r.x + r.w / 2
  const top = beside ? r.y + r.h / 2 - size * 1.75 : r.y + r.h - text - 4
  const line = (t: string, j: number, fill: string): string =>
    words(x, top + size * (0.95 + j * 1.14), size, t, fill, beside ? 'start' : 'middle')
  const mid = r.y + (r.h - text) / 2
  return (
    at(r.x + (room - corner) / 2, mid + (a.h * k) / 2 + 2, a.svg, k) +
    line(who, 0, BROWN) +
    line(eats, 1, BERRY) +
    (corner ? right(short, mid + size * 0.4) : line(left, 2, SOFT))
  )
}
