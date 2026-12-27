// Crates as they are seen from above: stacks of a hundred, rows of ten and single ones (specs/stalls/w04-loading-dock.md LD-01,
// LD-42), how they are set out in a box, and which of them go where when the crane lifts. Pure, so that a test can count them.

/** How many crates a piece is. */
export const WORTH = { stack: 100, row: 10, one: 1 }
export const worth = (pieces) => pieces.reduce((sum, p) => sum + WORTH[p.kind], 0)
/** How many of each it takes. */
export const setOf = (n) => ({
  stack: Math.floor(n / 100),
  row: Math.floor(n / 10) % 10,
  one: n % 10,
})
/** The most of each there can be on the way from `n` crates down to none, or from none up to `n`. */
export const roomFor = (n) => ({
  stack: Math.floor(n / 100),
  row: n >= 100 ? 9 : Math.floor(n / 10),
})

const gapOf = (u) => Math.max(1.2, u * 0.2)

/**
 * The places for crates `u` wide in a box `w` by `h`, or null where `room` doesn't fit. `must`: they are laid out all the same,
 * and run past the end of the box. A stack is ten rows, side by side, so it is as wide as a row is long.
 */
function slotsFor({ w, h }, room, u, { beside, up, must = false }) {
  const g = gapOf(u),
    apart = g * 2 + 1, // stacks stand clear of each other
    side = 10 * u,
    stacks = [],
    rows = []
  let x0 = 0,
    y0 = 0
  if (room.stack) {
    const per = Math.max(must ? 1 : 0, Math.floor(((beside ? h : w) + apart) / (side + apart)))
    if (!per) return null
    for (let i = 0; i < room.stack; i++) {
      const a = (i % per) * (side + apart) + side / 2,
        b = Math.floor(i / per) * (side + apart) + side / 2
      stacks.push(beside ? { x: b, y: a } : { x: a, y: b })
    }
    const deep = Math.ceil(room.stack / per) * (side + apart) + g
    if (beside) x0 = deep
    else y0 = deep
  }
  const long = 10 * u,
    space = g + 2,
    [along, across] = up ? [h - y0, w - x0] : [w - x0, h - y0],
    ends = Math.floor((along + space) / (long + space)),
    lines = Math.max(must ? 1 : 0, Math.floor((across + g) / (u + g)))
  if (!must && (ends < 1 || ends * lines < room.row + 1 || along < 0 || across < 0)) return null
  // Rows lying across go down the box, then start again beside; rows standing up go across it, then start again below.
  for (let i = 0; i <= room.row; i++) {
    const a = Math.floor(i / lines) * (long + space) + long / 2,
      b = (i % lines) * (u + g) + u / 2
    rows.push(up ? { x: x0 + b, y: y0 + a } : { x: x0 + a, y: y0 + b })
  }
  return { u, up, stacks, rows, folds: Math.ceil((room.row + 1) / lines) }
}

/** The least a crate is ever drawn. */
const LEAST = 1
/**
 * How crates are set out in a box: as big as goes, up to `most` wide, with room for all of `room`. `ways`: whether rows may lie
 * across the box, stand up in it, or either. Null where they don't fit at any size.
 */
export function tryIn(box, room, most, ways = [false, true]) {
  let best = null
  for (const up of ways)
    for (const beside of room.stack ? [true, false] : [true])
      for (let u = most; u >= LEAST; u -= 0.25) {
        const found = slotsFor(box, room, u, { beside, up })
        if (!found) continue
        // Rows lie as they do over the wheels where they can, and one line of them is read more easily than two.
        const score = u * (up ? 0.85 : 1) * (room.stack ? 1 : 0.88 ** found.folds)
        if (!best || score > best.score) best = { ...found, score }
        break
      }
  return best
}
/** The same, but never null: in a box too small for them all they are as small as they get, and stick out. */
export const fitIn = (box, room, most, ways) =>
  tryIn(box, room, most, ways) ??
  slotsFor(box, room, LEAST, { beside: true, up: ways?.[0] ?? false, must: true })

