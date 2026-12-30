// Ways to do Evenwheel's puzzles, found by trying, for its tests (specs/games/w04-cogsworth.md, Proofs).
import * as beds from '../../src/town-games/busy-bee/gardens.ts'
import * as rows from '../../src/town-games/dove-rows/rows.ts'
import * as party from '../../src/town-games/party-tables/tables.ts'

/** The bee's whole round, on from where it is. */
export function homeAgain(r: beds.Round): beds.Round | null {
  if (beds.isHome(r)) return r
  for (const to of beds.onward(r)) {
    const done = homeAgain(beds.tap(r, to))
    if (done) return done
  }
  return null
}
/** Every flock in a hole, each stretch of them filled from its left end. */
export function allIn(e: rows.Evening): rows.Evening | null {
  const [gap] = rows.gaps(e)
  if (!gap) return e
  const tried = new Set<number>()
  for (const [i, size] of e.house.flocks.entries()) {
    if (e.at[i] !== null || size > gap.many || tried.has(size)) continue
    tried.add(size)
    const done = allIn(rows.put(e, i, gap.from))
    if (done) return done
  }
  return null
}
/** A party with a chair for everybody and none empty: every group of that many tables is tried. `only`: it throws if two that are not alike do. */
export function seated(p: party.Party, only = false): party.Party | null {
  const { cols, rows: deep } = party.LAWNS[p.lawn]
  const found = new Map<string, party.Party>()
  const seen = new Set<string>()
  /** The same group wherever it stands. */
  const shape = (tables: readonly party.Cell[]): party.Cell[] => {
    const [x0, y0] = [0, 1].map((k) => Math.min(...tables.map((t) => t[k] ?? 0))) as [number, number] // prettier-ignore
    return tables.map(([x, y]): party.Cell => [x - x0, y - y0]).sort((a, b) => a[1] - b[1] || a[0] - b[0]) // prettier-ignore
  }
  let layer: party.Cell[][] = [[[0, 0]]]
  for (let n = 1; n < p.tables.length; n++) {
    const next: party.Cell[][] = []
    for (const group of layer)
      for (const [x, y] of group)
        for (const [u, v] of party.SIDES) {
          if (party.at(group, x + u, y + v) >= 0) continue
          const more = shape([...group, [x + u, y + v]])
          if (more.some(([a, b]) => a >= cols || b >= deep)) continue
          // no group gets fewer chairs than it is wide and deep, twice over
          const [w, h] = [0, 1].map((k) => Math.max(...more.map((t) => t[k] ?? 0)) + 1) as [number, number] // prettier-ignore
          if (2 * (w + h) > party.guests(p)) continue
          const key = more.join(' ')
          if (seen.has(key)) continue
          seen.add(key)
          next.push(more)
        }
    layer = next
  }
  for (const tables of layer) {
    const done = { ...p, tables }
    if (party.isSeated(done)) found.set(tables.join(' '), done)
  }
  if (only && found.size !== 1) throw new Error(`${String(found.size)} ways`)
  return [...found.values()][0] ?? null
}
