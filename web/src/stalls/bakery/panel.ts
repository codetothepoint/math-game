// specs/stalls/w04-bakery.md BK-50 to BK-53 and BK-87 (CV-08): the close-up panels, drawn as plain
// placeholders until painted art exists (§13): the 2-cup glass jug with its marks and the
// recipe's line, and the 12-hollow egg tray built from the tray-slot and tray-egg art. BK-62: the
// recipe card's drawing. All SVG is built with attributes and classes (no style attributes).
import { el } from '../../dom.ts'
import { TRAY_ART } from './assets.ts'
import {
  cardParts,
  EGG_COLS,
  EGG_ROWS,
  eggOutline,
  jugLine,
  jugMarks,
  hintJugParts,
  jugParts,
  jugStack,
} from './geometry.ts'
import { LABELS, type Fraction, type MeasureId } from './logic/index.ts'
import { svg } from './ui.ts'

export interface CloseUp {
  readonly el: HTMLElement
  /** Show the first n measures (or eggs) in the jug (or tray). */
  setCount(n: number): void
}

// The jug's glass in its viewBox (0 0 100 200).
const GLASS = { left: 14, right: 70, top: 14, bottom: 190 }
const yAt = (share: number): number => GLASS.bottom - share * (GLASS.bottom - GLASS.top)

/**
 * The jug. `why` (BK-50): eighths, or thirds for the third cup. `hint` (BK-87): the measure's own
 * marks, or the line alone while no measure is picked (level 5).
 */
export function jugView(
  amount: Fraction,
  measure: MeasureId | null,
  mode: 'why' | 'hint' = 'why',
): CloseUp {
  const parts = mode === 'hint' ? hintJugParts(measure) : jugParts(measure)
  const root = svg('svg', {
    viewBox: '0 0 100 200',
    class: 'bk-jug',
    role: 'img',
    'aria-label': LABELS.jug,
  })
  root.append(
    svg('path', {
      class: 'bk-jug-handle',
      d: `M ${String(GLASS.right)} 40 C 96 40 96 120 ${String(GLASS.right)} 120`,
    }),
  )
  const stack = svg('g', { class: 'bk-jug-stack' })
  root.append(stack)
  for (const m of parts === null ? [] : jugMarks(parts)) {
    const y = yAt(m.at)
    root.append(
      svg('line', {
        class: m.major ? 'bk-jug-mark bk-jug-major' : 'bk-jug-mark',
        x1: GLASS.left,
        x2: GLASS.left + (m.major ? 22 : 11),
        y1: y,
        y2: y,
      }),
    )
  }
  root.append(
    svg('rect', {
      class: 'bk-jug-glass',
      x: GLASS.left,
      y: GLASS.top,
      width: GLASS.right - GLASS.left,
      height: GLASS.bottom - GLASS.top,
      rx: 4,
    }),
  )
  const lineY = yAt(jugLine(amount))
  root.append(svg('line', { class: 'bk-jug-line', x1: 6, x2: 78, y1: lineY, y2: lineY }))
  const frame = el('div', { class: 'bk-closeup bk-closeup-jug' })
  frame.append(root)
  return {
    el: frame,
    setCount(n) {
      stack.replaceChildren()
      if (!measure || n <= 0) return
      for (const [from, to] of jugStack(measure, n)) {
        stack.append(
          svg('rect', {
            class: 'bk-jug-scoop',
            x: GLASS.left + 3,
            width: GLASS.right - GLASS.left - 6,
            y: yAt(to),
            height: yAt(from) - yAt(to),
          }),
        )
      }
    },
  }
}

/** BK-51: the egg tray, 3 rows of 4, with the recipe's outline around the first k hollows. */
export function eggTrayView(k: number): CloseUp {
  const grid = el('div', { class: 'bk-eggtray', role: 'img', 'aria-label': LABELS.eggTray })
  const eggs: HTMLElement[] = []
  for (let i = 0; i < EGG_ROWS * EGG_COLS; i++) {
    const egg = el('img', { class: 'bk-eggtray-egg', src: TRAY_ART.egg, alt: '' })
    egg.hidden = true
    eggs.push(egg)
    grid.append(
      el('div', { class: 'bk-eggtray-hollow' }, el('img', { src: TRAY_ART.slot, alt: '' }), egg),
    )
  }
  const outline = svg('svg', {
    class: 'bk-eggtray-outline',
    viewBox: `0 0 ${String(EGG_COLS)} ${String(EGG_ROWS)}`,
    preserveAspectRatio: 'none',
    'aria-hidden': 'true',
  })
  const points = eggOutline(k)
  if (points.length > 0)
    outline.append(
      svg('polygon', {
        class: 'bk-eggtray-line',
        points: points.map(([x, y]) => `${String(x)},${String(y)}`).join(' '),
        'vector-effect': 'non-scaling-stroke',
      }),
    )
  grid.append(outline)
  const frame = el('div', { class: 'bk-closeup bk-closeup-eggs' }, grid)
  return {
    el: frame,
    setCount(n) {
      eggs.forEach((e, i) => {
        e.hidden = i >= n
      })
    },
  }
}

/** BK-62: the card's drawing, a cup in parts (flour) or a bar in parts (a dozen), never 12 eggs. */
export function cardDrawing(amount: Fraction, kind: 'cup' | 'bar'): SVGElement {
  const root = svg('svg', { viewBox: '0 0 60 60', class: 'bk-card-drawing', 'aria-hidden': 'true' })
  const parts = cardParts(amount)
  if (kind === 'bar') {
    for (const p of parts) {
      root.append(
        svg('rect', {
          class: p.shaded ? 'bk-part bk-part-on' : 'bk-part',
          x: 4 + p.from * 52,
          y: 22,
          width: (p.to - p.from) * 52,
          height: 16,
        }),
      )
    }
    return root
  }
  // A cup: wider at the top, split bottom up.
  const top = 8
  const bottom = 54
  const xAt = (share: number, side: -1 | 1): number => 30 + side * (14 + share * 8)
  for (const p of parts) {
    const y0 = bottom - p.from * (bottom - top)
    const y1 = bottom - p.to * (bottom - top)
    const pts = [
      [xAt(p.from, -1), y0],
      [xAt(p.from, 1), y0],
      [xAt(p.to, 1), y1],
      [xAt(p.to, -1), y1],
    ]
    root.append(
      svg('polygon', {
        class: p.shaded ? 'bk-part bk-part-on' : 'bk-part',
        points: pts.map(([x, y]) => `${String(x)},${String(y)}`).join(' '),
      }),
    )
  }
  root.append(svg('path', { class: 'bk-part-handle', d: 'M 52 18 C 60 18 60 38 50 38' }))
  return root
}
