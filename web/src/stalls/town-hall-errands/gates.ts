// The gates open (specs/stalls/w04-town-hall-errands.md §3): everybody comes in and looks for a seat, then for their pie, and
// whoever goes without is there to be seen. Then why, in numbers.
import { ease, type Step } from '../../town-games/stage.ts'
import type { Rect, Shop } from '../shop/kind.ts'
import { widthOf, wrap } from '../bakery/view/writing.js'
import { OWN, card, served, wareArt, words } from './art.ts'
import { table } from './goods.ts'
import { evenRows, purseCard, whoCard } from './cards.ts'
import { at, goose, villager, type Mood } from '../shared/folk.ts'
import { boxOf, place, thingsOf, type Placed } from './lawn.ts'
import { plan } from './plan.ts'
import {
  childrenOf,
  costOf,
  endOf,
  headsOf,
  isRight,
  judge,
  type Festival,
  type Plan as Made,
} from './rounds.ts'
import { whyOf, type Why } from './words.ts'

interface Guest {
  readonly kid: boolean
  readonly eats: number
}
/** Everybody who comes, in the order they come in. Where the job says nothing of children, some of them are, for looks. */
export function guestsOf(f: Festival, p: Made): Guest[] {
  if (f.job !== 'shop')
    return f.loads.flatMap(({ size, who, eats }, i) =>
      Array.from({ length: size * (p.ask[i] ?? 0) }, () => ({ kid: who === 'child', eats })),
    )
  const [all, young] = [headsOf(f), childrenOf(f)]
  return Array.from({ length: all }, (_, i) => {
    const child = i >= all - young
    return {
      kid: young ? child : i % 6 === 4,
      eats: i < f.noPie ? 0 : child ? f.child : f.slices,
    }
  })
}
/** Somebody at the festival: where they are, and what they got. */
interface Fate extends Guest {
  /** The table they sit at, by its place on the lawn, and which of its chairs. */
  readonly table: number | null
  readonly chair: number
  /** They have brought a chair. */
  readonly own: boolean
  /** Which slices are theirs, of all there are, and whether that is as many as they want. */
  readonly from: number
  readonly got: number
}
/** First come, first served: the seats are taken from the first table on, and so are the slices. */
export function fatesOf(f: Festival, p: Made, seats: readonly number[]): Fate[] {
  const all = guestsOf(f, p)
  const chairs = seats.flatMap((n, table) =>
    Array.from({ length: n }, (_, chair) => ({ table, chair })),
  )
  const sit = Math.min(all.length - f.chairs, chairs.length)
  let left = endOf(f, p).gotSlices
  let from = 0
  return all.map((g, i) => {
    const c = i < sit ? chairs[i] : undefined
    const got = Math.min(g.eats, left)
    const fate = {
      ...g,
      table: c?.table ?? null,
      chair: c?.chair ?? 0,
      own: i >= sit && i < sit + f.chairs,
      from,
      got,
    }
    left -= got
    from += got
    return fate
  })
}

const GREEN = { fill: '#eafbe0', ink: '#4d9a37' } as const
const PLAIN = { fill: '#fff6e4', ink: '#c08a3e' } as const
/** Beside a reason: a check for what was enough, and a dot for what wasn't. */
const mark = (ok: boolean): string =>
  ok
    ? '<path d="M-8 0l5.4 6.4l11 -13" fill="none" stroke="#2f9e44" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'
    : '<circle r="6" fill="#e08a1e"/>'
