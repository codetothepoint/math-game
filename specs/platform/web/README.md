# Platform: Web (PWA)

The first build target (ADR 0006). Everything web-specific lives here and in `web/`; the game, map, stall and harness specs do not depend on it.

## Stack
- TypeScript (strict), built with Vite, no UI framework: the harness is a handful of DOM screens (`specs/harness.md`). A stall may add a canvas or SVG for its scene.
- The 3D places (`specs/art-direction.md` AD-10: star chart, world map, town) are drawn with **three.js**, the one runtime library, pinned like the rest. It and each place are separate chunks, loaded when first needed (GF-26), so the intro and the start menu don't wait for a town. Where the browser has no WebGL, or loses it, the game says so in words with Try again.
- `vite-plugin-pwa` generates the web app manifest and builds the hand-written service worker (`web/sw/sw.ts`, Workbox modules) with the precache list injected.
- Until W2 is built (`specs/build-plan.md`), the live app has no three.js, start menu, saved game, recorded sound or `mg-music`, and `#/` is the harness's Home: `specs/harness.md` §8.
- Unit tests: Vitest with happy-dom. Browser tests: Playwright against the production build, on a phone-sized Chromium in portrait and in landscape.
- Node 22.18 or newer. Exact dependency versions are pinned in `web/package.json` and `web/package-lock.json`.

## Layout
```
web/
  index.html            the page; holds the "could not start" message (H-42)
  src/
    main.ts             starts the app: registry check, routing, history, service worker
    app.ts              name, base path, storage prefix, shipped file types (one place)
    build-info.ts       version, commit, build time (filled in at build time)
    data/worlds.ts      typed access to specs/worlds/generated/worlds.json
    router.ts           addresses <-> screens (H-13, H-14)
    nav.ts              the back stack: Menu returns to the first entry (H-10, H-12)
    shell.ts            Menu control, path, heading, a stall's game stage
    screens/screens.ts  the screens of specs/harness.md §1 (types.ts: their shape)
    stalls/registry.ts  the stall registry (H-20 to H-22)
    stalls/bakery/      the Bakery (specs/stalls/w04-bakery.md): logic, scene, tray, sound, art/
    platform/           service worker registration, running state
    style.css
  sw/sw.ts              the service worker (offline and updates, below)
  public/icons/         app icons (made by tools/web-icons.py)
  tests/unit/           Vitest
  tests/e2e/            Playwright, plus serve.mjs: a Pages-like server that can switch builds
  scripts/check-dist.mjs  checks a build before it is published
```
`web/` reads `specs/worlds/generated/worlds.json` at build time (one source, no copy). Nothing else outside `web/` is imported.

