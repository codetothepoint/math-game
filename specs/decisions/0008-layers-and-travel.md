# ADR 0008: Four layers with their own travel, art direction, and the first stall

Status: **accepted** — 2026-12-19. Builds on ADR 0007. **Amended by ADR 0009** (2026-12-25): the game's own opening replaces the harness as the way in.

## Context
After the town-and-stall structure (ADR 0007) and the harness (ADR 0006), the owner set out on Dec 19–20, 2026 how the player moves through the game and how it should look:

- "Outside the level is the town. On the outskirts of the town are roads to other towns. On the outskirts of a world are spaceships that connect to other worlds (grade levels)."
- "I feel that the mechanics of Navigating between the towns of a world would be different then navigating the stalls or levels of a town/city. (We should probably build a synonym list for the different 'levels' of abstraction)."
- "When you reach a spaceship, your star chart expands and you choose where to go next - any world you've been to before or to the new world you just unlocked."
- "When you land on a world, you arrive at a spaceport. From there, you are presented with a map of the world. You choose a town/city and take some mode of transportation to that town. Then, when in a given town, you walk between the stalls/buildings/levels."
- "When you visit a stall, you are greeted [by] a challenge (maybe from a storekeeper or a factory manager or whatever). That's where the math lesson begins."
- "I don't want to design everything all at once." Start with a single stall "to establish the look and feel and some of the basic mechanics".
- Earlier: the central goal is "to be fun", math "practical" with context for how it is used, "avoid flash cards".
- On art: "Each world should be unique and each town within each world should be unique, but there should be common themes that make a town and a world consistent. The entire game shouldn't have a single 'sci fi' or 'fantasy' theme, but should be fluid..the one thing I want to avoid is 'magic'. ... Real maths should cover real-world scenarios or concepts/ideas."
- He accepted the Hearthbake Bakery as the first stall: "I like this! This will work."

## Decision
- The game has four layers: **Universe** (all worlds, joined by the star chart), **World** (a grade), **Town** (a subject), **Stall** (a skill, played as one game). A **round** is one job at a stall.
- Each layer has its own way to travel: spaceship and star chart between worlds; spaceport, world map and a ride to a town; walking between stalls in a town; the job, maybe from a keeper, inside a stall. `specs/towns-and-stalls.md` §3 records this as structure only, with the details left open (§11 there).
- `specs/glossary.md` gives one canonical term per layer and idea, for specs, data and code. The game itself may use the synonyms. "Level" on its own is kept out of specs because it meant several things.
- Every stall is fun first, practical and never a flash card (`specs/towns-and-stalls.md` TS-17 to TS-19). What that means for the older `fluency` engine and speed rules is an open question, not decided here.
- `specs/art-direction.md` holds the look rules: every world and every town unique, common themes inside each, no single game-wide genre, no magic.
- The first stall is the **Bakery** in Hearthbake (`specs/towns-and-stalls.md` §10; build plan W1). Until the world map, town and star chart are designed, the harness screens stand in for them (`specs/harness.md`).

## Consequences
- W1 designs the Bakery end to end on paper, then builds it into the harness. It sets the look and feel and the basic mechanics for stalls, and Hearthbake's look.
- Spaceports, spaceships, transport, keepers, thresholds, stars and each world's and town's look get data fields only when they are designed.
- ADR 0003 (one identity per world) is amended: towns get their own looks too, and how much a tier shares across its worlds is open (`specs/art-direction.md` §3–§4).
- The engine specs stay on hold as ADR 0007 says.
