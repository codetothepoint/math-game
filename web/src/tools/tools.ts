// The calculator and the notepad over the stall that is open (specs/towns-and-stalls.md TS-59, specs/stalls/w09-hollow-shops.md §4):
// their buttons in the window's corner, and what they open. They belong to the game and hover over it: nothing of a stall is ever
// elsewhere for them, and a stall only says when they are there (`StallTools`).
import { makeScope } from '../drawing/scope.js'
import type { Effect } from '../sound/clips.ts'
import type { Rect } from '../stalls/shop/kind.ts'
import type { StallTools, ToolSkin, TopBar } from '../stalls/types.ts'
import type { Edges } from '../town-games/stage.ts'
import { makeCalculator, type Calculator } from './calculator.ts'
import { readKept, writeKept } from './kept.ts'
import { makeNotepad } from './notepad.ts'
import { buttonHigh, buttonsAt, calcAt, heldIn, padAt } from './place.ts'
import type { Tool } from './set.ts'
import css from './tools.css?inline'

/** What the panels are called, their buttons in the corner and their crosses. */
export const NAME = {
  calc: ['Calculator', 'Close the calculator'],
  pad: ['Notepad', 'Close the notepad'],
} as const satisfies Readonly<Record<Tool, readonly [string, string]>>

const INK = '#223a4c'
const PICTURE: Readonly<Record<Tool, string>> = {
  calc:
    `<svg viewBox="0 0 30 36" width="30" height="36" aria-hidden="true"><rect x="3" y="3" width="24" height="30" rx="4" fill="#fffaf0" stroke="${INK}" stroke-width="2"/><rect x="7" y="7" width="16" height="7" rx="1.5" fill="#8fd0d8" stroke="${INK}" stroke-width="1.4"/>` +
    [9, 15, 21]
      .flatMap((x) =>
        [20, 27].map((y) => `<circle cx="${String(x)}" cy="${String(y)}" r="2" fill="${INK}"/>`),
      )
      .join('') +
    '</svg>',
  pad:
    `<svg viewBox="0 0 34 36" width="34" height="36" aria-hidden="true"><path d="M3 5h23v28H3z" fill="#fffaf0" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>` +
    `<path d="M7.5 2.5v5M12 2.5v5M16.5 2.5v5M21 2.5v5" stroke="${INK}" stroke-width="2" stroke-linecap="round"/><path d="M7 14h12M7 19.5h7M7 25h5" stroke="#8fb7bd" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M14.5 28.5l1.3 -5.3L27.5 11.5l4 4L19.800 27.200z" fill="#fbc84a" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/></svg>`,
}
const GRIP =
  '<svg class="grip" viewBox="0 0 18 50" width="18" height="50" aria-hidden="true"><path d="M2 20h14M2 25h14M2 30h14" stroke="rgba(255,255,255,.6)" stroke-width="2" stroke-linecap="round"/></svg>'
const CROSS =
  '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg>'

/** Farther than a tap goes, it is a drag. */
const FAR = 9
/** With less of the window in view than this, the phone's keyboard is up. */
const KEYBOARD = 90
/** For so long after they come back their buttons do nothing, in ms. */
const FRESH = 600

export interface ToolsEnv {
  readonly tools: readonly Tool[]
  /** What was in them, as this wrote it (./kept.ts). */
  read(): string | null
  write(text: string | null): void
  play(effect: Effect): void
  /** One was opened or put away. */
  changed(): void
}
export interface ToolsLayer {
  readonly stall: StallTools
  readonly open: Tool | null
  /** Where the game's own bar is over the stall, or that something of the stall's is over the whole window, and over them. */
  bar(bar: Pick<TopBar, 'menuRight' | 'hidden'>): void
  /** Puts away what is open. False where nothing is. */
  back(): boolean
  /** The game goes out of front, or the stall is left: what a finger is in the middle of is over. */
  rest(): void
  stop(): void
}

