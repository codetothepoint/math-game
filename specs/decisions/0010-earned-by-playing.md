# ADR 0010: A saved game is earned by playing, from the player's own grade

Status: **accepted** — 2027-01-01. Amends ADR 0004 and ADR 0007 (the parent layer goes) and settles what ADR 0009 left open (what opens worlds and roads).

## Context
With two worlds and six towns live, New and Explore did "basically the same thing" (owner, Jan 1, 2027): everything was open in both. He wants "progressive achievement by unlocking new areas of the game as the player builds proficiency with skills", and a player who starts a new game to pick their grade. Until now the specs had a parent set the starting world in a PIN-gated portal, with prizes of their own for milestones. Of that he said: "Forget about the parent set-up with parent-assigned prizes. That's too complicated. Let's remove it from the spec."

## Decision
- New asks the player for their grade, and the saved game starts at that grade's world (`specs/game-flow.md` GF-33).
- In a saved game, towns and later worlds open as the player does well at stalls (`specs/towns-and-stalls.md` TS-62). Explore stays wide open and saves nothing.
- There is no parent portal: no PIN, profiles, prizes, notifications or progress page for adults. Constitution §6 and §9 say what stands in its place.

## Consequences
- `specs/parent-portal.md` and the code that only served it (`core`'s stats) are deleted. They are in the repository's history.
- What is open is worked out from the grade, the towns the player has been in and the stalls they have done well at, and isn't stored. So a rule about what opens can change without touching a saved game.
- Games saved before this keep every place they could reach.
- The mastery model's `startingWorld` is the grade the player picks.
