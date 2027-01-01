// Radhanath's list (specs/stalls/w04-surveyors-tent.md SV-05, SV-11, SV-17 to SV-19): which way each chest is from each landmark, what has to be
// written, and, in a result, what the player's own were.
import { box, INK, path } from '../../town-games/draw.ts'
import { widthOf } from '../bakery/view/writing.js'
import type { Rect } from '../shop/kind.ts'
import { MADE, words } from '../shop/look.ts'
import { little } from './compass.ts'
import { chest, shut } from './finds.ts'
import { icon, TITLE } from './landmarks.ts'
import { mole } from './mole.ts'
import { at, n, PALE, STRING, STRING_DARK, tick } from './pen.ts'
import { rect } from './plan.ts'
import { pulls, seenChest, writes, type Find, type Verdict, type Work } from './rounds.ts'
import { fitted, KEY, PAD, wide, type Foot, type Row, type Sheet } from './sheet.ts'
import { CARD } from './words.ts'

export const paper = (r: Rect): string =>
  box(r.x + 2, r.y + 5, r.w, r.h, 12, { fill: 'rgba(60,40,20,.24)', w: 0 }) +
  box(r.x, r.y, r.w, r.h, 12, { fill: '#fffaf0', ink: '#8a5426', w: 3.4 })
/** − or +, like everything in this shop that can be pressed. */
const keyCap = (r: Rect, more: boolean): string =>
  box(r.x + 1, r.y + 5, r.w - 2, r.h - 6, 11, { fill: '#2a6ba3', w: 0 }) +
  box(r.x + 1, r.y + 1, r.w - 2, r.h - 6, 11, { fill: '#bfe0f7', ink: '#1a568c', w: 2.6 }) +
  path(
    `M${n(r.x + r.w / 2 - 9)} ${n(r.y + r.h / 2 - 2)}h18${more ? `M${n(r.x + r.w / 2)} ${n(r.y + r.h / 2 - 11)}v18` : ''}`,
    { ink: '#123f68', w: 5 },
  )
/** The number between them, on a wheel that can be turned. `roll`: how far it is between two. */
function wheel(r: Rect, value: number | null, roll: number): string {
  const text = value === null ? CARD.blank : `${String(value)}°`
  const size = Math.min(26, (r.w - 8) / 2.5)
  const id = `svw${n(r.x)}-${n(r.y)}`.replace(/\./g, '_')
  const ribs = [0.07, 0.15, 0.85, 0.93]
    .map((k) => `M${n(r.x + 7)} ${n(r.y + 2 + (r.h - 6) * k)}h${n(r.w - 14)}`)
    .join('')
  return (
    box(r.x, r.y + 1, r.w, r.h - 6, 9, {
      fill: '#fff',
      ink: value === null ? '#b3341c' : '#1a568c',
      w: 2.8,
    }) +
    path(ribs, { ink: '#d5dfe8', w: 2.4 }) +
    `<clipPath id="${id}"><rect x="${n(r.x + 2)}" y="${n(r.y + 4)}" width="${n(r.w - 4)}" height="${n(r.h - 12)}"/></clipPath><g clip-path="url(#${id})">` +
    `<text x="${n(r.x + r.w / 2 + (value === null ? 0 : size * 0.1))}" y="${n(r.y + r.h / 2 - 2 + size * 0.35 + roll)}" font-size="${n(size)}" text-anchor="middle" fill="${value === null ? '#b3341c' : MADE}">${text}</text></g>`
  )
}
const LETTERS = '#3a2c3f'
/** A landmark's picture at the left of a row, with its name under it, or beside it where there is room for every name of the round. */
function who(
  f: Find,
  r: Row,
  size: number,
  /** Where its name has to end, if it stands beside the picture. */
  ends: number,
): string {
  const { box: b, mark: i } = r
  const kind = f.marks[i]?.kind ?? 'oak'
  const over = r.named === 'over'
  if (r.named === 'between' && r.num) {
    const q = Math.min(13, (13 * (r.num.w - 2)) / widthOf(TITLE[kind], 13, 700))
    const x = r.num.x + (r.num.w - widthOf(TITLE[kind], q, 700)) / 2
    return words(x, r.num.y + 11, q, TITLE[kind], LETTERS)
  }
  const high = over ? b.h - KEY - 6 : b.h
  const title = TITLE[kind]
  const longest = Math.max(...f.marks.map((m) => widthOf(TITLE[m.kind], 20, 700))) / 20
  const until = over ? b.x + b.w : ends
  // A row so low that the name can only stand beside its picture, which is as small as that needs.
  const low = high < 38
  const k = Math.min(
    low ? Math.max(0.4, Math.min(0.66, (until - b.x - 21 - longest * 12) / 45)) : 1.1,
    r.less ? 0.95 : 1.1,
    (high - 7) / 42,
  )
  const x = b.x + 11 + 21 * k
  const s = Math.min(size, (until - x - 24 * k - (low ? 7 : 12)) / longest)
  // Beside it, if it can be read there.
  if (over || low || s >= 17) {
    const q = Math.max(Math.min(s, 22, high * 0.72), 12)
    return (
      icon(kind, x, b.y + high / 2, k) +
      words(x + 24 * k + 3, b.y + high / 2 + q * 0.36, q, title, LETTERS)
    )
  }
  const q = Math.min(15, Math.max(12, b.h * 0.24))
  const k2 = Math.min(r.less ? 0.76 : 0.9, (b.h - q - 9) / 42)
  const top = b.y + (b.h - 42 * k2 - q - 1) / 2
  const mid = b.x + (r.less ? 28 : 30)
  return (
    icon(kind, mid, top + 21 * k2, k2) +
    words(mid - widthOf(title, q, 700) / 2, top + 42 * k2 + q, q, title, LETTERS)
  )
}
/** A number that ends at `x`, so that those over each other line up. */
const number = (x: number, y: number, size: number, text: string, fill = '#2b2230'): string =>
  `<text x="${n(x - widthOf(text, size, 700) / 2)}" y="${n(y + size * 0.355)}" font-size="${n(size)}" text-anchor="middle" fill="${fill}">${text}</text>`
