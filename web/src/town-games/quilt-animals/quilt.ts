// The quilt's geometry and rules (specs/games/w04-hearthbake.md HG-1301 to HG-1306), with no screen. The cloth is measured so that
// the seven scraps make a square 4 long; 16 is all of them together.

export type Dot = readonly [x: number, y: number]
export type Shape = readonly Dot[]
export type Kind = 'big' | 'middle' | 'small' | 'square' | 'slanted'
/** Where a scrap lies: its middle, how many eighths of a turn it has been turned, and whether it is on its other face. */
export interface Lie {
  readonly x: number
  readonly y: number
  readonly turn: number
  readonly flip: boolean
}

const R2 = Math.SQRT2
/** The scraps, their middles at 0, each lying with its long side level. */
const SHAPES: Readonly<Record<Kind, Shape>> = {
  big: middled([
    [0, 0],
    [4, 0],
    [2, 2],
  ]),
  middle: middled([
    [0, 0],
    [2 * R2, 0],
    [R2, R2],
  ]),
  small: middled([
    [0, 0],
    [2, 0],
    [1, 1],
  ]),
  square: middled([
    [0, 0],
    [R2, 0],
    [R2, R2],
    [0, R2],
  ]),
  slanted: middled([
    [0, 0],
    [2, 0],
    [3, 1],
    [1, 1],
  ]),
}
export const SCRAPS: readonly Kind[] = [
  'big',
  'big',
  'middle',
  'small',
  'small',
  'square',
  'slanted',
]
/** The whole cloth, which is square, so it is the same however the phone is held. */
export const CLOTH = 14
/** Two corners this near each other meet (HG-1302): half the shortest side of the smallest scrap. */
export const NEAR = R2 / 2

function middled(shape: Shape): Shape {
  const n = shape.length
  const [mx, my] = [0, 1].map((k) => shape.reduce((s, p) => s + (p[k as 0 | 1] ?? 0), 0) / n) as [
    number,
    number,
  ]
  return shape.map(([x, y]) => [x - mx, y - my])
}
export function shapeOf(kind: Kind, { x, y, turn, flip }: Lie): Shape {
  const a = (turn * Math.PI) / 4
  const [c, s] = [Math.cos(a), Math.sin(a)]
  const at = SHAPES[kind].map(([u, v]): Dot => {
    const w = flip ? -u : u
    return [x + w * c - v * s, y + w * s + v * c]
  })
  return flip ? at.toReversed() : at
}
export const areaOf = (shape: Shape): number =>
  Math.abs(
    shape.reduce((sum, [x, y], i) => {
      const [u, v] = shape[(i + 1) % shape.length] as Dot
      return sum + x * v - u * y
    }, 0) / 2,
  )
/** The part two shapes share: every scrap bulges outward all round, so cutting along the sides of one is enough. */
export function shared(a: Shape, b: Shape): number {
  let now: Dot[] = [...a]
  for (let i = 0; i < b.length && now.length; i++) {
    const [p, q] = [b[i] as Dot, b[(i + 1) % b.length] as Dot]
    const side = ([x, y]: Dot): number => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])
    const next: Dot[] = []
    now.forEach((m, k) => {
      const n = now[(k + 1) % now.length] as Dot
      const [u, v] = [side(m), side(n)]
      if (u >= 0) next.push(m)
      if (u >= 0 !== v >= 0) {
        const t = u / (u - v)
        next.push([m[0] + (n[0] - m[0]) * t, m[1] + (n[1] - m[1]) * t])
      }
    })
    now = next
  }
  return now.length > 2 ? areaOf(now) : 0
}
export function holds(shape: Shape, [x, y]: Dot): boolean {
  return shape.every(([px, py], i) => {
    const [qx, qy] = shape[(i + 1) % shape.length] as Dot
    return (qx - px) * (y - py) - (qy - py) * (x - px) >= -1e-6
  })
}
/** How far a dot is from a shape: 0 inside it. */
export function gapTo(shape: Shape, dot: Dot): number {
  if (holds(shape, dot)) return 0
  return Math.min(
    ...shape.map((p, i) => {
      const q = shape[(i + 1) % shape.length] as Dot
      const [dx, dy] = [q[0] - p[0], q[1] - p[1]]
      const t = Math.max(
        0,
        Math.min(1, ((dot[0] - p[0]) * dx + (dot[1] - p[1]) * dy) / (dx * dx + dy * dy)),
      )
      return Math.hypot(dot[0] - p[0] - t * dx, dot[1] - p[1] - t * dy)
    }),
  )
}

