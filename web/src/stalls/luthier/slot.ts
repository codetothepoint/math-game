// A slot as it is drawn at one moment (specs/stalls/w09-luthier.md LU-01 to LU-03, LU-22 to LU-24, §3): the pearl and the pieces in
// it, the rack, the squares, and what the lens finds.
import { ease } from '../../town-games/stage.ts'
import { put, see } from '../shop/pen.ts'
import {
  across,
  acrossWide,
  beside,
  cantOf,
  coverOf,
  flag,
  flagHigh,
  flagWide,
  glowOf,
  glowRoot,
  lensAt,
  linkOf,
  marksAt,
  neckOf,
  noRoom,
  onPlank,
  outOf,
  pearl,
  PEARL,
  pearlSquare,
  placeOf,
  plank,
  rackOf,
  roomFor,
  rulerOf,
  slotOf,
  spread,
  tagged,
  trayCard,
  woodOf,
  type Flag,
} from './draw.ts'
import { reachOf } from './fit.ts'
import { CM, reading, said, worth, type Length } from './lengths.ts'
import { labelOf, sideScript } from './line.ts'
import type { SlotPlan } from './plan.ts'
import { widthOf } from './rounds.ts'
import { BIG, clamp, nudge, pieceHome, SIGNED, squareHome, type Scene, type Show } from './scene.ts'
import { SIGN } from './words.ts'
import { goesIn, turnsIn, type Work } from './work.ts'

/**
 * What a diamond says of itself, in the slot. One from a square says its side times √2 until the result does, whichever it is: what
 * that is about would tell which of them are a whole number wide (LU-24).
 */
