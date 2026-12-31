// What the tests of the Glass Studio share (specs/stalls/w09-glass-studio.md): every plan there is, and a player who sets one.
import {
  COOL,
  judge,
  latest,
  NOTCH,
  STEP,
  type Plan,
  type Round,
  type Spot,
  type Verdict,
} from '../src/stalls/glass-studio/rules.ts'
import { run, type Stand } from './shop-stand.ts'

/** Every plan on the grid. `skip`: those that go no further than a stretch that cracks are left out. */
export function* plans(r: Round, skip = true): Generator<Plan> {
  const last = latest(r)
  function* go(i: number, before: Spot, so: readonly Spot[]): Generator<Plan> {
    const end = i === r.bends
    for (let h = before.h + STEP; h <= last; h += STEP)
      for (let t = end && !r.gas ? COOL : before.t; t >= COOL; t -= NOTCH) {
        const here = [...so, { h, t }]
        if (skip && judge(r, here).kind === 'cracked') continue
        if (end) yield here
        else yield* go(i + 1, { h, t }, here)
      }
  }
  yield* go(0, { h: 0, t: 900 }, [])
}
/** The plan of a kind that bends nearest to where the limits change, or null where there is none. */
export function find(r: Round, kind: Verdict['kind']): Plan | null {
  let best: Plan | null = null
  let least = Infinity
  for (const p of plans(r)) {
    if (judge(r, p).kind !== kind) continue
    const off = p.slice(0, -1).reduce((a, s, i) => a + Math.abs(s.t - (r.bands[i]?.over ?? s.t)), 0)
    const far = off / 50 + Math.abs((p.at(-1)?.h ?? 0) - (r.by ?? r.least + 1)) * 0.3
    if (far < least) [best, least] = [p, far]
  }
  return best
}
export const DOT = /^(The bend|Bend \d|Gas off|Cool enough to hold): hour /
export const COOL_IT = /^Cool (it|them)$/
export const NEXT = /^Next (piece|two)$/
export const AGAIN = /^(Again|Melt it( and try again)?)$/
export const RIGHT = /^(Whole|Both whole)/
export const CRACKED = /^(It cracked|The \w+ cracked|Both cracked)/
export const LATE = /came out whole, but (at hour|the gas burned)/
/** Where the dots of the plan stand, as their buttons say. */
export const planNow = (g: Stand): Plan =>
  g.all(DOT).map((b) => {
    const [, h = '', half, t = ''] =
      /hour (\d*)(½?), (\d+)°/.exec(b.node.getAttribute('aria-label') ?? '') ?? []
    return { h: Number(h || 0) + (half ? 0.5 : 0), t: Number(t) }
  })
export const same = (a: Plan, b: Plan): boolean => JSON.stringify(a) === JSON.stringify(b)
/** Takes every dot there by the arrow keys, over and over until all stand right. */
export function setPlan(g: Stand, to: Plan): void {
  for (let n = 0; n < 80 && !same(planNow(g), to); n++)
    g.all(DOT).forEach((b, i) => {
      const [is, aim] = [planNow(g)[i], to[i]]
      if (!is || !aim) return
      const press = (key: string): void => {
        b.node.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      }
      if (is.h !== aim.h) press(is.h < aim.h ? 'ArrowRight' : 'ArrowLeft')
      if (is.t !== aim.t) press(is.t < aim.t ? 'ArrowUp' : 'ArrowDown')
    })
  run(0.04)
  if (!same(planNow(g), to)) throw new Error(`the plan is ${JSON.stringify(planNow(g))}`)
}
