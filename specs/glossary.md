# Glossary

Status: **v1** — Dec 20, 2026. One canonical word for each part of the game, for specs, data and code (ADR 0008). The owner asked for a synonym list for the layers of the game; this is it.

## How to use it
- Specs, data files and code use the **canonical term** only. If two words could name the same thing, the one in the first column wins.
- What the player sees and hears may use any of the **synonyms**, whatever suits the world's setting (a stall can be a bakery, a factory, a lighthouse).
- **Avoid** lists words that mean something else here, or meant something else in older specs.
- Older specs (those with a "Superseded" or "On hold" banner) use some of these words differently. Where they disagree, this glossary and `specs/towns-and-stalls.md` win.

## The four layers

| Canonical term | What it is | Synonyms (player-facing) | Avoid |
|----------------|-----------|--------------------------|-------|
| **Universe** | The whole game: every world and the star chart that joins them | galaxy | "game" for this layer |
| **World** | One grade (world 4 is 4th grade), with its own map and setting | planet, grade | "level" |
| **Town** | One math subject within a world, a place on the world map | city, village, port, subject | "region", "site" (older specs) |
| **Stall** | One skill, played as one game, run by a keeper inside a town | shop, building, workshop, booth, level, game | "site", "job" for the place itself |

## Moving between layers

| Canonical term | What it is | Synonyms | Avoid |
|----------------|-----------|----------|-------|
| **Star chart** | The universe screen. Shows the worlds the player has visited and any world just unlocked; the player picks where to go | star map, galaxy map | |
| **Spaceship** | A ship at the edge of a world. Reaching it opens the star chart | ship, rocket | |
| **Spaceport** | Where the player lands on a world. The world map opens from here | landing field, dock | |
| **World map** | The map of one world: its towns, the roads between them, the spaceport and spaceships | map, overworld | "site map" |
| **Ride** | Going from the spaceport or one town to another town, by the world's transport (train, boat, wagon, whatever fits the setting) | trip, journey | |
| **Road** | A link between a stall in one town and a stall in another, drawn between the two towns. Opens when the stall it starts from reaches its proficiency threshold | path, route, rail line, river, bridge | "trail" (older specs) |
| **Outskirts** | The edge of a town, where its roads leave | edge of town, town gate | |
| **Walk** | Moving between stalls inside a town | stroll | |

## Inside a stall

| Canonical term | What it is | Synonyms | Avoid |
|----------------|-----------|----------|-------|
| **Keeper** | The character who runs a stall and gives the player the job | shopkeeper, baker, manager, foreman, captain | "teacher" |
| **Job** | What the keeper needs done: the challenge, in the stall's own words | challenge, order, request, task | "question", "problem", "test" |
| **Decision** | The one choice per job that is the math | | |
| **Notation** | The real-world way the math is written (3/4 on a recipe card, ° on a protractor), shown on an object in the scene | | |
| **Round** | One job, from the keeper's ask to the result in the world | try, order, turn | "item", "level" (older specs) |
| **Result** | What the player's decision does in the world (the bread rises or falls flat) | outcome | "score", "wrong" |
| **Challenge level** | How hard the stall's current rounds are. Rises as the player stays and does well | | "band" (older specs), "difficulty" in player copy |

## Progress

| Canonical term | What it is | Synonyms | Avoid |
|----------------|-----------|----------|-------|
| **Proficiency threshold** | The stall's own rule for opening the roads that start from it (for example, rounds right in a row) | | "pass mark", "test" |
| **Stars** | A stall's proficiency meter, up to three. What each star takes is set per stall and not decided yet | | "grade", "score" |
| **Open** | A stall the player can play now | | "unlocked" in specs (fine in player copy) |
| **Open on arrival** | A stall whose prerequisites are all in earlier worlds, so it is open the moment the player lands | | |
| **Skill** | A node in the curriculum graph (`specs/curriculum/`). Each skill is exactly one stall | node | "lesson" |
| **Starting world** | The world a parent or teacher sets for the player to begin in | | |

## Words to keep out of specs
- **Level.** It meant an engine's set of items in the older specs and could also mean a stall, a world or a challenge level. Use the canonical term. The player may still hear "level" for a stall.
- **Site, region, trail, flag, band, item.** Terms of the superseded site-and-engine design (`specs/world-map.md`, `specs/mechanics/`).
- **Test, quiz, score, wrong.** Forbidden in anything the player sees (constitution §1, CLAUDE.md copy rule), and confusing in specs.
