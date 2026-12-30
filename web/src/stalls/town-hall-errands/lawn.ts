// The lawn and how everybody gets about on it (specs/stalls/w04-town-hall-errands.md TE-03, TE-04): they come from the left, on
// their wagons or on foot, go where the tally has them, and leave the way they came or to the right. A movement is about a
// second long, and with reduce motion on there is only its end.
import { box, path, word } from '../../town-games/draw.ts'
import { ease, lerp, type Stage } from '../../town-games/stage.ts'
import type { Rect } from '../shop/kind.ts'
import { MADE } from '../shop/look.ts'
import { comma } from '../shop/tens.ts'
import { unitOf, type Errand } from './rounds.ts'
import type { Scene } from './stand.ts'
import { HERE } from './words.ts'
import { one } from './who.ts'

const s1 = (v: number): string => v.toFixed(1)
/** How long one of them is on the way, and how much later the last one sets out, in seconds. */
const GOES = 0.7
const LATE = 0.25

interface Spot {
  readonly x: number
  readonly y: number
  readonly k: number
  readonly seen: number
}
/** Something drawn: what it looks like on its way and when it is there, from where to where. */
interface Thing {
  readonly gs: readonly SVGGElement[]
  now: Spot
  readonly from: Spot
  readonly to: Spot
  readonly late: number
  /** On foot: a hop at every step. */
  readonly walks: boolean
  readonly there: readonly string[]
  readonly onWay: readonly string[]
  /** It moves off when it goes, and doesn't only fade; and how it looks then. */
  readonly rolls: boolean
  readonly bye: readonly string[]
  readonly out: boolean
}

