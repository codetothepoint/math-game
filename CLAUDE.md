# Countless Worlds — instructions for Claude Code

This repository is spec-driven. `specs/` is the source of truth; code implements it and never contradicts it silently.

## Start here, every session
1. Read `specs/constitution.md`. Every change is checked against its thirteen principles.
2. Read `specs/build-plan.md` and find the current milestone (today: **W4**, Port Myriad, small). Read the specs it lists, in order. Specs with a "Superseded", "On hold" or "Under review" banner at the top do not describe the game any more in the parts the banner names (ADR 0007).
3. Run the validators before and after any change to `specs/`:
   ```
   python3 tools/curriculum.py && python3 tools/recipes.py && python3 tools/test_mastery.py && python3 tools/worlds.py && python3 tools/test_worlds.py
   ```
4. For `web/`: `cd web && npm ci && npm run check`, which runs the tests that your change can affect; the last time before a merge with `main` merged in. The full set (`npm run full-check`) runs only when the owner asks for it (`specs/platform/web/README.md` "Checks"); how to test a new stall or town is there too.

## How the specs fit
- `specs/vision.md` — what the game is for, why towns have small games and stalls have the work, and the galaxies beyond grades 1 to 12 that may come someday. From its §3 on it is not planned work: never build from it.
- `specs/glossary.md` — one canonical word per layer and idea (universe, world, town, stall, round, keeper, road...). Use these in specs, data and code.
- `specs/art-direction.md` — the look rules: every world and town unique, common themes inside each, no single genre, no magic; 3D places with drawn people; AST-3R's look; real maths under everything, never announced (AD-12).
- `specs/game-flow.md` — what joins it all: the opening, the start menu (New, Resume, Explore), the grade New asks for, the saved game, the top bar, the menu, and going from place to place and back.
- `specs/towns-and-stalls.md` — the current structure: the player and the people, the four layers and how the player travels at each (star chart, spaceport and rides, walking, the keeper), how a town is laid out (accessible, solid, roomy, its roads and lanes smooth curves), roads, what is open in a saved game and what opens the rest, the stall loop, how a round opens, the optional lessons, sound and music (§5.1), stars as a per-stall meter, the rules every stall follows (fun, practical, no flash cards, everything on the screen plain or labeled), the first stall (the Bakery).
- `specs/town-games.md` — the small games, toys, pranks and surprises around a town, outside its stalls: never a lesson, counting for nothing, never failed. `specs/games/` has one file per town (Octus Valley's nineteen: `w04-hearthbake.md`; Port Myriad's eight: `w04-port-ledger.md`; Evenwheel's eleven: `w04-cogsworth.md`; Fourfair's nine: `w04-fairgrounds.md`; Eulerwick's nine: `w04-compass-point.md`; Halflife Hollow's eight: `w09-growth.md`).
- `specs/equation-building.md` — the equation board: how a player answers by dropping scalar and operator cards into a written equation, and how that system grows in later worlds. Stall specs refer to it rather than restate it.
- `specs/counter-wheels.md` — how a player sets a whole number too big for cards.
- `specs/stalls/` — one build spec per stall (the Bakery: `w04-bakery.md`; Octus Valley's other seven: what they share is `w04-octus-shops.md`, and each has its own beside it; for Port Myriad `w04-warehouse-floor.md` and `w04-loading-dock.md`, a rough version of each of which is built; what Evenwheel's four share is `w04-wheel-shops.md`, Fourfair's four `w04-fair-shops.md`, and Eulerwick's seven `w04-point-shops.md`). World 9's first is `w09-culture-room.md`; its §12 lists what is still open.
- `specs/design/` — how each world and town looks and where things stand. World 9 is Equilibria (`specs/design/world-09/`); how much of it is to be built is `specs/build-plan.md` W7.
- `specs/worlds/` — town maps as data; `tools/worlds.py` checks them against the curriculum and writes `generated/worlds.json`. Edit the YAML, never `generated/`.
- `specs/developer-build.md` — the developer build: a second build with everything open, its switches and the harness. The players' build must have nothing of it (ADR 0011).
- `specs/harness.md` — the build harness, in the developer build (screens, install, offline); `specs/platform/web/` — web specifics; the app is in `web/`.
- `specs/curriculum/` — the skill graph as data (344 nodes, worlds 1–12). Edit the YAML, never `generated/`.
- `specs/mastery.md` — the rules for evidence, stars, availability, revisits. `tools/mastery_ref.py` executes them; Kotlin `core` must agree with it number for number.
- `specs/mechanics/` — engines (`engine-*.md`), tiers (`tier-*.md`), and recipes (`recipes/world-NN.yaml`) that bind a node to an engine. Engines and recipes are on hold (ADR 0007).
- `specs/world-map.md` — superseded in structure by `towns-and-stalls.md`; its §8 rules stand.
- `specs/platform/android/`, `specs/platform/web/` — the only places platform specifics are allowed.
- `specs/decisions/` — ADRs. Read 0001 (platform-neutral specs), 0003 (identities), 0005 (pure core) before touching module boundaries, and 0006 (web PWA first), 0007 (towns and stalls), 0008 (layers and travel), 0009 (the page is the game), 0010 (a saved game is earned by playing; no parent portal) and 0011 (the developer build) before anything else.

