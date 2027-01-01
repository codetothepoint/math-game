// How a round of Road Crew is drawn (specs/stalls/w04-road-crew.md RC-01 to RC-09, RC-18 to RC-20): the ground, the roads on it, the houses, the
// grips and the card. What a result shows is made of the same pieces.
import { box, INK, path, word } from '../../town-games/draw.ts'
import { card, type Sheet } from './card.ts'
import { peek, stand, type Face } from './crew.ts'
import type { Standee } from './crowd.ts'
import { floods, wet, type Peg, type Road } from './geo.ts'
import { gripOf, type Sign, type Two } from './grips.ts'
import { asleep, awake, FOLK, PUFF, puffAt, rock } from './house.ts'
import { edge, grass, inside, pegs, road, unit } from './land.ts'
import { apart, at, COLOR, DARK, mix, n, name, type Spot } from './pen.ts'
import { clamp, type Plan } from './plan.ts'
import type { Job, Standing } from './rounds.ts'
import { flood, pond, splashes, water } from './water.ts'

/** What a round looks like now. */
export interface Scene {
  readonly job: Job
  readonly plan: Plan
  readonly card: Sheet
  readonly signs: readonly Sign[]
  /** The round's own looks: who lives where. */
  readonly seed: number
  readonly roads: readonly Road[]
  /** Where the grips are drawn, and so each road, on its way to where it is. */
  readonly seen: readonly Two[]
  readonly now: Standing
}
export const ground = ({ job, plan: p }: Scene): string =>
  grass(p.field) + inside((job.river ? water(job.river, p) : '') + pegs(job, p))

/** All roads but the bridge, and then the water over those that are in it. `done`: how much of each is built. */
export function roadsOf(
  { job, plan: p, roads, seen, signs: named }: Scene,
  done: (i: number) => number,
  lit: number | null = null,
): string {
  const one = (i: number): string => {
    const [r, two] = [roads[i], seen[i]]
    return r && two ? road(r, two[0], two[1], p, done(i), lit === i) : ''
  }
  const all = roads.map((_, i) => i)
  // What is built is under what is only planned, and a road in hand is over the others.
  const order = all
    .filter((i) => roads[i]?.sort !== 'bridge')
    .sort(
      (a, b) =>
        Number(lit === a) - Number(lit === b) || Number(roads[b]?.built) - Number(roads[a]?.built),
    )
  const { river } = job
  // The rock, and the two ends and the middle of the river's name.
  const river1 = named
    .filter((q) => q.what === 'river')
    .flatMap(({ box: b }) => [0.1, 0.5, 0.9].map((k) => ({ x: b.x + b.w * k, y: b.y + b.h / 2 })))
  const water1 = river ? job.homes.filter((h) => wet(river, h)) : []
  const wets = river !== null && roads.some((r) => r.sort !== 'bridge' && floods(river, r))
  return inside(
    order.map(one).join('') +
      (river && wets ? flood(river, p) : '') +
      (river ? pegs(job, p, true) : '') +
      water1.map((h) => at(p.at(h).x, p.at(h).y + p.s, rock, p.s * 0.84)).join('') +
      (river && wets
        ? roads
            .map((r, i) => {
              const two = seen[i]
              const off = [...water1.map((h) => p.at(h)), ...river1]
              return two ? splashes(river, r, two, p, off) : ''
            })
            .join('')
        : '') +
      all
        .filter((i) => roads[i]?.sort === 'bridge')
        .map(one)
        .join(''),
  )
}

export const signs = ({ job, plan: p, signs: all }: Scene, hop = 0): string =>
  (job.pond ? pond(p.at(job.pond), p.s * (job.river ? 0.8 : 1)) : '') +
  all
    .map((s) => {
      const { x, y } = s.at
      if (s.what === 'river')
        return (
          `<text x="${n(x)}" y="${n(y + s.size * 0.35)}" font-size="${n(s.size)}" text-anchor="middle" aria-hidden="true" stroke="#1f6c96" stroke-width="${n(s.size * 0.3)}" stroke-linejoin="round" fill="#1f6c96">${s.text}</text>` +
          word(x, y + s.size * 0.35, s.size, s.text, '#fff')
        )
      return name(
        x,
        y - (s.what === 'built' ? hop : 0),
        s.size,
        s.text,
        s.what === 'built' ? { edge: DARK.Red, ink: DARK.Red } : {},
      )
    })
    .join('')

/** The houses. `joy`: how far each jumps; `t`: the time, for the smoke. */
export function houses(
  { job, plan: p, now, seed }: Scene,
  t: number,
  joy: (i: number) => number = () => 0,
): readonly Standee[] {
  return job.homes.flatMap((h, i): Standee[] => {
    const c = p.at(h)
    const who = FOLK[(i + seed) % FOLK.length] ?? 'cat'
    const k = p.s
    const [x, y, up] = [c.x, c.y, joy(i) * 4 * p.s]
    const id = `house ${String(i)}`
    if (!now.homes[i]) return [{ id, x, y, k, svg: asleep }]
    // Heads go in small steps, and the smoke of each house at a time of its own.
    const jump = Math.round(joy(i) * 6) / 6
    return [
      { id, x, y, k, up, svg: awake(i + seed, who, jump) },
      ...[0, 0.5].map((o) => {
        const q = puffAt((t * 0.45 + i * 0.21 + o) % 1)
        return {
          id: `${id} smoke ${String(o)}`,
          x: x + q.x * k,
          y: y + 0.01,
          up: up - q.y * k,
          k: q.r * k,
          seen: q.seen,
          svg: PUFF,
        }
      }),
    ]
  })
}

