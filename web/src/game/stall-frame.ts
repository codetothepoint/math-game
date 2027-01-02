// A stall's game opened with Play from the build harness (specs/harness.md H-24): the same game with the same top bar as from
// the town, on the saved game's own state. Its chevron and the back gesture close what is open, then go to its Stall screen.
import { makeScope } from '../drawing/scope.js'
import type { Sound } from '../sound/player.ts'
import { BUILT_STALLS, type BuiltStall } from '../stalls/registry.ts'
import type { StallGame, TopBar } from '../stalls/types.ts'
import { loadStall } from '../tools/open.ts'
import { BAR_HTML, createBar } from './bar.ts'
import css from './game.css?inline'
import { WHEEL } from './icons.ts'
import { WORLDS } from '../data/worlds.ts'
import { harnessSession, type SaveStore } from './save.ts'
import { createTrail } from './trail.ts'
import { rulesFor } from './worlds.ts'

const HTML = `<div class="layer" id="stall"></div>${BAR_HTML}${WHEEL}
<div id="sorry" class="over" role="alertdialog" aria-modal="true" aria-labelledby="sorry-title" hidden><div><h2 id="sorry-title">This part didn't load</h2><p>Check the connection, then try again.</p><button class="big" id="again" type="button">Try again</button></div></div>`

export interface FrameEnv {
  readonly store: SaveStore
  readonly sound: Sound
  /** The stall's own town, for the saved game that playing it makes where there is none. */
  readonly town: string
  leave(): void
}

export function mountStall(root: HTMLElement, entry: BuiltStall, env: FrameEnv): () => void {
  const { sound } = env
  const host = document.createElement('div')
  host.className = 'game'
  root.append(host)
  const scope = makeScope(host, css, HTML)
  const $ = (id: string): HTMLElement => scope.root.getElementById(id) as HTMLElement
  const session = harnessSession(env.store, env.town)
  env.store.save(session.save)
  const tools = session.tools(entry.stall)
  let game: StallGame | null = null
  let layout: TopBar | null = null

  const back = (): void => {
    if (bar.open) bar.close()
    else if (!game?.back()) {
      game?.rest()
      sound.play('jug', 9)
      env.leave()
    }
  }
  const bar = createBar(scope, sound, {
    up: back,
    passes: () => true,
    opened: (open) => {
      game?.menu?.(open)
      trail.sync()
    },
  })
  const trail = createTrail(window, {
    depth: () => Number(bar.open) + Number(game?.covered() ?? 0),
    back,
    busy: () => false,
  })
  const chrome = (): void => {
    const covered = !!layout?.hidden
    bar.place(layout)
    bar.show({ up: covered ? null : 'Back to the Stall screen', menu: !covered })
  }
  let failures = 0
  const open = (): void => {
    $('sorry').hidden = true
    $('wheel').removeAttribute('hidden')
    const soon = (): void => {
      scope.setTimeout(() => {
        trail.sync()
      }, 0)
    }
    loadStall(entry)
      .then((opens) => {
        if (scope.signal.aborted) return
        game = opens(
          $('stall'),
          {
            calm: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
            ...session.stall(entry.stall),
            play: (effect, step) => {
              sound.play(effect, step)
            },
            topBar: (now) => {
              layout = now
              chrome()
              soon()
            },
            // It counts as it does in the game, which says so the next time it is opened on a map (TS-64).
            doneWell: () => {
              const { progress } = session.save,
                now = rulesFor(WORLDS, BUILT_STALLS).didWell(progress, entry.world, entry.stall)
              if (now.progress !== progress) session.update({ progress: now.progress })
            },
          },
          { ...tools, changed: soon },
        )
      })
      .catch((error: unknown) => {
        if (scope.signal.aborted) return
        console.error(error)
        failures++
        $('sorry').hidden = false
      })
      .finally(() => {
        // Left before it was there: nothing is on the page any more.
        if (!scope.signal.aborted) $('wheel').setAttribute('hidden', '')
      })
  }
  $('again').addEventListener('click', () => {
    // A part that failed to load may stay failed until the page is opened again (GF-26).
    if (failures > 1) window.location.reload()
    else open()
  })
  scope.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    back()
  })
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) game?.rest()
      else game?.front()
    },
    { signal: scope.signal },
  )
  chrome()
  sound.begin()
  open()

  return () => {
    trail.stop()
    game?.rest()
    game?.stop()
    tools.write(null)
    scope.over()
    host.remove()
  }
}
