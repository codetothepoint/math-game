// Wooden signs with a word on them, for what a town game always has at hand: start over, another one (specs/town-games.md TG-24).
import { box as rect, INK, word } from './draw.ts'
import type { Key, Point, Stage } from './stage.ts'

export interface Sign {
  readonly key: Key
  at(x: number, y: number, w: number, h: number): void
  /** It takes the finger if the finger is on it, or near it and no nearer to another sign of the same game (TG-24). */
  hit(p: Point): boolean
  /** It can't do anything just now. */
  rest(yes: boolean): void
  /** Whether it is there at all: some only come when a round is done. */
  show(yes: boolean): void
}
/** How far a finger is from each sign of a game that has room for it there: none where it is further than that, or the sign isn't there. */
const near = new WeakMap<Stage, ((p: Point) => number)[]>()

export function makeSign(
  stage: Stage,
  text: string,
  name: string,
  press: () => void,
  look: { readonly fill?: string; readonly ink?: string } = {},
): Sign {
  const g = stage.group()
  const key = stage.key(name, press)
  let [x, y, w, h] = [0, 0, 1, 1]
  let here = true
  const off = (p: Point): number => {
    if (!here) return Infinity
    // a finger's own room round it, in the drawing's units
    const more = Math.max(0, (48 * stage.view().dp - h) / 2)
    const [u, v] = [Math.max(x - p.x, p.x - x - w, 0), Math.max(y - p.y, p.y - y - h, 0)]
    return u > more || v > more ? Infinity : Math.hypot(u, v)
  }
  const all = near.get(stage) ?? []
  near.set(stage, [...all, off])
  return {
    key,
    at(...to) {
      ;[x, y, w, h] = to
      const size = Math.min(h * 0.46, (w / Math.max(3, text.length)) * 1.62)
      g.innerHTML =
        rect(x, y + 5, w, h, 16, { fill: '#a87440', w: 5 }) +
        rect(x, y, w, h - 3, 16, { fill: look.fill ?? '#f3d3a0', w: 5 }) +
        word(x + w / 2, y + h / 2 + size * 0.33, size, text, look.ink ?? INK)
      key.at(x, y, w, h)
    },
    hit(p) {
      const far = off(p)
      const on = far < Infinity && (near.get(stage) ?? []).every((other) => other(p) >= far)
      if (on) press()
      return on
    },
    rest(yes) {
      g.setAttribute('opacity', yes ? '0.5' : '1')
    },
    show(yes) {
      here = yes
      g.setAttribute('visibility', yes ? 'visible' : 'hidden')
      key.on(yes)
      key.node.hidden = !yes
    },
  }
}
