// What is beside the paper in Fold and snip: the picture to make, the folds to choose from, and how many snips are left
// (specs/games/w04-compass-point.md CO-301, CO-302 and CO-305).
import { box as rect, INK } from '../draw.ts'
import { card, legible, n, type Sheet, text } from '../fair.ts'
import * as rules from './paper.ts'
import { flat, foldIcon } from './pieces.ts'

export const NAMES: Readonly<Record<rules.Fold, string>> = {
  book: 'Like a book',
  up: 'Bottom up',
  corner: 'Corner up',
  twice: 'Twice',
  thrice: 'Three times',
}
export interface Room {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
const S = rules.N

/** How big the letters are on a fold's card, and how far its rows are apart. */
export const onChip = (dp: number): number => Math.max(19, legible(dp))
/** want: the picture's corner and the size of its squares; count: the card under it; chips: the folds. beat: 0 to 1, while one of them is to be chosen. */
export function panel(
  now: rules.Play,
  { want, count, chips, shape, dp }: { want: { x: number; y: number; k: number }; count: Room; chips: readonly Room[]; shape: Sheet['shape']; dp: number }, // prettier-ignore
  turned: number,
  beat: number,
): string {
  const { x, y, k } = want
  const p = rules.picture(now.picture)
  const pw = Math.max(S * k + 50, count.w * (shape === 'tall' ? 0 : 1))
  const px = x + (S * k) / 2 - pw / 2
  const waits = !now.fold
  // what it has become is said only once it lies open
  const flatNow = now.open && turned >= rules.CREASES[now.fold ?? 'book'].length
  const done = flatNow && rules.isDone(now)
  const bad = flatNow && !done
  const left = rules.left(now)
  // what there is to do, and under a count, how
  const said = done ? [`${p.name}!`] : bad ? ['Not yet. Look at', 'the red squares'] : waits ? ['First choose', 'a fold'] : now.open ? ['It opens...'] : left ? [`Snips left: ${String(left)}`, now.cut.length ? 'Tap again to put back' : 'Tap squares to snip'] : ['No snips left.', 'Open it!'] // prettier-ignore
  const counts = said[0]?.startsWith('Snips left') ?? false
  const even = said.length > 1 ? Math.min(25, count.w / 9.5) : Math.min(34, count.w / 7.6)
  const sizes = counts ? [Math.min(29, count.w / 7.6), Math.min(Math.max(21.5, legible(dp)), (count.w - 26) / (21 * 0.53))] : said.map(() => even) // prettier-ignore
  const all = sizes.reduce((h, z) => h + z * 1.16, 0)
  const title = Math.max(24, legible(dp))
  let foot = count.y + (count.h - all) / 2 + 1
  return (
    card(px, y - 40, pw, S * k + 58) +
    text(
      px + pw / 2,
      y - 11,
      title,
      `Make this: ${p.name.toLowerCase()}`.length * title * 0.517 < pw
        ? `Make this: ${p.name.toLowerCase()}`
        : p.name,
    ) + // prettier-ignore
    rect(px + 9, y - 2, pw - 18, S * k + 11, 8, { fill: '#e2b27a', w: 0 }) +
    `<g transform="translate(${n(x)} ${n(y + 3)})">${flat(rules.holes(p), k, p.paper)}</g>` +
    rect(count.x, count.y + 5, count.w, count.h, 14, { fill: '#c79a62', w: 4.5 }) +
    rect(count.x, count.y, count.w, count.h, 14, { fill: '#fffaf0', w: 4.5 }) +
    said
      .map((t, i) => {
        const z = sizes[i] ?? even
        foot += z * 1.16
        return text(count.x + count.w / 2, foot - z * 0.24, z, t, done ? '#2f7a43' : bad ? '#c0321f' : waits || (counts && i) ? '#a8431f' : INK) // prettier-ignore
      })
      .join('') +
    (chips.length && shape === 'wide' ? text(83, 84, 22, 'Fold it:', '#5a3214') : '') + // prettier-ignore
    chips
      .map((c, i) => {
        const f = p.folds[i] ?? 'book'
        const on = now.fold === f
        const words = NAMES[f].split(c.w < 150 ? / (?=\w+$)/ : /$^/)
        const long = Math.max(...words.map((t) => t.length))
        const big = Math.min(onChip(dp), (c.w - 12) / (long * 0.56))
        const step = Math.max(18, big * 0.96)
        // its edge glows while one of them is to be chosen
        const glow = waits ? `rgb(${[43, 34, 48].map((v, j) => String(Math.round(v + ([47, 111, 181][j] ?? 0) * beat - v * beat))).join(',')})` : INK // prettier-ignore
        const foot = c.y + c.h - (words.length > 1 ? 13 : 20) - (words.length - 1) * step
        const slim = c.w < 90
        const iconAt = c.y + (slim ? 36 : 42)
        return (
          `<g opacity="${done ? '0.45' : '1'}">` +
          rect(c.x, c.y + 6, c.w, c.h, 14, { fill: '#a87440', w: 4.5 }) +
          rect(c.x, c.y, c.w, c.h, 14, {
            fill: on ? '#fff0b0' : '#fffaf0',
            ink: on ? '#2f6fb5' : glow,
            w: on ? 7 : 4.5 + (waits ? beat * 2.5 : 0),
          }) + // prettier-ignore
          `<g transform="translate(${n(c.x + c.w / 2)} ${n(iconAt)}) scale(${slim ? '0.92' : '1.06'})">${foldIcon(f, p.paper, legible(dp) / 1.06)}</g>` + // prettier-ignore
          words.map((t, j) => text(c.x + c.w / 2, foot + j * step, big, t)).join('') +
          '</g>'
        )
      })
      .join('')
  )
}
