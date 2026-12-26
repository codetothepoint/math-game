// Price Tags up close (specs/stalls/w04-price-tags.md): a counter with things on it, a blank tag under each, and ten stamps.
import { box, INK, oval, path } from '../../town-games/draw.ts'
import { ease, lerp, type Finger, type Point, type Step } from '../../town-games/stage.ts'
import type { Judged, Kind, Layout, Person, Rect, Shop, ShopGame } from '../shop/kind.ts'
import {
  arrow,
  coin,
  frac,
  GIVEN,
  MADE,
  mixed,
  move,
  plaque,
  sign,
  sum,
  sumWide,
  TERM,
  wall,
} from '../shop/look.ts'
import { shuffled } from '../shop/say.ts'
import { GOODS, type Thing } from './goods.ts'
import { art } from './lessons.ts'
import {
  BLANK,
  cents,
  filled,
  judge,
  ROUNDS,
  says,
  type Shelf,
  type Tag,
  type Verdict,
  type Worth,
} from './rounds.ts'
import { LESSONS, NAME, OPENING, RESULT, written } from './words.ts'

const FOLK = ['walker1', 'walker2', 'juice', 'walker4', 'walker5', 'produce', 'walker3', 'fabric']
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const
const SLOTS = [0, 1, 2] as const
const s1 = (v: number): string => v.toFixed(1)

/** Where everything goes: a counter for all the things, or in a tall window one for each. */
function plan(at: Layout, round: Shelf) {
  const { play, corner, shape, view } = at
  const n = round.things.length
  const tall = shape === 'tall'
  const finger = 49 * view.dp
  // Two rows of stamps where one would have them smaller than a finger.
  const across = (shape === 'wide' ? corner.x - 14 : play.x + play.w - 14) - play.x - 14
  const rows = across / 10 - 4 >= finger ? 1 : 2
  const deep = rows === 2 ? finger * 2 + 40 : shape === 'wide' ? 140 : 158
  const zone: Rect = {
    x: play.x + 14,
    y: play.y + play.h - deep,
    w: across,
    h: deep,
  }
  const gap = tall ? 14 : 0
  const most = tall ? 330 : 470
  const room = zone.y - 14 - play.y - gap * (n - 1)
  const high = tall ? Math.min(most, room / n) : Math.min(most, room)
  const top = play.y + (tall ? (room - high * n) / 2 : room - high)
  const cells: Rect[] = round.things.map((_, i) =>
    tall
      ? { x: play.x + 4, y: top + i * (high + gap), w: play.w - 8, h: high }
      : { x: play.x + (i * play.w) / n, y: top, w: play.w / n, h: high },
  )
  const tagH = Math.max(104, finger + 24)
  // In a short tall window the tag stands on the counter beside the card, so that both stay big enough to read.
  const flat = tall && high - tagH - 26 < 118
  const up = flat ? high - 34 : Math.min(high - tagH - 26, 250)
  const places = round.places + (round.dollars ? 1 : 0)
  const wide = Math.min(finger + 8, ((cells[0]?.w ?? 300) - 90) / places)
  const tagW = 58 + places * wide + (round.dollars ? 20 : 34)
  const spot = (i: number) => {
    const c = cells[i] ?? { x: 0, y: 0, w: 300, h: 300 }
    const edge = c.y + c.h - (flat ? 30 : tagH + 26)
    const half = flat ? Math.min(c.w - tagW - 6, 330) : Math.min(c.w, 460)
    const x = flat ? c.x + 2 : c.x + (c.w - half) / 2
    const big = Math.min(1.5, (up - 14) / 108, (half * (flat ? 0.38 : 0.44)) / 104)
    const cardH = Math.min(up - (flat ? 4 : 16), 172)
    const card: Rect = {
      x: x + half * (flat ? 0.4 : 0.46),
      y: edge - cardH - 6,
      w: half * (flat ? 0.6 : 0.52),
      h: cardH,
    }
    // The tag, and its places from the left. What isn't there has no room.
    const tag: Rect = {
      x: flat ? c.x + c.w - tagW - 2 : c.x + (c.w - tagW) / 2,
      y: flat ? edge - tagH - 7 : edge + 18,
      w: tagW,
      h: tagH,
    }
    const point = tag.x + 52 + (round.dollars ? wide : 22)
    const slot = (p: number): Rect => ({
      x: p === 0 ? tag.x + 50 : point + 16 + (p - 1) * wide,
      y: tag.y + 11,
      w: wide - 9,
      h: tagH - 22,
    })
    return {
      cell: c,
      edge,
      thing: { x: x + half * 0.23, y: edge - 48 * big - 1, k: big },
      card,
      tag,
      point,
      slot,
    }
  }
  const [each, tallest] = [zone.w / (10 / rows), (zone.h - 16) / rows]
  const size = Math.min(each - 4, tallest - 6, 104)
  const pitch = Math.min(each, size + 22)
  const stamp = (d: number): Rect => ({
    x: zone.x + (zone.w - pitch * (10 / rows)) / 2 + (d % (10 / rows)) * pitch + (pitch - size) / 2,
    y:
      zone.y +
      (zone.h - rows * (size + 8)) / 2 +
      Math.floor(d / (10 / rows)) * (size + 8) +
      (rows === 1 ? 6 : 0),
    w: size,
    h: size,
  })
  // The rail lies where the stamps were, with room for Again beside Next.
  const rail: Rect = { ...zone, w: shape === 'wide' ? zone.w - 132 * view.dp : zone.w }
  const [one, last] = [stamp(0), stamp(9)]
  const tray: Rect = {
    x: one.x - 12,
    y: one.y - 12,
    w: last.x + last.w - one.x + 24,
    h: last.y + last.h - one.y + 26,
  }
  return { zone, tray, spot, stamp, rail, tall, flat, up }
}

