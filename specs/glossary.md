# Glossary

Status: **v1** — Dec 19, 2026; the equation board terms added Dec 22; lessons, and the written equation, Dec 24; the player, the way in, the top bar and the town games, Dec 25. One canonical word for each part of the game, for specs, data and code (ADR 0008). The owner asked for a synonym list for the layers of the game; this is it.

## How to use it
- Specs, data files and code use the **canonical term** only. If two words could name the same thing, the one in the first column wins.
- What the player sees and hears may use any of the **synonyms**, whatever suits the world's setting (a stall can be a bakery, a factory, a lighthouse).
- **Avoid** lists words that mean something else here, or meant something else in older specs.
- Older specs (those with a "Superseded", "On hold" or "Under review" banner) use some of these words differently. Where they disagree, this glossary and `specs/towns-and-stalls.md` win.
- **Exception:** `specs/mastery.md` and the Kotlin `core` still define and use *item*, *level*, *band* and their own state names (available, reach, locked). They keep those terms until they are reworked for stalls; how a round maps onto them is open (`specs/towns-and-stalls.md` §11).

## The four layers

| Canonical term | What it is | Synonyms (player-facing) | Avoid |
|----------------|-----------|--------------------------|-------|
| **Universe** | The top layer: every world and the star chart that joins them | | "galaxy", which is a part of it |
| **World** | One grade (world 4 is 4th grade), with its own map and setting | planet, grade | "level" |
| **Town** | One math subject within a world, a place on the world map | city, village, port, subject | "region", "site" (older specs) |
| **Stall** | One skill, played as one game, inside a town | shop, building, workshop, booth, level, game | "site", "job" for the place itself |

A **galaxy** is a family of related worlds, drawn together on the star chart. It groups worlds and is not a layer of its own. There is one, the worlds of the twelve grades (`specs/design/universe.md`); others are an idea for someday (`specs/vision.md` §3).

## Moving between layers

| Canonical term | What it is | Synonyms | Avoid |
|----------------|-----------|----------|-------|
| **Star chart** | Where the player chooses the next world: any world that is open to them (TS-62) | star map, galaxy map | |
| **Spaceship** | A ship on the outskirts of a world. Reaching it expands the star chart | ship, rocket | |
| **Spaceport** | Where the player lands on a world. The world map opens from here | landing field, dock | |
| **World map** | The map of one world, shown at the spaceport: its towns and the roads between them | map, overworld | "site map" |
| **Ride** | Going to a town chosen on the world map, by some mode of transportation (train, boat, wagon, whatever fits) | trip, journey | |
| **Road** | Joins two towns that are next to each other on the world map (`specs/towns-and-stalls.md` TS-07). Opens once the player has done well at enough stalls of the town it starts from (TS-05) | route, rail line, river, bridge | "trail" (older specs) |
| **Link** | A prerequisite between two stalls in different towns of a world (`specs/towns-and-stalls.md` TS-03). It opens nothing; the keeper's offer goes by it (TS-68) | | "road" |
| **Path** | A prerequisite link between two stalls in the same town (`specs/towns-and-stalls.md` TS-03). It suggests an order and locks nothing (TS-53) | street | "road"; "lane", which is the ground, not the link |
| **Lane** | A way on the ground between places in a town. Where a town has a shape (TS-50), its main lanes make it. Every path runs along one | street, alley | "path", "road" |
| **Outskirts** | The edge of a town, where its roads leave | edge of town, town gate | |
| **Walk** | Moving between stalls inside a town | stroll | |

## The player and the way in
From `specs/game-flow.md` and `specs/towns-and-stalls.md` §1.2 (Dec 25, 2026).

