// All that stands on the field of Road Crew, in order from the back to the front: each has a layer of its own, so that what only moves isn't
// drawn again, and what does nothing costs nothing.
import type { Stage } from '../../town-games/stage.ts'
import { n, n2 } from './pen.ts'

export interface Standee {
  readonly id: string
  /** Where its foot is: what is lower on the screen is in front. */
  readonly x: number
  readonly y: number
  readonly k: number
  /** It looks to the left. */
  readonly flip?: boolean
  readonly svg: string
  /** How far off the ground it is. */
  readonly up?: number
  /** How much of it can be seen, from 0 to 1. */
  readonly seen?: number
}
interface One {
  readonly g: SVGGElement
  svg: string
  how: string
  seen: string
}
export function makeCrowd(stage: Stage, layer: SVGGElement): (all: readonly Standee[]) => void {
  const here = new Map<string, One>()
  let order = ''
  return (all) => {
    const ids = new Set(all.map((s) => s.id))
    for (const [id, { g }] of here)
      if (!ids.has(id)) {
        g.remove()
        here.delete(id)
      }
    const line = all.toSorted((a, b) => a.y - b.y)
    for (const s of line) {
      const it = here.get(s.id) ?? { g: stage.group(layer), svg: '', how: '', seen: '' }
      here.set(s.id, it)
      const how = `translate(${n(s.x)} ${n(s.y - (s.up ?? 0))}) scale(${n2(s.flip ? -s.k : s.k)} ${n2(s.k)})`
      if (it.how !== how) {
        it.how = how
        it.g.setAttribute('transform', how)
      }
      const seen = s.seen === undefined ? '' : n2(s.seen)
      if (it.seen !== seen) {
        it.seen = seen
        it.g.setAttribute('opacity', seen || '1')
      }
      if (it.svg !== s.svg) {
        it.svg = s.svg
        it.g.innerHTML = s.svg
      }
    }
    const now = line.map((s) => s.id).join()
    if (now === order) return
    order = now
    for (const s of line) {
      const g = here.get(s.id)?.g
      if (g) layer.append(g)
    }
  }
}
