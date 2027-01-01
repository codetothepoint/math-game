// What Skate Ramp looks like at any moment (specs/stalls/w04-skate-ramp.md §2, SK-15 to SK-17), as SVG text: each of its layers by itself.
import { at, text } from '../rope-and-tailor/ink.ts'
import { clueCard, goalCard } from './cards.ts'
import { dropAt, tagSize, under, type Scene } from './hands.ts'
import { hay } from './park.ts'
import { clamp, foot, right, tagOut, type Plan } from './plan.ts'
import { asleep, flying, HIGH, RIDERS, type Who } from './rider.ts'
import { fits, forgotRock, offBy, rampOf, steepOf, wedge, without } from './rounds.ts'
import { clap, riding } from './show.ts'
import {
  gone,
  lit,
  needed,
  out,
  pin,
  quarter,
  rock,
  slab,
  STONE,
  sweep,
  tag,
  wood,
  type Pose,
} from './wedge.ts'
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
  const x = right(q.roof) - 20 - 34 * k * (q.shape === 'wide' ? 1.5 : 1.15)
  const lands = offBy(s.job, s.work)[0] === 0
  const off = lands ? clamp(((s.show.go[0] ?? 0) - 1.7) / 1.1, 0, 1) : 0
  if (off >= 1) return ''
  if (off <= 0) return at(x, q.roof.y, asleep(), k)
  const flap = Math.sin(off * 40) * 0.8
  return at(x + off * 190, q.roof.y - off * 210, flying(flap), k * 1.1, -14)
}
/** SK-15: how far past the ramp's edge the line goes: over the tags, and under what is along the top. */
function far(q: Plan, need: number): number {
  const size = tagSize(q, true)
  const [card, ramp] = [q.goals[0], q.ramps[0]]
  if (q.ramps.length > 1 || !card || !ramp) return tagOut(q.u) + 4
  const top = q.shape === 'wide' ? q.top : foot(card) + 4
  const most = (q.ground - top - size * 0.7) / Math.sin((need * Math.PI) / 180)
  return Math.min(most - ramp.R, tagOut(q.u) + size * 3)
}
/** The ramps, and over the riders what is written on them. */
export function ramps(s: Scene): { readonly art: string; readonly tags: string } {
  const { plan: q, job, work, held, over, picked, ended, show } = s
  const size = tagSize(q, true)
  let art = ''
  let tags = ''
  q.ramps.forEach((ramp, k) => {
    let mine = ''
    const pose: Pose = { x: ramp.x, y: ramp.y, r: ramp.R, from: 0, way: ramp.way }
    const pile = (work.piles[k] ?? []).filter((i) => !aloft(s, i))
    if (!ended) art += quarter(pose)
    if (job.rock) {
      art += rock(pose, job.rock)
      const [x, y] = out(pose, ramp.R + tagOut(q.u), job.rock / 2)
      const words = `${LABELS.rock} ${deg(job.rock)}`
      mine += tag(x + (words.length * size * 0.5) / 2 - size * 0.7, y, words, size, STONE[2])
    } else if (!pile.length && !held && !over && picked === null) {
      const small = Math.min(
        ...[clamp(18 * q.u, 11, 24), ramp.R * 0.185, Math.max(13.4, ramp.R * 0.16)],
      )
      const mid = ramp.x + ramp.way * ramp.R * 0.46
      LABELS.here.forEach((t, i) => {
        art += text(mid, ramp.y - ramp.R * 0.34 + i * small * 1.2, small, t, '#41586a')
      })
    }
    for (const i of pile) {
      art += wedgeNow(s, i, false)
      const t = s.seen[i]
      if (t) mine += tag(t.tx, t.ty, label(s, i), size, wood(i)[2])
    }
    // SK-04: where the one in hand would lie, or the one that is picked.
    const lay = held ? (dropAt(q, held.p) === k ? held.i : null) : picked
    if (!ended && lay !== null && fits(job, work, lay, k))
      art += lit({ ...pose, from: under(job, without(work, lay), lay, k) }, wedge(job, lay))
    if (ended && show.why > 0) {
      const [steep, need] = [steepOf(job, work)[k] ?? 0, job.needs[k] ?? 0]
      art += sweep(pose, steep, show.why)
      // With two of them there is no room past the tags, and the sums are on the cards.
      if (steep !== need && show.why > 0.6)
        mine =
          needed(pose, need, `${LABELS.need} ${deg(need)}`, size, far(q, need)) +
          (two(s) ? '' : mine)
    }
    art += pin(pose)
    tags += mine
  })
  return { art, tags }
}
export const rack = (s: Scene): string =>
  s.plan.slots
    .map(({ x, y }, i) =>
      rampOf(s.work, i) !== null || aloft(s, i)
        ? gone({ x, y, r: s.plan.r, from: 0, way: 1 }, wedge(s.job, i))
        : wedgeNow(s, i),
    )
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
