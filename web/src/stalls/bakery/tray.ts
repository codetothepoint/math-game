// specs/stalls/w04-bakery.md BK-30 to BK-36, BK-76, BK-77 and canvas CV-05 to CV-07: the tray, in
// screen space along the bottom (the source, the measure or measures in play, the board of
// slots) and the controls Into the bowl, Use the jug and Next batch. Pieces are 56 dp, controls
// 48 dp (tier-adventure §3.3). Nothing on the tray shows a total or a mark (BK-34).
import { el } from '../../dom.ts'
import { measureArt, TRAY_ART } from './assets.ts'
import {
  canCommit,
  LABELS,
  MEASURES,
  measureName,
  type Board,
  type FlourMeasureId,
  type MeasureId,
} from './logic/index.ts'
import { stackedFraction } from './ui.ts'

/** BK-77: the stamped fraction is at least 14 dp (tier-adventure §3.2, ticks). */
export const STAMP_DP = 14

/** BK-77: the tin cups' sizes on the tray come from scale; the 1/8 scoop is its own art. */
export const MEASURE_SCALE: Readonly<Record<MeasureId, number>> = {
  half: 100,
  third: 85,
  quarter: 70,
  eighth: 100,
  egg: 100,
}

export interface TrayHandlers {
  readonly source: () => void
  readonly slot: (i: number) => void
  readonly measure: (m: MeasureId) => void
  readonly commit: () => void
  readonly hint: () => void
  readonly next: () => void
}

export type TrayPhase = 'build' | 'baking' | 'next'

export interface Tray {
  /** The strip along the bottom. */
  readonly el: HTMLElement
  /** Into the bowl and Next batch; the mount puts them top right on one-row trays (BK-76). */
  readonly actions: HTMLElement
  /** Use the jug (BK-87): with the actions on two-row trays, by the caption on one-row trays. */
  readonly hint: HTMLElement
  setRows(rows: 1 | 2, bottomInset: number): void
  show(board: Board, phase: TrayPhase): void
  /** tier-adventure §3.4's settle on a slot that just filled. */
  settle(slot: number): void
  /** BK-110: the flour puff over the sack. */
  puff(): void
  /** The filled slots' pieces, left to right (for the Into the bowl beat). */
  filledPieces(): HTMLElement[]
  /** BK-35: Into the bowl locks the board at once: no more taps on the tray. */
  freeze(): void
}

function measurePiece(m: MeasureId, cls: string): HTMLElement {
  const img = el('img', {
    class: `bk-art bk-size-${String(MEASURE_SCALE[m])}`,
    src: measureArt(m),
    alt: '',
  })
  img.style.transform = `scale(${String(MEASURE_SCALE[m] / 100)})`
  if (m === 'egg') return el('span', { class: cls }, img)
  const stamp = el(
    'span',
    { class: 'bk-stamp', 'aria-hidden': 'true' },
    stackedFraction(MEASURES[m].size),
  )
  stamp.style.fontSize = `${String(STAMP_DP)}px`
  return el('span', { class: cls }, img, stamp)
}

const measureLabel = (m: MeasureId): string =>
  m === 'egg' ? 'An egg' : measureName(m as FlourMeasureId).replace(/^./, (c) => c.toUpperCase())

/** Which piece an element is (the source, a measure, the n-th slot), to keep focus across a redraw. */
function pieceKey(e: HTMLElement): string {
  const parent = e.parentElement
  const index = parent ? [...parent.children].indexOf(e) : -1
  return `${e.dataset['testid'] ?? e.dataset['measure'] ?? ''}:${String(index)}`
}

