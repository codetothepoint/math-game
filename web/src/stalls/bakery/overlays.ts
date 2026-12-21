// DOM set over the scene at screen resolution: the recipe card's fraction (BK-75, BK-61, BK-62)
// and the slate's chalked lines (BK-70 to BK-73, BK-71a). Both are read-aloud objects with hit
// areas of at least 48 dp (CV-05).
import { el } from '../../dom.ts'
import {
  cardFace,
  CHALK_LINE_EM,
  CHALK_MAX_LINES,
  hitArea,
  slateText,
  type Layout,
  type Rect,
} from './layout.ts'
import { cardLabel, LABELS, type Fraction, type SlateView, type Unit } from './logic/index.ts'
import { cardDrawing } from './panel.ts'
import { CARD_PAPER, CHALK } from './places.ts'
import { place, stackedFraction } from './ui.ts'

export interface CardOverlay {
  readonly el: HTMLElement
  readonly drawing: HTMLElement
  setAmount(amount: Fraction, unit: Unit): void
  /** BK-62: the card's drawing (every round of the first visit; after that on a tap). */
  showDrawing(on: boolean): void
  place(l: Layout): void
}

export function createCard(onTap: () => void): CardOverlay {
  const face = el('span', { class: 'bk-card-face' })
  const button = el('button', { type: 'button', class: 'bk-card', 'data-testid': 'card' }, face)
  button.addEventListener('click', onTap)
  const drawing = el('div', { class: 'bk-card-drawing-box', 'aria-hidden': 'true' })
  drawing.hidden = true
  return {
    el: button,
    drawing,
    setAmount(amount, unit) {
      face.replaceChildren(stackedFraction(amount), el('span', { class: 'bk-unit' }, unit))
      button.setAttribute('aria-label', cardLabel(amount, unit))
      drawing.replaceChildren(cardDrawing(amount, unit === 'dozen' ? 'bar' : 'cup'))
    },
    showDrawing(on) {
      drawing.hidden = !on
    },
    place(l) {
      // BK-77: the fraction at least 14 dp; its backing grows past the paper where needed.
      const f = cardFace(l, CARD_PAPER)
      const r: Rect = f.rect
      const hit = hitArea(r)
      place(button, hit)
      // The face sits on the paper (or its grown backing) inside the larger hit area.
      face.style.left = `${String(r.x - hit.x)}px`
      face.style.top = `${String(r.y - hit.y)}px`
      face.style.width = `${String(r.w)}px`
      face.style.height = `${String(r.h)}px`
      face.style.fontSize = `${String(f.fontDp)}px`
      face.classList.toggle('bk-card-face-grown', f.grown)
      const size = Math.max(64, r.w * 1.8)
      place(drawing, {
        x: r.x + r.w / 2 - size / 2,
        y: r.y - size - 4,
        w: size,
        h: size,
      })
    },
  }
}

export interface SlateOverlay {
  readonly el: HTMLElement
  show(lines: readonly SlateView[]): void
  /** BK-73: how many of the latest lines are drawn (the rest are cut for space). */
  shown(): number
  /** BK-70: the newest line arrives with the chalk. */
  chalkIn(): void
  place(l: Layout): void
}

/** BK-71a: a smudged line is a chalk smear with no numerals in it. */
function smear(): HTMLElement {
  return el(
    'span',
    { class: 'bk-slate-line bk-smudged' },
    el('span', { class: 'bk-smear', 'aria-hidden': 'true' }),
  )
}

export function createSlate(onTap: () => void): SlateOverlay {
  const lines = el('span', { class: 'bk-slate-lines' })
  const button = el(
    'button',
    { type: 'button', class: 'bk-slate', 'aria-label': LABELS.slate, 'data-testid': 'slate' },
    lines,
  )
  button.addEventListener('click', onTap)
  let views: readonly SlateView[] = []
  // BK-73: how many of the latest lines fit on the part of the board in view.
  let fit = CHALK_MAX_LINES
  const shownCount = (): number => Math.min(views.length, Math.max(0, fit))
  const render = (): void => {
    const shown = views.slice(views.length - shownCount())
    lines.replaceChildren(
      ...shown.map((v) =>
        v.smudged
          ? smear()
          : el(
              'span',
              { class: 'bk-slate-line' },
              stackedFraction({ n: v.left.numerator, d: v.left.denominator }),
              el('span', { class: 'bk-eq' }, '='),
              stackedFraction({ n: v.right.numerator, d: v.right.denominator }),
            ),
      ),
    )
    button.hidden = shown.length === 0
  }
  return {
    el: button,
    show(next) {
      views = next
      render()
    },
    shown: shownCount,
    chalkIn() {
      const last = lines.lastElementChild
      last?.classList.add('bk-chalk-in')
    },
    place(l) {
      const text = slateText(l, CHALK)
      const area = text.rect
      const hit = hitArea(area)
      place(button, hit)
      lines.style.left = `${String(area.x - hit.x)}px`
      lines.style.top = `${String(area.y - hit.y)}px`
      lines.style.width = `${String(area.w)}px`
      lines.style.height = `${String(area.h)}px`
      lines.style.fontSize = `${String(text.fontDp)}px`
      lines.style.setProperty('--bk-chalk-line', `${String(text.fontDp * CHALK_LINE_EM)}px`)
      if (text.lines !== fit) {
        fit = text.lines
        render()
      }
    },
  }
}