/** The reasons in their rows, as big as they go in it. */
function whyCard(all: readonly Why[], r: Rect, least: number, right: boolean): string {
  const room = r.w - 58
  let size = least * 1.3
  const set = (s: number) => all.map((q) => wrap(q.text, room, s))
  const high = (s: number): number =>
    set(s).reduce((sum, rows) => sum + rows.length * s * 1.2 + s * 0.35, -s * 0.35)
  const fits = (s: number): boolean =>
    high(s) <= r.h - 20 && set(s).every((rows) => rows.every((t) => widthOf(t, s, 700) <= room + 4))
  // Each in one row, where that isn't much smaller than they could be in two.
  const longest = Math.max(...all.map((q) => widthOf(q.text, least, 700)))
  const single = Math.min(size, (least * room) / longest)
  while (size > least && !fits(size)) size = Math.max(least, size - 0.4)
  if (single >= least && single > size * 0.86) size = single
  const look = right ? GREEN : PLAIN
  let y = r.y + (r.h - high(size)) / 2
  let out = card(r, look.fill, look.ink)
  all.forEach(({ ok, text }) => {
    const rows = evenRows(text, room, size)
    if (ok !== null) out += at(r.x + 26, y + size * 0.62, mark(ok), size / 19)
    for (const t of rows) {
      out += words(r.x + 46, y + size * 0.96, size, t)
      y += size * 1.2
    }
    y += size * 0.35
  })
  return out
}
/** How high the card has to be for its reasons at the smallest size. */
const whyHigh = (all: readonly Why[], w: number, least: number): number =>
  all.reduce((sum, q) => sum + wrap(q.text, w - 58, least).length * least * 1.2 + least * 0.35, 24)

/** What somebody looks like in the end. */
const moodOf = (g: Fate, fed: boolean): Mood =>
  (g.table === null && !g.own) || (fed && g.got < g.eats) ? 'sad' : 'glad'

