// Pictures that move about: each keeps its drawing for as long as it looks the same, so that a frame costs what moves in it.
const s1 = (v: number): string => v.toFixed(1)
export interface Sprites {
  /** Everything put between `begin` and `end` is there, and nothing else. */
  begin(): void
  /** One picture, by a name of its own: where its foot is, how big, and how far it leans. */
  put(
    name: string,
    x: number,
    y: number,
    svg: string,
    k?: number,
    turn?: number,
    seen?: number,
  ): void
  end(): void
  clear(): void
}
export function sprites(layer: SVGGElement, group: (parent: Element) => SVGGElement): Sprites {
  const all = new Map<
    string,
    { g: SVGGElement; svg: string; at: string; seen: number; on: boolean }
  >()
  let used = new Set<string>()
  return {
    begin() {
      used = new Set()
    },
    put(name, x, y, svg, k = 1, turn = 0, seen = 1) {
      if (seen <= 0) return
      used.add(name)
      let s = all.get(name)
      if (!s) {
        s = { g: group(layer), svg: '', at: '', seen: 1, on: true }
        all.set(name, s)
      }
      if (s.svg !== svg) s.g.innerHTML = s.svg = svg
      const at = `translate(${s1(x)} ${s1(y)})${turn ? ` rotate(${s1(turn)})` : ''} scale(${k.toFixed(3)})`
      if (s.at !== at) s.g.setAttribute('transform', (s.at = at))
      if (s.seen !== seen) {
        s.seen = seen
        s.g.style.opacity = seen < 1 ? seen.toFixed(2) : ''
      }
      if (!s.on) {
        s.on = true
        s.g.style.display = ''
      }
    },
    end() {
      for (const [name, s] of all)
        if (s.on && !used.has(name)) {
          s.on = false
          s.g.style.display = 'none'
        }
    },
    clear() {
      all.clear()
      layer.innerHTML = ''
    },
  }
}