function room(at: Layout): string {
  const { view, shape, play } = at
  const floor = view.bottom - (shape === 'wide' ? 56 : at.view.bottom - play.y - play.h + 30)
  return wall(view, floor, {
    wall: '#f7d7b0',
    stripe: '#fbe3c4',
    panel: '#7fb7a8',
    groove: '#5d9484',
    floor: '#a9714a',
  })
}

/** What a thing is worth, on its card: coins to count, or a fraction of a dollar. */
function worthArt(w: Worth, r: Rect): string {
  const [x, y] = [r.x + r.w / 2, r.y + r.h / 2]
  if (w.as === 'coins') {
    // Dimes in rows over pennies in rows, as big as they fit.
    const rows = (n: number, row: number): number[] => {
      const lines = Math.ceil(n / row)
      return Array.from({ length: lines }, (_, i) =>
        Math.floor(n / lines + (i < n % lines ? 1 : 0)),
      )
    }
    const [pd, pp] = [1, 0.82]
    // One mark for each sort, beside it, big enough to read however small the coins are.
    const mark = 24
    const room = r.w - mark * 2.3
    /** In rows of so many, how big the coins can be. */
    const fit = (a: number, b: number) => {
      const [dimes, pennies] = [rows(w.dimes, a), rows(w.pennies, b)]
      const widest = Math.max(...dimes.map((n) => n * pd), ...pennies.map((n) => n * pp))
      const high = dimes.length * pd + pennies.length * pp
      const u = Math.min((room - 10) / widest / 2.08, (r.h - 12) / high / 2.04, 27)
      return { dimes, pennies, high, u }
    }
    const { dimes, pennies, high, u } = [3, 4, 5]
      .flatMap((a) => [3, 4, 5, 6, 7].map((b) => fit(a, b)))
      .reduce((best, f) => (f.u > best.u + 0.01 ? f : best))
    const mid = r.x + mark * 2.3 + room / 2 - 4
    let at = y - high * u * 1.02
    let s = ''
    for (const [lines, k, kind] of [
      [dimes, pd, 'dime'],
      [pennies, pp, 'penny'],
    ] as const) {
      if (lines.length > 0)
        s += sign(
          r.x + mark * 1.25,
          at + lines.length * k * u * 1.02,
          kind === 'dime' ? '10¢' : '1¢',
          mark,
          kind === 'dime' ? '#40505f' : '#8a4a22',
        )
      for (const n of lines) {
        at += k * u * 1.02
        for (let i = 0; i < n; i++)
          s += coin(mid + (i - (n - 1) / 2) * k * u * 2.08, at - 1, k * u * 0.96, kind, false)
        at += k * u * 1.02
      }
    }
    return s
  }
  const size = Math.min(
    44,
    r.h * 0.33,
    r.w * 0.2,
    w.as === 'sum'
      ? (r.w - 18) / (sumWide([w.tenths], 10, 1) + sumWide([w.hundredths], 100, 1) + 0.8)
      : 44,
  )
  if (w.as === 'part')
    return w.whole ? mixed(x, y, w.whole * w.d + w.n, w.d, size) : frac(x, y, [w.n, w.d], size)
  const wide = sumWide([w.tenths], 10, size) + size * 0.8 + sumWide([w.hundredths], 100, size)
  const a = sum(x - wide / 2, y, [w.tenths], 10, size, GIVEN)
  return (
    a.svg +
    sign(a.end + size * 0.4, y, '+', size * 0.95) +
    sum(a.end + size * 0.8, y, [w.hundredths], 100, size, GIVEN).svg
  )
}
/** The same worth as one fraction, for the rail. */
const asPart = (w: Worth): readonly [number, number] =>
  w.as === 'part'
    ? [w.whole * w.d + w.n, w.d]
    : w.as === 'coins' && w.pennies === 0
      ? [w.dimes, 10]
      : [cents(w), 100]

function read(work: unknown, round: Shelf): Tag[] | null {
  if (!Array.isArray(work) || work.length !== round.things.length) return null
  const digit = (d: unknown): d is number | null =>
    d === null || (typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 9)
  const tags = work.map((t: unknown) => {
    if (!Array.isArray(t) || t.length !== 3) return null
    const [a, b, c] = t as unknown[]
    if (!digit(a) || !digit(b) || !digit(c)) return null
    return (a !== null && !round.dollars) || (c !== null && round.places < 2)
      ? null
      : ([a, b, c] as const)
  })
  return tags.every((t) => t !== null) ? tags : null
}

/** A manila tag on a string, with its dollar sign and its point printed on. */
const tagShape = (r: Rect): string =>
  path(
    `M${s1(r.x + 26)} ${s1(r.y)}H${s1(r.x + r.w - 12)}q12 0 12 12V${s1(r.y + r.h - 12)}q0 12 -12 12H${s1(r.x + 26)}L${s1(r.x)} ${s1(r.y + r.h - 26)}V${s1(r.y + 26)}Z`,
    { fill: '#ffe9b8', ink: '#7a4d1c' },
  ) + oval(r.x + 17, r.y + r.h / 2, 6.5, 6.5, { fill: '#8a5426', ink: '#7a4d1c', w: 3 })

