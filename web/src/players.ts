// The game on the page, as both builds start it (specs/game-flow.md GF-01): the players' build, where there is nothing else,
// and the developer build, which has more round it (ADR 0011).
import { WORLDS } from './data/worlds.ts'
import { mountGame, type Developer } from './game/game.ts'
import { createSaveStore, type SaveStore } from './game/save.ts'
import { createTownStore, type TownStore } from './game/town-store.ts'
import { wasPlaying } from './game/trail.ts'
import { registerServiceWorker } from './platform/service-worker.ts'
import { createSound, type Sound } from './sound/player.ts'
import { BUILT_STALLS, registryProblems } from './stalls/registry.ts'
import { BUILT_GAMES, gameProblems } from './town-games/registry.ts'

export function deviceStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/** H-21, TG-61: an app started with a registry that is wrong says that it did not start. */
export function registriesAreSound(): void {
  const problems = registryProblems(BUILT_STALLS, WORLDS)
  if (problems.length > 0) throw new Error(`Stall registry: ${problems.join('; ')}`)
  const gamesWrong = gameProblems(BUILT_GAMES, WORLDS)
  if (gamesWrong.length > 0) throw new Error(`Town game registry: ${gamesWrong.join('; ')}`)
}

export function play(
  root: HTMLElement,
  keeps: { readonly store: SaveStore; readonly towns: TownStore; readonly sound: Sound },
  /** Where it opens, if not as the page was opened (GF-02). */
  opening: 'menu' | undefined = undefined,
  developer?: Developer,
): () => void {
  return mountGame(root, {
    ...keeps,
    registry: BUILT_STALLS,
    games: BUILT_GAMES,
    data: WORLDS,
    opening: opening ?? (wasPlaying(window) ? 'playing' : 'fresh'),
    ...(__DEVELOPER__ && developer ? { developer } : {}),
  })
}

/** The players' build: every address is the game's. */
export function startPlayers(): void {
  registriesAreSound()
  const root = document.getElementById('app')
  if (!root) throw new Error('#app is missing from index.html')
  document.body.classList.add('mg-playing')
  play(root, {
    store: createSaveStore(deviceStorage()), // GF-13: before anything else can make a save
    towns: createTownStore(deviceStorage()),
    sound: createSound(),
  })
  registerServiceWorker(() => undefined)
  document.getElementById('boot')?.remove()
}
