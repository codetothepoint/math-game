# ADR 0008: Four layers, each with its own way to travel

Status: **accepted** — 2026-12-20. Builds on ADR 0007.

## Context
After the town-and-stall structure (ADR 0007) and the harness (ADR 0006), the owner set out on Dec 19–20, 2026 how the player moves through the game:

- "Outside the level is the town. On the outskirts of the town are roads to other towns. On the outskirts of a world are spaceships that connect to other worlds (grade levels)."
- "I feel that the mechanics of Navigating between the towns of a world would be different then navigating the stalls or levels of a town/city. (We should probably build a synonym list for the different 'levels' of abstraction)."
- "When you reach a spaceship, your star chart expands and you choose where to go next - any world you've been to before or to the new world you just unlocked."
- "When you land on a world, you arrive at a spaceport. From there, you are presented with a map of the world. You choose a town/city and take some mode of transportation to that town. Then, when in a given town, you walk between the stalls/buildings/levels."
- "When you visit a stall, you are greeted [by] a challenge (maybe from a storekeeper or a factory manager or whatever). That's where the math lesson begins."
- "I don't want to design everything all at once." Start with a single stall to set the look, feel and basic mechanics.

Earlier the same day he set the goal for every game: "to be fun", math "practical" with context for how it is used, and "avoid flash cards"; and he dropped the grey-box spike and the sample game built from the engine specs ("drop the spike entirely and the sample game we built").

## Decision
- The game has four layers: **Universe** (all worlds, joined by the star chart), **World** (a grade), **Town** (a subject), **Stall** (a skill, played as one game). A **round** is one job at a stall.
- Each layer has its own way to travel: spaceship and star chart between worlds; spaceport, world map and a ride by the world's transport between towns; walking between stalls in a town; the keeper's job inside a stall. `specs/towns-and-stalls.md` §3 records this as structure only, with the details left open (§10 there).
- `specs/glossary.md` gives one canonical term per layer and per idea, for specs, data and code. The game itself may use the synonyms. "Level" is kept out of specs because it meant three different things.
- Every stall is fun first, practical (a real job, real notation) and never a flash card (`specs/towns-and-stalls.md` TS-25 to TS-27). The `fluency` engine is dropped.
- The engine specs (`specs/mechanics/engine-build.md`, `engine-manipulate.md`, `recipes/`, the mechanics README) move from "on hold" (ADR 0007) to **superseded**: stalls are not built from engines. They stay in the repo for reference, and a stall may borrow an idea from them. `tools/recipes.py` and the Kotlin `core` keep passing as they are.
- Design and build start with one stall. Until the world map, town and star chart are designed, the harness screens stand in for them (`specs/harness.md` §1).

## Consequences
- The next design work is still one stall end to end (build plan W1), now with a keeper.
- Spaceports, spaceships, transport, keepers, thresholds and stars get data fields only when they are designed.
- What opens a world's spaceship, how rides between towns work and how the walk in a town works are open questions in `specs/towns-and-stalls.md` §10.
