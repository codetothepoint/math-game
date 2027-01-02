# Build Harness

Status: **v3** — Jan 1, 2027 (v2 Dec 25; v1 Dec 19; v1.1, Dec 21, added H-24, H-25 and the first built stall). The builder's way to every world, town and stall while they are being made. v3 takes it out of the players' build: it is in the developer build alone (`specs/developer-build.md`, ADR 0011), whose own address opens the game like the players', with a button to the harness in its menu. Platform-neutral; the web specifics are in `specs/platform/web/README.md`.

The harness is a builder's tool, not part of the game: a player never needs it, and the players' build hasn't got it. Its screens show everything, open or not, built or not. §5 (install, offline, updates) and H-31 and H-34 hold for both builds and the whole of each, the game included.

## 1. Screens

| Id | Screen | Shows | Leads to |
|----|--------|-------|----------|
| H-01 | **Home** | The game's name, "Build harness", and four entries: **Worlds**, **Built stalls**, **About this build**, **Back to the game** | the three screens; the start menu (GF-03) |
| H-02 | **Worlds** | Worlds 1–12, each with its name, its grade name, its skill count, and either its town count or "No map yet" | World |
| H-03 | **World** | For a world with a map: its name and grade, its towns (name, subject, stall count, how many open on arrival), its roads (from town to town), and the links between towns (with the stalls that help with each other). For a world without a map: its name and grade, "No map drafted yet" and its skills by domain | Town |
| H-04 | **Town** | Name, subject, blurb, and its stalls in map order: name, skill title, "open on arrival" where true, and "Built" or "Not built yet". Then its town games, where it has any: name, kind, the stall each one echoes, and "Built" or "Not built yet" (`specs/town-games.md` TG-61); they are played in the town, not from here. Roads into and out of the town | Stall, Town |
| H-05 | **Stall** | Name, town, the skill (title and id), the job, the decision, what it needs (stalls in this world, as links; plus how many skills from earlier worlds), what it leads to (as links), and its build state. A built stall shows **Play**; an unbuilt one says "Not built yet" | Stall, Town, the stall's game |
| H-06 | **Built stalls** | Every built stall, grouped by world and listed in map order (town by town), each opening its Stall screen. With none: "No stalls built yet. Each one shows up here as it is built." | Stall |
| H-07 | **About this build** | Version, commit, build time, whether the app is running installed or in a browser tab, whether it is ready to work offline | — |
| H-08 | **Not found** | "That page isn't here." for any address that names nothing | — |

## 2. Navigation
- H-10: Every screen but Home has a **Menu** control in the top-left corner that goes straight to Home. Going Home this way does not add a step to the back stack: it returns to the first step, so Back from Home still leaves the harness (H-12). (This is the harness's own control, not the game's menu, GF-23.)
- H-11: Every screen but Home has its own title and, beside the Menu control, the path to it: the screens above it, starting at Home (on the Bakery: Home › Worlds › World 4 › Octus Valley), each part a link. The Home part behaves like Menu.
- H-12: The system back gesture or button goes to the previous screen. From Home it goes back to the start menu, or, where the harness was opened at its own address, does what the platform does (leave the app).
- H-13: Every screen has an address. Opening the address opens that screen directly, and reloading keeps the screen. Putting the app away and coming back to it keeps the screen it was on. Opening the app fresh from its icon opens the game (GF-01), not the harness.
- H-14: An address that names an unknown world, town or stall shows Not found (H-08), with the Menu control.
- H-15: Every control is reachable with one tap; there are no long-presses, swipes or hidden gestures.

