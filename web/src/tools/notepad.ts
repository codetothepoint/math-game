// The notepad in its panel (specs/stalls/w09-hollow-shops.md HS-22, HS-22a): what a finger, a pen and a keyboard do on the page of
// ./pad.ts, and the buttons over it.
import type { Scope } from '../drawing/scope.js'
import type { Effect } from '../sound/clips.ts'
import {
  cleared,
  drawn,
  FINE,
  LETTERS,
  padOf,
  PAGE,
  pathOf,
  paused,
  POINTS,
  rubbed,
  rubs,
  simple,
  typed,
  undone,
  type Pad,
  type Page,
  type Stroke,
} from './pad.ts'

type Mode = 'draw' | 'type' | 'rub'
const SVG = 'http://www.w3.org/2000/svg'
/** How near a line the middle of a finger that rubs has to come, in dp. */
const RUBS = 8
/** After so many seconds without a letter, what is typed next is another stretch of typing. */
const PAUSE = 1.5
/** Under this, in half a dp, a finger's next point says nothing new. */
const STEP = 1.2

const icon = (inner: string): string =>
  `<svg viewBox="0 0 28 28" width="28" height="28" aria-hidden="true" fill="none" stroke="#33264a" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`
const PICTURE = {
  draw: icon(
    '<path d="M4.5 23.5l1.6 -6.4L18.4 4.8l4.8 4.8L10.9 21.9z" fill="#fbc84a"/><path d="M15.4 7.8l4.8 4.8"/><path d="M4.5 23.5l1.6 -6.4l4.8 4.8z" fill="#fff"/><path d="M4.5 23.5l1.9 -.5l-1.4 -1.4z" fill="#33264a"/>',
  ),
  type: '<span aria-hidden="true">Aa</span>',
  rub: icon(
    '<path d="M3.6 17.6L14.6 6.6l8.2 8.2l-7.6 7.6H8.4z" fill="#fff"/><path d="M9.6 11.6l8.2 8.2L22.8 14.8L14.6 6.6z" fill="#e58f86"/><path d="M8.4 22.4H24"/>',
  ),
  undo: icon('<path d="M10.4 5.4L4.6 11.2l5.8 5.8M5 11.2h11.4a6 6 0 0 1 0 12H11"/>'),
  fresh: icon(
    '<path d="M6 3.6h11l5.4 5.4v15.4H6z" fill="#fff"/><path d="M17 3.6v5.4h5.4"/><path d="M14.2 12.4v8M10.2 16.4h8"/>',
  ),
} as const

export interface Notepad {
  readonly get: () => Page
  /** Where the page is in the panel, how big a dp of it is there, and where the panel is in the layer. */
  layout(at: {
    readonly x: number
    readonly y: number
    readonly k: number
    readonly panel: { readonly x: number; readonly y: number }
  }): void
  /** It has just been opened: with the pencil. */
  open(): void
  /** Whatever a finger or the keyboard is in the middle of is over. */
  rest(): void
  /** The foot of the line that is being typed, from the page's top; null while nothing is typed. */
  line(): number | null
}

