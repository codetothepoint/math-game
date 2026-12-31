// A result on the stage (specs/stalls/w04-festival-planner.md §3): the curtain goes up, every act stands there as wide as it is long and
// plays its moment, and then the clock says how it came out.
import { box, path } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import { word } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import type { Sprites } from '../town-hall-errands/sprites.ts'
import { scaleOf } from './along.ts'
import { betweenArt } from './boards.ts'
import { picture, SIZE } from './pictures.ts'
import type { BoardAt, Plan } from './plan.ts'
import { tick } from './sum.ts'
import { beat, part, smooth, type Script } from './timing.ts'
import { nameRows, strongOf, tintOf } from './ticket.ts'
import { cricket, donkey } from './troupe.ts'

const n = (v: number): string => String(Math.round(v * 10) / 10)

/** How an act's minutes are written over it, in one row or two, and how high the strip they are on is. */
function head(label: string, w: number, dp: number) {
  let size = 15 * dp
  while (size > 14 * dp + 0.01 && widthOf(label, size, 700) > w - 5 * dp) size -= 0.5 * dp
  const rows = nameRows(label, w - 4 * dp, size)
  return { size, rows, high: STRIP * dp + (rows.length - 1) * size }
}
const STRIP = 19
/** What is behind an act: its own scenery, as wide as it takes. */
function flat(r: Rect, i: number | null, label: string, lit: number, dp: number): string {
  const [tint, strong] = [tintOf(i), strongOf(i)]
  const { size, rows, high } = head(label, r.w, dp)
  return (
    box(r.x, r.y, r.w, r.h, 5 * dp, { fill: tint, ink: '#4a2318', w: 2.6 * dp }) +
    path(
      `M${n(r.x + 1.4 * dp)} ${n(r.y + high)}V${n(r.y + 5 * dp)}q0 ${n(-3.6 * dp)} ${n(3.6 * dp)} ${n(-3.6 * dp)}H${n(r.x + r.w - 5 * dp)}q${n(3.6 * dp)} 0 ${n(3.6 * dp)} ${n(3.6 * dp)}V${n(r.y + high)}Z`,
      { fill: strong, w: 0 },
    ) +
    rows
      .map((t, k) =>
        word(r.x + r.w / 2, r.y + (STRIP * dp) / 2 + k * size + size * 0.37, size, t, '#fff'),
      )
      .join('') +
    (lit < 1
      ? box(r.x + 1.3 * dp, r.y + 1.3 * dp, r.w - 2.6 * dp, r.h - 2.6 * dp, 4 * dp, {
          fill: `rgba(44,32,72,${((1 - lit) * 0.5).toFixed(2)})`,
          w: 0,
        })
      : '')
  )
}
export interface Layers {
  readonly back: Sprites
  readonly mid: Sprites
  readonly front: Sprites
}
export function stageShow(
  s: Script,
  p: Plan,
  boards: readonly BoardAt[],
  t: number,
  to: Layers,
): void {
  const { dp } = p
  const open = part(t, s.curtain)
  const over = t >= s.why.at + s.why.for
  boards.forEach((at, b) => {
    const sc = scaleOf(s, at, b, dp)
    const { in: r } = at
    const e = s.ends[b]
    const played = e ? t >= e.at : false
    const floor = r.y + r.h + 1 * dp
    for (const q of s.turns.filter((c) => c.b === b)) {
      const f = q.i === null ? p.pin : p.faces[q.i]
      if (!f) continue
      const id = `${String(b)}:${String(q.i ?? 'pin')}`
      const wall: Rect = { x: sc.x + q.from * sc.z, y: r.y, w: q.n * sc.z, h: r.h }
      const go =
        t >= q.at && t < q.at + q.for ? Math.min(1, (t - q.at) * 8, (q.at + q.for - t) * 6) : 0
      const lit = Math.max(part(t, { at: q.at - 0.1, for: 0.2 }), 0)
      if (open > 0)
        to.back.put(
          `flat${id}`,
          0,
          0,
          flat(wall, q.i, `${String(q.n)} min`, Math.round(lit * 8) / 8, dp),
          1,
          0,
          Math.min(1, open * 1.6),
        )
      const k = Math.max(
        0.3 * dp,
        Math.min((wall.w * 1.12) / SIZE.w, (r.h - 23 * dp) / (SIZE.h + 6)),
      )
      const mood = !played ? undefined : e?.end === 'just' ? 'glad' : q.last ? 'sad' : undefined
      if (open > 0.2)
        to.mid.put(
          `act${id}`,
          wall.x + wall.w / 2,
          floor - 2 * dp,
          picture(f.who, { t: go > 0 ? beat(t - q.at) : 0, go: Math.round(go * 6) / 6, mood }),
          k,
          0,
          Math.min(1, (open - 0.2) * 3),
        )
      if (go > 0) {
        const c = wall.x + wall.w / 2
        to.back.put(
          `light${id}`,
          0,
          0,
          path(
            `M${n(c - 9 * dp)} ${n(r.y + 19 * dp)}H${n(c + 9 * dp)}L${n(wall.x + wall.w - 3 * dp)} ${n(floor)}H${n(wall.x + 3 * dp)}Z`,
            { fill: 'rgba(255,248,196,.6)', w: 0 },
          ),
          1,
          0,
          go,
        )
      }
    }
    const [cap, sum] = [s.j.boards[b]?.cap ?? 0, s.v.sums[b] ?? 0]
    const k = e ? part(t, e) : 0
    if (sum < cap && open > 0) {
      const w = (cap - sum) * sc.z
      const x = sc.x + sum * sc.z
      to.back.put(
        `gap${String(b)}`,
        0,
        0,
        box(x + 1.5 * dp, r.y + 1.5 * dp, w - 3 * dp, r.h - 3 * dp, 6 * dp, {
          fill: 'rgba(54,40,84,.55)',
          ink: '#ffd9cf',
          w: 2.8 * dp,
          more: `stroke-dasharray="${n(8 * dp)} ${n(7 * dp)}"`,
        }),
        1,
        0,
        open,
      )
      if (k > 0) {
        // It hops in, looks about, and plays to nobody.
        const u = Math.min(1, k * 2.6)
        const size = Math.max(0.5 * dp, Math.min(1.5 * dp, (w * 0.86) / 58))
        const hops = Math.abs(Math.sin(u * Math.PI * 2))
        to.front.put(
          `cricket${String(b)}`,
          x + w * (1.25 - 0.72 * u) + 2 * dp,
          floor - 3 * dp - hops * 26 * dp * (u < 1 ? 1 : 0),
          cricket(over ? 0 : beat(t), u < 1 || over ? 0 : 1),
          size,
          0,
          1,
        )
      }
    }
    if (sum > cap && k > 0) {
      const x = sc.end
      const end = sc.x + sum * sc.z
      // Under the strips with the minutes, and so under the sign too: a pole or a line on a number would hide it.
      const y =
        r.y +
        Math.max(
          ...s.turns
            .filter((q) => q.b === b && q.from + q.n > cap)
            .map((q) => head(`${String(q.n)} min`, q.n * sc.z, dp).high),
        )
      const h = r.y + r.h - y
      let hatch = ''
      const gap = 11 * dp
      for (let u = x - h; u < end; u += gap) {
        const [a, c] = [Math.max(x, u), Math.min(end, u + h)]
        if (c > a) hatch += `M${n(a)} ${n(y + h - (a - u))}L${n(c)} ${n(y + h - (c - u))}`
      }
      const seen = Math.min(1, k * 4)
      to.mid.put(
        `over${String(b)}`,
        0,
        0,
        box(x, y, end - x, h, 4 * dp, { fill: 'rgba(214,52,32,.3)', w: 0 }) +
          path(hatch, { ink: 'rgba(190,36,18,.55)', w: 2.6 * dp }) +
          path(`M${n(x)} ${n(y + 4 * dp)}V${n(floor)}`, { ink: '#fff', w: 7 * dp }) +
          path(`M${n(x)} ${n(y + 4 * dp)}V${n(floor)}`, { ink: '#c22f1c', w: 4 * dp }),
        1,
        0,
        seen,
      )
      const come = smooth(Math.min(1, k * 2.4))
      const high = Math.min((r.h * (r.w < 300 * dp ? 0.76 : 0.9)) / 132, 0.92 * dp)
      to.front.put(
        `donkey${String(b)}`,
        at.all.x + at.all.w - 20 * dp + (1 - come) * 60 * dp,
        at.all.y + at.all.h - 3 * dp,
        donkey(over ? 0 : beat(t), Math.round(Math.max(0, Math.min(1, (k - 0.4) * 4)) * 6) / 6),
        high,
        0,
        come,
      )
    }
    if (sum === cap && k > 0 && boards.length > 1) {
      const pop = Math.min(1, k * 1.4)
      to.front.put(
        `tick${String(b)}`,
        at.all.x + at.all.w - (p.snug ? 13 : 20) * dp,
        // Where it hides none of the sign's times.
        p.snug ? at.all.y + at.all.h - 10 * dp : at.all.y + 2 * dp,
        tick(0, 0, (p.snug ? 12 : 17) * dp),
        pop < 1 ? 1.4 * pop * (1.7 - pop) * 1 : 1,
      )
    }
  })
  // What comes between has its own moment, once the first half of the day is over.
  const first = s.ends[0]
  const r = p.between
  const [a] = boards
  if (r && s.j.between && first && a) {
    const go = t > first.at && !over ? Math.min(1, (t - first.at) * 3) : 0
    const fine = first.end === 'just'
    const rise =
      s.j.between === 'balloon' && fine && !r.leaves
        ? smooth(part(t, { at: first.at + 0.1, for: 1.6 }))
        : 0
    const { k } = r.art
    const y = r.under && !p.snug ? (boards[1]?.sign.y ?? 0) - 3 * dp : r.art.y
    const shake = !fine && go > 0 ? Math.sin(t * 30) * 2.4 * dp : 0
    // Where one stage is over the other it goes on its way, and leaves its place to the tick.
    const gone = r.leaves ? part(t, { at: first.at + 0.2, for: 1.2 }) : 0
    const flies = s.j.between === 'balloon'
    to.front.put(
      'between',
      r.art.x + shake + (flies ? 0 : gone * 40 * dp),
      y - rise * 34 * dp - (flies ? gone * gone * 60 * dp : 0),
      betweenArt(
        s.j.between,
        beat(t),
        fine ? Math.round(go * 4) / 4 : 0,
        t > first.at ? (fine ? 'glad' : 'wide') : 'calm',
      ),
      k,
      0,
      1 - Math.max(0, gone * 2 - 1),
    )
  }
}
