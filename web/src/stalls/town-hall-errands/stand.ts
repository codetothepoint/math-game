// Who stands where on the lawn, for what is on the tally (specs/stalls/w04-town-hall-errands.md TE-03, TE-04, TE-08 to TE-10):
// as many as the total, and beside them, in a ring, those of a card whose line is still open. Nothing here moves (lawn.ts).
import type { Pose } from './folk.ts'
import { bring, wanted, type Holder } from './goods.ts'
import { box } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { even, pack, type Sized } from './pack.ts'
import { picture } from './pictures.ts'
import { unitOf, type Card, type Errand } from './rounds.ts'
import { crowd } from './scene.ts'
import { rowsOf, type Row, type Work } from './tally.ts'
import { firstOf } from './who.ts'

/** So many are drawn one by one, and the rest are on a sign (TE-09). */
export const SHOWN = 60
/** One of them: a name of their own, and their number in the story, which says how they look. */
interface One {
  readonly name: string
  readonly who: number
}
export type Lot =
  /** All together. */
  | { readonly how: 'crowd'; readonly all: readonly One[]; readonly n: number }
  /** In equal groups, just off their wagons. */
  | { readonly how: 'groups'; readonly all: readonly One[]; readonly of: number }
  /** Shared out: so many full ones, and who is left. `own`: in what is wanted, and not on a blanket. */
  | {
      readonly how: 'share'
      readonly all: readonly One[]
      readonly each: number
      readonly full: number
      readonly rest: number
      readonly own: boolean
    }
  /** As they are on their card, in what they came in or as a picture. */
  | { readonly how: 'card'; readonly card: number }

const few = <T>(n: number, f: (i: number) => T): T[] =>
  Array.from({ length: Math.min(SHOWN, n) }, (_, i) => f(i))
/** So many out of a list, and new ones where it is too short. */
const filled = (list: readonly One[], n: number, k: number): One[] =>
  few(n, (i) => list[i] ?? { name: `new${String(k)}:${String(i)}`, who: 100 + 7 * k + i })
const onCard = (e: Errand, c: number, n: number): One[] => {
  const card = e.cards[c]
  const from = card ? firstOf(e, card) : 0
  return few(n, (i) => ({ name: `${String(c)}:${String(i)}`, who: from + i }))
}
/** A card whose things are no people, no pumpkins and no apples, or that shows where some of them go. */
const isPicture = ({ what }: Card): boolean =>
  ['size', 'songs', 'flags', 'kites', 'fewer'].includes(what)

export interface Lots {
  /** Everybody in the total, as the last line that is worked out left them. */
  readonly main: Lot | null
  /** Those of the cards whose lines are open, or wait for one that is. */
  readonly wait: readonly Lot[]
}
/** TE-04, TE-09, TE-10: what the tally makes of them, right or not. */
export function lotsOf(e: Errand, w: Work, rows: readonly Row[] = rowsOf(e, w)): Lots {
  let main: Lot | null = null
  let total: One[] = []
  const wait: Lot[] = []
  const cardOf = (k: number): number => w.in[k]?.card ?? -1
  const asCard = (k: number, own: readonly One[] | null = null): Lot => {
    const c = cardOf(k)
    const card = e.cards[c]
    if (own) return { how: 'crowd', all: own, n: own.length }
    return card && card.each === null && !isPicture(card)
      ? { how: 'crowd', all: onCard(e, c, card.n), n: card.n }
      : { how: 'card', card: c }
  }
  const made = (r: Row, list: readonly One[], own: boolean): { lot: Lot; next: One[] } => {
    const n = r.goes ?? r.out?.n ?? 0
    const next = filled(list, n, r.k)
    if (r.op === '/' && r.out && r.b <= SHOWN)
      return {
        lot: {
          how: 'share',
          all: filled(list, r.a, r.k),
          each: r.b,
          full: r.out.n,
          rest: r.out.rest,
          own,
        },
        next,
      }
    if (r.part === 'own' && r.op === 'x' && r.k === 0 && n <= SHOWN)
      return { lot: { how: 'groups', all: next, of: e.cards[cardOf(r.k)]?.each ?? 1 }, next }
    return { lot: { how: 'crowd', all: next, n }, next }
  }
  let own: One[] | null = null
  for (const r of rows) {
    const c = cardOf(r.k)
    if (r.part === 'only') {
      total = onCard(e, c, r.a)
      main = asCard(r.k)
    } else if (r.part === 'own') {
      const list = onCard(e, c, r.a * r.b)
      if (r.goes === null) {
        if (r.k) wait.push(asCard(r.k))
        else main = asCard(r.k)
        continue
      }
      const { lot, next } = made(r, list, false)
      if (r.k) own = next
      else [main, total] = [lot, next]
    } else {
      const card = e.cards[c]
      const mine = own ?? onCard(e, c, card?.n ?? 0)
      if (!r.op || !r.out) wait.push(asCard(r.k, own))
      else {
        const more = total.length < mine.length ? mine : total
        const list = r.op === '+' || r.op === 'x' ? [...total, ...mine] : more
        // What is shared out stands in what is wanted where the number is how many that holds.
        const sizes = [r.k, ...(r.k === 1 ? [0] : [])].some((k) => {
          const it = e.cards[cardOf(k)]
          return it?.what === 'size' && it.n === r.b
        })
        const { lot, next } = made(r, list, sizes)
        ;[main, total] = [lot, next]
      }
      own = null
    }
  }
  const reached = rows.at(-1)?.k ?? -1
  w.in.forEach((_, k) => {
    if (k > reached) wait.push(asCard(k))
  })
  return { main, wait }
}

