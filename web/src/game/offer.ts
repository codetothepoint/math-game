// TS-68: the stall that a keeper sends a player to who keeps missing. It teaches what this one builds on, by the curriculum.
import type { World, WorldsData } from '../data/worlds.ts'

export interface Place {
  readonly world: number
  readonly town: string
  readonly stall: string
}
interface Stall extends Place {
  readonly skill: string
}
const stallsOf = (w: World): Stall[] =>
  (w.map?.towns ?? []).flatMap((t) =>
    t.stalls.map((s) => ({ world: w.world, town: t.id, stall: s.id, skill: s.skill })),
  )

/**
 * The nearest skill back from this stall's that a stall teaches which the player can go to: one not done well yet before one that is,
 * and where two are as near, one in this town, then in this world, then in the latest world before it. Null where there is none.
 */
export function offerFrom(
  data: WorldsData,
  from: Place,
  canGo: (to: Place) => boolean,
  well: readonly string[],
): Stall | null {
  const all = data.worlds.flatMap(stallsOf),
    here = all.find((s) => s.world === from.world && s.stall === from.stall),
    needs = new Map(data.worlds.flatMap((w) => w.skills.map((s) => [s.id, s.needs] as const)))
  if (!here) return null
  const found: Stall[] = [],
    seen = new Set([here.skill])
  for (let next: readonly string[] = needs.get(here.skill) ?? []; next.length > 0;) {
    const step = [...new Set(next)].filter((id) => !seen.has(id))
    for (const id of step) seen.add(id)
    found.push(
      ...all
        .filter((s) => step.includes(s.skill) && canGo(s))
        .sort(
          (a, b) =>
            Number(b.town === here.town) - Number(a.town === here.town) || b.world - a.world,
        ),
    )
    next = step.flatMap((id) => needs.get(id) ?? [])
  }
  return found.find((s) => !well.includes(s.stall)) ?? found[0] ?? null
}