/** The dust of a crowd in a hurry: feet, hats and eyes going by in a cloud (§3). */
function dust(w: number, h: number, t: number): string {
  let s = ''
  for (let i = 0; i < 7; i++) {
    const a = t * 34 + i * 0.9
    s +=
      `<g transform="translate(${s1(-w * 0.36 + (i * w) / 8)} ${s1(h * 0.3)}) rotate(${s1(Math.sin(a) * 42)})">` +
      path('M0 0V20', { w: 13 }) +
      path('M0 0V20', { ink: ['#3f7f94', '#b2563f', '#6d5aa8'][i % 3] ?? '', w: 6 }) +
      path('M-8 18h18q6 0 6 8H-8Z', {
        fill: ['#e0564a', '#fbc84a', '#5b9bd5'][i % 3] ?? '',
        w: 3.5,
      }) +
      '</g>'
  }
  const puffs = [
    [-0.4, 0.02, 0.2],
    [-0.22, -0.2, 0.22],
    [0.02, -0.3, 0.24],
    [0.26, -0.16, 0.22],
    [0.42, 0.04, 0.19],
    [0.2, 0.16, 0.2],
    [-0.1, 0.18, 0.22],
  ] as const
  const blob = (grow: number, look: Parameters<typeof oval>[4]): string =>
    puffs
      .map(([x, y, r], i) => {
        const by = 1 + Math.sin(t * 20 + i * 2) * 0.07
        return oval(x * w, y * h, r * w * by + grow, r * h * 1.25 * by + grow, look)
      })
      .join('')
  s += blob(2.5, { fill: '#8a6a4a', w: 0 }) + blob(-2.5, { fill: '#ead2ae', w: 0 })
  for (const [x, y, k] of [
    [-0.2, -0.16, 1],
    [0.08, -0.24, 1.2],
    [0.3, -0.06, 0.9],
  ] as const)
    s += move(
      x * w,
      y * h + Math.sin(t * 26 + x * 9) * 5,
      oval(-9, 0, 9, 11, { fill: '#fff', w: 3.5 }) +
        oval(9, 0, 9, 11, { fill: '#fff', w: 3.5 }) +
        oval(-5, 1, 3.5, 4.5, { fill: INK, w: 0 }) +
        oval(13, 1, 3.5, 4.5, { fill: INK, w: 0 }),
      ` scale(${String(k)})`,
    )
  return s
}
/** A web over a thing, and the spider that spun it, hanging from the `drop` above. Round 0, 0; about 130 across. */
function web(t: number, drop: number): string {
  const spun = Math.min(1, t * 1.25)
  const spokes = 9
  const at = (i: number, r: number): string => {
    const a = (i / spokes) * Math.PI * 2 - Math.PI / 2
    const by = r * (i % 2 ? 1.05 : 0.95)
    return `${s1(Math.cos(a) * by * 1.08)} ${s1(Math.sin(a) * by * 0.92)}`
  }
  let d = ''
  for (let i = 0; i < spokes; i++) d += `M0 0L${at(i, 66 * Math.min(1, spun * 3))}`
  const total = spokes * 4
  for (let i = 0; i < Math.floor(total * spun); i++) {
    const r = 15 + Math.floor(i / spokes) * 15
    const j = i % spokes
    d += `M${at(j, r)}Q${at(j + 0.5, r * 0.78)} ${at(j + 1, r)}`
  }
  const sway = Math.sin(t * 9) * 5 * (1 - t)
  const [x, y] = [44 + sway, lerp(-drop, 6, ease(Math.min(1, t * 1.6)))]
  const legs = [-1, 1]
    .map((side) =>
      [0, 1, 2, 3]
        .map(
          (i) => `M0 0L${String(side * (17 + i * 2))} ${String(-13 + i * 7)}l${String(side * 5)} 9`,
        )
        .join(''),
    )
    .join('')
  return (
    path(d, { ink: 'rgba(70,70,95,.4)', w: 5 }) +
    path(d, { ink: '#ffffff', w: 2.6 }) +
    path(`M${s1(x)} ${s1(y)}V${s1(-drop)}`, { ink: '#ffffff', w: 3 }) +
    move(
      x,
      y,
      path(legs, { w: 4 }) +
        oval(0, 0, 14, 13, { fill: '#6d5aa8', w: 4 }) +
        oval(-5, -2, 4.5, 5.5, { fill: '#fff', w: 2 }) +
        oval(5, -2, 4.5, 5.5, { fill: '#fff', w: 2 }) +
        oval(-4, -1, 2, 2.6, { fill: INK, w: 0 }) +
        oval(4, -1, 2, 2.6, { fill: INK, w: 0 }) +
        path('M-4 6q4 3 8 0', { w: 2.4 }),
    )
  )
}
/** What a customer leaves on the counter: whole dollars in notes, the rest in dimes and pennies. */
function paidArt(n: number, x: number, y: number, w: number): string {
  const [notes, dimes, pennies] = [Math.floor(n / 100), Math.floor((n % 100) / 10), n % 10]
  let s = ''
  for (let i = 0; i < notes; i++)
    s += move(
      x - w * 0.36 + i * 9,
      y - 12 - i * 7,
      box(-28, -13, 56, 26, 4, { fill: '#a9d3a0', ink: '#2f6d36', w: 3.5 }) +
        oval(0, 0, 8, 8, { fill: '#e4f3da', ink: '#2f6d36', w: 2.5 }),
    )
  // Coins lie in short stacks of five.
  const stacks = [
    ...Array.from({ length: Math.ceil(dimes / 5) }, (_, i) => ['dime', Math.min(5, dimes - i * 5)]),
    ...Array.from({ length: Math.ceil(pennies / 5) }, (_, i) => [
      'penny',
      Math.min(5, pennies - i * 5),
    ]),
  ] as ['dime' | 'penny', number][]
  stacks.forEach(([kind, many], i) => {
    const sx = x - w * 0.08 + i * 36
    for (let j = 0; j < many; j++)
      s += oval(sx, y - 8 - j * 7, 15, 6.5, {
        fill: kind === 'dime' ? '#dfe7ee' : '#e09a63',
        ink: kind === 'dime' ? '#40505f' : '#6b3112',
        w: 3,
      })
  })
  return s
}
type From = 'stamps' | readonly [thing: number, place: number]