// ── where they stand ──
interface Spot {
  readonly name: string
  readonly x: number
  readonly y: number
  readonly k: number
}
export interface Somebody extends Spot {
  readonly who: number
  readonly pose: Pose
  /** In something that moves with them. */
  readonly rides: boolean
}
export interface Prop extends Spot {
  readonly under: string
  readonly over: string
  /** It comes and goes on its wheels, or afloat. */
  readonly rolls: boolean
}
export interface Scene {
  readonly folk: readonly Somebody[]
  readonly props: readonly Prop[]
  /** The dashed rings round those who wait. */
  readonly rings: readonly Rect[]
  /** How many more there are than can be seen, and where that is written. */
  readonly more: { readonly n: number; readonly at: Rect } | null
}

/** A rug for a picnic, or for so many pumpkins. */
function blanket(k: number): Holder {
  const cols = Math.ceil(Math.sqrt(k * 1.6))
  const rows = Math.ceil(k / cols)
  const [w, h] = [cols * 34 + 22, rows * 32 + 18]
  return {
    w: w + 6,
    h: h + 26,
    under:
      box(-w / 2, -h, w, h, 13, { fill: '#f6c9d3', ink: '#b8607a', w: 4 }) +
      box(-w / 2 + 7, -h + 7, w - 14, h - 14, 8, { ink: '#fff0f3', w: 3 }),
    over: '',
    seats: Array.from({ length: k }, (_, i) => {
      const row = Math.floor(i / cols)
      const here = row < rows - 1 ? cols : k - cols * (rows - 1)
      return { x: ((i % cols) - (here - 1) / 2) * 34, y: -h + 32 + row * 32 }
    }),
  }
}
/** So many together in a room, in as many rows as shows them biggest. */
function stood(n: number, crops: boolean, { w, h }: Rect, most: number) {
  const all = Array.from({ length: Math.max(1, n) }, (_, i) => {
    const c = crowd(n, crops, i + 1, true)
    return { ...c, cols: i + 1, k: Math.min(w / c.w, h / c.h, most) }
  })
  const best = Math.max(...all.map((c) => c.k))
  // The fewest rows that are nearly as big, and nobody by themselves in the last one.
  const near = all.filter((c) => c.k >= best * 0.82)
  const whole = near.findLast((c) => {
    const last = n % c.cols
    return last === 0 || last * 2 >= c.cols
  })
  return whole ?? near.at(-1) ?? { ...crowd(n, crops, 1, true), cols: 1, k: 0 }
}

