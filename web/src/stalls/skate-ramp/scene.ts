// What Skate Ramp looks like at any moment (specs/stalls/w04-skate-ramp.md §2, SK-15 to SK-17), as SVG text: each of its layers by itself.
import { at, fade, text, wide } from '../rope-and-tailor/ink.ts'
import { clueCard, goalCard } from './cards.ts'
import { dropAt, under, type Scene } from './hands.ts'
import { hay } from './park.ts'
import { clamp, right, type Ramp } from './plan.ts'
import { asleep, flying, HIGH, RIDERS, type Who } from './rider.ts'
import { fits, forgotRock, offBy, rampOf, wedge, without } from './rounds.ts'
import { clap, riding } from './show.ts'
import { markSize, tagSize } from './tags.ts'
import {
  back,
  BLUE,
  GREEN,
  gone,
  line,
  lit,
  pin,
  quarter,
  RED,
  rock,
  sayAt,
  sign,
  slab,
  STONE,
  tag,
  wood,
  type Pose,
} from './wedge.ts'
import { whyOf } from './why.ts'
import { clueSum, deg, LABELS, sumOf, totalOf } from './words.ts'

const two = ({ job }: Scene): boolean => job.needs.length > 1
/** SK-16: the number of the wedge that has none is told only once the jump worked. */
const told = ({ ended, show, job, work }: Scene): boolean =>
  ended && show.why > 0 && offBy(job, work).every((v) => v === 0)
const label = (s: Scene, i: number): string =>
  s.job.mystery?.i === i && !told(s) ? '?' : deg(wedge(s.job, i))
const aloft = ({ held, over }: Scene, i: number): boolean => held?.i === i || over?.i === i

export function wedgeNow(s: Scene, i: number, tags = true): string {
  const q = s.seen[i]
  if (!q) return ''
  const colors = wood(i)
  const big = aloft(s, i) || rampOf(s.work, i) !== null
  return (
    slab(q, wedge(s.job, i), colors) +
    (tags ? tag(q.tx, q.ty, label(s, i), tagSize(s.plan, big), colors[2]) : '')
  )
}
/** SK §3: the gull sleeps at the far end of the mat, and goes as the rider comes down. */
export function bird(s: Scene): string {
  const q = s.plan
  if (two(s)) return ''
  const k = (q.rider / HIGH) * 0.66
  // All of it is over the roof, its beak as well.
  const x = right(q.roof) - 50 * k
  const lands = offBy(s.job, s.work)[0] === 0
  const off = lands ? clamp(((s.show.go[0] ?? 0) - 1.7) / 1.1, 0, 1) : 0
  if (off >= 1) return ''
  if (off <= 0) return at(x, q.roof.y, asleep(), k)
  const flap = Math.sin(off * 40) * 0.8
  return at(x + off * 190, q.roof.y - off * 210, flying(flap), k * 1.1, -14)
}
/** SK-02: what the ramp's place says while nothing lies there, in the biggest letters that fit, over the rock if there is one. */
const invited = new WeakMap<Ramp, string>()
function invites(ramp: Ramp, stone: number, u: number): string {
  const was = invited.get(ramp)
  if (was !== undefined) return was
  const { x, y, R, way } = ramp
  const words = LABELS.drag.split(' ')
  const ways = [[words.slice(0, 2).join(' '), words[2] ?? ''], words]
  const floor = (px: number): number =>
    Math.max(R < 90 ? 3 : 6, Math.tan((stone * Math.PI) / 180) * px + (R < 90 ? 1 : 4))
  let best = { size: 0, off: 0, px: 0, py: 0, rows: words }
  for (const rows of ways)
    for (let py = 0.25; py < 0.62; py += 0.03)
      for (let px = 0.24; px < 0.6; px += 0.03) {
        const [cx, cy] = [px * R, py * R]
        // As big as can be, and then as near to the middle.
        const off = Math.hypot(px - 0.45, py - (stone ? 0.5 : 0.36))
        for (let size = clamp(20 * u, 15, 26); size >= best.size; size -= 0.5) {
          if (size === best.size && off >= best.off) break
          const w = Math.max(...rows.map((t) => wide(t, size))) / 2 + (R < 90 ? 4 : 8)
          const h = (rows.length * size * 1.2) / 2 + (R < 90 ? 0 : 2)
          if (cx - w < 0 || cy - h < floor(cx + w) || Math.hypot(cx + w, cy + h) > R - 3) continue
          best = { size, off, px: cx, py: cy, rows }
          break
        }
      }
  const { size, rows } = best
  const said = rows
    .map((t, i) =>
      size
        ? text(
            x + way * best.px,
            y - best.py + (i - (rows.length - 1) / 2) * size * 1.2,
            size,
            t,
            '#2f4657',
          )
        : '',
    )
    .join('')
  invited.set(ramp, said)
  return said
}
/** The ramps, and over the riders what is written on them. */
export function ramps(s: Scene): { readonly art: string; readonly tags: string } {
  const { plan: q, job, work, held, over, picked, ended, show } = s
  const size = tagSize(q, true)
  let art = ''
  let tags = ''
  q.ramps.forEach((ramp, k) => {
    let [theirs, mine] = ['', '']
    const pose: Pose = { x: ramp.x, y: ramp.y, r: ramp.R, from: 0, way: ramp.way }
    const pile = (work.piles[k] ?? []).filter((i) => !aloft(s, i))
    const t = q.rock
    const stone = t ? sign(pose.x + t.x, pose.y - t.y, t.rows, size, STONE[2]) : ''
    if (!ended) art += quarter(pose)
    if (job.rock) art += rock(pose, job.rock)
    if (!ended && !pile.length && !held && !over && picked === null)
      art += invites(ramp, job.rock, q.u)
    for (const i of pile) {
      art += wedgeNow(s, i, false)
      const t = s.seen[i]
      if (t) theirs += tag(t.tx, t.ty, label(s, i), size, wood(i)[2])
    }
    // SK-04: where the one in hand would lie, or the one that is picked.
    const lay = held ? (dropAt(q, held.p) === k ? held.i : null) : picked
    if (!ended && lay !== null && fits(job, work, lay, k))
      art += lit({ ...pose, from: under(job, without(work, lay), lay, k) }, wedge(job, lay))
    if (ended && show.why > 0) {
      const { lines, tags: room } = whyOf(s, k)
      const ink = lines.length < 2 ? GREEN : BLUE
      const grown = clamp(show.why / 0.6, 0, 1)
      if (!room) theirs = ''
      lines.forEach((m, i) => (art += line(pose, m, i ? RED : ink, grown, i > 0)))
      const said = lines.map((m, i) => sayAt(m, markSize(q), i ? RED : ink)).join('')
      mine += fade(clamp((show.why - 0.5) / 0.3, 0, 1), said)
    }
    art += pin(pose)
    tags += stone + theirs + mine
  })
  return { art, tags }
}
export const rack = (s: Scene): string =>
  s.plan.slots
    .map(({ x, y, tag: ty }, i) => {
      const on = rampOf(s.work, i) !== null
      if (!on && !aloft(s, i)) return wedgeNow(s, i)
      const place = gone({ x, y, r: s.plan.r, from: 0, way: 1 }, wedge(s.job, i))
      if (!on || s.ended) return place
      return place + back(x + s.plan.r / 2, ty, tagSize(s.plan, false), wood(i))
    })
    .join('')
