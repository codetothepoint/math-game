// Price Tags up close (specs/stalls/w04-price-tags.md): three things, what each is worth, and the tags the mice mixed up and chewed.
import { box, path, word } from '../../town-games/draw.ts'
import { ease, lerp, type Finger, type Key, type Point, type Step } from '../../town-games/stage.ts'
import type { Judged, Kind, Layout, Person, Rect, Shop, ShopGame } from '../shop/kind.ts'
import { confetti, move, TERM, wall } from '../shop/look.ts'
import { shuffled } from '../shop/say.ts'
import { GOODS, type Thing } from './goods.ts'
import { art } from './lessons.ts'
import { asleep, looksOut, paws, running, sitting } from './mice.ts'
import { BETWEEN, BOARD, plan, type Plan, type Spot } from './plan.ts'
import {
  cents,
  judge,
  reads,
  ROUNDS,
  stampsFor,
  type Shelf,
  type Stamped,
  type Tag,
  type Verdict,
} from './rounds.ts'
import {
  block,
  card,
  dollar,
  empty,
  EYE,
  halo,
  holeAt,
  round100,
  slip,
  slipWide,
  TAG,
  tagArt,
  tick,
  verdict,
} from './tags.ts'
import { dust, gone, money, shopSign, web } from './tales.ts'
import { BOTH, CHEWED, LESSONS, NAME, OPENING, RESULT, SHOWN, spoken } from './words.ts'

const FOLK = ['walker1', 'walker2', 'juice', 'walker4', 'walker5', 'produce', 'walker3', 'fabric']
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const
const THREE = [0, 1, 2] as const
/** How each tag hangs when nothing moves it. */
const TILT = [-2.5, 2, -1.5] as const
const s1 = (v: number): string => v.toFixed(1)

function room(at: Layout): string {
  const { view, shape, play } = at
  const floor = shape === 'wide' ? view.bottom - 40 : play.y + play.h - 6
  return wall(view, floor, {
    wall: '#f7d7b0',
    stripe: '#fbe3c4',
    panel: '#7fb7a8',
    groove: '#5d9484',
    floor: '#a9714a',
  })
}

/** What the player has made: which tag hangs on each thing, and what is stamped in each tag. */
interface Work {
  readonly order: readonly number[]
  readonly stamps: readonly Stamped[]
}
function read(work: unknown, round: Shelf): Work | null {
  if (typeof work !== 'object' || work === null) return null
  const { order, stamps } = work as { order?: unknown; stamps?: unknown }
  if (!Array.isArray(order) || !Array.isArray(stamps)) return null
  const n = round.tags.length
  if (order.length !== n || stamps.length !== n) return null
  if (!round.tags.every((_, i) => order.includes(i))) return null
  if (!round.mixed && order.some((t, i) => t !== i)) return null
  const fine = (d: unknown, i: number): boolean =>
    d === null || (DIGITS.some((x) => x === d) && round.tags[i]?.hole !== null)
  return stamps.every(fine) ? { order: order as number[], stamps: stamps as Stamped[] } : null
}

type Held =
  | {
      readonly what: 'tag'
      readonly place: number
      /** Where on the tag the finger is. */
      readonly by: Point
      at: Point
      moved: boolean
      over: number | null
    }
  | { readonly what: 'stamp'; readonly d: number; at: Point; moved: boolean; over: number | null }

