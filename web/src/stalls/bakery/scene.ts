// specs/design/canvas.md §4, §5 and specs/stalls/w04-bakery.md BK-75: the scene on one <canvas>
// sized to the window in device pixels. Layer 1 is the plate, layer 2 the world-pixel sprites
// (Ada behind the table line, then everything in front of it); close-up panels and the tray are
// DOM layers above (§5, 3 and 4). CV-13: the visible part of the plate and its sprites are drawn
// at a whole-number enlargement with nearest neighbour, then smoothly reduced to s.
import type { Drawable, SceneArt, SceneImages } from './assets.ts'
import { BAR_COLOUR, bars, crispPlan, type Layout } from './layout.ts'

export interface Sprite {
  readonly art: SceneArt
  x: number
  y: number
  w: number
  h: number
  alpha: number
  /** Scale about the sprite's bottom centre (a loaf grows up from the ledge). */
  sx: number
  sy: number
}

/** Draw order, back to front (canvas §5). */
export const SPRITE_ORDER = [
  'ada',
  'card',
  'rack',
  'rack-0',
  'rack-1',
  'rack-2',
  'peel',
  'dough',
  'result',
  'hop',
  'bowl',
  'steam',
  'puff-bowl',
  'puff-ada',
] as const
export type SpriteId = (typeof SPRITE_ORDER)[number]

export function sprite(art: SceneArt, r: { x: number; y: number; w: number; h: number }): Sprite {
  return { art, x: r.x, y: r.y, w: r.w, h: r.h, alpha: 1, sx: 1, sy: 1 }
}

export interface Scene {
  readonly canvas: HTMLCanvasElement
  set(id: SpriteId, s: Sprite | null): void
  get(id: SpriteId): Sprite | undefined
  setImages(images: SceneImages): void
  setLayout(l: Layout, windowWidth: number, windowHeight: number): void
  /** Ask for a redraw on the next frame. */
  invalidate(): void
  /** Draw now (tests and the first frame). */
  draw(): void
  stop(): void
}

export function createScene(opts: {
  readonly frame: (cb: () => void) => number
  readonly cancelFrame: (id: number) => void
  readonly makeCanvas?: () => HTMLCanvasElement
}): Scene {
  const make = opts.makeCanvas ?? (() => document.createElement('canvas'))
  const canvas = make()
  canvas.className = 'bk-canvas'
  canvas.setAttribute('aria-hidden', 'true')
  const work = make()
  const sprites = new Map<SpriteId, Sprite>()
  let images: SceneImages = {}
  let layout: Layout | null = null
  let pending: number | null = null
  let stopped = false

  const draw = (): void => {
    pending = null
    if (stopped || !layout) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.globalAlpha = 1
    ctx.fillStyle = BAR_COLOUR
    ctx.fillRect(0, 0, canvas.width, canvas.height) // CV-11 bars and any inset
    const plate = images.plate
    const plan = crispPlan(layout)
    if (!plate || plan.src.w === 0 || plan.src.h === 0) return
    const { k, src, dest } = plan
    const target: HTMLCanvasElement = plan.singleStep ? canvas : work
    const w = target === work ? src.w * k : 0
    const h = target === work ? src.h * k : 0
    if (target === work && (work.width !== w || work.height !== h)) {
      work.width = w
      work.height = h
    }
    const c = target === work ? work.getContext('2d') : ctx
    if (!c) return
    // Into the enlargement (or straight onto the canvas at a whole-number s).
    const ox = target === work ? 0 : dest.x
    const oy = target === work ? 0 : dest.y
    c.imageSmoothingEnabled = false
    c.globalAlpha = 1
    c.drawImage(plate, src.x, src.y, src.w, src.h, ox, oy, src.w * k, src.h * k)
    for (const id of SPRITE_ORDER) {
      const s = sprites.get(id)
      const img: Drawable | undefined = s ? images[s.art] : undefined
      if (!s || !img || s.alpha <= 0) continue
      const w2 = s.w * s.sx
      const h2 = s.h * s.sy
      const x = s.x + (s.w - w2) / 2
      const y = s.y + (s.h - h2)
      c.globalAlpha = Math.min(1, s.alpha)
      c.drawImage(img, ox + (x - src.x) * k, oy + (y - src.y) * k, w2 * k, h2 * k)
    }
    c.globalAlpha = 1
    if (target === work) {
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(work, dest.x, dest.y, dest.w, dest.h)
    }
    ctx.fillStyle = BAR_COLOUR
    for (const b of bars(layout)) ctx.fillRect(b.x, b.y, b.w, b.h)
  }

  return {
    canvas,
    set(id, s) {
      if (s) sprites.set(id, s)
      else sprites.delete(id)
      this.invalidate()
    },
    get: (id) => sprites.get(id),
    setImages(next) {
      images = next
      this.invalidate()
    },
    setLayout(l, windowWidth, windowHeight) {
      layout = l
      const w = Math.max(1, Math.round(windowWidth * l.dpr))
      const h = Math.max(1, Math.round(windowHeight * l.dpr))
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h
      canvas.style.width = `${String(windowWidth)}px`
      canvas.style.height = `${String(windowHeight)}px`
      draw()
    },
    invalidate() {
      if (stopped || pending !== null) return
      pending = opts.frame(draw)
    },
    draw,
    stop() {
      stopped = true
      if (pending !== null) opts.cancelFrame(pending)
      pending = null
    },
  }
}