export function makeLawn(stage: Stage, parent: Element) {
  const layer = (): SVGGElement => stage.group(parent)
  const [groundG, underG, folkG, overG, signG] = [
    layer(),
    layer(),
    layer(),
    layer(),
    layer(),
  ] as const
  let folk = new Map<string, Thing>()
  let props = new Map<string, Thing>()
  let t = GOES + LATE
  const looks = new Map<string, string>()
  const drawn = new WeakMap<Element, string>()
  const put = (g: Element, svg: string): void => {
    if (drawn.get(g) === svg) return
    drawn.set(g, svg)
    g.innerHTML = svg
  }

  function draw(): void {
    for (const all of [folk, props])
      for (const [name, it] of all) {
        const u = Math.max(0, Math.min(1, (t - it.late) / GOES))
        const e = ease(u)
        const [a, b] = [it.from, it.to]
        it.now = {
          x: lerp(a.x, b.x, e),
          y: lerp(a.y, b.y, e),
          k: lerp(a.k, b.k, e),
          seen: lerp(a.seen, b.seen, e),
        }
        if (u >= 1 && it.out) {
          for (const g of it.gs) g.remove()
          all.delete(name)
          continue
        }
        const far = Math.hypot(a.x - b.x, a.y - b.y)
        const hop =
          it.walks && u < 1 && far > 30 ? Math.abs(Math.sin(u * 15 + it.late * 40)) * 5 : 0
        const { x, y, k, seen } = it.now
        const moving = u < 1 && far > 30
        it.gs.forEach((g, i) => {
          put(g, (moving ? it.onWay : it.there)[i] ?? '')
          g.setAttribute('transform', `translate(${s1(x)} ${s1(y - hop)}) scale(${k.toFixed(3)})`)
          g.style.opacity = seen < 0.995 ? seen.toFixed(2) : ''
        })
      }
  }

  return {
    clear(): void {
      folk = new Map()
      props = new Map()
      looks.clear()
      for (const g of [groundG, underG, folkG, overG, signG]) {
        drawn.delete(g)
        g.innerHTML = ''
      }
    },
    /** `moves`: how they get there: at once, as they come and are counted, or back to their card. */
    show(e: Errand, s: Scene, lawn: Rect, moves: 'still' | 'on' | 'back'): void {
      const crops = unitOf(e.kind) !== 'people'
      const still = moves === 'still'
      const wide = lawn.w + 260
      t = still ? GOES + LATE : 0
      const look = (who: number, pose: Parameters<typeof one>[2]): string => {
        const key = `${String(who)} ${pose ?? ''}`
        const svg = looks.get(key) ?? one(e, who, pose)
        looks.set(key, svg)
        return svg
      }
      /** Puts one of them where it goes next; whoever is new comes in, and `was` are all who were there. */
      const settle = (
        all: Map<string, Thing>,
        was: ReadonlyMap<string, Thing>,
        name: string,
        to: Spot,
        {
          layers,
          late,
          ...looks
        }: Pick<Thing, 'there' | 'onWay' | 'bye' | 'walks' | 'late' | 'rolls'> & {
          readonly layers: readonly SVGGElement[]
        },
      ): void => {
        const old = was.get(name)
        const start: Spot = looks.rolls
          ? { ...to, x: to.x - wide * (looks.walks ? 0.7 : 1) }
          : layers.length === 1
            ? { ...to, y: to.y - 50, seen: 0 }
            : { ...to, k: to.k * 0.7, seen: 0 }
        const from = still ? to : (old?.now ?? start)
        all.set(name, {
          ...looks,
          gs: old?.gs ?? layers.map((g) => stage.group(g)),
          now: from,
          from,
          to,
          late: still ? 0 : late,
          out: false,
        })
      }
      /** Those who are here no more. */
      const leave = (all: Map<string, Thing>, was: ReadonlyMap<string, Thing>): void => {
        for (const [name, it] of was) {
          if (all.has(name)) continue
          if (still || it.out) {
            for (const g of it.gs) g.remove()
            continue
          }
          const way = moves === 'back' ? -1 : 1
          all.set(name, {
            ...it,
            from: it.now,
            to: it.rolls ? { ...it.now, x: it.now.x + way * wide } : { ...it.now, seen: 0 },
            onWay: it.bye,
            there: it.bye,
            late: 0,
            out: true,
          })
        }
      }
      const [hadFolk, hadProps] = [folk, props]
      folk = new Map()
      props = new Map()
      s.folk.forEach((o, i) => {
        const there = [look(o.who, o.pose)]
        settle(
          folk,
          hadFolk,
          o.name,
          { x: o.x, y: o.y, k: o.k, seen: 1 },
          {
            there,
            onWay: o.rides ? there : [look(o.who, 'walk')],
            bye: o.rides ? there : [look(o.who, 'wave')],
            walks: !crops && !o.rides,
            late: o.rides ? 0 : (i / Math.max(1, s.folk.length)) * LATE,
            rolls: !crops,
            layers: [folkG],
          },
        )
      })
      for (const q of s.props) {
        const there = [q.under, q.over]
        settle(
          props,
          hadProps,
          q.name,
          { x: q.x, y: q.y, k: q.k, seen: 1 },
          {
            there,
            onWay: there,
            bye: there,
            walks: false,
            late: 0,
            rolls: q.rolls,
            layers: [underG, overG],
          },
        )
      }
      leave(folk, hadFolk)
      leave(props, hadProps)
      // Whoever stands further to the front is drawn over the others.
      const order = [...s.folk].sort((a, b) => a.y - b.y)
      for (const o of order) for (const g of folk.get(o.name)?.gs ?? []) folkG.append(g)
      const { more } = s
      put(
        signG,
        more
          ? box(more.at.x, more.at.y, more.at.w, more.at.h, more.at.h * 0.28, {
              fill: '#fffaf0',
              w: more.at.h * 0.09,
            }) +
              word(
                more.at.x + more.at.w / 2,
                more.at.y + more.at.h * 0.7,
                more.at.h * 0.56,
                `${comma(more.n)} more`,
              )
          : '',
      )
      draw()
    },
    /** The grass: `hot` while a card is held over it, `guide` where the first card of all goes. */
    ground(
      lawn: Rect,
      dp: number,
      rings: readonly Rect[],
      { hot, empty, guide }: { hot: boolean; empty: boolean; guide: Rect | null },
    ): void {
      const { x, y, w, h } = lawn
      const size = Math.min(26 * dp, w / 11)
      const down = guide ? { x: guide.x + guide.w / 2, y: guide.y + guide.h - 4 * dp } : null
      const u = dp
      put(
        groundG,
        box(x + 2, y + 2, w - 4, h - 4, 22 * dp, {
          fill: hot ? 'rgba(255,255,255,.46)' : 'rgba(255,255,255,.18)',
          ink: hot ? MADE : '#f7fcee',
          w: (hot ? 5 : 3.8) * dp,
          more: `stroke-dasharray="${s1(13 * dp)} ${s1(11 * dp)}"`,
        }) +
          rings
            .map((r) =>
              box(r.x, r.y, r.w, r.h, 15 * dp, {
                fill: 'rgba(255,255,255,.5)',
                ink: MADE,
                w: 3.4 * dp,
                more: `stroke-dasharray="${s1(8 * dp)} ${s1(7 * dp)}"`,
              }),
            )
            .join('') +
          (empty ? word(x + w / 2, y + h * 0.5 + size * 0.95, size, HERE, '#33691f') : '') +
          (down
            ? path(
                `M${s1(down.x - 11 * u)} ${s1(down.y)}h${s1(22 * u)}v${s1(34 * u)}h${s1(17 * u)}l${s1(-28 * u)} ${s1(30 * u)}l${s1(-28 * u)} ${s1(-30 * u)}h${s1(17 * u)}Z`,
                { fill: '#2f7ec4', ink: '#0d4475', w: 3.8 * u },
              )
            : ''),
      )
    },
    /** Answers whether anybody is still on the way. */
    frame(dt: number): boolean {
      if (t >= GOES + LATE) return false
      t = Math.min(GOES + LATE, t + dt)
      draw()
      return t < GOES + LATE
    },
  }
}
