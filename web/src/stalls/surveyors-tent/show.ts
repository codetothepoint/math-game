// What comes of a round of Surveyor's Tent (specs/stalls/w04-surveyors-tent.md §3): the dog runs to where the strings cross and digs, the mole goes
// where it was told, and then the compass lies where the player's work and the list part.
import { path } from '../../town-games/draw.ts'
import { ease, lerp, type Step } from '../../town-games/stage.ts'
import type { Effect } from '../../sound/clips.ts'
import type { Shop } from '../shop/kind.ts'
import { result } from './card.ts'
import { dial, marks as ring, sweep } from './compass.ts'
import { dig, peek, run, sit, spin } from './dog.ts'
import { beside, crossings, reach, string } from './field.ts'
import { barn, chest, clods, GOODS, hole, JUNK, shine, type Good, type Junk } from './finds.ts'
import { landmark } from './landmarks.ts'
import { along, apart, bigOf, cross, OUT, type Spot } from './lay.ts'
import { mole, mound, type Pose } from './mole.ts'
import { at, n, see, STRING, STRING_DARK } from './pen.ts'
import type { Plan } from './plan.ts'
import { pulls, seenChest, writes, written, type Find, type Verdict, type Work } from './rounds.ts'

export interface Showing {
  readonly steps: readonly Step[]
  draw(): void
  /** Whether anything goes on moving by itself. */
  moving(t: number): boolean
}
export interface Given {
  readonly shop: Shop
  readonly layer: SVGGElement
  readonly find: Find
  readonly work: Work
  readonly verdict: Verdict
  readonly plan: () => Plan
  /** The grass, and the strings that were laid already. */
  readonly ground: () => string
  changed(): void
}
const GOOD: Readonly<Record<Good, Effect>> = {
  frog: 'ribbit',
  cake: 'clap',
  chest: 'creak',
  teapot: 'squeak',
  jack: 'boing',
  duck: 'quack',
  snowman: 'shine',
  gold: 'coin',
}
const BAD: Readonly<Record<Junk, Effect>> = {
  boot: 'clack',
  turnip: 'thump',
  worm: 'yawn',
  gnome: 'ding',
}

/** One place that is dug up. */
interface Pit {
  /** Which two strings cross there, so that it goes with them when the window changes. */
  readonly pair: readonly [number, number]
  /** The chest that is there, or -1. */
  readonly chest: number
  readonly good: Good
  readonly junk: Junk
  hole: number
  up: number
  open: number
  out: number
}
type Doing = 'none' | 'run' | 'dig' | 'sit' | 'spin'

/** Where the two directions that were written cross, or null where they don't, in the field (SV-18). */
export function told(p: Plan, f: Find, w: Work): Spot | null {
  const all = f.marks.flatMap((_, i) => {
    const d = writes(f, i) ? w.wrote[i] : f.job === 'mixed' && i === 0 ? written(f, i) : null
    return typeof d === 'number' ? [[i, d] as const] : []
  })
  const [a, b] = all
  const [from, to] = [p.marks[a?.[0] ?? -1], p.marks[b?.[0] ?? -1]]
  if (!a || !b || !from || !to) return null
  const x = cross(from, a[1], to, b[1])
  if (!x || x[0] < p.mark || x[1] < p.mark) return null
  const spot = along(from, a[1], x[0])
  const { field: q } = p
  return spot.x < q.x + 24 ||
    spot.x > q.x + q.w - 24 ||
    spot.y < q.y + 30 ||
    spot.y > q.y + q.h - 10
    ? null
    : spot
}

