// One pull of the crane, worked out: which crates go to which hook, how they hang, and where each of them is at any moment
// (specs/stalls/w04-loading-dock.md LD-02, LD-03, LD-45). Pure: no drawing, so that a test can count every crate as it goes.
import { clamp, ease, lerp } from '../../shared/pen.js'
import { hooks } from '../logic/index.ts'
import { BACK, FLY, lifting, RETURN } from './beats.js'
import { stand } from './layout.js'
import { bounds, closeUp, deal, farIn, fitIn, KINDS, setOf, setOut, tryIn } from './pieces.js'

/** Pieces set out in a truck, where they are on the screen. */
export const inTruck = (M, truck, n, fit = n < 100 ? M.loose : M.stacked) => {
  const { bed } = M.trucks[truck]
  return setOut(n, fit).map((p) => ({ ...p, x: p.x + bed.x, y: p.y + bed.y }))
}

/**
 * LD-20: the crates of one kind on the first truck, as they come forward to be counted: big enough to be told apart where the
 * truck is small, and never out of its bed. `k`: how far they have come, 0 to 1. Null where the truck has none of that kind.
 */
export function countOut(M, each, kind, k = 1) {
  const { bed } = M.trucks[0],
    all = inTruck(M, 0, each).filter((p) => p.kind === kind)
  if (!all.length) return null
  const b = bounds(all),
    pad = Math.min(5, bed.w * 0.07),
    z = clamp(
      Math.min((bed.w - pad * 2) / b.w, (bed.h - pad * 2) / b.h, EASY[kind] / all[0].u),
      1,
      4,
    ),
    grow = lerp(1, z, k),
    [w, h] = [b.w * grow, b.h * grow],
    // In the middle of where it was, as far as the bed has room.
    along = (from, size, start, room) => {
      const edge = Math.min(pad, (room - size) / 2)
      return clamp(from - size / 2, start + edge, start + room - edge - size)
    },
    x = along(b.x + b.w / 2, w, bed.x, bed.w),
    y = along(b.y + b.h / 2, h, bed.y, bed.h)
  return {
    box: { x: x - pad * 0.8, y: y - pad * 0.8, w: w + pad * 1.6, h: h + pad * 1.6 },
    pieces: all.map((p) => ({
      ...p,
      x: x + (p.x - b.x) * grow,
      y: y + (p.y - b.y) * grow,
      u: p.u * grow,
    })),
  }
}
/** How wide a crate of each kind is when it is easily counted. */
const EASY = { block: 5, stack: 5, row: 9, one: 14 }

/** A piece on its way from one place to another. */
const between = (p, q, k, arc = 0) => ({
  kind: p.kind,
  x: lerp(p.x, q.x, k),
  y: lerp(p.y, q.y, k) - Math.sin(Math.PI * k) * arc,
  u: lerp(p.u, q.u, k),
  a: lerp(p.a, q.a, k),
})
/** `n` crates as they hang over a truck with `on`: x from the middle of the hook, y from the top of the load. */
function hanging(M, n, on) {
  const { bed } = M.trucks[0],
    { stack, row } = setOf(n),
    own = on + n < 100 ? M.loose : (M.stacked ?? M.loose),
    // More than a truck could ever need still hangs in one piece, only smaller.
    fits = own.far
      ? n <= own.n
        ? own
        : farIn({ w: bed.w * 2, h: bed.h * 2 }, n, own.u)
      : stack <= own.stacks.length && row < own.rows.length
        ? own
        : (tryIn(bed, { stack, row }, M.loose.u) ??
          fitIn({ w: bed.w * 2, h: bed.h * 2 }, { stack, row }, M.loose.u)),
    all = fits.far ? closeUp(setOut(n, fits)) : setOut(n, fits),
    b = bounds(all)
  return {
    w: b.w,
    h: b.h,
    pieces: all.map((p) => ({ ...p, x: p.x - b.x - b.w / 2, y: p.y - b.y })),
  }
}

