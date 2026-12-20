# Towns and Stalls

Status: **draft v1** — Dec 19, 2026. Records the owner's new direction for how the game is organized and played (ADR 0007). Platform-neutral. Where this document and an older spec disagree, this one wins; the older specs carry a banner saying what is superseded.

## 1. The idea in one paragraph
Every grade is a **world** with a **map**, in the spirit of the Super Mario Bros. 3 and Super Mario World overworlds (Monument Valley as a visual reference). On a world's map are **towns**, one per math subject. Each town has **stalls** (shops, buildings), one per skill, and each stall is a small game: someone in the town needs a job done, and the decision the player makes to do the job *is* the math. **Roads** between towns are prerequisites; they open when the player becomes proficient at the stalls they start from. Moving to the next world is moving to the next grade. Players go at their own pace and can reach a place by more than one path. It is not one long line.

## 2. Hierarchy

| Level | Is | Example (world 4) |
|-------|----|-------------------|
| **Universe** | All of the math | The whole game |
| **World** | A grade | World 4, "River Valley" (placeholder name) |
| **Town** | A subject within that grade | Hearthbake: fractions and decimals |
| **Stall** | One skill, played as one game | Bakery: equivalent fractions |
| **Road** | A prerequisite link between stalls in different towns | Juice Stand (Hearthbake) → Science Fair (Fairgrounds) |

- TS-01: Each skill node in `specs/curriculum/` is exactly one stall. Towns group stalls; they add no skills.
- TS-02: A town's subject is chosen for play, not copied from the Common Core domain. Example: world 4's three angle skills are Common Core *Measurement & Data* but live in the geometry town, Compass Point, because they play like geometry.
- TS-03: Prerequisites inside a town are paths between its stalls; prerequisites between towns are roads; prerequisites into earlier worlds are the way into the world.

## 3. The map
- TS-04: A stall is **open on arrival** when all of its prerequisites are in earlier worlds. World 4 has 9, spread across all 5 towns, so a new arrival can start anywhere.
- TS-05: A road opens when the player meets the proficiency threshold (§6) at the stall it starts from. Roads never close again.
- TS-06: There is no single path. Where the skill graph allows, a stall can be reached from more than one town.
- TS-07: Roads and "open on arrival" are derived from the curriculum's prerequisites by `tools/worlds.py`, never written by hand (§7).

## 4. How a stall plays
Every stall runs the same loop. The player controls its length.

1. **The challenge.** The player reads or hears the job ("The recipe needs 3/4 cup. The only scoop left is 1/8 cup.").
2. **The notation.** The stall shows the real-world notation for the skill on an object in the scene (3/4 on the recipe card, the degree sign on the protractor) and teaches it.
3. **Apply it.** The player does the job using the skill and the notation.
4. **See the result.** The world shows what their work did: the bread rises or falls flat, the ship docks or runs aground. A miss shows up in the world, never as a red X.
5. **More rounds.** As many as the player likes.

- TS-08: Nothing ends a session and nothing blocks leaving. The player can leave a stall at any moment, from any step.
- TS-09: The notation is taught in full on the first visit, then kept on the object as a reminder.
- TS-10: One decision per job, and that decision is the math. If the player could do the job without the math, the stall is wrong.

## 5. Rounds
- TS-11: Each round is generated at random within the stall's current challenge level.
- TS-12: The challenge rises the longer the player stays and the better they do. How each stall measures "better" and how fast it climbs is that stall's design.
- TS-13: Rounds never run out.

## 6. Proficiency and stars
- TS-14: Each stall sets its own **proficiency threshold** for opening the roads that start from it. Examples: a number of rounds right in a row, a number of rounds done within a time window, or something else that suits the game.
- TS-15: Each stall shows up to three **stars** as a proficiency meter. Each stall sets its own requirements for each star. What the stars take, and how they relate to the road threshold, is **not decided yet** (owner, Dec 19: "We don't need to decide the 3-star requirements now").
- TS-16: Thresholds and star requirements are data that belongs to a stall, not rules hard-coded in the map.
- The constitution still holds: no tests, no quizzes, nothing shown to the player that reads as a score or a grade (constitution §1, §4).

## 7. Data
- `specs/worlds/world-NN.yaml` holds one world's map: its name, its towns (id, name, subject, blurb) and each town's stalls (id, name, skill id, job, decision). See `specs/worlds/README.md`.
- `tools/worlds.py` validates every map against the curriculum (every skill of the world is exactly one stall) and writes `specs/worlds/generated/worlds.json`, which adds the derived `needs`, `leads_to`, `earlier_needs`, `open_on_arrival` and the roads, and lists every world's skills even where no map is drafted yet.
- Only world 4 has a map so far.

## 8. What this replaces
- `specs/world-map.md` (sites, regions, flags, site sheet, jobs per engine): the structure is replaced by towns, stalls and roads. Its "what the map never does" rules (§8) still hold.
- `specs/mechanics/engine-build.md`, `engine-manipulate.md`, `specs/sessions/m3-kickoff.md`: written for the grey-box engine approach the owner dropped. On hold; a stall may reuse parts of them.
- `specs/build-plan.md` M3–M7: replaced by the web harness track (W0 onward).
- Stars in `specs/game-design.md` and `specs/mastery.md` §5: now a per-stall meter (§6 here); the mastery model's scoring may still feed it, undecided.

## 9. Open questions
- World and town themes: one setting per world or one per town. World 4's name "River Valley" is a placeholder; the older tier spec calls it Canyon Camp.
- Star requirements and road thresholds per stall (§6).
- Which town to design in depth first (Port Ledger has the clearest jobs; Hearthbake is the most kid-relatable).
- Which games Melody plays on her own, to help pick the first town.