/** `n` crates set out: each piece's middle in the box, how wide one of its crates is, and how far it is turned. */
export function setOut(n, fit) {
  const set = setOf(n),
    turn = fit.up ? Math.PI / 2 : 0,
    out = []
  for (let i = 0; i < set.stack; i++) out.push({ kind: 'stack', ...fit.stacks[i], u: fit.u, a: 0 })
  for (let i = 0; i < set.row; i++) out.push({ kind: 'row', ...fit.rows[i], u: fit.u, a: turn })
  const last = fit.rows[set.row]
  for (let i = 0; i < set.one; i++) {
    const along = (i * 1.1 - 4.5) * fit.u
    out.push({
      kind: 'one',
      x: last.x + (fit.up ? 0 : along),
      y: last.y + (fit.up ? along : 0),
      u: fit.u,
      a: 0,
    })
  }
  return out
}
/** A box round some pieces. */
export function bounds(pieces) {
  const half = (p) => {
    const long = p.kind === 'one' ? p.u / 2 : p.u * 5,
      thin = p.kind === 'stack' ? p.u * 5 : p.u / 2
    return p.a ? [thin, long] : [long, thin]
  }
  if (!pieces.length) return { x: 0, y: 0, w: 0, h: 0 }
  const x0 = Math.min(...pieces.map((p) => p.x - half(p)[0])),
    x1 = Math.max(...pieces.map((p) => p.x + half(p)[0])),
    y0 = Math.min(...pieces.map((p) => p.y - half(p)[1])),
    y1 = Math.max(...pieces.map((p) => p.y + half(p)[1]))
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

/**
 * LD-02: a tidy pile. There is room beside the stacks, or under them, for as many as the round began with. Where fewer are left
 * the rows and the single ones come up close to them.
 */
export function closeUp(pieces) {
  const stacks = pieces.filter((p) => p.kind === 'stack'),
    rest = pieces.filter((p) => p.kind !== 'stack')
  if (!stacks.length || !rest.length) return pieces
  const a = bounds(stacks),
    b = bounds(rest),
    room = gapOf(stacks[0].u) * 3 + 1,
    dx = Math.max(0, b.x - (a.x + a.w) - room),
    dy = dx || b.x >= a.x + a.w ? 0 : Math.max(0, b.y - (a.y + a.h) - room)
  return pieces.map((p) => (p.kind === 'stack' ? p : { ...p, x: p.x - dx, y: p.y - dy }))
}

/** LD-02: a stack opened into its ten rows, or a row into its ten crates, each where it was. */
function opened(p) {
  const kind = p.kind === 'stack' ? 'row' : 'one'
  return Array.from({ length: 10 }, (_, i) => {
    const off = (i - 4.5) * p.u
    return {
      kind,
      x: p.x + (kind === 'one' ? off : 0),
      y: p.y + (kind === 'one' ? 0 : off),
      u: p.u,
      a: 0,
      from: { x: p.x, y: p.y },
    }
  })
}

/**
 * The pieces on the platform that go to each hook, for `amounts` crates each. Where there aren't enough loose ones a row is
 * opened, and where there aren't enough rows a stack is. `rest` is what stays, `open` how many were opened.
 */
export function deal(pieces, amounts) {
  const of = (kind) => pieces.filter((p) => p.kind === kind),
    have = { stack: of('stack'), row: of('row'), one: of('one') },
    sets = amounts.map(setOf),
    need = (kind) => sets.reduce((sum, s) => sum + s[kind], 0)
  let open = 0
  const openOne = (kind, into) => {
    if (kind === 'row' && !have.row.length) openOne('stack', 'row')
    const p = have[kind].pop()
    if (!p) throw new Error('more than there is')
    have[into].push(...opened(p))
    open++
  }
  while (have.one.length < need('one')) openOne('row', 'one')
  while (have.row.length < need('row')) openOne('stack', 'row')
  const hooks = sets.map((s) =>
    ['stack', 'row', 'one'].flatMap((kind) =>
      Array.from({ length: s[kind] }, () => have[kind].pop()),
    ),
  )
  return { hooks, rest: [...have.stack, ...have.row, ...have.one], open }
}
