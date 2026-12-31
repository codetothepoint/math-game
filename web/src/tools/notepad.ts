// The notepad (specs/stalls/w09-hollow-shops.md HS-22, HS-22a): what a finger, a pen and a keyboard do on the pages of ./pad.ts, and the
// buttons round them.
import type { Scope } from '../drawing/scope.js'
import type { Effect } from '../sound/clips.ts'
import {
  drawn,
  FAR,
  FINE,
  hasNext,
  hasPrevious,
  LETTERS,
  next,
  padOf,
  pageIn,
  pageOf,
  pathOf,
  paused,
  POINTS,
  previous,
  reach,
  rubbed,
  rubs,
  scaleFor,
  simple,
  THICK,
  typed,
  undone,
  type Book,
  type Pad,
  type Room,
  type Stroke,
} from './pad.ts'
import { overKeys, type PadAt } from './place.ts'

type Mode = 'draw' | 'type' | 'rub'
const SVG = 'http://www.w3.org/2000/svg'
/** How near a line the middle of a finger that rubs has to come, in dp. */
const RUBS = 8
/** After so many seconds without a letter, what is typed next is another stretch of typing. */
const PAUSE = 1.5
/** Under this, in half a dp, a finger's next point says nothing new. */
const STEP = 1.2

/** So much more than its room the words may take: the browser rounds. */
const ROUGH = 2

const icon = (inner: string): string =>
  `<svg viewBox="0 0 28 28" width="26" height="26" aria-hidden="true" fill="none" stroke="#33264a" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">${inner}</svg>`
const PICTURE = {
  draw: icon(
    '<path d="M4.5 23.5l1.6 -6.4L18.4 4.8l4.8 4.8L10.9 21.9z" fill="#fbc84a"/><path d="M15.4 7.8l4.8 4.8"/><path d="M4.5 23.5l1.6 -6.4l4.8 4.8z" fill="#fff"/><path d="M4.5 23.5l1.9 -.5l-1.4 -1.4z" fill="#33264a"/>',
  ),
  type: icon(
    '<text x="14" y="21.5" text-anchor="middle" font-size="21" fill="#33264a" stroke="none">Aa</text>',
  ),
  rub: icon(
    '<path d="M3.6 17.6L14.6 6.6l8.2 8.2l-7.6 7.6H8.4z" fill="#fff"/><path d="M9.6 11.6l8.2 8.2L22.8 14.8L14.6 6.6z" fill="#e58f86"/><path d="M8.4 22.4H24"/>',
  ),
  undo: icon('<path d="M10.4 5.4L4.6 11.2l5.8 5.8M5 11.2h11.4a6 6 0 0 1 0 12H11"/>'),
  close: icon('<path d="M7 7l14 14M21 7L7 21" stroke-width="3.6"/>'),
  previous: icon('<path d="M23 14H5.5M12.5 6.5L5 14l7.5 7.5" stroke-width="3"/>'),
  next: icon('<path d="M5 14h17.5M15.5 6.5L23 14l-7.5 7.5" stroke-width="3"/>'),
} as const

export interface Notepad {
  readonly get: () => Book
  /** Where everything is, from the layer's corner; and what the phone's keyboard leaves in view, while it is up. */
  layout(at: PadAt, seen: Seen | null): void
  /** It has just been opened: with the pencil. */
  open(): void
  /** Whatever a finger or the keyboard is in the middle of is over. */
  rest(): void
}
interface Seen {
  readonly top: number
  readonly bottom: number
}