// ── the patterns ──
export interface Pattern {
  readonly id: string
  readonly name: string
  /** One way to lay it, a lie for each scrap; none for the empty cloth. */
  readonly lies: readonly Lie[]
  readonly eyes: readonly [Dot, Dot]
}

/** The lie of a scrap whose corners are given, in any order. */
export function lieOf(kind: Kind, corners: Shape): Lie {
  const [x, y] = [0, 1].map(
    (k) => corners.reduce((sum, p) => sum + (p[k as 0 | 1] ?? 0), 0) / corners.length,
  ) as [number, number]
  for (const flip of [false, true])
    for (let turn = 0; turn < 8; turn++) {
      const lie = { x, y, turn, flip }
      const at = shapeOf(kind, lie)
      if (corners.every(([u, v]) => at.some(([w, z]) => Math.hypot(u - w, v - z) < 1e-6)))
        return lie
    }
  throw new Error(`no ${kind} has its corners at ${corners.join(' ')}`)
}
type Seven = readonly [Shape, Shape, Shape, Shape, Shape, Shape, Shape]
/** A pattern from the corners of its scraps, drawn wherever was easiest and then put in its place on the cloth. */
function pattern(id: string, name: string, corners: Seven, eyes: readonly [Dot, Dot]): Pattern {
  const all = corners.flat()
  const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])]
  const [dx, dy] = [
    CLOTH / 2 - (Math.min(...xs) + Math.max(...xs)) / 2,
    MIDDLE - (Math.min(...ys) + Math.max(...ys)) / 2,
  ]
  const by = ([x, y]: Dot): Dot => [x + dx, y + dy]
  return {
    id,
    name,
    lies: corners.map((c, i) => lieOf(SCRAPS[i] as Kind, c.map(by))),
    eyes: [by(eyes[0]), by(eyes[1])],
  }
}
/** How far down the cloth the patterns are. */
const MIDDLE = 4.6
const a = R2
export const PATTERNS: readonly Pattern[] = [
  pattern(
    'square',
    'a square',
    [
      [
        [0, 0],
        [4, 0],
        [2, 2],
      ],
      [
        [0, 0],
        [2, 2],
        [0, 4],
      ],
      [
        [4, 2],
        [4, 4],
        [2, 4],
      ],
      [
        [4, 0],
        [4, 2],
        [3, 1],
      ],
      [
        [2, 2],
        [3, 3],
        [1, 3],
      ],
      [
        [3, 1],
        [4, 2],
        [3, 3],
        [2, 2],
      ],
      [
        [0, 4],
        [2, 4],
        [3, 3],
        [1, 3],
      ],
    ],
    [
      [1.2, 1.4],
      [2.8, 1.4],
    ],
  ),
  pattern(
    'cat',
    'a cat',
    [
      [
        [-1, -1],
        [1, 1],
        [-1, 3],
      ],
      [
        [-1, 3],
        [1, 1],
        [3, 3],
      ],
      [
        [-1, 1],
        [-1, 3],
        [-3, 3],
      ],
      [
        [0, -2],
        [1, -1],
        [1, -3],
      ],
      [
        [0, -2],
        [-1, -1],
        [-1, -3],
      ],
      [
        [0, 0],
        [1, -1],
        [0, -2],
        [-1, -1],
      ],
      [
        [3, 3],
        [2, 2],
        [4, 2],
        [5, 3],
      ],
    ],
    [
      [-0.45, -1.3],
      [0.45, -1.3],
    ],
  ),
  pattern(
    'duck',
    'a duck',
    [
      [
        [0, 0],
        [2, -2],
        [4, 0],
      ],
      [
        [2, -2],
        [6, -2],
        [4, 0],
      ],
      [
        [4, -2],
        [6, -2],
        [6, -4],
      ],
      [
        [-1, -3],
        [0, -2],
        [-2, -2],
      ],
      [
        [1, 0],
        [3, 0],
        [2, 1],
      ],
      [
        [0, -2],
        [1, -3],
        [0, -4],
        [-1, -3],
      ],
      [
        [0, 0],
        [0, -2],
        [1, -3],
        [1, -1],
      ],
    ],
    [
      [-0.35, -3.15],
      [0.35, -3.15],
    ],
  ),
  pattern(
    'boat',
    'a boat',
    [
      [
        [a, -4],
        [a, 0],
        [a + 2, -2],
      ],
      [
        [a, 0],
        [a + 4, 0],
        [a + 2, -2],
      ],
      [
        [3 * a, 0],
        [5 * a, 0],
        [4 * a, a],
      ],
      [
        [0, 0],
        [a, 0],
        [a, a],
      ],
      [
        [2 * a, 0],
        [3 * a, a],
        [2 * a, a],
      ],
      [
        [a, 0],
        [2 * a, 0],
        [2 * a, a],
        [a, a],
      ],
      [
        [2 * a, 0],
        [3 * a, 0],
        [4 * a, a],
        [3 * a, a],
      ],
    ],
    [
      [1.6 * a, a / 2],
      [2.6 * a, a / 2],
    ],
  ),
  pattern(
    'house',
    'a house',
    [
      [
        [-a, 0],
        [a, 0],
        [a, -2 * a],
      ],
      [
        [3 * a, 0],
        [a, 0],
        [a, -2 * a],
      ],
      [
        [0, 2 * a],
        [2 * a, 2 * a],
        [a, a],
      ],
      [
        [0, a],
        [a, a],
        [0, 2 * a],
      ],
      [
        [a, 0],
        [2 * a, 0],
        [2 * a, a],
      ],
      [
        [0, 0],
        [a, 0],
        [a, a],
        [0, a],
      ],
      [
        [2 * a, 2 * a],
        [2 * a, a],
        [a, 0],
        [a, a],
      ],
    ],
    [
      [0.55 * a, 0.5 * a],
      [1.45 * a, 0.5 * a],
    ],
  ),
  pattern(
    'fish',
    'a fish',
    [
      [
        [-2, 0],
        [2, 0],
        [0, -2],
      ],
      [
        [-2, 0],
        [2, 0],
        [0, 2],
      ],
      [
        [0, -2],
        [2, 0],
        [2, -2],
      ],
      [
        [2, 0],
        [3, 1],
        [4, 0],
      ],
      [
        [3, 1],
        [4, 0],
        [5, 1],
      ],
      [
        [0, 2],
        [1, 1],
        [2, 2],
        [1, 3],
      ],
      [
        [2, 0],
        [3, -1],
        [5, -1],
        [4, 0],
      ],
    ],
    [
      [-1, -0.35],
      [-0.2, -0.35],
    ],
  ),
]

