# Towns and Stalls

Status: **draft v2** — Dec 19, 2026. v1 recorded worlds of towns and stalls (ADR 0007). v2, later the same day, adds the four layers of the game and how the player travels at each one, the rules the owner set for every stall, and the first stall to build (ADR 0008). The look of worlds and towns is in `specs/art-direction.md`. Platform-neutral. Words follow `specs/glossary.md`. Rule ids (TS-nn) never change meaning; new ones are added at the end of the numbering, wherever they sit. Where this document and an older spec disagree, this one wins; the older specs carry a banner saying what is superseded.

## 1. The idea in one paragraph
Every grade is a **world** with a **map**, in the spirit of the Super Mario Bros. 3 and Super Mario World overworlds (Monument Valley as a visual reference). On a world's map are **towns**, one per math subject. Each town has **stalls** (shops, buildings), one per skill, and each stall is a small game: someone in the town (maybe a keeper: a storekeeper, a factory manager) needs a job done, and the decision the player makes to do the job *is* the math. **Roads** between towns are prerequisites; they open when the player becomes proficient at the stalls they start from. **Spaceships** at the edge of each world lead, through the **star chart**, to other worlds: moving to the next world is moving to the next grade. A character (the player) starts at a world and visits its towns. Players go at their own pace and can reach a place by more than one path. It is not one long line.

### 1.1 Rules for every stall
These come from the owner. Dec 19, 2026: the central goal is "to be fun"; math should be "practical", with context for how it is used; "avoid flash cards". Later: "Real maths should cover real-world scenarios or concepts/ideas."
- TS-17: **Fun first.** A stall is a game a player would choose for its own sake (constitution §2).
- TS-18: **Practical.** Every stall is a real-world scenario, or a real math concept or idea, with context for how the math is used, and it teaches the real-world notation (§5). Nothing in a stall happens by magic (`specs/art-direction.md` AD-04).
- TS-19: **No flash cards.** No stall is a flash card. What this means for the older specs' `fluency` engine and speed-based star rules is open (§11).

## 2. Layers

| Layer | Is | Example (world 4) | How the player moves here (§3) |
|-------|----|-------------------|--------------------------------|
| **Universe** | All of the math: every world | The whole game | Spaceship, then pick on the star chart |
| **World** | A grade | World 4, "River Valley" (placeholder name) | Land at the spaceport, then ride to a town |
| **Town** | A subject within that grade | Hearthbake: fractions and decimals | Walk between stalls |
| **Stall** | One skill, played as one game | Bakery: equivalent fractions | The stall's own play, one round at a time |

A **road** joins two towns. It carries one or more prerequisite links, each from a stall in one town to a stall in the other (Hearthbake → Fairgrounds carries Juice Stand → Science Fair and Juice Stand → Festival Planner). A **round** is one job at a stall. `specs/glossary.md` has one canonical term per layer and the synonyms the game may use for each.

- TS-01: Each skill node in `specs/curriculum/` is exactly one stall. Towns group stalls; they add no skills.
- TS-02: A town's subject is chosen for play, not copied from the Common Core domain. Example: world 4's three angle skills are Common Core *Measurement & Data* but live in the geometry town, Compass Point, because they play like geometry.
- TS-03: Prerequisites inside a town are paths between its stalls; prerequisites between towns are roads; prerequisites into earlier worlds are the way into the world.

## 3. Travel
The owner (Dec 19, 2026): "the mechanics of Navigating between the towns of a world would be different then navigating the stalls or levels of a town/city." So each layer has its own way of moving. This section fixes the structure only; how each one looks, feels and works in detail is designed later, one layer at a time (§11).

### 3.1 Universe: spaceships and the star chart
- TS-20: **Spaceships** on the outskirts of each world connect it to other worlds.
- TS-21: Reaching a spaceship expands the player's **star chart**, and the player chooses where to go next: any world they have been to before, or the new world they just unlocked. Which worlds appear besides those is open (§11).
- TS-22: From the star chart the player can go back to any world they have been to (TS-21). The world a parent or teacher sets as the starting world is where the player begins (constitution §6).

