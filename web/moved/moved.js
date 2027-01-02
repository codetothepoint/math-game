// The page at the game's old address (specs/platform/web/README.md "The old address"). It puts its
// worker in place, so that an installed copy still says where the game went once nothing is
// served here any more, and then, in a browser's tab, goes on to the new address by itself. An
// installed copy stays and shows the page, because the new icon has to be added by hand.
// The developer build's old address (dev/) has a copy of this page and its worker, and leads to that build's new one.
const NEW = location.pathname.startsWith('/math-game/dev/')
  ? '/countless-worlds/dev/'
  : '/countless-worlds/'
const go = document.getElementById('go')
go.href = NEW + location.hash
for (const address of document.getElementsByClassName('address'))
  address.textContent = `codetothepoint.github.io${NEW}`
// There each icon keeps its own saved game, and an icon is added another way. An iPad calls itself a Mac.
if (
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)
)
  document.documentElement.classList.add('on-apple')

const settled = (async () => {
  if (!('serviceWorker' in navigator)) return
  const registration = await navigator.serviceWorker.register('./sw.js', { scope: './' })
  // Where the old game's worker is there already, registering again fetches nothing: ask for it.
  // Once nothing is served here there is nothing to fetch either, and this worker is in place.
  await registration.update().catch(() => undefined)
  const coming = registration.installing ?? registration.waiting
  if (coming)
    await new Promise((done) => {
      const look = () => {
        if (coming.state === 'installed') coming.postMessage('take over')
        if (coming.state === 'activated' || coming.state === 'redundant') done()
      }
      coming.addEventListener('statechange', look)
      look()
    })
  registration.active?.postMessage('seen')
})().catch(() => undefined)

if (!matchMedia('(display-mode: standalone)').matches) {
  const atMost = new Promise((done) => setTimeout(done, 3000))
  Promise.race([settled, atMost]).then(() => location.replace(go.href))
}
