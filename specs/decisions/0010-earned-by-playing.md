# ADR 0010: A saved game is earned by playing, from the player's own grade

Status: **accepted** — 2027-01-01. Amends ADR 0004 and ADR 0007 (the parent layer goes, and roads are no longer derived from prerequisites) and settles what ADR 0009 left open (what opens worlds and roads).

## Context
With two worlds and six towns live, New and Explore did "basically the same thing" (owner, Jan 1, 2027): everything was open in both. He wants "progressive achievement by unlocking new areas of the game as the player builds proficiency with skills", and a player who starts a new game to pick their grade. Until now the specs had a parent set the starting world in a PIN-gated portal, with prizes of their own for milestones. Of that he said: "Forget about the parent set-up with parent-assigned prizes. That's too complicated. Let's remove it from the spec."

## Decision
- New asks the player for their grade, and the saved game starts at that grade's world (`specs/game-flow.md` GF-33).
- In a saved game, towns and other worlds open as the player does well at stalls (`specs/towns-and-stalls.md` TS-62). A road opens by any few stalls of the town before it, never by one particular stall or by anything in an earlier world, which "feels a bit unfair" (owner). Which town leads to which follows the roads drawn on the world map, so what opens a place is what the player sees next to it (TS-07) **(proposal)**; what builds on what is for the keeper's offer (TS-68). Within an open town every stall is open. Explore stays wide open and saves nothing, and is a look round the math: the towns' puzzles and surprises are asleep in it (TG-09).
- The grade opens the start of its own world and nothing else, younger worlds included. The owner: "a player could simply say they are in 12th grade and open the whole game." So changing the grade moves the starting point: what was earned stays, and what only the grade had opened goes back. A younger world opens with the first stall done well in a later one **(proposal)**.
- There is no parent portal: no PIN, profiles, prizes, notifications or progress page for adults. Constitution §6 and §9 say what stands in its place.

## Consequences
- `specs/parent-portal.md` and the code that only served it (`core`'s stats) are deleted. They are in the repository's history.
- A saved game keeps the grade, the stalls done well, the places that were earned and are open for good, and, apart from those, the towns visited in this grade. What else is open is worked out from those, so a rule about what opens can change, or a town be added, and nobody loses a place they had.
- Games saved before this keep every place they could reach.
- The mastery model's `startingWorld` is the grade the player picks.