function make(shop: Shop): ShopGame<Shelf> {
  const { stage } = shop
  const [shelfG, peekG, worthG, thingG, mouseG, tagG, trayG, showG, flyG] = Array.from(
    { length: 9 },
    () => stage.group(),
  ) as [
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
    SVGGElement,
  ]
  // Nothing is drawn again as it was: a stampede on one shelf leaves the squares on the others alone.
  const drawn = new Map<SVGGElement, string>()
  function paint(g: SVGGElement, html: string): void {
    if (drawn.get(g) === html) return
    drawn.set(g, html)
    g.innerHTML = html
  }
  let round: Shelf | null = null
  let order: number[] = []
  let stamps: Stamped[] = []
  let goods: Thing[] = []
  let folk: string[] = []
  /** PT-02, PT-03: a tag, by the thing it hangs beside, or a stamp, waiting for what it goes with. */
  let chosen: { readonly tag: number } | { readonly stamp: number } | null = null
  let held: Held | null = null
  let end: Verdict[] | null = null
  /** On their way: tags to their new hooks, and stamps to a hole. */
  let flights: { tag: number; from: Point; t: number }[] = []
  let prints: { d: number; tag: number; from: Point; t: number }[] = []
  /** Tags that swing, by how long they have. */
  const swings = new Map<number, number>()
  // What the result shows.
  let sign = { turn: 0, down: 0 }
  let open = 0
  let story: number[] = []
  let why = 0
  let cheer = 0
  let run = 0
  // PT-06.
  let beds: { sleeper: number; looker: number } = { sleeper: 1, looker: 0 }
  let mice: { breath: number; stir: number; out: number; look: number } = {
    breath: 0,
    stir: 0,
    out: 0,
    look: 0,
  }

  const now = (): Shelf => {
    if (!round) throw new Error('no round')
    return round
  }
  const p = (): Plan => plan(shop.at(), now(), open)
  const chewed = (): boolean => now().tags.some((t) => t.hole !== null)
  /** The tag on a thing, and what is stamped in it. */
  const on = (place: number): { t: number; tag: Tag; stamp: Stamped } | null => {
    const t = order[place]
    const tag = t === undefined ? undefined : now().tags[t]
    return t === undefined || !tag ? null : { t, tag, stamp: stamps[t] ?? null }
  }
  const openHoles = (): number[] =>
    order.flatMap((_, i) => {
      const o = on(i)
      return o && o.tag.hole !== null && o.stamp === null ? [i] : []
    })
  const price = (place: number): string => {
    const o = on(place)
    return o ? spoken(o.tag, o.stamp) : ''
  }

  const tagKeys: readonly Key[] = THREE.map((i) => stage.key('', () => touch(i)))
  const stampKeys: readonly Key[] = DIGITS.map((d) => stage.key(NAME.stamp(d), () => take(d)))

  // ── the shelves and what is on them ──
  function drawShelves(): void {
    const { play, view, shape } = shop.at()
    const { tall, high, spots } = p()
    let s = ''
    if (tall)
      for (const { edge } of spots) {
        s +=
          path(
            `M${s1(play.x + 34)} ${s1(edge + BOARD)}v13M${s1(play.x + play.w - 34)} ${s1(edge + BOARD)}v13`,
            { ink: '#7a4518', w: 9 },
          ) +
          box(play.x - 6, edge, play.w + 12, BOARD, 8, { fill: '#e6ab6a', ink: '#7a4518' }) +
          path(`M${s1(play.x + 6)} ${s1(edge + 7)}h${s1(play.w - 12)}`, { ink: '#f6cd97', w: 4 })
      }
    else {
      const { edge, stand } = spots[0] ?? { edge: 0, stand: 0 }
      const x = play.x - 8
      const w = view.right - x + 20
      const foot = shape === 'wide' ? view.bottom + 20 : play.y + play.h + 4
      let lines = ''
      for (let gx = x + 74; gx < x + w - 20; gx += 122)
        lines += `M${s1(gx)} ${s1(edge + BOARD + 4)}V${s1(foot - 5)}`
      s +=
        box(x + 6, edge + 8, w - 12, foot - edge - 8, 6, { fill: '#c27a40', ink: '#6e3c17' }) +
        path(lines, { ink: 'rgba(90,45,15,.3)', w: 5 }) +
        box(x, edge, w, BOARD, 8, { fill: '#f0c083', ink: '#6e3c17' }) +
        path(`M${s1(x + 12)} ${s1(edge + 7)}h${s1(w - 24)}`, { ink: '#ffe0b0', w: 4 })
      if (high) {
        // The shelf over the counter, on its posts.
        let posts = ''
        for (let i = 0; i <= spots.length; i++)
          posts += box(
            play.x + (play.w * i) / spots.length - 7,
            stand + 6,
            14,
            edge - stand - 4,
            3,
            {
              fill: '#d99a58',
              ink: '#6e3c17',
              w: 4,
            },
          )
        s =
          box(play.x, stand + 10, play.w, edge - stand - 8, 0, { fill: '#f0c998', w: 0 }) +
          posts +
          box(x, stand, play.w + 16, BOARD, 8, { fill: '#f0c083', ink: '#6e3c17' }) +
          path(`M${s1(x + 12)} ${s1(stand + 7)}h${s1(play.w - 8)}`, { ink: '#ffe0b0', w: 4 }) +
          s
      }
    }
    paint(shelfG, s)
  }
  /** A thing's story, in the parts of it (§3). */
  const part = (t: number, from: number, to: number): number =>
    Math.min(1, Math.max(0, (t - from) / (to - from)))
  function drawThings(): void {
    const at = p()
    const { things, over } = now()
    const { dp } = shop.at().view
    let s = ''
    let beside = ''
    things.forEach((w, i) => {
      const spot = at.spots[i]
      const good = goods[i]
      if (!spot || !good) return
      const { thing, stand } = spot
      const t = story[i] ?? 0
      const v = t > 0 ? end?.[i] : undefined
      // What it is worth: the card turns round, and there are its squares (PT-10).
      const squares = w.as === 'square'
      const miss = end?.[i]
      const hung = on(i)
      const said = hung ? (reads(hung.tag, hung.stamp) ?? 0) : 0
      const off = why >= 0.7 && miss !== undefined && miss !== 'right' && said > 0
      const turn = squares ? 1 : why
      const flat = Math.abs(Math.cos(Math.min(1, turn * 2) * Math.PI))
      const face =
        squares || turn > 0.25
          ? dollars(spot, over ? 2 : 1, cents(w), at.label, off)
          : card(w, spot.card, at.label)
      beside +=
        flat > 0.999
          ? face
          : `<g transform="translate(${s1(spot.mid)} 0) scale(${Math.max(0.03, flat).toFixed(3)} 1) translate(${s1(-spot.mid)} 0)">${face}</g>`
      // The thing: it hops when it is sold, and is gone after a stampede.
      if (v === 'low' && t > 0.42) {
        s += move(
          thing.x,
          stand - 1,
          gone(part(t, 0.5, 1), Math.max(25, (13.2 * dp) / Math.min(1.15, thing.k))),
          ` scale(${Math.min(1.15, thing.k).toFixed(3)})`,
        )
        return
      }
      const hop = v === 'right' ? Math.abs(Math.sin(part(t, 0.12, 0.62) * Math.PI * 2)) * 13 : 0
      const dread = v === 'low' ? Math.sin(t * 90) * 3 : 0
      const squash = v === 'right' ? 1 + Math.sin(part(t, 0.62, 0.8) * Math.PI) * -0.1 : 1
      s += `<g transform="translate(${s1(thing.x + dread)} ${s1(stand - 1 - hop)}) scale(${(thing.k * (2 - squash)).toFixed(3)} ${(thing.k * squash).toFixed(3)}) translate(0 -48)">${good.art}</g>`
      if (v === 'right')
        s += move(
          thing.x,
          stand - 1,
          money(cents(w), part(t, 0.3, 0.8)),
          ` scale(${Math.min(1.1, thing.k).toFixed(3)})`,
        )
    })
    paint(worthG, beside)
    paint(thingG, s)
  }
  /** One dollar in a hundred parts with what it says over it, or two of them with each one's name. */
  function dollars(spot: Spot, many: number, n: number, label: number, off: boolean): string {
    const { mid, side, edge, over } = spot
    const x0 = mid - (side * many + BETWEEN * (many - 1)) / 2
    const y = edge - side - 2
    if (many === 1) {
      const all = over[1] - over[0] >= label * 10.4
      const name = off ? SHOWN.was : all ? SHOWN.price : SHOWN.tight
      const half = (label * (off ? 8 : all ? 10.4 : 6.7)) / 2
      const x = Math.max(over[0] + half, Math.min(over[1] - half, mid))
      return word(x, y - 7, label, name, off ? TERM : '#7a4518') + dollar(x0, y, side, n)
    }
    const name = off ? '' : side > label * 4.9 ? SHOWN.dollar : SHOWN.small
    let s = off ? word(mid, y - 7, label, SHOWN.was, TERM) : ''
    for (let i = 0; i < many; i++) {
      const x = x0 + i * (side + BETWEEN)
      s +=
        (name && word(x + side / 2, y - 7, label, name, '#7a4518')) +
        dollar(x, y, side, Math.min(100, Math.max(0, n - i * 100)))
    }
    return s
  }
  /** PT-10: under each its number both ways, and round the squares what the tag said. */
  function drawWhy(): void {
    const at = p()
    const { things, over } = now()
    let s = ''
    const [slide, line] = [part(why, 0.45, 0.75), part(why, 0.7, 1)]
    if (slide > 0)
      things.forEach((w, i) => {
        const spot = at.spots[i]
        if (!spot) return
        const { mid, side, edge, cell, tag } = spot
        const size = at.write
        const wide = slipWide(w, size)
        // Under its square, and never out of its own part of the counter, nor under a tag.
        const [low, high] = at.tall
          ? [shop.at().play.x + 2, tag.x - (TAG.w / 2) * tag.k - 2]
          : [cell.x + 2, cell.x + cell.w - (i === 2 && !at.high ? 68 : 0) - 2]
        const x = Math.max(low + wide / 2, Math.min(high - wide / 2, mid))
        s += `<g opacity="${slide.toFixed(2)}">${slip(w, x, edge + 3 - (1 - slide) * 16, size, at.slip)}</g>`
        const v = end?.[i]
        const o = on(i)
        if (v === undefined || v === 'right' || !o || line <= 0) return
        const many = over ? 2 : 1
        const x0 = mid - (side * many + BETWEEN * (many - 1)) / 2
        s +=
          `<g opacity="${line.toFixed(2)}">` +
          round100(x0, edge - side - 2, side, BETWEEN, many, reads(o.tag, o.stamp) ?? 0) +
          verdict(v, tag.x, tag.y + (TAG.h / 2) * tag.k + at.label * 0.85 + 3, at.label * 1.08) +
          '</g>'
      })
    // The dust and the webs, and at the end the confetti.
    for (const [i, t] of story.entries()) {
      const spot = at.spots[i]
      if (!spot || t <= 0) continue
      const { cell, stand, thing } = spot
      if (end?.[i] === 'low' && t < 0.86) {
        const k = t / 0.86
        const w = Math.min(cell.w * 0.72, 330)
        const h = Math.min(stand - cell.y, 108 * thing.k + 60, 200)
        const x = lerp(cell.x - w * 0.55, cell.x + cell.w + w * 0.55, k)
        const seen = Math.min(1, k * 6, (1 - k) * 6)
        s += `<g opacity="${seen.toFixed(2)}">${move(x, stand - h * 0.44, dust(w, h, t))}</g>`
      }
      if (end?.[i] === 'high')
        s += move(
          thing.x,
          stand - 50 * thing.k,
          web(t, (stand - 50 * thing.k - cell.y) / thing.k + 30),
          ` scale(${(thing.k * 0.88).toFixed(3)})`,
        )
    }
    const { play } = shop.at()
    if (cheer > 0 && cheer < 1)
      s += move(
        play.x + play.w / 2,
        play.y + play.h * 0.8,
        confetti(cheer * 2, play.w * 0.96, play.h * 0.85) +
          confetti(cheer * 2 + 0.5, play.w * 0.8, play.h * 0.7),
      )
    if (sign.down > 0)
      s += move(
        play.x + play.w / 2,
        shop.at().view.top - 30 + sign.down * (play.y - shop.at().view.top + 34),
        shopSign(sign.turn, Math.sin(sign.turn * Math.PI * 2) * 5),
      )
    paint(showG, s)
  }
  /** A customer comes up behind what they buy, and stays: it is theirs (§3). */
  function drawFolk(): void {
    const at = p()
    const seen: Person[] = []
    for (const [i, t] of story.entries()) {
      const spot = at.spots[i]
      if (end?.[i] !== 'right' || t <= 0 || !spot) continue
      const { thing, stand, cell } = spot
      const k = Math.min((108 * thing.k + 62) / 106, (stand - cell.y - 2) / 112)
      const rise = part(t, 0, 0.2)
      const grow = shop.calm || rise >= 1 ? 1 : ease(rise) * (1 + Math.sin(rise * Math.PI) * 0.16)
      seen.push({
        who: folk[i] ?? 'walker1',
        x: thing.x,
        y: stand - Math.abs(Math.sin(part(t, 0.2, 0.7) * Math.PI * 3)) * 9,
        k: k * Math.max(0.02, grow),
        mood: 'glad',
      })
    }
    shop.people(seen)
  }

  // ── the mice (PT-06) ──
  function drawMice(): void {
    const at = p()
    const sleeper = at.spots[beds.sleeper]
    const looker = at.spots[beds.looker]
    const { play, view } = shop.at()
    let [behind, front] = ['', '']
    if (sleeper) {
      // On the shelf under a tag, beside a thing, or at the end of the counter.
      const x = at.tall
        ? sleeper.tag.x + 14
        : at.high
          ? sleeper.thing.x + 57 * sleeper.thing.k + 42
          : play.x + play.w - 38
      const y = sleeper.stand
      const k = at.tall ? 0.86 : at.high ? 0.8 : 0.66
      if (run === 0) front += move(x, y, asleep(mice.breath, mice.stir > 0), ` scale(${String(k)})`)
      else if (run < 1) {
        // The bell wakes it: up it goes, and off.
        const t = part(run, 0.25, 1)
        front += move(
          lerp(x, view.right + 60, t * t),
          y - Math.sin(part(run, 0, 0.25) * Math.PI) * 26,
          running(run),
          ` scale(${String(k)})`,
        )
      } else if (cheer > 0)
        front += move(
          x + (at.tall ? 20 : 0),
          // On top of the tag where there is no room under it.
          at.tall ? sleeper.tag.y - (TAG.h / 2) * sleeper.tag.k : y,
          sitting(cheer * 2, true),
          ` scale(${(k * ease(Math.min(1, cheer * 6))).toFixed(3)})`,
        )
    }
    if (looker && mice.out > 0 && end === null) {
      const squares = now().things[beds.looker]?.as === 'square'
      const many = now().over ? 2 : 1
      const right = squares
        ? looker.mid + (looker.side * many + BETWEEN * (many - 1)) / 2
        : looker.card.x + looker.card.w
      const y = squares ? looker.edge - looker.side * 0.62 : looker.card.y
      // Over a card, or from behind a square's side, clear of what is said over it.
      const [x, turn] = squares ? [right, ' rotate(90)'] : [right - 25, '']
      behind = move(x, y, looksOut(mice.out, mice.look, held ? 0.6 : 0.2), turn)
      front += move(x, y, paws(mice.out), turn)
    }
    paint(peekG, behind)
    paint(mouseG, front)
  }
  let doing: { what: 'breathe' | 'look' | 'stir'; t: number } | null = null
  /** They never move all the time: now and then one breathes deep, or looks out. */
  function mouseTime(): void {
    if (shop.calm) return
    stage.scope.setTimeout(
      () => {
        if (round && end === null && !doing) {
          doing = { what: Math.random() < 0.5 ? 'breathe' : 'look', t: 0 }
          stage.wake()
        }
        mouseTime()
      },
      1600 + Math.random() * 1800,
    )
  }
  function stir(): void {
    if (shop.calm || end !== null) return
    doing = { what: 'stir', t: 0 }
    mice = { ...mice, out: 0 }
    stage.wake()
  }
  function moveMice(dt: number): boolean {
    if (!doing) return false
    doing.t += dt / { breathe: 1.9, look: 2.4, stir: 0.9 }[doing.what]
    const { t } = doing
    if (doing.what === 'breathe') mice.breath = Math.sin(Math.min(1, t) * Math.PI)
    if (doing.what === 'stir') mice.stir = t < 1 ? 1 : 0
    if (doing.what === 'look') {
      mice.out = ease(Math.min(1, t * 6, Math.max(0, (1 - t) * 6)))
      // It follows what a finger carries, or looks both ways.
      const x = p().spots[beds.looker]?.mid ?? 0
      mice.look = held?.moved ? Math.sign(held.at.x - x) : Math.sin(t * Math.PI * 2)
    }
    if (t >= 1) {
      doing = null
      mice = { breath: 0, stir: 0, out: 0, look: 0 }
    }
    drawMice()
    return doing !== null
  }

  // ── the tags ──
  const home = (place: number): Point => {
    const s = p().spots[place]
    return s ? { x: s.tag.x, y: s.tag.y } : { x: 0, y: 0 }
  }
  /** Where the tag in hand is: a little over the finger, or as far as its string lets it (PT-02a). */
  function inHand(h: Extract<Held, { what: 'tag' }>): Point {
    const at = { x: h.at.x - h.by.x, y: h.at.y - h.by.y - 12 }
    if (now().mixed) return at
    const from = home(h.place)
    const [dx, dy] = [at.x - from.x, at.y - from.y]
    const far = Math.hypot(dx, dy)
    const by = far > 0 ? (24 * (1 - Math.exp(-far / 60))) / far : 0
    return { x: from.x + dx * by, y: from.y + dy * by }
  }
  const string = (hook: Point, x: number, y: number, k: number): string => {
    const [ex, ey] = [x + EYE * k, y]
    return path(
      `M${s1(ex)} ${s1(ey)}Q${s1(Math.min(ex, hook.x) - 8)} ${s1((ey + hook.y) / 2)} ${s1(hook.x)} ${s1(hook.y)}`,
      { ink: '#8a5426', w: 4 },
    )
  }
  const nail = (h: Point): string =>
    `<circle cx="${s1(h.x)}" cy="${s1(h.y)}" r="5.5" fill="#fbc84a" stroke="#6e3c17" stroke-width="3"/>`
  function drawTags(): void {
    const at = p()
    const live = shop.live()
    let s = ''
    let above = ''
    order.forEach((t, i) => {
      const spot = at.spots[i]
      const o = on(i)
      if (!spot || !o) return
      const { tag: q, hook } = spot
      const taken = held?.what === 'tag' && held.moved && held.place === i
      const flying = flights.find((f) => f.tag === t)
      const picked = live && chosen !== null && 'tag' in chosen && chosen.tag === i
      const target = held?.moved === true && held.over === i
      const ask =
        live &&
        o.tag.hole !== null &&
        o.stamp === null &&
        (picked || (chosen !== null && 'stamp' in chosen) || held?.what === 'stamp' || !held)
      const bare = prints.some((f) => f.tag === t && f.t < 0.55)
      const body = tagArt(o.tag, o.stamp, { ask, bare })
      if (taken || flying) {
        if (now().mixed || flying) s += move(q.x, q.y, empty(), ` scale(${q.k.toFixed(3)})`)
        s += nail(hook)
        if (taken && held?.what === 'tag') {
          const h = inHand(held)
          if (!now().mixed) above += string(hook, h.x, h.y, q.k)
          above += held1(h, q.k, body, now().mixed ? -6 : 0)
        } else if (flying) {
          const e = ease(Math.min(1, flying.t))
          above += move(
            lerp(flying.from.x, q.x, e),
            lerp(flying.from.y, q.y, e) - Math.sin(e * Math.PI) * 22,
            body,
            ` rotate(${s1(Math.sin(e * Math.PI) * 7)}) scale(${q.k.toFixed(3)})`,
          )
        }
        return
      }
      // It swings about its hook, less and less.
      const since = swings.get(t)
      const swing = since === undefined ? 0 : Math.sin(since * 15) * 7 * Math.exp(-since * 3.4)
      const lift = picked ? -7 : 0
      const [x, y] = [q.x, q.y + lift]
      const k = q.k * (picked ? 1.05 : 1)
      s +=
        `<g transform="rotate(${s1(swing)} ${s1(hook.x)} ${s1(hook.y)})">` +
        string(hook, x, y, k) +
        (picked ? move(x + 6, y + 14, tagShadow(), ` scale(${k.toFixed(3)})`) : '') +
        move(
          x,
          y,
          body + (picked || target ? halo() : ''),
          ` rotate(${s1(picked ? 0 : (TILT[i] ?? 0))}) scale(${k.toFixed(3)})`,
        ) +
        '</g>' +
        nail(hook)
      const done = story[i] ?? 0
      if (end?.[i] === 'right' && done > 0.55)
        s += tick(
          x + (TAG.w / 2 - 22) * k,
          y + (TAG.h / 2 - 2) * k,
          k *
            (0.4 +
              0.6 * ease(part(done, 0.55, 0.7)) +
              Math.sin(part(done, 0.55, 0.85) * Math.PI) * 0.35),
        )
    })
    paint(tagG, s)
    drawFly(above)
    order.forEach((_, i) => {
      const key = tagKeys[i]
      const spot = at.spots[i]
      const w = now().things[i]
      if (!key || !spot || !w) return
      const { x, y, k } = spot.tag
      key.at(x - (TAG.w / 2) * k, y - (TAG.h / 2) * k, TAG.w * k, TAG.h * k)
      key.name(NAME.tag(goods[i]?.name ?? '', w, price(i)))
      key.pressed(chosen !== null && 'tag' in chosen && chosen.tag === i)
      key.on(live)
    })
  }
  const tagShadow = (): string =>
    box(-TAG.w / 2 + 6, -TAG.h / 2, TAG.w - 6, TAG.h, 16, { fill: 'rgba(80,40,30,.22)', w: 0 })
  const held1 = (h: Point, k: number, body: string, tilt: number): string =>
    move(
      h.x + 7,
      h.y + 20,
      tagShadow(),
      ` rotate(${String(tilt)}) scale(${(k * 1.06).toFixed(3)})`,
    ) + move(h.x, h.y, body, ` rotate(${String(tilt)}) scale(${(k * 1.06).toFixed(3)})`)
  /** What is in the air: over everything else. */
  function drawFly(tags = ''): void {
    const at = p()
    let s = tags
    for (const f of prints) {
      const place = order.indexOf(f.tag)
      const spot = at.spots[place]
      const tag = now().tags[f.tag]
      if (!spot || !tag) continue
      const r = at.stamp(f.d)
      const [w, h] = [Math.min(r.w, 84), Math.min(r.h, 84)]
      const to: Point = { x: spot.tag.x + holeAt(tag) * spot.tag.k, y: spot.tag.y }
      // Down on the hole, a thump, and up out of the way.
      const down = ease(Math.min(1, f.t / 0.55))
      const back = part(f.t, 0.68, 1)
      const x = lerp(f.from.x, to.x, down)
      const y = lerp(f.from.y, to.y, down) - Math.sin(down * Math.PI) * 26 - back * 40
      const k = 1 - Math.sin(part(f.t, 0.5, 0.72) * Math.PI) * 0.14
      s += `<g opacity="${(1 - back).toFixed(2)}">${move(x, y, block({ x: -w / 2, y: -h / 2, w, h }, f.d), ` scale(${k.toFixed(3)})`)}</g>`
    }
    if (held?.what === 'stamp' && held.moved) {
      const r = at.stamp(held.d)
      const [w, h] = [Math.min(r.w, 88), Math.min(r.h, 88)]
      s += move(
        held.at.x,
        held.at.y - h * 0.55,
        block({ x: -w / 2, y: -h / 2, w, h }, held.d),
        ' rotate(-5) scale(1.06)',
      )
    }
    paint(flyG, s)
  }

  // ── the stamps (PT-03) ──
  function drawTray(): void {
    const at = p()
    const has = chewed()
    const here = has && open === 0 && end === null
    for (const [d, key] of stampKeys.entries()) {
      const r = at.stamp(d)
      key.at(r.x, r.y, r.w, r.h)
      key.node.hidden = !here
      key.on(here && shop.live())
      key.pressed(chosen !== null && 'stamp' in chosen && chosen.stamp === d)
    }
    if (!has || open >= 1) {
      paint(trayG, '')
      return
    }
    const { tray } = at
    const up = chosen !== null && 'stamp' in chosen ? chosen.stamp : null
    const away = held?.what === 'stamp' && held.moved ? held.d : null
    paint(
      trayG,
      `<g transform="translate(0 ${s1(open * (tray.h + 40))})" opacity="${(1 - open).toFixed(2)}">` +
        box(tray.x, tray.y, tray.w, tray.h, 14, { fill: '#a8623a', ink: '#5d2f14' }) +
        DIGITS.map((d) => {
          const r = at.stamp(d)
          return d === away
            ? box(r.x, r.y + 3, r.w, r.h - 4, 12, { fill: '#7e4425', w: 0 })
            : block(up === d ? { ...r, y: r.y - 6 } : r, d, up === d)
        }).join('') +
        '</g>',
    )
  }
  function draw(): void {
    drawShelves()
    drawThings()
    drawMice()
    drawTags()
    drawTray()
    drawWhy()
    drawFolk()
  }

  // ── what the player does ──
  /** PT-02: two tags change places. `from`: where the one in hand was let go. */
  function swap(a: number, b: number, from?: Point): void {
    const [ta, tb] = [order[a], order[b]]
    if (ta === undefined || tb === undefined || a === b) return
    const [pa, pb] = [home(a), home(b)]
    order = order.map((t, i) => (i === a ? tb : i === b ? ta : t))
    chosen = null
    flights = []
    if (!shop.calm)
      flights = [
        { tag: ta, from: from ?? pa, t: from ? 0.35 : 0 },
        { tag: tb, from: pb, t: 0 },
      ]
    shop.play('peg')
    changed([a, b])
  }
  function stampOn(place: number, d: number, from?: Point): void {
    const o = on(place)
    if (!o || o.tag.hole === null) return
    stamps = stamps.map((s, t) => (t === o.t ? d : s))
    chosen = null
    if (!shop.calm) {
      const r = p().stamp(d)
      prints = [
        ...prints.filter((f) => f.tag !== o.t),
        {
          d,
          tag: o.t,
          from: from ?? { x: r.x + r.w / 2, y: r.y + r.h / 2 },
          t: from ? 0.3 : 0,
        },
      ]
    }
    shop.play('peck')
    stir()
    changed([place])
  }
  /** The hole is a hole again. */
  function rub(place: number): void {
    const o = on(place)
    if (!o) return
    stamps = stamps.map((s, t) => (t === o.t ? null : s))
    prints = prints.filter((f) => f.tag !== o.t)
    shop.play('back')
    changed([place])
  }
  function changed(places: readonly number[]): void {
    drawTags()
    drawTray()
    shop.changed()
    shop.say(places.map((i) => NAME.hangs(goods[i]?.name ?? '', price(i))).join(' '))
    stage.wake()
  }
  function choose(next: typeof chosen): void {
    chosen = next
    shop.play(next ? 'lift' : 'back')
    if (next) shop.begun()
    drawTags()
    drawTray()
    stage.wake()
  }
  /** A tap on a tag. */
  function touch(place: number): void {
    const o = on(place)
    if (!shop.live() || !o) return
    if (chosen && 'stamp' in chosen && o.tag.hole !== null) stampOn(place, chosen.stamp)
    else if (chosen && 'tag' in chosen && chosen.tag === place) choose(null)
    // PT-02a: where nothing is mixed up, another tag is only another choice.
    else if (chosen && 'tag' in chosen && now().mixed) swap(chosen.tag, place)
    else choose({ tag: place })
  }
  /** A tap on a stamp. */
  function take(d: number): void {
    if (!shop.live() || !chewed()) return
    const [only, more] = openHoles()
    const o = chosen && 'tag' in chosen ? on(chosen.tag) : null
    // PT-03: the same stamp again takes it out.
    if (chosen && 'tag' in chosen && o?.stamp === d) rub(chosen.tag)
    else if (chosen && 'tag' in chosen && o?.tag.hole != null) stampOn(chosen.tag, d)
    else if (chosen && 'stamp' in chosen && chosen.stamp === d) choose(null)
    else if (only !== undefined && more === undefined) stampOn(only, d)
    else choose({ stamp: d })
  }

  const within = (r: Rect, q: Point, by = 0): boolean =>
    q.x > r.x - by && q.x < r.x + r.w + by && q.y > r.y - by && q.y < r.y + r.h + by
  /** The tag under a finger, or the one nearest to it. */
  function tagUnder(q: Point): number | null {
    const least = 26 * shop.at().view.dp
    const near = p().spots.flatMap(({ tag }, i) => {
      const [w, h] = [
        Math.max(least, (TAG.w / 2) * tag.k + 6),
        Math.max(least, (TAG.h / 2) * tag.k + 6),
      ]
      const [dx, dy] = [Math.abs(q.x - tag.x), Math.abs(q.y - tag.y)]
      return i < order.length && dx < w && dy < h ? [{ i, far: dx / w + dy / h }] : []
    })
    return near.sort((a, b) => a.far - b.far)[0]?.i ?? null
  }
  /** Whose part of the shop a thing in hand is in: it goes to the tag there. */
  const cellAt = (q: Point): number | null => {
    const i = p().spots.findIndex((s) => within(s.cell, q))
    return i < 0 || i >= order.length ? null : i
  }
  const finger: Finger = {
    down(q) {
      held = null
      if (!shop.live() || !round) return
      if (chewed()) {
        const at = p()
        const d = DIGITS.find((n) => within(at.stamp(n), q, 4))
        if (d !== undefined) {
          held = { what: 'stamp', d, at: q, moved: false, over: null }
          return
        }
      }
      const place = tagUnder(q)
      if (place === null) return
      const from = home(place)
      const by = { x: q.x - from.x, y: q.y - from.y }
      held = { what: 'tag', place, by, at: q, moved: false, over: null }
    },
    move(q, start) {
      if (!held) return
      held.at = q
      if (!held.moved && Math.hypot(q.x - start.x, q.y - start.y) > 12) {
        held.moved = true
        chosen = null
        shop.play('lift')
        shop.begun()
        drawTray()
      }
      if (!held.moved) return
      if (held.what === 'tag') {
        const over = now().mixed ? cellAt(inHand(held)) : null
        held.over = over === held.place ? null : over
      } else {
        // Where it is drawn, over the finger.
        const c = { x: q.x, y: q.y - Math.min(p().stamp(held.d).h, 88) * 0.55 }
        const over = cellAt(c)
        const inTray = within(p().tray, c)
        held.over = over !== null && !inTray && on(over)?.tag.hole != null ? over : null
      }
      drawTags()
    },
    up() {
      const h = held
      held = null
      if (!h || !round) return
      if (!h.moved) {
        if (h.what === 'tag') touch(h.place)
        else take(h.d)
        return
      }
      if (h.what === 'tag') {
        const from = inHand(h)
        if (h.over !== null) {
          swap(h.place, h.over, from)
          return
        }
        const t = order[h.place]
        if (t !== undefined && !shop.calm) flights = [{ tag: t, from, t: 0.2 }]
      } else if (h.over !== null) {
        stampOn(h.over, h.d, { x: h.at.x, y: h.at.y - 30 })
        return
      }
      shop.play('back')
      drawTags()
      drawTray()
      stage.wake()
    },
    cancel() {
      held = null
      if (round) {
        drawTags()
        drawTray()
      }
    },
  }

  mouseTime()
  return {
    begin(next, work) {
      round = next
      const random = shop.looks()
      goods = shuffled(GOODS, random).slice(0, next.things.length)
      folk = shuffled(FOLK, random)
      const [sleeper = 1, looker = 0] = shuffled(THREE, random)
      beds = { sleeper, looker }
      const made = read(work, next)
      order = [...(made?.order ?? next.tags.keys())]
      stamps = [...(made?.stamps ?? next.tags.map(() => null))]
      chosen = held = end = null
      flights = []
      prints = []
      swings.clear()
      sign = { turn: 0, down: 0 }
      open = why = cheer = run = 0
      story = next.things.map(() => 0)
      doing = null
      // Where nothing moves, the one who looks out is looking out.
      mice = { breath: 0, stir: 0, out: shop.calm ? 1 : 0, look: 1 }
    },
    opening: () => (round && !round.mixed ? CHEWED : round && chewed() ? BOTH : OPENING),
    // The squares, or the words, each thing is worth.
    reads: () =>
      now().things.flatMap((w, i) => {
        const spot = p().spots[i]
        if (!spot) return []
        const { mid, side, stand, card } = spot
        const wide = side * (now().over ? 2 : 1)
        return [w.as === 'square' ? { x: mid - wide / 2, y: stand - side, w: wide, h: side } : card]
      }),
    told: () =>
      round
        ? [
            ...round.things.map((w, i) => NAME.worth(goods[i]?.name ?? '', w)),
            ...round.things.map((_, i) => NAME.hangs(goods[i]?.name ?? '', price(i))),
          ].join(' ')
        : '',
    work: (): Work => ({ order, stamps }),
    // PT-05.
    ready: () =>
      !!round &&
      (order.some((t, i) => t !== i) || stamps.some((s) => s !== null)) &&
      round.tags.every((t, i) => reads(t, stamps[i] ?? null) !== null),
    submit(): Judged {
      const { things } = now()
      const verdicts = things.map((w, i) => {
        const o = on(i)
        return o ? judge(w, o.tag, o.stamp) : 'high'
      })
      end = verdicts
      chosen = held = doing = null
      flights = []
      prints = []
      swings.clear()
      mice = { breath: 0, stir: 0, out: 0, look: 0 }
      drawTags()
      drawTray()
      const [low, high] = [verdicts.includes('low'), verdicts.includes('high')]
      const right = !low && !high
      const steps: Step[] = [
        {
          at: 0.02,
          for: 0.6,
          sound: () => {
            shop.play('bell')
          },
          show: (t) => {
            sign = {
              turn: ease(part(t, 0.42, 0.9)),
              down: Math.min(1, ease(part(t, 0, 0.4)) * 1.02),
            }
            drawWhy()
          },
        },
        {
          at: 0.1,
          for: 0.7,
          show: (t) => {
            open = ease(t)
            drawShelves()
            drawThings()
            drawTags()
            drawTray()
            drawMice()
          },
        },
        {
          at: 0.12,
          for: 0.9,
          show: (t) => {
            run = Math.max(0.01, t)
            drawMice()
          },
        },
        {
          at: 1,
          for: 0.25,
          show: (t) => {
            sign = { turn: 1, down: 1 - ease(t) }
            drawWhy()
          },
        },
      ]
      const LONG: Readonly<Record<Verdict, number>> = { right: 1.5, low: 1.45, high: 1.5 }
      let at = 1.15
      verdicts.forEach((v, i) => {
        steps.push({
          at,
          for: LONG[v],
          sound: () => {
            shop.play(v === 'right' ? 'bounce' : v === 'low' ? 'patter' : 'creak')
          },
          show: (t) => {
            story[i] = Math.max(0.001, t)
            drawThings()
            drawTags()
            drawWhy()
            drawFolk()
          },
        })
        if (v !== 'high')
          steps.push({
            at: at + LONG[v] * (v === 'right' ? 0.42 : 0.45),
            sound: () => {
              shop.play(v === 'right' ? 'dime' : 'tumble')
            },
          })
        at += LONG[v] - 0.1
      })
      steps.push({
        at: at + 0.15,
        for: 1,
        sound: () => {
          shop.play(right ? 'star' : 'slide')
        },
        show: (t) => {
          why = Math.max(0.01, t)
          drawThings()
          drawWhy()
        },
      })
      if (right)
        steps.push({
          at: at + 0.5,
          for: 2,
          sound: () => {
            shop.play('dance')
          },
          show: (t) => {
            cheer = Math.max(0.01, t)
            drawMice()
            drawWhy()
          },
        })
      return {
        right,
        line: RESULT[low && high ? 'both' : low ? 'low' : high ? 'high' : 'right'],
        steps,
        told: things
          .map((w, i) => NAME.happened(goods[i]?.name ?? '', price(i), verdicts[i] ?? 'right', w))
          .join(' '),
      }
    },
    finger,
    layout() {
      held = null
      flights = []
      prints = []
      draw()
    },
    frame(dt) {
      let more = false
      if (flights.length > 0 || swings.size > 0) {
        for (const f of flights) f.t += dt * 3.4
        for (const [t, since] of swings) {
          if (since > 1.2) swings.delete(t)
          else swings.set(t, since + dt)
        }
        for (const f of flights) if (f.t >= 1) swings.set(f.tag, 0)
        flights = flights.filter((f) => f.t < 1)
        drawTags()
        more = true
      }
      if (prints.length > 0) {
        const before = prints.map((f) => f.t)
        for (const f of prints) f.t += dt * 2.6
        prints.forEach((f, i) => {
          if ((before[i] ?? 0) < 0.55 && f.t >= 0.55) swings.set(f.tag, 0)
        })
        prints = prints.filter((f) => f.t < 1)
        drawTags()
        more = true
      }
      return moveMice(dt) || more
    },
    hint() {
      const r = round
      if (!r || held || chosen || order.some((t, i) => t !== i)) return null
      if (stamps.some((s) => s !== null)) return null
      // SH-01: a tag that is on the wrong thing, to the thing it belongs to.
      for (const [i] of order.entries()) {
        const o = on(i)
        const to = r.things.findIndex((w) => !!o && stampsFor(o.tag, cents(w)).length > 0)
        if (to >= 0 && to !== i) return [home(i), home(to)]
      }
      return null
    },
    rest() {
      finger.cancel?.()
    },
  }
}

export const TAGS: Kind<Shelf> = {
  name: 'Price Tags',
  keeper: ['tags', 'Jamshid'],
  opening: OPENING,
  rounds: ROUNDS,
  learn: { lessons: LESSONS, art },
  room,
  make,
}