### 3.2 World: spaceport, world map, rides
- TS-23: Landing on a world puts the player at its **spaceport**, where they are shown the **world map**.
- TS-24: The player chooses a town on the world map and **rides** there by some mode of transportation (a train, a boat, a wagon: whatever fits).

### 3.3 Town: walking
- TS-25: Inside a town the player **walks** between its stalls.
- TS-26: The roads to other towns are on the town's **outskirts**.

### 3.4 Stall: the job
- TS-27: Entering a stall, the player is greeted by the job, maybe from a **keeper** (a storekeeper, a factory manager, a baker). That is where the math starts (§5). Whether every stall has a keeper is open (§11).

## 4. The world map
- TS-04: A stall is **open on arrival** when all of its prerequisites are in earlier worlds. World 4 has 9, spread across all 5 towns. Whether a new arrival can ride to all of them depends on an open question (§11).
- TS-05: A road opens when the player meets the proficiency threshold (§7) at the stall it starts from. Roads never close again. For a road with more than one link, whether one link or all of them open it is open (§11).
- TS-06: There is no single way through. Where the skill graph allows, a stall can be reached from more than one town.
- TS-07: Roads and "open on arrival" are derived from the curriculum's prerequisites by `tools/worlds.py`, never written by hand (§8).

## 5. How a stall plays
Every stall runs the same loop. The player controls its length.

1. **The challenge.** The player reads or hears the job, maybe from the stall's keeper ("The recipe needs 3/4 cup. The only scoop left is 1/8 cup.").
2. **The notation.** The stall shows the real-world notation for the skill on an object in the scene (3/4 on the recipe card, the degree sign on the protractor) and teaches it.
3. **Apply it.** The player does the job using the skill and the notation. Where the answer is an equation, the player writes it on the equation board (`specs/equation-building.md`; whether every stall uses it is open there, §9).
4. **See the result.** The world shows what their work did, played out from exactly what the player entered (EQ-19): the bread rises or falls flat, the ship docks or runs aground. A miss shows up in the world, never as a red X.
5. **More rounds.** As many as the player likes.

- TS-08: Nothing ends a session and nothing blocks leaving. The player can leave a stall at any moment, from any step.
- TS-09: The notation is taught in full on the first visit, then kept on the object as a reminder.
- TS-10: One decision per job, and that decision is the math. If the player could do the job without the math, the stall is wrong.

## 6. Rounds
- TS-11: Each round is generated at random within the stall's current challenge level.
- TS-12: The challenge rises the longer the player stays and the better they do. How each stall measures "better" and how fast it climbs is that stall's design.
- TS-13: Rounds never run out.
- TS-29: **The first round of each challenge level is fixed** (owner, Dec 22, 2026): "The first round should always demonstrate the mechanics of the level. Subsequent rounds can (should) add complexity. We also want rounds to be generating randomly. But! The first round should be fixed. Any additional fixed rounds are acceptable if additional instruction is needed." The first time a player reaches a challenge level, its first round is one fixed round that shows that level's mechanics; the rounds after it are generated at random (TS-11) and add complexity. A stall may fix a few more rounds where a level needs more instruction. Each stall lists its fixed rounds.
- TS-30: **A round never needs a later world's skill** (owner, Dec 22, 2026): "I mean, it's not 'wrong'. But let's make sure the problems are all solvable using common denominators. Only at the 5-grade level would uncommon denominators be required to solve the problems." Every round can be solved with the skills of its own world and earlier. A player who uses a later skill to get there (adding unlike fractions in World 4) is not wrong; the world shows what their answer did as usual.

## 7. Proficiency and stars
- TS-14: Each stall sets its own **proficiency threshold** for opening the roads that start from it. Examples: a number of rounds right in a row, a number of rounds done within a time window, or something else that suits the game.
- TS-15: Each stall shows up to three **stars** as a proficiency meter. Each stall sets its own requirements for each star. What the stars take, and how they relate to the road threshold, is **not decided yet** (owner, Dec 19: "We don't need to decide the 3-star requirements now").
- TS-16: Thresholds and star requirements are data that belongs to a stall, not rules hard-coded in the map.
- TS-28: The player never sees a threshold or a star requirement as a counter, a streak or a timer (constitution §1; `specs/world-map.md` §8).
- The constitution still holds: no tests, no quizzes, nothing shown to the player that reads as a score or a grade (constitution §1, §4).

