// The papers on Dorothy's desk (specs/stalls/w04-ledger-office.md LO-01, LO-06, LO-11): the captain's slip, the ledger's page with
// its wheels, and the sum as it is written out once the round is over.
import { box, oval, path } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { GIVEN, LIT, MADE, move, ring, sign, words } from '../shop/look.ts'
import { comma, load, span, WORTH, type Size } from '../shop/tens.ts'
import { sideFor, stand } from './loads.ts'
import type { Paper } from './rounds.ts'
import { LABEL, SHELF } from './words.ts'

const n = (v: number): string => v.toFixed(1)
/** What goes to the ship is blue wherever it shows: the slip, the rope, and the part of a shelf it has roped off. */
export const SHIP = { ink: '#1d5f9e', fill: '#2f7fc4', pale: '#cfe7f8', edge: '#174a7c' } as const
export const wide = (text: string, size: number): number => widthOf(text, size, 700)

/** 1 and 2, in the order they are done. */
export const badge = (x: number, y: number, r: number, text: string, fill: string): string =>
  oval(x, y, r, r, { fill, w: 0 }) + sign(x, y, text, r * 1.35, '#fff')
export const tick = (x: number, y: number, r: number, t = 1): string => {
  if (t <= 0) return ''
  const k = t < 0.6 ? (t / 0.6) * 1.25 : 1.25 - 0.25 * ((t - 0.6) / 0.4)
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${k.toFixed(3)})">${
    oval(0, 0, r, r, { fill: '#2f9e44', ink: '#fffdf4', w: r * 0.2 }) +
    path(
      `M${n(-r * 0.45)} ${n(r * 0.02)}L${n(-r * 0.1)} ${n(r * 0.38)}L${n(r * 0.48)} ${n(-r * 0.36)}`,
      {
        ink: '#fff',
        w: r * 0.28,
      },
    )
  }</g>`
}
/** A little ship, r across, for the slip. */
const boat = (x: number, y: number, r: number): string =>
  move(
    x,
    y,
    path(`M${n(-r)} ${n(r * 0.1)}H${n(r)}L${n(r * 0.7)} ${n(r * 0.7)}H${n(-r * 0.7)}Z`, {
      fill: '#d95b45',
      w: r * 0.14,
    }) +
      box(-r * 0.5, -r * 0.4, r * 0.75, r * 0.5, 2, { fill: '#fffaf0', w: r * 0.14 }) +
      path(`M${n(-r * 0.1)} ${n(-r * 0.4)}v${n(-r * 0.45)}`, { ink: '#8a5a08', w: r * 0.3 }),
  )

export interface Slip {
  readonly came: number
  readonly want: number
}
/**
 * The captain's slip: how many came, where some did, and how many to send. `on` says its tick has come, and `gone` that what came
 * may have gone with the ship.
 */
export function slip(r: Rect, { came, want }: Slip, dp: number, on: number, gone: boolean): string {
  const card =
    box(r.x + 3 * dp, r.y + 4 * dp, r.w, r.h, 12 * dp, { fill: 'rgba(40,30,30,.25)', w: 0 }) +
    box(r.x, r.y, r.w, r.h, 12 * dp, { fill: SHIP.pale, ink: SHIP.edge, w: 3 * dp })
  const [pad, x0] = [10 * dp, r.x + 10 * dp]
  const end = r.x + r.w - pad
  let s = card
  let right = r.x
  // What came is on the shelves already, and says so: beside its number where there is width for it, or under it.
  const note = 13.2 * dp
  const small = 16 * dp
  const from = x0 + 36 * dp + wide(LABEL.came, small)
  const plus = `+${comma(came)}`
  const most = want ? small * 1.1 : Math.min(26 * dp, (end - from) / (wide(plus, 10) / 10))
  const beside = from + wide(plus, most) + 12 * dp
  const inLine = beside + wide(LABEL.here, note) <= end - (want ? 34 * dp : 0)
  const cameH = came ? Math.min(most, inLine ? 99 * dp : r.h - 10 * dp - note * 1.1) : 0
  const noteH = came && !inLine ? note * 1.1 : 0
  const wantH = want ? Math.min(30 * dp, (r.h - 8 * dp) * (came ? 0.4 : 0.72)) : 0
  // The rows with the same air over, between and under them.
  const air = Math.max(0, r.h - cameH - noteH - wantH) / (came && want ? 3 : 2)
  if (came) {
    const y = r.y + air + cameH / 2
    s +=
      boat(x0 + 11 * dp, y, 11 * dp) +
      words(x0 + 28 * dp, y + small * 0.35, small, LABEL.came, GIVEN) +
      words(from, y + cameH * 0.35, cameH, plus, SHIP.ink) +
      (gone
        ? ''
        : inLine
          ? words(beside, y + note * 0.35, note, LABEL.here, SHIP.ink)
          : words(x0 + 28 * dp, y + cameH / 2 + noteH * 0.85, note, LABEL.here, SHIP.ink))
  }
  if (want) {
    const y = r.y + r.h - air - wantH / 2
    const small = 17 * dp
    const left = x0 + 32 * dp + wide(LABEL.send, small)
    const big = Math.min(wantH, (end - left) / (wide(comma(want), 10) / 10))
    s +=
      badge(x0 + 12 * dp, y, 12 * dp, '1', SHIP.ink) +
      words(x0 + 29 * dp, y + small * 0.35, small, LABEL.send, GIVEN) +
      words(left + 5 * dp, y + big * 0.35, big, comma(want), SHIP.ink)
    right = left + 5 * dp + wide(comma(want), big)
    if (!came && r.w > left - r.x + wide(comma(want), big) + 58 * dp && on <= 0)
      s += boat(r.x + r.w - 26 * dp, y - 2 * dp, 15 * dp)
  }
  // Beside the number, or over the slip's corner where the number needs the room.
  return right + 40 * dp < r.x + r.w
    ? s + tick(r.x + r.w - 20 * dp, r.y + r.h / 2, 15 * dp, on)
    : s + tick(r.x + r.w - 6 * dp, r.y + 8 * dp, 12 * dp, on)
}

/** Where everything on the page goes. */
export interface PageAt {
  readonly r: Rect
  readonly dp: number
  readonly wheels: readonly Rect[]
  /** The sum's foot, where it starts, and its letters. */
  readonly sum: { readonly x: number; readonly y: number; readonly size: number }
  readonly head: { readonly x: number; readonly y: number; readonly size: number }
  readonly icons: number
}
/** `text` is the sum. In one line with the wheels where there is width for it, or over them. */
export function pageAt(
  r: Rect,
  many: number,
  text: string,
  title: string,
  dp: number,
  ship: boolean,
): PageAt {
  const pad = 10 * dp
  const gap = 5 * dp
  const head = Math.min(
    17 * dp,
    r.h * 0.12,
    (r.w - pad * 2) / (wide(title, 10) / 10 + (ship ? 1.8 : 0)),
  )
  const edge = 7 * dp
  const most = 64 * dp
  /** Room for the comma, which stands between the wheels (PT-06). */
  const comma4 = many > 3 ? 6 * dp : 0
  const wheelsWide = (w: number): number => many * w + (many - 1) * gap + comma4 + edge * 2
  const inner = r.w - pad * 2
  const put = (x: number, w: number, top: number, h: number): Rect[] =>
    Array.from({ length: many }, (_, i) => ({
      x: x + edge + i * (w + gap) + (i > many - 4 ? comma4 : 0),
      y: top,
      w,
      h,
    }))
  const headAt = { x: r.x + pad, y: r.y + 7 * dp + head, size: head }
  const inLine = Math.min(26 * dp, r.h * 0.17)
  const beside = Math.max(wide(text, inLine), wide(title, head) + (ship ? head * 1.8 : 0)) + 12 * dp
  if (inner >= beside + wheelsWide(56 * dp)) {
    const w = Math.min(most, (inner - beside - edge * 2 - (many - 1) * gap - comma4) / many)
    const icons = 20 * dp
    // The wheels have the card's whole height, and the words stand beside them.
    const top = r.y + 9 * dp + icons + edge
    const h = r.y + r.h - 9 * dp - edge - top
    const all = wheelsWide(w)
    return {
      r,
      dp,
      wheels: put(r.x + r.w - pad - all, w, top, h),
      sum: {
        x: r.x + r.w - pad - all - 12 * dp - wide(text, inLine),
        y: top + h / 2 + inLine * 0.35,
        size: inLine,
      },
      head: headAt,
      icons,
    }
  }
  const one = inner >= wide(title, head) + (ship ? head * 1.9 : 0) + 14 * dp + wide(text, head)
  const size = one
    ? Math.min(26 * dp, (inner - wide(title, head) - head * 1.9 - 14 * dp) / (wide(text, 10) / 10))
    : Math.min((r.h < 150 * dp ? 21 : 25) * dp, inner / (wide(text, 10) / 10))
  const sumY = one ? headAt.y : headAt.y + 5 * dp + size
  // On a low card the wheels need the room more than the pictures over them do.
  const icons = r.h < 175 * dp ? 0 : Math.min(20 * dp, r.h * 0.12)
  const w = Math.min(most, (inner - edge * 2 - (many - 1) * gap - comma4) / many)
  const top = sumY + (icons ? 9 : 6) * dp + icons + edge
  const h = r.y + r.h - (icons ? 7 : 5) * dp - edge - top
  return {
    r,
    dp,
    wheels: put(r.x + (r.w - wheelsWide(w)) / 2, w, top, h),
    sum: {
      x: one ? r.x + r.w - pad - wide(text, size) : r.x + (r.w - wide(text, size)) / 2,
      y: sumY,
      size,
    },
    head: headAt,
    icons,
  }
}
/** The page itself: paper, its lines, what to do, the sum, and the brass the wheels sit in. */
export function page(at: PageAt, text: string, title: string, ship: boolean): string {
  const { r, dp, wheels, sum, head, icons } = at
  let lines = ''
  for (let y = r.y + 20 * dp; y < r.y + r.h - 8 * dp; y += 17 * dp)
    lines += `M${n(r.x + 4 * dp)} ${n(y)}h${n(r.w - 8 * dp)}`
  const [a, z] = [wheels[0], wheels.at(-1)]
  if (!a || !z) return ''
  const e = 7 * dp
  const brass = {
    x: a.x - e,
    y: a.y - e - icons,
    w: z.x + z.w - a.x + e * 2,
    h: a.h + e * 2 + icons,
  }
  const many = wheels.length
  return (
    box(r.x + 3 * dp, r.y + 4 * dp, r.w, r.h, 12 * dp, { fill: 'rgba(40,30,30,.25)', w: 0 }) +
    box(r.x, r.y, r.w, r.h, 12 * dp, { fill: '#fffaf0', w: 0 }) +
    path(lines, { ink: '#cfe0ea', w: 1.6 * dp }) +
    box(r.x, r.y, r.w, r.h, 12 * dp, { ink: '#6e4a1c', w: 3 * dp }) +
    (ship
      ? badge(
          head.x + head.size * 0.72,
          head.y - head.size * 0.34,
          head.size * 0.72,
          '2',
          '#a8641a',
        )
      : '') +
    words(head.x + (ship ? head.size * 1.8 : 0), head.y, head.size, title, GIVEN) +
    words(sum.x, sum.y, sum.size, text, GIVEN) +
    box(brass.x, brass.y, brass.w, brass.h, 11 * dp, {
      fill: '#e0a33a',
      ink: '#6d4606',
      w: 3 * dp,
    }) +
    path(`M${n(brass.x + 10 * dp)} ${n(brass.y + 5 * dp)}h${n(brass.w - 20 * dp)}`, {
      ink: '#f7cf74',
      w: 3 * dp,
    }) +
    (icons ? wheels : [])
      .map((w, i) => {
        const size = (many - 1 - i) as Size
        const [iw, ih] = [w.w * 0.62, icons * 0.94]
        const one = span(size, 1)
        const u = size === 0 ? ih * 0.6 : Math.min(iw / one.w, ih / one.h)
        const { w: lw, h: lh } = span(size, u)
        return load(size, w.x + w.w / 2 - lw / 2, w.y - 4 * dp - (icons - lh) * 0.35, u)
      })
      .join('')
  )
}
/** One wheel: `at` is where it has rolled to, in digits, and `say` what is on its strip there. */
export function wheel(
  id: string,
  r: Rect,
  dp: number,
  at: number,
  say: (i: number) => string,
  blank: boolean,
  held: boolean,
): string {
  const pitch = r.h * 0.6
  const size = Math.min(r.w * 0.95, r.h * 0.56)
  const [cx, cy] = [r.w / 2, r.h / 2]
  let strip = ''
  for (let i = Math.floor(at) - 1; i <= Math.floor(at) + 2; i++) {
    const off = at - i
    if (Math.abs(off) > 1.3) continue
    const far = Math.min(1, Math.abs(off))
    strip += `<g opacity="${(1 - 0.62 * far).toFixed(2)}" transform="translate(${n(cx)} ${n(cy + off * pitch)}) scale(1 ${(1 - 0.3 * far).toFixed(3)})">${sign(0, 0, say(i), size, MADE)}</g>`
  }
  const d = r.h
  const arrows = blank
    ? path(
        `M${n(cx - 8 * dp)} ${n(cy - 5 * dp)}l${n(8 * dp)} ${n(-8 * dp)}l${n(8 * dp)} ${n(8 * dp)}` +
          `M${n(cx - 8 * dp)} ${n(cy + 5 * dp)}l${n(8 * dp)} ${n(8 * dp)}l${n(8 * dp)} ${n(-8 * dp)}`,
        { ink: '#b98a4a', w: 4 * dp },
      )
    : ''
  return (
    `<clipPath id="${id}"><rect width="${n(r.w)}" height="${n(r.h)}"/></clipPath><g transform="translate(${n(r.x)} ${n(r.y)})"><g data-wheel="" clip-path="url(#${id})">` +
    box(0, 0, r.w, d, 0, { fill: '#fffaf0', w: 0 }) +
    strip +
    arrows +
    [0.05, 0.11, 0.18]
      .map(
        (k) =>
          box(0, 0, r.w, d * k, 0, { fill: 'rgba(120,85,30,.18)', w: 0 }) +
          box(0, d * (1 - k), r.w, d * k, 0, { fill: 'rgba(120,85,30,.18)', w: 0 }),
      )
      .join('') +
    '</g></g>' +
    box(r.x, r.y, r.w, r.h, 8 * dp, { ink: held ? '#d9562f' : '#6d4606', w: (held ? 4 : 3) * dp })
  )
}
/** The tick stamp that comes down on the page. `t` from above to down. */
export function stamp(x: number, y: number, r: number, t: number): string {
  if (t <= 0) return ''
  const k = t < 0.5 ? 2.4 - 2.8 * t : 1 + 0.12 * Math.sin((t - 0.5) * Math.PI * 4) * (1 - t)
  const ink = '#c23b14'
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(-14) scale(${k.toFixed(3)})" opacity="${Math.min(1, t * 3).toFixed(2)}">${
    oval(0, 0, r, r, { fill: 'rgba(255,250,240,.82)', ink, w: r * 0.11 }) +
    oval(0, 0, r * 0.78, r * 0.78, { ink, w: r * 0.05 }) +
    path(
      `M${n(-r * 0.4)} ${n(r * 0.04)}L${n(-r * 0.08)} ${n(r * 0.36)}L${n(r * 0.46)} ${n(-r * 0.36)}`,
      { ink, w: r * 0.2 },
    )
  }</g>`
}

