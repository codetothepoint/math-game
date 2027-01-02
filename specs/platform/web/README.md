# Platform: Web (PWA)

The first build target (ADR 0006). Everything web-specific lives here and in `web/`; the game, map, stall and harness specs do not depend on it.

## Stack
- TypeScript (strict), built with Vite, no UI framework: the harness, in the developer build, is a handful of DOM screens (`specs/harness.md`), and the game, each of its places and each stall draw in a shadow root of their own, so that no one's styles reach another's. The drawing code (`.js` in `src/drawing/`, `src/places/` and a stall's `view/`) is plain JavaScript behind a typed `.d.ts`; the rules, the saved game and everything that joins the places are TypeScript.
- The 3D places (`specs/art-direction.md` AD-10: star chart, world map, town) are drawn with **three.js**, the one runtime library, pinned like the rest. It and each place are separate chunks, loaded when first needed (GF-26), so the intro and the start menu don't wait for a town. Where the browser has no WebGL, or loses it, the game says so in words with Try again.
- `vite-plugin-pwa` generates the web app manifest and builds the hand-written service worker (`web/sw/sw.ts`, Workbox modules) with the precache list injected.
- Unit tests: Vitest with happy-dom. Browser tests: Playwright against both production builds, on a phone-sized Chromium in portrait and in landscape.
- Node 22.18 or newer. Exact dependency versions are pinned in `web/package.json` and `web/package-lock.json`.

## Layout
```
web/
  index.html            the page; holds the "could not start" message (H-42)
  src/
    main.ts             starts the app: the players' game, or the developer build
    players.ts          the game on the page: registry check, saved game, service worker
    developer/          the developer build's own: main.ts (the game and the harness, routing, history),
                        switches.ts (what is open), developer.ts (its tag and its switches in the menu),
                        words.ts (all it writes on the screen), builders.ts (each stall's builder controls)
    app.ts              each build's name, base path and storage prefix, and the shipped file types (one place)
    build-info.ts       version, commit, build time (filled in at build time)
    data/worlds.ts      typed access to specs/worlds/generated/worlds.json
    router.ts           addresses <-> screens (H-13, H-14)
    nav.ts              the harness's back stack: Menu returns to the first entry (H-10, H-12)
    shell.ts            the harness's Menu control, path and heading, or a stall's game
    game/               the game round its places: game.ts (what opens what), intro.ts, bar.ts (chevron,
                        menu button, panel), worlds.ts (the built worlds: their maps and towns), save.ts (the saved
                        game), trail.ts (the back gesture), open.ts (what is open in a saved game), card.ts (the card of a place or a sign),
                        stall-frame.ts (a stall played from the harness), game.css
    places/             star-chart/ (it draws the start menu too; fog.js is the galaxy and its fog), world-map/ (what every world's map does),
                        fog/ (the fog, the closed roads and a closed shop's sign, on maps and in towns: TS-53, TS-63),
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
  art/icon.svg          the app icon; scripts/icons.mjs draws public/icons/ and developer/icons/ from it
  developer/icons/      the developer build's icons, which take the place of the players' in its folder
  tests/unit/           Vitest ("Checks"); slow.json: the long ones
  tests/shop-rules.ts   what every shop keeps to, run by each shop's own test; shop-stand.ts: a shop to try them on
  tests/light-runner.ts  the light set of the unit tests
  tests/e2e/            Playwright, plus serve.mjs: a Pages-like server that can switch builds; phone.ts: what every test starts from;
                        light.spec.ts: every town and stall opens
  scripts/check-dist.mjs  checks both builds before they are published; check-published.mjs: that nothing of the source goes with it
  scripts/check.mjs     the light check and the full one ("Checks"); affected.mjs: which tests a change can affect;
                        time-tests.mjs: which are long
  published/            the README and license of the public repository ("Deploy")
  moved/                the page at the game's old address ("The old address")
```
`web/` reads `specs/worlds/generated/worlds.json` at build time (one source, no copy). Nothing else outside `web/` is imported.

## Addresses (H-13)
- In the players' build every address is the game's, whatever stands after the `#`.
- In the developer build, hash addresses, because GitHub Pages has no rewrite to `index.html` for unknown paths: `#/` the game (GF-01), `#/build` the harness's Home, `#/worlds`, `#/worlds/4`, `#/worlds/4/towns/hearthbake`, `#/worlds/4/towns/hearthbake/stalls/bakery`, `#/worlds/4/towns/hearthbake/stalls/bakery/play` (the stall's game, opened from the harness, H-24), `#/built`, `#/about`.
- The places inside the game (star chart, world map, town, town game, stall) have no addresses of their own: the saved game says where the player is. Each place in from the start menu is one history entry at the same address, and so is anything open over a place (the menu, New's question and the grades, a card, a lesson, a stall's tool, a stall that the keeper's offer led to), each its own where one lies over another, so a back gesture is a real step the browser gives: the game closes what is open or goes one place out (GF-22, GF-21), and brings the history in line whenever the player moves another way. From the start menu with nothing open there is nothing left to step back through, and back leaves the app. A move further in adds its entries as it starts (a stall's, once its door has closed behind AST-3R), and a step back during any move puts back at once what it used up, so no step back finds the app's edge in the middle of one. That step waits for the move to end, except while AST-3R goes aboard a town's ride, which is that step already (TS-55). A stall opened from the harness has such entries too while its menu, a tool or a lesson is open, so back closes that before it goes to the Stall screen (H-24). A browser may skip entries that were added without a touch in between, so several back gestures in a row are tried early on the owner's phone; if they leave the app, that limit is written here with what was done about it.
- Those entries also say that a saved game was being played. When the phone has put the page away and brings it back, the game goes straight to where the player was, with no intro and no start menu (GF-02).
- In the harness, the browser's history is the back stack (H-12): each screen change is one history entry, so Android's back gesture walks back. Each entry records its depth in `history.state`, counted from the entry the harness was opened on, which is depth 0; Menu and the Home crumb go back to depth 0 (and turn that entry into Home if the harness was opened on a deep link) instead of pushing a new entry. Back from there goes to the start menu where the harness was opened from it, and leaves the app where it wasn't (H-12). If the browser has dropped the first entries (it keeps a limited number), the step back lands nowhere; after 6 seconds Menu turns the current entry into Home instead.