## 8. Data
- `specs/worlds/world-NN.yaml` holds one world's map: its name, its towns (id, name, subject, blurb) and each town's stalls (id, name, skill id, job, decision). See `specs/worlds/README.md`.
- `tools/worlds.py` validates every map against the curriculum (every skill of the world is exactly one stall) and writes `specs/worlds/generated/worlds.json`, which adds the derived `needs`, `leads_to`, `earlier_needs`, `open_on_arrival` and the roads, and lists every world's skills even where no map is drafted yet.
- Only world 4 has a map so far. `specs/worlds/world-04.yaml` holds what the owner's "Math game: World 4 map" design doc (Dec 19, 2026) says about each town and stall: names, blurbs, jobs and decisions (five decision lines reworded for the copy rule). The roads and the stalls open on arrival that the doc lists match what `tools/worlds.py` derives. The repo copy is now the source; the doc is a record of the conversation.
- Spaceports, spaceships, transport, keepers, thresholds, stars and each world's and town's look have no data yet. They get fields when the first stall and the first world map are designed.

## 9. What this replaces
- `specs/world-map.md` (sites, regions, flags, site sheet, jobs per engine): the structure is replaced by towns, stalls, roads and the travel in §3. Its "what the map never does" rules (§8) still hold.
- `specs/mechanics/engine-build.md`, `engine-manipulate.md`, `recipes/`, `specs/sessions/m3-kickoff.md`: written for the grey-box engine approach the owner dropped ("drop the spike entirely and the sample game we built"). On hold (ADR 0007); a stall may reuse parts of them.
- `specs/build-plan.md` M3–M7: replaced by the web harness track (W0 onward).
- The core loop and stars in `specs/game-design.md`, and stars in `specs/mastery.md` §5: now the stall loop (§5) and a per-stall meter (§7); the mastery model's scoring may still feed the meter, undecided.

## 10. First stall
The owner accepted the **Bakery** in Hearthbake as the first stall to build (Dec 19, 2026: "I like this! This will work."): the recipe needs 3/4 cup of flour and the only scoop left holds 1/8 cup; how many scoops? It is open on arrival, so it needs no road or town logic, and it is where the look and feel and the basic mechanics of stalls get set (`specs/build-plan.md` W1).

## 11. Open questions
Travel (§3), left open on purpose:
- What opens a world's spaceship, and how many a world has.
- Whether worlds before the starting world are on the star chart before the player has visited them (the mastery model treats them as assumed and playable, `specs/mastery.md` §6.3).
- Which towns the player can ride to from the spaceport (any town with an open stall, or only along open roads), and whether locked roads and towns show on the map.
- Whether a ride between two towns goes through the world map, along the road from a town's outskirts, or both.
- How the walk in a town works, and how the player leaves a town for the world map.
- The mode of transportation in each world.
- Whether every stall has a keeper.
- Who the player character is, and how they appear in each layer.

Stalls and progress:
- Star requirements and road thresholds per stall (§7); for a road with several links, whether one or all open it (TS-05).
- What opens a stall whose prerequisites are in its own town (a path, TS-03). The proficiency threshold is defined only for roads (TS-14); the Bakery, for one, starts no road, only paths to the Pizza Counter and the Coin Counter.
- How a round feeds the mastery model (`specs/mastery.md` items and levels), if it does.
- What "avoid flash cards" (TS-19) means for the older specs' `fluency` engine (fast recall) and the fluency gate on ★★★ (`specs/mastery.md` §5).

Look (`specs/art-direction.md`):
- World and town settings, and the themes that hold each together. World 4's name "River Valley" is a placeholder; the older tier spec calls it Canyon Camp.