| Canonical term | What it is | Synonyms | Avoid |
|----------------|-----------|----------|-------|
| **AST-3R** | The player's character, a robot, said "Aster" (TS-41). "The player" still means the person playing | Aster | "avatar", "hero"; "he" or "she" |
| **Townspeople** | Everyone in a town who isn't a keeper (TS-42, TS-47) | people, folk | "NPC" |
| **Intro** | The brief animation when the game is opened (GF-02) | | "splash screen" |
| **Start menu** | The screen after the intro: New, Resume, Explore (GF-03) | title screen | "menu" on its own; "Home" (a harness screen) |
| **Menu** | The panel behind the hamburger button, in sections, for controlling the game (GF-23). In `specs/harness.md`, the harness's own **Menu control** is a different thing | settings | |
| **Top bar** | The chevron, Learn how (in a stall) and the menu button (GF-20) | | |
| **Chevron** | The back button at the top left: one place out (GF-21) | back | "Leave", "exit" |
| **Saved game** | What New starts and Resume goes back to (GF-09) | my game | "profile" |
| **Explore** | A look round the math: visiting any town and trying any stall that is built, with nothing saved and the puzzles and surprises asleep (GF-06, TG-09) | | |
| **Asleep** | In Explore, a touch, toy, puzzle or prank that waits for the player's own game (TG-09) | locked, closed, disabled | "closed" (a place in the fog, or a shop with its sign out) |
| **Earned** | Of a town or a world: open for good because of how well the player has played, whatever their grade (TS-62) | unlocked | the grade's start, which goes with the grade |
| **Developer build** | The second build of the game, with everything open, its switches and the build harness (`specs/developer-build.md`, ADR 0011) | developer mode, debug | the players' build |

## Around a town
From `specs/town-games.md` (Dec 25, 2026).

| Canonical term | What it is | Synonyms | Avoid |
|----------------|-----------|----------|-------|
| **Town game** | Anything to play with in a town outside its stalls: a touch, a toy, a puzzle or a prank (TS-51, TG-01) | surprise, secret | "Easter egg" in specs; "stall", "level", "lesson" |
| **Tiny touch** | A town game that is one thing reacting to a tap or to being rolled over, in the town itself; one with very many small parts leans in (TG-20) | | |
| **Toy** | A town game to fiddle with, with no end to reach. The view leans in | | |
| **Puzzle** | A town game with an end to reach, which can always be reached. The view leans in | | "problem", "test" |
| **Prank** | A town game that is a small, kind story set off among the townspeople, played in the town itself (TG-32 to TG-39) | mischief | |
| **Dare** | The one line with which a town's child tells the player of a prank (TG-33) | | "quest", "mission" |
| **Echo** | The honest link between a town game's math and a stall's. Never stated in the game (TG-05) | | "teaches" |
| **Shape** | The famous graph or other form a town's lanes make (TS-50) | layout | |

## Inside a stall

| Canonical term | What it is | Synonyms | Avoid |
|----------------|-----------|----------|-------|
| **Keeper** | A character who may run a stall and give the player the job (whether every stall has one is open) | shopkeeper, baker, manager, foreman, captain | "teacher" |
| **Job** | What needs doing at a stall, in the stall's own words. The stall loop's first step calls it the challenge | request, task | "question", "problem", "test" |
| **Decision** | The one choice per job that is the math | | |
| **Notation** | The real-world way the math is written (3/4 on a recipe card, ° on a protractor), shown on an object in the scene | | |
| **Round** | One job, from the ask to the result in the world | try, turn | "item", "level" (older specs) |
| **Fixed round** | A round set in advance, not generated: the first round of each challenge level, and any others a stall fixes to teach (`specs/towns-and-stalls.md` TS-29) | | |
| **Teaching round** | A fixed round that gives the decision away to teach; it counts toward no level, star or threshold (TS-29) | | |
| **Opening line** | The one short line a round may open with (TS-31), and every town toy and puzzle does (TG-27). Never blocks play. A stall's stays until Submit; a toy's or puzzle's fades when the player starts | | "instructions" |
| **Lesson** | A stall's optional picture explanation of its math, a panel over the screen, opened with **Learn how** (TS-33) | | "tutorial", "help"; a stall or a round is never a lesson |
| **Learn more** | The button at the end of a lesson, and the deeper lesson it opens: proper words and other ways of writing (TS-36) | | |
| **Sound effect** / **Music** | The two kinds of sound, each with its own controls (TS-40). A **tune** is one of the pieces of music the player can pick (TS-49). The sounds of the place count as sound effects | | "score" for music |
| **Result** | What the player's decision does in the world (the bread rises or falls flat) | outcome | "score", "wrong" |
| **Challenge level** | How hard the stall's current rounds are. Rises over time (`specs/towns-and-stalls.md` TS-12) | | "band" (older specs), "difficulty" in player copy |