export function cards(s: Scene): string {
  const { plan: q, job, work, picked, ended, show } = s
  const off = offBy(job, work)
  const k1 = ended ? show.why : 0
  const word = k1 > 0 && forgotRock(job, work) ? LABELS.counts : null
  const all = q.goals.map((r, k) =>
    goalCard(
      r,
      {
        title: !two(s) ? LABELS.needs : k ? LABELS.right : LABELS.left,
        need: job.needs[k] ?? 0,
        sum: sumOf(job, work, k, told(s)),
        total: totalOf(job, work, k),
        k: k1,
        right: off[k] === 0,
        word,
        lit: !ended && picked !== null && fits(job, work, picked, k),
      },
      two(s),
    ),
  )
  if (job.mystery && q.clue) {
    const value = wedge(job, job.mystery.i)
    // After a miss without it there is nothing to say of it.
    const says = ended && (told(s) || rampOf(work, job.mystery.i) !== null)
    const sum = says ? clueSum(job.mystery, value, told(s)) : null
    all.push(clueCard(q.clue, job.mystery, value, told(s), sum, k1))
  }
  return all.join('')
}
/** The riders, and behind them the hay with who is in it. `bobs`: each one's hop. */
export function riders(
  s: Scene,
  who: readonly Who[],
  bobs: readonly number[],
): { readonly hay: string; readonly front: string } {
  const { plan: q, job, work, show } = s
  const off = offBy(job, work)
  const all = q.ramps.map((_, k) =>
    riding(q, job, work, show, k, who[k] ?? (RIDERS[0] as Who), bobs[k] ?? 0),
  )
  const low = off.findIndex((v) => v < 0)
  const hit = low < 0 ? 0 : clamp((show.go[low] ?? 0) - 2, 0, 1)
  const meet = two(s) && off.every((v) => v === 0) ? (show.go[0] ?? 0) - 2 : 0
  return {
    hay: all.map((a) => a.back).join('') + hay(q.hay, hit * 1.4),
    front: all.map((a) => a.front).join('') + clap(q, meet),
  }
}
