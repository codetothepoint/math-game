# Build Plan: World 4 Vertical Slice

> **Changed (Dec 19, 2026).** M0–M2 are done and stay valid. M3–M7 are **on hold**: they build the dropped engine-per-level design on Android (ADR 0007). The current track is **W — web harness** at the end of this file (ADR 0006).

Status: **v1** — sequences the slice into milestones with gates. Written for Claude Code sessions that start from `CLAUDE.md` and the specs. No time estimates; dependencies and gates only.

## Definition of done
A player who started in world 4 can: open Canyon Camp → see 28 sites in five regions with correct states → pick a site and a job → play a `build` level and a `manipulate` level generated from the recipes → have signals scored by the mastery model → earn flags, reveal a secret goal → return to a map that changed. Everything offline, nothing faked.

Spec sources, in the order a session should read them: `constitution.md` → `game-design.md` → `mastery.md` → `mechanics/README.md` → `mechanics/engine-build.md` → `mechanics/engine-manipulate.md` → `mechanics/recipes/world-04.yaml` → `mechanics/tier-adventure.md` → `world-map.md` → `platform/android/README.md` → `decisions/`.

## Rules for every milestone
- Specs are the source of truth. A discrepancy found while building is fixed in the spec and the code in the same change, and `tools/*.py` must still pass.
- `core` stays pure Kotlin (ADR 0005). Anything that imports an Android class does not go in `core`.
- Tests mirror the specs: `core` tests reproduce `tools/test_mastery.py` scenario by scenario with the same numbers, and each engine spec's engine-logic cases by number.
- Placeholder art until M5. Mechanics before skins; the engine fun check is run on grey boxes first.
- One milestone per branch; the gate is what merges it.
- **Review gate.** Before merge, the branch gets an adversarial review (`/review`, `.claude/agents/adversarial-reviewer.md`) and every finding is fixed with a test or declined with a spec citation, recorded in the PR. The gate is not passed while a finding is unresolved.
- **Plain or labeled.** A stall or a town game that is new or reworked has been looked at by somebody who knows nothing of it, as `towns-and-stalls.md` TS-61 and `town-games.md` TG-29 say, and the PR says what they said.

## M0 — Scaffold
**Scope:** Gradle multi-module Android project per `platform/android/README.md`; the validators wired into the build.
- [x] Modules `app`, `core` (Kotlin JVM, no Android), `engines`, `identity`, `ui`; version catalog; Compose BOM; minSdk 26
- [x] `core` depends on nothing Android; a test proves it (`core` compiles with the Kotlin JVM plugin only)
- [x] Bundle `specs/curriculum/generated/curriculum.json` and `specs/mechanics/recipes/*.yaml` as `core` test resources and `app` assets; a Gradle task copies them from `specs/` so there is one source
- [x] CI: `python3 tools/curriculum.py --check`, `python3 tools/recipes.py`, `python3 tools/test_mastery.py`, then `./gradlew :core:test`
- [x] A dev launcher activity in `app` that lists screens for M3/M4 (no map yet)

**Gate:** `./gradlew :core:test` runs (zero tests) and CI passes.
**Note:** `core` builds and tests without an Android SDK; the rest needs Android Studio on a workstation. Where Maven Central is unreachable, `tools/core-check.sh` compiles and tests `core` with a kotlinc distribution and the jars Gradle bundles.

## M1 — Core: curriculum and mastery
**Scope:** `mastery.md` in Kotlin, byte-for-byte on the numbers.
- [x] Curriculum model and loader from `curriculum.json`; validation (ids, prerequisites, acyclic) as a unit test over the bundled file
- [x] `NodeState`, `Profile`, `ItemResult`, `LevelResult`, `RevisitState` (`mastery.md` §2–3)
- [x] Evidence and score update (§4); stars (§5); availability, reach credit, starting world and assumed nodes (§6); revisits, transfer representation, sets (§7); representation rotation helper (§8); milestones (§10); map state (§11)
- [x] Tests: the 12 scenarios from `mastery.md` §12 with identical expected values; a property test that availability is monotonic; a test that the world-4 frontier on day one matches scenario 6