const title = (x: number, y: number, size: number, text: string, fill: string): string =>
  `<text x="${n(x)}" y="${n(y)}" font-size="${n(size)}" text-anchor="middle" fill="${fill}">${text}</text>`
/** SV-17, SV-18: the barn is in the way. Its word is under it, or beside it in a low row. */
function blocked(x: number, b: Rect, i: number, room: number, small: boolean): string {
  const art = shut(STRING[i] ?? '', STRING_DARK[i] ?? '')
  const s = Math.max(small ? 10.4 : 12, Math.min(15, (15 * room) / widthOf(CARD.shut, 15, 700)))
  const y = b.y + b.h / 2
  const word = widthOf(CARD.shut, s, 700)
  const k = Math.min(0.9, (b.h - 4) / 26, (room - 5 - word) / 46)
  if (b.h < 41 && k > 0.55) {
    const all = 46 * k + 5 + word
    return (
      at(x - all / 2 + 22 * k, y, art, k) +
      title(x + all / 2 - word / 2, y + s * 0.36, s, CARD.shut, '#a82c16')
    )
  }
  const k2 = Math.min(1.3, (b.h - s - 9) / 25, room / 51)
  const top = b.y + (b.h - 25 * k2 - s - 1) / 2
  return at(x, top + 12 * k2, art, k2) + title(x, top + 25 * k2 + s * 0.94, s, CARD.shut, '#a82c16')
}
/** Its string's color down the side of a row, and all of it lit when the compass is on it. */
const strip = (b: Rect, i: number, lit: boolean, under = 0): string => {
  const high = Math.min(b.h - under - 8, 30)
  return (
    (lit
      ? box(b.x, b.y + 1.5, b.w, b.h - 3, 8, {
          fill: PALE[i] ?? '',
          ink: STRING_DARK[i] ?? INK,
          w: 2.2,
        })
      : '') +
    box(b.x + 1, b.y + (b.h - under - high) / 2, 5, high, 2.5, { fill: STRING[i] ?? '', w: 0 })
  )
}
function note({ box: r, rows }: Foot, small: boolean): string {
  const least = small ? 11 : 14
  const one = rows.length === 1 && rows[0] !== CARD.foot.join(' ')
  const from = one ? 0 : 38
  const size = Math.max(
    least,
    Math.min(
      18,
      r.h / rows.length / 1.18,
      (17 * (r.w - from - 2)) / Math.max(...rows.map((t) => widthOf(t, 17, 700))),
    ),
  )
  const y = r.y + r.h / 2
  const at1 = (i: number): number => y + (i - (rows.length - 1) / 2) * size * 1.2 + size * 0.36
  if (one)
    return words(
      r.x + (r.w - widthOf(rows[0] ?? '', Math.min(size, 15), 700)) / 2,
      at1(0),
      Math.min(size, 15),
      rows[0] ?? '',
      '#6e3c17',
    )
  return (
    little(r.x + 17, y + 3, Math.min(15, r.h * 0.3)) +
    rows.map((t, i) => words(r.x + from, at1(i), size, t, '#6e3c17')).join('')
  )
}
/** SV-19: what the mole has been told already, with its tick, and the dots that it is drawn with in the field. */
function told(b: Rect, name: string, deg: number): string {
  const y = b.y + b.h / 2
  const k = Math.min(0.62, (b.h + 2) / 62)
  const x = b.x + 12 + 24 * k
  const text = `${name} ${String(deg)}°`
  const all = (widthOf(text, 20, 700) + widthOf(CARD.done, 20, 700)) / 20
  const size = Math.min(19, b.h * 0.62, (b.w - 54 - 48 * k) / all)
  const from = x + 24 * k + 8
  const far = b.x + b.w - 8 - widthOf(CARD.done, size, 700)
  return (
    at(x, y + 27 * k, mole('ask'), k) +
    words(from, y + size * 0.36, size, text, '#5d4a35') +
    words(far, y + size * 0.36, size, CARD.done, '#1f7a33') +
    tick(far - 13, y, Math.min(9, b.h * 0.36))
  )
}

