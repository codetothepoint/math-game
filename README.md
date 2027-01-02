# Countless Worlds

A math game that carries a player from 1st grade through 12th grade at their own pace. Every step is a game worth playing; progression reflects real understanding. No tests, no quizzes, no worksheets with a skin.

The name is the owner's (`specs/game-flow.md` GF-03). The player's robot is AST-3R, said "Aster".

## Specs
This project is spec-driven. `specs/` is the source of truth.

| Path | What |
|------|------|
| `specs/constitution.md` | Non-negotiable principles |
| `specs/vision.md` | What the game is for, and the galaxies that could someday lie beyond the twelve grades (not planned work) |
| `specs/towns-and-stalls.md` | **Current direction:** the four layers (universe, world, town, stall) and how the player travels at each, the stall loop, roads, stars as a per-stall meter (ADR 0007, 0008) |
| `specs/glossary.md` | One canonical word per layer and idea, with the synonyms the game may use |
| `specs/town-games.md`, `specs/games/` | The small games, toys and surprises to find around a town, outside its stalls |
| `specs/game-flow.md` | The opening, start menu, grade question, saved game, top bar and menu, and moving between places |
| `specs/art-direction.md` | Look rules: unique worlds and towns, common themes, no single genre, no magic, 3D places with drawn people |
| `specs/worlds/` | World town maps as data (worlds 4 and 9 so far), built by `tools/worlds.py` |
| `specs/developer-build.md` | The developer build: everything open, its switches, and how it is kept out of the players' build |
| `specs/harness.md` | The build harness, in the developer build: screens, install, offline |
| `specs/platform/web/` | Everything web-specific (the first build target, ADR 0006) |
| `specs/game-design.md` | Game design document (under review, see its banner) |
| `specs/curriculum/` | Skill graph, as data, worlds 1–12 |
| `specs/mechanics/` | Mini-game engines (on hold) and tier style guides |
| `specs/mastery.md` | Mastery model: evidence, stars, availability, revisits |
| `specs/world-map.md` | Player flow, map, site states, level end (superseded in structure, see its banner) |
| `specs/mechanics/engine-*.md` | Engine specs (`build`, `manipulate` so far; on hold) |
| `specs/mechanics/tier-*.md` | Tier style guides (`adventure` so far, with world 4's identity) |
| `specs/mechanics/recipes/` | Recipes binding nodes to engines, per world (on hold) |
| `specs/platform/android/` | Everything Android-specific |
| `specs/decisions/` | Architecture decision records |
| `tools/curriculum.py` | Validates the skill graph and builds `specs/curriculum/generated/` |
| `tools/recipes.py` | Validates recipes against the curriculum and engine specs; prints coverage |
| `tools/mastery_ref.py`, `tools/test_mastery.py` | Reference implementation of the mastery model and its scenarios |

Run everything: `python3 tools/curriculum.py && python3 tools/recipes.py && python3 tools/test_mastery.py && python3 tools/worlds.py && python3 tools/test_worlds.py`

## Status
Dec 19, 2026: new direction (ADR 0007). Each grade is a world map of towns (subjects) and stalls (skills, each a small game); roads between towns open as the player becomes proficient. The grey-box Android spike was dropped. The first build target is now an installable web app (ADR 0006): a build harness in `web/` with a menu that walks Worlds › Towns › Stalls, published to GitHub Pages, today at https://codetothepoint.github.io/countless-worlds/ (`docs/publishing.md`). Dec 19, 2026 (ADR 0008): the four layers and how the player travels at each (star chart, spaceport and rides, walking, the stall's job), a glossary, art direction, and the first stall to build: the Bakery in Octus Valley. Dec 25, 2026 (ADR 0009): the page is the game itself (milestone W2), from the home screen icon through the start menu, the star chart, World 4's map and Octus Valley to the Bakery and back, with the build harness behind it at `#/build`. Next (milestone W3): sixteen small games to find around Octus Valley.

The Kotlin `core` (curriculum, mastery model, generators; M0–M2) and the Android modules stay in the repo and in CI; native Android and iOS come later from the same specs.

## Web app
```
cd web
npm ci
npm run dev      # local
npm run check    # lint, format, types, unit tests, build, build check
npm run e2e      # browser tests against the build
```
See `specs/platform/web/README.md` and `docs/phone-check.md`.

## License
Copyright © 2026–2027 Scott Flesher. All rights reserved. This is not open source: you may look at it here and play the game. Anything more needs written permission, apart from what GitHub's terms and the law already allow. See [LICENSE.md](LICENSE.md).
