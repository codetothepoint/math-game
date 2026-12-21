// Small DOM pieces the Bakery shares: a stacked fraction (bakery.md §11: numerator over a
// horizontal bar, in the plain numeral face), the star meter (BK-86), and SVG elements. Styles
// are classes in bakery.css or element.style set in code, never style attributes in markup (the
// content security policy, specs/platform/web/README.md).
import { el } from '../../dom.ts'
import type { Fraction } from './logic/index.ts'

const SVG_NS = 'http://www.w3.org/2000/svg'

export function svg(
  tag: string,
  attrs: Readonly<Record<string, string | number>> = {},
): SVGElement {
  const node = document.createElementNS(SVG_NS, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v))
  return node
}

/** A fraction stacked over a bar; a whole number (1, 8/8 is not one) on its own. */
export function stackedFraction(f: Fraction, extraClass = ''): HTMLElement {
  const cls = `bk-frac${extraClass ? ` ${extraClass}` : ''}`
  if (f.d === 1) return el('span', { class: `${cls} bk-frac-whole` }, String(f.n))
  return el(
    'span',
    { class: cls },
    el('span', { class: 'bk-frac-n' }, String(f.n)),
    el('span', { class: 'bk-frac-bar', 'aria-hidden': 'true' }),
    el('span', { class: 'bk-frac-d' }, String(f.d)),
  )
}

/** A fraction and its unit, as an object shows it ("3/4 cup"); the reading goes in aria-label. */
export function fractionWithUnit(f: Fraction, unit: string, label: string): HTMLElement {
  return el(
    'span',
    { class: 'bk-amount', role: 'img', 'aria-label': label },
    stackedFraction(f),
    el('span', { class: 'bk-unit' }, unit),
  )
}

export const STAR_WORDS = ['No stars yet', 'One star of three', 'Two stars of three', 'Three stars']

/** BK-86: the meter as three stars, filled or outlined (shape, not colour alone). */
export function starMeter(): { el: HTMLElement; set(n: number): void; pop(i: number): void } {
  const stars = [0, 1, 2].map(() => el('span', { class: 'bk-star', 'aria-hidden': 'true' }, '☆'))
  const root = el('span', { class: 'bk-stars', role: 'img', 'aria-label': STAR_WORDS[0] }, ...stars)
  return {
    el: root,
    set(n) {
      stars.forEach((s, i) => {
        const lit = i < n
        s.textContent = lit ? '★' : '☆'
        s.classList.toggle('bk-star-on', lit)
      })
      root.setAttribute('aria-label', STAR_WORDS[Math.max(0, Math.min(3, n))] ?? '')
    },
    pop(i) {
      const s = stars[i]
      if (!s) return
      s.classList.remove('bk-star-pop')
      void s.getBoundingClientRect()
      s.classList.add('bk-star-pop')
    },
  }
}

/** Place an absolutely positioned element at a rectangle in dp. */
export function place(node: HTMLElement, r: { x: number; y: number; w: number; h: number }): void {
  node.style.left = `${String(r.x)}px`
  node.style.top = `${String(r.y)}px`
  node.style.width = `${String(r.w)}px`
  node.style.height = `${String(r.h)}px`
}