export interface Shown {
  readonly work: Work
  readonly active: number
  /** The number that is being turned, and how far it is between two. */
  readonly roll: { readonly mark: number; readonly by: number } | null
}
/** The card while the player works. */
export function list(
  c: Rect,
  s: Sheet,
  f: Find,
  small: boolean,
  { work, active, roll }: Shown,
): string {
  const seen = seenChest(f)
  let out = paper(c)
  for (const h of s.heads) out += words(h.x, h.y, h.size, h.text, '#6e3c17')
  s.tops.forEach(
    (x, i) =>
      (out += at(
        x,
        s.colY,
        chest(0, String(i + 1)),
        Math.min(1, (s.colY - c.y - (s.colY - c.y > 70 ? 34 : 6)) / 40),
      )),
  )
  if (s.rule)
    out += path(`M${n(s.rule[0])} ${n(s.rule[1])}v${n(s.rule[2])}`, { ink: '#e0cfb0', w: 2.6 })
  for (const r of s.rows) {
    const { box: b, mark: i } = r
    const y = b.y + b.h / 2
    const right = b.x + b.w - 12
    if (r.what === 'given') {
      out += told(b, TITLE[f.marks[i]?.kind ?? 'oak'], f.marks[i]?.to[seen] ?? 0)
      continue
    }
    out += strip(b, i, i === active && r.what !== 'shut', r.named === 'over' ? KEY + 4 : 0)
    const cols = s.cols.length ? s.cols : [right]
    const ends =
      r.less?.x ?? (r.what === 'shut' ? b.x + b.w - 112 : (cols[0] ?? right) - wide(s.size))
    out += who(f, r, Math.min(r.what === 'shut' ? 17 : 22, s.size), ends)
    if (r.what === 'dig')
      cols.forEach((x, c1) => {
        const d = f.marks[i]?.to[c1]
        out +=
          typeof d === 'number'
            ? number(x, y, s.size, `${String(d)}°`)
            : blocked(s.tops[c1] ?? x, b, i, (s.tops[1] ?? 0) - (s.tops[0] ?? 0) - 5, small)
      })
    else if (r.what === 'shut')
      out += blocked(
        b.x + b.w - 62,
        { ...b, h: Math.min(b.h, 40), y: b.y + Math.max(0, b.h - 40) / 2 },
        i,
        99,
        small,
      )
    else if (r.less && r.num && r.more)
      out +=
        keyCap(r.less, false) +
        wheel(
          r.named === 'between' ? { ...r.num, y: r.num.y + 14, h: r.num.h - 14 } : r.num,
          work.wrote[i] ?? null,
          roll?.mark === i ? roll.by : 0,
        ) +
        keyCap(r.more, true)
  }
  if (s.foot) out += note(s.foot, small)
  return out
}

