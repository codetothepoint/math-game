// Road Crew up close (specs/stalls/w04-road-crew.md): straight roads that are pulled over pegs until every house is on one and every rule is
// kept. What opening them shows is in show.ts.
import { CAST } from '../../places/compass-point/cast.js'
import { near, type Finger, type Point } from '../../town-games/stage.ts'
import type { Judged, Kind, Shop, ShopGame } from '../shop/kind.ts'
import { sheet, type Sheet } from './card.ts'
import { sliceNames, slices, squares } from './corners.ts'
import { makeCrowd } from './crowd.ts'
import type { Peg, Road } from './geo.ts'
import { dragSign, rests, signsOf, type Sign, type Two } from './grips.ts'
import { pulled, shifted, slid, stepped } from './hold.ts'
import { makeKeys, type Pick } from './keys.ts'
import { unit } from './land.ts'
import { art } from './lessons.ts'
import { apart, type Spot } from './pen.ts'
import { clamp, fit, place, plan, type Plan } from './plan.ts'
import { PICTURES } from './real.ts'
import { room } from './room.ts'
import {
  FIRST,
  fresh,
  judge,
  laid,
  readWork,
  ROUNDS,
  weight,
  type Job,
  type Standing,
  type Work,
} from './rounds.ts'
import {
  frameOf,
  grips,
  ground,
  handleSign,
  houses,
  pal,
  place as stays,
  roadsOf,
  rules,
  signs,
  within,
  type Scene,
} from './scene.ts'
import { gripUnder, roadUnder } from './touch.ts'
import { makeShow, type Showing } from './show.ts'
import { footOf, LESSONS, lineOf, NAME, OPEN, OPENING, OPENINGS, REAL, type Turn } from './words.ts'

interface Held {
  readonly road: number
  readonly end: 0 | 1 | 'all'
  readonly start: Spot
  /** From the finger to the grip. */
  readonly grab: Spot
  /** How far each of the two rests from its own peg along the road, on past it where that is more than 0. */
  readonly past: readonly [number, number]
  /** It is a ray, taken somewhere else than by its grip. */
  readonly body: boolean
  readonly was: readonly [Peg, Peg]
  readonly before: Work
  by: Peg
  moved: boolean
}