## The equation board
From `specs/equation-building.md` (Dec 22 and 24, 2026).

| Canonical term | What it is | Synonyms | Avoid |
|----------------|-----------|----------|-------|
| **Equation board** | Where the player builds their answer as an equation, along the bottom of the screen | board | "tray" (v1's row of objects), "answer box" |
| **Card** | One piece of notation in a pile or in the player's hand. A drop writes what it holds into the equation; no card stays on the board | tile | "chip" (a folded sub-expression, later) |
| **Scalar card** | A card holding a value: a number, a fraction, later a variable. It fills a slot | number card | |
| **Operator card** | A card such as `+` that extends the equation where it is dropped, writing its operator and new slots | | |
| **Value** | A number written in a slot, from a scalar card | | "card", once it is written |
| **Slot** | An open place in the equation, shown as a blank | blank | "box", "gap" |
| **Snap point** | A place on a value or slot where an operator can join. Never drawn: the equation opens there while an operator card is near | merge point | |
| **Pile** | A stack of one card. A scalar pile is a tool really in the scene; an operator pile is part of the board | | "deck", "hand" |
| **Given** | Written on the board by the round; the player can't pull it off | | |
| **Submit** | The green button that sends the equation into the scene | | "check", "grade" |
| **Template** | A saved equation or part of one, kept in the player's notebook and reused as a pile (later) | | |

## The counter wheels
From `specs/counter-wheels.md` (a proposal, Dec 26, 2026).

| Canonical term | What it is | Synonyms | Avoid |
|----------------|-----------|----------|-------|
| **Counter wheels** | A row of wheels, one a place, on which the player sets a whole number | counter, wheels | "dial", "keypad" |
| **Docket** | The sheet beside them where the job is written in real notation | order, slip | "worksheet" |
| **Part** | At Warehouse Floor, one of the rectangles the player's chalk lines cut a floor into | | "partial product" in play (it is in the deeper lesson) |
| **Lift** | At Loading Dock, one pull of the crane, which gives every truck the same | | "turn", "try" |

## Progress

| Canonical term | What it is | Synonyms | Avoid |
|----------------|-----------|----------|-------|
| **Proficiency threshold** | The stall's own rule for when the player **does well** there, which counts toward opening the town's roads (for example, rounds right in a row: TS-14). Never shown to the player as a counter, streak or timer (TS-28). A path has none (TS-53) | | "pass mark", "test" |
| **Stars** | A stall's proficiency meter, up to three (TS-15) | | "grade", "score" |
| **Open** | A stall, road or town the player can go to now. What is open in a saved game is TS-62. Its opposite is **locked** | unlocked | |
| **Open on arrival** | A stall all of whose prerequisites are in earlier worlds (`specs/towns-and-stalls.md` TS-04) | | |
| **Skill** | A node in the curriculum graph (`specs/curriculum/`). Each skill is one stall, now and then two (TS-01) | node | "lesson" |
| **Grade** | What New asks the player for (GF-33). It says which world the ship waits beside and which places are open | | "starting level" |
| **Fog** | What lies over every place the player can't go to yet: the land round a town (TS-63), and a world on the star chart (TS-67). It stands for what isn't known yet, and learning clears it (TS-69) | | "mist", "dust" |
| **Lantern** | One of the lights at a closed road, a place for every stall that it takes, lit by doing well at one (TS-63). It stands for understanding | | "star", "counter" |
| **Beacon** | On a closed world's card, one light for each town of the world before it, lit by doing well at a stall there; a younger world has a single one, for any stall further on (TS-65). The card calls the row of them **hyperspace beacons** | | "lantern" for these |

## Words to keep out of specs
- **Level**, on its own. It meant an engine's set of items in the older specs and could also mean a stall, a world or a challenge level. Use the canonical term ("challenge level" is one). The player may still hear "level" for a stall.
- **Site, region, trail, flag, band, item.** Terms of the site-and-engine design (`specs/world-map.md`, `specs/mechanics/`), outside the exception above.
- **Test, quiz, score, wrong.** Forbidden in anything the player sees (constitution §1, CLAUDE.md copy rule), and confusing in specs.