/** `under`: the stall's own box. The layer lies right over it, and under everything the game has over a stall. */
export function makeTools(under: HTMLElement, env: ToolsEnv): ToolsLayer {
  const { tools } = env
  const page = under.ownerDocument
  const host = page.createElement('div')
  host.className = 'tools'
  under.after(host)
  const scope = makeScope(
    host,
    css,
    `<i id="safe"></i><p id="say" aria-live="polite"></p><div id="corner"></div>` +
      tools
        .map(
          (id) =>
            `<div class="panel" id="${id}" role="group" aria-label="${NAME[id][0]}" hidden></div>`,
        )
        .join(''),
  )
  const { root } = scope
  const find = (id: string): HTMLElement => {
    const node = root.getElementById(id)
    if (!node) throw new Error(`#${id} is missing`)
    return node
  }
  const say = (words: string): void => {
    // The same words again are said again: to a screen reader they are new.
    const line = find('say')
    line.textContent = words && line.textContent === words ? `${words}\u00a0` : words
  }

  // ── the window ──
  let [W, H, left, top] = [1, 1, 0, 0]
  let safe: Edges = { top: 0, right: 0, bottom: 0, left: 0 }
  function measure(): void {
    // The layer itself is as big, but has no size while it isn't shown.
    const r = under.getBoundingClientRect()
    ;[W, H, left, top] = [Math.max(1, r.width), Math.max(1, r.height), r.left, r.top]
    const edge = getComputedStyle(find('safe'))
    const px = (v: string): number => parseFloat(v) || 0
    safe = {
      top: px(edge.top),
      right: px(edge.right),
      bottom: px(edge.bottom),
      left: px(edge.left),
    }
  }

  // ── which is open ──
  let open: Tool | null = null
  let there = true
  /** They have just come back, to where the last round's big buttons were: a second tap on one of those isn't for them (SH-04). */
  let fresh = false
  let covered = false
  let menuRight = 4
  const buttons = tools.map((id) => {
    const node = page.createElement('button')
    node.type = 'button'
    node.className = 'opens'
    node.setAttribute('aria-label', NAME[id][0])
    node.setAttribute('aria-expanded', 'false')
    node.setAttribute('aria-controls', id)
    node.innerHTML = PICTURE[id]
    node.addEventListener('click', () => {
      if (fresh) return
      set(open === id ? null : id)
    })
    find('corner').append(node)
    return { id, node }
  })
  function set(to: Tool | null, quiet = false): void {
    const next = there ? to : null
    if (next === open) return
    if (open === 'pad') pad?.rest()
    // What has the keyboard, where that is anything of this layer's.
    const outside = host.getRootNode() as Document | ShadowRoot
    const had = outside.activeElement === host ? root.activeElement : null
    const was = open
    open = next
    if (!quiet) env.play(next ? 'lift' : 'back')
    for (const { id, node } of buttons) {
      find(id).hidden = id !== open
      node.setAttribute('aria-expanded', String(id === open))
    }
    // Nothing under the notepad can be reached, by keyboard either.
    under.inert = open === 'pad'
    if (open === 'pad') pad?.open()
    // The keyboard goes on from the button of what has gone.
    if (was && had && find(was).contains(had)) buttons.find((b) => b.id === was)?.node.focus()
    say('')
    draw()
    env.changed()
  }

  // ── where everything is ──
  let high = 0
  /** Where the player has dragged the calculator, or null for where it opens. */
  let dragged: { readonly x: number; readonly y: number } | null = null
  const corner = (): readonly Rect[] => buttonsAt(W, H, safe, tools.length, buttonHigh(high))
  function draw(): void {
    host.hidden = (!there && open !== 'pad') || covered
    corner().forEach((r, i) => {
      setAt(buttons[i]?.node, r)
    })
    if (open === 'calc') drawCalc()
    if (open === 'pad') drawPad()
  }
  const setAt = (node: HTMLElement | undefined, r: Rect): void => {
    if (!node) return
    node.style.transform = `translate(${r.x.toFixed(1)}px, ${r.y.toFixed(1)}px)`
    node.style.width = `${r.w.toFixed(1)}px`
    node.style.height = `${r.h.toFixed(1)}px`
  }
  function drawCalc(): void {
    const usual = calcAt(W, H, safe)
    const p = dragged ? heldIn({ ...usual, ...dragged }, W, H, safe) : usual
    setAt(find('calc'), p)
    calc?.layout(p.w)
  }
  function drawPad(): void {
    const view = overKeyboard()
    pad?.layout(
      padAt(W, H, safe, menuRight, corner()),
      view && { top: view.offsetTop - top, bottom: view.offsetTop + view.height - top },
    )
  }
  /** What of the window the phone's keyboard leaves in view; null while it is down. */
  function overKeyboard(): VisualViewport | null {
    const view = globalThis.visualViewport
    return view && view.scale < 1.01 && view.height < H - KEYBOARD ? view : null
  }

  // ── what is in them ──
  const kept = readKept(env.read())
  const change = (): void => {
    env.write(writeKept({ calc: calc?.get() ?? kept.calc, book: pad?.get() ?? kept.book }))
  }
  /** By its cross: the keyboard goes on from its button. */
  const close = (id: Tool): void => {
    set(null)
    buttons.find((b) => b.id === id)?.node.focus()
  }
  const calc = tools.includes('calc') ? calculator() : null
  const pad = tools.includes('pad')
    ? makeNotepad(scope, find('pad'), {
        kept: kept.book,
        play: env.play,
        say,
        changed: change,
        moved: () => {
          if (open === 'pad') drawPad()
        },
        close: () => {
          close('pad')
        },
        keyboard: () => overKeyboard() !== null,
        corner: () => ({ x: left, y: top }),
      })
    : null

  // ── the calculator's head: a cross, and everything else to drag it by ──
  function calculator(): Calculator {
    const panel = find('calc')
    panel.innerHTML = `<div class="head">${GRIP}</div><div class="body"></div>`
    const [head, body] = [...panel.children] as [HTMLElement, HTMLElement]
    const made = makeCalculator(
      scope,
      { panel, head, body },
      { kept: kept.calc, play: env.play, say, changed: change },
    )
    const cross = page.createElement('button')
    cross.type = 'button'
    cross.className = 'cross'
    cross.setAttribute('aria-label', NAME.calc[1])
    cross.innerHTML = CROSS
    cross.addEventListener('click', () => {
      close('calc')
    })
    head.append(cross)
    drags(head, panel)
    return made
  }
  function drags(head: HTMLElement, panel: HTMLElement): void {
    let held: { id: number; dx: number; dy: number; x: number; y: number; far: boolean } | null =
      null
    let dropped = false
    head.addEventListener('pointerdown', (e) => {
      // Another finger while one drags it is nobody's.
      if (e.button > 0 || (held && !e.isPrimary)) return
      dropped = false
      const [x = 0, y = 0] = [...panel.style.transform.matchAll(/-?[\d.]+/g)].map(Number)
      held = {
        id: e.pointerId,
        dx: x - e.clientX,
        dy: y - e.clientY,
        x: e.clientX,
        y: e.clientY,
        far: false,
      }
    })
    // What was only the start of a drag presses no button.
    head.addEventListener(
      'click',
      (e) => {
        if (!dropped || e.detail === 0) return
        dropped = false
        e.stopPropagation()
      },
      { capture: true },
    )
    scope.addEventListener('pointermove', (e: PointerEvent) => {
      if (held?.id !== e.pointerId) return
      // It was put away under the finger, or a mouse was let go outside the window.
      if (open !== 'calc' || (e.pointerType === 'mouse' && e.buttons === 0)) {
        held = null
        return
      }
      held.far ||= Math.hypot(e.clientX - held.x, e.clientY - held.y) > FAR
      if (!held.far) return
      dragged = { x: e.clientX + held.dx, y: e.clientY + held.dy }
      drawCalc()
    })
    for (const over of ['pointerup', 'pointercancel'])
      scope.addEventListener(over, (e: PointerEvent) => {
        if (held?.id !== e.pointerId) return
        dropped = held.far
        held = null
      })
  }

  measure()
  draw()
  scope.addEventListener('resize', () => {
    // A line that is being drawn doesn't go on from where the page was.
    pad?.rest()
    const was = [W, H].join()
    measure()
    // The phone was turned.
    if ([W, H].join() !== was) dragged = null
    draw()
  })
  const { signal } = scope
  for (const name of ['resize', 'scroll'])
    globalThis.visualViewport?.addEventListener(
      name,
      () => {
        if (open === 'pad') drawPad()
      },
      { signal },
    )

  return {
    stall: {
      at(submit: number, skin?: ToolSkin) {
        measure()
        high = submit
        for (const [name, color] of [
          ['--line', skin?.ink],
          ['--face', skin?.face],
          ['--edge-of', skin?.edge],
          ['--open', skin?.open],
          ['--panel', skin?.panel],
        ] as const)
          if (color) host.style.setProperty(name, color)
          else host.style.removeProperty(name)
        draw()
      },
      show(on) {
        // A result that comes by itself, under the open notepad, never takes it out of the player's hands.
        if (!on && open === 'calc') set(null, true)
        if (on && !there) {
          fresh = true
          scope.setTimeout(() => {
            fresh = false
          }, FRESH)
        }
        there = on
        draw()
      },
    },
    get open() {
      return open
    },
    bar(bar) {
      if (bar.hidden) pad?.rest()
      covered = bar.hidden
      menuRight = bar.menuRight
      draw()
    },
    back() {
      if (!open) return false
      set(null)
      return true
    },
    rest() {
      pad?.rest()
    },
    stop() {
      scope.over()
      host.remove()
      under.inert = false
    },
  }
}
