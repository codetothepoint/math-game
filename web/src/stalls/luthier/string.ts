// The string of level 5 as it is drawn at one moment (specs/stalls/w09-luthier.md LU-25): the jumps to pick from, those picked, and
// where they land.
import { ease } from '../../town-games/stage.ts'
import { put, see } from '../shop/pen.ts'
import { noteAt, placeOf, rackOf } from './draw.ts'
import { fretLens, guitarOf, hopsOf, jumpCard, jumpPlace, markOf } from './guitar.ts'
import type { FretPlan } from './plan.ts'
import { goalFrets } from './rounds.ts'
import { BIG, clamp, nudge, pieceHome, type Scene } from './scene.ts'
import { goalIn, SIGN } from './words.ts'
import { goesIn } from './work.ts'

export function drawFrets(c: Scene, a: FretPlan): void {
  const it = c.round
  if (it.kind !== 'frets') return
  const set = c.now
  const s = c.show
  const goal = goalFrets(it)
  const won = s?.end.right === true ? ease(s.told) : 0
  c.paint('still', guitarOf(a))
  c.paint('ruler', markOf(a, goal, goalIn(it), won))
  let rack = rackOf(a.rack)
  let over = ''
  let places = ''
  const glow = c.held?.moved === true && c.held.what === 'piece' && goesIn(it, set, c.held.i)
  if (!s)
    a.places.forEach((q, k) => {
      if (k >= set.placed.length) places += jumpPlace(q, k, glow && k === set.placed.length)
    })
  it.cards.forEach((n, i) => {
    const spot = c.pieces[i]
    const cell = a.cards[i]
    if (!spot || !cell) return
    const mine = c.held?.what === 'piece' && c.held.i === i && c.held.moved
    const in1 = set.placed.includes(i)
    if (in1 || mine) rack += placeOf(cell, 8)
    // A picked one has become a jump.
    const k = set.placed.indexOf(i)
    const gone = s && in1 ? 1 - clamp(s.made - k, 0, 0.35) / 0.35 : 1
    const [dx, dy] = nudge(c, 'piece', i, pieceHome(c, i, set))
    const drawing = put(
      spot.x + dx - (mine ? (a.w * (BIG - 1)) / 2 : 0),
      spot.y + dy - (mine ? (a.h * (BIG - 1)) / 2 : 0),
      mine ? BIG : 1,
      jumpCard(n, a.w, a.h),
    )
    if (mine) over += drawing
    else if (in1) places += see(gone, drawing)
    else rack += drawing
  })
  c.paint('rack', rack)
  c.paint('slot', places)
  c.paint('held', over)
  if (s?.end.kind !== 'frets') {
    c.paint('cover', '')
    c.paint('lens', '')
    return
  }
  const end = s.end
  c.paint(
    'cover',
    hopsOf(a, {
      stops: end.stops,
      jumps: set.placed.map((i) => it.cards[i] ?? 0),
      made: s.made,
      ends: s.told > 0 ? (end.right ? 'right' : 'miss') : null,
      told: s.told,
      shake:
        c.calm || s.why >= 1 ? 0 : Math.sin(c.clock * 46) * (1 - s.why) * (s.told > 0 ? 1 : 0.7),
    }),
  )
  const rows = end.right ? SIGN.lands(it) : SIGN.off(end.off)
  c.paint(
    'lens',
    a.lens
      ? fretLens(a.lens, a, {
          goal,
          at: goal + end.off,
          seen: ease(s.lens),
          told: s.told,
          right: end.right,
          rows,
        })
      : see(s.told, noteAt(a.note, rows, end.right)),
  )
}
