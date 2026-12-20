// Starts the harness (specs/harness.md): checks the stall registry, routes addresses to screens,
// registers the service worker, and hides the "did not start" message.
import './style.css'
import { WORLDS } from './data/worlds.ts'
import { runtimeState } from './platform/runtime.ts'
import { registerServiceWorker } from './platform/service-worker.ts'
import { parse } from './router.ts'
import { screenFor } from './screens/screens.ts'
import { createShell } from './shell.ts'
import { BUILT_STALLS, registryProblems } from './stalls/registry.ts'

function start(): void {
  const problems = registryProblems(BUILT_STALLS, WORLDS) // H-21
  if (problems.length > 0) throw new Error(`Stall registry: ${problems.join('; ')}`)

  const root = document.getElementById('app')
  if (!root) throw new Error('#app is missing from index.html')
  const shell = createShell(root)

  const render = (): void => {
    const route = parse(window.location.hash)
    const ctx = { data: WORLDS, registry: BUILT_STALLS, runtime: runtimeState() }
    shell.show(screenFor(route, ctx), route.name === 'home')
  }

  window.addEventListener('hashchange', render)
  registerServiceWorker(() => {
    // Only the About screen shows offline state; refresh it in place when it changes.
    if (parse(window.location.hash).name === 'about') render()
  })
  render()
  document.getElementById('boot')?.remove()
}

start()
