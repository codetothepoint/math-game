// The notepad's pages (specs/stalls/w09-hollow-shops.md HS-22): what is typed and drawn on them, and the way back. Nothing here draws.

/** The lines are kept in half a dp, from the page's top left corner. */
export const FINE = 2
/** x, y, x, y … of one line of the pencil. */
export type Stroke = readonly number[]
export interface Page {
  readonly text: string
  readonly strokes: readonly Stroke[]
}
/** All of them, and which is open. */
export interface Book {
  readonly pages: readonly Page[]
  readonly at: number
}
export interface Pad extends Book {
  /** What was changed, the last one last: each a page as it was before. */
  readonly past: readonly { readonly at: number; readonly page: Page }[]
  /** More typing belongs to the same stretch of it. */
  readonly typing: boolean
}
export const BLANK: Page = Object.freeze({ text: '', strokes: Object.freeze([]) })
export const EMPTY: Book = Object.freeze({ pages: Object.freeze([BLANK]), at: 0 })
const isBlank = (p: Page): boolean => p.text === '' && p.strokes.length === 0
export const isEmpty = ({ pages }: Book): boolean => pages.length === 1 && pages.every(isBlank)
export const padOf = ({ pages, at }: Book): Pad => ({ pages, at, past: [], typing: false })
export const pageOf = ({ pages, at }: Book): Page => pages[at] ?? BLANK

/** So many steps back there are. */
export const BACK = 30
export const PAGES = 20
/** So many letters fit on a page at most, and so many points of all the lines are kept: about 100 KB of a saved game. */
export const LETTERS = 1200
export const POINTS = 12_000
/** As far as a page goes down and to the right, in dp, however small it is shown: turning the phone can't make it grow for ever. */
export const FAR = 2400

const withPage = (pad: Pad, at: number, page: Page): Pad => ({
  ...pad,
  at,
  pages: pad.pages.map((was, i) => (i === at ? page : was)),
})
const step = (pad: Pad, page: Page, typing = false): Pad => ({
  ...withPage(pad, pad.at, page),
  past: [...pad.past, { at: pad.at, page: pageOf(pad) }].slice(-BACK),
  typing,
})
/** One more line, or as much of it as there are points left for: nothing that is on a page is lost. */
export function drawn(pad: Pad, stroke: Stroke): Pad {
  const page = pageOf(pad)
  const all = pad.pages.flatMap((p) => p.strokes)
  const left = all.reduce((n, s) => n - s.length, POINTS * 2)
  const taken = stroke.length > left ? stroke.slice(0, left) : stroke
  return taken.length < 2 ? pad : step(pad, { ...page, strokes: [...page.strokes, taken] })
}
/** Without some of its lines. */
export function rubbed(pad: Pad, gone: ReadonlySet<Stroke>): Pad {
  const page = pageOf(pad)
  return gone.size === 0
    ? pad
    : step(pad, { ...page, strokes: page.strokes.filter((s) => !gone.has(s)) })
}
export function typed(pad: Pad, text: string): Pad {
  if (text === pageOf(pad).text) return pad
  const page = { ...pageOf(pad), text }
  return pad.typing ? withPage(pad, pad.at, page) : step(pad, page, true)
}
/** The player has stopped for a moment, or gone on to something else: what is typed after that is another stretch. */
export const paused = (pad: Pad): Pad => (pad.typing ? { ...pad, typing: false } : pad)
/** The step before, on whichever page that was: it is the one that is open then. */
export function undone(pad: Pad): Pad {
  const was = pad.past.at(-1)
  return was
    ? { ...withPage(pad, was.at, was.page), past: pad.past.slice(0, -1), typing: false }
    : pad
}
export const hasPrevious = ({ at }: Book): boolean => at > 0
export const hasNext = ({ at }: Book): boolean => at + 1 < PAGES
/** Another page, which is no step to undo. After the last one there is a new one, up to `PAGES`. */
export const previous = (pad: Pad): Pad =>
  hasPrevious(pad) ? { ...paused(pad), at: pad.at - 1 } : pad
export function next(pad: Pad): Pad {
  if (!hasNext(pad)) return pad
  const at = pad.at + 1
  const pages = at < pad.pages.length ? pad.pages : [...pad.pages, BLANK]
  return { ...paused(pad), pages, at }
}

// ── how big it is shown ──
export interface Room {
  readonly w: number
  readonly h: number
}
/**
 * How many dp of the window one dp of the page takes: 1, or less where what is on the page needs more room than there is. `lines`:
 * how far its lines go. `tall`: how high its words are on a page so wide.
 */
