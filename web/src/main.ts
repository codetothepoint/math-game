// Starts the harness (specs/harness.md): checks the stall registry, routes addresses to screens,
// keeps history a true back stack, registers the service worker, and removes the "did not start"
// message.
import './style.css'
import { WORLDS } from './data/worlds.ts'
import { createNav } from './nav.ts'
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
  const nav = createNav(window)
  const shell = createShell(root, (target) => {
    nav.leave(target) // H-24: a stall game's Leave
  })
  let shown = ''

  const render = (force = false): void => {
    const key = `${window.location.hash}|${JSON.stringify(window.history.state)}`
    if (!force && key === shown) return // popstate and hashchange both fire for one step
    shown = key
    const route = parse(window.location.hash)
    const ctx = { data: WORLDS, registry: BUILT_STALLS, runtime: runtimeState() }
    shell.show(screenFor(route, ctx), route.name === 'home')
  }
  const onHistory = (): void => {
    if (nav.settle()) render()
  }

  window.addEventListener('hashchange', onHistory)
  window.addEventListener('popstate', onHistory)
  // H-10, H-12: Menu and the Home crumb go back to the first entry instead of adding one.
  root.addEventListener('click', (event) => {
    const target = event.target instanceof Element ? event.target.closest('a[data-home]') : null
    if (!target || event.defaultPrevented || event.button !== 0) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    nav.goHome()
  })
  registerServiceWorker(() => {
    // Only the About screen shows offline state; refresh it in place when it changes.
    if (parse(window.location.hash).name === 'about') render(true)
  })
  render(true)
  document.getElementById('boot')?.remove()
}

start()