// ── what is on the cloth ──
export interface Quilt {
  readonly lies: readonly Lie[]
  /** The two buttons. */
  readonly buttons: readonly [Dot, Dot]
  /** Which pattern is in chalk; `PATTERNS.length` is the empty cloth. */
  readonly pattern: number
}
/** Where the scraps lie to begin with, along the bottom of the cloth, and the buttons beside them. */
export const NEW: Quilt = {
  lies: [
    { x: 2.4, y: 12.2, turn: 4, flip: false },
    { x: 11.6, y: 12.2, turn: 4, flip: false },
    { x: 1.7, y: 9.9, turn: 1, flip: false },
    { x: 5.3, y: 11, turn: 0, flip: false },
    { x: 8.8, y: 11, turn: 0, flip: false },
    { x: 12.2, y: 9.7, turn: 1, flip: false },
    { x: 7, y: 12.6, turn: 0, flip: false },
  ],
  buttons: [
    [6, 9.8],
    [8, 9.8],
  ],
  pattern: 0,
}
export const shapesOf = (lies: readonly Lie[]): readonly Shape[] =>
  lies.map((lie, i) => shapeOf(SCRAPS[i] as Kind, lie))

/** The sides of a pattern that have cloth on one hand only: the outline, side by side, in no order. */
export function outline(p: Pattern): readonly (readonly [Dot, Dot])[] {
  const shapes = shapesOf(p.lies)
  const corners = shapes.flat()
  const all = new Map<string, readonly [Dot, Dot]>()
  const key = ([x, y]: Dot): string => `${x.toFixed(3)},${y.toFixed(3)}`
  for (const s of shapes)
    s.forEach((from, i) => {
      const to = s[(i + 1) % s.length] as Dot
      const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
      const long = dx * dx + dy * dy
      // cut at every corner that lies on it
      const cuts = new Map<string, number>([
        [key(from), 0],
        [key(to), 1],
      ])
      for (const c of corners) {
        const t = ((c[0] - from[0]) * dx + (c[1] - from[1]) * dy) / long
        if (t <= 0 || t >= 1) continue
        if (Math.hypot(from[0] + t * dx - c[0], from[1] + t * dy - c[1]) < 1e-3) cuts.set(key(c), t)
      }
      const at = [...cuts.values()].sort((a, b) => a - b)
      at.slice(1).forEach((t, k) => {
        const u = at[k] as number
        const a: Dot = [from[0] + u * dx, from[1] + u * dy]
        const b: Dot = [from[0] + t * dx, from[1] + t * dy]
        const id = [key(a), key(b)].sort().join(' ')
        if (all.has(id)) all.delete(id)
        else all.set(id, [a, b])
      })
    })
  return [...all.values()]
}
/** The outline's corners, for scraps to meet. */
const corners = PATTERNS.map((p) => {
  const seen = new Map<string, Dot>()
  for (const [a, b] of outline(p))
    for (const d of [a, b]) seen.set(`${d[0].toFixed(3)},${d[1].toFixed(3)}`, d)
  return [...seen.values()]
})

