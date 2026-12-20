# Platform: Web (PWA)

The first build target (ADR 0006). Everything web-specific lives here and in `web/`; the game, map, stall and harness specs do not depend on it.

## Stack
- TypeScript (strict), built with Vite, no UI framework: the harness is a handful of DOM screens (`specs/harness.md`). A stall may add a canvas or SVG for its scene.
- `vite-plugin-pwa` generates the web app manifest and the service worker (Workbox).
- Unit tests: Vitest with happy-dom. Browser tests: Playwright against the production build, on a phone-sized Chromium in portrait and in landscape.
- Node 22.18 or newer. Exact dependency versions are pinned in `web/package.json` and `web/package-lock.json`.

## Layout
```
web/
  index.html            the page; holds the "could not start" message (H-42)
  src/
    main.ts             starts the app: router, screens, service worker
    app.ts              name, base path, storage prefix, shipped file types (one place)
    build-info.ts       version, commit, build time (filled in at build time)
    data/worlds.ts      typed access to specs/worlds/generated/worlds.json
    router.ts           addresses <-> screens (H-13, H-14)
    screens/            one file per screen in specs/harness.md §1
    stalls/registry.ts  the stall registry (H-20 to H-22); empty in v1
    platform/           service worker registration, install state
    style.css
  public/icons/         app icons (made by tools/web-icons.py)
  tests/unit/           Vitest
  tests/e2e/            Playwright
  scripts/check-dist.mjs  checks a build before it is published
```
`web/` reads `specs/worlds/generated/worlds.json` at build time (one source, no copy). Nothing else outside `web/` is imported.

## Addresses (H-13)
- Hash addresses, because GitHub Pages has no rewrite to `index.html` for unknown paths: `#/` Home, `#/worlds`, `#/worlds/4`, `#/worlds/4/towns/hearthbake`, `#/worlds/4/towns/hearthbake/stalls/bakery`, `#/built`, `#/about`.
- The browser's history is the back stack (H-12): each screen change is one history entry, so Android's back gesture walks back.

## Hosting and origin
- GitHub Pages, from this repository, at the base path `/math-game/`. Every URL in the app is relative to it.
- The origin `codetothepoint.github.io` is shared with the owner's other Pages projects (Jesse James Adventures, Nutri-Lab). Therefore:
  - The service worker's scope is `/math-game/` only.
  - Every cache, storage key and IndexedDB database the app creates is named with the prefix **`mg-`**.
  - The app never touches another project's storage.

## Install (H-40)
The manifest has `id`, `start_url` and `scope` all `/math-game/`, `display: standalone`, no orientation lock (the harness works both ways; a stall may lock landscape later), a theme and background color, and icons at 192 and 512 pixels plus a 512 maskable icon. Chrome on Android offers **Install app** once the page has a manifest like that and a service worker with a fetch handler, served over HTTPS.

## Offline and updates (H-41 to H-43)
Lesson from Jesse James Adventures: a cache-first page made an installed copy come up black after an update. So:
- The page (navigation requests) is **network first** with a 4-second timeout, falling back to the precached `index.html` offline.
- Scripts, styles and icons are precached; their file names carry a content hash, so a new page never loads an old script.
- A new service worker takes over as soon as it has installed (`skipWaiting`, `clientsClaim`), and old caches are removed. Nothing reloads an open page and nothing announces an update.
- The app asks for a new version each time it comes back to the front.
- `index.html` contains a plain message, "Math Game did not start. Close it and open it again.", that the app hides once it has started, so a failed start is never a blank screen.
- A content security policy meta tag allows only the app's own files.

## Deploy
`.github/workflows/web.yml`: on every pull request and every push, it runs `python3 tools/worlds.py --check`, then in `web/`: install, lint, format check, type-check, unit tests, build, `scripts/check-dist.mjs`, browser tests. On a push to `main`, the tested build is published to GitHub Pages. Until Pages is switched on for the repository (Settings › Pages › Source: **GitHub Actions**), the publish step is skipped and the run still passes.

## Commands (in `web/`)
```
npm ci            install exactly the locked versions
npm run dev       local dev server
npm run check     lint, format check, type-check, unit tests, build, check-dist
npm run e2e       build, then the browser tests
```

## Phone check
`docs/phone-check.md` lists what the owner checks on his phone after a change that affects the harness.
