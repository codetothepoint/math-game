// What every toy and puzzle stands on when the view has leaned in (specs/town-games.md §3): one drawing that fits any window, one
// finger, keys for a keyboard and a screen reader, and reactions that a tap hurries (TG-26).
import { makeScope, type Scope } from '../drawing/scope.js'
import type { StallGame } from '../stalls/types.ts'
import css from './stage.css?inline'
import type { GameHost } from './types.ts'

export interface Point {
  readonly x: number
  readonly y: number
}
/** The window in the drawing's own units: all of it, bars and edges included. */
export interface View {
  readonly left: number
  readonly top: number
  readonly right: number
  readonly bottom: number
  /** Units to one dp. */
  readonly dp: number
  readonly tall: boolean
  /** The window's safe edges, in dp. */
  readonly safe: Edges
}
export interface Edges {
  readonly top: number
  readonly right: number
  readonly bottom: number
  readonly left: number
}
/** A drawing's size, and the room kept clear beside, over and under it, in dp. */
export type Fit = readonly [w: number, h: number, beside: number, over: number, under: number]
/** A part of a reaction. `show` runs from 0 to 1; a reaction that is hurried goes straight to 1, without its sounds. */
export interface Step {
  readonly at: number
  readonly for?: number
  readonly show?: (t: number) => void
  readonly sound?: () => void
}
export interface Key {
  /** Where it is on the drawing. It is never smaller than a finger, and never off the window (TG-24). */
  at(x: number, y: number, w: number, h: number): void
  name(text: string): void
  on(can: boolean): void
  pressed(yes: boolean): void
  readonly node: HTMLButtonElement
}
export interface Finger {
  /** What it holds goes with it from its first movement, not only once it has gone further than a tap does. */
  readonly atOnce?: boolean
  down(p: Point): void
  move?(p: Point, start: Point): void
  /** `far`: it moved further than a tap does. */
  up(p: Point, far: boolean): void
  cancel?(): void
  /** Another finger comes down while one is held: where taps come fast, it counts as one more. */
  also?(p: Point): void
}
export interface Stage {
  readonly scope: Scope
  readonly art: SVGSVGElement
  readonly view: () => View
  /** Adds a group to the drawing, or replaces what is in one. */
  group(parent?: Element, inner?: string): SVGGElement
  key(name: string, press: () => void): Key
  finger(f: Finger): void
  /** Runs every frame while it answers true, or a reaction is showing. */
  frame(f: (dt: number, t: number) => boolean): void
  wake(): void
  /** `whole`: for so many seconds from its start nothing hurries it, so that quick tapping doesn't take it away. */
  react(steps: readonly Step[], end?: () => void, whole?: number): void
  /** Ends the reaction that is showing, if one is. */
  hurry(): boolean
  readonly reacting: () => boolean
  /** For a press that is no key's click: true if a reaction was showing, which takes it, and hurries unless it has to be seen. */
  taken(): boolean
  say(text: string): void
  /** What the game around it sees. */
  game(on?: { rest?(): void }): StallGame
}

export const ease = (t: number): number => t * t * (3 - 2 * t)
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t
/** Part of the way there in this frame, whatever the frame rate. */
export const near = (a: number, b: number, dt: number, speed: number): number =>
  Math.abs(b - a) < 1e-3 ? b : lerp(b, a, Math.exp(-dt * speed))

const HTML = `<svg id="art" aria-hidden="true"></svg><div id="keys"></div><p id="say" aria-live="polite"></p><i id="safe"></i>`
/** The least a key is, in dp: 48, and a hair more, because a browser lays it out in fractions of a pixel and can lose one. */
const FINGER = 48.4
const BAR = 58
const FAR = 9
/** Beside the drawing, and over it. */
const pads = { short: [BAR + 2, 6], long: [6, BAR] } as const