export function makeNotepad(
  scope: Scope,
  { head, body }: Readonly<Record<'head' | 'body', HTMLElement>>,
  env: {
    readonly kept: Page
    play(effect: Effect): void
    say(words: string): void
    /** The page has changed. */
    changed(): void
    /** The keyboard has come or gone, or the line that is typed is another. */
    moved(): void
    /** Whether the phone's keyboard is up. */
    keyboard(): boolean
    /** Where the layer's own corner is in the window. */
    corner(): { readonly x: number; readonly y: number }
  },
): Notepad {
  const page = scope.root.ownerDocument
  let pad: Pad = padOf(env.kept)
  let mode: Mode = 'draw'
  let place = { x: 0, y: 0, k: 1 }

  const sheet = page.createElement('div')
  sheet.id = 'page'
  const notes = page.createElement('textarea')
  notes.id = 'notes'
  notes.maxLength = LETTERS
  for (const [name, value] of Object.entries({
    'aria-label': 'Notes',
    autocomplete: 'off',
    autocorrect: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
  }))
    notes.setAttribute(name, value)
  // The same words set the same way, to see how far down the page the line that is typed is.
  const mirror = page.createElement('div')
  mirror.id = 'mirror'
  mirror.setAttribute('aria-hidden', 'true')
  const lines = page.createElementNS(SVG, 'svg')
  lines.id = 'lines'
  lines.setAttribute('viewBox', `0 0 ${String(PAGE.w * FINE)} ${String(PAGE.h * FINE)}`)
  sheet.append(notes, mirror, lines)
  body.append(sheet)

  // ── the buttons ──
  const button = (name: string, picture: string, press: () => void): HTMLButtonElement => {
    const node = page.createElement('button')
    node.type = 'button'
    node.className = 'way'
    node.setAttribute('aria-label', name)
    node.innerHTML = picture
    node.addEventListener('click', press)
    head.append(node)
    return node
  }
  const ways: Readonly<Record<Mode, HTMLButtonElement>> = {
    draw: button('Pencil', PICTURE.draw, () => {
      to('draw')
    }),
    type: button('Type', PICTURE.type, () => {
      to('type')
      // Put away by the phone's own back, the keyboard leaves the page its focus, and wouldn't come for being asked again.
      if (!env.keyboard()) notes.blur()
      notes.focus({ preventScroll: true })
    }),
    rub: button('Rub out', PICTURE.rub, () => {
      to('rub')
    }),
  }
  const undo = button('Undo', PICTURE.undo, () => {
    lift(true)
    if (pad.past.length === 0) return
    env.play('back')
    change(undone(pad))
  })
  const fresh = button('New page', PICTURE.fresh, () => {
    lift(true)
    const next = cleared(pad)
    if (next === pad) return
    env.play('card')
    env.say('A new page.')
    change(next)
  })
  // With a finger they leave the keyboard where it is, but for the two that put it away.
  for (const node of [ways.type, undo, fresh])
    node.addEventListener('mousedown', (e) => {
      if (mode === 'type') e.preventDefault()
    })

  function to(next: Mode, quiet = false): void {
    if (!quiet) env.play('press')
    lift(true)
    pad = paused(pad)
    mode = next
    if (next !== 'type') notes.blur()
    show()
  }
  function show(): void {
    for (const [name, node] of Object.entries(ways))
      node.setAttribute('aria-pressed', String(name === mode))
    sheet.dataset['mode'] = mode
    // Not switched off, or the keyboard would lose its place.
    undo.setAttribute('aria-disabled', String(pad.past.length === 0))
    fresh.setAttribute('aria-disabled', String(cleared(pad) === pad))
  }
  function change(next: Pad): void {
    if (next === pad) return
    pad = next
    draw()
    env.changed()
  }

  // ── what is drawn ──
  let shown: readonly Stroke[] | null = null
  const drawnAs = new Map<Stroke, SVGPathElement>()
  const line = (): SVGPathElement => {
    const node = page.createElementNS(SVG, 'path')
    lines.append(node)
    return node
  }
  function drawLines(strokes: readonly Stroke[]): void {
    if (strokes === shown) return
    shown = strokes
    const all = new Set(strokes)
    for (const [stroke, node] of drawnAs)
      if (!all.has(stroke)) {
        node.remove()
        drawnAs.delete(stroke)
      }
    // In their order, so that one that comes back lies where it lay.
    for (const stroke of strokes) {
      const node = drawnAs.get(stroke) ?? line()
      if (!drawnAs.has(stroke)) {
        node.setAttribute('d', pathOf(stroke))
        drawnAs.set(stroke, node)
      }
      lines.append(node)
    }
    if (strokes.length) {
      lines.setAttribute('role', 'img')
      lines.setAttribute('aria-label', 'a drawing')
      lines.removeAttribute('aria-hidden')
    } else {
      for (const name of ['role', 'aria-label']) lines.removeAttribute(name)
      lines.setAttribute('aria-hidden', 'true')
    }
  }
  function draw(): void {
    if (notes.value !== pad.page.text) notes.value = pad.page.text
    drawLines(pad.page.strokes)
    show()
  }

  // ── the pencil and the rubber ──
  let held: {
    readonly id: number
    readonly pen: boolean
    readonly line: number[]
    readonly node: SVGPathElement | null
    readonly gone: Set<Stroke>
  } | null = null
  const pointOf = (e: PointerEvent): readonly [number, number] => {
    const { x, y } = env.corner()
    return [
      ((e.clientX - x - place.x) / place.k) * FINE,
      ((e.clientY - y - place.y) / place.k) * FINE,
    ]
  }
  function rubAt(x: number, y: number): void {
    if (!held) return
    const [px, py] = [held.line.at(-2) ?? x, held.line.at(-1) ?? y]
    held.line.splice(0, held.line.length, x, y)
    for (const stroke of pad.page.strokes)
      if (!held.gone.has(stroke) && rubs(stroke, [px, py, x, y], RUBS * FINE)) {
        held.gone.add(stroke)
        drawnAs.get(stroke)?.setAttribute('opacity', '0')
      }
  }
  function pull(e: PointerEvent): void {
    if (!held) return
    const [x, y] = pointOf(e)
    if (!held.node) {
      rubAt(x, y)
      return
    }
    const { line: its } = held
    const n = its.length
    if (n && Math.hypot(x - (its[n - 2] ?? 0), y - (its[n - 1] ?? 0)) < STEP) return
    if (n < POINTS * 2) its.push(x, y)
  }
  /** What the finger did is on the page; or not, where it turns out to have been a hand that lay down. */
  function lift(keep: boolean): void {
    const was = held
    held = null
    if (!was) return
    was.node?.remove()
    if (was.node) {
      const next = keep ? drawn(pad, simple(was.line)) : pad
      // The page is full.
      if (keep && next === pad) env.play('back')
      change(next)
      return
    }
    for (const stroke of was.gone) drawnAs.get(stroke)?.removeAttribute('opacity')
    if (keep) change(rubbed(pad, was.gone))
  }
  lines.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || mode === 'type') return
    e.preventDefault()
    e.stopPropagation()
    const pen = e.pointerType === 'pen'
    if (held) {
      // The hand that holds the pen came down first.
      if (!pen || held.pen) return
      lift(false)
    }
    lines.setPointerCapture?.(e.pointerId)
    held = {
      id: e.pointerId,
      pen,
      line: [],
      node: mode === 'draw' ? line() : null,
      gone: new Set(),
    }
    pull(e)
    held.node?.setAttribute('d', pathOf(held.line))
  })
  lines.addEventListener('pointermove', (e) => {
    if (held?.id !== e.pointerId) return
    const all = e.getCoalescedEvents?.() ?? []
    for (const one of all.length ? all : [e]) pull(one)
    held.node?.setAttribute('d', pathOf(held.line.map((v) => Math.round(v * 10) / 10)))
  })
  lines.addEventListener('pointerup', (e) => {
    if (held?.id === e.pointerId) lift(true)
  })
  // The phone takes a touch back that turns out to be the side of a hand, or a swipe of its own from the edge.
  lines.addEventListener('pointercancel', (e) => {
    if (held?.id === e.pointerId) lift(held.pen)
  })

  // ── typing ──
  let pause: number | null = null
  let composing = false
  function take(): void {
    // One page is all there is: a line more than it has room for isn't taken. A word that the phone's keyboard is still making is
    // left alone until it is done, and what makes the page shorter is always taken.
    const more = notes.value.length >= pad.page.text.length
    if (more && notes.scrollHeight > notes.clientHeight + 2) {
      if (composing) return
      const at = Math.max(0, notes.selectionStart - (notes.value.length - pad.page.text.length))
      notes.value = pad.page.text
      notes.setSelectionRange(at, at)
      notes.scrollTop = 0
      env.play('back')
      return
    }
    change(typed(pad, notes.value))
    if (pause !== null) scope.clearTimeout(pause)
    pause = scope.setTimeout(() => {
      pause = null
      pad = paused(pad)
    }, PAUSE * 1000)
    env.moved()
  }
  notes.addEventListener('compositionstart', () => {
    composing = true
  })
  notes.addEventListener('compositionend', () => {
    composing = false
    take()
  })
  notes.addEventListener('input', take)
  notes.addEventListener('focus', () => {
    if (mode !== 'type') to('type', true)
    env.moved()
  })
  notes.addEventListener('blur', () => {
    pad = paused(pad)
    env.moved()
  })
  for (const name of ['keyup', 'pointerup'])
    notes.addEventListener(name, () => {
      env.moved()
    })
  // What is typed is no shortcut of anything under it.
  notes.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') e.stopPropagation()
  })

  draw()
  return {
    get: () => pad.page,
    layout(at) {
      place = { x: at.panel.x + at.x, y: at.panel.y + at.y, k: at.k }
      sheet.style.transform = `translate(${at.x.toFixed(2)}px, ${at.y.toFixed(2)}px) scale(${at.k.toFixed(4)})`
    },
    open() {
      to('draw', true)
    },
    rest() {
      lift(true)
      pad = paused(pad)
    },
    line() {
      if (scope.root.activeElement !== notes) return null
      const end = page.createElement('span')
      end.textContent = '|'
      mirror.replaceChildren(notes.value.slice(0, notes.selectionEnd), end)
      return end.offsetTop + end.offsetHeight
    },
  }
}
