// What the Luthier's bench has beside an open tool where there is no room for the guitar (specs/stalls/w09-luthier.md LU-43): every
// length on the rack, or every jump, and at level 4 every square.
import { put } from '../shop/pen.ts'
import { inTag, listed, listedSquare, rackOf } from './draw.ts'
import { jumpCard } from './guitar.ts'
import type { ReadPlan } from './plan.ts'
import { LAYERS, type Scene } from './scene.ts'

export function drawList(c: Scene, a: ReadPlan): void {
  const { round: it, now: set } = c
  let s = rackOf(a.rack)
  a.pieces.forEach((cell, i) => {
    const { x, y } = c.pieces[i] ?? cell
    const p = it.kind === 'frets' ? null : it.rack[i]
    const drawing =
      it.kind === 'frets'
        ? jumpCard(it.cards[i] ?? 0, cell.w, cell.h)
        : p
          ? listed(p, cell.w, cell.h, i, a.size)
          : ''
    s += put(x, y, 1, drawing + (set.placed.includes(i) ? inTag(cell.w) : ''))
  })
  if (it.kind === 'tray')
    a.squares.forEach((cell, i) => {
      const q = it.squares[i]
      const spot = c.squares[i]
      if (!q || !spot) return
      const mine = set.kind === 'tray' && set.square === i
      s += put(
        spot.x - cell.w / 2,
        spot.y - cell.h / 2,
        1,
        listedSquare(q, cell.w, cell.h, a.size) + (mine ? inTag(cell.w) : ''),
      )
    })
  for (const layer of LAYERS) if (layer !== 'paper') c.paint(layer, layer === 'rack' ? s : '')
}
