// The notepad's page (specs/stalls/w09-hollow-shops.md HS-22): what is typed and drawn on it, and the way back. Nothing here draws.

/** The page in dp. A window with less room shows all of it smaller, so that nothing is ever cut off or bent. */
export const PAGE = { w: 308, h: 214 } as const
/** The lines are kept in half a dp. */
export const FINE = 2
/** x, y, x, y … of one line of the pencil. */
export type Stroke = readonly number[]
export interface Page {
  readonly text: string
  readonly strokes: readonly Stroke[]
}
export interface Pad {
  readonly page: Page
  /** The pages before it, the last one last. */
  readonly past: readonly Page[]
  /** More typing belongs to the same stretch of it. */
  readonly typing: boolean
}
export const BLANK: Page = Object.freeze({ text: '', strokes: Object.freeze([]) })
export const isBlank = (p: Page): boolean => p.text === '' && p.strokes.length === 0
export const padOf = (page: Page): Pad => ({ page, past: [], typing: false })

/** So many steps back there are. */
export const BACK = 30
/** So many letters fit on the page at most, and so many points of all its lines are kept: about 30 KB of a saved game. */
export const LETTERS = 400
export const POINTS = 4000

const step = ({ page: was, past }: Pad, page: Page, typing = false): Pad => ({
  page,
  past: [...past, was].slice(-BACK),
  typing,
})
/** One more line. Of far more lines than a page can show, the first ones go: they lie under all the others. */
export function drawn(pad: Pad, stroke: Stroke): Pad {
  if (stroke.length < 2) return pad
  const strokes = [
    ...pad.page.strokes,
    stroke.length > POINTS * 2 ? stroke.slice(0, POINTS * 2) : stroke,
  ]
  let all = strokes.reduce((n, s) => n + s.length / 2, 0)
  while (all > POINTS) all -= (strokes.shift()?.length ?? 0) / 2
  return step(pad, { ...pad.page, strokes })
}
/** Without some of its lines. */
export const rubbed = (pad: Pad, gone: ReadonlySet<Stroke>): Pad =>
  gone.size === 0
    ? pad
    : step(pad, { ...pad.page, strokes: pad.page.strokes.filter((s) => !gone.has(s)) })
export function typed(pad: Pad, text: string): Pad {
  if (text === pad.page.text) return pad
  const page = { ...pad.page, text }
  return pad.typing ? { ...pad, page } : step(pad, page, true)
}
/** The player has stopped for a moment, or gone on to something else: what is typed after that is another stretch. */
export const paused = (pad: Pad): Pad => (pad.typing ? { ...pad, typing: false } : pad)
export const cleared = (pad: Pad): Pad => (isBlank(pad.page) ? pad : step(pad, BLANK))
export function undone(pad: Pad): Pad {
  const page = pad.past.at(-1)
  return page ? { page, past: pad.past.slice(0, -1), typing: false } : pad
}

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
/** The same line with only the points it needs, in whole numbers and on the page. */
export function simple(line: Stroke): Stroke {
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
      Math.round(Math.max(0, Math.min(PAGE.w * FINE, x))),
      Math.round(Math.max(0, Math.min(PAGE.h * FINE, y))),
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