export function createTray(h: TrayHandlers): Tray {
  const tools = el('div', { class: 'bk-tray-tools' })
  const board = el('div', { class: 'bk-tray-board', role: 'group', 'aria-label': 'The board' })
  const end = el('div', { class: 'bk-tray-end' })
  const root = el('div', { class: 'bk-tray', 'data-testid': 'tray' }, tools, board, end)

  const commitButton = el(
    'button',
    { type: 'button', class: 'bk-button bk-commit', 'data-testid': 'commit' },
    LABELS.intoTheBowl,
  )
  const hintButton = el(
    'button',
    { type: 'button', class: 'bk-button bk-hint', 'data-testid': 'hint' },
    LABELS.useTheJug,
  )
  const nextButton = el(
    'button',
    { type: 'button', class: 'bk-button bk-next', 'data-testid': 'next' },
    LABELS.nextBatch,
  )
  const actions = el('div', { class: 'bk-actions' }, hintButton, commitButton, nextButton)
  // BK-76: two-row trays put the controls at the tray's right end.
  end.append(actions)
  commitButton.addEventListener('click', () => {
    h.commit()
  })
  hintButton.addEventListener('click', () => {
    h.hint()
  })
  nextButton.addEventListener('click', () => {
    h.next()
  })

  let sourceButton: HTMLElement | null = null
  let slots: HTMLElement[] = []
  let shownCount = 0

  const button = (cls: string, label: string, onTap: () => void, ...kids: Node[]): HTMLElement => {
    const b = el(
      'button',
      { type: 'button', class: `bk-piece ${cls}`, 'aria-label': label },
      ...kids,
    )
    b.addEventListener('click', onTap)
    return b
  }

  return {
    el: root,
    actions,
    hint: hintButton,
    setRows(rows, bottomInset) {
      root.classList.toggle('bk-rows-1', rows === 1)
      root.classList.toggle('bk-rows-2', rows === 2)
      root.style.paddingBottom = `${String(bottomInset + 4)}px`
      if (rows === 2) {
        end.append(actions)
        actions.prepend(hintButton)
      }
    },
    show(b, phase) {
      // Pieces are drawn afresh; keep the keyboard's place on the same piece.
      const active = document.activeElement
      const focusKey =
        active instanceof HTMLElement &&
        root.contains(active) &&
        active.classList.contains('bk-piece')
          ? pieceKey(active)
          : null
      const level3 = b.round.unit === 'dozen'
      const locked = b.locked || phase !== 'build'
      root.classList.toggle('bk-locked', locked)
      // The source: the flour sack, or at level 3 the egg basket (BK-30).
      sourceButton = button(
        'bk-source',
        level3 ? 'The egg basket' : 'The flour sack',
        h.source,
        el('img', { class: 'bk-art', src: level3 ? TRAY_ART.basket : TRAY_ART.sack, alt: '' }),
      )
      sourceButton.dataset['testid'] = 'source'
      const measureButtons = level3
        ? []
        : b.round.measures.map((m) => {
            const piece = button(
              'bk-measure',
              measureLabel(m),
              () => {
                h.measure(m)
              },
              measurePiece(m, 'bk-measure-art'),
            )
            piece.dataset['measure'] = m
            if (b.round.level === 5) {
              piece.setAttribute('aria-pressed', String(b.picked === m))
              piece.classList.toggle('bk-lifted', b.picked === m)
            }
            return piece
          })
      tools.replaceChildren(sourceButton, ...measureButtons)
      tools.style.gridTemplateRows = ''
      // The board: the level's slot count every round (BK-34), filled from the left.
      const cols = Math.ceil(b.slots / 2)
      board.style.setProperty('--bk-cols', String(cols))
      slots = Array.from({ length: b.slots }, (_, i) => {
        // After Into the bowl the measures are in the bowl, so the board shows empty.
        const filled = phase === 'build' && i < b.count && b.picked !== null
        const kids: Node[] = [
          el('img', { class: 'bk-art bk-slot-art', src: TRAY_ART.slot, alt: '' }),
        ]
        if (filled && b.picked) kids.push(measurePiece(b.picked, 'bk-slot-measure'))
        const label = filled && b.picked ? `${measureLabel(b.picked)}, tip it back` : 'Empty slot'
        const s = button(
          filled ? 'bk-slot bk-filled' : 'bk-slot',
          label,
          () => {
            h.slot(i)
          },
          ...kids,
        )
        s.dataset['testid'] = 'slot'
        return s
      })
      board.replaceChildren(...slots)
      shownCount = phase === 'build' ? b.count : 0
      if (focusKey !== null) {
        const same = [...root.querySelectorAll<HTMLElement>('.bk-piece')].find(
          (p) => pieceKey(p) === focusKey,
        )
        same?.focus({ preventScroll: true })
      }
      commitButton.hidden = phase !== 'build'
      ;(commitButton as HTMLButtonElement).disabled = phase !== 'build' || !canCommit(b)
      hintButton.hidden = !(phase === 'build' && b.hint === 'offered')
      nextButton.hidden = phase !== 'next'
    },
    settle(slot) {
      const s = slots[slot]
      if (!s) return
      s.classList.remove('bk-settle')
      void s.offsetWidth
      s.classList.add('bk-settle')
    },
    puff() {
      if (!sourceButton) return
      const old = sourceButton.querySelector('.bk-puff')
      old?.remove()
      sourceButton.append(el('span', { class: 'bk-puff', 'aria-hidden': 'true' }))
    },
    filledPieces() {
      return slots.slice(0, shownCount)
    },
    freeze() {
      root.classList.add('bk-locked')
      commitButton.hidden = true
      hintButton.hidden = true
    },
  }
}