export function makeStage(
  box: HTMLElement,
  host: GameHost,
  shape: {
    readonly name: string
    /** The drawing's size where the window is wide, and where it is tall. */
    readonly wide: readonly [w: number, h: number]
    readonly tall: readonly [w: number, h: number]
    /** Room kept over the drawing in a short window, where the opening line would hide what it names (TG-27). */
    readonly over?: number
    /** Whether a window this size gets the tall one: without it, whether it is taller than wide. */
    upright?(w: number, h: number): boolean
    /** For a drawing with shapes of its own: the one for a window this size, in place of all the above. */
    fit?(w: number, h: number, safe: Edges): Fit
    layout(view: View): void
    /** Another window shape lets go of what a finger holds, as a cancelled touch does. */
    readonly letsGo?: boolean
  },
): Stage {
  const scope = makeScope(box, css, HTML)
  const { root, signal } = scope
  const find = <T extends Element>(id: string): T => {
    const node = root.getElementById(id)
    if (!node) throw new Error(`#${id} is missing`)
    return node as unknown as T
  }
  const art = find<SVGSVGElement>('art')
  const keys = find<HTMLElement>('keys')
  box.setAttribute('role', 'group')
  box.setAttribute('aria-label', shape.name)

  // ── the window ──
  const none: Edges = { top: 0, right: 0, bottom: 0, left: 0 }
  let view: View = { left: 0, top: 0, right: 1, bottom: 1, dp: 1, tall: false, safe: none }
  let [W, H, scale, ox, oy] = [1, 1, 1, 0, 0]
  const places: (() => void)[] = []
  function size(): void {
    const r = box.getBoundingClientRect()
    W = Math.max(1, r.width)
    H = Math.max(1, r.height)
    const edge = getComputedStyle(find('safe'))
    const px = (v: string): number => parseFloat(v) || 0
    const [t, rt, b, l] = [px(edge.top), px(edge.right), px(edge.bottom), px(edge.left)]
    const tall = shape.upright?.(W, H) ?? H > W
    // In a short window the drawing goes between the chevron and the menu button instead of under them.
    const short = H < 480 && W > H
    const [w, h, padX, padY, under] = shape.fit?.(W, H, {
      top: t,
      right: rt,
      bottom: b,
      left: l,
    }) ?? [...(tall ? shape.tall : shape.wide), ...(short ? pads.short : pads.long), 6]
    const over = short ? (shape.over ?? 0) : 0
    const [x0, x1, y0, y1] = [l + padX, W - rt - padX, t + padY, H - b - under]
    scale = Math.min((x1 - x0) / w, (y1 - y0) / (h + over))
    ox = (x0 + x1 - w * scale) / 2
    oy = (y0 + y1 - (h - over) * scale) / 2
    view = {
      left: -ox / scale,
      top: -oy / scale,
      right: (W - ox) / scale,
      bottom: (H - oy) / scale,
      dp: 1 / scale,
      tall,
      safe: { top: t, right: rt, bottom: b, left: l },
    }
    art.setAttribute(
      'viewBox',
      [view.left, view.top, view.right - view.left, view.bottom - view.top].join(' '),
    )
    shape.layout(view)
    for (const f of places) f()
    wake()
  }
  scope.addEventListener('resize', () => {
    if (shape.letsGo) {
      // Nothing lies any more where a finger took hold of it, unless the window is as it was.
      const r = box.getBoundingClientRect()
      if (r.width !== W || r.height !== H) drop()
    }
    size()
  })

  // ── reactions and frames ──
  let show: {
    steps: { step: Step; begun: boolean; rang: boolean; done: boolean }[]
    end: (() => void) | undefined
    whole: number
    t: number
  } | null = null
  let each: (dt: number, t: number) => boolean = () => false
  let last = 0
  let running = false
  const endOf = (s: Step): number => s.at + (s.for ?? 0)
  function reactTo(dt: number): void {
    if (!show) return
    const now = show
    now.t += dt
    for (const s of now.steps) {
      if (s.done || now.t < s.step.at) continue
      const { step } = s
      const t = step.for ? Math.min(1, (now.t - step.at) / step.for) : 1
      if (step.sound && !s.rang) {
        s.rang = true
        step.sound()
      }
      // With reduce motion on, a movement shows only its start and its end (TG-50).
      if (host.calm && t < 1 && !s.begun) step.show?.(0)
      s.begun = true
      if (t >= 1 || !host.calm) step.show?.(t)
      if (t >= 1) s.done = true
      if (show !== now) return
    }
    if (now.steps.every((s) => s.done)) {
      show = null
      now.end?.()
    }
  }
  function hurry(): boolean {
    const now = show
    if (!now) return false
    show = null
    for (const { step, done } of now.steps.toSorted((a, b) => endOf(a.step) - endOf(b.step)))
      if (!done) step.show?.(1)
    now.end?.()
    wake()
    return true
  }
  /** A tap while a reaction shows: it hurries it, or is only taken. */
  const taken = (): boolean => (show && show.t < show.whole ? true : hurry())
  function tick(t: number): void {
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016
    last = t
    reactTo(dt)
    const more = each(dt, t / 1000)
    if (more || show) scope.requestAnimationFrame(tick)
    else {
      running = false
      last = 0
    }
  }
  function wake(): void {
    if (running || signal.aborted) return
    running = true
    scope.requestAnimationFrame(tick)
  }

  // ── one finger ──
  let finger: Finger | null = null
  let held: { id: number; start: Point; x: number; y: number; far: boolean } | null = null
  const point = (e: PointerEvent): Point => {
    const r = box.getBoundingClientRect()
    return { x: (e.clientX - r.left - ox) / scale, y: (e.clientY - r.top - oy) / scale }
  }
  const drop = (): void => {
    if (!held) return
    held = null
    finger?.cancel?.()
    wake()
  }
  art.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button > 0) return
      if (held || !e.isPrimary) {
        if (!finger?.also || show) return
        e.preventDefault()
        finger.also(point(e))
        wake()
        return
      }
      e.preventDefault()
      if (taken()) return
      art.setPointerCapture?.(e.pointerId)
      const p = point(e)
      held = { id: e.pointerId, start: p, x: e.clientX, y: e.clientY, far: false }
      finger?.down(p)
      wake()
    },
    { signal },
  )
  art.addEventListener(
    'pointermove',
    (e) => {
      if (held?.id !== e.pointerId) return
      held.far ||= Math.hypot(e.clientX - held.x, e.clientY - held.y) > FAR
      if (held.far || finger?.atOnce) finger?.move?.(point(e), held.start)
      wake()
    },
    { signal },
  )
  art.addEventListener(
    'pointerup',
    (e) => {
      if (held?.id !== e.pointerId) return
      // a quick flick can come up a long way off with no movement told in between
      const flick = Math.hypot(e.clientX - held.x, e.clientY - held.y) > FAR
      const far = held.far || (flick && !!finger?.atOnce)
      held = null
      finger?.up(point(e), far)
      wake()
    },
    { signal },
  )
  art.addEventListener('pointercancel', drop, { signal })

  function key(name: string, press: () => void): Key {
    const node = scope.root.ownerDocument.createElement('button')
    node.type = 'button'
    node.setAttribute('aria-label', name)
    node.addEventListener(
      'click',
      () => {
        if (!taken()) press()
        wake()
      },
      { signal },
    )
    // A key held down goes on pressing, but doesn't hurry what comes of it.
    node.addEventListener(
      'keydown',
      (e) => {
        if (e.repeat && show) e.preventDefault()
      },
      { signal },
    )
    keys.append(node)
    let [x, y, w, h] = [0, 0, 0, 0]
    const place = (): void => {
      const [pw, ph] = [Math.max(FINGER, w * scale), Math.max(FINGER, h * scale)]
      const px = Math.max(0, Math.min(W - pw, ox + (x + w / 2) * scale - pw / 2))
      const py = Math.max(0, Math.min(H - ph, oy + (y + h / 2) * scale - ph / 2))
      node.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`
      node.style.width = `${pw.toFixed(1)}px`
      node.style.height = `${ph.toFixed(1)}px`
    }
    places.push(place)
    return {
      node,
      at(...to) {
        ;[x, y, w, h] = to
        place()
      },
      name: (text) => {
        if (node.getAttribute('aria-label') !== text) node.setAttribute('aria-label', text)
      },
      on: (can) => {
        node.disabled = !can
      },
      pressed: (yes) => {
        node.setAttribute('aria-pressed', String(yes))
      },
    }
  }

  const stage: Stage = {
    scope,
    art,
    view: () => view,
    group(parent = art, inner = '') {
      const g = scope.root.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'g')
      g.innerHTML = inner
      parent.append(g)
      return g
    },
    key,
    finger(f) {
      finger = f
    },
    frame(f) {
      each = f
      size()
      wake()
    },
    wake,
    react(steps, end, whole = 0) {
      hurry()
      show = {
        steps: steps
          .toSorted((a, b) => a.at - b.at)
          .map((step) => ({ step, begun: false, rang: false, done: false })),
        end,
        whole,
        t: 0,
      }
      wake()
    },
    hurry,
    reacting: () => show !== null,
    taken,
    say(text) {
      // The same words again are said again: to a screen reader they are new.
      const line = find('say')
      line.textContent = text && line.textContent === text ? `${text}\u00a0` : text
    },
    game: (on = {}) => ({
      back: () => false,
      rest() {
        drop()
        on.rest?.()
      },
      front: wake,
      covered: () => false,
      stop() {
        scope.over()
      },
    }),
  }
  return stage
}
