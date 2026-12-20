import { registerSW } from 'virtual:pwa-register'

// Registers the service worker that vite-plugin-pwa generates (specs/platform/web/README.md,
// "Offline and updates"). The page comes from the network first; a new version's offline copy
// takes over as soon as it has installed. Nothing reloads the page and nothing announces it (H-43).
// The app asks for a new version each time it comes back to the front.
export function registerServiceWorker(onChange: () => void): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  navigator.serviceWorker.addEventListener('controllerchange', onChange)
  registerSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          registration?.update().catch(() => undefined)
        }
      })
    },
  })
}