**Gate:** all tests green; numbers equal to `tools/test_mastery.py` to three decimals.

## M2 — Core: levels and engine logic
**Scope:** everything an engine needs that does not touch a screen.
- [x] Recipe model and loader; `tools/recipes.py` emits `specs/mechanics/recipes/generated/world-NN.json` (core reads JSON only, like the curriculum); validation mirroring `tools/recipes.py`
- [x] Difficulty bands (`mechanics/README.md`); level assembly: core items + revisit slots + one assumed-node item (`mastery.md` §7.2, §7.5)
- [x] Generators for all 26 world-4 recipes: each band's parameters produce solvable items within range; property tests per recipe (ranges, denominators, constraint satisfiability, prime counts)
- [x] `build` satisfaction for every target type in `engine-build.md` §4 and strategy detection for every rule in §7; the six engine-logic cases in §12
- [x] `manipulate` satisfaction and tolerance for `engine-manipulate.md` §4 and §6, strategy detection for §7; the six cases in §12
- [x] Secret-goal evaluation for the world-4 recipes' conditions, as pure predicates over an item or level record
- [x] Hint ladder state machine (three rungs, counts requests)

**Gate:** every recipe generates 1,000 items per band without an invalid one; all engine-logic cases pass.

## M3 — `build` engine on screen
**Scope:** the first vertical thread, then the rest of the kits. Grey-box art.
- [ ] Level frame (`tier-adventure.md` §3.3): target strip, workspace, kit tray, readout, Lock it in; landscape on phone
- [ ] **First thread:** `tiles` kit for `w04.nbt.multiply-multidigit`: stretch, cut, duplicate, remove; live readout in symbolic and visual; lock-in satisfied / not-yet overlays (§6); hints; emits `ItemResult`s and a `LevelResult` into core; a dev-launcher entry plays a full level and prints the resulting `NodeState`
- [ ] Remaining kits used in world 4: `blocks`, `parts`, `strokes`, `marks`, `gears`, `units`, each driven by its recipes; `physical`, `visual`, `symbolic`, `verbal` representations per `engine-build.md` §8
- [ ] Read-aloud on target tap (platform TTS)
- [ ] Screenshot tests per kit at phone and tablet sizes, both themes; gesture tests for snap and cut

**Gate:** all 15 world-4 `build` recipes playable from the dev launcher; the fun check reviewed on grey boxes (a reviewer names the math from the workspace with the target hidden).

## M4 — `manipulate` engine on screen
**Scope:** the five world-4 instruments.
- [ ] `number-line` with pinch zoom and buttons; `fraction-bar` with slicer and shade edge; `grid` with drag-shade and mirror line; `angle` with arms and protractor ring; `place-chart` with digits and hoist lever
- [ ] Detents with haptic tick; tolerance per instrument; not-yet overlays (`engine-manipulate.md` §6); hints
- [ ] All 11 world-4 `manipulate` recipes playable; `match` target with two instruments

**Gate:** all 11 recipes playable; engine-logic cases hold against the rendered instruments (the UI reports the same satisfaction as core).

## M5 — Map, flow, and Canyon Camp
**Scope:** `world-map.md` and the world-4 identity.
- [ ] Map, site states as shapes, lanterns, site sheet with jobs, level end sequence, world overview, first-arrival moment
- [ ] Canyon Camp identity: map painting, five regions and site icons, kit and instrument skins replacing grey boxes, ambient and music cues, crew lines, rewards on the map
- [ ] Tier tokens as the design system (`tier-adventure.md` §3) in both themes; motion and sound tables implemented
- [ ] Accessibility: content descriptions, reduced motion, left-handed mirror

**Gate:** the definition-of-done flow runs end to end; `world-map.md` §9 acceptance criteria pass on a phone.

## M6 — Persistence
**Scope:** ADR 0004. (The Parent Portal that stood here is out of the game: ADR 0010.)
- [ ] Local store with versioned schema and migrations; node state, settings
- [ ] The starting world (re-runs assumed rule), sound settings
- [ ] Export to JSON

