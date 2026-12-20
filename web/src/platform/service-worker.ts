// Registers the service worker that vite-plugin-pwa generates (specs/platform/web/README.md,
// "Offline and updates"). Registered by hand, not through the plugin's helper, because that helper
// reloads the open page when an update takes over; H-43 forbids that. The page itself is network
// first, so the newest version shows the next time the app is opened. The app asks for a new
// version each time it comes back to the front.
export function registerServiceWorker(onControllerChange: () => void): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const base = import.meta.env.BASE_URL
  navigator.serviceWorker.addEventListener('controllerchange', onControllerChange)
  navigator.serviceWorker
    .register(`${base}sw.js`, { scope: base })
    .then((registration) => {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => undefined)
      })
    })
    .catch(() => undefined) // without a worker the app still runs online; About says "Not yet"
}
