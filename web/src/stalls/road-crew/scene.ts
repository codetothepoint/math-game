// How a round of Road Crew is drawn (specs/stalls/w04-road-crew.md RC-01 to RC-09, RC-18 to RC-20): the ground, the roads on it, the houses, the
// grips and the card. What a result shows is made of the same pieces.
import { INK, path, word } from '../../town-games/draw.ts'
import { card, point, type Sheet } from './card.ts'
import { peek, stand, type Face } from './crew.ts'
import type { Standee } from './crowd.ts'
import { floods, wet, type Peg, type Road, type Rule } from './geo.ts'
import { gripOf, houseAt, type Sign, type Two } from './grips.ts'
import { asleep, awake, FOLK, PUFF, puffAt, rock } from './house.ts'
import { edge, flood, grass, inside, pegs, pond, road, square, unit, water } from './land.ts'
import { at, COLOR, DARK, KEPT, n, name, type Spot } from './pen.ts'
import type { Plan } from './plan.ts'
import type { Job, Standing } from './rounds.ts'
import { atOne } from './words.ts'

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
const clipped = (s: string): string => inside(s)

export const ground = ({ job, plan: p }: Scene): string =>
  grass(p.field) + clipped((job.river ? water(job.river, p) : '') + pegs(job, p))

/** All roads but the bridge, and then the water over those that are in it. `done`: how much of each is built. */
export function roadsOf(
  { job, plan: p, roads, seen }: Scene,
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
  const wets = river !== null && roads.some((r) => r.sort !== 'bridge' && floods(river, r))
  return clipped(
    order.map(one).join('') +
      (river && wets ? flood(river, p) : '') +
      job.homes
        .filter((h) => wet(river, h))
        .map((h) => at(p.at(h).x, p.at(h).y + 9 * p.s, rock, p.s))
        .join('') +
      all
        .filter((i) => roads[i]?.sort === 'bridge')
        .map(one)
        .join(''),
  )
}

/** RC-20: the turn between two roads that start at one pond. */
export function slice(scene: Scene, rule: Rule, i: number): string {
  const { plan: p, seen, now, roads } = scene
  const [r, t] = [roads[rule.who], roads[rule.to]]
  const [a, b] = [seen[rule.who], seen[rule.to]]
  if (!r || !t || !a || !b || !atOne(r, t)) return ''
  const o = a[0]
  const [u, v] = [unit(o, a[1]), unit(o, b[1])]
  const kept = now.rules[i] ?? false
  const far = [66, 50, 82][i % 3] ?? 66
  const q = far * p.s
  const turn = u.x * v.y - u.y * v.x
  const line = (w: Spot, by = q): string => `${n(o.x + w.x * by)} ${n(o.y + w.y * by)}`
  const ink = kept ? KEPT : '#1f78b8'
  const fill = kept ? 'rgba(120, 205, 110, .5)' : 'rgba(104, 182, 236, .46)'
  const arc = `A${n(q)} ${n(q)} 0 0 ${turn > 0 ? '1' : '0'} ${line(v)}`
  const even = Math.abs(u.x * v.x + u.y * v.y) < 0.002
  const square = `L${n(o.x + (u.x + v.x) * q * 0.72)} ${n(o.y + (u.y + v.y) * q * 0.72)}L${line(v, q * 0.72)}`
  return even
    ? path(`M${n(o.x)} ${n(o.y)}L${line(u, q * 0.72)}${square}Z`, { fill, w: 0 }) +
        path(`M${line(u, q * 0.72)}${square}`, { ink, w: 4 * p.s })
    : path(`M${n(o.x)} ${n(o.y)}L${line(u)}${arc}Z`, { fill, w: 0 }) +
        path(`M${line(u)}${arc}`, { ink, w: 4 * p.s })
}
export const slices = (s: Scene): string =>
  clipped(s.job.rules.map((r, i) => slice(s, r, i)).join(''))
/** RC-06: the square corners that are so, and where each is. */
export const cornersOf = (
  { job, plan: p, roads, seen, now }: Scene,
  held = true,
): readonly { readonly svg: string; readonly at: Spot }[] => {
  const off = [
    ...job.homes.map((h) => houseAt(p, h)),
    ...(held ? roads.flatMap((r, i) => (r.built ? [] : (seen[i] ?? []))) : []),
  ]
  return job.rules.flatMap((rule, i) => {
    const [r, t] = [roads[rule.who], roads[rule.to]]
    if (rule.is !== 'square' || !now.rules[i] || !r || !t || atOne(r, t)) return []
    return square(r, t, p, off) ?? []
  })
}
export const squares = (s: Scene, held = true): string =>
  clipped(
    cornersOf(s, held)
      .map((c) => c.svg)
      .join(''),
  )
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
    const k = p.s * (wet(job.river, h) ? 0.86 : 1)
    const [x, y, up] = [c.x, c.y + 11 * p.s, joy(i) * 7 * p.s]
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

export function grip(r: Road, end: 0 | 1, c: Spot, p: Plan, lit: boolean): string {
  const g = gripOf(p.s)
  const halo = lit
    ? `<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${n(g + 6)}" fill="#fffdf4" fill-opacity=".9" stroke="${INK}" stroke-width="1.6"/>`
    : ''
  const shade = `<circle cx="${n(c.x)}" cy="${n(c.y + 3)}" r="${n(g)}" fill="#2b2230" fill-opacity=".24"/>`
  if (r.sort === 'bridge') return halo + shade + point(c.x, c.y, 'AB'[end] ?? '', g)
  const k = g / 15.5
  return (
    halo +
    shade +
    at(
      c.x,
      c.y,
      `<circle r="15.5" fill="${COLOR[r.hue]}" stroke="${INK}" stroke-width="3.2"/>` +
        `<path d="M-10 -5A11.5 11.5 0 0 1 -3 -11" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="2.6" stroke-linecap="round"/>` +
        // It goes any way there is.
        path(
          'M0 -9.6L3.6 -5.4H-3.6ZM0 9.6L3.6 5.4H-3.6ZM-9.6 0L-5.4 -3.6V3.6ZM9.6 0L5.4 -3.6V3.6Z',
          {
            fill: '#fff',
            ink: '#fff',
            w: 1.2,
          },
        ) +
        '<circle r="2.6" fill="#fff"/>',
      k,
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
  return clipped(
    `<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${n((most + 0.12) * p.k)}" fill="#fffdf4" fill-opacity=".3" stroke="#8a5426" stroke-width="2.6" stroke-dasharray="8 7"/>`,
  )
}
export const frameOf = (s: Scene): string => edge(s.plan.field)
export const rules = (s: Scene, pop = 1): string => card(s.plan.card, s.card, s.job, s.now, pop)
export function pal({ plan: p }: Scene, look: Face, blink: boolean, hop = 0): string {
  const q = p.pal
  return q ? at(q.x, q.y, q.over ? peek(look, blink) : stand(look, blink, hop), q.k) : ''
}