**Gate:** a cold start with an exported file restored matches the original state.

## M7 — Polish and playtest
- [ ] Sound and haptic pass against the tier tables; TTS lines read well
- [ ] Performance on a mid-range phone: a 99 × 29 tile rectangle at 60 fps
- [ ] Playtest checklist from the constitution: no tests, no scores shown, fun with stars off, sophistication fits world 4
- [ ] Open questions in each spec resolved or deferred explicitly

**Gate:** two play sessions by the target age without the builder present, with notes filed as spec changes.

## After the slice
Specs for `story`, `fluency`, `strategy`, `sort`, `sim` on the same template; the remaining seven world-4 nodes; worlds 3 and 5 identities; then the recipe pass for worlds 1–3 and 5–8.

---

# Track W — web harness, first stalls and the game's own page

ADR 0006 (web PWA first), ADR 0007 (towns and stalls), ADR 0008 (layers and travel) and ADR 0009 (the page is the game). **Current milestone: W3** (W2 is on the page; its checks on the owner's phone are still open). Specs, in order: `constitution.md` → `glossary.md` → `towns-and-stalls.md` → `game-flow.md` → `town-games.md` → `art-direction.md` → `harness.md` → `worlds/README.md` → `platform/web/README.md`. The review gate and "one milestone per branch" rules above apply.

## W0 — Harness
**Scope:** `specs/harness.md` v1 as an installable PWA; the world-4 town map as data.
- [x] `specs/worlds/world-04.yaml` (5 towns, 29 stalls) and `tools/worlds.py` (validates against the curriculum, derives roads and open-on-arrival, writes `generated/worlds.json`)
- [x] `web/`: Vite + TypeScript app, hash router, screens H-01 to H-08, Menu control and path on every screen, empty stall registry
- [x] PWA: manifest, icons, network-first page, precached assets, `mg-` names, "did not start" message
- [x] CI (`.github/workflows/web.yml`): worlds check, lint, format, types, unit tests, build check, browser tests; publish to GitHub Pages from `main`
- [ ] Phone check on the owner's phone: moved to W2, since the harness changes there (the owner has played the Bakery on the live page, Dec 22)

**Gate:** CI green. The check on the owner's phone is part of W2's gate.

## W1 — First stall
The first stall is the **Bakery** in Octus Valley (owner, Dec 19; `specs/towns-and-stalls.md` §10, ADR 0008): the recipe needs 3/4 cup and the only scoop holds 1/8 cup. It sets the look and feel and the basic mechanics for stalls, and Octus Valley's look (`specs/art-direction.md`).

**Scope**, in order (placeholder art until the play is proven, per CLAUDE.md):
- [x] Paper design as a stall spec: `specs/design/world-04/hearthbake/bakery.md` (PR 6), made buildable in `specs/stalls/w04-bakery.md`
- [x] Built into the harness registry; the loop plays on the owner's phone (Dec 22). The owner asked for the painted art first (Dec 20), so the build uses the round 1 to 3 art (`bakery-art.md`) with placeholders only where art is missing (`specs/stalls/w04-bakery.md` §13)
- [x] Build v2 on paper (owner's playtest of v1, Dec 22): `specs/equation-building.md` and `specs/stalls/w04-bakery.md` v2 (PR 9 to 11), played as a separate mockup (Dec 24 and 25). It is built into the game in W2

**Gate:** moved to W2: the owner played v1 and asked for v2, so the Bakery he approves is the one W2 puts on the page.

## W2 — The opening to the Bakery, and back
The owner, Dec 25: the layers "come together starting from opening the game from the home screen icon", and "this will be deployed to the actual game page". One trip through one of each layer: icon, intro, start menu, star chart, World 4's map, Octus Valley, the Bakery, and back out (ADR 0009).

**Specs, in order:** `game-flow.md` → `towns-and-stalls.md` §1.2, §3, §5.1 → `art-direction.md` AD-09 to AD-11 → `equation-building.md` §2 to §7 → `stalls/w04-bakery.md` §0 to §17 → `design/world-04/places.md` and `look.md` §3.1 → `worlds/README.md` → `harness.md` → `platform/web/README.md`.

**Scope:**
- [x] Bring over what already exists: the drawing and layout code of the mockups (the Bakery and Octus Valley that the owner has seen, with AST-3R and the townspeople, and the opening) and the recorded effects and five tunes become source in `web/`, typed, tested and reviewed like any other code. Left out: addresses of private pages, and any recording or sample that isn't public domain or CC0. After this, the repository alone is enough to build and change the game (constitution §8, §11)
- [x] The opening: icon and app name, intro, start menu, menu panel with Sound and About (GF-01 to GF-07, GF-20 to GF-24)
- [x] The saved game: New, Resume, Explore, an unfinished round, Bakery v1's state carried over (GF-04 to GF-13)
- [x] Star chart with twelve globes, World 4 the only one to land on; World 4's map with its five towns, Octus Valley the only one to ride to (TS-20 to TS-24, TS-48)
- [x] Octus Valley in 3D with AST-3R and the townspeople, ramps, solid edges, outskirts (TS-25, TS-41 to TS-47, AD-10, AD-11). The Bakery's door opens; the other stalls greet and say "Not built yet" (GF-07)
- [x] Bakery build v2 in place of v1, from the town, Explore and the harness, without the parts in its §13 (GF-28, H-24)
- [x] One sound player for the whole game: recorded effects, five tunes and Off (TS-38 to TS-40, TS-49)
- [x] The harness behind the game (`harness.md` v2), everything offline (GF-32)
- [x] When it ships, in the same change: remove `w04-bakery.md` §18 and v1's code and art, `harness.md` §8, and the "until W2" and v1 lines in `platform/web/README.md`; bring `docs/phone-check.md` up to date
- [ ] The checks on the owner's phone (the gate below, `docs/phone-check.md`)

**Gate:** CI green, with a browser test of the whole trip out and back, of Resume with a half-built round, and of Explore leaving the saved game alone, folded and unfolded, upright and sideways. Then `specs/game-flow.md` §8, `specs/harness.md` §7 and `specs/stalls/w04-bakery.md` §17 pass on the owner's phone, the town running smoothly there included. Review gate as for every milestone.

## W3 — Octus Valley's town games
The owner, Dec 25: "please proceed with building all of them", of the sixteen small games, toys and surprises around town.

**Specs, in order:** `town-games.md` → `games/w04-hearthbake.md` → `design/world-04/places.md` §2.1 → `game-flow.md` GF-06, GF-20 to GF-22, GF-27 → `towns-and-stalls.md` TS-38, TS-43, TS-44, TS-51 → `platform/web/README.md`.

**Scope**, in batches, so that the owner can play each as it is ready. Each batch is its own branch and pull request with a review of its own, and goes live by itself: an exception to one branch per milestone.
- [x] What they all stand on: the town game registry, their state (TG-30, TG-31), leaning in and out (TG-20 to TG-23), notes and the music making room (TG-41 to TG-43), the harness's list (H-04); with **ringing stones, pigeon pizza, the drawing machine and the cake tower**
- [x] Duck shuffle, orange pyramid, counting flowers, cart 1729, one-sided belt
- [x] Penny frog, bottle band, pea drop
- [x] Quilt animals, thirsty pots, silly seesaw, sliding picture
- [x] After the owner played them: an opening line for each toy and puzzle (TG-27); a roomier town (TS-45) with each game at home in it (TG-17), and up close the same place as in town (TG-28)

ADR 0009 has the town's speed on the owner's phone checked before more is added to it. He has since played the live town and listed what to fix, and slowness wasn't on the list (Dec 25). So the games go ahead within TG-16, and his check of each batch includes speed.

**Gate:** for each batch, CI green, with every proof its games owe (`games/w04-hearthbake.md`, *Proofs*) and a browser test that opens and leaves its toys and puzzles. For the milestone, all sixteen played on the owner's phone from every side of town, and the town still moving smoothly. Review gate as for every milestone.

Not in W3: the other towns' shapes (`design/world-04/places.md` §3), each of which comes with its own town.

## W4 — Port Myriad, small
The owner, Dec 25, on the pictures of the town and its two stalls: "Go ahead and build it". A player he builds for needs practice with big multiplication.

**Specs, in order:** `design/world-04/port-ledger/port-myriad.md` → `design/world-04/look.md` §2.1 → `towns-and-stalls.md` §3, §5, TS-53 → `counter-wheels.md` → `stalls/w04-warehouse-floor.md` (§10 for how much of it) → `game-flow.md` → `platform/web/README.md`.

**Scope**, each in a branch with its own review:
- [x] The rough playable Warehouse Floor (`w04-warehouse-floor.md` §10), from the harness first
- [x] The town: the ride to it from World 4's map, Napier's Landing, the floor, both stalls' buildings, its people, the ramp, and Warehouse Floor behind its door. Until Loading Dock was built its keeper greeted and said "Not built yet" (GF-07). What the two towns share (walking, the camera, doors, people, the parts buildings are made of) is one piece of code, not two
- [x] The rough playable Loading Dock (`w04-loading-dock.md` §10), added after those two, on the page, bench and wheels it shares with Warehouse Floor
- [x] Loading Dock reworked after the owner and a player tried it: every good lift breaks the problem into a done part and a smaller one, and it ends by itself (`w04-loading-dock.md` LD-02 to LD-12), designed for landscape first (LD-40)
- [x] Loading Dock levels 4 and 5: the player writes the plates, what to do with the leftovers, and boats of a thousand crates and more (`w04-loading-dock.md` LD-15, LD-20, LD-42)
- [x] After the owner played Warehouse Floor (Dec 26): the whole width and depth on the outside of the floor, the parts' sides inside, and a string's own numbers on it (WF-01, WF-02, WF-07)
- [x] Warehouse Floor's levels 4 and 5: the total the player writes, and the long quay (`w04-warehouse-floor.md` WF-12, WF-18)

**Gate:** CI green, with a browser test of the trip to Port Myriad, into Warehouse Floor, a round, and back out, and of Resume in it, and one of a round at Loading Dock by touch and by keyboard. Octus Valley plays as before. Then the owner plays both on his phone, the town moving as smoothly as Octus Valley. Review gate as for every milestone.

## W5 — Octus Valley's other seven stalls
The owner, Dec 25: "Could you build out the remaining games of the Octus Valley?" and "please make the best decisions you feel are the most reasonable. We can always adjust things after we review items tomorrow".

**Specs, in order:** `stalls/w04-octus-shops.md` → the stall's own spec → `towns-and-stalls.md` §4 to §6 → `game-flow.md` → `design/world-04/look.md` §3 and `places.md` §2.

**Scope**, one branch to a stall, each live once it is reviewed and its checks are green:
- [x] What the seven share (`web/src/stalls/shop/`), and the Pizza Counter
- [x] Fabric Shop
- [x] Juice Stand
- [x] Coin Counter, with a building in the town
- [x] Price Tags, with a building in the town
- [x] Produce Scale
- [x] Bulk Bins, with a building in the town

**Gate**, for each stall: CI green, with the tests `stalls/w04-octus-shops.md` §9 asks for and a browser test of a round in it. Then the owner plays it on his phone. Review gate as for every milestone.

## W6 — Port Myriad's other four stalls
The owner, Dec 26: "Let's kick off a build of all of these as tonight's long build. While I sleep, you can build those out".

**Specs, in order:** `stalls/w04-port-shops.md` → `stalls/w04-octus-shops.md` → the stall's own spec → `towns-and-stalls.md` §4 to §6 → `design/world-04/port-ledger/port-myriad.md`.

**Scope**, one branch to a stall, each live once it is reviewed and its checks are green:
- [x] The four buildings in the town, with their keepers
- [x] Counting House
- [x] Ledger Office
- [x] Weigh Station
- [x] Harbor Board

**Gate**, for each stall: as for W5.

## W7 — Equilibria, a first piece
The owner, Dec 27, on World 9's design: "Let's definitely stick with this design", and then: "What about a playable version of world 9? We don't have to implement all the shops, but we could add the [world] to the star chart, build that world 9 map, and implement that first town with one playable game."

**Specs, in order:** `design/world-09/look.md` → `design/world-09/places.md` → `design/world-09/growth/halflife-hollow.md` → `stalls/w09-culture-room.md` → `towns-and-stalls.md` §3, §5, §6 → `game-flow.md` → `platform/web/README.md`.

**Scope:**
- [x] World 9 on the star chart, to land on
- [x] Its map, with the five towns, Halflife Hollow the one to ride to
- [x] Halflife Hollow, with its people and all eight buildings; stalls that aren't built say so (GF-07)
- [x] The Culture Room, with its five levels

**Gate:** CI green, with a browser test of the trip to Halflife Hollow, a round in the Culture Room, and back out. World 4 plays as before. Then the owner plays it on his phone. Review gate as for every milestone.

## W8 — Small games for the new towns
The owner, Dec 27: "we need to add little puzzles and points of interest to the new towns we've been working on. This should be a standard part of every town. Little Easter eggs and puzzles are a must for each town."

**Specs, in order:** `town-games.md` → `games/w04-port-ledger.md` → the town's design file, for where each stands → `towns-and-stalls.md` TS-38, TS-43, TS-44 → `platform/web/README.md`.

**Scope**, one branch to a town, each live once it is reviewed and its checks are green:
- [x] Port Myriad's seven: three puzzles and four surprises
- [x] Halflife Hollow's: two puzzles, the pond and four surprises

**Gate**, for each town: every puzzle proved solvable, and every game in its place with the way past it open (TG-04, TG-12). A browser test opens and leaves the puzzles and sets off the rest. Nothing has fallen in the town's frame rate. Then the owner plays them on his phone. Review gate as for every milestone.

## W9 — Evenwheel, all of it
The owner, Dec 27: "Yes, start both", to building Evenwheel overnight, "a whole new town of four shops (feed barn, garden plots, clock tower, festival planning) on a ring of turning cogs, plus its own puzzles and Easter eggs".

**Specs, in order:** `design/world-04/cogsworth/evenwheel.md` → `stalls/w04-wheel-shops.md` → the four stalls (`stalls/w04-feed-barn.md`, `w04-garden-plots.md`, `w04-clock-tower.md`, `w04-town-hall-errands.md`) → `games/w04-cogsworth.md` → `design/world-04/places.md` §1.

**Scope:**
- [x] The four stalls, each with its five levels, lessons and "For real?"
- [x] The town, its people, and the way there on World 4's map
- [x] Its puzzles and surprises
- [x] After the owner's playtests of Dec 29 and 30: bundles of 1 to 5 in the Feed Barn, new puzzles in place of two, and the Harvest Festival as the Town Hall's game

**Gate**, for each stall: as for W5. For the town: as for W7. World 4's other towns play as before.

## W10 — Halflife Hollow's other seven shops
The owner, Dec 27, on the drawings of all seven: "Okay, these looks good, but I really need to see them in action. Let's proceed with the build. I will provide any additional feedback after I play them".

**Specs, in order:** `stalls/w09-hollow-shops.md` → `stalls/w04-octus-shops.md` (SH) → each shop's own `stalls/w09-*.md` → `towns-and-stalls.md` TS-57, TS-58 → `platform/web/README.md`.

**Scope**, each with its five levels, lessons and For real? page:
- [x] Vine Wall, Fine Print and Savings Office
- [x] Timber Lab and Rumor Mill, with the calculator they share
- [x] Seed Bank and Luthier
- [x] The Glass Studio in the Vine Wall's place. The owner, Dec 30, on a sketch of it: "I really like this glass cooling game. It's actually kind of challenging. [...] Okay, let's drop the vine wall and replace it with the glass game"

**Gate:** every round of every level proved solvable and with no giveaway (HS-15), nothing that is read touching anything else that is read in any window CR-57 names, and CI green. The Culture Room and World 4 play as before. Then the owner plays them on his phone. Review gate as for every milestone.

## W11 — Shared tools
The owner, Dec 29 and 30: "I think we need to add a calculator widget to each game that a player can quickly pull up and close", "A notepad should allow for typing or drawing", "Let's go ahead and add these to each level we've built thus far and ensure we have a rule to cover these going forward".

**Specs, in order:** `towns-and-stalls.md` TS-59, TS-60 → `stalls/w09-hollow-shops.md` §4 → `game-flow.md` GF-22, GF-28.

**Scope**, a branch to each world:
- [x] The notepad, the calculator over it all, and both in every shop of Halflife Hollow
- [x] The notepad in World 4's 18 shops: each leaves the corner free, and the test takes every built stall of every world
- [x] As the owner asked once he had played with them (Dec 30): the notepad fills the window and has pages, both hover over the game, and nothing in a stall moves for them

**Gate:** a test opens every shop of the world and finds the same buttons in the same place, with nothing under them, and that not a line of what the stall has drawn is any other with a tool open. Then the owner plays them on his phone. Review gate as for every milestone.

## W12 — Fourfair, all of it
The owner, Dec 30, after playing a rough build of its four shops, three puzzles and four surprises: "Okay! Please proceed with this full build. Please ensure the final gameplay is smooth and well laid out".

**Specs, in order:** `stalls/w04-fair-shops.md` → the four stalls (`stalls/w04-paddock-builder.md`, `w04-rope-and-tailor.md`, `w04-science-fair.md`, `w04-festival-planner.md`) → `design/world-04/fairgrounds/fourfair.md` → `games/w04-fairgrounds.md` → `design/world-04/places.md` §1.

**Scope:**
- [x] The four stalls, each with its five levels, lessons and "For real?"
- [x] The town, its people, and the way there on World 4's map, with its puzzles and surprises

**Gate**, for each stall: as for W5, and FR-03 (nothing over what is dragged, in any window). For the town: as for W7 and W8. World 4's other towns play as before.

## W13 — Eulerwick, all of it
The owner, Dec 30, after playing a rough build of its seven shops, three puzzles and four surprises, on building it in full: "Start after the reset". Dec 31: "Seven shops! This will be a big town. Let's make sure it doesn't feel cramped. The map may be larger than others, but it should still have plenty of breathing room."

**Specs, in order:** `stalls/w04-point-shops.md` → the seven stalls (`stalls/w04-lighthouse.md`, `w04-surveyors-tent.md`, `w04-slide-repair.md`, `w04-skate-ramp.md`, `w04-road-crew.md`, `w04-kite-shop.md`, `w04-stained-glass.md`) → `design/world-04/compass-point/eulerwick.md` → `games/w04-compass-point.md` → `design/world-04/places.md` §1.

**Scope:**
- [x] The seven stalls, each with its five levels, lessons and "For real?"
- [x] The town, its people, and the way there on World 4's map, with its puzzles and surprises

**Gate**, for each stall: as for W5, and FR-03 (nothing over what is dragged, in any window). For the town: as for W7 and W8, and the room of `eulerwick.md` §3, measured. World 4's other towns play as before.

## W14 — A new game to earn your way through
The owner, Jan 1, 2027: "New Game and Explore do basically the same thing. We've essentially built an open world game [...] it doesn't work for progressive achievement by unlocking new areas of the game as the player builds proficiency with skills." On the grade question: "I like how you've outlined the grade selector." Then: "Let's add these rules to the specs first", "Then, go ahead and build this out". On what opens a town: "not all towns should be reachable upon arrival at a world. We need a way to show that a given town is unavailable and a way to indicate how to open the indicated path."

**Specs, in order:** `constitution.md` §6, §9 → `game-flow.md` GF-04, GF-09, GF-24, GF-33, GF-34 → `towns-and-stalls.md` TS-05, TS-14, TS-28, TS-53, TS-62 to TS-69 → `town-games.md` TG-08, TG-09 → `developer-build.md` → `design/universe.md` → `platform/web/README.md`.

**Scope:**
- [x] The grade question, the grade in the star chart's menu, and the saved game's new fields, with every older saved game keeping what it can reach
- [x] What is open: towns by their roads, with how many stalls open one as data in `worlds/`, and worlds; Warehouse Floor and Loading Dock count their stars like the rest
- [x] What opens a locked town or world, on its card, and the word that comes when a shop is done well or something opens
- [x] The ship's way along the spiral
- [x] The keeper's offer (TS-68)
- [x] The two ways round all of it, closed (Jan 1, 2027: "Anyone could just skip the lessons"): the towns' puzzles and surprises asleep in Explore, and a grade that opens its own start alone
- [x] The developer build, and the check that the players' build has none of it
- [x] How closed places look, as the owner picked from sketches (Jan 1, 2027): the star chart's galaxy with its small worlds and its fog, the fog over a closed town's land with its closed road and lanterns on the map and in the town before it, and a closed shop's sign; what each of them says when tapped; and the moment each opens
- [x] `docs/phone-check.md` and `platform/web/README.md` brought up to date

**Gate:** CI green, with a test that in every grade that can be picked every built town of that world and the younger ones can be opened from a new game by playing, and that this holds for any set of a world's towns being built, and a browser test of New with its grade, a locked town, and one opening. An older saved game plays as before, and neither build touches what the other keeps. Then the owner plays it on his phone. Review gate as for every milestone.

How a closed shop looks is settled and drawn here, but no stall is closed yet: the first one that needs to be says so in its own spec (TS-53).

## W15 — More fun in every town
The owner, Jan 1, 2027: "We need more "stuff" to do in each town. More puzzles, more easter eggs, and more "messing with" the town's people". He read 36 ideas, six to a town, and liked all but two, which are out with anything like them (constitution §13). They are built in batches, each with something for every town. What he was shown is the page "More fun in every town"; an idea is a spec only once it is in a town's file.

**Specs, in order:** `constitution.md` §13 → `town-games.md` TG-01, TG-27, §3.1 → the towns' files in `games/` → each town's design file, for where each stands.

**Scope, first batch:**
- [x] AST-3R's beep, in every town (TG-32), and what pranks stand on: speech, dares, borrowing people, ending by themselves (TG-33 to TG-39)
- [x] Octus Valley: Bubble trouble, Copycat door, Winking cottage
- [x] Port Myriad: Lost count
- [x] Evenwheel: Thirteen o'clock
- [x] Halflife Hollow: The fish story
- [x] Fourfair: How many in there?, Goat in the garden
- [x] Eulerwick: Which way to the sea?, Right turns only

**Scope, second batch** (Jan 2, 2027), one for each town:
- [x] Octus Valley: The pizza thief
- [x] Port Myriad: Pen pals
- [x] Evenwheel: Cuckoo house
- [x] Fourfair: Pump up the pumpkin
- [x] Eulerwick: The sneaky gnome
- [x] Halflife Hollow: Share the water (on the page; "Nesting flowerpots", which was to take the vault's place, turned out to be Cake tower again)

Later batches are chosen from the rest of the page.

**Gate:** every proof the new games owe; every one in its place with the way past it open (TG-12) and its spot reached on wheels (TG-11); each prank played to its end in its own town by `web/tests/prank-stand.js`, with no picture drawn and the clock turned by the test, on every change; and in the full run, which is asked for, that it ends by itself from every step, gives back everyone it borrowed, and never stops AST-3R from being sent anywhere (TG-36); the town's frame rate as it was (TG-16); CI green. The owner plays a preview first, and only his yes puts it on the page.

## After these
Each new stall or town is its own milestone, and its design comes first. The owner wants to finish Octus Valley, and also sees "a risk of doing too much in one town up front without exploring the build of another town" (Dec 25). So both go on:
- **Port Myriad**, small: W4, with a rough version of both its stalls built. The owner has played both. What comes next in each follows from how they play now (`stalls/w04-warehouse-floor.md` §9, `stalls/w04-loading-dock.md` §9).
- **Octus Valley's other stalls**: W5. **Port Myriad's**: W6.

In no fixed order beside them: the stalls and town games built before TS-61, held to it in a pass of its own, when the owner says so; the Bakery's egg level, hint and star meter (`w04-bakery.md` §13); where the stars show (`towns-and-stalls.md` TS-15).