function pearlWords(
  c: Scene,
  set: Work,
): readonly [ReturnType<typeof labelOf>, string | null] | null {
  const it = c.round
  if (it.kind === 'slot') return [labelOf(it.pearl), said(reading(it.pearl, 2))]
  if (it.kind !== 'tray' || set.kind !== 'tray' || set.square === null) return null
  const q = it.squares[set.square]
  if (!q) return null
  const width = widthOf(q)
  if (c.show && c.show.why > 0.4) return [labelOf(width), width.r ? said(reading(width, 2)) : null]
  return [[...sideScript(q), { gap: 0.16 }, '×', { gap: 0.16 }, { root: '2' }], null]
}
export function drawSlot(c: Scene, a: SlotPlan): void {
  const it = c.round
  if (it.kind === 'frets') return
  const set = c.now
  const s = c.show
  const won = s?.end.right === true ? ease(s.told) : 0
  c.paint('still', neckOf(a, it.kind !== 'tray' || a.side.x <= a.x1) + slotOf(a))

  // The diamond in the slot, cut off by the edges of the neck.
  const cut = `<clipPath id="luthierBand"><rect x="${String(a.band.x + 1.4)}" y="${String(a.band.y + 1.4)}" width="${String(a.band.w - 2.8)}" height="${String(a.band.h - 2.8)}"/></clipPath>`
  let stones = ''
  let flying = ''
  let inTray = ''
  let width: Length | null = null
  if (it.kind === 'slot') {
    width = it.pearl
    stones = put(a.x0, a.y, 1, pearl(Math.SQRT2 * a.u, it.pearl.r / CM))
  } else {
    it.squares.forEach((q, i) => {
      const spot = c.squares[i]
      const v = a.tray?.v ?? 1
      if (!spot) return
      const side = q.root ? Math.sqrt(q.n) : q.n
      const lift = c.held?.what === 'square' && c.held.i === i && c.held.moved ? BIG : 1
      const home = squareHome(c, i, set)
      const [bx, by] = nudge(c, 'square', i, home)
      const drawing = put(
        spot.x + bx,
        spot.y + by,
        1,
        pearlSquare(side * (v + (a.u - v) * spot.turn) * lift, 45 * spot.turn),
      )
      if (spot.turn > 0.985 && lift === 1) {
        stones += drawing
        width = widthOf(q)
      } else if (lift === 1 && spot.turn < 0.01 && home.turn === 0) inTray += drawing
      else flying += drawing
    })
  }
  const words = pearlWords(c, set)
  const from = a.x0
  const flags: Flag[] = []
  const size = a.size
  if (words && width) {
    const wide = worth(width) * a.u
    const small = Math.min(size, 21)
    const ring =
      s && !s.end.right && s.why > 0 && reachOf(it, c.work).r !== 0 ? s.why : rootsSeen(c, -1)
    if (acrossWide(words[0], words[1], small) <= wide + 6)
      stones += across(from, a.y, wide, words, small, {
        gold: it.kind === 'tray' && (s?.end.right ?? false) && (s?.why ?? 0) > 0.4,
        ring,
      })
    else flags.push({ i: -1, at: from + wide * 0.55, of: width, named: true, w: 0, x: 0 })
  }
  c.paint('pearl', `${cut}<g clip-path="url(#luthierBand)">${stones}</g>`)

  // The pieces.
  const placed = new Set(set.placed)
  let inside = ''
  let onRack = rackOf(a.rack)
  let over = ''
  const dim = s && s.lens > 0 && a.lens.y > a.rack.y ? 1 - 0.85 * s.lens : 1
  let shelf = ''
  it.rack.forEach((q, i) => {
    const spot = c.pieces[i]
    const cell = a.cells[i]
    if (!spot || !cell) return
    const long = worth(q) * a.u
    const home = pieceHome(c, i, set)
    const mine = c.held?.what === 'piece' && c.held.i === i && c.held.moved
    const still = Math.hypot(home.x - spot.x, home.y - spot.y) < 1.5
    if (placed.has(i) || mine) shelf += placeOf(cell.piece)
    const [dx, dy] = nudge(c, 'piece', i, home)
    const room = roomFor(q, long, a.ph, size)
    if (mine) {
      const more = room === 'both' || !q.r
      over += put(
        spot.x - (long * (BIG - 1)) / 2,
        spot.y - (a.ph * (BIG - 1)) / 2,
        BIG,
        plank(long, a.ph, i) + (more ? onPlank(q, long, a.ph, size, true) : ''),
      )
      if (!more) {
        const tag: Flag = { i, at: spot.x + long / 2, of: q, named: true, w: 0, x: 0 }
        tag.w = flagWide(tag, size, true)
        tag.x = clamp(tag.at, c.whole.x + tag.w / 2 + 2, c.whole.x + c.whole.w - tag.w / 2 - 2)
        over += flag(tag, spot.y - 6, size, true)
      }
      return
    }
    if (placed.has(i)) {
      const drawing =
        plank(long, a.ph, i) +
        (room === 'none' ? '' : onPlank(q, long, a.ph, size, room === 'both'))
      const g = put(spot.x + dx, spot.y + dy, 1, drawing)
      if (still) inside += g
      else over += g
      if (still && (room === 'none' || (room === 'one' && q.r !== 0)))
        flags.push({
          i,
          at: spot.x + long / 2,
          of: q,
          named: room === 'none',
          w: 0,
          x: 0,
        })
      return
    }
    const seen = q.r ? rootsSeen(c, it.rack.slice(0, i).filter((t) => t.r).length) : 0
    const drawing =
      (seen ? see(seen, glowRoot(long, a.ph)) : '') +
      plank(long, a.ph, i) +
      (cell.inside
        ? onPlank(q, long, a.ph, size, false)
        : cell.tag
          ? tagged(q, long, a.ph, size)
          : beside(q, long + 6, a.ph / 2, size))
    const g = put(spot.x + dx, spot.y + dy - seen * 3, 1, drawing)
    if (still && !dy && !dx) shelf += g
    else over += g
  })
  onRack += see(dim, shelf)

  // Where what is held would go.
  if (c.held?.moved && c.held.what !== 'cant') {
    const it1 = reachOf(it, set)
    if (c.held.what === 'piece' && goesIn(it, set, c.held.i)) {
      const q = it.rack[c.held.i]
      if (q) inside += glowOf(a.x0 + worth(it1) * a.u, a.y, Math.max(6, worth(q) * a.u), a.ph)
    } else if (c.held.what === 'square' && turnsIn(it, set, c.held.i) && it.kind === 'tray') {
      const q = it.squares[c.held.i]
      if (q) inside += glowOf(a.x0, a.y, worth(widthOf(q)) * a.u, a.ph)
    }
  }
  if (c.bounce) {
    // LU-03: what has gone back would have stuck out from here to there.
    const b = c.bounce
    const it1 = b.what === 'square' && it.kind === 'tray' ? it.squares[b.i] : undefined
    const q = b.what === 'piece' ? it.rack[b.i] : it1 && widthOf(it1)
    // A diamond moves on what lies after it.
    const from = reachOf(
      it,
      b.what === 'square' && set.kind === 'tray' ? { ...set, square: null } : set,
    )
    if (q)
      inside += noRoom(a, a.x0 + worth(from) * a.u, worth(q) * a.u, clamp((SIGNED - b.t) * 4, 0, 1))
  }
  if (s && s.told > 0 && s.end.kind === 'slot' && !s.end.right && s.end.came)
    inside += outOf(a, a.x0 + worth(reachOf(it, c.work)) * a.u, s.told)
  // Where the lens is right over the end of the slot, it needs no line to it.
  const above = a.lens.y < a.flags && a.lens.x < a.x1 + 60
  const link =
    s?.end.kind === 'slot' && s.end.came && s.lens > 0 && !above
      ? linkOf(a.lens, { x: a.x1, y: a.y }, ease(s.lens))
      : ''
  c.paint('slot', inside)

  // The lengths of what is too short for them.
  const names = flagsOf(c, a, flags, size, width)
  c.paint('flags', names.svg)
  c.paint('ruler', rulerOf(a, it.slot) + marksAt(a, it.slot, won, names.plates))
  c.paint('cover', s ? see(1 - 0.25 * won, coverOf(a, (a.x1 - a.x0) * ease(s.cover))) : '')

  let top = onRack
  const under = s !== null && s.lens > 0 && a.lens.y < a.rack.y
  if (a.tray && it.kind === 'tray')
    top += see(
      under ? 1 - 0.85 * s.lens : 1,
      trayCard(
        a.tray,
        it.squares,
        (i) =>
          (set.kind === 'tray' && set.square === i) ||
          (c.held?.what === 'square' && c.held.i === i && c.held.moved),
        under,
      ) + inTray,
    )
  if (a.cant && c.work.kind === 'slot' && (!s || c.work.cant))
    top += cantOf(
      a.cant,
      SIGN.cant,
      c.work.cant,
      s && s.told > 0.5 ? (s.end.right ? 'right' : 'miss') : null,
    )
  c.paint('rack', top)
  c.paint('held', flying + over)
  c.paint('lens', s ? link + lensNow(c, a, s) : '')
}
/** And whether they leave room for the gold plates at both ends: the ruler has those numbers as well. */
function flagsOf(
  c: Scene,
  a: SlotPlan,
  all: Flag[],
  size: number,
  width: Length | null,
): { svg: string; plates: boolean } {
  let { plates } = a
  if (all.length === 0) return { svg: '', plates }
  const it = c.round
  const set = c.now
  // Over the diamond there is no room for what isn't its own.
  const own = all.some((q) => q.i < 0)
  const reach = width ? worth(width) * a.u : 0
  const right =
    a.side.x > a.x1 && a.side.y < a.y && (a.cant ?? a.tray) ? a.side.x : a.neck.x + a.neck.w
  const end = right - 5
  const room = a.flags - a.band.y - 1
  let of = Math.min(size, 17)
  let more = true
  const lay = (): boolean => {
    for (const q of all) q.w = flagWide(q, of, more)
    if (all.some((q) => flagHigh(q, of, more) > room)) return false
    const mark = plates ? 13 : 0
    const lo =
      own || !width
        ? a.x0 + (plates ? mark + 2 : -14)
        : a.x0 + Math.max(reach / 2, reach - a.ph / 2 - 9)
    if (!plates) return spread(all, lo, end)
    const past = all.filter((q) => q.at > a.x1)
    const rest = all.filter((q) => q.at <= a.x1)
    return (
      spread(rest, lo, a.x1 - mark - 2) && (past.length === 0 || spread(past, a.x1 + mark + 3, end))
    )
  }
  // First they get a little smaller, then the plates go, and then what they are about.
  const ways = [
    [true, plates],
    [true, false],
    [false, plates],
    [false, false],
  ] as const
  const found = ways.some(([about, marks]) => {
    ;[more, plates] = [about, marks]
    for (of = Math.min(size, 17); of >= 14; of -= 1) if (lay()) return true
    return false
  })
  if (!found) {
    of = 14
    spread(all, a.x0 - 14, end)
  }
  const left = c.show !== null && !c.show.end.right && c.show.why > 0.5 && reachOf(it, set).r !== 0
  const svg = all
    .map((q) => flag(q, a.flags, of, more, left && q.of.r ? '#b9472f' : undefined))
    .join('')
  return { svg, plates }
}
/** LU-23: what has a root lights up, one after another, the pearl first. */
const rootsSeen = (c: Scene, k: number): number =>
  c.show && c.show.roots > 0 ? clamp(c.show.roots - k - 1, 0, 1) : 0
function lensNow(c: Scene, a: SlotPlan, s: Show): string {
  const it = c.round
  if (s.end.kind !== 'slot' || it.kind === 'frets' || !s.end.came) return ''
  const out = worth(s.end.out)
  const last = c.work.placed.at(-1)
  const most = s.end.right ? a.u * 34 : clamp((0.42 * a.lens.r) / Math.abs(out), a.u, a.u * 60)
  return lensAt(a.lens, {
    out: s.end.right ? 0 : out,
    z: a.u * (most / a.u) ** ease(s.zoom),
    fill: last === undefined ? PEARL : woodOf(last),
    from: { x: a.x1, y: a.y },
    seen: ease(s.lens),
    told: s.told,
    fits: s.end.right,
    note: s.end.note ? SIGN.out(s.end.note) : SIGN.fits(it.slot),
  })
}
