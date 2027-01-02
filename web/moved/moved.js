// The page at the game's old address (specs/platform/web/README.md "The old address"). It puts its
// worker in place, so that an installed copy still says where the game went once nothing is
// served here any more, and then, in a browser's tab, goes on to the new address by itself. An
// installed copy stays and shows the page, because the new icon has to be added by hand.
const go = document.getElementById('go')
go.href += location.hash

// The worker waits while an old copy of the game is still open, so that one can be played on; this
// page tells it to go ahead.
const settled = (async () => {
  if (!('serviceWorker' in navigator)) return
  const registration = await navigator.serviceWorker.register('./sw.js', { scope: './' })
  // Where the old game's worker is there already, registering again fetches nothing: ask for it.
  await registration.update()
  const coming = registration.installing ?? registration.waiting
  if (!coming) return
  await new Promise((done) => {
    const look = () => {
      if (coming.state === 'installed') coming.postMessage('take over')
      if (coming.state === 'activated' || coming.state === 'redundant') done()
    }
    coming.addEventListener('statechange', look)
    look()
  })
})().catch(() => undefined)

if (!matchMedia('(display-mode: standalone)').matches) {
  const atMost = new Promise((done) => setTimeout(done, 3000))
  Promise.race([settled, atMost]).then(() => location.replace(go.href))
}
