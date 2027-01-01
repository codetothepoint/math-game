// What comes of a round of Surveyor's Tent (specs/stalls/w04-surveyors-tent.md §3): the dog runs to where the strings cross and digs, the mole goes
// where it was told, and then the compass lies where the player's work and the list part.
import { ease, lerp, type Step } from '../../town-games/stage.ts'
import type { Effect } from '../../sound/clips.ts'
import type { Shop } from '../shop/kind.ts'
import { result } from './card.ts'
import { dial, marks as ring, sweep } from './compass.ts'
import { moleNow, told, type Digger } from './dug.ts'
import { dig, peek, run, sit, spin } from './dog.ts'
import { beside, crossings, dots, glow, reach, string } from './field.ts'
import { barn, chest, clods, GOODS, hole, JUNK, shine, type Good, type Junk } from './finds.ts'
import { landmark } from './landmarks.ts'
import { along, apart, bearing, bigOf, OUT, type Spot } from './lay.ts'
import { astray, lands } from './lands.ts'
import { at, n, see, STRING, STRING_DARK } from './pen.ts'
import type { Plan } from './plan.ts'
import { pulls, seenChest, writes, type Find, type Verdict, type Work } from './rounds.ts'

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
  /** In a window that was turned since, two strings of a miss may no longer cross in the field: then there is no hole, and nothing in it. */
  const isAt = ({ pair: [i, j] }: Pit): Spot | null =>
    crossings(g.plan(), work.at).find((c) => c.pair[0] === i && c.pair[1] === j)?.at ?? null
  const spotOf = (it: Pit): Spot => isAt(it) ?? { x: -999, y: -999 }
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
        ...p.marks.map(
          (m, i) => apart(m, at) - (v.right || i !== v.mark ? p.mark : p.r + OUT) - by,
        ),
        ...pits.map((o) => (apart(spotOf(o), s) < 3 ? 0 : apart(spotOf(o), at) - 26 * k - by)),
        p.barn ? beside(p.barn, at) - by : 0,
      )
    const score = (way: 1 | -1): number =>
      free({ x: s.x - way * 52 * k, y: s.y - 14 * k }, 32 * k) +
      free({ x: s.x + way * 50 * k, y: s.y - 14 * k }, 24 * k)
    return score(-1) > score(1) + 1 ? -1 : 1
  }

  /** SV-11: after a miss, the landmark that the compass comes to lie round. */
  const named = (p: Plan): Spot | null =>
    (!v.right && v.what.is === 'points' && p.marks[v.mark]) || null
  // Once every chest is found she leaves the other places be, and always those right beside a chest, where what came out would lie over it.
  const left = pits.filter(
    (o) =>
      o.chest < 0 &&
      (v.right || pits.some((c) => c.chest >= 0 && apart(spotOf(c), spotOf(o)) < 92 * size())),
  )
  for (const o of left) pits.splice(pits.indexOf(o), 1)

  // ── the dog ──
  const dog = { doing: 'none' as Doing, from: -1, to: 0, go: 0, beat: 0, wag: 0, glad: false }
  /** Where no strings cross she goes along the one the keeper names, and finds nothing. */
  const stray = (): Spot => astray(g.plan(), v.mark, work.at[v.mark] ?? 0, size())
  const post = (i: number): Spot => {
    if (i < 0) {
      const { dog: d } = g.plan()
      return { x: d.x, y: d.y }
    }
    const s = pits[i] && isAt(pits[i])
    if (!s) return stray()
    // Near the field's upper edge she keeps her head under it.
    return {
      x: s.x - side(s) * 46 * size(),
      y: Math.max(s.y + 5, g.plan().field.y + 62 * size()),
    }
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
  const digger: Digger = { sunk: 0, way: 0, up: 0, dash: 0 }
  const there = (): Spot | null => told(g.plan(), f, work)
  const well = seen >= 0 && v.found[seen] === true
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
  // The compass lies over what was dug up, so that all of it can be read.
  const [groundG, mapG, pitG, dialG, cardG, moleG, dogG] = Array.from({ length: 7 }, () =>
    shop.stage.group(layer),
  ) as [SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement]
  const made = new WeakMap<Element, string>()
  const put = (el: Element, from: readonly unknown[], svg: () => string): void => {
    const key = from.join('|')
    if (made.get(el) === key) return
    made.set(el, key)
    el.innerHTML = svg()
  }
  const dashes = (p: Plan, i: number, t: number): string => {
    const d = work.wrote[i]
    const m = p.marks[i]
    if (typeof d !== 'number' || !m || t <= 0) return ''
    const to = there()
    const far = (to ? apart(m, to) : reach(p, i, d).far) * t
    // They begin outside a compass, and go out before one that they come by, so that every number can be read.
    const face = p.r + OUT + 5
    const on = i === v.mark ? face : p.mark + 9
    const c = p.marks[v.mark]
    let out = ''
    let from = on
    if (c && i !== v.mark) {
      const a = ((d - bearing(m, c)) * Math.PI) / 180
      const [mid, off] = [Math.cos(a) * apart(m, c), Math.abs(Math.sin(a)) * apart(m, c)]
      const half = off < face ? Math.sqrt(face * face - off * off) : 0
      if (half && mid > 0) {
        if (Math.min(far, mid - half) > on)
          out += dots(along(m, d, on), along(m, d, Math.min(far, mid - half)), STRING_DARK[i] ?? '')
        from = mid + half
      }
    }
    return far > from ? out + dots(along(m, d, from), along(m, d, far), STRING_DARK[i] ?? '') : out
  }
  const ropes = (p: Plan): string =>
    f.marks
      .map((_, i) => {
        const d = work.at[i]
        const from = p.marks[i]
        return pulls(f, i) && typeof d === 'number' && from
          ? string(from, d, reach(p, i, d).far, i)
          : ''
      })
      .join('')
  const stands = (p: Plan, i: number, dialed: boolean): string => {
    const [k, s] = [f.marks[i], p.marks[i]]
    const big = p.r < 58 ? 11.5 : Math.max(14, Math.min(25, p.r * 0.2))
    return k && s ? landmark(k.kind, s.x, s.y, p.mark, STRING[i] ?? '', dialed ? p.r : 0, big) : ''
  }
  const map = (p: Plan): string =>
    ropes(p) +
    (v.right ? '' : rows.map((i) => dashes(p, i, digger.dash)).join('')) +
    (p.barn ? at(p.barn.x, p.barn.y, barn(p.barn.w, p.barn.h)) : '') +
    f.marks.map((_, i) => (why > 0 && named(p) && i === v.mark ? '' : stands(p, i, false))).join('')
  /** How far an empty hole has made way for the compass that comes there: only its ring is left. */
  const goneAt = (p: Plan, s: Spot): number => {
    const m = named(p)
    return m && apart(m, s) < p.r + OUT + 30 * size() ? why : 0
  }
  const ringAt = (p: Plan, s: Spot): number => {
    const { field: q } = p
    // All of it is seen, by the field's edge as well.
    const edge = Math.min(s.x - q.x, q.x + q.w - s.x, s.y - q.y, q.y + q.h - s.y)
    return lerp(Math.max(17, Math.min(38 * size(), edge + 4)), 15, goneAt(p, s))
  }
  /** SV-11: the compass round the landmark that the keeper names, with the strings that run over it. */
  function compass(p: Plan): string {
    const m = named(p)
    if (!m || why <= 0) return ''
    // The player's own, and never what it should have been.
    const mine = work.at[v.mark] ?? work.wrote[v.mark] ?? null
    const rings = pits
      .map((it) => ({ it, s: isAt(it) }))
      .filter(({ it, s }) => it.chest < 0 && s && goneAt(p, s) > 0)
      .map(({ s }) => (s ? glow(s.x, s.y, 0, ringAt(p, s)) : ''))
      .join('')
    return (
      see(
        why,
        `<clipPath id="svc"><circle cx="${n(m.x)}" cy="${n(m.y)}" r="${n(p.r + 1.7)}"/></clipPath>` +
          `<g clip-path="url(#svc)">${dial(m.x, m.y, p.r, mine)}${ropes(p)}</g>` +
          sweep(m.x, m.y, p.r, mine) +
          ring(m.x, m.y, p.r, f.level === 5 ? 5 : 10, mine),
      ) +
      stands(p, v.mark, true) +
      rings
    )
  }
  function pit(p: Plan, it: Pit, t: number): string {
    const s = isAt(it)
    if (it.hole <= 0 || !s) return ''
    const k = size()
    const way = side(s)
    if (it.chest < 0) {
      const gone = goneAt(p, s)
      const ring = ringAt(p, s)
      const small = Math.min(k, Math.max(0.42, (s.y - p.field.y) / 48))
      const rise =
        it.up <= 0 ? 0 : Math.min(1, it.up * 1.25) + Math.sin(Math.min(1, it.up) * Math.PI) * 0.35
      return (
        (gone > 0 ? '' : see(it.up, glow(s.x, s.y, 0, ring))) +
        see(
          1 - gone,
          at(
            s.x,
            s.y,
            hole(it.hole) + (rise > 0 ? at(0, 6 - 6 * rise, JUNK[it.junk], 0.35 + 0.6 * rise) : ''),
            Math.min(small, Math.max(0.42, (ring - 2) / 34)),
          ),
        )
      )
    }
    // It lands beside the hole, and bobs a little.
    const arc = it.out
    const to = lands(p, s, way, k, named(p))
    const item =
      arc <= 0
        ? ''
        : at(
            s.x + to.x * ease(arc),
            s.y +
              to.y * arc -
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
      put(dialG, [q.w, q.h, why], () => compass(p))
      const tenth = shop.calm ? 0 : Math.floor(clock * 12)
      put(moleG, [q.w, q.h, ...Object.values(digger), seen < 0 || digger.up < 1 ? 0 : tenth], () =>
        moleNow(p, clock, {
          digger,
          seen,
          no: f.job === 'mixed' ? '2' : '',
          to: there(),
          well,
          old,
          calm: shop.calm,
        }),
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
