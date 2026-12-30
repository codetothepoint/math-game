// The calculator in its panel (specs/stalls/w09-hollow-shops.md HS-20 to HS-22): what is typed and what it comes to in the head, and the
// keys under it. It never takes a number from the scene, and says nothing about an answer.
import type { Scope } from '../drawing/scope.js'
import type { Effect } from '../sound/clips.ts'
import { fitted, text, wide } from '../stalls/shop/pen.ts'
import {
  answerSaid,
  answerText,
  KEYS,
  pieces,
  press,
  refused,
  SPOKEN,
  spoken,
  WIDE,
  type Calc,
  type CalcKey,
} from './sums.ts'

const INK = '#33264a'
const n = (v: number): string => v.toFixed(1)
/** How many seconds the display says that a key can't go there. */
export const REFUSES = 1.4
const REFUSED = 'can’t go there'
/** The display's height, and what of the panel's width the grip and the cross have. */
const HIGH = 50
const BESIDE = 84
/** An exponent's letters, for those of what it is on. */
const UP = 0.74

/** Signs are drawn, not written: the game's letters may have none for them. */
function face(name: CalcKey): string {
  const [a, w] = [7.2, 3.2]
  const line = (d: string, by = w): string =>
    `<path d="${d}" stroke="currentColor" stroke-width="${String(by)}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
  const dot = (y: number): string => `<circle cx="0" cy="${n(y)}" r="2.4" fill="currentColor"/>`
  const across = `M${n(-a)} 0h${n(2 * a)}`
  const signs: Partial<Record<CalcKey, string>> = {
    '+': line(`${across}M0 ${n(-a)}v${n(2 * a)}`),
    '−': line(across),
    '÷': line(across) + dot(-a) + dot(a),
    '×': line('M-5.8 -5.8l11.6 11.6m0 -11.6l-11.6 11.6'),
    '=': line(`M${n(-a)} -3.6h${n(2 * a)}M${n(-a)} 3.6h${n(2 * a)}`),
    '⌫': line(`M${n(a)} 0h${n(-2 * a)}m5.8 -5.8l-5.8 5.8l5.8 5.8`),
    // a number with a raised empty place
    '^':
      '<text x="-6" y="10.5" text-anchor="middle" font-size="20" fill="currentColor">x</text>' +
      line('M1.4 -12.6h8.8v8.8h-8.8z', 2.2),
  }
  const sign = signs[name]
  return sign
    ? `<svg viewBox="-14 -14 28 28" width="28" height="28" aria-hidden="true">${sign}</svg>`
    : `<span aria-hidden="true">${name}</span>`
}
/** What is typed, right to left from x, as small as it must be to fit. */
function typedSvg(sum: Calc, right: number, y: number, room: number): string {
  const most = 18
  const all = pieces(sum.typed)
  if (all.length === 0)
    return sum.out === null
      ? `<text x="${n(right)}" y="${n(y)}" text-anchor="end" font-size="${String(most)}" fill="${INK}">0</text>`
      : ''
  // An exponent stands close to its base, and a parenthesis to what is in it.
  const after = (i: number): number => {
    const [a, b] = [all[i], all[i + 1]]
    if (!a || !b) return 0
    return a.text === '(' || b.text === ')' || (b.up && !a.up) ? 0.05 : a.up ? 0.18 : 0.26
  }
  const long = (z: number): number =>
    all.reduce((w, p, i) => w + wide(p.text, p.up ? z * UP : z) + z * after(i), 0)
  const z = Math.min(most, (room / long(most)) * most)
  let x = right - long(z)
  return all
    .map(({ text: t, up }, i) => {
      const w = wide(t, up ? z * UP : z)
      const svg =
        t === '□'
          ? `<rect x="${n(x)}" y="${n(y - z * 1.02)}" width="${n(z * 0.42)}" height="${n(z * 0.46)}" rx="${n(z * 0.08)}" fill="none" stroke="${INK}" stroke-width="${n(z * 0.09)}" stroke-dasharray="${n(z * 0.12)} ${n(z * 0.1)}"/>`
          : `<text x="${n(x)}" y="${n(up ? y - z * 0.48 : y)}" font-size="${n(up ? z * UP : z)}" fill="${INK}">${t}</text>`
      x += w + z * after(i)
      return svg
    })
    .join('')
}

/** What a keyboard's keys do while it is open, beside pressing the calculator's own. */
const TYPED: Readonly<Record<string, CalcKey>> = {
  '+': '+',
  '-': '−',
  '*': '×',
  '/': '÷',
  '=': '=',
  '.': '.',
  ',': '.',
  '^': '^',
  '(': '(',
  ')': ')',
  Backspace: '⌫',
  Delete: 'C',
  ...Object.fromEntries(
    KEYS.flat()
      .filter((k) => /\d/.test(k))
      .map((k) => [k, k]),
  ),
}

export interface Calculator {
  readonly get: () => Calc
  /** With nothing refused, and as wide as the panel is. */
  layout(w: number): void
}
/** `head` has the grip and the cross already. */
export function makeCalculator(
  scope: Scope,
  { panel, head, body }: Readonly<Record<'panel' | 'head' | 'body', HTMLElement>>,
  env: {
    readonly kept: Calc
    play(effect: Effect): void
    say(words: string): void
    changed(): void
  },
): Calculator {
  const page = scope.root.ownerDocument
  let sum = env.kept
  let wideNow = 320
  let refusing: number | null = null
  const display = page.createElementNS('http://www.w3.org/2000/svg', 'svg')
  display.id = 'display'
  display.setAttribute('aria-hidden', 'true')
  head.append(display)

  function draw(): void {
    const [w, h] = [wideNow - BESIDE, HIGH]
    const right = w - 10
    display.setAttribute('viewBox', `0 0 ${n(w)} ${String(h)}`)
    display.classList.toggle('refused', refusing !== null)
    let s = typedSvg(sum, right, 22.5, w - 20)
    if (refusing !== null)
      // HS-21: in words too, in the place of the answer.
      s += text(right, 37, 16, REFUSED, { at: 'end', fill: '#8a2f1d' })
    else if (sum.out !== null) {
      // HS-21: = where that is all of it, and ≈ in its place where it is rounded.
      const said = answerText(sum.out)
      const line = said.startsWith('≈') || typeof sum.out === 'string' ? said : `= ${said}`
      s += text(right, 37, fitted([line], 21, 12, w - 20), line, { at: 'end' })
    }
    display.innerHTML = s
  }
  function settle(): void {
    if (refusing !== null) scope.clearTimeout(refusing)
    refusing = null
  }
  function type(k: CalcKey): void {
    const was = sum
    sum = press(sum, k)
    settle()
    if (refused(was, sum, k)) {
      refusing = scope.setTimeout(() => {
        refusing = null
        draw()
      }, REFUSES * 1000)
      env.play('back')
      env.say('That can’t go there.')
      draw()
      return
    }
    env.play('press')
    const { typed, out } = sum
    env.say(
      out === null
        ? spoken(typed) || '0'
        : `${spoken(typed)} ${typeof out === 'string' ? '' : 'equals '}${answerSaid(out)}`,
    )
    draw()
    env.changed()
  }

  body.append(
    ...KEYS.flat().map((k) => {
      const key = page.createElement('button')
      key.type = 'button'
      key.className = ['key', /[\d.]/.test(k) ? '' : k === '=' ? 'equals' : 'sign'].join(' ')
      key.classList.toggle('wide', WIDE.includes(k))
      key.setAttribute('aria-label', SPOKEN[k] ?? k)
      key.innerHTML = face(k)
      key.addEventListener('click', () => {
        type(k)
      })
      return key
    }),
  )
  // The button that opened it still has the keyboard then.
  scope.addEventListener('keydown', (e: KeyboardEvent) => {
    const k = TYPED[e.key]
    if (!k || panel.hidden || (scope.root.host as HTMLElement).hidden) return
    // Delete on one of the stall's own things was for that.
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    e.stopPropagation()
    type(k)
  })
  draw()
  return {
    get: () => sum,
    layout(w) {
      wideNow = w
      settle()
      draw()
    },
  }
}
