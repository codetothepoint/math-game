// World 9's colors for the frame round a stall, and for its lessons (specs/design/world-09/look.md §3). The top bar is the
// game's own and is the same in every world.
import { C } from '../../places/world-09/colors.js'
import { widthOf } from '../bakery/view/writing.js'
import type { LessonLook } from '../bakery/view/lesson.js'
import type { Label, Rect, Skin } from '../shop/kind.ts'

export const INK = C.ink
export const PAPER = '#fffaf0'
/** In the lessons, what a graph has and what was done to it. */
export const GIVEN = '#2f4260'
export const MADE = '#c0533c'
/** CR-04: every number of the round has one color, wherever it is. What is needed has gold. */
export const START = '#26766f'
export const MINUTES = '#b9472f'
export const DOUBLE = '#3b66a0'
export const WAKE = '#74569c'
/** Gold words on paper. */
export const GOLDEN = '#80530f'
export const GOLD = C.gold2
/** What a flask that missed came to, on the equation. */
export const MISS = '#c0392b'
export const BLUE = '#8fd0d8'
export const ROSE = '#f2ab8f'
export const PALE = '#efe6d4'

const COLORS: Readonly<Record<Label, readonly [fill: string, edge: string, line: string]>> = {
  submit: ['#3f8a72', '#1f5a4c', '#163f38'],
  next: ['#3f8a72', '#1f5a4c', '#163f38'],
  again: [C.slate, '#2b4558', C.slateI],
  learnHow: [C.clay, '#8f3f30', C.clayI],
  forReal: ['#4f7388', '#2b4558', C.slateI],
}
const n = (v: number): string => v.toFixed(1)

function button({ x, y, w, h }: Rect, name: Label, label: string, on: boolean): string {
  const [fill, edge, line] = on ? COLORS[name] : ['#a9a4a6', '#7f7a80', '#6a6470']
  const r = Math.min(17, h * 0.32)
  const book = name === 'learnHow' && w > 146
  const tome = w > 190 ? 1 : 0.76
  // As big as the button lets it be.
  const size = Math.min(
    h * 0.46,
    name === 'learnHow' ? 24 : name === 'forReal' ? 18 : 30,
    // What has nothing beside it on its button.
    book ? Infinity : (w - 16) / widthOf(label, 1, 700),
    w *
      (name === 'submit'
        ? 0.2
        : name === 'learnHow' && book
          ? 0.126
          : name === 'forReal'
            ? 0.18
            : 0.45),
  )
  const middle = book ? x + w / 2 + 20 * tome : x + w / 2
  const [bx, by] = [x + (w > 190 ? 20 : 12), y + h / 2 - 11 * tome]
  return (
    `<rect x="${n(x)}" y="${n(y + 6)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}" fill="${edge}"/>` +
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${n(r)}" fill="${fill}" stroke="${line}" stroke-width="2.6"/>` +
    (name === 'learnHow'
      ? ''
      : `<rect x="${n(x + 9)}" y="${n(y + 5)}" width="${n(w - 18)}" height="7" rx="3.5" fill="#fff" fill-opacity=".28"/>`) +
    (book
      ? `<g transform="translate(${n(bx)} ${n(by)}) scale(${String(tome)})"><path d="M0 0q11 -5 18 2q7 -7 18 -2v20q-11 -5 -18 2q-7 -7 -18 -2z" fill="#fff" stroke="${line}" stroke-width="1.8" stroke-linejoin="round"/>` +
        `<path d="M18 2v20" stroke="${line}" stroke-width="1.8"/></g>`
      : '') +
    `<text x="${n(middle)}" y="${n(y + h / 2 + size * 0.36)}" text-anchor="middle" font-size="${n(size)}" font-weight="700" fill="#fff">${label}</text>`
  )
}
export const SKIN: Skin = {
  ink: INK,
  paper: PAPER,
  focus: [GOLD, INK],
  button,
  story: { paper: PAPER, ink: INK, soft: '#5d4d6b', close: [C.clay, C.clayI] },
}

export const LESSON_LOOK: LessonLook = {
  frame: C.slate2,
  paper: PAPER,
  art: '#e3edea',
  ink: INK,
  dots: [C.clay, '#d8cbb8'],
  go: { fill: '#3f8a72', edge: '#1f5a4c' },
  more: { fill: C.clay, edge: '#8f3f30' },
  quiet: { fill: '#eadfce', edge: '#bda891' },
}