## Hosting and origin
- GitHub Pages, from a public repository of its own, `codetothepoint/countless-worlds`, at the base path `/countless-worlds/`. Every URL in the app is relative to it. That repository holds the built game and nothing else; this one is the source, and is to be private (ADR 0006). Until January 2027 the game was at `/math-game/`, from this repository ("The old address" below).
- The origin `codetothepoint.github.io` is shared with the owner's other Pages projects (Jesse James Adventures, Nutri-Lab). Therefore:
  - Each build's service worker has its own base path as its scope.
  - Every cache, storage key and IndexedDB database the players' build creates is named with the prefix **`mg-`**, and the developer build's with **`mgdev-`** (`storagePrefix` in `src/app.ts`, from which each name is made). They are, in the players' build:
    - the precache, whose name ends with the worker's own address, and `mg-music`, the cache of tunes (below). The old address (below) has files in the same kinds of cache, so each address drops only its own: the worker the precaches whose name ends with its very address, the player the tunes under it;
    - in the developer build alone, the sessionStorage flag `mgdev-heading-home`, which the harness's Menu control sets while it steps back through history and clears on arrival (H-10);
    - the localStorage key `mg-game`, the saved game (GF-09): JSON with a `v` field, holding every stall's state under its stall id. `where` says which town the player is in, or Octus Valley if it says none, and on the star chart or a map which `world`, where that isn't World 4; `stand` is where AST-3R stands in Octus Valley, and `stands` where it does in the other towns, by town id, so a build from before there were others still reads it. `progress` has the `grade`, the stalls done `well`, what is `opened` for good (towns by id, worlds as `world-9`) and the `news` of these that hasn't been shown yet (TS-62, TS-64); without one the game is from before the grades, and gets what GF-09 says. And `mg-game-backup`, an unreadable one kept aside (GF-12). A stall's state that can't be read is kept inside `mg-game`, beside that stall's new state (BK-91);
    - the localStorage key `mg-sound`, the sound settings (TS-40): JSON with a `v` field, holding the tune, whether music is on and its volume, and whether effects are on and their volume. v1 wrote a plain on or off here; off is read as both off;
    - the localStorage key `mg-towns`, the town games' state (TG-31): JSON with a `v` field, holding each game's state under its town id and its own id, and beside them (`aside`) any state its game couldn't read; and `mg-towns-backup`, an unreadable one kept aside;
    - from v1, read once and left alone (GF-13): `mg-stall-w04-bakery` and `mg-stall-w04-bakery-backup`.
    - in the developer build alone: `mgdev-switches`, its switches (DB-10 to DB-12): JSON.
  - Neither build touches the other's storage, or another project's.

