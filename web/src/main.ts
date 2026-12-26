// Starts the app. Its own address opens the game (specs/game-flow.md GF-01); the others open the build
// harness (specs/harness.md). Checks the stall registry, keeps the harness's history a true back
// stack, registers the service worker, and removes the "did not start" message.
import './style.css'
import './fonts/fonts.css'
import { findStall, findWorld, WORLDS } from './data/worlds.ts'
import { mountGame } from './game/game.ts'
import { createSaveStore, harnessSession } from './game/save.ts'
import { mountStall } from './game/stall-frame.ts'
import { createTownStore } from './game/town-store.ts'
import { wasPlaying } from './game/trail.ts'
import { createNav } from './nav.ts'
import { runtimeState } from './platform/runtime.ts'
import { registerServiceWorker } from './platform/service-worker.ts'
import { parse } from './router.ts'
import { screenFor } from './screens/screens.ts'
import { createShell } from './shell.ts'
import { createSound } from './sound/player.ts'
import { BUILT_STALLS, registryProblems } from './stalls/registry.ts'
import { BUILT_GAMES, gameProblems } from './town-games/registry.ts'

function deviceStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function start(): void {
  const problems = registryProblems(BUILT_STALLS, WORLDS) // H-21
  if (problems.length > 0) throw new Error(`Stall registry: ${problems.join('; ')}`)
  const gamesWrong = gameProblems(BUILT_GAMES, WORLDS) // TG-61
  if (gamesWrong.length > 0) throw new Error(`Town game registry: ${gamesWrong.join('; ')}`)

  const root = document.getElementById('app')
  if (!root) throw new Error('#app is missing from index.html')
  const store = createSaveStore(deviceStorage()) // GF-13: before anything else can make a save
  const towns = createTownStore(deviceStorage())
  const sound = createSound()
  const nav = createNav(window)
  const shell = createShell(
    root,
    (target) => {
      nav.leave(target)
    },
    (box, entry, leave) => {
      const world = findWorld(WORLDS, entry.world)
      const town = (world && findStall(world, entry.stall)?.town.id) ?? ''
      return mountStall(box, entry, { store, sound, town, leave })
    },
  )
  let shown = ''
  let stopGame: (() => void) | undefined
  let opened = false // the app has shown something since it was opened

  const render = (force = false): void => {
    const route = parse(window.location.hash)
    if (route.name === 'game') {
      if (stopGame) return // its places are its own (src/game/trail.ts)
      shown = ''
      stopGame = mountGame(shell.clear(), {
        store,
        towns,
        sound,
        registry: BUILT_STALLS,
        games: BUILT_GAMES,
        data: WORLDS,
        opening: opened ? 'menu' : wasPlaying(window) ? 'playing' : 'fresh',
      })
      opened = true
      return
    }
    // popstate and hashchange both fire for one step, and a stall's game has steps of its own.
    const depth: unknown = (window.history.state as { mgDepth?: unknown } | null)?.mgDepth
    const key = `${window.location.hash}|${String(depth)}`
    if (!force && key === shown) return
    shown = key
    opened = true
    stopGame?.()
    stopGame = undefined
    const screen = screenFor(route, {
      data: WORLDS,
      registry: BUILT_STALLS,
      games: BUILT_GAMES,
      runtime: runtimeState(),
      stateOf: (stall, town) => ({
        read: () => store.load()?.stalls[stall] ?? null,
        write: (state) => {
          harnessSession(store, town).stall(stall).write(state)
        },
        setAside: (state) => {
          harnessSession(store, town).stall(stall).setAside(state)
        },
      }),
    })
    if (!screen.play) sound.rest() // H-24: the harness's own screens are silent
    shell.show(screen, route.name === 'home')
  }
  const onHistory = (): void => {
    if (nav.settle()) render()
  }

  window.addEventListener('hashchange', onHistory)
  window.addEventListener('popstate', onHistory)
  // H-10, H-12: Menu and the Home crumb go back to the first entry instead of adding one, and
  // Back to the game goes back to it where the harness was opened from it.
  root.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('a') : null
    const home = target?.hasAttribute('data-home')
    if (!home && !target?.hasAttribute('data-game')) return
    if (event.defaultPrevented || event.button !== 0) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    if (home) nav.goHome()
    else nav.toGame()
  })
  registerServiceWorker(() => {
    // Only the About screen shows offline state; refresh it in place when it changes.
    if (parse(window.location.hash).name === 'about') render(true)
  })
  render(true)
  document.getElementById('boot')?.remove()
}

start()
