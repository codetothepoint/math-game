// DOM set over the scene at screen resolution: the recipe card's fraction (BK-75, BK-61, BK-62)
// and the slate's chalked lines (BK-70 to BK-73). Both are read-aloud objects with hit areas of
// at least 48 dp (CV-05).
import { el } from '../../dom.ts'
import { hitArea, rectToScreen, type Layout, type Rect } from './layout.ts'
import { readAmount, type Fraction, type SlateView, type Unit } from './logic/index.ts'
import { cardDrawing } from './panel.ts'
import { CARD_PAPER, CHALK } from './places.ts'
import { place, stackedFraction } from './ui.ts'

export interface CardOverlay {
  readonly el: HTMLElement
  readonly drawing: HTMLElement
  setAmount(amount: Fraction, unit: Unit): void
  /** BK-62: the card's drawing shows while it is taught, and again on a tap, for the round. */
  showDrawing(on: boolean): void
  place(l: Layout): void
}

export function createCard(onTap: () => void): CardOverlay {
  const face = el('span', { class: 'bk-card-face' })
  const button = el('button', { type: 'button', class: 'bk-card', 'data-testid': 'card' }, face)
  button.addEventListener('click', onTap)
  const drawing = el('div', { class: 'bk-card-drawing-box', 'aria-hidden': 'true' })
  drawing.hidden = true
  let paper: Rect = { x: 0, y: 0, w: 0, h: 0 }
  return {
    el: button,
    drawing,
    setAmount(amount, unit) {
      face.replaceChildren(stackedFraction(amount), el('span', { class: 'bk-unit' }, unit))
      button.setAttribute('aria-label', `The recipe card: ${readAmount(amount, unit)}`)
      drawing.replaceChildren(cardDrawing(amount, unit === 'dozen' ? 'bar' : 'cup'))
    },
    showDrawing(on) {
      drawing.hidden = !on
    },
    place(l) {
      paper = rectToScreen(l, CARD_PAPER)
      const hit = hitArea(paper)
      place(button, hit)
      // The face sits on the paper inside the larger hit area.
      face.style.left = `${String(paper.x - hit.x)}px`
      face.style.top = `${String(paper.y - hit.y)}px`
      face.style.width = `${String(paper.w)}px`
      face.style.height = `${String(paper.h)}px`
      face.style.fontSize = `${String(Math.max(7, paper.h * 0.34))}px`
      const size = Math.max(64, paper.w * 1.8)
      place(drawing, {
        x: paper.x + paper.w / 2 - size / 2,
        y: paper.y - size - 4,
        w: size,
        h: size,
      })
    },
  }
}

export interface SlateOverlay {
  readonly el: HTMLElement
  show(lines: readonly SlateView[]): void
  /** BK-70: the newest line arrives with the chalk. */
  chalkIn(): void
  place(l: Layout): void
}

export function createSlate(onTap: () => void): SlateOverlay {
  const lines = el('span', { class: 'bk-slate-lines' })
  const button = el(
    'button',
    { type: 'button', class: 'bk-slate', 'aria-label': 'The slate', 'data-testid': 'slate' },
    lines,
  )
  button.addEventListener('click', onTap)
  return {
    el: button,
    show(views) {
      lines.replaceChildren(
        ...views.map((v) =>
          el(
            'span',
            { class: v.smudged ? 'bk-slate-line bk-smudged' : 'bk-slate-line' },
            stackedFraction({ n: v.left.numerator, d: v.left.denominator }),
            el('span', { class: 'bk-eq' }, '='),
            stackedFraction({ n: v.right.numerator, d: v.right.denominator }),
          ),
        ),
      )
      button.hidden = views.length === 0
    },
    chalkIn() {
      const last = lines.lastElementChild
      last?.classList.add('bk-chalk-in')
    },
    place(l) {
      const area = rectToScreen(l, CHALK)
      const hit = hitArea(area)
      place(button, hit)
      lines.style.left = `${String(area.x - hit.x)}px`
      lines.style.top = `${String(area.y - hit.y)}px`
      lines.style.width = `${String(area.w)}px`
      lines.style.height = `${String(area.h)}px`
      lines.style.fontSize = `${String(Math.max(6, (area.h / 4) * 0.36))}px`
    },
  }
}