interface Gates {
  steps(f: Festival, p: Made): Step[]
  /** The window changed: everything where it goes, as far as it has come. */
  draw(): void
  clear(): void
}
export function gates(shop: Shop, root: SVGGElement): Gates {
  const { stage } = shop
  let now: { f: Festival; p: Made; folk: Fate[]; tables: number[] } | null = null
  /** How far each guest is in, and with their pie: from 0 to 1. */
  let came: number[] = []
  let fed: number[] = []
  let [spare, cheer, why] = [0, 0, 0]
  let draws: { guest(i: number): void; spare(): void; why(): void } | null = null

  function build(): void {
    root.innerHTML = ''
    draws = null
    if (!now) return
    const { f, p, folk } = now
    const l = plan(shop.at(), f.job)
    const reasons = whyOf(f, p)
    const right = isRight(judge(f, p))
    // In a low window the reasons may need more than the shelf, and take it from the lawn.
    const more = Math.max(0, whyHigh(reasons, l.why.w, l.small) - l.why.h)
    const card = { ...l.why, y: l.why.y - more, h: l.why.h + more }
    // Who came stays beside it, but nobody is left to invite: the lawn has that room then, unless the reasons need it.
    const aside = more > 0 && l.who !== null && l.why.x + l.why.w <= l.lawn.x
    const from =
      f.job === 'both' && !aside
        ? { x: l.why.x, y: shop.at().play.y }
        : { x: l.lawn.x, y: l.lawn.y }
    const lawn = {
      ...from,
      w: l.lawn.x + l.lawn.w - from.x,
      h: l.lawn.y + l.lawn.h - (aside ? 0 : more) - from.y,
    }
    // The reasons may take some of the story's card too: what is left of it is drawn anew, if that can still be read.
    const cut = l.who && !l.across ? { ...l.who, h: l.who.h - more } : l.who
    const story = !cut || (more > 0 && cut.h < l.small * 9) ? '' : whoCard(f, { ...l, who: cut })
    const kept =
      f.job === 'shop'
        ? story +
          (l.purse && l.purse.y + l.purse.h <= card.y
            ? purseCard(f.purse - costOf(f, p), f.purse, l)
            : '')
        : ''
    const out = folk.flatMap((g, i) => (g.table === null ? [i] : []))
    const things = place(f, thingsOf(f, p, false), lawn, out.length ? footHigh(lawn.h) : 0)
    const k0 = footHigh(lawn.h) / 72
    const gap = Math.min(44, (lawn.w - 40) / k0 / Math.max(1, out.length))

    const ground = stage.group(root)
    ground.innerHTML = lawnArt(lawn) + kept
    // Each table in three layers: its chairs, who sits on them, and its cloth and plates.
    const seats: SVGGElement[] = []
    const plates: SVGGElement[] = []
    const pies: { g: SVGGElement; q: Placed; from: number }[] = []
    let slices = 0
    for (const q of things) {
      const ware = f.wares[q.ware ?? -1]
      if (!ware) continue
      const g = stage.group(root)
      g.setAttribute(
        'transform',
        `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)}) scale(${q.k.toFixed(3)})`,
      )
      if (ware.need === 'pie') {
        pies.push({ g, q, from: slices })
        slices += ware.size
        continue
      }
      const t = table(ware.size)
      g.innerHTML = t.under
      seats.push(stage.group(g))
      stage.group(g, t.over)
      plates.push(stage.group(g))
    }
    const strip = stage.group(root)
    const animals = stage.group(root)
    const panel = stage.group(root)
    const bodies = folk.map((g) =>
      stage.group(g.table === null ? strip : (seats[g.table] ?? strip)),
    )
    const dishes = folk.map((g) =>
      stage.group(g.table === null ? strip : (plates[g.table] ?? strip)),
    )
    const drawn = new Map<Element, string>()
    /** `key` says what it shows, so that nothing is drawn, or thought out, a second time in a row. */
    const put = (g: Element, key: string, svg: () => string): void => {
      if (drawn.get(g) === key) return
      drawn.set(g, key)
      g.innerHTML = svg()
    }
    const seatX = folk.map((g) => {
      const seat = table(now?.tables[g.table ?? -1] ?? 1).seats[g.chair]
      return seat?.x ?? 0
    })
    /** The slices that somebody has been given are off their pie. */
    function eaten(): void {
      const gone = folk.reduce(
        (sum, g, i) => ((fed[i] ?? 0) > 0 ? Math.max(sum, g.from + g.got) : sum),
        0,
      )
      for (const { g, q, from } of pies) {
        const ware = f.wares[q.ware ?? -1]
        const off = Math.max(0, Math.min(ware?.size ?? 0, gone - from))
        if (ware) put(g, String(off), () => wareArt(ware, off).svg)
      }
    }
    const guest = (i: number): void => {
      const [g, body, dish] = [folk[i], bodies[i], dishes[i]]
      if (!g || !body || !dish) return
      const [a, b] = [came[i] ?? 0, fed[i] ?? 0]
      const col = out.indexOf(i)
      const [x, y, k] =
        g.table === null
          ? [lawn.x + lawn.w / 2 + gap * k0 * (col - (out.length - 1) / 2), lawn.y + lawn.h - 8, k0]
          : [seatX[i] ?? 0, -20, 1]
      const mood = moodOf(g, b > 0)
      const hop =
        mood === 'glad' && cheer > 0 && cheer < 1
          ? Math.abs(Math.sin(cheer * Math.PI * 3 + i)) * 9
          : 0
      const grow = a > 0 ? 0.6 + 0.4 * ease(a) : 0
      body.setAttribute(
        'transform',
        `translate(${x.toFixed(1)} ${(y - hop * k).toFixed(1)}) scale(${(k * grow).toFixed(3)})`,
      )
      put(body, a > 0 ? mood : '', () =>
        a > 0
          ? `<g data-guest="${mood}">${g.own ? OWN : ''}${villager(i, { pose: g.table === null && !g.own ? 'stand' : 'sit', kid: g.kid, mood })}</g>`
          : '',
      )
      const at = g.table === null ? y - (g.own ? 10 : 17) * k : -38
      dish.setAttribute(
        'transform',
        `translate(${x.toFixed(1)} ${at.toFixed(1)}) scale(${(k * b).toFixed(3)})`,
      )
      const eats = b > 0 && g.eats > 0
      put(dish, String(eats), () =>
        eats ? `<g data-plate="${String(g.got)}">${served(g.got)}</g>` : '',
      )
    }
    draws = {
      guest(i) {
        guest(i)
        if (fed[i] && !cheer) eaten()
      },
      spare() {
        const left = slices - folk.reduce((sum, g) => sum + g.got, 0)
        const last = pies.at(-1)
        if (left < 2 || !last || spare <= 0) {
          put(animals, '', () => '')
          return
        }
        const b = boxOf(last.q)
        const k = Math.max(0.5, last.q.k) * 0.8 * (0.6 + 0.4 * ease(spare))
        animals.setAttribute(
          'transform',
          `translate(${Math.min(b.x + b.w * 0.86, lawn.x + lawn.w - 42 * k).toFixed(1)} ${(b.y + b.h).toFixed(1)}) scale(${(-k).toFixed(3)} ${k.toFixed(3)})`,
        )
        put(animals, 'goose', () => goose(true, 'glad', true))
      },
      why() {
        panel.setAttribute('opacity', why.toFixed(2))
        put(panel, String(why > 0), () => (why > 0 ? whyCard(reasons, card, l.small, right) : ''))
      },
    }
    eaten()
    folk.forEach((_, i) => {
      guest(i)
    })
    draws.spare()
    draws.why()
  }

  return {
    steps(f, p) {
      const tables = thingsOf(f, p, false).flatMap((t) => {
        const w = f.wares[t.ware ?? -1]
        return w?.need === 'seat' ? [w.size] : []
      })
      const folk = fatesOf(f, p, tables)
      now = { f, p, tables, folk }
      came = folk.map(() => 0)
      fed = folk.map(() => 0)
      ;[spare, cheer, why] = [0, 0, 0]
      build()
      const steps: Step[] = []
      const each = Math.min(0.1, 2.2 / Math.max(1, folk.length))
      let t = 0.25
      folk.forEach((g, i) => {
        steps.push({
          at: t,
          for: 0.22,
          show: (k) => {
            came[i] = Math.max(k, 0.01)
            draws?.guest(i)
          },
          ...(i % 3 === 0
            ? {
                sound: () => {
                  shop.play(g.table === null && !g.own ? 'boing' : 'pop')
                },
              }
            : {}),
        })
        t += each
      })
      t += 0.45
      const ate = folk.some((g) => g.eats > 0)
      if (ate) {
        folk.forEach((g, i) => {
          if (!g.eats) return
          steps.push({
            at: t,
            for: 0.2,
            show: (k) => {
              fed[i] = Math.max(k, 0.01)
              draws?.guest(i)
            },
            ...(i % 3 === 0
              ? {
                  sound: () => {
                    shop.play(g.got < g.eats ? 'sigh' : 'munch')
                  },
                }
              : {}),
          })
          t += each
        })
        t += 0.35
      }
      // Somebody is always glad of what is left.
      const left = endOf(f, p).gotSlices - folk.reduce((sum, g) => sum + g.got, 0)
      if (left > 1) {
        steps.push({
          at: t,
          for: 0.3,
          show: (k) => {
            spare = k
            draws?.spare()
          },
          sound: () => {
            shop.play('quack')
          },
        })
        t += 0.4
      }
      if (isRight(judge(f, p)))
        steps.push({
          at: t,
          for: 1.1,
          show: (k) => {
            cheer = k
            folk.forEach((_, i) => {
              draws?.guest(i)
            })
          },
          sound: () => {
            shop.play('dance')
          },
        })
      steps.push({
        at: t + 0.15,
        for: 0.35,
        show: (k) => {
          why = k
          draws?.why()
        },
        sound: () => {
          shop.play('write')
        },
      })
      return steps
    },
    draw: build,
    clear() {
      now = null
      build()
    },
  }
}
/** How much of the lawn those without a table take, along its foot. */
const footHigh = (lawn: number): number => Math.min(72, lawn * 0.3)
export const lawnArt = ({ x, y, w, h }: Rect): string =>
  `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="20" fill="#c9eeab" stroke="#6aa84f" stroke-width="5"/>`
