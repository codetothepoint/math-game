// What the About screen reports about how the app is running (specs/harness.md H-07).
import type { RuntimeState } from '../screens/types.ts'

export function isInstalled(): boolean {
  const modes = ['standalone', 'fullscreen', 'minimal-ui']
  return modes.some((m) => window.matchMedia(`(display-mode: ${m})`).matches)
}

export function offlineState(): RuntimeState['offline'] {
  if (!('serviceWorker' in navigator)) return 'unsupported'
  if (!import.meta.env.PROD) return 'off-in-dev'
  return navigator.serviceWorker.controller ? 'ready' : 'not-yet'
}

export function runtimeState(): RuntimeState {
  return { installed: isInstalled(), offline: offlineState() }
}