## Addresses (H-13)
- Hash addresses, because GitHub Pages has no rewrite to `index.html` for unknown paths: `#/` the game (GF-01), `#/build` the harness's Home, `#/worlds`, `#/worlds/4`, `#/worlds/4/towns/hearthbake`, `#/worlds/4/towns/hearthbake/stalls/bakery`, `#/worlds/4/towns/hearthbake/stalls/bakery/play` (the stall's game, opened from the harness, H-24), `#/built`, `#/about`.
- The places inside the game (star chart, world map, town, stall) have no addresses of their own: the saved game says where the player is. While the player is anywhere past the start menu, or has something open on it (the menu, New's question), the game keeps one extra history entry; the back gesture uses it up, the game closes what is open or goes one place out (GF-22, GF-21), and adds the entry again if it is still needed. So back leaves the app only from the start menu with nothing open. A stall opened from the harness keeps the same extra entry while its menu or a lesson is open, so back closes that before it goes to the Stall screen (H-24). A browser may skip entries that were added without a touch in between, so two back gestures in a row are tried early on the owner's phone; if they leave the app, the entry is added at the player's next touch instead, and that limit is written here.
- In the harness, the browser's history is the back stack (H-12): each screen change is one history entry, so Android's back gesture walks back. Each entry records its depth in `history.state`, counted from the entry the harness was opened on, which is depth 0; Menu and the Home crumb go back to depth 0 (and turn that entry into Home if the harness was opened on a deep link) instead of pushing a new entry. Back from there goes to the start menu where the harness was opened from it, and leaves the app where it wasn't (H-12). If the browser has dropped the first entries (it keeps a limited number), the step back lands nowhere; after 6 seconds Menu turns the current entry into Home instead.

## Hosting and origin
- GitHub Pages, from this repository, at the base path `/math-game/`. Every URL in the app is relative to it.
- The origin `codetothepoint.github.io` is shared with the owner's other Pages projects (Jesse James Adventures, Nutri-Lab). Therefore:
  - The service worker's scope is `/math-game/` only.
  - Every cache, storage key and IndexedDB database the app creates is named with the prefix **`mg-`**. They are:
    - the precache, and `mg-music`, the cache of tunes (below);
    - the sessionStorage flag `mg-heading-home`, which the harness's Menu control sets while it steps back through history and clears on arrival (H-10);
    - the localStorage key `mg-game`, the saved game (GF-09): JSON with a `v` field, holding every stall's state under its stall id; and `mg-game-backup`, an unreadable one kept aside (GF-12). A stall's state that can't be read is kept inside `mg-game`, beside that stall's new state (BK-91);
    - the localStorage key `mg-sound`, the sound settings (TS-40): JSON with a `v` field, holding the tune, whether music is on and its volume, and whether effects are on and their volume. v1 wrote a plain on or off here; off is read as both off;
    - from v1, read once and left alone (GF-13): `mg-stall-w04-bakery` and `mg-stall-w04-bakery-backup`.
  - The app never touches another project's storage.

## Stalls
- A stall lives in `src/stalls/<id>/` and is one registry entry. Its pure logic (rounds, results, levels, meter, copy) has no DOM and is unit-tested on its own, so it can be ported line for line.
- The scene is one `<canvas>` sized to the window in device pixels, drawn as `specs/design/canvas.md` §4 says (CV-13: the visible part of the plate enlarged by whole numbers with nearest neighbour, then smoothly reduced). The tray, controls, captions and anything read aloud are DOM elements over it, placed in CSS pixels (= dp).
- Art is copied from `specs/design/…/art/` into `src/stalls/<id>/art/` and imported, so it is hashed and precached like any asset (v1: only PNG and SVG ship; W2 adds MP3 and the font files to `SHIPPED_EXTENSIONS`).
- The three points above about the canvas, the tray and the art describe the Bakery's build v1. Build v2 draws its scene in code, as SVG, with no image files, and puts the equation board in the tray's place (`specs/stalls/w04-bakery.md` BK-03, BK-76); its speech is gone (BK-101).
- Sound: v1 synthesises its effects with Web Audio and speaks through the browser's `speechSynthesis`. From W2, one player for the whole app plays recorded effects (one MP3 holding every clip, with a table of where each starts) and the chosen tune (one MP3 each, looped without a gap), through Web Audio. Browsers allow no sound before the first touch, so it starts there (TS-39). A sound that can't be loaded is skipped silently and tried again later; nothing waits for sound. Every recording and instrument sample that ships is public domain or CC0, and the credits file beside them says where each came from.
- Fonts used by the game (Fredoka, and Kalam for the board's writing; both under the Open Font License) are shipped with the app, not fetched from a font service.
- Reduce motion: `prefers-reduced-motion: reduce`.
- The content security policy allows only the app's own files: styles are set through element `style` properties in code, never `style` attributes in markup.

## Install (H-40)
The manifest has `id`, `start_url` and `scope` all `/math-game/`, `display: standalone`, no orientation lock (GF-30), a theme and background color, and icons at 192 and 512 pixels plus a 512 maskable icon. From W2 its name is the game's working title (GF-03) and its icons are GF-01's; `id` stays the same, so an installed copy stays the same app, though the phone may keep showing the old name and icon until it is installed again. Chrome on Android offers **Install app** once the page has a manifest like that and a service worker with a fetch handler, served over HTTPS.

## Offline and updates (H-41 to H-43)
Lesson from Jesse James Adventures: a cache-first page made an installed copy come up black after an update. So:
- The page (every navigation) is **network first**: fetched with `cache: no-cache`, because GitHub Pages sends `max-age=600` and the browser would otherwise reuse a 10-minute-old page. With no network, no answer within 4 seconds, or a server error (5xx), the page is the worker's own precached `index.html`, so an offline start always loads scripts from the same precache. The navigation route is registered before the precache's route, and the precache's directory index is off, so the precache never answers a navigation. (Workbox's built-in strategies drop fetch options for navigations, so the route is hand-written in `web/sw/sw.ts`.)
- The worker keeps two caches: the precache, named `mg-harness-precache-…`, and `mg-music`.
- Tunes are large (about 1.5 MB each), so they are not in the precache. The one in use is fetched first and kept in `mg-music`, and the others are fetched into it afterwards when the app is idle, so that all five work offline later. Offline, a tune that was never fetched stays silent and nothing else changes. Everything else the game needs, the effects included, is precached.
- Scripts, styles, fonts, effects and icons are precached; their file names carry a content hash, so a new page never loads an old script.
- A new service worker takes over as soon as it has installed (`skipWaiting`, `clientsClaim`), and old precaches are removed, as is a tune in `mg-music` whose file name is no longer used. Nothing reloads an open page and nothing announces an update. The app registers the worker itself (`src/platform/service-worker.ts`), not through `vite-plugin-pwa`'s helper, because that helper reloads the page when an update takes over.
- The app asks for a new version each time it comes back to the front.
- `index.html` contains a plain message, "Math Game did not start. Close it and open it again.", that the app removes once it has started. It stays hidden (not just transparent) for 8 seconds, so a slow first load does not show it, and a failed start is never a blank screen.
- A content security policy meta tag allows only the app's own files.

## Deploy
`.github/workflows/web.yml`: on every pull request and every push, it runs the spec validators (`tools/curriculum.py --check` plus a check that `generated/curriculum.json` is current, `tools/recipes.py`, `tools/test_mastery.py`, `tools/worlds.py --check`, `tools/test_worlds.py`), then in `web/`: install, lint, format check, type-check, unit tests, build, `scripts/check-dist.mjs`, a second build for the update test, browser tests. On a push to `main`, the tested build is published to GitHub Pages. (The Kotlin `core` tests stay in `ci.yml`; the web app does not use `core`.) Until Pages is switched on for the repository (Settings › Pages › Source: **GitHub Actions**), the publish step is skipped and the run still passes.

## Commands (in `web/`)
```
npm ci            install exactly the locked versions
npm run dev       local dev server
npm run check     lint, format check, type-check, unit tests, build, check-dist
npm run e2e       build (twice: dist and dist-next), then the browser tests
```

## Phone check
`docs/phone-check.md` lists what the owner checks on his phone after a change that affects the harness.
