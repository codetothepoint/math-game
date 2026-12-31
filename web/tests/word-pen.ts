// A pen that keeps the words it is given and where they go, for the tests of what covers what on a drawing. Everything else that
// is drawn with it is only taken.
import type { Box } from '../src/stalls/shared/bench.js'

/** About as wide as the faces are: figures and signs are wider than letters, and a comma is narrow. */
const wide = (t: string): number =>
  [...t].reduce((sum, ch) => sum + (/[\d×+=]/.test(ch) ? 0.59 : ch === ',' ? 0.27 : 0.45), 0)
export interface Word extends Box {
  readonly text: string
  readonly size: number
  readonly fill: unknown
}
export function wordPen(): { c: CanvasRenderingContext2D; words: Word[] } {
  const words: Word[] = []
  let size = 10
  const own: Record<string, unknown> = {
    globalAlpha: 1,
    createLinearGradient: () => ({ addColorStop: () => undefined }),
    measureText: (t: string) => ({ width: wide(t) * size }),
    fillText: (text: string, x: number, y: number) => {
      const w = wide(text) * size
      const fill = own['fillStyle']
      words.push({ text, size, fill, x: x - w / 2, y: y - size * 0.4, w, h: size * 0.8 })
    },
  }
  const c = new Proxy(own, {
    get: (o, k: string) => (k in o ? o[k] : () => undefined),
    set: (o, k: string, v) => {
      if (k === 'font') size = Number(/ ([\d.]+)px/.exec(String(v))?.[1] ?? size)
      o[k] = v
      return true
    },
  }) as unknown as CanvasRenderingContext2D
  return { c, words }
}
/** The label or the bubble round some words. */
export const round = (ws: readonly Word[], dx: number, dy: number): Box => {
  const x = Math.min(...ws.map((w) => w.x)) - dx
  const y = Math.min(...ws.map((w) => w.y)) - dy
  return {
    x,
    y,
    w: Math.max(...ws.map((w) => w.x + w.w)) + dx - x,
    h: Math.max(...ws.map((w) => w.y + w.h)) + dy - y,
  }
}