## The developer build
`specs/developer-build.md` says what it is, and ADR 0011 why it is a build of its own.
- `vite build` makes the players' build in `dist/`, and `vite build --mode developer` then makes the developer build in `dist/dev/`, so that one upload publishes both. Its base path is the players' with `dev/` after it, wherever that is.
- `__DEVELOPER__` is a constant that the bundler puts in, true in the developer build alone, for the page and for the service worker. Whatever is the developer build's stands behind it, and `src/developer/` is loaded only from there, so the players' build is made without it. Nothing else may ask for `src/developer/`, `src/screens/`, `src/shell.ts`, `src/nav.ts` or `src/router.ts`.
- `scripts/check-dist.mjs` looks in every text file of the players' build for the developer build's words (`src/developer/words.ts`), name, storage prefix and address, and fails if it finds one, or if one can't be found in the developer build either.
- Its page has `<meta name="robots" content="noindex, nofollow">`. Nothing links to it, and its address isn't in a `robots.txt` either, since that would be a place to read it.
- **Its folder lies inside the players' scope**, so the players' service worker sees its page load until the developer build has a worker of its own. That worker answers for its own build's page alone and leaves every other to the network, and it precaches nothing of `dev/`. The players' worker from before there was a developer build answered for every page under its scope: on a device that still has it, a first visit to `dev/` with no network or a slow one shows the players' game there, until the game itself has been opened online once. Nothing is lost by it.
- **On Android**, where the game is installed, Chrome counts the developer page as part of it, and may offer to open the game instead of installing the page. Then the game's icon has to be taken off the home screen first, the developer build installed, and the game installed again. What is saved stays, since it belongs to the browser.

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
Each build's manifest has `id`, `start_url` and `scope` all its own base path, `display: standalone`, no orientation lock (GF-30), a theme and background color, and icons at 192 and 512 pixels plus a 512 maskable icon. Its `name` is the build's whole name (GF-03, DB-02), its `short_name` is what stands under the icon (GF-01, DB-02), which the page also gives in `apple-mobile-web-app-title` for iPhones and iPads, and its icons are GF-01's; `id` stays what it was before the game had them, so an installed copy stays the same app, though the phone may keep showing the old name and icon until it is installed again. Chrome on Android offers **Install app** once the page has a manifest like that and a service worker with a fetch handler, served over HTTPS. A copy installed from the old address is another app to the phone, and its icon has to be added again.

## Offline and updates (H-41 to H-43)
Lesson from Jesse James Adventures: a cache-first page made an installed copy come up black after an update. So:
- The build's own page (its base path, and `index.html` there) is **network first**: fetched with `cache: no-cache`, because GitHub Pages sends `max-age=600` and the browser would otherwise reuse a 10-minute-old page. With no network, no answer within 4 seconds, or a server error (5xx), the page is the worker's own precached `index.html`, so an offline start always loads scripts from the same precache. The page's route is registered before the precache's route, and the precache's directory index is off, so the precache never answers a navigation. Any other page under the scope is left alone. (Workbox's built-in strategies drop fetch options for navigations, so the route is hand-written in `web/sw/sw.ts`.)
- There are two caches: the worker's precache, named `mg-harness-precache-…`, and `mg-music`, which the sound player in the page fills and reads itself, so the worker knows nothing of tunes.
- Tunes are large (about 1.5 MB each), so they are not in the precache. The one in use is fetched first and kept in `mg-music`, and the others are fetched into it afterwards when the app is idle, so that all five work offline later. Offline, a tune that was never fetched stays silent and nothing else changes. Everything else the game needs, the effects included, is precached. The largest of those, the town games' sounds, is a little over 2 MB, which is more than the plugin allows by itself, so its limit is set to 3 MB.
- Scripts, styles, fonts, effects and icons are precached; their file names carry a content hash, so a new page never loads an old script.
- A new service worker takes over as soon as it has installed (`skipWaiting`, `clientsClaim`), and old precaches of its own build are removed: those that start with its own prefix. Workbox's own clearing isn't used, because it takes every cache with the worker's scope anywhere in its name, which for the players' worker would be the developer build's too. The player removes a tune from `mg-music` once its file name is no longer used. Nothing reloads an open page and nothing announces an update. The app registers the worker itself (`src/platform/service-worker.ts`), not through `vite-plugin-pwa`'s helper, because that helper reloads the page when an update takes over.
- The app asks for a new version each time it comes back to the front.
- `index.html` contains a plain message, "Countless Worlds did not start. Close it and open it again.", that the app removes once it has started. It stays hidden (not just transparent) for 8 seconds, so a slow first load does not show it, and a failed start is never a blank screen.
- A content security policy meta tag allows only the app's own files.