export function makeShow(g: Given): Showing {
  const { shop, find: f, work, verdict: v, layer } = g
  const random = shop.looks()
  const some = <T>(all: readonly T[], not?: T): T => {
    const from = all.filter((a) => a !== not)
    return from[Math.floor(random() * from.length)] ?? (all[0] as T)
  }
  const goods = Object.keys(GOODS) as Good[]
  const junks = Object.keys(JUNK) as Junk[]
  const first = some(goods)
  const second = some(goods, first)
  const old = some(junks)
  const seen = seenChest(f)
  const steps: Step[] = []
  const step = (
    from: number,
    lasts: number,
    set: (t: number) => void,
    ...sounds: readonly Effect[]
  ): void => {
    steps.push({
      at: from,
      for: lasts,
      show: (t) => {
        set(t)
        g.changed()
      },
      ...(sounds.length
        ? {
            sound: () => {
              for (const s of sounds) shop.play(s)
            },
          }
        : {}),
    })
  }

  // ── what there is to dig ──
  const pits: Pit[] = crossings(g.plan(), work.at)
    .map(({ pair }): Pit => {
      const [i, j] = pair
      const c = (f.marks[i]?.to ?? []).findIndex(
        (d, k) => k !== seen && d !== null && d === work.at[i] && f.marks[j]?.to[k] === work.at[j],
      )
      return {
        pair,
        chest: c,
        good: c === 1 ? second : first,
        junk: old,
        hole: 0,
        up: 0,
        open: 0,
        out: 0,
      }
    })
    // The best comes last.
    .sort((a, b) => a.chest - b.chest)
  const spotOf = ({ pair: [i, j] }: Pit): Spot =>
    crossings(g.plan(), work.at).find((c) => c.pair[0] === i && c.pair[1] === j)?.at ?? {
      x: -99,
      y: -99,
    }
  const size = (): number => bigOf(g.plan().r)
  /** She digs at one side of a hole, and what jumps out lands on the other: whichever way round has more room. */
  const side = (s: Spot): 1 | -1 => {
    const p = g.plan()
    const k = size()
    const free = (at: Spot, by: number): number =>
      Math.min(
        0,
        at.x - p.field.x - by,
        p.field.x + p.field.w - at.x - by,
        ...p.marks.map((m) => apart(m, at) - p.mark - by),
        ...pits.map((o) => (apart(spotOf(o), s) < 3 ? 0 : apart(spotOf(o), at) - 26 * k - by)),
        p.barn ? beside(p.barn, at) - by : 0,
      )
    const score = (way: 1 | -1): number =>
      free({ x: s.x - way * 52 * k, y: s.y - 14 * k }, 32 * k) +
      free({ x: s.x + way * 50 * k, y: s.y - 14 * k }, 24 * k)
    return score(-1) > score(1) + 1 ? -1 : 1
  }

  // ── the dog ──
  const dog = { doing: 'none' as Doing, from: -1, to: 0, go: 0, beat: 0, wag: 0, glad: false }
  /** Where no strings cross she goes along the one the keeper names, and finds nothing. */
  const stray = (): Spot => {
    const p = g.plan()
    const from = p.marks[v.mark] ?? { x: 0, y: 0 }
    const d = work.at[v.mark] ?? 0
    const { field: q } = p
    const k = size()
    const far = p.r + OUT + 44 * k
    const fits = (s: Spot): boolean =>
      s.x > q.x + 40 * k &&
      s.x < q.x + q.w - 40 * k &&
      s.y > q.y + 62 * k &&
      s.y < q.y + q.h - 8 &&
      p.marks.every((m) => apart(m, { x: s.x, y: s.y - 24 * k }) > p.mark + 34 * k)
    // As near to the string as there is room for her, and never on the compass.
    for (let off = 0; off <= 180; off += 8)
      for (const way of [-1, 1]) {
        const s = along(from, d + way * off, far)
        const feet = { x: s.x, y: s.y + 24 * k }
        if (fits(feet)) return feet
      }
    return { x: q.x + q.w / 2, y: q.y + q.h / 2 }
  }
  const post = (i: number): Spot => {
    const pit = pits[i]
    if (!pit && i >= 0) return stray()
    if (!pit) {
      const { dog: d } = g.plan()
      return { x: d.x, y: d.y }
    }
    const s = spotOf(pit)
    // Near the field's upper edge she keeps her head under it.
    return { x: s.x - side(s) * 46 * size(), y: Math.max(s.y + 5, g.plan().field.y + 62 * size()) }
  }
  let now = 0.25
  if (pits.length === 0 && f.job !== 'write') {
    step(
      now,
      1.3,
      (t) => {
        dog.doing = 'run'
        dog.to = 0
        dog.go = ease(t)
        dog.beat = t * 4
      },
      'patter',
    )
    step(
      now + 1.3,
      0.5,
      () => {
        dog.doing = 'sit'
        dog.glad = false
      },
      'sigh',
    )
    now += 1.9
  }
  pits.forEach((pit, i) => {
    const lasts = i ? 0.75 : 1
    step(
      now,
      lasts,
      (t) => {
        dog.doing = 'run'
        dog.from = i - 1
        dog.to = i
        dog.go = ease(t)
        dog.beat = t * lasts * 3.2
      },
      'patter',
    )
    now += lasts
    step(
      now,
      0.85,
      (t) => {
        dog.doing = 'dig'
        dog.beat = t * 4
        pit.hole = Math.min(1, t * 1.3)
      },
      'dig',
    )
    steps.push(
      { at: now + 0.3, sound: () => shop.play('dig') },
      { at: now + 0.6, sound: () => shop.play('dig') },
    )
    now += 0.85
    if (pit.chest >= 0) {
      step(
        now,
        0.4,
        (t) => {
          dog.doing = 'sit'
          dog.glad = true
          pit.up = t
        },
        'thump',
      )
      step(now + 0.5, 0.25, (t) => (pit.open = t), 'creak')
      step(now + 0.75, 0.6, (t) => (pit.out = t), 'pop', GOOD[pit.good])
      if (i === pits.length - 1)
        step(now + 1.1, 1.1, (t) => {
          dog.doing = t < 1 ? 'spin' : 'sit'
          dog.beat = t * 2
        })
      now += 1.45
    } else {
      step(
        now,
        0.45,
        (t) => {
          dog.doing = 'sit'
          dog.glad = false
          pit.up = t
        },
        'pop',
        BAD[pit.junk],
      )
      now += 0.9
    }
  })

  // ── the mole ──
  const digger = { sunk: 0, way: 0, up: 0, dash: 0 }
  const there = (): Spot | null => told(g.plan(), f, work)
  const well = seen >= 0 && v.found[seen] === true
  const pose = (): Pose => (there() ? 'hold' : 'shrug')
  if (seen >= 0) {
    now += pits.length ? 0.25 : 0
    if (!well) {
      step(now, 0.6, (t) => (digger.dash = t), 'write')
      now += 0.7
    }
    step(now, 0.35, (t) => (digger.sunk = t), 'dig')
    now += 0.35
    if (there()) {
      step(now, 1.1, (t) => (digger.way = t), 'patter')
      steps.push(
        { at: now + 0.4, sound: () => shop.play('dig') },
        { at: now + 0.8, sound: () => shop.play('dig') },
      )
      now += 1.1
    }
    step(now, 0.5, (t) => (digger.up = t), 'pop', well ? 'star' : there() ? BAD[old] : 'sigh')
    now += 0.8
  }

  // ── and why ──
  const rows = f.marks.flatMap((_, i) => (pulls(f, i) || writes(f, i) ? [i] : []))
  const shown = rows.map(() => 0)
  shown.push(0)
  let why = 0
  step(now, 0.3, (t) => (why = t), ...(v.right ? (['star'] as const) : []))
  rows.forEach((i, k) => {
    if (v.good[i]) step(now + 0.15 + k * 0.2, 0.25, (t) => (shown[k] = t), 'tick')
  })
  step(now + 0.2 + rows.length * 0.2, 0.3, (t) => (shown[rows.length] = t))

  // ── drawing ──
  layer.replaceChildren()
  const [groundG, mapG, pitG, cardG, moleG, dogG] = Array.from({ length: 6 }, () =>
    shop.stage.group(layer),
  ) as [SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement]
  const made = new WeakMap<Element, string>()
  const put = (el: Element, from: readonly unknown[], svg: () => string): void => {
    const key = from.join('|')
    if (made.get(el) === key) return
    made.set(el, key)
    el.innerHTML = svg()
  }
  const dashes = (p: Plan, i: number, t: number): string => {
    const d = work.wrote[i]
    const from = p.marks[i]
    if (typeof d !== 'number' || !from || t <= 0) return ''
    const to = there()
    const far = (to ? apart(from, to) : Math.min(reach(p, i, d).far, 900)) * t
    const e = along(from, d, far)
    const line = `M${n(from.x)} ${n(from.y)}L${n(e.x)} ${n(e.y)}`
    return (
      path(line, { ink: '#fffdf4', w: 8, more: 'stroke-dasharray="2 13"' }) +
      path(line, { ink: STRING_DARK[i] ?? '', w: 5, more: 'stroke-dasharray="2 13"' })
    )
  }
  function map(p: Plan): string {
    const after = !v.right && why > 0
    const m = p.marks[v.mark]
    const mine = work.at[v.mark] ?? (writes(f, v.mark) ? written(f, v.mark) : null) ?? null
    const on = after && m && v.what.is === 'points'
    const big = p.r < 58 ? 11.5 : Math.max(14, Math.min(19, p.r * 0.2))
    return (
      (on ? see(why, dial(m.x, m.y, p.r, mine)) : '') +
      f.marks
        .map((_, i) => {
          const d = work.at[i]
          const from = p.marks[i]
          return pulls(f, i) && typeof d === 'number' && from
            ? string(from, d, reach(p, i, d).far, i)
            : ''
        })
        .join('') +
      (on && writes(f, v.mark) && mine !== null
        ? string(m, mine, Math.min(p.r, apart(m, p.chests[seen] ?? m)), v.mark)
        : '') +
      (on
        ? see(why, sweep(m.x, m.y, p.r, mine) + ring(m.x, m.y, p.r, f.level === 5 ? 5 : 10, mine))
        : '') +
      (v.right ? '' : rows.map((i) => dashes(p, i, digger.dash)).join('')) +
      (p.barn ? at(p.barn.x, p.barn.y, barn(p.barn.w, p.barn.h)) : '') +
      f.marks
        .map((k, i) => {
          const s = p.marks[i]
          return s
            ? landmark(k.kind, s.x, s.y, p.mark, STRING[i] ?? '', on === true && i === v.mark, big)
            : ''
        })
        .join('')
    )
  }
  function pit(p: Plan, it: Pit, t: number): string {
    if (it.hole <= 0) return ''
    const s = spotOf(it)
    const k = size()
    const way = side(s)
    if (it.chest < 0) {
      // An empty hole makes way for the compass that comes there.
      const m = p.marks[v.mark]
      const gone =
        !v.right && v.what.is === 'points' && m && apart(m, s) < p.r + OUT + 30 * k ? why : 0
      const rise =
        it.up <= 0 ? 0 : Math.min(1, it.up * 1.25) + Math.sin(Math.min(1, it.up) * Math.PI) * 0.35
      return see(
        1 - gone,
        at(
          s.x,
          s.y,
          hole(it.hole) + (rise > 0 ? at(0, 6 - 6 * rise, JUNK[it.junk], 0.35 + 0.6 * rise) : ''),
          k,
        ),
      )
    }
    // It lands beside the hole, and bobs a little.
    const arc = it.out
    const room = way > 0 ? p.field.x + p.field.w - s.x : s.x - p.field.x
    const land = Math.min(50 * k, room - 28 * k)
    const item =
      arc <= 0
        ? ''
        : at(
            s.x + way * land * ease(arc),
            s.y +
              6 * arc -
              Math.sin(arc * Math.PI) * 44 * k -
              (shop.calm ? 0 : Math.abs(Math.sin(t * 2.6)) * 2.4 * arc),
            GOODS[it.good],
            k * (0.4 + 0.6 * Math.min(1, arc * 1.6)),
            Math.sin(arc * Math.PI) * 22 * way,
          )
    return (
      at(
        s.x,
        s.y,
        hole(it.hole) +
          (it.up > 0
            ? (it.open > 0 && it.out < 1 ? shine(it.out) : '') +
              at(
                0,
                2 - Math.sin(it.up * Math.PI) * 10,
                chest(it.open, f.marks[0]?.to.length === 2 ? String(it.chest + 1) : ''),
                0.4 + 0.6 * it.up,
              )
            : ''),
        k,
      ) + item
    )
  }
  /** Where she is, and what she looks like there, which changes only so many times in a second. */
  function dogNow(t: number): { at: string; look: readonly unknown[]; svg: () => string } {
    const k = size()
    const to = post(dog.to)
    const from = post(dog.from)
    const beat = Math.round(dog.beat * 16) / 16
    const put1 = (x: number, y: number, flip: boolean): string =>
      `translate(${n(x)} ${n(y)}) scale(${(flip ? -k : k).toFixed(3)} ${k.toFixed(3)})`
    if (dog.doing === 'run') {
      const x = lerp(from.x, to.x, dog.go)
      const y = lerp(from.y, to.y, dog.go) - Math.sin(dog.go * Math.PI) * 10
      return { at: put1(x, y, to.x < from.x), look: ['run', beat % 1], svg: () => run(beat) }
    }
    const pit = pits[dog.to]
    const where = put1(to.x, to.y, pit ? side(spotOf(pit)) < 0 : false)
    if (dog.doing === 'dig')
      return { at: where, look: ['dig', beat], svg: () => dig(beat) + clods(beat / 4) }
    if (dog.doing === 'spin') return { at: where, look: ['spin', beat], svg: () => spin(beat) }
    const wag = shop.calm ? 0 : Math.round(Math.sin(t * (dog.glad ? 11 : 3)) * 3) / 3
    const blink = !dog.glad && t % 3.7 > 3.55
    return {
      at: where,
      look: ['sit', dog.glad, wag, blink],
      svg: () => sit(dog.glad ? 'glad' : 'tilt', wag, blink),
    }
  }
  function moleNow(p: Plan, t: number): string {
    if (seen < 0) return ''
    const k = Math.max(0.8, Math.min(1.25, p.r / 76))
    const { mole: hill } = p
    const c = p.chests[seen]
    const to = there()
    let s = ''
    // The chest that is in sight stands where it is until the mole lifts it.
    if (c && !(well && digger.up > 0))
      s += at(c.x, c.y + p.chest * 0.42, chest(0, f.job === 'mixed' ? '2' : ''), p.chest / 30)
    if (to) {
      const far = apart(hill, to)
      const many = Math.max(2, Math.floor(far / 30))
      for (let i = 1; i < many; i++)
        if (digger.way * many > i)
          s += at(lerp(hill.x, to.x, i / many), lerp(hill.y, to.y + 8, i / many), mound(0.34), k)
      if (hill.shown)
        s += at(hill.x, hill.y, digger.sunk < 1 ? mole('ask', 1 - digger.sunk) : mound(0.8), k)
      if (digger.up > 0) {
        const up = digger.up + Math.sin(digger.up * Math.PI) * 0.16
        const bob = shop.calm || digger.up < 1 ? 0 : Math.sin(t * 5) * 0.03
        s += at(
          to.x,
          Math.max(to.y + 20 * k, p.field.y + 90 * k),
          mole(pose(), up + bob, well ? chest(0, f.job === 'mixed' ? '2' : '') : JUNK[old], well),
          k,
        )
      }
      return s
    }
    const up = digger.up > 0 ? digger.up : 1 - digger.sunk
    if (hill.shown || digger.up > 0)
      s += at(hill.x, hill.y, mole(digger.up > 0 ? 'shrug' : 'ask', up), k)
    return s
  }
  /** At level 4 she only looks on. */
  const waiting = ({ dog: d }: Plan): string =>
    at(d.x, d.y, d.over ? peek('wait') : sit('wait'), d.k)
  let clock = 0
  return {
    steps,
    draw() {
      const p = g.plan()
      const { field: q } = p
      put(groundG, [q.x, q.y, q.w, q.h, p.r], () => g.ground())
      put(mapG, [q.w, q.h, p.r, why, digger.dash], () => map(p))
      put(
        pitG,
        [
          q.w,
          q.h,
          why,
          ...pits.flatMap((i) => [i.hole, i.up, i.open, i.out]),
          pits.some((i) => i.out >= 1) && !shop.calm ? Math.floor(clock * 12) : 0,
        ],
        () =>
          pits
            .toSorted((a, b) => spotOf(a).y - spotOf(b).y)
            .map((i) => pit(p, i, clock))
            .join(''),
      )
      const tenth = shop.calm ? 0 : Math.floor(clock * 12)
      put(moleG, [q.w, q.h, ...Object.values(digger), seen < 0 || digger.up < 1 ? 0 : tenth], () =>
        moleNow(p, clock),
      )
      if (dog.doing === 'none') {
        dogG.removeAttribute('transform')
        put(dogG, ['none', p.dog.x, p.dog.y], () => waiting(p))
      } else {
        const { at: where, look, svg } = dogNow(clock)
        dogG.setAttribute('transform', where)
        put(dogG, look, svg)
      }
      put(cardG, [p.card.x, p.card.y, p.card.w, p.card.h, ...shown], () =>
        result(p.card, f, work, v, shown, p.small),
      )
    },
    moving(t) {
      clock = t
      return !shop.calm
    },
  }
}
