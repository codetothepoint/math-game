// Feed Barn up close (specs/stalls/w04-feed-barn.md): animals over their half doors, each with a trough and a sign that says how
// its dinner compares with somebody else's, and a row of bundles to serve from.
import { CAST } from '../../places/cogsworth/cast.js'
import { People } from '../../places/hearthbake/people.js'
import { ease, type Finger, type Key, type Point, type Step } from '../../town-games/stage.ts'
import type { Judged, Kind, Puppet, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { georgeAt, room } from './barn.ts'
import { art } from './lessons.ts'
import { order, plan, type Plan, type Tag } from './plan.ts'
import { REAL_ART } from './real.ts'
import {
  bundlesOf,
  came,
  hangsOnGiven,
  ROUNDS,
  shown,
  TEN,
  wanted,
  wayTo,
  type Came,
  type Dinner,
} from './rounds.ts'
import {
  arrow,
  bundleAt,
  drawRow,
  drawSleep,
  drawTop,
  drawWhy,
  shelves,
  thing,
  total,
  written,
  type Load,
  type Scene,
  type Show,
} from './scene.ts'
import { BACKWARDS, footOf, LESSONS, NAME, OPENING, REAL, RESULT, timesOf } from './words.ts'

/** What lies in each trough that is to be filled. A build before this one kept something else, under the name `in`. */
interface Work {
  readonly troughs: readonly Load[]
}
/** FE-04: the tens lie before the rest. */
const inOrder = (load: Load): Load => [
  ...load.filter((n) => n === TEN),
  ...load.filter((n) => n !== TEN),
]
function read(work: unknown, d: Dinner): Work | null {
  if (typeof work !== 'object' || work === null) return null
  const all = (work as { troughs?: unknown }).troughs
  if (!Array.isArray(all) || all.length !== wanted(d).length) return null
  const sizes = bundlesOf(d)
  const fits = (all as unknown[]).every(
    (v) =>
      Array.isArray(v) && v.every((n) => sizes.includes(n as number)) && total(v as Load) <= d.room,
  )
  return fits ? { troughs: (all as Load[]).map(inOrder) } : null
}

/** What a hungry animal has had off George. He is one person, whichever window he is seen in. */
const off = { hat: false, flower: false }
const puppet: Puppet = {
  CAST: People.CAST,
  draw(c, look, pose) {
    const { hat, flower, ...rest } = look
    People.draw(
      c,
      {
        ...rest,
        ...(off.hat || !hat ? {} : { hat }),
        ...(off.flower || !flower ? {} : { flower }),
      } as typeof look,
      pose,
    )
  },
}

const still = (count: number): Show => {
  const none = (): number[] => Array.from({ length: count }, () => 0)
  return {
    ring: 0,
    eat: none(),
    look: none(),
    back: none(),
    burp: none(),
    sign: none(),
    hat: none(),
    slide: none(),
    sneeze: none(),
    move: 0,
    copies: 0,
    under: 0,
    math: 0,
  }
}

function make(shop: Shop): ShopGame<Dinner> {
  const { stage } = shop
  const groups = (n: number, parent?: Element): SVGGElement[] =>
    Array.from({ length: n }, () => stage.group(parent))
  const rowGs = groups(3).map((g) => ({ g, parts: groups(5, g) }))
  // Behind the bundles, so that it comes up between two of them.
  const arrowG = stage.group()
  const shelfG = stage.group()
  const bundleGs = groups(6)
  const [whyG, sleepG, topG, heldG] = groups(4) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  /** A layer is only drawn again when something in it is different. */
  const drawn = new WeakMap<Element, string>()
  function put(g: Element | undefined, svg: string): void {
    if (!g || drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }

  let round: Dinner | null = null
  let work: Work = { troughs: [] }
  /** How many bales what is in hand has. */
  let picked: number | null = null
  /** `from`: the trough it came out of and its place there, or null for a new one. */
  let held: {
    n: number
    from: { k: number; i: number } | null
    at: Point
    moved: boolean
  } | null = null
  let ended = false
  let got: readonly number[] = []
  let how: readonly Came[] = []
  let show = still(0)
  /** Seconds since a trough last had something put in, and since it last said no. */
  let land: number[] = []
  let newest: number[] = []
  let no: number[] = []
  /** What stands on each trough's tag, and what stood there before: a sign beside it makes room. */
  let tags: Tag[] = []
  /** Seconds the first move has been shown for, or null once the player has made one. */
  let shows: number | null = null
  let blink = -1
  let snore = 0
  let stale = false

  const now = (): Dinner => {
    if (!round) throw new Error('no round')
    return round
  }
  const p = (why = 0): Plan => plan(shop.at(), now(), got, why, tags)
  /** What is in a trough as it is seen: without what is in the hand. */
  const inside = (k: number): Load => {
    const load = work.troughs[k] ?? []
    const out = held?.moved && held.from?.k === k ? held.from.i : -1
    return out < 0 ? load : load.filter((_, i) => i !== out)
  }

  function sceneNow(): Scene {
    const d = now()
    tags = tags.map((tag, k) => {
      const to = written(inside(k))
      return to === tag.to ? tag : { from: tag.to, to, t: shop.calm ? 1 : 0 }
    })
    const q = p(ease(show.move))
    const all = wanted(d)
    const hungry = how.flatMap((h, k) => (h === 'short' ? [k] : []))
    return {
      d,
      q,
      show,
      ended,
      got,
      how,
      all,
      hero: ended ? shown(d, got) : -1,
      loads: all.map((_, k) => inside(k)),
      snore: shop.calm ? 0.8 : snore,
      eager: !ended && (picked !== null || held?.moved === true),
      blink,
      land,
      newest,
      no,
      /** Who gets the hat, and who only finds the flower (§3). */
      hat: hungry[0] ?? -1,
      flower: hungry[1] ?? -1,
      layout: shop.at(),
      calm: shop.calm,
    }
  }
  function draw(): void {
    stale = false
    const scene = sceneNow()
    const { d, q } = scene
    rowGs.forEach(({ parts }, i) => {
      const s = i < d.eaters.length ? drawRow(scene, i) : []
      parts.forEach((g, j) => {
        put(g, s[j] ?? '')
      })
    })
    // The lower rows stand in front.
    const stands = order(d, ended && show.move > 0.5, got)
    stands.forEach((i) => {
      const g = rowGs[i]?.g
      if (g && g.parentNode?.lastElementChild !== g) arrowG.before(g)
    })
    const gone = ended ? ease(Math.min(1, show.ring * 2)) : 0
    const down = `translate(0 ${(gone * 210).toFixed(1)})`
    put(shelfG, gone >= 1 ? '' : shelves(q))
    shelfG.setAttribute('transform', down)
    bundleGs.forEach((g, i) => {
      const it = q.bundles[i]
      put(g, !it || gone >= 1 ? '' : bundleAt(q, it, picked === it.n))
      g.setAttribute('transform', down)
    })
    drawFirst()
    put(whyG, drawWhy(scene))
    put(sleepG, drawSleep(scene))
    put(topG, drawTop(scene))
    put(heldG, held?.moved ? thing(q, held.n, held.at) : '')
    off.hat = ended && scene.hat >= 0 && (show.hat[scene.hat] ?? 0) > 0
    off.flower = ended && scene.flower >= 0 && (show.hat[scene.flower] ?? 0) > 0
  }

  // ── the first move (SH-01) ──
  /** FE-08: from the middle of the row of bundles up into the nearest trough that is empty. Which bundle, it never says. */
  function firstMove(q: Plan): { from: Point; to: Point } | null {
    const all = wanted(now())
    const k = work.troughs.findLastIndex((load) => load.length === 0)
    const row = q.rows[all[k] ?? -1]
    if (!row) return null
    const x = Math.max(q.middle.x, q.x + 30)
    return { from: { x, y: q.middle.y }, to: { x, y: row.y - q.bale.h * 0.34 } }
  }
  const HOPS = 9
  /** Seconds from one bundle's hop to the next one's, how long each takes, and the wait before they start again. */
  const [NEXT, HOP, WAIT] = [0.16, 0.42, 1.1]
  /** The bundles hop in turn, and an arrow goes up from the row into the trough; after a while all of it stands still. */
  function drawFirst(): void {
    if (shows === null || !round || ended) {
      put(arrowG, '')
      return
    }
    const q = p()
    const way = firstMove(q)
    if (!way) return
    const t = shop.calm || shows >= HOPS ? null : shows
    const up = t === null ? 0 : Math.abs(Math.sin(t * 3.4))
    put(arrowG, arrow(Math.max(40, way.from.y - way.to.y)))
    arrowG.setAttribute(
      'transform',
      `translate(${way.to.x.toFixed(1)} ${(way.to.y + 9 - up * 9).toFixed(1)})`,
    )
    const lap = NEXT * q.bundles.length + HOP + WAIT
    bundleGs.forEach((g, i) => {
      const u = t === null ? 0 : ((t % lap) - i * NEXT) / HOP
      const hop = u > 0 && u < 1 ? Math.sin(u * Math.PI) * 11 : 0
      g.setAttribute('transform', `translate(0 ${(-hop).toFixed(1)})`)
    })
  }

  // ── keys ──
  const bundleKeys: readonly Key[] = bundleGs.map((_, i) =>
    stage.key('', () => {
      const n = round ? bundlesOf(round)[i] : undefined
      if (n !== undefined) tapBundle(n)
    }),
  )
  const troughKeys: Key[] = [0, 1].map((k) =>
    stage.key('', () => {
      if (!shop.live() || !round || ended) return
      if (picked !== null) add(k, picked)
      else takeLast(k)
    }),
  )
  /** The trough itself, as big as a finger. */
  function troughAt(q: Plan, k: number): Rect {
    const row = q.rows[wanted(now())[k] ?? 0]
    const h = Math.max(48 * q.dp, q.bale.h + 34)
    return { x: q.x - 12, y: (row?.y ?? 0) + 18 - h, w: q.long + 24, h }
  }
  function placeKeys(): void {
    const d = now()
    const q = p()
    const live = shop.live() && !ended
    bundleKeys.forEach((key, i) => {
      const it = q.bundles[i]
      key.node.hidden = ended || !it
      if (!it) return
      const { x, y, w, h } = it.at
      const name = NAME.bundle(it.n)
      key.at(x, y, w, h)
      key.on(live)
      key.pressed(picked === it.n)
      key.name(picked === it.n ? NAME.putBack(name) : name)
    })
    const all = wanted(d)
    troughKeys.forEach((key, k) => {
      const i = all[k]
      key.node.hidden = ended || i === undefined
      if (i === undefined) return
      const r = troughAt(q, k)
      key.at(r.x, r.y, r.w, r.h)
      const load = work.troughs[k] ?? []
      const some = load.length > 0
      key.on(live && (picked !== null || some))
      key.name((picked ? NAME.add : some ? NAME.less : NAME.trough)(d, i, load))
    })
  }
  function refresh(): void {
    placeKeys()
    draw()
    shop.people([])
  }

  // ── moves ──
  const eater = (k: number): number => wanted(now())[k] ?? 0
  function change(k: number, next: Load): void {
    shows = null
    work = { troughs: work.troughs.map((v, j) => (j === k ? next : v)) }
    refresh()
    shop.changed()
    shop.say(NAME.now(now(), eater(k), next))
    stage.wake()
  }
  const fits = (k: number, n: number): boolean => total(inside(k)) + n <= now().room
  function shake(k: number): void {
    no[k] = 0
    shop.play('wobble')
    shop.say(NAME.full(now(), eater(k)))
    refresh()
    stage.wake()
  }
  function add(k: number, n: number): void {
    if (!fits(k, n)) {
      shake(k)
      return
    }
    const load = work.troughs[k] ?? []
    const next = inOrder([...load, n])
    land[k] = 0
    newest[k] = next.lastIndexOf(n)
    shop.play(n > 3 ? 'thump' : 'pack')
    change(k, next)
  }
  function takeOut(k: number, i: number): void {
    newest[k] = -1
    change(
      k,
      (work.troughs[k] ?? []).filter((_, j) => j !== i),
    )
  }
  function takeLast(k: number): void {
    const load = work.troughs[k] ?? []
    if (load.length === 0) return
    shop.play('back')
    takeOut(k, load.length - 1)
  }
  function tapBundle(n: number): void {
    if (!shop.live() || !round || ended) return
    if (picked === n) {
      picked = null
      shop.play('back')
    } else {
      picked = n
      shows = null
      shop.play('lift')
      shop.begun()
      shop.say(NAME.held(NAME.bundle(n)))
    }
    refresh()
  }
  const within = (r: Rect, a: Point, by = 0): boolean =>
    a.x > r.x - by && a.x < r.x + r.w + by && a.y > r.y - by && a.y < r.y + r.h + by
  /** FE-04: the whole shelf is live. Between two bundles a finger takes the nearer one, or the smaller of two as near. */
  function bundleUnder(a: Point): number | null {
    const { bundles, dp } = p()
    const under = (by: number): Plan['bundles'] =>
      bundles.filter(({ at }) => a.y > at.y - by && a.y < at.y + at.h + by)
    const line = under(0).length > 0 ? under(0) : under(3 * dp)
    const far = ({ at }: Plan['bundles'][number]): number =>
      Math.max(at.x - a.x, a.x - at.x - at.w, 0)
    // Past either end of it there is only as much as a bundle has by itself.
    const [first, last] = [line[0]?.at, line.at(-1)?.at]
    if (!first || !last || a.x <= first.x - 3 * dp || a.x >= last.x + last.w + 3 * dp) return null
    return line.reduce((best, b) => (far(b) < far(best) - 0.5 ? b : best)).n
  }
  /** Whose row a point is in: the door and the sign count as well as the trough. */
  function rowAt(a: Point): number | null {
    const q = p()
    if (a.x < q.play.x - 20) return null
    const k = wanted(now()).findIndex((i) => {
      const row = q.rows[i]
      return row && a.y > row.top && a.y < row.top + row.h
    })
    return k < 0 ? null : k
  }
  /** What lies in a trough at a point: its place there. */
  function hayAt(k: number, a: Point): number | null {
    const q = p()
    if (!within(troughAt(q, k), a, 4)) return null
    const load = work.troughs[k] ?? []
    const last = load.at(-1)
    if (last === undefined) return null
    const at = (a.x - q.x) / q.bale.w
    // The last thing is never less than a finger wide.
    const mid = total(load) - last / 2
    if (Math.abs(at - mid) <= Math.max(last / 2, (24 * q.dp) / q.bale.w)) return load.length - 1
    let end = 0
    const i = load.findIndex((n) => at < (end += n))
    return at < 0 || i < 0 ? null : i
  }
  const finger: Finger = {
    down(a) {
      held = null
      if (!shop.live() || !round || ended) return
      const bundle = bundleUnder(a)
      if (bundle !== null) {
        held = { n: bundle, from: null, at: a, moved: false }
        return
      }
      const k = rowAt(a)
      const i = k === null ? null : hayAt(k, a)
      const n = work.troughs[k ?? -1]?.[i ?? -1]
      if (k !== null && i !== null && n !== undefined)
        held = { n, from: { k, i }, at: a, moved: false }
    },
    move(a) {
      if (!held) return
      if (!held.moved) {
        held.moved = true
        picked = null
        shows = null
        shop.play('lift')
        shop.begun()
        placeKeys()
      }
      held.at = a
      stale = true
    },
    up(a, far) {
      const h = held
      held = null
      if (!shop.live() || !round || ended) return
      if (h?.moved && far) {
        const to = rowAt(a)
        if (to === (h.from?.k ?? null)) {
          // Back where it was.
          shop.play('back')
          refresh()
          return
        }
        if (to !== null && !fits(to, h.n)) {
          shake(to)
          return
        }
        if (h.from) {
          if (to === null) shop.play('back')
          takeOut(h.from.k, h.from.i)
        }
        if (to !== null) add(to, h.n)
        return
      }
      if (far) {
        refresh()
        return
      }
      // A tap. With something in hand, a row is where it goes.
      if (h && h.from === null) {
        tapBundle(h.n)
        return
      }
      const k = rowAt(a)
      if (picked !== null) {
        if (k !== null) add(k, picked)
        else {
          picked = null
          shop.play('back')
          refresh()
        }
        return
      }
      if (k !== null && hayAt(k, a) === (work.troughs[k]?.length ?? 0) - 1) takeLast(k)
    },
    cancel() {
      if (!held && picked === null) return
      held = null
      picked = null
      if (round && !ended) refresh()
    },
  }

  /** Now and then one of them blinks. */
  function blinks(): void {
    if (shop.calm) return
    stage.scope.setTimeout(
      () => {
        if (round && !ended) {
          blink = Math.floor(Math.random() * round.eaters.length)
          stale = true
          stage.wake()
          stage.scope.setTimeout(() => {
            blink = -1
            stale = true
            stage.wake()
          }, 140)
        }
        blinks()
      },
      1500 + Math.random() * 2200,
    )
  }
  blinks()

  return {
    begin(next, was) {
      round = next
      const count = wanted(next).length
      work = read(was, next) ?? { troughs: Array.from({ length: count }, (): Load => []) }
      held = picked = null
      ended = false
      got = []
      how = []
      show = still(count)
      land = Array.from({ length: count }, () => 1)
      newest = Array.from({ length: count }, () => -1)
      no = Array.from({ length: count }, () => 1)
      tags = work.troughs.map((l) => {
        const text = written(l)
        return { from: text, to: text, t: 1 }
      })
      shows = work.troughs.every((l) => l.length === 0) ? 0 : null
      snore = 0
      blink = -1
      off.hat = off.flower = false
    },
    opening: () => (round && hangsOnGiven(round) ? BACKWARDS : OPENING),
    foot: () => (round ? footOf(timesOf(round)) : REAL.foot),
    told: () => (round ? NAME.job(round) : ''),
    work: () => work,
    ready: () => round !== null && work.troughs.every((l) => l.length > 0),
    submit(): Judged {
      const d = now()
      held = picked = null
      shows = null
      const all = wanted(d)
      got = work.troughs.map(total)
      how = got.map((g, k) => came(g, d.eaters[all[k] ?? 0]?.n ?? 0))
      ended = true
      show = still(all.length)
      placeKeys()
      const { steps, step, at } = script(shop, () => {
        stale = true
      })
      step(0.4, (k) => (show.ring = k))
      steps.push({
        at: 0.05,
        sound: () => {
          shop.play('bell')
        },
      })
      at.t = 0.7
      const set = (list: keyof Show, k: number) => (v: number) => {
        ;(show[list] as number[])[k] = v
      }
      how.forEach((h, k) => {
        const eats = Math.min(got[k] ?? 0, d.eaters[all[k] ?? 0]?.n ?? 0)
        const lasts = Math.min(1.45, 0.6 + eats * 0.035)
        for (let bite = 0.12; bite < lasts - 0.1; bite += 0.24)
          steps.push({
            at: at.t + bite,
            sound: () => {
              shop.play('dig')
            },
          })
        step(lasts, set('eat', k))
        at.t += lasts
        if (h === 'short') {
          step(0.5, set('look', k), 'creak')
          at.t += 0.5
          step(0.3, set('back', k))
          at.t += 0.2
          step(0.6, set('sign', k), 'snap', 'gulp')
          at.t += 0.62
          // By the third there would be nothing left of him: there never are three.
          step(0.6, set('hat', k), 'flap', 'gulp')
          at.t += 0.75
        } else if (h === 'over') {
          step(0.3, set('back', k))
          at.t += 0.25
          step(0.75, set('slide', k), 'tumble')
          at.t += 0.85
          step(0.6, set('sneeze', k), 'sneeze')
          at.t += 0.7
        } else {
          step(0.3, set('back', k))
          at.t += 0.25
          step(0.6, set('burp', k), 'hiccup')
          at.t += 0.65
        }
      })
      const right = how.every((h) => h === 'just')
      if (right)
        steps.push({
          at: at.t,
          sound: () => {
            shop.play('shine')
          },
        })
      at.t += right ? 0.5 : 0.2
      step(0.5, (k) => (show.move = k), 'slide')
      at.t += 0.5
      const way = wayTo(d, shown(d, got))
      const copies = way.cut ? 1 : way.sign.by === 'times' ? way.sign.n : 2
      const each = Math.min(0.42, 1.5 / copies)
      step(each * copies, (k) => (show.copies = k * copies))
      for (let i = 0; i < copies; i++)
        steps.push({
          at: at.t + i * each,
          sound: () => {
            shop.play('card')
          },
        })
      at.t += each * copies
      if (!right) step(0.3, (k) => (show.under = k), 'peg')
      step(0.35, (k) => (show.math = k), 'write')
      return {
        right,
        line: right
          ? RESULT.right
          : RESULT[how.find((h) => h !== 'just') === 'over' ? 'over' : 'short'],
        steps,
        told: NAME.end(d, got),
      }
    },
    finger,
    layout() {
      held = null
      refresh()
    },
    frame(dt) {
      if (!round) return false
      let going = false
      const on = (list: number[], until: number): number[] =>
        list.map((t) => {
          if (t >= until) return t
          going = true
          return t + dt
        })
      land = on(land, 0.35)
      no = on(no, 0.6)
      tags = tags.map((tag) => {
        if (tag.t >= 1) return tag
        going = true
        return { ...tag, t: Math.min(1, tag.t + dt / 0.16) }
      })
      // They snore for a while, and then so softly that nothing moves.
      const sleeps = ended && show.burp.some((v) => v >= 1) && !shop.calm && snore < 9
      if (sleeps) snore += dt
      const hops = shows !== null && !ended && !shop.calm && shows < HOPS
      if (hops) shows = (shows ?? 0) + dt
      if (going || stale) draw()
      else if (hops) drawFirst()
      else if (sleeps) put(sleepG, drawSleep(sceneNow()))
      return going || sleeps || hops
    },
    hint() {
      if (!round || held || picked !== null) return null
      if (work.troughs.some((l) => l.length > 0)) return null
      const way = firstMove(p())
      return way && [way.from, way.to]
    },
    rest() {
      finger.cancel?.()
    },
  }
}

/** A result's steps, put one after another from `at.t` on. */
function script(shop: Shop, drew: () => void) {
  const steps: Step[] = []
  const at = { t: 0.05 }
  const step = (
    lasts: number,
    set: (t: number) => void,
    ...sounds: readonly Parameters<Shop['play']>[0][]
  ): void => {
    const begin = at.t
    steps.push({
      at: begin,
      for: lasts,
      show: (k) => {
        set(k)
        drew()
      },
    })
    sounds.forEach((name, i) => {
      steps.push({
        at: begin + (i / Math.max(1, sounds.length)) * lasts,
        sound: () => {
          shop.play(name)
        },
      })
    })
  }
  return { steps, step, at }
}

export const FEED: Kind<Dinner> = {
  name: 'Feed Barn',
  keeper: ['george', 'George'],
  cast: CAST,
  puppet,
  // The frame's own place for him is behind Again on a narrow phone.
  stand: georgeAt,
  opening: OPENING,
  rounds: ROUNDS,
  reads: (d, work) => read(work, d) !== null,
  learn: { lessons: LESSONS, art },
  story: {
    ...REAL,
    panels: REAL.panels.map((panel, i) => ({ ...panel, art: REAL_ART[i] ?? '' })),
  },
  room,
  make,
}
