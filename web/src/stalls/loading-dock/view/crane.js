// One pull of the crane, worked out: which crates go to which hook, how they hang, and where each of them is at any moment
// (specs/stalls/w04-loading-dock.md LD-02, LD-03). Pure: no drawing, so that a test can count every crate as it goes.
import { clamp, ease, lerp } from '../../shared/pen.js'
import { hooks } from '../logic/index.ts'
import { BACK, FLY, lifting, RETURN } from './beats.js'
import { bounds, deal, fitIn, setOf, setOut, tryIn } from './pieces.js'

const KINDS = ['stack', 'row', 'one']
/** Pieces set out in a box, where they are on the screen. */
export const placed = (n, fit, box) =>
  setOut(n, fit).map((p) => ({ ...p, x: p.x + box.x, y: p.y + box.y }))
/** They stand beside their sign, between Mary and the coal. */
export function onPlatform(M, n) {
  const { pile } = M,
    fit = n < 100 ? pile.loose : pile.stacked,
    { h } = bounds(setOut(n, fit))
  return placed(n, fit, {
    x: M.heap,
    y: pile.y + (pile.h - h) * (M.small ? 1 : 0.7),
  })
}
export const inTruck = (M, truck, n, fit = n < 100 ? M.loose : M.stacked) =>
  placed(n, fit, M.trucks[truck].bed)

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
    fits =
      stack <= own.stacks.length && row < own.rows.length
        ? own
        : (tryIn(bed, { stack, row }, M.loose.u) ??
          fitIn({ w: bed.w * 2, h: bed.h * 2 }, { stack, row }, M.loose.u)),
    all = setOut(n, fits),
    b = bounds(all)
  return {
    w: b.w,
    h: b.h,
    pieces: all.map((p) => ({ ...p, x: p.x - b.x - b.w / 2, y: p.y - b.y })),
  }
}

/**
 * `before`: the board as the lever was pulled; `lift`: what came of it. `low`: how far down the hooks still were then, on their
 * way home from the lift before.
 */
export function rig(M, { load, each, left }, lift, low = 0) {
  const amounts = hooks(load, lift.each, left),
    { hooks: from, rest, open } = deal(onPlatform(M, left), amounts),
    beat = lifting({ trucks: load.trucks, opens: open > 0, through: lift.through }),
    hung = amounts.map((n) => hanging(M, n, each)),
    stays = lift.through ? onPlatform(M, lift.left) : rest,
    top = M.rest + M.sling

  // What each crate on a hook becomes on its truck: the next place of its kind. Ten loose ones become a row.
  const was = setOf(each),
    into = lift.through
      ? M.trucks.map((_, i) => {
          const full = inTruck(M, i, each + lift.each),
            next = Object.fromEntries(KINDS.map((k) => [k, full.filter((p) => p.kind === k)])),
            used = { ...was }
          return {
            full,
            old: inTruck(M, i, each, each + lift.each < 100 ? M.loose : M.stacked),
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
  const small = each < 100 && each + lift.each >= 100 && M.stacked,
    shrink = (t) =>
      !small
        ? 0
        : ease(clamp(t / (beat.fill(0) + 60), 0, 1)) *
          (lift.through ? 1 : 1 - ease(clamp((t - beat.back) / RETURN, 0, 1)))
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
    if (lift.through) {
      const k =
          t < beat.land
            ? clamp((t - beat.down) / (beat.land - beat.down), 0, 1) ** 1.9
            : 1 - ease(clamp((t - beat.free) / (beat.total - beat.free), 0, 1)),
        x = mid + swing(beat.fill(i) + FLY, 2.4)
      return { x: t < beat.land ? x : mid, y: top + drop * k, on: full && t < beat.free }
    }
    // Not enough: the ones that ran short swing the most.
    const lack = n < lift.each,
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
        const { full, old, to } = into[i],
          k = ease(clamp((t - beat.land) / (beat.free - beat.land), 0, 1))
        // Ten loose ones turn into a row as they are set down.
        if (k >= 1 || to.some((q) => !q)) list.push(...full)
        else {
          const at = hookAt(i, beat.land)
          list.push(
            ...old,
            ...hung[i].pieces.map((p, j) =>
              between({ ...p, x: at.x + p.x, y: at.y + M.sling + p.y }, to[j], k),
            ),
          )
        }
      }
      return list
    })
    const tidy = lift.through ? ease(clamp((t - beat.opens) / (beat.full - beat.opens), 0, 1)) : 0
    const platform = rest.map((p, i) => {
      const at = apart(p, t)
      if (lift.through) return between(at, stays[i], tidy)
      return t < beat.back ? at : apart(p, beat.opens * (1 - (t - beat.back) / RETURN))
    })
    if (!into || t < beat.land)
      from.forEach((list, i) => {
        const at = hookAt(i, t)
        list.forEach((p, j) => {
          const start = beat.fill(i) + Math.min(70, j * 9),
            hang = { ...hung[i].pieces[j] },
            there = { ...hang, x: at.x + hang.x, y: at.y + M.sling + hang.y },
            k = clamp((t - start) / (FLY - 70), 0, 1)
          if (!lift.through && t >= beat.back) {
            const b = ease(clamp((t - beat.back) / RETURN, 0, 1))
            out.push(between(there, p, b, 26))
          } else out.push(k > 0 ? between(apart(p, t), there, ease(k), 30) : apart(p, t))
        })
      })
    return { trucks, platform, air: out }
  }
  return { beat, amounts, hung, hookAt, crates }
}