/** SV-11: the card beside a result. `shown`: how far each row's tick is, and last the words at its foot. */
export function result(
  c: Rect,
  f: Find,
  work: Work,
  v: Verdict,
  shown: readonly number[],
  small: boolean,
): string {
  const x = c.x + PAD
  const w = c.w - PAD * 2
  const two = f.job === 'both'
  const rows = f.marks.map((_, i) => i).filter((i) => pulls(f, i) || writes(f, i))
  // Which columns there are: what the list said, where it did, and the player's own.
  const said = f.job === 'dig' || f.job === 'mixed' ? 1 : two && w > 170 ? 2 : 0
  const note = v.right && c.h > 30 + rows.length * 30 + 26 ? 28 : 0
  const high = Math.min(120, (c.h - 33 - 6 - note) / rows.length)
  // What is over is shared out, so that a big card isn't empty at its foot.
  const top = c.y + 33 + (c.h - 33 - 6 - note - high * rows.length) * 0.4
  // Names stand under the pictures, unless the card is wide.
  const named = w > 300 && high < 60 ? 104 : 50
  const gap = Math.min(128, (w - named - 24) / (said + 1))
  const size = Math.min(44, high * 0.62, gap / 2.25)
  const mids = Array.from({ length: said + 1 }, (_, i) => x + w - 24 - gap * (said - i + 0.5))
  const ends = mids.map((m) => m + wide(size) / 2)
  const titles = Math.max(
    small ? 11 : 14,
    Math.min(18, (17 * (gap - 8)) / widthOf(CARD.list, 17, 700)),
  )
  let out = paper(c)
  out += title(mids[said] ?? x, top - 9, titles, CARD.yours, MADE)
  for (let i = 0; i < said; i++)
    out += two
      ? at(
          mids[i] ?? x,
          top - 1,
          chest(v.found[i] ? 1 : 0, String(i + 1)),
          v.found[i] ? 0.56 : 0.68,
        )
      : gap < 54
        ? CARD.list
            .split(' ')
            .map((t, k) => title(mids[i] ?? x, top - 9 - 12 * (1 - k), 12, t, '#6e3c17'))
            .join('')
        : title(mids[i] ?? x, top - 9, titles, CARD.list, '#6e3c17')
  rows.forEach((i, k) => {
    const b = rect(x - 4, top + k * high, w + 8, high)
    const bad = !v.right && v.mark === i
    const y = b.y + b.h / 2
    out +=
      strip(b, i, bad) + who(f, { mark: i, box: b, what: 'dig' }, 20, (ends[0] ?? 0) - wide(size))
    for (let q = 0; q < said; q++) {
      const d = f.marks[i]?.to[f.job === 'mixed' && writes(f, i) ? 1 : q]
      // What has to be read off the compass isn't given after a miss.
      if (writes(f, i) && !v.good[i])
        out += title(mids[q] ?? x, y + size * 0.355, size, '?', '#6e3c17')
      else if (typeof d === 'number') out += number(ends[q] ?? x, y, size, `${String(d)}°`)
      else out += blocked(mids[q] ?? x, b, i, gap - 4, small)
    }
    const got = work.at[i] ?? work.wrote[i]
    out +=
      typeof got === 'number'
        ? number(ends[said] ?? x, y, size, `${String(got)}°`, bad ? '#b3341c' : MADE)
        : title(mids[said] ?? x, y + size * 0.355, size, '–', bad ? '#b3341c' : MADE)
    if (v.good[i]) out += tick(b.x + b.w - 15, y, Math.min(10, high * 0.3), shown[k] ?? 1)
  })
  const t = shown[rows.length] ?? 1
  if (note && t > 0) {
    const s = fitted(CARD.spot, 18, small ? 11 : 14, w)
    out += `<g opacity="${n(t)}">${title(c.x + c.w / 2, top + high * rows.length + 19, s, CARD.spot, '#6e3c17')}</g>`
  }
  return out
}