## 3. Stalls plug in
- H-20: Built stalls are listed in one **stall registry** in the code, keyed by world and stall id. Adding a stall to the registry is the only change needed for it to appear as Built on H-04, H-05 and H-06, to get a Play button, and to open behind its door in the town (GF-28).
- H-21: A registry entry that names a stall not on any map, or names one twice, fails the automated checks that gate publishing (so it is never published), and an app started with such an entry stops with the "did not start" message instead of guessing.
- H-22: The registry started empty in v1. Built so far: the Bakery (World 4, Octus Valley; `specs/stalls/w04-bakery.md`), Dec 21, 2026; Port Myriad's Warehouse Floor (`specs/stalls/w04-warehouse-floor.md` §10) and Loading Dock (`specs/stalls/w04-loading-dock.md` §10), a rough version of each, Dec 26, 2026; and of Octus Valley's others, the Pizza Counter (`specs/stalls/w04-pizza-counter.md`), the Fabric Shop (`specs/stalls/w04-fabric-shop.md`), the Juice Stand (`specs/stalls/w04-juice-stand.md`), the Coin Counter (`specs/stalls/w04-coin-counter.md`), Price Tags (`specs/stalls/w04-price-tags.md`), the Produce Scale (`specs/stalls/w04-produce-scale.md`) and Bulk Bins (`specs/stalls/w04-bulk-bins.md`), Dec 26, 2026; and of Port Myriad's others, the Counting House (`specs/stalls/w04-counting-house.md`), the Ledger Office (`specs/stalls/w04-ledger-office.md`), the Weigh Station (`specs/stalls/w04-weigh-station.md`) and the Harbor Board (`specs/stalls/w04-harbor-board.md`), Dec 27, 2026.
- H-23: Leaving a stall is always one tap, on the chevron (GF-21). A stall's game never shows the harness's Menu control.
- H-24: A stall's game fills the whole window, with no harness bar, path or heading above it, and is the same game, with the same top bar (GF-20), as from the town. Opened with **Play** on its Stall screen, its chevron and the back gesture close what is open first (GF-22), then go back to the Stall screen, not to a town; opened from the stall game's own address with nothing before it, the chevron turns the current step into the Stall screen. Played from here, a stall uses the saved game's state for it (GF-09) and writes back to it, so a builder can set up a state and then find it in the game; with no saved game, Play makes one, in that stall's town. Play changes only the stall's state, never the place the saved game says the player is, so Resume goes where the player last was in the game. The music plays while a stall is open here, and fades out on the harness's own screens.
- H-25: A built stall's Stall screen may carry **builder controls** that its stall spec lists (for the Bakery, Warehouse Floor, Loading Dock and the shops of `specs/stalls/w04-octus-shops.md` and `specs/stalls/w04-port-shops.md`: start at a chosen challenge level, start over). They act on the saved game's state for that stall, and make a saved game as Play does if there is none (H-24). They are for building and testing, are labelled "Builder", and never appear inside the game.

## 4. Layout and look
- H-30: Usable on a phone in portrait and landscape, on a folding phone folded and unfolded, and on a tablet. Content never needs sideways scrolling; it is centered with a readable line length on wide screens.
- H-31: Touch targets are at least 48 × 48 density-independent pixels.
- H-32: Light and dark appearance of the harness screens follow the system setting.
- H-33: Plain system fonts. The harness is plain chrome and doesn't take the game's look.
- H-34: Respects the device's safe areas (camera cutouts, gesture bar).

## 5. Install, offline and updates
- H-40: The app can be installed to the home screen from the platform's browser and opens in its own window without browser controls.
- H-41: After the first load it works with no network connection. The one exception is a tune that hasn't been fetched yet (`specs/platform/web/README.md`).
- H-42: When the network is available, each time the app is opened it shows the newest published version. An update never leaves a blank or broken screen; if the app cannot start, it says so in words.
- H-43: Nothing interrupts the player to announce an update.

## 6. Storage
- H-50: The harness stores no data of its own beyond what one window needs while it is open (the web build keeps a single navigation flag for its Menu control; `specs/platform/web/README.md`). A built stall's state is part of the saved game (GF-09), under ADR 0004 and the platform spec's naming rule.

## 7. Acceptance
The game's own acceptance is `specs/game-flow.md` §8. For the harness:
1. From the developer build's start menu, its section of the menu opens the harness Home, and Back to the game returns.
2. Home → Worlds → World 4 → Octus Valley → Bakery in four taps; Bakery shows its job, decision, Play (it is built, H-22), and needs nothing in world 4.
3. From the Bakery's Stall screen, the Menu control returns to Home in one tap; the back gesture walks back one screen at a time.
4. World 4 shows 5 towns, 29 stalls in all, 9 open on arrival, 4 roads and 4 links between towns; World 3 shows "No map drafted yet" and its 28 skills.
5. Built stalls lists the Bakery under World 4. Play opens it, and its chevron comes back to its Stall screen.
6. With the phone in airplane mode, the installed developer build opens and every screen above still works, and the installed game opens too.
7. After a new version is published, opening either app online shows it (About shows the new commit), with no blank screen.
