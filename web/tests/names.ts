// What the worlds and towns are called now. Most are working names (specs/worlds/README.md, "The names"), so a test asks for
// them here by number or id, and a new name needs no change to a test.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

interface Named {
  readonly name: string
}
interface Town extends Named {
  readonly id: string
  readonly stalls: readonly { readonly id: string; readonly name: string }[]
  readonly games: readonly {
    readonly id: string
    readonly name: string
    readonly opening: string | null
  }[]
}
interface World extends Named {
  readonly world: number
  readonly about: string
  readonly map: { readonly towns: readonly Town[] } | null
}
const { worlds } = JSON.parse(
  readFileSync(
    join(fileURLToPath(import.meta.url), '../../../specs/worlds/generated/worlds.json'),
    'utf8',
  ),
) as { worlds: World[] }

export function world(n: number): World {
  const found = worlds.find((w) => w.world === n)
  if (!found) throw new Error(`no world ${String(n)}`)
  return found
}
/** A town, of World 4 where no other is said. */
export function town(id: string, n = 4): string {
  const found = world(n).map?.towns.find((t) => t.id === id)
  if (!found) throw new Error(`no town ${id}`)
  return found.name
}
/** The opening line of a town's toy or puzzle. */
export function opening(game: string): string {
  const found = worlds
    .flatMap((w) => w.map?.towns ?? [])
    .flatMap((t) => t.games)
    .find((g) => g.id === game)
  if (!found?.opening) throw new Error(`no opening line for a town game ${game}`)
  return found.opening
}
/** What the stall registry has, read as a text: the browser tests can't load it, as it brings the worlds' data with it. */
const BUILT = [
  ...readFileSync(
    join(fileURLToPath(import.meta.url), '../../src/stalls/registry.ts'),
    'utf8',
  ).matchAll(/^ {4}world: (\d+),\n {4}stall: '([^']+)',$/gm),
].map(([, n, id]) => `${String(n)} ${String(id)}`)
/** The towns that have stalls that are built, in the worlds' order, each with those stalls alone. */
export const builtTowns = worlds.flatMap(({ world: n, map }) =>
  (map?.towns ?? [])
    .map((t) => ({
      ...t,
      stalls: t.stalls
        .filter((s) => BUILT.includes(`${String(n)} ${s.id}`))
        .map((s) => ({ ...s, world: n })),
    }))
    .filter((t) => t.stalls.length > 0),
)
