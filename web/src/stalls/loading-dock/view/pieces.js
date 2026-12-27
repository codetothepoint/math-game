// Crates as they are seen from above: blocks of a thousand, stacks of a hundred, rows of ten and single ones
// (specs/stalls/w04-loading-dock.md LD-01, LD-42), how they are set out in a box, and which of them go where when the crane lifts. Pure, so that a test can count them.

/** How many crates a piece is. */
export const WORTH = { block: 1000, stack: 100, row: 10, one: 1 }
/** The largest first, as the wheels have them. */
export const KINDS = ['block', 'stack', 'row', 'one']
/** How far right and up a block's side and top go, for each stack behind the first, in crates (PT-05). */
export const BEHIND = [0.34, 0.3]
export const worth = (pieces) => pieces.reduce((sum, p) => sum + WORTH[p.kind], 0)
/** How many of each it takes. */
export const setOf = (n) => ({
  block: Math.floor(n / 1000),
  stack: Math.floor(n / 100) % 10,
  row: Math.floor(n / 10) % 10,
  one: n % 10,
})
/** The most of each there can be on the way from `n` crates down to none, or from none up to `n`. */
export const roomFor = (n) => ({
  stack: Math.min(9, Math.floor(n / 100)),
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

/* ───────── a boat of a thousand crates or more (LD-42) ───────── */
/** How big a block is, in crates: ten stacks one behind another, with its side and its top showing. */
export const BLOCK = { w: 10 + 10 * BEHIND[0], h: 10 + 10 * BEHIND[1] }
/** A single crate is never drawn smaller than this where there is any room for it: it can be seen, and counted. */
const SEEN = 3.5
const gapAway = (v) => 1.4 + v * 0.55
/** How high `flow` below comes out, worked out without the places. Infinity where not even one goes in a line. */
function deepOf(blocks, stacks, w, v) {
  const gap = gapAway(v),
    [bw, sw] = [BLOCK.w * v + gap, 10 * v + gap],
    [perBlock, perStack] = [bw, sw].map((one) => Math.floor((w + gap + 1e-6) / one))
  if ((blocks && perBlock < 1) || (stacks && perStack < 1)) return Infinity
  const lines = Math.ceil(blocks / perBlock) || 0,
    // The last blocks leave room for some of the stacks in their line.
    used = blocks - (lines - 1) * perBlock,
    beside = lines ? Math.floor((w + gap - used * bw + 1e-6) / sw) : 0,
    more = Math.ceil(Math.max(0, stacks - beside) / perStack)
  return lines * (BLOCK.h * v + gap) + more * (10 * v + gap) - gap
}
/** Blocks and stacks in lines, like words, in a box `w` wide. `v`: how wide one crate of them is. */
function flow(blocks, stacks, w, v) {
  const gap = gapAway(v),
    out = []
  let x = 0,
    y = 0,
    deep = 0
  for (let i = 0; i < blocks + stacks; i++) {
    const { w: bw, h: bh } = i < blocks ? BLOCK : { w: 10, h: 10 }
    if (x && x + bw * v > w + 1e-6) {
      x = 0
      y += deep + gap
      deep = 0
    }
    out.push({ x: x + (bw * v) / 2, y: y + (bh * v) / 2 })
    x += bw * v + gap
    deep = Math.max(deep, bh * v)
  }
  return {
    out,
    h: y + deep,
    w: Math.max(0, ...out.map((p, i) => p.x + ((i < blocks ? BLOCK.w : 10) * v) / 2)),
  }
}
/** Everything a truck or the platform can have on the way from `n` crates down to none: blocks and stacks. */
function mixes(n) {
  const { block, stack } = setOf(n)
  return Array.from({ length: block + 1 }, (_, b) => [b, b < block ? 9 : stack])
}
/** How small the blocks and the stacks, and the others, may get. */
const TINY = 0.3
/**
 * How the crates of such a boat are set out in a box, with room for all there can be on the way from `n` down to none, or up to
 * it. Where that is too much for one size, the blocks and the stacks are seen from further away than the rows and the single
 * crates: `v` is how wide a crate of theirs is, and `u` how wide one of the others. Never null: in a box too small for them all
 * they stick out.
 */
export function farIn({ w, h }, n, most) {
  const sets = mixes(n),
    fits = (W, H, v) => sets.every(([b, s]) => deepOf(b, s, W, v) <= H + 0.01)
  let best = null
  for (const up of [false, true])
    for (const folds of [1, 2, 3])
      for (const beside of [true, false])
        for (let u = Math.floor(most * 4) / 4; u >= 1; u -= u > 6 ? 0.5 : 0.25) {
          const g = Math.max(0.7, u * 0.18),
            lines = Math.ceil(10 / folds),
            long = folds * 10 * u + (folds - 1) * (g + 2),
            across = lines * (u + g) - g,
            [nw, nh] = up ? [across, long] : [long, across],
            clear = 2 + u * 0.6,
            [W, H] = beside ? [w - nw - clear, h] : [w, h - nh - clear]
          if (nw > w || nh > h || !fits(W, H, TINY)) continue
          let v = u
          if (!fits(W, H, u)) {
            let over = u
            v = TINY
            for (let i = 0; i < 9; i++) {
              const mid = (v + over) / 2
              if (fits(W, H, mid)) v = mid
              else over = mid
            }
          }
          // First a single crate that can be counted, and then blocks and stacks as big as goes. Rows lie as they do over the
          // wheels where they can.
          const score =
            Math.min(1, u / SEEN) ** 5 *
            Math.min(1, v / 1.2) ** 2 *
            u ** 0.12 *
            v *
            (up ? 0.92 : 1) *
            0.95 ** folds
          if (!best || score > best.score)
            best = { n, u, v, g, up, lines, beside, W: beside ? W : w, clear, score }
        }
  return farFit(
    best ?? { n, u: 1, v: TINY, g: 0.7, up: false, lines: 10, beside: true, W: w, clear: 2 },
  )
}
/** The places for the rows and the single crates: past the most room the blocks and the stacks take. */
function farFit(fit) {
  const { n, u, v, g, up, lines, beside, W, clear } = fit,
    all = mixes(n).map(([b, s]) => flow(b, s, W, v)),
    x0 = beside ? Math.max(...all.map((q) => q.w)) + clear : 0,
    y0 = beside ? 0 : Math.max(...all.map((q) => q.h)) + clear,
    rows = Array.from({ length: 10 }, (_, i) => {
      const a = Math.floor(i / lines) * (10 * u + g + 2) + 5 * u,
        b = (i % lines) * (u + g) + u / 2
      return up ? { x: x0 + b, y: y0 + a } : { x: x0 + a, y: y0 + b }
    })
  return { ...fit, far: true, rows }
}

/** `n` crates set out: each piece's middle in the box, how wide one of its crates is, and how far it is turned. */
export function setOut(n, fit) {
  const set = setOf(n),
    turn = fit.up ? Math.PI / 2 : 0,
    out = []
  if (fit.far)
    flow(set.block, set.stack, fit.W, fit.v).out.forEach((p, i) =>
      out.push({ kind: i < set.block ? 'block' : 'stack', ...p, u: fit.v, a: 0 }),
    )
  else
    for (let i = 0; i < set.stack; i++)
      out.push({ kind: 'stack', ...fit.stacks[i], u: fit.u, a: 0 })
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
    if (p.kind === 'block') return [(p.u * BLOCK.w) / 2, (p.u * BLOCK.h) / 2]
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
  const big = (p) => p.kind === 'stack' || p.kind === 'block',
    stacks = pieces.filter(big),
    rest = pieces.filter((p) => !big(p))
  if (!stacks.length || !rest.length) return pieces
  const a = bounds(stacks),
    b = bounds(rest),
    room = gapOf(stacks[0].u) * 3 + 1,
    dx = Math.max(0, b.x - (a.x + a.w) - room),
    dy = dx || b.x >= a.x + a.w ? 0 : Math.max(0, b.y - (a.y + a.h) - room)
  return pieces.map((p) => (big(p) ? p : { ...p, x: p.x - dx, y: p.y - dy }))
}

/** LD-02: a block opened into its ten stacks, a stack into its ten rows, or a row into its ten crates, each where it was. */
function opened(p) {
  if (p.kind === 'block') {
    // The one at the back is the first, and the front one the first to go.
    const [dx, dy] = BEHIND.map((v) => v * p.u)
    return Array.from({ length: 10 }, (_, i) => ({
      kind: 'stack',
      x: p.x + (4.5 - i) * dx,
      y: p.y - (4.5 - i) * dy,
      u: p.u,
      a: 0,
      from: { x: p.x, y: p.y },
    }))
  }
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
 * opened, and where there aren't enough rows a stack is, and then a block. `rest` is what stays, `open` how many were opened.
 */
export function deal(pieces, amounts) {
  const of = (kind) => pieces.filter((p) => p.kind === kind),
    have = { block: of('block'), stack: of('stack'), row: of('row'), one: of('one') },
    sets = amounts.map(setOf),
    need = (kind) => sets.reduce((sum, s) => sum + s[kind], 0)
  let open = 0
  const openOne = (kind, into) => {
    if (kind === 'row' && !have.row.length) openOne('stack', 'row')
    if (kind === 'stack' && !have.stack.length) openOne('block', 'stack')
    const p = have[kind].pop()
    if (!p) throw new Error('more than there is')
    have[into].push(...opened(p))
    open++
  }
  while (have.one.length < need('one')) openOne('row', 'one')
  while (have.row.length < need('row')) openOne('stack', 'row')
  while (have.stack.length < need('stack')) openOne('block', 'stack')
  const hooks = sets.map((s) =>
    KINDS.flatMap((kind) => Array.from({ length: s[kind] }, () => have[kind].pop())),
  )
  return { hooks, rest: KINDS.flatMap((kind) => have[kind]), open }
}
