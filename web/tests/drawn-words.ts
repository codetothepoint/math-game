// The words that a stall draws on canvas, and where in the window: for the stalls that are no drawing in SVG. A stand-in for the
// browser's own pen, which keeps nothing but where it is, how big it draws and what it has written since the picture was cleared.
import { wideOf } from './shop-stand.ts'

export interface Drawn {
  readonly words: string
  readonly spot: readonly [x: number, y: number, w: number, h: number]
  /** Grey, or on its way out at the edge of a wheel. */
  readonly faint: boolean
}
interface At {
  readonly x: number
  readonly y: number
  readonly kx: number
  readonly ky: number
  readonly alpha: number
}
const nothing = (): void => undefined

export function makePen(): { readonly pen: CanvasRenderingContext2D; readonly words: Drawn[] } {
  const words: Drawn[] = []
  let at: At = { x: 0, y: 0, kx: 1, ky: 1, alpha: 1 }
  const saved: At[] = []
  let font = '10px Fredoka'
  let align = 'start'
  const big = (): number => Number(/([\d.]+)px/.exec(font)?.[1] ?? 10)
  const wide = (t: string): number => wideOf(t, big(), font.includes('Kalam'))
  // Its picture's own dots don't count: it is set for them once, and what is drawn is in the window's.
  const own: Record<string, unknown> = {
    save: () => saved.push(at),
    restore: () => {
      at = saved.pop() ?? at
    },
    setTransform: () => {
      at = { ...at, x: 0, y: 0, kx: 1, ky: 1 }
    },
    translate: (x: number, y: number) => {
      at = { ...at, x: at.x + x * at.kx, y: at.y + y * at.ky }
    },
    scale: (x: number, y: number) => {
      at = { ...at, kx: at.kx * x, ky: at.ky * y }
    },
    clearRect: () => {
      words.length = 0
    },
    measureText: (t: string) => ({ width: wide(t) }),
    fillText: (t: string, x: number, y: number) => {
      if (at.alpha < 0.3) return
      const w = wide(t)
      const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x
      const h = big() * 0.72
      words.push({
        words: t,
        faint: at.alpha < 0.5,
        spot: [at.x + left * at.kx, at.y + (y - h / 2) * at.ky, w * at.kx, h * at.ky],
      })
    },
    createLinearGradient: () => ({ addColorStop: nothing }),
    createRadialGradient: () => ({ addColorStop: nothing }),
    getContextAttributes: nothing,
  }
  const pen = new Proxy(own, {
    get: (o, k: string) =>
      k === 'globalAlpha' ? at.alpha : k === 'font' ? font : k in o ? o[k] : nothing,
    set: (o, k: string, v: unknown) => {
      if (k === 'font') font = String(v)
      else if (k === 'textAlign') align = String(v)
      else if (k === 'globalAlpha') at = { ...at, alpha: Number(v) }
      else o[k] = v
      return true
    },
  }) as unknown as CanvasRenderingContext2D
  return { pen, words }
}