/** The outline as one or more loops, each corner once and none in the middle of a side. */
export function loops(p: Pattern): readonly Shape[] {
  const left = [...outline(p)]
  const same = (a: Dot, b: Dot): boolean => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-3
  const all: Shape[] = []
  while (left.length) {
    const [first, second] = left.shift() as readonly [Dot, Dot]
    const loop = [first]
    let at = second
    while (!same(at, first)) {
      loop.push(at)
      const i = left.findIndex(([from]) => same(from, at))
      const next = left.splice(i, 1)[0]
      if (i < 0 || !next) break
      at = next[1]
    }
    all.push(
      loop.filter(([x, y], i) => {
        const [[u, v], [w, z]] = [loop.at(i - 1) as Dot, loop[(i + 1) % loop.length] as Dot]
        return Math.abs((x - u) * (z - y) - (y - v) * (w - x)) > 1e-3
      }),
    )
  }
  return all
}

const inside = (v: number, half: number): number => Math.max(half, Math.min(CLOTH - half, v))
/** The same lie, moved so that all of the scrap is on the cloth. */
export function onCloth(kind: Kind, lie: Lie): Lie {
  const bare = shapeOf(kind, { ...lie, x: 0, y: 0 })
  const wide = Math.max(...bare.map(([x]) => Math.abs(x)))
  const high = Math.max(...bare.map(([, y]) => Math.abs(y)))
  return { ...lie, x: inside(lie.x, wide), y: inside(lie.y, high) }
}
/** A button's place, wholly on the cloth. */
export const buttonAt = ([x, y]: Dot): Dot => [inside(x, 0.4), inside(y, 0.4)]
/** A scrap has gone from one lie to another, and a button on it with it: turned and flipped as it was. */
export function ride([x, y]: Dot, from: Lie, to: Lie): Dot {
  const [a, b] = [(-from.turn * Math.PI) / 4, (to.turn * Math.PI) / 4]
  const [dx, dy] = [x - from.x, y - from.y]
  const side = from.flip === to.flip ? 1 : -1
  const [u, v] = [side * (dx * Math.cos(a) - dy * Math.sin(a)), dx * Math.sin(a) + dy * Math.cos(a)]
  return buttonAt([
    to.x + u * Math.cos(b) - v * Math.sin(b),
    to.y + u * Math.sin(b) + v * Math.cos(b),
  ])
}
/** Puts one scrap down: if a corner is near another scrap's or the outline's, they meet exactly (HG-1302). It stays on the cloth. */
export function put(q: Quilt, scrap: number, lie: Lie): Quilt {
  const kind = SCRAPS[scrap] as Kind
  const at = onCloth(kind, lie)
  const mine = shapeOf(kind, at)
  const on = (v: number): boolean => v > -1e-6 && v < CLOTH + 1e-6
  // The outline's own corners pull a little harder: they are never out of place, as another scrap may be.
  const goals: readonly (readonly [Dot, number])[] = [
    ...(corners[q.pattern] ?? []).map((d) => [d, 0.5] as const),
    ...shapesOf(q.lies).flatMap((s, i) => (i === scrap ? [] : s.map((d) => [d, 1] as const))),
  ]
  let [best, by]: [number, Dot] = [Infinity, [0, 0]]
  for (const [x, y] of mine)
    for (const [[u, v], pull] of goals) {
      const d = Math.hypot(u - x, v - y)
      if (d >= NEAR || d * pull >= best) continue
      if (!mine.every(([w, z]) => on(w + u - x) && on(z + v - y))) continue // it would hang over the edge
      ;[best, by] = [d * pull, [u - x, v - y]]
    }
  const lies = q.lies.map((l, i) => (i === scrap ? { ...at, x: at.x + by[0], y: at.y + by[1] } : l))
  return { ...q, lies }
}

