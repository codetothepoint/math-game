// The calculator and the notepad over the stall that is open (specs/towns-and-stalls.md TS-59, specs/stalls/w09-hollow-shops.md §4):
// their buttons in the window's corner, and the panel. They belong to the game: a stall only says when they are there and where the
// panel opens (`StallTools`).
import { makeScope } from '../drawing/scope.js'
import type { Effect } from '../sound/clips.ts'
import type { Rect } from '../stalls/shop/kind.ts'
import type { StallTools } from '../stalls/types.ts'
import type { Edges } from '../town-games/stage.ts'
import { makeCalculator } from './calculator.ts'
import { readKept, writeKept } from './kept.ts'
import { makeNotepad } from './notepad.ts'
import { PAGE } from './pad.ts'
import { BUTTON, buttonHigh, buttonsAt, heldIn, overKeys, panelAt } from './place.ts'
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

/** The panel's own: its head, and what is left clear round what is under that. */
const HEAD = 54
const RIM = 6
/** Farther than a tap goes, it is a drag. */
const FAR = 9
/** With less of the window in view than this, the phone's keyboard is up. */
const KEYBOARD = 90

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
  /** Something of the stall's is over the whole window, and over them. */
  cover(yes: boolean): void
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
            `<div class="panel" id="${id}" role="group" aria-label="${NAME[id][0]}" hidden><div class="head">${GRIP}</div><div class="body"></div></div>`,
        )
        .join(''),
  )
  const { root } = scope
  const find = (id: string): HTMLElement => {
    const node = root.getElementById(id)
    if (!node) throw new Error(`#${id} is missing`)
    return node
  }
  const part = (id: Tool, name: 'head' | 'body'): HTMLElement => {
    const node = find(id).querySelector<HTMLElement>(`.${name}`)
    if (!node) throw new Error(`#${id} has no ${name}`)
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
  let covered = false
  let told: () => void = () => undefined
  const buttons = tools.map((id) => {
    const node = page.createElement('button')
    node.type = 'button'
    node.className = 'opens'
    node.setAttribute('aria-label', NAME[id][0])
    node.setAttribute('aria-expanded', 'false')
    node.setAttribute('aria-controls', id)
    node.innerHTML = PICTURE[id]
    node.addEventListener('click', () => {
      set(open === id ? null : id)
    })
    find('corner').append(node)
    return { id, node }
  })
  function set(next: Tool | null, quiet = false): void {
    if (next === open) return
    if (open === 'pad') pad?.rest()
    // What has the keyboard, where that is anything of this layer's.
    const outside = host.getRootNode() as Document | ShadowRoot
    const had = outside.activeElement === host ? root.activeElement : null
    const was = open
    open = next
    dragged = null
    if (!quiet) env.play(next ? 'lift' : 'back')
    for (const { id, node } of buttons) {
      find(id).hidden = id !== open
      node.setAttribute('aria-expanded', String(id === open))
    }
    if (open === 'pad') pad?.open()
    // The keyboard goes on from the button of what has gone.
    if (was && had && find(was).contains(had)) buttons.find((b) => b.id === was)?.node.focus()
    say('')
    told()
    draw()
    env.changed()
  }

  // ── where everything is ──
  let place: { readonly high: number; readonly room: Rect } | null = null
  /** Where the player has dragged it, or null for where the stall has it. */
  let dragged: { readonly x: number; readonly y: number } | null = null
  /** Under the top bar and over the buttons, for a stall that says nothing. */
  const usual = (): Rect => ({
    x: safe.left + 8,
    y: safe.top + 62,
    w: W - safe.left - safe.right - 16,
    h: H - safe.top - safe.bottom - 62 - BUTTON - 26,
  })
  function draw(): void {
    host.hidden = !there || covered
    buttonsAt(W, H, safe, tools.length, buttonHigh(place?.high ?? 0)).forEach((r, i) => {
      setAt(buttons[i]?.node, r)
    })
    if (open) drawPanel(open)
  }
  const setAt = (node: HTMLElement | undefined, r: Rect): void => {
    if (!node) return
    node.style.transform = `translate(${r.x.toFixed(1)}px, ${r.y.toFixed(1)}px)`
    node.style.width = `${r.w.toFixed(1)}px`
    node.style.height = `${r.h.toFixed(1)}px`
  }
  /** What of the window the phone's keyboard leaves in view; null while it is down. */
  function overKeyboard(): VisualViewport | null {
    const view = globalThis.visualViewport
    return view && view.scale < 1.01 && view.height < H - KEYBOARD ? view : null
  }
  function drawPanel(id: Tool): void {
    const usually = panelAt(place?.room ?? usual(), W, H, safe)
    let p = dragged ? heldIn({ ...usually, ...dragged }, W, H, safe) : usually
    // The page's share of what is under the head, all of it to be seen, and in the middle.
    const room = { w: p.w - 2 * RIM, h: p.h - HEAD - RIM - 1 }
    const k = Math.min(room.w / PAGE.w, room.h / PAGE.h)
    const inner = { x: RIM + (room.w - PAGE.w * k) / 2, y: HEAD + (room.h - PAGE.h * k) / 2 }
    const line = id === 'pad' ? (pad?.line() ?? null) : null
    const view = overKeyboard()
    if (line !== null && view)
      p = {
        ...p,
        y: overKeys(
          p,
          { top: view.offsetTop - top, bottom: view.offsetTop + view.height - top },
          inner.y + line * k,
        ),
      }
    setAt(find(id), p)
    if (id === 'calc') calc?.layout(p.w)
    else pad?.layout({ x: inner.x, y: inner.y, k, panel: p })
  }

  // ── what is in them ──
  const kept = readKept(env.read())
  const change = (): void => {
    env.write(writeKept({ calc: calc?.get() ?? kept.calc, page: pad?.get() ?? kept.page }))
  }
  const calc = tools.includes('calc')
    ? makeCalculator(
        scope,
        { panel: find('calc'), head: part('calc', 'head'), body: part('calc', 'body') },
        { kept: kept.calc, play: env.play, say, changed: change },
      )
    : null
  const pad = tools.includes('pad')
    ? makeNotepad(
        scope,
        { head: part('pad', 'head'), body: part('pad', 'body') },
        {
          kept: kept.page,
          play: env.play,
          say,
          changed: change,
          moved: () => {
            if (open === 'pad') drawPanel('pad')
          },
          keyboard: () => overKeyboard() !== null,
          corner: () => ({ x: left, y: top }),
        },
      )
    : null

  // ── the head: a cross, and everything else to drag it by ──
  let held: { id: number; dx: number; dy: number; x: number; y: number; far: boolean } | null = null
  let dropped = false
  for (const id of tools) {
    const head = part(id, 'head')
    const cross = page.createElement('button')
    cross.type = 'button'
    cross.className = 'cross'
    cross.setAttribute('aria-label', NAME[id][1])
    cross.innerHTML = CROSS
    cross.addEventListener('click', () => {
      set(null)
      buttons.find((b) => b.id === id)?.node.focus()
    })
    head.append(cross)
    head.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || held) return
      dropped = false
      const [x = 0, y = 0] = [...find(id).style.transform.matchAll(/-?[\d.]+/g)].map(Number)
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
  }
  scope.addEventListener('pointermove', (e: PointerEvent) => {
    if (held?.id !== e.pointerId || !open) return
    // A mouse that was let go outside the window.
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      held = null
      return
    }
    held.far ||= Math.hypot(e.clientX - held.x, e.clientY - held.y) > FAR
    if (!held.far) return
    dragged = { x: e.clientX + held.dx, y: e.clientY + held.dy }
    drawPanel(open)
  })
  for (const over of ['pointerup', 'pointercancel'])
    scope.addEventListener(over, (e: PointerEvent) => {
      if (held?.id !== e.pointerId) return
      dropped = held.far
      held = null
    })

  measure()
  draw()
  scope.addEventListener('resize', () => {
    // A line that is being drawn doesn't go on from where the page was.
    pad?.rest()
    measure()
    dragged = null
    draw()
  })
  const { signal } = scope
  for (const name of ['resize', 'scroll'])
    globalThis.visualViewport?.addEventListener(
      name,
      () => {
        if (open === 'pad') drawPanel('pad')
      },
      { signal },
    )

  return {
    stall: {
      count: tools.length,
      at(next) {
        const was = place?.room
        const { room } = next
        measure()
        // In another room it is where that has made way for it, and nobody drags it any more.
        if (was?.x !== room.x || was.y !== room.y || was.w !== room.w || was.h !== room.h)
          dragged = held = null
        place = next
        const { skin } = next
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
        if (!on) set(null, true)
        there = on
        draw()
      },
      get open() {
        return open
      },
      close() {
        set(null)
      },
      on(f) {
        told = f
      },
    },
    cover(yes) {
      if (yes) pad?.rest()
      covered = yes
      draw()
    },
    back() {
      if (!open) return false
      set(null)
      return true
    },
    rest() {
      pad?.rest()
      held = null
    },
    stop() {
      scope.over()
      host.remove()
    },
  }
}