function make(shop: Shop): ShopGame<Shelf> {
  const { stage } = shop
  const [counterG, thingsG, tagsG, zoneG, showG, flyG] = Array.from({ length: 6 }, () =>
    stage.group(),
  ) as [SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement, SVGGElement]
  let round: Shelf | null = null
  let tags: Tag[] = []
  let goods: Thing[] = []
  let folk: string[] = []
  /** PT-02: the place that is framed. */
  let frame: readonly [thing: number, place: number] | null = null
  let end: Verdict[] | null = null
  let held: { d: number; from: From; at: Point; moved: boolean } | null = null
  let stamps: { d: number; thing: number; place: number; t: number }[] = []
  // What the result shows: how far each thing's own story is, and then the rail.
  let open = 0
  let story: number[] = []
  let rail = 0
  let railTags = 0

  const p = () => {
    if (!round) throw new Error('no round')
    return plan(shop.at(), round)
  }
  /** The places a tag has. */
  const slots = (): number[] =>
    SLOTS.filter((i) => (i > 0 || round?.dollars) && (i < 2 || round?.places === 2))
  const all = (): (readonly [number, number])[] =>
    tags.flatMap((_, i) => slots().map((k) => [i, k] as const))
  const same = (a: readonly [number, number] | null, b: readonly [number, number]): boolean =>
    a?.[0] === b[0] && a[1] === b[1]
  const place = SLOTS.flatMap((i) =>
    SLOTS.map((k) => ({ i, k, key: stage.key('', () => touch(i, k)) })),
  )
  const stampKeys = DIGITS.map((d) => stage.key(NAME.stamp(d), () => put(d)))

  function drawCounter(): void {
    const { play, view, shape } = shop.at()
    const at = p()
    const front = (x: number, y: number, w: number, b: number): string => {
      let lines = ''
      for (let gx = x + 70; gx < x + w - 20; gx += 118)
        lines += `M${s1(gx)} ${s1(y + 22)}V${s1(b - 5)}`
      return (
        box(x, y, w, b - y, 6, { fill: '#d08a4c', ink: '#6e3c17' }) +
        path(lines, { ink: 'rgba(90,45,15,.3)', w: 5 }) +
        box(x - 8, y - 6, w + 16, 20, 9, { fill: '#fbd9a4', ink: '#6e3c17' })
      )
    }
    let s = ''
    if (at.tall) {
      for (const i of tags.keys()) {
        const { cell, edge } = at.spot(i)
        s += front(cell.x + 4, edge, cell.w - 8, cell.y + cell.h)
      }
    } else {
      const x = play.x - (shape === 'wide' ? 6 : 0)
      s += front(x, at.spot(0).edge, view.right - x + 20, view.bottom + 20)
    }
    counterG.innerHTML = s
  }
  /** The sign on its string: it turns when the shop opens. */
  function signArt(): string {
    const { view, shape } = shop.at()
    const first = p().spot(0)
    // On the wall between the way back and Learn how; in a tall window, on the first counter's front.
    const tall = shape === 'tall'
    const mid = (54 + (view.right - view.left) / view.dp / 2 - 82) / 2
    const { flat } = p()
    const x = flat
      ? first.tag.x + first.tag.w / 2
      : tall
        ? (first.cell.x + first.tag.x) / 2 + 2
        : view.left + mid * view.dp
    const y = flat
      ? first.tag.y - 26
      : tall
        ? first.tag.y + first.tag.h / 2
        : view.top + (view.safe.top + 32) * view.dp
    if (flat && y < first.cell.y + 20) return ''
    const k = Math.cos(open * Math.PI)
    const on = open > 0.5
    return (
      path(`M${s1(x - 34)} ${s1(y - 14)}L${s1(x)} ${s1(y - 34)}L${s1(x + 34)} ${s1(y - 14)}`, {
        ink: '#6e3c17',
        w: 3.5,
      }) +
      oval(x, y - 35, 4, 4, { fill: '#fbc84a', ink: '#6e3c17', w: 2.5 }) +
      `<g transform="translate(${s1(x)} ${s1(y)}) scale(${Math.max(0.04, Math.abs(k)).toFixed(3)} 1)">` +
      box(-52, -16, 104, 38, 10, { fill: on ? '#3fae6b' : '#fffaf0', ink: '#6e3c17', w: 4 }) +
      sign(0, 3, on ? 'Open' : 'Closed', 25, on ? '#ffffff' : '#a3552b') +
      '</g>'
    )
  }
  function drawThings(): void {
    const at = p()
    if (!round) return
    let s = signArt()
    round.things.forEach((w, i) => {
      const { thing, card, edge } = at.spot(i)
      const t = story[i] ?? 0
      const v = t > 0 ? end?.[i] : undefined
      const good = goods[i]
      if (!good) return
      // The card falls flat as somebody comes; the thing goes with whoever takes it.
      const flat =
        v === 'right' ? Math.min(1, t * 6) : v === 'low' ? Math.min(1, Math.max(0, t * 5 - 2)) : 0
      if (flat < 1)
        s +=
          `<g transform="translate(0 ${s1(edge)}) scale(1 ${(1 - flat).toFixed(3)}) translate(0 ${s1(-edge)})">` +
          path(
            `M${s1(card.x + card.w / 2)} ${s1(card.y + 20)}L${s1(card.x + card.w * 0.8)} ${s1(edge - 1)}`,
            { ink: '#8a5426', w: 7 },
          ) +
          plaque(card.x, card.y, card.w, card.h) +
          worthArt(w, card) +
          '</g>'
      const [tx, ty] = [thing.x, thing.y]
      if (v === 'right') {
        const hand: Point = { x: card.x + card.w / 2, y: edge - 34 }
        const lift = ease(Math.min(1, Math.max(0, (t - 0.42) / 0.16)))
        const go = Math.max(0, (t - 0.72) / 0.28)
        const k = thing.k * lerp(1, 0.62, lift) * (1 - go)
        if (go < 1)
          s += move(
            lerp(tx, hand.x, lift),
            lerp(ty, hand.y, lift) - Math.sin(lift * Math.PI) * 40 + go * 46,
            good.art,
            ` scale(${k.toFixed(3)})`,
          )
        if (t > 0.3) s += paidArt(cents(w), card.x - 6, edge - 2, card.w * 0.8)
      } else if (v === 'low') {
        if (t < 0.5) s += move(tx, ty, good.art, ` scale(${thing.k.toFixed(3)})`)
        else
          s += move(
            tx,
            edge - 12,
            // One shoe is left behind.
            path('M-22 -14q2 12 16 12h22q12 0 12 10h-52q-6 -10 2 -22Z', { fill: '#e0564a', w: 4 }) +
              path('M-6 -3l4 -6M2 -1l4 -6', { ink: '#fff', w: 3 }),
          )
      } else s += move(tx, ty, good.art, ` scale(${thing.k.toFixed(3)})`)
    })
    thingsG.innerHTML = s
  }
  function drawShow(): void {
    const at = p()
    let s = ''
    for (const [i, t] of story.entries()) {
      const { thing, cell, edge } = at.spot(i)
      if (t <= 0) continue
      if (end?.[i] === 'low' && t < 1) {
        const w = Math.min(cell.w * 0.8, 360)
        const h = Math.min(at.up * 0.95, 190)
        const x = lerp(cell.x - w * 0.6, cell.x + cell.w + w * 0.6, t)
        const seen = Math.min(1, t * 6, (1 - t) * 6)
        s += `<g opacity="${seen.toFixed(2)}">${move(x, edge - h * 0.44, dust(w, h, t))}</g>`
      }
      if (end?.[i] === 'high')
        s += move(
          thing.x,
          thing.y,
          web(t, (thing.y - cell.y) / thing.k + 30),
          ` scale(${(thing.k * 0.94).toFixed(3)})`,
        )
    }
    showG.innerHTML = s
  }
  function drawFolk(): void {
    const at = p()
    const seen: Person[] = []
    for (const [i, t] of story.entries()) {
      if (end?.[i] !== 'right' || t <= 0 || t >= 1) continue
      const { card, edge } = at.spot(i)
      // Behind a counter they come up from under it; on a shelf with nothing to hide behind they are all there.
      const K = at.flat ? at.up / 118 : Math.min(2.3, at.up / 88)
      const rise = ease(Math.min(1, t / 0.2, (1 - t) / 0.2))
      const k = at.flat ? K * Math.max(0.02, rise) : K * (0.35 + 0.65 * rise)
      seen.push({
        who: folk[i] ?? 'walker1',
        x: card.x + card.w / 2,
        y:
          (at.flat ? edge - 1 : edge - 78 * K * rise + 106 * k) +
          Math.abs(Math.sin(Math.max(0, t - 0.22) * 40)) * (t < 0.38 ? 9 : 0),
        k,
        mood: t > 0.4 ? 'glad' : 'calm',
      })
    }
    shop.people(seen)
  }
  function drawTags(): void {
    const at = p()
    if (!round) return
    let s = ''
    tags.forEach((tag, i) => {
      const { tag: r, slot, point } = at.spot(i)
      s += path(
        `M${s1(r.x + 17)} ${s1(r.y + r.h / 2)}Q${s1(r.x + 4)} ${s1(r.y)} ${s1(r.x + 34)} ${s1(r.y - 12)}`,
        { ink: '#7a4d1c', w: 4 },
      )
      s += tagShape(r)
      const base = r.y + r.h / 2
      s += sign(r.x + 38, base, '$', 46)
      if (!round?.dollars) s += sign(r.x + 62, base, '0', 56)
      s += oval(point + 5, base + 17, 5.5, 5.5, { fill: GIVEN, w: 0 })
      for (const k of slots()) {
        const q = slot(k)
        const framed = shop.live() && same(frame, [i, k])
        const d = held?.moved && held.from !== 'stamps' && same(held.from, [i, k]) ? null : tag[k]
        const coming = stamps.some((f) => f.thing === i && f.place === k && f.t < 0.5)
        if (shop.live() || d === null)
          s += box(q.x, q.y, q.w, q.h, 12, {
            fill: framed ? '#fffdf2' : d === null || d === undefined ? '#fff5da' : 'none',
            ink: framed ? '#e8628f' : '#cfa668',
            w: framed ? 6 : 3,
            more: framed ? '' : 'stroke-dasharray="7 8"',
          })
        if (d !== null && d !== undefined && !coming)
          s += `<g transform="rotate(${String(((i * 3 + k * 5 + d) % 5) - 2)} ${s1(q.x + q.w / 2)} ${s1(q.y + q.h / 2)})">${sign(q.x + q.w / 2, base, String(d), Math.min(64, q.w * 0.86), MADE)}</g>`
      }
    })
    tagsG.innerHTML = s
    for (const { i, k, key } of place) {
      const here = i < tags.length && slots().includes(k)
      key.node.hidden = !here
      key.on(here && shop.live())
      const w = round.things[i]
      if (!here || !w) continue
      const q = at.spot(i).slot(k)
      key.at(q.x, q.y, q.w, q.h)
      key.name(NAME.place(goods[i]?.name ?? '', w, k, tags[i]?.[k] ?? null, same(frame, [i, k])))
    }
  }
  const block = (r: Rect, d: number): string =>
    box(r.x, r.y + 7, r.w, r.h - 4, 13, { fill: '#7a4320', w: 0 }) +
    box(r.x, r.y, r.w, r.h - 5, 13, { fill: '#f0b26a', ink: '#5a2f14', w: 4 }) +
    box(r.x + 8, r.y + 8, r.w - 16, r.h - 21, 8, { fill: '#fffaf0', w: 0 }) +
    sign(r.x + r.w / 2, r.y + r.h / 2 - 2, String(d), r.h * 0.6, MADE)
  function drawZone(): void {
    const at = p()
    const showing = rail > 0
    for (const [d, key] of stampKeys.entries()) {
      const r = at.stamp(d)
      key.at(r.x, r.y, r.w, r.h)
      key.on(shop.live() && frame !== null)
      key.node.hidden = showing
    }
    if (showing) {
      zoneG.innerHTML = railArt()
      return
    }
    const { tray } = at
    zoneG.innerHTML =
      box(tray.x, tray.y, tray.w, tray.h, 20, { fill: '#a9643a', ink: '#6e3c17' }) +
      `<g opacity="${shop.live() ? '1' : '.5'}">` +
      DIGITS.map((d) =>
        stamps.some((f) => f.d === d && f.t < 0.9) ||
        (held?.moved && held.from === 'stamps' && held.d === d)
          ? ''
          : block(at.stamp(d), d),
      ).join('') +
      '</g>'
  }
  /** PT-10: everything where it is worth, over the rail, and every tag where it says, under it. */
  function railArt(): string {
    const now = round
    if (!now || !end) return ''
    const r = p().rail
    const k = Math.min(1.35, r.h / 140, r.w / (now.things.length * 98 + 14))
    const most = now.dollars ? 3 : 1
    const y = r.y + r.h / 2 + 6 * k
    const [x0, x1] = [r.x + 60, r.x + r.w - 60]
    const to = (n: number): number => lerp(x0, x1, Math.min(1.03, n / (most * 100)))
    let s = plaque(r.x + 4, r.y + 4, r.w - 8, r.h - 10)
    let ticks = ''
    for (let i = 0; i <= most * 10; i++) {
      const long = i % 10 === 0 ? 13 : i % 5 === 0 ? 9 : 6
      ticks += `M${s1(to(i * 10))} ${s1(y - long)}v${s1(long * 2)}`
    }
    s +=
      path(`M${s1(x0 - 14)} ${s1(y)}H${s1(x1 + 14)}`, { ink: '#8a5a12', w: 11 }) +
      path(`M${s1(x0 - 14)} ${s1(y)}H${s1(x1 + 14)}`, { ink: '#f0c04a', w: 5 }) +
      path(ticks, { ink: '#6b4409', w: 3 }) +
      sign(x0 - 34, y, '$0', 22) +
      sign(x1 + 35, y, `$${String(most)}`, 22)
    // Side by side where there is no room to hang right over their places.
    const spread = (xs: readonly number[], gap: number): number[] => {
      const by = xs.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x)
      const [low, high] = [r.x + gap / 2 + 6, r.x + r.w - gap / 2 - 6]
      const put = by.map((b) => Math.min(high, Math.max(low, b.x)))
      for (let n = 0; n < 40; n++)
        for (let j = 1; j < put.length; j++) {
          const [a, b] = [put[j - 1] ?? 0, put[j] ?? 0]
          if (b - a < gap) {
            const off = (gap - (b - a)) / 2
            put[j - 1] = Math.max(low, a - off)
            put[j] = Math.min(high, b + off)
          }
        }
      const out: number[] = []
      by.forEach((b, j) => (out[b.i] = put[j] ?? b.x))
      return out
    }
    const [up, low] = [Math.min(1, rail), Math.min(1, railTags)]
    const above = now.things.map((w) => to(cents(w)))
    const under = tags.map((t) => to(says(t)))
    const over = spread(above, 98 * k)
    const below = spread(under, 84 * k)
    now.things.forEach((w, i) => {
      const x = above[i] ?? 0
      const at = over[i] ?? 0
      const top = y - 34 * k - (1 - up) * 60
      s +=
        `<g opacity="${up.toFixed(2)}">` +
        path(`M${s1(x)} ${s1(y)}L${s1(at)} ${s1(top + 12 * k)}`, { ink: GIVEN, w: 3 }) +
        oval(x, y, 5.5 * k, 5.5 * k, { fill: '#fffaf0', ink: GIVEN, w: 3 }) +
        move(at - 23 * k, top - 4 * k, goods[i]?.art ?? '', ` scale(${(0.42 * k).toFixed(3)})`) +
        railWorth(w, at + 21 * k, top - 6 * k, 20 * k) +
        '</g>'
    })
    if (low > 0)
      tags.forEach((t, i) => {
        const [x, at] = [under[i] ?? 0, below[i] ?? 0]
        const top = y + 21 * k + (1 - low) * 30
        const right = end?.[i] === 'right'
        const off = (above[i] ?? 0) - x
        s +=
          `<g opacity="${low.toFixed(2)}">` +
          path(`M${s1(x)} ${s1(y)}L${s1(at)} ${s1(top + 4)}`, { ink: MADE, w: 3 }) +
          oval(x, y, 5.5 * k, 5.5 * k, {
            fill: right ? '#ffd23f' : MADE,
            ink: right ? '#8a5a12' : MADE,
            w: 3,
          }) +
          box(at - 38 * k, top, 76 * k, 29 * k, 9 * k, {
            fill: '#ffe9b8',
            ink: right ? '#2f8f55' : '#7a4d1c',
            w: right ? 4.5 : 3.5,
          }) +
          sign(at, top + 14.5 * k, written(t, now.places, now.dollars), 21 * k, MADE) +
          '</g>'
        if (!right) {
          // Too short to see between the two, it lies a little under the rail and longer than it is.
          const short = Math.abs(off) < 34
          const half = short ? 17 : Math.abs(off) / 2 - 7
          const mid = x + off / 2
          const way = Math.sign(off)
          const ay = y + (short ? 13 * k : 0)
          s += `<g opacity="${low.toFixed(2)}">${arrow(mid - way * half, ay, mid + way * half, ay, TERM, 4)}</g>`
        }
      })
    return s
  }
  function railWorth(w: Worth, x: number, y: number, size: number): string {
    const [n, d] = asPart(w)
    return w.as === 'part' && w.whole ? mixed(x, y, n, d, size) : frac(x, y, [n, d], size)
  }
  function drawFly(): void {
    const at = p()
    let s = stamps
      .map((f) => {
        const from = at.stamp(f.d)
        const q = at.spot(f.thing).slot(f.place)
        const k = f.t < 0.5 ? ease(f.t * 2) : 1 - ease((f.t - 0.5) * 2)
        const x = lerp(from.x, q.x + q.w / 2 - from.w / 2, k)
        const y = lerp(from.y, q.y + q.h / 2 - from.h / 2, k) - Math.sin(k * Math.PI) * 24
        return block({ ...from, x, y }, f.d)
      })
      .join('')
    if (held?.moved) {
      const size = at.stamp(0).w
      const r = { x: held.at.x - size / 2, y: held.at.y - size * 0.9, w: size, h: size }
      s += block(r, held.d)
    }
    flyG.innerHTML = s
  }
  function draw(): void {
    drawCounter()
    drawThings()
    drawTags()
    drawZone()
    drawShow()
    drawFly()
    drawFolk()
  }

  /** The next empty place after this one, going round; or none. */
  function onward(from: readonly [number, number] | null): typeof frame {
    const list = all()
    const at = from ? list.findIndex((q) => same(from, q)) : -1
    const next = [...list.slice(at + 1), ...list.slice(0, at + 1)].find(
      ([i, k]) => tags[i]?.[k] === null,
    )
    return next ?? from
  }
  const withDigit = (i: number, k: number, d: number | null): void => {
    tags = tags.map((t, j) =>
      j === i ? [k === 0 ? d : t[0], k === 1 ? d : t[1], k === 2 ? d : t[2]] : t,
    )
  }
  function tell(i: number): void {
    const t = tags[i]
    if (t && round)
      shop.say(NAME.tag(goods[i]?.name ?? '', written(t, round.places, round.dollars)))
  }
  function put(d: number, to = frame, quick = false): void {
    if (!shop.live() || !to) return
    const [i, k] = to
    withDigit(i, k, d)
    frame = onward(to)
    if (!shop.calm) stamps.push({ d, thing: i, place: k, t: quick ? 0.4 : 0 })
    shop.play('peck')
    after(i)
  }
  /** Tapping a place frames it; tapping it again, framed, rubs its digit out. */
  function touch(i: number, k: number): void {
    if (!shop.live()) return
    if (same(frame, [i, k]) && tags[i]?.[k] !== null) {
      withDigit(i, k, null)
      shop.play('cloth')
      after(i)
      return
    }
    frame = [i, k]
    shop.play('tick')
    drawTags()
    drawZone()
  }
  function after(i: number): void {
    stage.wake()
    drawTags()
    drawZone()
    drawFly()
    shop.changed()
    tell(i)
  }
  const within = (r: Rect, q: Point, by = 0): boolean =>
    q.x > r.x - by && q.x < r.x + r.w + by && q.y > r.y - by && q.y < r.y + r.h + by
  /** The place under the finger, or the nearest one to it. */
  function under(q: Point, by = 6): readonly [number, number] | null {
    const at = p()
    const far = ([i, k]: readonly [number, number]): number => {
      const r = at.spot(i).slot(k)
      return Math.abs(q.x - r.x - r.w / 2)
    }
    const near = all().filter(([i, k]) => within(at.spot(i).slot(k), q, by))
    return near.sort((a, b) => far(a) - far(b))[0] ?? null
  }
  let tapped: readonly [number, number] | null = null
  const finger: Finger = {
    down(q) {
      held = tapped = null
      if (!shop.live()) return
      const at = p()
      const d = DIGITS.find((n) => within(at.stamp(n), q, 3))
      if (d !== undefined) held = { d, from: 'stamps', at: q, moved: false }
      else {
        tapped = under(q)
        const digit = tapped ? tags[tapped[0]]?.[tapped[1]] : null
        if (tapped && digit !== null && digit !== undefined)
          held = { d: digit, from: tapped, at: q, moved: false }
      }
    },
    move(q, start) {
      if (!held) return
      held.at = q
      if (!held.moved && Math.hypot(q.x - start.x, q.y - start.y) > 14) {
        held.moved = true
        shop.play('lift')
        shop.begun()
        drawTags()
        drawZone()
      }
      if (held.moved) drawFly()
    },
    up(q, far) {
      const h = held
      const tap = tapped
      held = tapped = null
      if (h?.moved) {
        const to = under(q, 12)
        if (h.from !== 'stamps') {
          const [i, k] = h.from
          if (to && same(to, h.from)) {
            draw()
            return
          }
          withDigit(i, k, null)
          if (to) put(h.d, to, true)
          else {
            frame = [i, k]
            shop.play('cloth')
            after(i)
          }
          drawFly()
        } else if (to) put(h.d, to, true)
        else {
          shop.play('back')
          drawZone()
          drawFly()
        }
      } else if (h?.from === 'stamps') put(h.d)
      else if (tap && !far) touch(...tap)
    },
    cancel() {
      held = tapped = null
      if (round) draw()
    },
  }

  return {
    begin(next, work) {
      round = next
      const random = shop.looks()
      goods = shuffled(GOODS, random).slice(0, next.things.length)
      folk = shuffled(FOLK, random)
      end = held = tapped = null
      stamps = []
      open = rail = railTags = 0
      story = next.things.map(() => 0)
      tags = read(work, next) ?? next.things.map(() => BLANK)
      frame = null
      frame = onward(null)
    },
    told: () =>
      round
        ? [
            ...round.things.map((w, i) => NAME.worth(goods[i]?.name ?? '', w)),
            ...tags.flatMap((t, i) =>
              t.some((d) => d !== null)
                ? [NAME.tag(goods[i]?.name ?? '', written(t, round?.places ?? 2, round?.dollars))]
                : [],
            ),
          ]
            .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
            .join(' ')
        : '',
    work: () => tags,
    ready: () => {
      const now = round
      return !!now && tags.every((t) => filled(now, t))
    },
    submit(): Judged {
      const now = round
      if (!now) throw new Error('no round')
      const verdicts = now.things.map((w, i) => judge(w, tags[i] ?? BLANK))
      end = verdicts
      held = null
      stamps = []
      drawTags()
      drawZone()
      drawFly()
      const steps: Step[] = [
        {
          at: 0,
          for: 0.5,
          sound: () => {
            shop.play('bell')
          },
          show: (t) => {
            open = ease(t)
            drawThings()
          },
        },
      ]
      const LONG: Readonly<Record<Verdict, number>> = { right: 2.4, low: 1.7, high: 1.9 }
      let at = 0.6
      verdicts.forEach((v, i) => {
        steps.push({
          at,
          for: LONG[v],
          sound: () => {
            shop.play(v === 'right' ? 'bounce' : v === 'low' ? 'tumble' : 'creak')
          },
          show: (t) => {
            story[i] = Math.max(0.001, t)
            drawThings()
            drawShow()
            drawFolk()
          },
        })
        if (v === 'right')
          steps.push({
            at: at + LONG[v] * 0.32,
            sound: () => {
              shop.play('dime')
            },
          })
        if (v === 'low')
          steps.push({
            at: at + 0.4,
            sound: () => {
              shop.play('patter')
            },
          })
        at += LONG[v] + 0.05
      })
      const slides = (t: number): void => {
        rail = Math.max(0.01, Math.min(1, t * 2))
        railTags = Math.max(0, t * 2 - 1)
        drawZone()
      }
      steps.push(
        {
          at,
          for: 1.1,
          sound: () => {
            shop.play('slide')
          },
          show: slides,
        },
        {
          at: at + 0.6,
          sound: () => {
            shop.play(verdicts.every((v) => v === 'right') ? 'star' : 'clack')
          },
        },
      )
      const [low, high] = [verdicts.includes('low'), verdicts.includes('high')]
      return {
        right: !low && !high,
        line: RESULT[low && high ? 'both' : low ? 'low' : high ? 'high' : 'right'],
        steps,
        told: verdicts
          .map((v, i) => {
            const name = goods[i]?.name ?? ''
            const said = NAME.tag(name, written(tags[i] ?? BLANK, now.places, now.dollars))
            return `${said.charAt(0).toUpperCase()}${said.slice(1)} ${NAME[v](name)}`
          })
          .join(' '),
      }
    },
    finger,
    layout: draw,
    frame(dt) {
      if (stamps.length === 0) return false
      const before = stamps.map((f) => f.t)
      for (const f of stamps) f.t += dt * 3.4
      const landed = stamps.some((f, i) => (before[i] ?? 0) < 0.5 && f.t >= 0.5)
      const home = stamps.some((f) => f.t >= 0.9)
      stamps = stamps.filter((f) => f.t < 1)
      if (landed) drawTags()
      if (home || landed) drawZone()
      drawFly()
      return stamps.length > 0
    },
    hint() {
      const first = round?.things[0]
      if (!first || held || !frame || tags.some((t) => t.some((d) => d !== null))) return null
      const at = p()
      const n = cents(first)
      const d = frame[1] === 0 ? Math.floor(n / 100) : Math.floor((n % 100) / 10)
      const [a, b] = [at.stamp(d), at.spot(frame[0]).slot(frame[1])]
      return [
        { x: a.x + a.w / 2, y: a.y + a.h / 2 },
        { x: b.x + b.w / 2, y: b.y + b.h / 2 },
      ]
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
