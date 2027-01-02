# Platform: Web (PWA)

The first build target (ADR 0006). Everything web-specific lives here and in `web/`; the game, map, stall and harness specs do not depend on it.

## Stack
- TypeScript (strict), built with Vite, no UI framework: the harness is a handful of DOM screens (`specs/harness.md`), and the game, each of its places and each stall draw in a shadow root of their own, so that no one's styles reach another's. The drawing code (`.js` in `src/drawing/`, `src/places/` and a stall's `view/`) is plain JavaScript behind a typed `.d.ts`; the rules, the saved game and everything that joins the places are TypeScript.
- The 3D places (`specs/art-direction.md` AD-10: star chart, world map, town) are drawn with **three.js**, the one runtime library, pinned like the rest. It and each place are separate chunks, loaded when first needed (GF-26), so the intro and the start menu don't wait for a town. Where the browser has no WebGL, or loses it, the game says so in words with Try again.
- `vite-plugin-pwa` generates the web app manifest and builds the hand-written service worker (`web/sw/sw.ts`, Workbox modules) with the precache list injected.
- Unit tests: Vitest with happy-dom. Browser tests: Playwright against the production build, on a phone-sized Chromium in portrait and in landscape.
- Node 22.18 or newer. Exact dependency versions are pinned in `web/package.json` and `web/package-lock.json`.

## Layout
```
web/
  index.html            the page; holds the "could not start" message (H-42)
  src/
    main.ts             starts the app: registry check, saved game, routing, history, service worker
    app.ts              name, base path, storage prefix, shipped file types (one place)
    build-info.ts       version, commit, build time (filled in at build time)
    data/worlds.ts      typed access to specs/worlds/generated/worlds.json
    router.ts           addresses <-> screens (H-13, H-14)
    nav.ts              the harness's back stack: Menu returns to the first entry (H-10, H-12)
    shell.ts            the harness's Menu control, path and heading, or a stall's game
    game/               the game round its places: game.ts (what opens what), intro.ts, bar.ts (chevron,
                        menu button, panel), worlds.ts (the built worlds: their maps and towns), save.ts (the saved
                        game), trail.ts (the back gesture),
                        stall-frame.ts (a stall played from the harness), game.css
    places/             star-chart/ (it draws the start menu too), world-map/ (what every world's map does),
                        town/ (what every town does), river-valley/ (World 4's map) with its towns hearthbake/,
                        port-ledger/, cogsworth/ and fairgrounds/, world-09/ (World 9's map, look and people) with its town growth/; town.ts says which towns can be gone into and what a town is
                        to the game round it
                        town/curves.js has the curves for roads and paths (specs/towns-and-stalls.md TS-56)
                        town/games.js sets out a town's own games, each a file in the town's games/ folder
    town-games/         one folder for each town game, its rules apart from its drawing, and registry.ts
                        (specs/town-games.md TG-61, TG-62). What they share: stage.ts (how each fits the window),
                         signs.ts, draw.ts, and scene.ts, harbor.ts, wheel.ts and hollow.ts (what is behind them, TG-28)
    drawing/            what the places share: outlines and shapes, AST-3R, its ship, scope.js (a shadow
                        root and everything started in it, stopped together)
    sound/              the one player, its settings, the table of effects, the MP3s, CREDITS.md
    fonts/              Fredoka and Kalam; their licences and three.js's are in public/licences/
    screens/screens.ts  the screens of specs/harness.md §1 (types.ts: their shape)
    stalls/registry.ts  the stall registry (H-20 to H-22)
    stalls/types.ts     what passes between a stall and the game (GF-28)
    tools/              the notepad and the calculator over the stall that is open (specs/towns-and-stalls.md TS-59):
                        set.ts (which a world has), open.ts (how a stall is opened, with them over it), tools.ts (their
                        buttons, and what is open), place.ts (where all of it is in a window), and what is in them: sums.ts
                        and calculator.ts, pad.ts and notepad.ts, kept.ts (as the saved game has it)
    stalls/shared/      what stalls share: the climb and the fall, days, random draws, builder controls, the lesson's
                        panel, the counter wheels and the docket (specs/counter-wheels.md), canvas drawing (pen.js), the
                        notepad's colors in Tessera (tool-skin.ts), and for a stall that draws on canvas its page (page.js), bench (bench.js, desk.js) and lesson sheet
    stalls/bakery/      the Bakery (specs/stalls/w04-bakery.md): logic/, view/, builder.ts, open.ts
    stalls/warehouse-floor/  Warehouse Floor (specs/stalls/w04-warehouse-floor.md), the same shape
    stalls/shop/        the frame round every stall since (specs/stalls/w04-octus-shops.md); each has its own folder beside it.
                        board.ts: numbers on chips. goal.ts: the goal's card, and a goal in dashes that turns gold
                        (TS-58). story.ts: the page of "For real?" (TS-57): a shop gives its words and pictures
                        (`Kind.story`), and has the button. world-09.ts: World 9's colors, buttons and lessons
    stalls/loading-dock/  Loading Dock (specs/stalls/w04-loading-dock.md), the same shape
    platform/           service worker registration, running state
    style.css
  sw/sw.ts              the service worker (offline and updates, below)
  art/icon.svg          the app icon; scripts/icons.mjs draws public/icons/ from it
  tests/unit/           Vitest
  tests/e2e/            Playwright, plus serve.mjs: a Pages-like server that can switch builds
  scripts/check-dist.mjs  checks a build before it is published; check-published.mjs: that nothing of the source goes with it
  scripts/full-check.mjs  the full check ("Checks")
  published/            the README and license of the public repository ("Deploy")
  moved/                the page at the game's old address ("The old address")
```
`web/` reads `specs/worlds/generated/worlds.json` at build time (one source, no copy). Nothing else outside `web/` is imported.

## Addresses (H-13)
- Hash addresses, because GitHub Pages has no rewrite to `index.html` for unknown paths: `#/` the game (GF-01), `#/build` the harness's Home, `#/worlds`, `#/worlds/4`, `#/worlds/4/towns/hearthbake`, `#/worlds/4/towns/hearthbake/stalls/bakery`, `#/worlds/4/towns/hearthbake/stalls/bakery/play` (the stall's game, opened from the harness, H-24), `#/built`, `#/about`.
- The places inside the game (star chart, world map, town, town game, stall) have no addresses of their own: the saved game says where the player is. Each place in from the start menu is one history entry at the same address, and so is anything open over a place (the menu, New's question, a card, a lesson, a stall's tool), each its own where one lies over another, so a back gesture is a real step the browser gives: the game closes what is open or goes one place out (GF-22, GF-21), and brings the history in line whenever the player moves another way. From the start menu with nothing open there is nothing left to step back through, and back leaves the app. A move further in adds its entries as it starts (a stall's, once its door has closed behind AST-3R), and a step back during any move puts back at once what it used up, so no step back finds the app's edge in the middle of one. That step waits for the move to end, except while AST-3R goes aboard a town's ride, which is that step already (TS-55). A stall opened from the harness has such entries too while its menu, a tool or a lesson is open, so back closes that before it goes to the Stall screen (H-24). A browser may skip entries that were added without a touch in between, so several back gestures in a row are tried early on the owner's phone; if they leave the app, that limit is written here with what was done about it.
- Those entries also say that a saved game was being played. When the phone has put the page away and brings it back, the game goes straight to where the player was, with no intro and no start menu (GF-02).
- In the harness, the browser's history is the back stack (H-12): each screen change is one history entry, so Android's back gesture walks back. Each entry records its depth in `history.state`, counted from the entry the harness was opened on, which is depth 0; Menu and the Home crumb go back to depth 0 (and turn that entry into Home if the harness was opened on a deep link) instead of pushing a new entry. Back from there goes to the start menu where the harness was opened from it, and leaves the app where it wasn't (H-12). If the browser has dropped the first entries (it keeps a limited number), the step back lands nowhere; after 6 seconds Menu turns the current entry into Home instead.

## Hosting and origin
- GitHub Pages, from a public repository of its own, `codetothepoint/math-game-app`, at the base path `/math-game-app/`. Every URL in the app is relative to it. That repository holds the built game and nothing else; this one is the source, and is to be private (ADR 0006). Until January 2027 the game was at `/math-game/`, from this repository ("The old address" below).
- The origin `codetothepoint.github.io` is shared with the owner's other Pages projects (Jesse James Adventures, Nutri-Lab). Therefore:
  - The service worker's scope is `/math-game-app/` only. Scopes are compared up to the closing slash, so it never answers for `/math-game/`, nor that one's worker for this.
  - Every cache, storage key and IndexedDB database the app creates is named with the prefix **`mg-`**. They are:
    - the precache, whose name ends with the worker's own address, and `mg-music`, the cache of tunes (below). Another address of the game on this origin (the old one, or a build kept in a folder under this one) has files in the same kinds of cache, so each drops only what is its own: a worker the precaches whose name ends with its very address, the player the tunes under it;
    - the sessionStorage flag `mg-heading-home`, which the harness's Menu control sets while it steps back through history and clears on arrival (H-10);
    - the localStorage key `mg-game`, the saved game (GF-09): JSON with a `v` field, holding every stall's state under its stall id. `where` says which town the player is in, or Octus Valley if it says none; `stand` is where AST-3R stands in Octus Valley, and `stands` where it does in the other towns, by town id, so a build from before there were others still reads it. And `mg-game-backup`, an unreadable one kept aside (GF-12). A stall's state that can't be read is kept inside `mg-game`, beside that stall's new state (BK-91);
    - the localStorage key `mg-sound`, the sound settings (TS-40): JSON with a `v` field, holding the tune, whether music is on and its volume, and whether effects are on and their volume. v1 wrote a plain on or off here; off is read as both off;
    - the localStorage key `mg-towns`, the town games' state (TG-31): JSON with a `v` field, holding each game's state under its town id and its own id, and beside them (`aside`) any state its game couldn't read; and `mg-towns-backup`, an unreadable one kept aside;
    - from v1, read once and left alone (GF-13): `mg-stall-w04-bakery` and `mg-stall-w04-bakery-backup`.
  - The app never touches another project's storage.

## Stalls
- A stall lives in `src/stalls/<id>/` and is one registry entry. Its pure logic (rounds, results, levels, meter, copy) has no DOM and is unit-tested on its own, so it can be ported line for line.
- The Bakery draws its scene in code, as SVG, with no image files, and the equation board and the piles are part of the same drawing (`specs/stalls/w04-bakery.md` BK-03, BK-76). Over it lie transparent buttons, in CSS pixels (= dp), one for each thing that can be tapped, so a keyboard and a screen reader have all of it.
- Warehouse Floor and Loading Dock draw on three canvases, one over the other: the room (drawn once for each window and round), the work (drawn again at each of the player's moves) and what moves (drawn again each frame while anything does). Each one's `view/paint.js` takes any canvas context, so a picture of any moment can be made without a browser. They have the same transparent buttons over them.
- Sound: one player for the whole app plays recorded effects (one MP3 holding every clip, with a table of where each starts) and the chosen tune (one MP3 each, looped without a gap), through Web Audio. Browsers allow no sound before the first touch, so it starts there (TS-39). A sound that can't be loaded is skipped silently and tried again later; nothing waits for sound. Every recording and instrument sample that ships is public domain or CC0, and `src/sound/CREDITS.md` says where each came from.
- Fonts used by the game (Fredoka, and Kalam for the board's writing; both under the Open Font License) are shipped with the app, not fetched from a font service. Only their Latin letters are in the files. `SHIPPED_EXTENSIONS` in `src/app.ts` lists every kind of file a build may hold.
- Reduce motion: `prefers-reduced-motion: reduce`.
- A 3D place that draws fewer pictures than it should is stepped in small pieces to catch up, so AST-3R never walks in slow motion, and it draws a little softer until it keeps up.
- The content security policy allows only the app's own files: styles are set through element `style` properties in code, never `style` attributes in markup, and a shadow root's styles through a constructed stylesheet.

## Install (H-40)
The manifest has `id`, `start_url` and `scope` all `/math-game-app/`, `display: standalone`, no orientation lock (GF-30), a theme and background color, and icons at 192 and 512 pixels plus a 512 maskable icon. Its name is the game's working title (GF-03) and its icons are GF-01's; `id` stays what it was before the game had them, so an installed copy stays the same app, though the phone may keep showing the old name and icon until it is installed again. A copy installed from the old address is another app to the phone, and its icon has to be added again. Chrome on Android offers **Install app** once the page has a manifest like that and a service worker with a fetch handler, served over HTTPS.

## Offline and updates (H-41 to H-43)
Lesson from Jesse James Adventures: a cache-first page made an installed copy come up black after an update. So:
- The page (every navigation) is **network first**: fetched with `cache: no-cache`, because GitHub Pages sends `max-age=600` and the browser would otherwise reuse a 10-minute-old page. With no network, no answer within 4 seconds, or a server error (5xx), the page is the worker's own precached `index.html`, so an offline start always loads scripts from the same precache. The navigation route is registered before the precache's route, and the precache's directory index is off, so the precache never answers a navigation. (Workbox's built-in strategies drop fetch options for navigations, so the route is hand-written in `web/sw/sw.ts`.)
- There are two caches: the worker's precache, named `mg-harness-precache-…`, and `mg-music`, which the sound player in the page fills and reads itself, so the worker knows nothing of tunes.
- Tunes are large (about 1.5 MB each), so they are not in the precache. The one in use is fetched first and kept in `mg-music`, and the others are fetched into it afterwards when the app is idle, so that all five work offline later. Offline, a tune that was never fetched stays silent and nothing else changes. Everything else the game needs, the effects included, is precached. The largest of those, the town games' sounds, is a little over 2 MB, which is more than the plugin allows by itself, so its limit is set to 3 MB.
- Scripts, styles, fonts, effects and icons are precached; their file names carry a content hash, so a new page never loads an old script.
- A new service worker takes over as soon as it has installed (`skipWaiting`, `clientsClaim`), and old precaches are removed. The player removes a tune from `mg-music` once its file name is no longer used. Nothing reloads an open page and nothing announces an update. The app registers the worker itself (`src/platform/service-worker.ts`), not through `vite-plugin-pwa`'s helper, because that helper reloads the page when an update takes over.
- The app asks for a new version each time it comes back to the front.
- `index.html` contains a plain message, "AST-3R did not start. Close it and open it again.", that the app removes once it has started. It stays hidden (not just transparent) for 8 seconds, so a slow first load does not show it, and a failed start is never a blank screen.
- A content security policy meta tag allows only the app's own files.

## Checks
Once this repository is private, GitHub's free plan gives it about 12 US dollars' worth of runner time a month (2,000 minutes of the ordinary computer, 6,000 of the smallest) and then stops every run until the next month, publishing included. The whole set of tests takes two to four hours of it. So it is split:

- **Quick checks, on GitHub** (`.github/workflows/web.yml`), on every pull request that isn't a draft and every push to `main`, on the smallest computer: the spec validators (`tools/curriculum.py --check` plus a check that `generated/curriculum.json` is current, `tools/recipes.py`, `tools/test_mastery.py`, `tools/worlds.py --check`, `tools/test_worlds.py`), then in `web/`: install, lint, format check, type-check, build, `scripts/check-dist.mjs` and `scripts/check-published.mjs`. Keep a pull request a draft while pushing to it often.
- **The full check, on the computer of whoever made the change**: `npm run full-check`, before every merge, on the commit to be merged with `main` merged in. It runs what the quick checks run, all the unit tests, and the browser tests for a phone held upright and for one held sideways, side by side, and prints a record (the commit, and what passed) that goes into the pull request's **Full check** section. A pull request without a record of its last commit that says "passed" does not merge. If `main` has moved since in `web/` or `specs/`, merge it in and run it again. Where Playwright can't download its browser, `MG_CHROMIUM` names another: `npm install @sparticuz/chromium` in a folder outside the repository gives one, whose place `await chromium.executablePath()` tells.
- **The full check on GitHub** (`.github/workflows/full.yml`), by hand or on the first of each month, to see that nothing holds only on the sessions' computers. It takes up to an eighth of what a month gives, so it isn't for single changes.
- `ci.yml` tests the Kotlin `core`, only when it or a spec it reads has changed; the web app does not use `core`.

Where a spec says "CI green", it means the quick checks on GitHub and a passed record of the full check.

## Deploy
On a push to `main`, once the quick checks have passed, `web.yml` publishes the very build they checked. The `publish` job takes that build, makes one commit of it with no history, and puts it in place of what `codetothepoint/math-game-app` held, so that repository doesn't grow with every build. An older one is out of sight but not gone: GitHub keeps it for a while, for whoever has its number. So if something that should have stayed private is ever published, publishing again is not enough, and the public repository has to be deleted and made anew. GitHub Pages serves its `main` branch from the root. Only the newest commit of `main` is published, so running an old run again changes nothing. To go back to an earlier version, undo the change here and let it publish.

- **The key** (`APP_DEPLOY_TOKEN`, a secret of this repository) can change the contents of that one repository and nothing else. The owner makes it and stores it himself (`docs/publishing.md`). Only the `publish` job's last step is given it, and that job checks out and runs nothing from this repository. That is a habit, not a wall: a workflow on any branch pushed here could use it, so a change to a workflow is looked at for that before it is pushed. If the secret is missing or refused, the step fails and says which.
- **What goes there** is the build, and beside it `web/published/`: a README of one line and the license. Other people's licenses are in the build (`licences/`).
- **What never goes there**: source maps, comments, paths of source files, sections of the specs, anything that names this repository. `scripts/check-published.mjs` refuses a folder that holds any of it. The minifier drops the code's comments but not those inside a shader, so a shader has none; what there is to say about it stands above it.

## The old address
`/math-game/` was served from this repository. Its last version is a page (`web/moved/`, published by `moved.yml`) that says the game has moved, sends a browser's tab on to the new address, and tells an installed copy how to add the new icon. Its worker answers from its own copy, so an installed copy that has opened it once goes on saying so after the repository is private and nothing is served there; one that hasn't shows GitHub's "not found" page then. Until the page has been seen, a copy opened offline is still the old game. The saved games are the browser's for this origin, not the address's, so in Chrome they are at the new address without being moved, and the old one never touches them. (On an iPhone or iPad each icon keeps its own, so a game saved under the old icon would stay there. Nobody is known to play on one.) The page is published only once the new address answers, and it and its workflow are removed once this repository is private.

## Commands (in `web/`)
```
npm ci            install exactly the locked versions
npm run dev       local dev server
npm run check     lint, format check, type-check, unit tests, build, check-dist, published
npm run published what goes to the public repository, put together in dist-published and checked
npm run full-check  the full check, with a record for the pull request
npm run e2e       build (twice: dist and dist-next), then the browser tests
```

## Phone check
`docs/phone-check.md` lists what the owner checks on his phone after a change that affects the harness.
