// Feed Barn up close (specs/stalls/w04-feed-barn.md): animals over their half doors, each with a trough and a sign that says how
// its dinner compares with somebody else's, and two piles of hay to serve from.
import { CAST } from '../../places/cogsworth/cast.js'
import { People } from '../../places/hearthbake/people.js'
import { ease, type Finger, type Key, type Point, type Step } from '../../town-games/stage.ts'
import type { Judged, Kind, Puppet, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { georgeAt, room } from './barn.ts'
import { art } from './lessons.ts'
import { order, plan, type Plan, type Tag } from './plan.ts'
import { REAL_ART } from './real.ts'
import {
  came,
  hangsOnGiven,
  ROUNDS,
  shown,
  wanted,
  wayTo,
  type Came,
  type Dinner,
} from './rounds.ts'
import {
  arrow,
  drawRow,
  drawSleep,
  drawTop,
  drawWhy,
  pile,
  thing,
  written,
  type Scene,
  type Show,
  type What,
} from './scene.ts'
import { BACKWARDS, footOf, LESSONS, NAME, OPENING, REAL, RESULT, timesOf } from './words.ts'

/** FE-06: so many dinners or tens, and so many single bales, in each trough that is to be filled. */
type Load = readonly [big: number, one: number]
interface Work {
  readonly in: readonly Load[]
}
const total = (d: Dinner, [big, one]: Load): number => big * d.many + one
function read(work: unknown, d: Dinner): Work | null {
  if (typeof work !== 'object' || work === null) return null
  const all = (work as { in?: unknown }).in
  if (!Array.isArray(all) || all.length !== wanted(d).length) return null
  const fits = (all as unknown[]).every(
    (v) =>
      Array.isArray(v) &&
      v.length === 2 &&
      v.every((n) => Number.isSafeInteger(n) && (n as number) >= 0) &&
      total(d, v as unknown as Load) <= d.room,
  )
  return fits ? { in: all as Load[] } : null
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
  const pileGs = groups(2)
  const [whyG, sleepG, topG, arrowG, heldG] = groups(5) as [
    SVGGElement,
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
  let work: Work = { in: [] }
  let picked: What | null = null
  /** `from`: the trough it came out of, or null for a pile. */
  let held: { what: What; from: number | null; at: Point; moved: boolean } | null = null
  let ended = false
  let got: readonly number[] = []
  let how: readonly Came[] = []
  let show = still(0)
  /** Seconds since a trough last had something put in, and since it last said no. */
  let land: number[] = []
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
    const [big, one] = work.in[k] ?? [0, 0]
    if (!held?.moved || held.from !== k) return [big, one]
    return held.what === 'big' ? [big - 1, one] : [big, one - 1]
  }

  function sceneNow(): Scene {
    const d = now()
    tags = tags.map((tag, k) => {
      const to = written(d, inside(k))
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
      if (g && g.parentNode?.lastElementChild !== g) pileGs[0]?.before(g)
    })
    const gone = ended ? ease(Math.min(1, show.ring * 2)) : 0
    pileGs.forEach((g, i) => {
      const what: What = i === 0 ? 'big' : 'one'
      put(g, gone >= 1 ? '' : pile(d, q, what, picked === what))
      g.setAttribute('transform', `translate(0 ${(gone * 170).toFixed(1)})`)
    })
    drawFirst()
    put(whyG, drawWhy(scene))
    put(sleepG, drawSleep(scene))
    put(topG, drawTop(scene))
    put(heldG, held?.moved ? thing(d, q, held.what, held.at) : '')
    off.hat = ended && scene.hat >= 0 && (show.hat[scene.hat] ?? 0) > 0
    off.flower = ended && scene.flower >= 0 && (show.hat[scene.flower] ?? 0) > 0
  }

  // ── the first move (SH-01) ──
  /**
   * From the pile of dinners or tens to the trough nearest to it, or a single bale where that needs less: it is never a move
   * the player has to take back.
   */
  function firstMove(): { what: What; k: number } {
    const d = now()
    const k = wanted(d).length - 1
    return { what: (d.eaters[wanted(d)[k] ?? 0]?.n ?? 0) >= d.many ? 'big' : 'one', k }
  }
  const HOPS = 9
  /** The pile hops, and an arrow goes up from it into the trough; after a while both stand still. */
  function drawFirst(): void {
    if (shows === null || !round || ended) {
      put(arrowG, '')
      return
    }
    const q = p()
    const { what, k } = firstMove()
    const i = what === 'big' ? 0 : 1
    const row = q.rows[wanted(round)[k] ?? 0]
    const from = q.piles[i]
    if (!row) return
    const hop = shop.calm || shows >= HOPS ? 0 : Math.abs(Math.sin(shows * 3.4))
    const tip = row.y - q.bale.h * 0.34
    // Beside the tags of the pile, and under the trough, never under a door.
    const x = Math.max(from.x + from.w * (what === 'big' ? 0.2 : 0.5), q.x + 30)
    put(arrowG, arrow(Math.max(58, from.y + 26 - tip)))
    arrowG.setAttribute('transform', `translate(${x.toFixed(1)} ${(tip + 9 - hop * 9).toFixed(1)})`)
    pileGs[i]?.setAttribute('transform', `translate(0 ${(-hop * 5).toFixed(1)})`)
  }

  // ── keys ──
  const pileKeys: readonly (readonly [What, Key])[] = (['big', 'one'] as const).map((what) => [
    what,
    stage.key('', () => {
      tapPile(what)
    }),
  ])
  const troughKeys: Key[] = [0, 1].map((k) =>
    stage.key('', () => {
      if (!shop.live() || !round || ended) return
      if (picked) add(k, picked)
      else takeLast(k)
    }),
  )
  const nameOf = (what: What): string => (what === 'big' ? NAME.big(now()) : NAME.one)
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
    pileKeys.forEach(([what, key], i) => {
      const r = q.piles[i as 0 | 1]
      key.node.hidden = ended
      key.at(r.x, r.y, r.w, r.h)
      key.on(live)
      key.pressed(picked === what)
      key.name(picked === what ? NAME.putBack(nameOf(what)) : nameOf(what))
    })
    const all = wanted(d)
    troughKeys.forEach((key, k) => {
      const i = all[k]
      key.node.hidden = ended || i === undefined
      if (i === undefined) return
      const r = troughAt(q, k)
      key.at(r.x, r.y, r.w, r.h)
      const load = work.in[k] ?? [0, 0]
      const some = total(d, load) > 0
      key.on(live && (picked !== null || some))
      key.name((picked ? NAME.add : some ? NAME.less : NAME.trough)(d, i, ...load))
    })
  }
  function refresh(): void {
    placeKeys()
    draw()
    shop.people([])
  }

  // ── moves ──
  const eater = (k: number): number => wanted(now())[k] ?? 0
  function change(k: number, by: Load): void {
    const load = work.in[k]
    if (!load) return
    const next: Load = [load[0] + by[0], load[1] + by[1]]
    shows = null
    work = { in: work.in.map((v, j) => (j === k ? next : v)) }
    refresh()
    shop.changed()
    shop.say(NAME.now(now(), eater(k), ...next))
    stage.wake()
  }
  const one = (what: What, sign = 1): Load => (what === 'big' ? [sign, 0] : [0, sign])
  const fits = (k: number, what: What): boolean =>
    total(now(), inside(k)) + total(now(), one(what)) <= now().room
  function shake(k: number): void {
    no[k] = 0
    shop.play('wobble')
    shop.say(NAME.full(now(), eater(k)))
    refresh()
    stage.wake()
  }
  function add(k: number, what: What): void {
    if (!fits(k, what)) {
      shake(k)
      return
    }
    land[k] = 0
    shop.play(what === 'big' ? 'thump' : 'pack')
    change(k, one(what))
  }
  function takeLast(k: number): void {
    const [big, few] = work.in[k] ?? [0, 0]
    if (big + few === 0) return
    shop.play('back')
    change(k, one(few > 0 ? 'one' : 'big', -1))
  }
  function tapPile(what: What): void {
    if (!shop.live() || !round || ended) return
    if (picked === what) {
      picked = null
      shop.play('back')
    } else {
      picked = what
      shows = null
      shop.play('lift')
      shop.begun()
      shop.say(NAME.held(nameOf(what)))
    }
    refresh()
  }
  const within = (r: Rect, a: Point, by = 0): boolean =>
    a.x > r.x - by && a.x < r.x + r.w + by && a.y > r.y - by && a.y < r.y + r.h + by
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
  /** What lies in a trough at a point, and whether it is the last thing there. */
  function hayAt(k: number, a: Point): { what: What; last: boolean } | null {
    const q = p()
    if (!within(troughAt(q, k), a, 4)) return null
    const d = now()
    const load = work.in[k] ?? [0, 0]
    const sum = total(d, load)
    if (sum === 0) return null
    const [big, few] = load
    const at = (a.x - q.x) / q.bale.w
    // The last thing is never less than a finger wide.
    const size = few > 0 ? 1 : d.many
    const mid = sum - size / 2
    const reach = Math.max(size / 2, (24 * q.dp) / q.bale.w)
    if (Math.abs(at - mid) <= reach) return { what: few > 0 ? 'one' : 'big', last: true }
    if (at < 0 || at > sum) return null
    return { what: at < big * d.many ? 'big' : 'one', last: false }
  }
  const finger: Finger = {
    down(a) {
      held = null
      if (!shop.live() || !round || ended) return
      const q = p()
      const i = q.piles.findIndex((r) => within(r, a, 10))
      if (i >= 0) {
        held = { what: i === 0 ? 'big' : 'one', from: null, at: a, moved: false }
        return
      }
      const k = rowAt(a)
      const hay = k === null ? null : hayAt(k, a)
      if (hay) held = { what: hay.what, from: k, at: a, moved: false }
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
        if (h.from === to) {
          // Back where it was.
          shop.play('back')
          refresh()
          return
        }
        if (to !== null && !fits(to, h.what)) {
          shake(to)
          return
        }
        if (h.from !== null) {
          if (to === null) shop.play('back')
          change(h.from, one(h.what, -1))
        }
        if (to !== null) add(to, h.what)
        return
      }
      if (far) {
        refresh()
        return
      }
      // A tap. With something in hand, a row is where it goes.
      if (h && h.from === null) {
        tapPile(h.what)
        return
      }
      const k = rowAt(a)
      if (picked) {
        if (k !== null) add(k, picked)
        else {
          picked = null
          shop.play('back')
          refresh()
        }
        return
      }
      if (k !== null && hayAt(k, a)?.last) takeLast(k)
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
      work = read(was, next) ?? { in: Array.from({ length: count }, (): Load => [0, 0]) }
      held = picked = null
      ended = false
      got = []
      how = []
      show = still(count)
      land = Array.from({ length: count }, () => 1)
      no = Array.from({ length: count }, () => 1)
      tags = work.in.map((l) => {
        const text = written(next, l)
        return { from: text, to: text, t: 1 }
      })
      shows = work.in.every((l) => total(next, l) === 0) ? 0 : null
      snore = 0
      blink = -1
      off.hat = off.flower = false
    },
    opening: () => (round && hangsOnGiven(round) ? BACKWARDS : OPENING),
    foot: () => (round ? footOf(timesOf(round)) : REAL.foot),
    told: () => (round ? NAME.job(round) : ''),
    work: () => work,
    ready: () => {
      const d = round
      return d !== null && work.in.length > 0 && work.in.every((l) => total(d, l) > 0)
    },
    submit(): Judged {
      const d = now()
      held = picked = null
      shows = null
      const all = wanted(d)
      got = work.in.map((l) => total(d, l))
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
      const q = p()
      const { what, k } = firstMove()
      const row = q.rows[wanted(round)[k] ?? -1]
      const from = q.piles[what === 'big' ? 0 : 1]
      if (!row || work.in.some((l) => l[0] + l[1] > 0)) return null
      return [
        { x: from.x + from.w / 2, y: from.y + from.h * 0.4 },
        { x: q.x + (q.bale.w * (what === 'big' ? round.many : 1)) / 2, y: row.y - q.bale.h / 2 },
      ]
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
  learn: { lessons: LESSONS, art },
  story: {
    ...REAL,
    panels: REAL.panels.map((panel, i) => ({ ...panel, art: REAL_ART[i] ?? '' })),
  },
  room,
  make,
}