export function sceneOf(e: Errand, { main, wait }: Lots, lawn: Rect, dp: number): Scene {
  const crops = unitOf(e.kind) !== 'people'
  const folk: Somebody[] = []
  const props: Prop[] = []
  const rings: Rect[] = []
  let more: Scene['more'] = null
  const most = (crops ? 1.6 : 1.12) * dp
  const people = (list: readonly One[], r: Rect): void => {
    const c = stood(list.length, crops, r, most)
    const [x, y] = [r.x + r.w / 2, r.y + r.h / 2 + (c.h * c.k) / 2]
    list.forEach((o, i) => {
      const s = c.spots[i]
      if (s)
        folk.push({ ...o, x: x + s.x * c.k, y: y + s.y * c.k, k: c.k, pose: 'stand', rides: false })
    })
  }
  /** Things with places in them, and then a few who have none. */
  const holding = (
    all: readonly Holder[],
    list: readonly One[],
    r: Rect,
    { name, pose, rolls, gap }: { name: string; pose: Pose; rolls: boolean; gap: number },
  ): void => {
    const full = all.reduce((n, h) => n + h.seats.length, 0)
    const rest = list.slice(full)
    const c = rest.length ? crowd(rest.length, crops, 4) : null
    const items: Sized[] = [...all, ...(c ? [{ w: c.w + 16, h: c.h }] : [])]
    const [one] = all
    const spots = c || !one ? pack(items, { ...r, gap, most }) : even(all.length, one, r, gap, most)
    let i = 0
    spots.forEach((p, b) => {
      const h = all[b]
      if (h) props.push({ ...p, name: `${name}${String(b)}`, under: h.under, over: h.over, rolls })
      for (const s of h?.seats ?? c?.spots ?? []) {
        const o = list[i++]
        if (o)
          folk.push({
            ...o,
            x: p.x + s.x * p.k,
            y: p.y + s.y * p.k,
            k: p.k,
            pose: h ? pose : 'stand',
            rides: h !== undefined && rolls,
          })
      }
    })
  }
  const place = (lot: Lot, r: Rect): void => {
    if (lot.how === 'crowd') {
      const over = lot.n - lot.all.length
      const foot = over ? 34 * dp : 0
      people(lot.all, { ...r, h: r.h - foot })
      if (over)
        more = {
          n: over,
          at: { x: r.x + r.w / 2 - 52 * dp, y: r.y + r.h - 30 * dp, w: 104 * dp, h: 30 * dp },
        }
      return
    }
    if (lot.how === 'groups') {
      const c = crowd(lot.of, crops, crops ? 3 : 4)
      const many = lot.all.length / lot.of
      const spots = even(many, { w: c.w + 8, h: c.h }, r, 20, most)
      lot.all.forEach((o, i) => {
        const [p, s] = [spots[Math.floor(i / lot.of)], c.spots[i % lot.of]]
        if (p && s)
          folk.push({
            ...o,
            x: p.x + s.x * p.k,
            y: p.y + s.y * p.k,
            k: p.k,
            pose: 'stand',
            rides: false,
          })
      })
      return
    }
    if (lot.how === 'share') {
      // Whoever is left over is always there to be seen.
      const rest = Math.min(lot.rest, SHOWN - lot.each)
      const full = Math.max(1, Math.min(lot.full, Math.floor((SHOWN - rest) / lot.each)))
      const seen = full * lot.each + rest
      const over = lot.full * lot.each + lot.rest - seen
      const list = [...lot.all.slice(0, full * lot.each), ...lot.all.slice(-rest || Infinity)]
      const what = (): Holder =>
        lot.own && e.kind !== 'plates' ? wanted(e.kind, lot.each) : blanket(lot.each)
      holding(
        Array.from({ length: full }, what),
        list,
        { ...r, h: r.h - (over ? 34 * dp : 0) },
        { name: lot.own ? 'full' : `rug${String(lot.each)}:`, pose: 'sit', rolls: false, gap: 13 },
      )
      if (over)
        more = {
          n: over,
          at: { x: r.x + r.w / 2 - 52 * dp, y: r.y + r.h - 30 * dp, w: 104 * dp, h: 30 * dp },
        }
      return
    }
    const card = e.cards[lot.card]
    if (!card) return
    if (card.each !== null && e.come.way === 'groups') {
      const { by, each } = e.come
      holding(
        Array.from({ length: card.n }, () => bring(by, each)),
        onCard(e, lot.card, card.n * each),
        r,
        { name: `in${String(lot.card)}:`, pose: 'sit', rolls: !crops, gap: 14 },
      )
      return
    }
    const pic = picture(e, card, r)
    const k = Math.min(r.w / pic.w, r.h / pic.h, 1.7 * dp)
    props.push({
      name: `pic${String(lot.card)}`,
      x: r.x + r.w / 2,
      y: r.y + r.h / 2 + (pic.h * k) / 2,
      k,
      under: pic.svg,
      over: '',
      rolls: false,
    })
  }

  const edge = 13 * dp
  const inner: Rect = {
    x: lawn.x + edge,
    y: lawn.y + edge,
    w: lawn.w - 2 * edge,
    h: lawn.h - 2 * edge,
  }
  const side = wait.length ? Math.min(inner.w * 0.38, 200 * dp) : 0
  if (main) place(main, { ...inner, w: inner.w - (side ? side + 8 * dp : 0) })
  const gap = 7 * dp
  const h = (inner.h - gap * (wait.length - 1)) / Math.max(1, wait.length)
  wait.forEach((lot, i) => {
    const r = { x: inner.x + inner.w - side, y: inner.y + i * (h + gap), w: side, h }
    rings.push(r)
    const pad = 9 * dp
    place(lot, { x: r.x + pad, y: r.y + pad, w: r.w - 2 * pad, h: r.h - 2 * pad })
  })
  return { folk, props, rings, more }
}