## Rules
- When code and spec disagree, fix the spec and the code in the same change, say which one was wrong, and keep `tools/*.py` passing.
- `core/` is pure Kotlin. No Android imports. If you need one, you are in the wrong module.
- Engines never score; they emit `ItemResult` and `LevelResult` (`specs/mastery.md` §3). The mastery model in `core` scores.
- Engines and recipes never reference an identity's assets; they reference slots (`specs/mechanics/tier-adventure.md` §2).
- Nothing the player sees shows a score, percentage, timer, or the word "test".
- Copy follows `specs/mechanics/tier-adventure.md` §3.6: jobs, not questions; "not yet", never "wrong". In a stall it is also very short, and nothing the player reads ever blocks play (`specs/towns-and-stalls.md` TS-31, TS-32).
- Everything on the screen is plain or labeled, in every game of every world (constitution §12, `specs/towns-and-stalls.md` TS-61, `specs/town-games.md` TG-29): a number says what it counts, a thing looks like what it is or has its name on it, and anything longer is behind a button. A review of a stall or a town game checks its opening screens against this first.
- Placeholder art until a stall's play is proven. Mechanics first.
- `web/`: every name stored in the browser starts with `mg-` (the Pages origin is shared with other projects); the page stays network first (`specs/platform/web/README.md`).
- Tests mirror specs: scenario numbers from `specs/mastery.md` §12 and engine-logic cases from each engine spec §12 are reproduced exactly.

- Every place in the game can be reached on wheels, without a step (`specs/towns-and-stalls.md` TS-43). A town, map or doorway that breaks this is a defect.
- Nothing in the game may look even remotely violent, in any world, as a joke or otherwise (constitution §13). Ask of every new thing that happens to somebody what it copies from real life. A review checks it.
- A town game never teaches, scores or gets stuck (`specs/town-games.md` TG-02 to TG-04). A puzzle's rules come with a test that every position can be solved.
- The menu controls the game, never the play (`specs/game-flow.md` GF-23): lessons, hints, rounds and leaving are never in it.

## Delegation and models
Design reasoning is expensive and rare; implementation against a settled spec is cheap and frequent. Match the model to the kind of thinking the task needs, not to its size.

| Kind of work | Who does it | Model |
|--------------|-------------|-------|
| Game design, new specs, resolving a spec ambiguity, ADR decisions, curriculum authoring, anything where the answer is not yet in `specs/` | The main session, in conversation with the user | Fable (the session's own model) |
| Adversarial review of a branch before merge | `adversarial-reviewer` subagent | Opus |
| Implementing a settled spec section into code with tests; porting a reference implementation; writing generators or engine logic from a spec; fixing a reviewed finding that has a spec citation | `coder` subagent | Sonnet |
| Renames, generated-file sync, mirroring a change across two files, formatting, running validators and summarizing output, triaging a log or a stack trace, bulk mechanical edits | `chore` subagent | Haiku |
| Finding where something lives in the codebase; reading across many files to answer one question | `Explore` subagent | Haiku |

Rules:
- Before delegating implementation, the spec section must exist and be settled. A `coder` that hits an ambiguity stops and sends the question back; it does not decide. If you find yourself writing design into a coder's brief, the spec is not done: finish the spec first, in the main session.
- Brief a subagent with the spec sections and files to read, the gate to hit, and the commands to run. Not with your own conclusions about the code.
- The main session reviews what comes back (tests green, gate met, questions answered) and keeps the conversation with the user. It does not re-do the subagent's work on Fable.
- A reviewer is never the model that wrote the code in the same session, and is never briefed with the author's reasoning.
- When several coder tasks are independent (two engines, two kits), run them in parallel on separate branches or worktrees.

## Working agreements
- One milestone per branch; the milestone's gate is the merge criterion.
- **Every PR gets an adversarial review before merge.** Run `/review` (it spawns the `adversarial-reviewer` subagent in `.claude/agents/`). Every finding is resolved in the PR's `## Review` section: fixed in a named commit with a test, or declined with a spec citation. A PR with an unresolved finding does not merge. The reviewer reads the code cold; never brief it with your own conclusions.
- **Every PR carries the record of a passed light check of its last commit before merge**, in its `## Light check` section. Keep a PR a draft while you push to it often: GitHub's minutes are few.
- This repository is to be private; the published one (`codetothepoint/countless-worlds`) is public. Only the publish step writes there, by itself, and nothing but the built game goes there. No session asks for, makes or handles its key (`docs/publishing.md`). Any branch's workflow could use the key, so a change under `.github/workflows/` is reviewed for that before it is pushed.
- Commit messages name the spec sections implemented (e.g. `core: mastery §5 stars, §7 revisits`).
- Keep `specs/build-plan.md` checkboxes current in the same commit as the work.
- Do not add time estimates, streaks, daily goals, or notifications to the player; the constitution and `specs/world-map.md` §8 forbid them.

## Environment notes
- `core` builds and tests with a JDK and Gradle alone. The Android modules need the Android SDK (Android Studio on a workstation).
- Python 3 with `pyyaml` and `jsonschema` runs the validators.
