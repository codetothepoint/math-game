# Platform: Web (PWA)

The first build target (ADR 0006). Everything web-specific lives here and in `web/`; the game, map, stall and harness specs do not depend on it.

## Stack
- TypeScript (strict), built with Vite, no UI framework: the harness is a handful of DOM screens (`specs/harness.md`). A stall may add a canvas or SVG for its scene.
- `vite-plugin-pwa` generates the web app manifest and builds the hand-written service worker (`web/sw/sw.ts`, Workbox modules) with the precache list injected.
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
- Hash addresses, because GitHub Pages has no rewrite to `index.html` for unknown paths: `#/` Home, `#/worlds`, `#/worlds/4`, `#/worlds/4/towns/hearthbake`, `#/worlds/4/towns/hearthbake/stalls/bakery`, `#/built`, `#/about`.
- The browser's history is the back stack (H-12): each screen change is one history entry, so Android's back gesture walks back. Each entry records its depth in `history.state`; Menu and the Home crumb go back to depth 0 (and turn that entry into Home if the app was opened on a deep link) instead of pushing a new entry, so Back from Home leaves the app. If the browser has dropped the first entries (it keeps a limited number), the step back lands nowhere; after 6 seconds Menu turns the current entry into Home instead.

## Hosting and origin
- GitHub Pages, from this repository, at the base path `/math-game/`. Every URL in the app is relative to it.
- The origin `codetothepoint.github.io` is shared with the owner's other Pages projects (Jesse James Adventures, Nutri-Lab). Therefore:
  - The service worker's scope is `/math-game/` only.
  - Every cache, storage key and IndexedDB database the app creates is named with the prefix **`mg-`**. Today that is the precache, one sessionStorage flag, `mg-heading-home`, which Menu sets while it steps back through history and clears on arrival (H-10), and three localStorage keys: `mg-stall-w04-bakery` (the Bakery's state, `specs/stalls/w04-bakery.md` BK-90, JSON with a `v` field) `mg-stall-w04-bakery-backup` (an unreadable Bakery state kept aside, BK-91) and `mg-sound` (the sound control, BK-102).
  - The app never touches another project's storage.

## Stalls
- A stall lives in `src/stalls/<id>/` and is one registry entry. Its pure logic (rounds, results, levels, meter, copy) has no DOM and is unit-tested on its own, so it can be ported line for line.
- The scene is one `<canvas>` sized to the window in device pixels, drawn as `specs/design/canvas.md` §4 says (CV-13: the visible part of the plate enlarged by whole numbers with nearest neighbour, then smoothly reduced). The tray, controls, captions and anything read aloud are DOM elements over it, placed in CSS pixels (= dp).
- Art is copied from `specs/design/…/art/` into `src/stalls/<id>/art/` and imported, so it is hashed and precached like any asset (only PNG and SVG ship).
- Sound is synthesised with Web Audio until recorded sound exists; speech uses the browser's `speechSynthesis` where present. (Bakery build v1. Build v2, a proposal, drops speech and captions for printed speech bubbles and replaces the tray with the equation board: `specs/stalls/w04-bakery.md` §8, §10; `specs/equation-building.md`.) Both start only after the first tap (browsers require it) and are skipped silently where missing.
- Reduce motion: `prefers-reduced-motion: reduce`.
- The content security policy allows only the app's own files: styles are set through element `style` properties in code, never `style` attributes in markup.

## Install (H-40)
The manifest has `id`, `start_url` and `scope` all `/math-game/`, `display: standalone`, no orientation lock (the harness works both ways; a stall may lock landscape later), a theme and background color, and icons at 192 and 512 pixels plus a 512 maskable icon. Chrome on Android offers **Install app** once the page has a manifest like that and a service worker with a fetch handler, served over HTTPS.

## Offline and updates (H-41 to H-43)
Lesson from Jesse James Adventures: a cache-first page made an installed copy come up black after an update. So:
- The page (every navigation) is **network first**: fetched with `cache: no-cache`, because GitHub Pages sends `max-age=600` and the browser would otherwise reuse a 10-minute-old page. With no network, no answer within 4 seconds, or a server error (5xx), the page is the worker's own precached `index.html`, so an offline start always loads scripts from the same precache. The navigation route is registered before the precache's route, and the precache's directory index is off, so the precache never answers a navigation. (Workbox's built-in strategies drop fetch options for navigations, so the route is hand-written in `web/sw/sw.ts`.)
- The worker keeps one cache, the precache, named `mg-harness-precache-…`.
- Scripts, styles and icons are precached; their file names carry a content hash, so a new page never loads an old script.
- A new service worker takes over as soon as it has installed (`skipWaiting`, `clientsClaim`), and old caches are removed. Nothing reloads an open page and nothing announces an update. The app registers the worker itself (`src/platform/service-worker.ts`), not through `vite-plugin-pwa`'s helper, because that helper reloads the page when an update takes over.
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