export function makeNotepad(
  scope: Scope,
  panel: HTMLElement,
  env: {
    readonly kept: Book
    play(effect: Effect): void
    say(words: string): void
    /** Something on it has changed, or another page is open. */
    changed(): void
    /** The line that is typed is another, or none is any more. */
    moved(): void
    close(): void
    /** Whether the phone's keyboard is up. */
    keyboard(): boolean
    /** Where the layer's own corner is in the window. */
    corner(): { readonly x: number; readonly y: number }
  },
): Notepad {
  const page = scope.root.ownerDocument
  let pad: Pad = padOf(env.kept)
  let mode: Mode = 'draw'
  /** The page's own corner in the layer, and how big a dp of it is there. */
  let place = { x: 0, y: 0, k: 1 }
  let at: PadAt | null = null
  let seen: Seen | null = null
  /** The phone's keyboard is in the middle of a word. */
  let composing = false

  const box = (id: string, into: HTMLElement): HTMLElement => {
    const node = page.createElement('div')
    node.id = id
    into.append(node)
    return node
  }
  const [veil, head, body, paper, foot] = ['veil', 'tools', 'wood', 'paper', 'turn'].map((id) =>
    box(id, panel),
  ) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement]
  veil.setAttribute('aria-hidden', 'true')
  const sheet = box('page', paper)
  const notes = page.createElement('textarea')
  notes.id = 'notes'
  notes.maxLength = LETTERS
  for (const [name, value] of Object.entries({
    autocomplete: 'off',
    autocorrect: 'off',
    autocapitalize: 'off',
    spellcheck: 'false',
  }))
    notes.setAttribute(name, value)
  // The same words set the same way: how far down the page the line that is typed is, and how high they are on a wider one.
  const mirror = page.createElement('div')
  mirror.id = 'mirror'
  mirror.setAttribute('aria-hidden', 'true')
  const lines = page.createElementNS(SVG, 'svg')
  lines.id = 'lines'
  lines.style.setProperty('--thick', String(THICK * FINE))
  sheet.append(notes, mirror, lines)

  // ── the buttons ──
  const button = (
    into: HTMLElement,
    word: string,
    name: string,
    picture: string,
    press: () => void,
  ): HTMLButtonElement => {
    const node = page.createElement('button')
    node.type = 'button'
    node.className = 'way'
    node.setAttribute('aria-label', name)
    node.innerHTML = `${picture}<span>${word}</span>`
    node.addEventListener('click', press)
    into.append(node)
    return node
  }
  const ways: Readonly<Record<Mode, HTMLButtonElement>> = {
    draw: button(head, 'Draw', 'Draw', PICTURE.draw, () => {
      to('draw')
    }),
    type: button(head, 'Type', 'Type', PICTURE.type, () => {
      to('type')
      // Put away by the phone's own back, the keyboard leaves the page its focus, and wouldn't come for being asked again.
      if (!env.keyboard()) notes.blur()
      notes.focus({ preventScroll: true })
    }),
    rub: button(head, 'Erase', 'Erase', PICTURE.rub, () => {
      to('rub')
    }),
  }
  const undo = button(head, 'Undo', 'Undo', PICTURE.undo, () => {
    lift(true)
    if (pad.past.length === 0) return
    env.play('back')
    change(undone(pad))
    // What it brings back may lie outside a page that was opened without it.
    fit(false)
  })
  const close = button(head, 'Close', 'Close the notepad', PICTURE.close, env.close)
  close.classList.add('close')
  const turn = (by: (pad: Pad) => Pad): void => {
    lift(true)
    const other = by(pad)
    if (other === pad) return
    env.play('card')
    change(other)
  }
  const back = button(foot, 'Previous', 'Previous page', PICTURE.previous, () => {
    turn(previous)
  })
  const number = page.createElement('p')
  number.id = 'number'
  foot.append(number)
  const on = button(foot, 'Next', 'Next page', PICTURE.next, () => {
    turn(next)
  })
  // With a finger they leave the keyboard where it is, but for the two that put it away.
  for (const node of [ways.type, undo, back, on])
    node.addEventListener('mousedown', (e) => {
      if (mode === 'type') e.preventDefault()
    })

  function to(way: Mode, quiet = false): void {
    if (!quiet) env.play('press')
    lift(true)
    pad = paused(pad)
    mode = way
    if (way !== 'type') notes.blur()
    show()
  }
  function show(): void {
    for (const [name, node] of Object.entries(ways))
      node.setAttribute('aria-pressed', String(name === mode))
    sheet.dataset['mode'] = mode
    // Not switched off, or the keyboard would lose its place.
    undo.setAttribute('aria-disabled', String(pad.past.length === 0))
    back.setAttribute('aria-disabled', String(!hasPrevious(pad)))
    on.setAttribute('aria-disabled', String(!hasNext(pad)))
  }
  function change(to: Pad): void {
    if (to === pad) return
    const other = to.at !== pad.at
    pad = to
    draw()
    if (other) {
      if (mode === 'type') notes.setSelectionRange(notes.value.length, notes.value.length)
      env.say(`${number.textContent}.`)
      fit(true)
    }
    env.changed()
  }

  // ── what is drawn ──
  let shown: readonly Stroke[] | null = null
  const drawnAs = new Map<Stroke, { readonly node: SVGPathElement; readonly reach: Room }>()
  const line = (): SVGPathElement => {
    const node = page.createElementNS(SVG, 'path')
    lines.append(node)
    return node
  }
  function drawLines(strokes: readonly Stroke[]): void {
    if (strokes === shown) return
    shown = strokes
    const all = new Set(strokes)
    for (const [stroke, { node }] of drawnAs)
      if (!all.has(stroke)) {
        node.remove()
        drawnAs.delete(stroke)
      }
    // In their order, so that one that comes back lies where it lay; and only what is new is touched.
    let after: ChildNode | null = lines.firstChild
    for (const stroke of strokes) {
      let its = drawnAs.get(stroke)
      if (!its) {
        its = { node: page.createElementNS(SVG, 'path'), reach: reach(stroke) }
        its.node.setAttribute('d', pathOf(stroke))
        drawnAs.set(stroke, its)
      }
      if (its.node === after) after = after.nextSibling
      else lines.insertBefore(its.node, after)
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
    const { text, strokes } = pageOf(pad)
    if (notes.value !== text) {
      notes.value = text
      // A word that the phone's keyboard was in the middle of went with what was there.
      composing = false
    }
    drawLines(strokes)
    number.textContent = `Page ${String(pad.at + 1)}`
    notes.setAttribute('aria-label', `Notes, page ${String(pad.at + 1)}`)
    show()
  }

  // ── how big the page is shown ──
  const px = (v: number): string => `${v.toFixed(2)}px`
  const put = (node: HTMLElement, r: { x: number; y: number; w: number; h: number }): void => {
    node.style.left = px(r.x)
    node.style.top = px(r.y)
    node.style.width = px(r.w)
    node.style.height = px(r.h)
  }
  /** `afresh`: as big as it goes. Else it is only made smaller, so that it doesn't jump under the finger. */
  function fit(afresh: boolean): void {
    if (!at) return
    const { page: r } = at
    const far = { w: 0, h: 0 }
    for (const { reach: its } of drawnAs.values()) {
      far.w = Math.max(far.w, its.w)
      far.h = Math.max(far.h, its.h)
    }
    const words = pageOf(pad).text
    const tall = (w: number): number => {
      if (!words) return 0
      // With something after the last line, which may be an empty one.
      mirror.textContent = `${words}\u200b`
      mirror.style.width = px(Math.min(FAR, w))
      return mirror.scrollHeight - ROUGH
    }
    const most = scaleFor(r, far, tall)
    const k = afresh ? most : Math.min(place.k, most)
    const { w, h } = pageIn(r, k)
    mirror.style.width = ''
    put(sheet, { x: 0, y: 0, w, h })
    lines.setAttribute('viewBox', `0 0 ${(w * FINE).toFixed(1)} ${(h * FINE).toFixed(1)}`)
    place = { x: r.x, y: r.y, k }
    move()
  }
  /** Where it is while the phone's keyboard is up, and while it isn't. */
  function move(): void {
    if (!at) return
    const line = seen ? lineAt() : null
    const by = seen && line !== null ? overKeys(at, seen, line * place.k) : { pad: 0, page: 0 }
    panel.style.transform = by.pad ? `translateY(${px(by.pad)})` : ''
    // The window's own shade stays where the window is.
    veil.style.transform = by.pad ? `translateY(${px(-by.pad)})` : ''
    place = { ...place, y: at.page.y + by.pad + by.page }
    sheet.style.transform = `translateY(${px(by.page)}) scale(${place.k.toFixed(4)})`
  }
  /** The foot of the line that is being typed, from the page's top; null while nothing is typed. */
  function lineAt(): number | null {
    if (scope.root.activeElement !== notes) return null
    const end = page.createElement('span')
    end.textContent = '|'
    mirror.replaceChildren(notes.value.slice(0, notes.selectionEnd), end)
    return end.offsetTop + end.offsetHeight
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
    for (const stroke of pageOf(pad).strokes)
      if (!held.gone.has(stroke) && rubs(stroke, [px, py, x, y], (RUBS * FINE) / place.k)) {
        held.gone.add(stroke)
        drawnAs.get(stroke)?.node.setAttribute('opacity', '0')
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
    if (n && Math.hypot(x - (its[n - 2] ?? 0), y - (its[n - 1] ?? 0)) < STEP / place.k) return
    if (n < POINTS * 2) its.push(x, y)
  }
  /** What the finger did is on the page; or not, where it turns out to have been a hand that lay down. */
  function lift(keep: boolean): void {
    const was = held
    held = null
    if (!was) return
    was.node?.remove()
    if (was.node) {
      const more = keep && at ? drawn(pad, simple(was.line, pageIn(at.page, place.k))) : pad
      // The page is full.
      if (keep && more === pad) env.play('back')
      change(more)
      return
    }
    for (const stroke of was.gone) drawnAs.get(stroke)?.node.removeAttribute('opacity')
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
  function take(): void {
    // A line more than the page has room for isn't taken. A word that the phone's keyboard is still making is left alone until it is
    // done, and what makes the page shorter is always taken.
    const { text } = pageOf(pad)
    const more = notes.value.length >= text.length
    if (more && notes.scrollHeight > notes.clientHeight + ROUGH) {
      if (composing) return
      const caret = Math.max(0, notes.selectionStart - (notes.value.length - text.length))
      notes.value = text
      notes.setSelectionRange(caret, caret)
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
  // The words are set in a letter of their own, which may come after they were measured.
  const { fonts } = page as Partial<Document>
  void fonts?.load('700 20px Kalam').then(
    () => {
      if (!scope.signal.aborted) fit(true)
    },
    () => undefined,
  )
  return {
    get: () => ({ pages: pad.pages, at: pad.at }),
    layout(to, inView) {
      const was = at?.page
      const same = was?.w === to.page.w && was.h === to.page.h
      at = to
      seen = inView
      put(head, to.head)
      put(body, to.body)
      put(paper, to.page)
      put(foot, to.foot)
      // As wide as the rest, it stands right on it.
      body.classList.toggle('flat', to.head.w === to.body.w)
      // The keyboard comes and goes, and the page stays as it is.
      if (same) move()
      else fit(true)
    },
    open() {
      to('draw', true)
      fit(true)
    },
    rest() {
      lift(true)
      pad = paused(pad)
    },
  }
}