/**
 * `before`: the board as the lever was pulled, with what each truck is to get on its wheels; `after`: the board it leaves. `low`:
 * how far down the hooks still were then, on their way home from the lift before.
 */
export function rig(M, before, after, low = 0) {
  const { load, each, set } = before,
    good = after.lifts.length > before.lifts.length,
    [now, ...waits] = stand(M, before.piles),
    amounts = hooks(load, set, now.n),
    { hooks: from, rest, open } = deal(now.pieces, amounts),
    beat = lifting({ trucks: load.trucks, opens: open > 0, good }),
    hung = amounts.map((n) => hanging(M, n, each)),
    top = M.rest + M.sling
  // Where the piles stand afterwards. A pile that is all gone makes room for the one that waited.
  const next = stand(M, after.piles),
    gone = after.piles.length < before.piles.length,
    [stays, behind] = gone ? [[], next] : [next[0].pieces, next.slice(1)]

  // What each crate on a hook becomes on its truck: the next place of its kind. Ten loose ones become a row.
  const was = setOf(each),
    into = good
      ? M.trucks.map((_, i) => {
          const full = inTruck(M, i, each + set),
            next = Object.fromEntries(KINDS.map((k) => [k, full.filter((p) => p.kind === k)])),
            used = { ...was }
          return {
            full,
            next,
            old: inTruck(M, i, each, each + set < 100 ? M.loose : M.stacked),
            to: hung[i].pieces.map((p) => next[p.kind][used[p.kind]++] ?? null),
          }
        })
      : null
  let drop = 0
  if (into) {
    const i = into[0].to.findIndex(Boolean),
      p = hung[0].pieces[Math.max(0, i)],
      q = into[0].to[i] ?? into[0].full.at(-1)
    // It comes down where the first of it will stand, and never past the end of the bed.
    const { bed } = M.trucks[0]
    drop = Math.max(6, Math.min(q.y - (top + p.y), bed.y + bed.h - top - hung[0].h))
  }

  // LD-42: where a hundred comes to what is on the trucks, that draws in to the hundred's own size first, so that a stack is
  // never seen beside a bigger row. Where it all goes back, so does that.
  const small = each < 100 && each + set >= 100 && M.stacked,
    shrink = (t) =>
      !small
        ? 0
        : ease(clamp(t / (beat.fill(0) + 60), 0, 1)) *
          (good ? 1 : 1 - ease(clamp((t - beat.back) / RETURN, 0, 1)))
  const waiting = (i, t) => {
    const list = inTruck(M, i, each),
      k = shrink(t)
    if (!k) return list
    const tight = inTruck(M, i, each, M.stacked)
    return list.map((p, j) => between(p, tight[j], k))
  }

  /** Before it is taken, a piece of something opened stands a little apart from the others. */
  const apart = (p, t) => {
    if (!p.from) return p
    const k = 1 + 0.16 * ease(clamp(t / (beat.opens || 1), 0, 1))
    return { ...p, x: lerp(p.from.x, p.x, k), y: lerp(p.from.y, p.y, k) }
  }
  /** Where hook `i` is: how far down, and how far it swings. */
  function hookAt(i, t) {
    const { mid } = M.trucks[i],
      n = amounts[i],
      // Its sling opens as the crates come to it.
      full = n > 0 && t >= beat.fill(i) + FLY * 0.55,
      top = M.rest + low * (1 - ease(clamp(t / BACK, 0, 1))),
      swing = (since, by, slow = 420) =>
        t < since ? 0 : by * Math.sin((t - since) / 85) * Math.exp(-(t - since) / slow)
    if (good) {
      const k =
          t < beat.land
            ? clamp((t - beat.down) / (beat.land - beat.down), 0, 1) ** 1.9
            : 1 - ease(clamp((t - beat.free) / (beat.total - beat.free), 0, 1)),
        x = mid + swing(beat.fill(i) + FLY, 2.4)
      return { x: t < beat.land ? x : mid, y: top + drop * k, on: full && t < beat.free }
    }
    // Not enough: the ones that ran short swing the most.
    const lack = n < set,
      dip = t < beat.jerk ? 0 : Math.abs(swing(beat.jerk, lack ? 5 : 9, 260))
    return {
      x:
        mid +
        swing(beat.fill(i) + FLY, 2.4) +
        swing(beat.jerk, lack ? clamp(M.trucks[i].w * 0.14, 5, 16) : 3, 520),
      y: top + dip,
      on: full && t < beat.back,
    }
  }

  /** Every crate at `t`: in a truck, on the platform, or on its way. The last ones are drawn on top. */
  function crates(t) {
    const out = []
    const trucks = M.trucks.map((_, i) => {
      const list = []
      if (!into || t < beat.land) list.push(...waiting(i, t))
      else {
        const { full, old, next, to } = into[i],
          k = ease(clamp((t - beat.land) / (beat.free - beat.land), 0, 1))
        // Ten loose ones turn into a row as they are set down.
        if (k >= 1 || to.some((q) => !q)) list.push(...full)
        else {
          const at = hookAt(i, beat.land),
            seen = {}
          list.push(
            // Stacks move up for a block that comes in front of them.
            ...old.map((p) => {
              const j = (seen[p.kind] = (seen[p.kind] ?? -1) + 1)
              return between(p, next[p.kind][j], k)
            }),
            ...hung[i].pieces.map((p, j) =>
              between({ ...p, x: at.x + p.x, y: at.y + M.sling + p.y }, to[j], k),
            ),
          )
        }
      }
      return list
    })
    // LD-02: what is left slides together in the middle while the hooks go down, a pile of its own.
    const slid = slide(t),
      platform = rest.map((p, i) => {
        const at = apart(p, t)
        if (good) return between(at, stays[i], slid)
        return t < beat.back ? at : apart(p, beat.opens * (1 - (t - beat.back) / RETURN))
      })
    waits.forEach(({ pieces }, w) =>
      pieces.forEach((p, i) =>
        platform.push({
          ...between(p, behind[w].pieces[i], slid),
          dim: 1 - (gone && !w ? slid : 0),
        }),
      ),
    )
    if (!into || t < beat.land)
      from.forEach((list, i) => {
        const at = hookAt(i, t)
        list.forEach((p, j) => {
          const start = beat.fill(i) + Math.min(70, j * 9),
            hang = { ...hung[i].pieces[j] },
            there = { ...hang, x: at.x + hang.x, y: at.y + M.sling + hang.y },
            k = clamp((t - start) / (FLY - 70), 0, 1)
          if (!good && t >= beat.back) {
            const b = ease(clamp((t - beat.back) / RETURN, 0, 1))
            out.push(between(there, p, b, 26))
          } else out.push(k > 0 ? between(apart(p, t), there, ease(k), 30) : apart(p, t))
        })
      })
    return { trucks, platform, air: out }
  }
  const slide = (t) => (good ? ease(clamp((t - beat.down) / (beat.free - beat.down), 0, 1)) : 0)
  /** The sign of each pile at `t`. Each says what it said until the crates are down, and then what is there. */
  function signs(t) {
    const done = good && t >= beat.land,
      k = slide(t),
      all = waits.map(({ n, x }, w) => ({
        n,
        x: lerp(x, behind[w].x, k),
        dim: 1 - (gone && !w ? k : 0),
        live: done && gone && !w,
      }))
    if (!done)
      return [{ n: now.n, x: gone ? now.x : lerp(now.x, next[0].x, k), dim: 0, live: true }, ...all]
    return gone ? all : [{ n: next[0].n, x: lerp(now.x, next[0].x, k), dim: 0, live: true }, ...all]
  }
  return { beat, amounts, hung, hookAt, crates, signs }
}