/** What is counted of each size once it is over: what stays, and what went. */
export interface Shelf {
  readonly stay: number
  readonly go: number
}
export interface Why {
  /** One sum, or two where some came and some went (LO-15). */
  readonly sums: readonly { readonly op: '+' | '−'; readonly paper: Paper }[]
  readonly shelves: readonly Shelf[]
  /** Whether a ship took some: if not, what there is is all of it (LO-10). */
  readonly ship: boolean
  /** What the player sent or wrote instead, digit by digit. */
  readonly own: {
    readonly name: string
    readonly digits: readonly number[]
    readonly ring: readonly boolean[]
  } | null
}
/** LO-11. `t` runs through the columns from the ones up. */
export function why(r: Rect, w: Why, dp: number, t: number): string {
  const many = w.shelves.length
  const pad = 10 * dp
  const paper =
    box(r.x, r.y, r.w, r.h, 12 * dp, { fill: '#fffaf0', ink: '#6e4a1c', w: 4 * dp }) +
    path(`M${n(r.x + 14 * dp)} ${n(r.y + 6 * dp)}h${n(r.w - 28 * dp)}`, {
      ink: '#f0dcb4',
      w: 4 * dp,
    })
  const label = Math.min(20 * dp, Math.max(14 * dp, r.h * 0.038))
  const names = [LABEL.sent, LABEL.wrote].map((l) => wide(l, label))
  const two = w.sums.length === 2
  const size0 = Math.min(34 * dp, r.h * 0.11)
  const side = w.own || two ? Math.max(...names) + size0 * 0.7 + 10 * dp : 30 * dp
  // The columns fill the card, as far as they can and still look like one number.
  const inner = { x: r.x + pad, w: r.w - pad * 2 }
  const col = Math.min(Math.max(118 * dp, r.h * 0.42), (inner.w - side * (two ? 0 : 1)) / many)
  const x0 = two
    ? inner.x + (inner.w - col * many) / 2
    : inner.x + side + (inner.w - side - col * many) / 2
  // From the top: the sum, what the player had, the shelves, and their names.
  const rows = w.own ? 4 : 3
  const size = Math.min(46 * dp, (r.h * 0.6) / (rows + 0.95) / 1.08)
  const line = size * 1.08
  const small = Math.max(13.2 * dp, size * 0.56)
  const y0 = r.y + 9 * dp + small * 0.5
  const done = t * (many + 0.6)
  // In a few steps, so that it isn't drawn anew for every frame.
  const seen = (i: number): number =>
    Math.round(Math.max(0, Math.min(1, done - (many - 1 - i))) * 4) / 4
  let s = ''
  const sum = (
    left: number,
    each: number,
    { op, paper: p }: Why['sums'][number],
    fs: number,
  ): void => {
    const y = (k: number): number => y0 + small * 0.55 + line * (k + 0.5)
    const add = op === '+'
    s += sign(left - fs * 0.35, y(1), op, fs * 1.05)
    s += path(`M${n(left - fs * 0.7)} ${n(y(1) + fs * 0.56)}H${n(left + each * many + 2 * dp)}`, {
      w: 3 * dp,
    })
    p.top.forEach((d, i) => {
      const x = left + each * (i + 0.5)
      const k = seen(i)
      s +=
        sign(x, y(0), String(d), fs) +
        sign(x, y(1), String(p.bottom[i] ?? 0), fs, add ? GIVEN : SHIP.ink)
      const over = p.small[i]
      if (over !== null && over !== undefined && k > 0) {
        s += `<g opacity="${k.toFixed(2)}">${sign(x, y0, String(over), small, '#c23b14')}${
          add
            ? ''
            : path(
                `M${n(x - fs * 0.32)} ${n(y(0) + fs * 0.28)}L${n(x + fs * 0.32)} ${n(y(0) - fs * 0.28)}`,
                { ink: '#c23b14', w: 2.6 * dp },
              )
        }</g>`
      }
      if (k > 0)
        s += `<g opacity="${k.toFixed(2)}">${sign(x, y(2), String(p.result[i] ?? 0), fs, LIT)}</g>`
      if (i < many - 1 && many - 1 - i === 3)
        for (const [row, ink] of [
          [0, GIVEN],
          [1, add ? GIVEN : SHIP.ink],
          [2, LIT],
        ] as const)
          if (row < 2 || k > 0) s += sign(x + fs * 0.42, y(row) + fs * 0.12, ',', fs, ink)
    })
  }
  if (two) {
    const half = inner.w / 2
    const big = Math.min(size, (half - 20 * dp) / many / 0.68)
    const loose = Math.min(big * 1.15, (half - big) / many)
    // The names of the second sum's rows stand between the two. Where that is too little room the digits move up and the sums apart.
    const named = Math.max(...names, wide(LABEL.wanted, label)) + 16 * dp
    const apart = w.own !== null && half - big * 0.7 - loose * many < named
    const fs = apart ? Math.min(big, (inner.w - named) / (1.8 * many + 1.4)) : big
    const each = apart ? fs * 0.9 : loose
    const middle = (half - fs * 0.7 - each * many) / 2
    const from = (k: number): number =>
      apart
        ? k === 0
          ? inner.x + fs * 0.7
          : inner.x + inner.w - each * many
        : inner.x + half * k + fs * 0.7 + middle
    w.sums.forEach((one, k) => {
      sum(from(k), each, one, fs)
    })
    s += own(from(1), each, fs)
  } else {
    const one = w.sums[0]
    if (one) sum(x0, col, one, size)
    s += own(x0, col, size)
  }
  function own(left: number, each: number, fs: number): string {
    if (!w.own || t < 0.98) return ''
    const y = y0 + small * 0.55 + line * 3.55
    // What it should have been has its name as well, where the player's own has.
    const name = (text: string, at: number, ink: string): string =>
      words(left - fs * 0.7 - 6 * dp - wide(text, label), at + label * 0.35, label, text, ink)
    const sent = w.own.name === LABEL.sent
    let o =
      name(w.own.name, y, MADE) +
      (sent ? name(LABEL.wanted, y - line * 2, SHIP.ink) : '') +
      name(sent ? LABEL.keeps : w.ship ? LABEL.left : LABEL.total, y - line, LIT)
    w.own.digits.forEach((d, i) => {
      const x = left + each * (i + 0.5)
      o += sign(x, y, String(d), fs, MADE)
      if (w.own?.ring[i]) o += ring(x, y, Math.min(fs * 0.56, each * 0.52), fs * 0.54)
      if (many - 1 - i === 3)
        o += sign(x + fs * 0.42 + (w.own?.ring[i] ? fs * 0.2 : 0), y + fs * 0.12, ',', fs, MADE)
    })
    return o
  }
  // The shelves, each under its column, with what stayed and then what went.
  const top = y0 + small * 0.55 + line * rows + 8 * dp
  const foot = r.y + r.h - 9 * dp - label
  w.shelves.forEach(({ stay, go }, i) => {
    const k = seen(i)
    const b = { x: x0 + col * i + 3 * dp, y: top, w: col - 6 * dp, h: foot - 5 * dp - top }
    s += `<g opacity="${(0.35 + 0.65 * k).toFixed(2)}">`
    s += box(b.x, b.y, b.w, b.h, 7 * dp, { fill: '#f6e7c6', ink: '#a5753a', w: 2.5 * dp })
    s += few(b, (many - 1 - i) as Size, stay, go, dp, k)
    const size0 = (many - 1 - i) as Size
    const long = SHELF[size0]
    // Its name, or its number where the column is too narrow for that.
    const text = wide(long, label) < col - 6 * dp ? long : comma(WORTH[size0] ?? 1)
    s += sign(b.x + b.w / 2, foot + label * 0.55, text, label, '#6e4a1c')
    s += '</g>'
  })
  return paper + s
}
/** A shelf's crates small, five to a row: those that stay, and on blue those that went. */
function few(b: Rect, size: Size, stay: number, go: number, dp: number, k: number): string {
  const lots = [
    [stay, false],
    [go, true],
  ].filter(([v]) => v) as [number, boolean][]
  const rows = lots.reduce((sum, [v]) => sum + Math.ceil(v / 5), 0)
  if (rows === 0) return ''
  const gap = 5 * dp
  const h = Math.min(Math.max(26 * dp, b.w / 4.6), (b.h - gap * (lots.length + 1)) / rows)
  const cell = Math.min((b.w - 8 * dp) / 5, h * 1.25)
  const u = Math.min(sideFor(size, cell * 0.9, h * 0.88), size === 0 ? h * 0.62 : 99)
  const high = rows * h + gap * (lots.length - 1)
  let y = b.y + (b.h - high) / 2
  let s = ''
  for (const [v, gone] of lots) {
    const r = Math.ceil(v / 5)
    if (gone)
      s += box(b.x + 3 * dp, y - 2 * dp, b.w - 6 * dp, r * h + 4 * dp, 5 * dp, {
        fill: '#b9dcf4',
        ink: SHIP.fill,
        w: 1.6 * dp,
      })
    for (let i = 0; i < v; i++)
      s += `<g transform="translate(${n(b.x + b.w / 2 + ((i % 5) - 2) * cell)} ${n(y + (Math.floor(i / 5) + 1) * h - h * 0.07)})" opacity="${gone ? (1 - 0.45 * k).toFixed(2) : '1'}">${stand(size, u)}</g>`
    y += r * h + gap
  }
  return s
}