/** RC-03: how to move a road, on a board with a tail to the handle next to it. */
export function handleSign({ at: c, size, text, box: b, to }: Sign, p: Plan): string {
  const look = { fill: '#ffe27a', ink: INK, w: 2.4 }
  const g = to ?? c
  const foot = {
    x: clamp(g.x, b.x + size, b.x + b.w - size),
    y: clamp(g.y, b.y + size * 0.5, b.y + b.h - size * 0.5),
  }
  const u = unit(foot, g)
  const tip = mix(foot, g, Math.max(0, 1 - (gripOf(p.s) + 4) / Math.max(1, apart(foot, g))))
  const side = (by: number): string => `${n(foot.x - u.y * by)} ${n(foot.y + u.x * by)}`
  const tail = `M${side(5.5)}L${n(tip.x)} ${n(tip.y)}L${side(-5.5)}`
  return (
    path(`${tail}Z`, look) +
    box(b.x, b.y, b.w, b.h, size * 0.42, look) +
    path(`${tail}Z`, { fill: look.fill, w: 0 }) +
    word(c.x, c.y + size * 0.35, size, text, INK)
  )
}
const ARROWS =
  'M0 -11.4L3.5 -7.4H-3.5ZM0 11.4L3.5 7.4H-3.5ZM-11.4 0L-7.4 -3.5V3.5ZM11.4 0L7.4 -3.5V3.5Z'
/** RC-03: a round handle with an arrow each way; the bridge's two have their letters on them. */
export function grip(r: Road, end: 0 | 1, c: Spot, p: Plan, lit: boolean): string {
  const g = gripOf(p.s)
  // White is faint on yellow.
  const pale = r.hue === 'Yellow' ? DARK.Yellow : '#fff'
  const look = { fill: pale, ink: pale, w: 1.2 }
  return (
    (lit
      ? `<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${n(g + 6)}" fill="#fffdf4" fill-opacity=".9" stroke="${INK}" stroke-width="1.6"/>`
      : '') +
    `<circle cx="${n(c.x)}" cy="${n(c.y + 3)}" r="${n(g)}" fill="#2b2230" fill-opacity=".24"/>` +
    at(
      c.x,
      c.y,
      `<circle r="15.5" fill="${r.sort === 'bridge' ? '#a8602a' : COLOR[r.hue]}" stroke="${INK}" stroke-width="3"/>` +
        path(ARROWS, look) +
        (r.sort === 'bridge'
          ? word(0, 4.9, 13.5, 'AB'[end] ?? '', '#fff')
          : `<circle r="3" fill="${pale}"/>`),
      g / 15.5,
    )
  )
}
export function grips(
  { roads, seen, plan: p }: Scene,
  lit: { readonly road: number; readonly end: 0 | 1 | 'all' } | null,
): string {
  return roads
    .map((r, i) => {
      if (r.built) return ''
      const two = seen[i]
      if (!two) return ''
      return ([0, 1] as const)
        .filter((e) => r.sort !== 'ray' || e === 1)
        .map((e) => grip(r, e, two[e], p, lit?.road === i && (lit.end === 'all' || lit.end === e)))
        .join('')
    })
    .join('')
}
/** RC-03: the peg where it would stay. */
export const place = (peg: Peg, p: Plan): string => {
  const c = p.at(peg)
  const r = Math.max(7, 9.5 * p.s)
  return (
    `<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${n(r)}" fill="none" stroke="${INK}" stroke-width="${n(6.4 * p.s)}"/>` +
    `<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${n(r)}" fill="none" stroke="#fffdf4" stroke-width="${n(3.4 * p.s)}"/>`
  )
}
/** RC-19: how far the planks reach from the bridge's other end. */
export const within = (peg: Peg, p: Plan, most: number): string => {
  const c = p.at(peg)
  return inside(
    `<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${n((most + 0.12) * p.k)}" fill="#fffdf4" fill-opacity=".3" stroke="#8a5426" stroke-width="2.6" stroke-dasharray="8 7"/>`,
  )
}
export const frameOf = (s: Scene): string => edge(s.plan.field)
export const rules = (s: Scene, pop = 1): string => card(s.plan.card, s.card, s.job, s.now, pop)
export function pal({ plan: p }: Scene, look: Face, blink: boolean, hop = 0): string {
  const q = p.pal
  return q ? at(q.x, q.y, q.over ? peek(look, blink) : stand(look, blink, hop), q.k) : ''
}