## Checks
The owner, Jan 1, 2027: "we can have a full test suite that is run upon request. Otherwise, we should use a lighter test harness." And once this repository is private, GitHub's free plan gives it about 12 US dollars' worth of runner time a month (2,000 minutes of the ordinary computer, 6,000 of the smallest), then stops every run until the next month, publishing included. So:

- **The light check** (`npm run check`, three to six minutes for most changes), before every merge, on the computer of whoever made the change, on the commit to be merged with `main` merged in. It looks at what the branch changed since it left `main` and runs what that can affect ("What the light check runs"). It prints a record (the commit, and what passed) for the pull request's **Light check** section.
- **On GitHub** (`.github/workflows/web.yml`): a pull request that isn't a draft gets the spec validators, lint, format, types, both builds and their checks, and the unit tests of what every part of the game stands on (`test:light`), on the ordinary computer (the smallest costs a third as much a minute, but takes three times as long, and on a slow day it runs into its limit of 15 minutes). A push to `main` gets the builds, their checks and the light browser tests (`e2e:light`) before it is published. Keep a pull request a draft while pushing to it often. A change only to texts that no build holds (`specs/**/*.md`, `docs/`, the texts at the root) starts nothing.
- **The full check** (`npm run full-check`, about 40 minutes on four processors), only when the owner asks for it, for a release too: every unit test, and every browser test for a phone held upright and for one held sideways. `.github/workflows/full.yml` (Actions › full › Run workflow) runs it on GitHub.
- `ci.yml` tests the Kotlin `core`, only when it or a spec it reads has changed; the web app does not use `core`.

Where Playwright can't download its browser, `MG_CHROMIUM` names another: `npm install @sparticuz/chromium` in a folder outside the repository gives one, whose place `await chromium.executablePath()` tells. Where a spec says "CI green", it means the checks on GitHub and a passed record of the light check. Where a milestone's gate asks for a test, it asks for the test to be there and to pass in the light check of the change that brought it, which runs a change's own tests whole.

### What the light check runs
| | For | What |
|---|---|---|
| Static | every change | The spec validators if `specs/` or `tools/` changed; and if anything in `web/` or that the game is made from did, lint and format of those files, types, both builds, and the checks of what would be published. |
| Unit, whole | the part that changed | Every test file that brings in a changed file, with every case, as long as no more than 24 do. |
| Unit, light | what the change can reach | The other test files that bring it in, or could through a registry, and always those of what the whole game stands on (`CORE` in `scripts/affected.mjs`): of cases that differ only in a number or a window two stay, and the long ones in `tests/unit/slow.json` are left out, but for each shop played through all its levels and each prank to its end. |
| Browser | every change to the game | The tests marked `@light`, those marked with what changed (`@bakery`, `@hearthbake`, `@tools`), and a browser test that was itself added or changed. |

A change to what the game isn't made from runs only the tests that read it: for a stall's spec, that stall's. `node scripts/affected.mjs <path>...` says what a change to those files would run.

So whatever changed, the light check holds to these: the game opens, from the icon to a shop and back; a saved game is the same after an update, an old one is taken in, and it works offline; the two builds leave each other's games alone; every built town opens with a door for each of its stalls and games; every built stall opens, lays out a round and is left again; nothing of that logs an error; the pictures of the star chart, a world's map and a town are not blank; and the rules and whole play of what changed hold.

What only the full check can find is what goes wrong far from the change and only in a long or a rare case: a shared part's effect in a window other than the smallest upright and sideways, or in one of the long tests it leaves out. So a change to a part that everything stands on (the frame of the shops, the page's style) also gets its own test of what it changes.

### What makes a test fast
- **Shared parts are tested once.** What is the same in every shop is a rule in `tests/shop-rules.ts`, which each shop's own test runs on it; the notepad, the calculator, the menu, travel and steps back each have one thorough test, and no stall's or town's test walks through them again.
- **A test starts at its own door.** In the browser, a stall is opened by its address in the developer build, and a town from a saved game that stands in it (`straightIn` in `tests/e2e/phone.ts`), not by the trip there. One test makes the whole trip.
- **3D is not painted.** The models, their shaders, where things stand and what a tap finds are all there; only the last step is left out, which takes most of the time without a graphics chip. A test of the picture itself asks for it: `test.use({ paints: true })`.
- **Once is enough** for what is the same however the phone is held: a browser test marked `@once` runs upright only. One where a finger has to find its place runs both ways, and one for every fold (`eachFold`) in two shapes of the phone, and in all four in the full check (`@full`).
- Each browser worker has a server of its own, so the browser tests go side by side. `tests/lazy-html.ts` lets the unit tests' page read an `innerHTML` only when something looks at it.