function make(shop: Shop): ShopGame<Job> {
  const { stage } = shop
  const playG = stage.group()
  const layers = Array.from({ length: 9 }, () => stage.group(playG))
  const crowd = makeCrowd(stage, layers[4] ?? playG)
  const showG = stage.group()

  let job: Job | null = null
  let work: Work = { at: [] }
  let seed = 0
  let held: Held | null = null
  /** What was tapped, and waits for the peg it goes to. */
  let pick: (Pick & { readonly from: Spot }) | null = null
  let q: Plan | null = null
  let page: Sheet | null = null
  let posts: { readonly key: string; readonly all: readonly Sign[] } | null = null
  /** RC-03: until the first move. */
  let told: { readonly sign: Sign | null } | null = null
  let moved = false
  let seen: Two[] = []
  let show: Showing | null = null
  let stale = false
  let clock = 0
  /** How long the sign on Red has still to hop, and the beaver to be glad, in seconds. */
  let hop = 0
  let glad = 0
  let beaten = -1

  const now = (): Job => {
    if (!job) throw new Error('no round')
    return job
  }
  const p = (): Plan => (q ??= plan(shop.at().view, shop.at().shape, weight(now())))
  const cardOf = (): Sheet => (page ??= sheet(p().card, now(), p().small))
  /** They make way for the bridge, wherever it ends. */
  function signsAt(): readonly Sign[] {
    const bridge = held?.moved ? undefined : roads().find((r) => r.sort === 'bridge')
    const key = bridge ? `${String(bridge.a)} ${String(bridge.b)}` : ''
    if (!posts || (bridge && posts.key !== key)) {
      const ends = bridge ? [p().at(bridge.a), p().at(bridge.b)] : []
      posts = { key, all: signsOf(now(), p(), ends) }
    }
    return posts.all
  }
  const live = (): boolean => shop.live() && job !== null && show === null
  const roads = (): readonly Road[] => laid(now(), work)
  /** A road's place among those that can be moved. */
  const mine = (road: number): number =>
    now()
      .roads.slice(0, road)
      .filter((r) => !r.built).length
  const standing = (): Standing => judge(now(), work, p().sight)
  /** Worked out again only when a road or the window is different. */
  let at: { readonly work: Work; readonly plan: Plan; readonly two: readonly Two[] } | null = null
  function rested(): readonly Two[] {
    if (at?.work !== work || at.plan !== p()) {
      const boxes = signsAt().map((s) => s.box)
      at = { work, plan: p(), two: rests(now(), roads(), p(), boxes) }
    }
    return at.two
  }
  const settle = (): void => {
    seen = [...rested()]
  }
  const sceneNow = (): Scene => ({
    job: now(),
    plan: p(),
    card: cardOf(),
    signs: signsAt(),
    seed,
    roads: roads(),
    seen,
    now: standing(),
  })

  // ── drawing ──
  const drawn = new WeakMap<Element, string>()
  function put(i: number, svg: string): void {
    const g = layers[i]
    if (!g || drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }
  let under = ''
  function draw(): void {
    stale = false
    if (!job) return
    if (show) {
      layers.forEach((_, i) => {
        put(i, '')
      })
      crowd([])
      show.draw()
      return
    }
    const s = sceneNow()
    const key = [job.id, ...Object.values(s.plan.field)].join()
    if (under !== key || !drawn.get(layers[0] as Element)) {
      under = key
      put(0, ground(s))
    }
    const lit = held ?? pick
    const two = lit && lit.end !== 'all' ? work.at[mine(lit.road)] : null
    const reach =
      lit && lit.end !== 'all' && two && s.roads[lit.road]?.sort === 'bridge'
        ? within(two[lit.end === 0 ? 1 : 0], s.plan, job.most)
        : ''
    put(
      1,
      reach +
        slices(s) +
        roadsOf(s, (i) => (s.roads[i]?.built ? 1 : 0), lit?.end === 'all' ? lit.road : null),
    )
    put(2, squares(s))
    put(3, signs(s, hop > 0 ? Math.abs(Math.sin(hop * 12)) * 9 * hop : 0) + sliceNames(s))
    crowd(houses(s, shop.calm ? 0.4 : clock))
    const ring = held?.moved && held.end !== 'all' && two ? stays(two[held.end], s.plan) : ''
    const how =
      moved || held?.moved ? null : (told ??= { sign: dragSign(s.job, s.plan, s.signs) }).sign
    put(5, ring + grips(s, lit) + (how ? handleSign(how, s.plan) : ''))
    put(6, frameOf(s))
    put(7, rules(s))
    const blink = !shop.calm && clock % 4.3 < 0.13
    put(8, pal(s, glad > 0 || s.now.done ? 'glad' : 'wait', blink))
  }

  // ── moves ──
  const withAt = (road: number, two: readonly [Peg, Peg]): Work => ({
    at: work.at.map((w, j) => (j === mine(road) ? two : w)),
  })
  /** The same again, or what has come of it: who is awake now, and which rule is kept now. */
  function changed(to: Work): void {
    const was = standing()
    work = to
    moved = true
    const is = standing()
    const more = (a: readonly boolean[], b: readonly boolean[]): boolean =>
      b.some((v, i) => v && !a[i])
    if (is.done && !was.done) {
      shop.play('bell')
      glad = 1
    } else if (more(was.rules, is.rules)) shop.play('ding')
    else if (more(was.homes, is.homes)) shop.play('pop')
    else shop.play('tick')
    stale = true
  }
  const same = (a: Work, b: Work): boolean => JSON.stringify(a) === JSON.stringify(b)
  function done(road: number): void {
    if (shop.calm) settle()
    refresh()
    shop.changed()
    const all = roads()
    const r = all[road]
    const is = standing()
    shop.say(
      [r ? NAME.lies(r) : '', NAME.stands(now(), is), is.done ? NAME.ready : '']
        .filter(Boolean)
        .join(' '),
    )
    stage.wake()
  }
  const keys = makeKeys(stage, {
    pick(to) {
      if (!live()) return
      const two = seen[to.road]
      const same = pick?.road === to.road && pick.end === to.end
      pick = same || !two ? null : { ...to, from: two[to.end === 1 ? 1 : 0] }
      shop.play('lift')
      refresh()
    },
    move(turn) {
      if (live() && pick) step(pick, turn)
    },
  })
  function step(what: Pick, turn: Turn): void {
    const r = now().roads[what.road]
    const was = work.at[mine(what.road)]
    if (!r || !was) return
    const way = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[turn] as [
      number,
      number,
    ]
    // Left is left on the screen, whichever way the field lies.
    const by: Peg = p().turned ? [way[1], 0 - way[0]] : way
    const to = stepped(now(), r, what.end, by, was)
    if (!to) {
      shop.play('back')
      return
    }
    shop.begun()
    changed(withAt(what.road, to))
    done(what.road)
  }
  stage.scope.addEventListener('keydown', (e: KeyboardEvent) => {
    const turn = {
      ArrowLeft: 'left',
      ArrowRight: 'right',
      ArrowUp: 'up',
      ArrowDown: 'down',
    }[e.key] as Turn | undefined
    if (!turn || !pick || !live()) return
    e.preventDefault()
    step(pick, turn)
  })
  function refresh(): void {
    if (!job) return
    keys({ roads: job.roads, at: show ? [] : rested(), pick, live: live() })
    draw()
    shop.people([])
  }

  // ── a finger ──
  const gripAt = (a: Spot): { readonly road: number; readonly end: 0 | 1 } | null =>
    gripUnder(now().roads, seen, p(), a)
  const roadAt = (a: Spot, built: boolean): number | null =>
    roadUnder(now().roads, seen, p(), a, built)
  const onField = (a: Point): boolean => {
    const { field: f } = p()
    return a.x > f.x && a.x < f.x + f.w && a.y > f.y && a.y < f.y + f.h
  }
  function take(road: number, end: 0 | 1 | 'all', a: Point, body = false): void {
    const was = work.at[mine(road)]
    const two = seen[road]
    if (!was || !two) return
    const from = end === 'all' ? a : two[end]
    const pegs = [p().at(was[0]), p().at(was[1])] as const
    const u = unit(...pegs)
    const past = (i: 0 | 1): number => {
      const by = (two[i].x - pegs[i].x) * u.x + (two[i].y - pegs[i].y) * u.y
      return i === 1 ? by : -by
    }
    held = {
      road,
      end,
      start: a,
      grab: body ? { x: 0, y: 0 } : { x: from.x - a.x, y: from.y - a.y },
      past: [past(0), past(1)],
      body,
      was,
      before: work,
      by: [0, 0],
      moved: false,
    }
  }
  const finger: Finger = {
    atOnce: true,
    down(a) {
      held = null
      if (!live() || !onField(a)) return
      const g = gripAt(a)
      if (g) take(g.road, g.end, a)
      else {
        const road = roadAt(a, false)
        const r = road === null ? null : now().roads[road]
        // A ray only turns, by any part of it.
        if (road !== null && r) take(road, r.sort === 'ray' ? 1 : 'all', a, r.sort === 'ray')
      }
      draw()
    },
    move(a) {
      const h = held
      if (!h || !live()) return
      if (!h.moved) {
        if (apart(a, h.start) < 4) return
        h.moved = true
        pick = null
        shop.play('lift')
        shop.begun()
      }
      const r = now().roads[h.road]
      const two = seen[h.road]
      if (!r || !two) return
      const { at: spot, back } = p()
      if (h.end === 'all') {
        const [u, v] = [back(h.start), back(a)]
        const to = slid(now(), r, [v[0] - u[0], v[1] - u[1]], h.was, h.by)
        h.by = to.by
        const next = withAt(h.road, to.to)
        if (!same(next, work)) changed(next)
        const over = (q: Peg): Spot =>
          spot([q[0] + to.shown[0] - to.by[0], q[1] + to.shown[1] - to.by[1]])
        seen[h.road] = [over(to.to[0]), over(to.to[1])]
      } else {
        const gone = apart(a, h.start)
        // A little over the finger, so that it isn't hidden by it.
        const lift = h.body ? 0 : Math.min(8, gone * 0.3)
        const to = { x: a.x + h.grab.x, y: a.y + h.grab.y - lift }
        const other = h.end === 0 ? 1 : 0
        const peg = spot(h.was[h.end])
        const foot = spot(h.was[other])
        // It goes from its own peg, as far as the finger does, and a small touch leaves it there. Only then the grip comes off the place where
        // it rested, until it is right where the road's end is.
        const rest = h.past[h.end]
        const k = p().k
        const left = 1 - clamp(gone / k - 0.5, 0, 1)
        const u = unit(foot, peg)
        const near = pulled(
          now(),
          r,
          h.end,
          back({ x: to.x - u.x * rest * left, y: to.y - u.y * rest * left }),
          h.was,
        )
        const stays = h.body && gone < k / 2
        const end = stays ? h.was[h.end] : near.to
        const next = withAt(h.road, h.end === 0 ? [end, h.was[1]] : [h.was[0], end])
        if (!same(next, work)) changed(next)
        const here = stays ? a : spot(near.shown)
        const v = unit(foot, here)
        const more = h.body ? 0 : rest * left
        // Neither goes past the other, or off the field.
        const clear = apart(foot, here) + more + h.past[other] > k * 0.6
        const on = (c: Spot, by: number): Spot => {
          const at = { x: c.x + v.x * by, y: c.y + v.y * by }
          return clear && onField(at) ? at : c
        }
        const pulledTo = on(here, more)
        const its = on(foot, -h.past[other])
        seen[h.road] = h.end === 0 ? [pulledTo, its] : [its, pulledTo]
      }
      stale = true
    },
    up(a) {
      const h = held
      held = null
      if (!live()) return
      if (h?.moved) {
        shop.play('peg')
        pick = null
        if (same(h.before, work)) refresh()
        else done(h.road)
        return
      }
      if (!onField(a)) return
      tapped(a, h)
    },
    cancel() {
      const h = held
      held = null
      if (!h || !job || show) return
      work = h.before
      settle()
      refresh()
    },
  }
  /** RC-03: a tap lights what is tapped, and the next one takes it to a peg. */
  function tapped(a: Point, h: Held | null): void {
    const on = h && { road: h.road, end: h.end }
    const grip = gripAt(a) !== null
    if (pick && !(on && grip)) {
      const r = now().roads[pick.road]
      const was = work.at[mine(pick.road)]
      if (r && was) {
        const { back } = p()
        const to = back(a)
        let two: readonly [Peg, Peg] | null
        if (pick.end === 'all') {
          const from = back(pick.from)
          two = shifted(now(), r, was, [Math.round(to[0] - from[0]), Math.round(to[1] - from[1])])
        } else {
          const peg = pulled(now(), r, pick.end, to, was).to
          two = pick.end === 0 ? [peg, was[1]] : [was[0], peg]
        }
        const { road } = pick
        pick = null
        // A second tap on the same spot of a road only puts it out.
        if (two && String(two) !== String(was)) {
          shop.begun()
          changed(withAt(road, two))
          done(road)
          return
        }
      }
      refresh()
      return
    }
    if (on) {
      const again = pick?.road === on.road && pick.end === on.end
      pick = again ? null : { ...on, from: a }
      shop.play('lift')
    } else if (roadAt(a, true) !== null && !shop.calm) {
      hop = 0.8
      shop.play('boing')
    }
    refresh()
    stage.wake()
  }

  return {
    begin(next, was) {
      job = next
      seed = Math.floor(shop.looks()() * 7)
      q = null
      page = null
      posts = null
      told = null
      work = readWork(was, next) ?? fresh(next)
      moved = !same(work, fresh(next))
      held = null
      pick = null
      show = null
      hop = 0
      glad = 0
      showG.replaceChildren()
      seen = []
    },
    opening: () => OPENINGS[now().level],
    foot: () => (job ? footOf(job) : REAL.foot),
    told: () => (job ? NAME.job(job, roads()) : ''),
    work: () => work,
    ready: () => standing().done,
    called: () => ({ submit: OPEN }),
    submit(): Judged {
      const j = now()
      held = null
      pick = null
      settle()
      show = makeShow({
        shop,
        layer: showG,
        scene: sceneNow,
        changed: () => {
          stale = true
        },
      })
      refresh()
      return { right: true, line: lineOf(j.level), steps: show.steps, told: NAME.all(roads()) }
    },
    finger,
    layout() {
      if (!job) return
      finger.cancel?.()
      q = null
      page = null
      posts = null
      told = null
      settle()
      refresh()
    },
    frame(dt, t) {
      if (!job) return false
      clock = t
      if (show) {
        const more = show.moving(t)
        if (stale || more === 'now') draw()
        return more !== 'no'
      }
      let going = false
      const to = rested()
      seen = seen.map((two, i) => {
        const end = to[i]
        if (!end || (held?.moved && held.road === i)) return two
        if (Math.max(apart(two[0], end[0]), apart(two[1], end[1])) < 0.3) return end
        going = true
        return [0, 1].map((e) => ({
          x: near(two[e as 0 | 1].x, end[e as 0 | 1].x, dt, 20),
          y: near(two[e as 0 | 1].y, end[e as 0 | 1].y, dt, 20),
        })) as unknown as Two
      })
      if (hop > 0) {
        hop = Math.max(0, hop - dt)
        going = true
      }
      if (glad > 0) {
        glad = Math.max(0, glad - dt)
        going = true
      }
      const idle = !shop.calm && shop.live()
      // By itself only smoke rises and eyes blink, and that is drawn ten times a second.
      const beat = Math.floor(t * 10)
      if (going || stale || (idle && beat !== beaten)) draw()
      beaten = beat
      return going || idle
    },
    hint() {
      const two = seen[FIRST.road]
      if (!job || held || !two || job.id !== ROUNDS.fixed[1]) return null
      return [two[FIRST.end], p().at(FIRST.to)]
    },
    rest() {
      if (held?.moved) finger.cancel?.()
      held = null
    },
  }
}

export const CREW: Kind<Job> = {
  name: 'Road Crew',
  keeper: ['elijah', 'Elijah'],
  cast: CAST,
  opening: OPENING,
  rounds: ROUNDS,
  fit,
  place,
  reads: (j, w) => readWork(w, j) !== null,
  learn: { lessons: LESSONS, art },
  story: { ...REAL, panels: REAL.panels.map((c, i) => ({ ...c, art: PICTURES[i] ?? '' })) },
  room,
  make,
}
