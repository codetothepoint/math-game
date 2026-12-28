// specs/design/world-09/growth/halflife-hollow.md §5: long hair looks like hair. It leaves the neck to be seen from every side but the
// back, so that nobody without a headscarf looks as if they wear one.
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { People9 } from '../../src/places/world-09/people.js'

type P = readonly [number, number]
/** A path that knows its corners: the figures' own are of M, L, H, V, Q, T and z, and what else there is doesn't matter here. */
class Trace {
  readonly at: P[] = []
  constructor(d = '') {
    let [x, y, cx, cy] = [0, 0, 0, 0]
    for (const [, name = '', rest = ''] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
      const n = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number)
      const own = name.toUpperCase()
      const by = name === own ? 0 : 1
      const many = { M: 2, L: 2, T: 2, H: 1, V: 1, Q: 4 }[own]
      if (!many) continue
      for (let i = 0; i + many <= n.length; i += many) {
        const v = n.slice(i, i + many)
        const [ox, oy] = [x * by, y * by]
        const to: P =
          own === 'H'
            ? [(v[0] ?? 0) + ox, y]
            : own === 'V'
              ? [x, (v[0] ?? 0) + oy]
              : [(v.at(-2) ?? 0) + ox, (v.at(-1) ?? 0) + oy]
        if (own === 'Q' || own === 'T') {
          const c: P = own === 'Q' ? [(v[0] ?? 0) + ox, (v[1] ?? 0) + oy] : [2 * x - cx, 2 * y - cy]
          for (let t = 0.1; t < 1; t += 0.1)
            this.at.push([
              (1 - t) ** 2 * x + 2 * t * (1 - t) * c[0] + t * t * to[0],
              (1 - t) ** 2 * y + 2 * t * (1 - t) * c[1] + t * t * to[1],
            ])
          ;[cx, cy] = c
        } else [cx, cy] = to
        this.at.push(to)
        ;[x, y] = to
      }
    }
  }
  ellipse(): void {
    // None of them is near a neck.
  }
  addPath(): void {
    // Only a headscarf is made of two.
  }
  has([px, py]: P): boolean {
    return this.at.reduce((yes, [x1, y1], i) => {
      const [x0, y0] = this.at.at(i - 1) ?? [0, 0]
      return y0 > py !== y1 > py && px < ((x1 - x0) * (py - y0)) / (y1 - y0) + x0 ? !yes : yes
    }, false)
  }
}
/** What is filled last at a spot of a figure's head, whose middle is 0, 0 and whose chin is at 12. */
function onTop(who: string, phi: number, spot: P): unknown {
  const look = People9.CAST[who]
  if (!look) throw new Error(who)
  let depth: { x: number; flip: number }[] = [{ x: 0, flip: 1 }]
  let top: unknown = null
  const own: Record<string, unknown> = {
    save: () => (depth = [...depth, { ...(depth.at(-1) ?? { x: 0, flip: 1 }) }]),
    restore: () => (depth = depth.slice(0, -1)),
    scale: (x: number) => {
      const d = depth.at(-1)
      if (d && x < 0) d.flip = -d.flip
    },
    fill: (p: Trace) => {
      // Only the head's own shapes are asked about: they are drawn once the figure has moved up to it.
      if (head && p.has([spot[0] * (depth.at(-1)?.flip ?? 1), spot[1]])) top = own['fillStyle']
    },
    translate: (_: number, y: number) => {
      if (y === -109) head = true
    },
  }
  let head = false
  const pen = new Proxy(own, {
    get: (o, k: string) => (k in o ? o[k] : () => undefined),
    set: (o, k: string, v: unknown) => {
      o[k] = v
      return true
    },
  })
  People9.draw(pen as unknown as CanvasRenderingContext2D, look, { phi })
  return top
}
beforeEach(() => {
  vi.stubGlobal('Path2D', Trace)
})
afterEach(() => {
  vi.unstubAllGlobals()
})

it('long hair falls over the shoulders and leaves the neck to be seen', () => {
  const long = Object.entries(People9.CAST).filter(([, look]) => look.style === 'long')
  expect(long.map(([who]) => who).sort()).toEqual(['chien', 'lise'])
  for (const [who, look] of long) {
    for (const eighth of [-1, 0, 1]) {
      const phi = (eighth * Math.PI) / 4
      // Under the chin, where the neck was drawn before.
      expect(onTop(who, phi, [0, 18]), `${who} ${String(eighth)}`).toBeNull()
      // And there is hair at both sides of it.
      for (const x of [-11, 11]) expect(onTop(who, phi, [x, 18])).toBe(look.hair)
    }
    // From the side it is behind the neck.
    for (const dir of [-1, 1]) {
      const phi = (dir * Math.PI) / 2
      expect(onTop(who, phi, [dir * 4, 16])).toBeNull()
      expect(onTop(who, phi, [dir * -10, 18])).toBe(look.hair)
    }
    // From behind it covers it.
    expect(onTop(who, Math.PI, [0, 18])).toBe(look.hair)
  }
})