### Testing something new
- **A stall**: `tests/unit/<id>.test.ts` with the rules its spec asks for (every round solvable, nothing given away, what its levels hold) and `keepsTheRules` from `tests/shop-rules.ts`, which plays it from its first level to its last in every window. One browser test of a round by touch, marked `@<id>`, only for what the unit tests can't see. The light check opens it by itself once it is in the registry, and then runs its tests whenever a file in its folder changes.
- **A town**: a test of its rules (roads, ramps, walls and who walks where) and of each puzzle's (every position can be solved); browser tests of its puzzles and surprises, marked `@<id>`. The light check opens it by itself, by what `specs/worlds/` says stands in it.
- **A part that several use**: one test file of its own, and no repeats of it where it is used.
- A browser test's marks are in its name. Without any it runs only in the full check, so give it one: what it is about, or `@light` if every change should run it, which is for what would stop the game from opening or lose a saved one. After adding long tests, `npm run time-tests` brings `slow.json` up to date (run it when the computer does nothing else).

## Deploy
On a push to `main` that changes more than texts, once its checks have passed, `web.yml` publishes the very build they checked. The `publish` job takes that build, makes one commit of it with no history, and puts it in place of what `codetothepoint/countless-worlds` held, so that repository doesn't grow with every build. An older one is out of sight but not gone: GitHub keeps it for a while, for whoever has its number. So if something that should have stayed private is ever published, publishing again is not enough, and the public repository has to be deleted and made anew. GitHub Pages serves its `main` branch from the root. Only the newest run on `main` publishes, so running an old one again changes nothing but may push aside a newer one that waits: look that the newest went through. (A run from before January 2, 2027 knows nothing of this: never run one again while this repository is public, for it would put the old game back at the old address.) To go back to an earlier version, undo the change here and let it publish.

- **The key** (`APP_DEPLOY_TOKEN`, a secret of this repository) can change the contents of that one repository and nothing else. The owner makes it and stores it himself (`docs/publishing.md`). Only the `publish` job's last step is given it, and that job checks out and runs nothing from this repository. That is a habit, not a wall: a workflow on any branch pushed here could use it, so a change to a workflow is looked at for that before it is pushed. If the secret is missing or refused, the step fails and says which.
- **What goes there** is both builds, the players' with the developer build in its `dev/` folder, and beside them `web/published/`: a README of one line and the license. Other people's licenses are in the build (`licences/`). So anyone who looks through that repository finds the developer build, and in it the harness, with the name and the one-line job of every stall that is planned but not built (`worlds.json`); ADR 0011 says what to do before the game is given to many people.
- **What never goes there**: source maps, comments, paths of source files, sections of the specs, anything that names this repository. `scripts/check-published.mjs` refuses a folder that holds any of it. The minifier drops the code's comments but not those inside a shader, which is a string to it, so the build takes those out itself (`scripts/shader-notes.ts`).

## The old address
`/math-game/` was served from this repository. Its last version is a page (`web/moved/`, published by `moved.yml`) that says the game has moved, sends a browser's tab on to the new address, and tells an installed copy how to add the new icon. Its worker answers from its own copy, so an installed copy that has opened it once goes on saying so after the repository is private and nothing is served there; one that hasn't shows GitHub's "not found" page then. Until the page has been seen, a copy opened offline is still the old game. The saved games are the browser's for this origin, not the address's, so in Chrome they are at the new address without being moved, and the old one never touches them. (On an iPhone or iPad each icon keeps its own, so a game saved under the old icon stays there. The owner has given the old address to others, whose phones aren't known, so on such a device the page says that and gives the steps for Safari.) The page is published only once the new address answers, and it and its workflow are removed once this repository is private.

## Commands (in `web/`)
```
npm ci            install exactly the locked versions
npm run dev       local dev server
npm run check     the light check: before every merge, with a record for the pull request ("Checks")
npm run full-check  every test, on request
npm run published what goes to the public repository, put together in dist-published and checked
npm run e2e       build (twice: dist and dist-next), then the browser tests (all of them; add -- --grep @bakery for some)
npx vitest run <name>  one unit test file, whole
```

## Phone check
`docs/phone-check.md` lists what the owner checks on his phone after a change that affects the harness.