export function scaleFor(room: Room, lines: Room, tall: (w: number) => number): number {
  const most = Math.min(1, room.w / Math.max(1, lines.w), room.h / Math.max(1, lines.h))
  const fits = (k: number): boolean => tall(room.w / k) * k <= room.h
  if (fits(most)) return most
  // The smaller it is, the wider the page, and the fewer rows its words take.
  let [good, bad] = [most, most]
  while (!fits(good) && good > 0.05) [good, bad] = [good * 0.8, good]
  for (let i = 0; i < 6; i++) {
    const mid = (good + bad) / 2
    if (fits(mid)) good = mid
    else bad = mid
  }
  return good
}
/** The page itself at that size, in its own dp. */
export const pageIn = (room: Room, k: number): Room => ({
  w: Math.min(FAR, room.w / k),
  h: Math.min(FAR, room.h / k),
})
/** How far a line goes to the right and down, its own thickness counted, in dp. */
export function reach(line: Stroke): Room {
  let [w, h] = [0, 0]
  for (let i = 0; i + 1 < line.length; i += 2) {
    w = Math.max(w, line[i] ?? 0)
    h = Math.max(h, line[i + 1] ?? 0)
  }
  return { w: w / FINE + THICK / 2, h: h / FINE + THICK / 2 }
}
/** How thick the pencil is, in dp. */
export const THICK = 2.5

// ── lines ──
/** How far a point may be from the line that stands for it: too little to be seen. */
const NEAR = 0.8
/** From p to the line from a to b. */
function away(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const [dx, dy] = [bx - ax, by - ay]
  const long = dx * dx + dy * dy
  const t = long ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / long)) : 0
  return Math.hypot(px - ax - t * dx, py - ay - t * dy)
}
/** The same line with only the points it needs, in whole numbers and on the page, which is so big in dp. */
export function simple(line: Stroke, on: Room): Stroke {
  const at = (i: number): readonly [number, number] => [line[i * 2] ?? 0, line[i * 2 + 1] ?? 0]
  const n = Math.floor(line.length / 2)
  if (n === 0) return []
  const keep = new Set([0, n - 1])
  const parts: [number, number][] = [[0, n - 1]]
  for (let part = parts.pop(); part; part = parts.pop()) {
    const [from, to] = part
    let [far, most] = [-1, NEAR]
    for (let i = from + 1; i < to; i++) {
      const d = away(...at(i), ...at(from), ...at(to))
      if (d > most) [far, most] = [i, d]
    }
    if (far < 0) continue
    keep.add(far)
    parts.push([from, far], [far, to])
  }
  const out: number[] = []
  for (const i of [...keep].sort((a, b) => a - b)) {
    const [x, y] = at(i)
    const p = [
      Math.round(Math.max(0, Math.min(on.w * FINE, x))),
      Math.round(Math.max(0, Math.min(on.h * FINE, y))),
    ] as const
    if (p[0] !== out.at(-2) || p[1] !== out.at(-1)) out.push(...p)
  }
  return out
}
/** As SVG has it. A single point is a dot. */
export function pathOf(line: Stroke): string {
  let d = ''
  for (let i = 0; i + 1 < line.length; i += 2)
    d += `${i ? 'L' : 'M'}${String(line[i])} ${String(line[i + 1])}`
  return line.length === 2 ? `${d}h0` : d
}
type Four = readonly [ax: number, ay: number, bx: number, by: number]
/** Two lines cross, or one ends near the other. */
function apart(a: Four, b: Four): number {
  const side = (l: Four, x: number, y: number): number =>
    (l[2] - l[0]) * (y - l[1]) - (l[3] - l[1]) * (x - l[0])
  if (
    side(a, b[0], b[1]) * side(a, b[2], b[3]) < 0 &&
    side(b, a[0], a[1]) * side(b, a[2], a[3]) < 0
  )
    return 0
  return Math.min(
    away(a[0], a[1], ...b),
    away(a[2], a[3], ...b),
    away(b[0], b[1], ...a),
    away(b[2], b[3], ...a),
  )
}
/** Whether a finger that goes from a to b rubs over the line. */
export function rubs(line: Stroke, finger: Four, by: number): boolean {
  for (let i = 0; i + 1 < line.length; i += 2) {
    const [x, y] = [line[i] ?? 0, line[i + 1] ?? 0]
    if (apart([x, y, line[i + 2] ?? x, line[i + 3] ?? y], finger) <= by) return true
  }
  return false
}
