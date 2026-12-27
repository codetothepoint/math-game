// What a finger on the floor means: a part, a chalk line, or the frame that a new line is pulled from
// (specs/stalls/w04-warehouse-floor.md WF-02, WF-04, WF-05, WF-41). Pure, so that a test can touch every bay there is.
import { SLIP, TAP } from '../../shared/bench.js'
import { num, stretches, tapTo } from '../logic/index.ts'
import {
  aprons,
  beside,
  distance,
  FINGER,
  inside,
  lineAt,
  looks,
  partAt,
  partWriting,
  pxOf,
  tileOf,
  touchBox,
} from './layout.js'

// Where going further would add a line a finger may slip as far as SLIP: a tap that slides a little must not cut the part it is
// meant for.
export { SLIP, TAP }

/** Where a finger is along a side, in tiles. */
export const along = (M, p, side) => tileOf(M, side, side === 'across' ? p.x : p.y)

/**
 * WF-02: the side a finger on the frame, or up to a finger's width outside the bay, adds a line to. All of the frame is a rail,
 * however thin the bay is. At a corner it could be either, so there a pull goes the way the finger does.
 */
export function railAt(M, p) {
  const { x, y, w, h } = M.bay,
    dx = Math.max(x - p.x, p.x - x - w),
    dy = Math.max(y - p.y, p.y - y - h),
    // A short side's rail is a finger long all the same.
    long = (side) => Math.max(M.rail, (FINGER - side) / 2),
    across = dy > 0 && dy <= FINGER && dx <= long(w),
    down = dx > 0 && dx <= FINGER && dy <= long(h)
  if (!inside(p, M.scene)) return null
  // WF-41: and out to the bay's own two tags, where they stand further off than that.
  if (!across && !down) {
    const tag = aprons(M).find((b) => inside(p, b))
    return tag ? { side: tag.side, corner: false } : null
  }
  return { side: across && (!down || dy >= dx) ? 'across' : 'down', corner: across && down }
}

/** The line nearest a finger, on one side or on either; `far` is how far off it is. */
function lineNear(M, lines, p, sides = ['across', 'down']) {
  let best = null
  for (const side of sides)
    for (const at of lines[side]) {
      const { x0, y0, x1, y1 } = lineAt(M, side, at),
        far = side === 'across' ? Math.abs(p.x - x0) : Math.abs(p.y - y0),
        past = side === 'across' ? Math.max(y0 - p.y, p.y - y1) : Math.max(x0 - p.x, p.x - x1)
      if (far <= FINGER / 2 && past <= 34 && (!best || far < best.far)) best = { side, at, far }
    }
  return best
}

/** The part whose tag beside the bay is under a finger. `on`: on the tag as it is drawn, not only near it. */
function tagAt(M, board, width, p) {
  const small = board.parts.filter(
    (part, i) =>
      partWriting(M, part, board.numbers[i] ? num(board.numbers[i]) : '', width).how === 'tag',
  )
  let best = null
  for (const b of beside(M, small)) {
    const on = inside(p, b, 3),
      far = distance(p, b)
    // Near a tag is as good as on it (WF-41), but not on the frame.
    if (!on && (!inside(p, touchBox(b)) || inside(p, M.frame))) continue
    if (!best || far < best.far) best = { part: board.parts.indexOf(b.part), on, far }
  }
  return best
}

/** Everything a finger at `p` could mean; `width(text, size, own)` measures words. */
export function touchAt(M, board, width, p) {
  const tag = tagAt(M, board, width, p),
    rail = board.fixed || tag?.on ? null : railAt(M, p)
  return {
    /** A tag wins over whatever is under it, a line's end too. */
    tag: tag && (tag.on ? 'on' : 'near'),
    part: tag?.part ?? partAt(M, board.parts, p),
    rail: rail?.side ?? null,
    corner: !!rail?.corner,
    bay: inside(p, M.bay),
    // On the frame only the lines that end there are meant.
    line:
      board.fixed || tag?.on
        ? null
        : lineNear(M, board.lines, p, rail && !rail.corner ? [rail.side] : undefined),
  }
}

/** What a tap does: chooses a line, chooses a part, or adds a line (`at` is null where none can go). */
export function tapOn(M, board, hit, p) {
  const { line, part, rail } = hit
  if (hit.tag) return { part }
  // Outside the bay a line's end is the line. Inside it the parts come first, unless they have room to spare.
  if (line && (!hit.bay || (line.far < 9 && roomBeside(M, board, line)))) return { line }
  if (rail)
    return {
      add: rail,
      at: tapTo(board.bay, board.lines, rail, along(M, p, rail), looks(M, rail)),
    }
  return part === null ? null : { part }
}
const roomBeside = (M, board, { side, at }) =>
  stretches(board.bay[side], board.lines[side])
    .filter((s) => s.at === at || s.at + s.size === at)
    .every((s) => pxOf(M, side, s.at + s.size) - pxOf(M, side, s.at) >= 68)

/** How far a finger goes from where it started before it pulls something. */
export const slackOf = ({ bay, line }) => (line && (!bay || line.far < 9) ? TAP : SLIP)

/**
 * WF-02, WF-04: what a finger that started at `p` and has gone (dx, dy) pulls: the line it took hold of (`from`), or a new
 * string on `side`. Null where it pulls nothing.
 */
export function pullFrom(M, board, hit, p, dx, dy) {
  if (board.fixed || hit.tag === 'on') return null
  const upright = Math.abs(dy) > Math.abs(dx) // the way the finger goes
  let { line } = hit
  // In the bay a finger near a line takes it by going across it. Along it, it pulls a string of its own.
  if (hit.bay && line && line.far >= 9)
    line = lineNear(M, board.lines, p, [upright ? 'down' : 'across'])
  if (line && (!hit.bay || line.far < 20)) return { side: line.side, from: line.at }
  if (hit.rail && !hit.corner) return { side: hit.rail, from: null }
  return hit.rail || hit.bay ? { side: upright ? 'across' : 'down', from: null } : null
}