const ROOM = 0.02 // of 16: what adding up so many sides may be out by
/** HG-1304: every scrap inside the outline and none over another, laid whichever way. */
export function finished(q: Quilt): boolean {
  const p = PATTERNS[q.pattern]
  if (!p) return false
  const mine = shapesOf(q.lies)
  const its = shapesOf(p.lies)
  const within = mine.reduce((sum, a) => sum + its.reduce((s, b) => s + shared(a, b), 0), 0)
  if (within < 16 - ROOM) return false
  return mine.every((a, i) => mine.slice(i + 1).every((b) => shared(a, b) < ROOM / 4))
}
/** The scrap under a dot, the one laid last on top, or the nearest one within reach. */
export function scrapAt(q: Quilt, order: readonly number[], dot: Dot, reach = 0): number | null {
  const shapes = shapesOf(q.lies)
  let [best, least]: [number | null, number] = [null, reach + 1e-9]
  for (const i of order.toReversed()) {
    const d = gapTo(shapes[i] as Shape, dot)
    if (d === 0) return i
    if (d < least) [best, least] = [i, d]
  }
  return best
}
/** HG-1305: with both buttons on scraps, whatever has been made has eyes. */
export const hasEyes = (q: Quilt): boolean =>
  q.buttons.every((b) => shapesOf(q.lies).some((s) => holds(s, b)))

const short = (v: number): number => Math.round(v * 1e4) / 1e4
export const write = (q: Quilt): string =>
  JSON.stringify({
    v: 1,
    pattern: q.pattern,
    lies: q.lies.map((l) => [short(l.x), short(l.y), l.turn, l.flip ? 1 : 0]),
    buttons: q.buttons.map((b) => b.map(short)),
  })
export function read(text: string): Quilt | null {
  try {
    const o = JSON.parse(text) as Record<string, unknown> | null
    const on = (x: unknown): x is number => typeof x === 'number' && x >= 0 && x <= CLOTH
    const whole = (x: unknown, most: number): x is number =>
      Number.isInteger(x) && (x as number) >= 0 && (x as number) <= most
    if (o?.v !== 1 || !whole(o.pattern, PATTERNS.length)) return null
    if (!Array.isArray(o.lies) || !Array.isArray(o.buttons)) return null
    if (o.lies.length !== SCRAPS.length || o.buttons.length !== 2) return null
    const lies = (o.lies as unknown[]).map((l): Lie | null => {
      if (!Array.isArray(l) || l.length !== 4) return null
      const [x, y, turn, flip] = l as unknown[]
      return on(x) && on(y) && whole(turn, 7) && whole(flip, 1)
        ? { x, y, turn, flip: flip === 1 }
        : null
    })
    const buttons = (o.buttons as unknown[]).map((b): Dot | null => {
      if (!Array.isArray(b) || b.length !== 2) return null
      const [x, y] = b as unknown[]
      return on(x) && on(y) ? [x, y] : null
    })
    if (lies.includes(null) || buttons.includes(null)) return null
    return {
      lies: lies as Lie[],
      buttons: buttons as unknown as [Dot, Dot],
      pattern: o.pattern,
    }
  } catch {
    return null
  }
}
