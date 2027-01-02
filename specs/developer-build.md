# The Developer Build

Status: **v1** — Jan 1, 2027. A second build of the game, for the people who make it. Platform-neutral; how the two are built and kept apart on the web is `specs/platform/web/README.md` "The developer build", and why there are two is ADR 0011.

The owner (Jan 1, 2027): "We need 'Developer Mode' that unlocks everything. Basically, I need a way to roam around freely so I can test things out". And: "I feel like we need a separate build. If I ever want to distribute this game widely, I'll want to make it impossible for players to enter Developer mode." "I like the idea of an unlisted developer page." What follows from that is a **(proposal)** where it doesn't say otherwise.

## 1. What it is
- DB-01: **A build of its own.** It is the same game with more round it: the switches of §2 and the build harness (`specs/harness.md`). Nothing in the players' build leads to it, and the players' build has none of its code and none of its words, so there is nothing in there to find. A check that runs before anything is published refuses a players' build that has any **(owner)**.
- DB-02: **It can't be taken for the game.** Its name is "Countless Worlds Dev", "Worlds Dev" under its icon on a home screen (the game's says "Countless", GF-01), its icon is AST-3R at dusk over a band that says DEV, and its start menu has a tag, "Developer build". Both can be on one phone's home screen.
- DB-03: **It leaves the players' game alone.** It has a saved game, a town's games and sound settings of its own. Neither build reads, changes or clears what the other keeps, and neither is ever shown in the other's place, with a network or without.
- DB-04: **It is published together with the players' build**, at an address that nothing links to and that search engines are asked not to list. Whoever has the address can open it, so nothing in it is a secret.

## 2. The switches
The switches are in the game's menu, in a section of their own under the players' sections (GF-24), wherever there is a menu but inside a stall or a town game.
- DB-10: **What is open**, one of three:
  - **Every place**, as it is at first: every world, town and stall that is built, in New and Resume too.
  - **What you earn**: what the saved game has earned, by the players' own rules (`specs/towns-and-stalls.md` TS-62). A town that only a switch had opened hasn't been earned or visited by going there. A saved game begun from the harness has everything open for good (GF-09), so this is for one begun with New.
  - In Explore everything is open whatever these say, so there the menu has only the switch of DB-12.
  - **Starting towns**: the grade's world, and in every world the towns at the start of its roads; everything else lies in fog. Two more switches then say how many **lanterns** are lit on every closed road (none to three) and how many **beacons** for every closed world (none to five). The last one opens the place, as it does for a player (TS-64). Where the world before a closed one isn't built, the beacons are those of the nearest one that is.
- DB-11: **A closed shop in every town**: the second stall of each waits on its first, with its sign out, until the player does well at the first in this build's saved game (TS-53). A new game shows it again. Off at first.
- DB-12: **Puzzles awake in Explore**: what there is to play with in the towns is awake in Explore as well. On at first; off, it sleeps as it does for players (`specs/town-games.md` TG-09).
- DB-13: A switch shows what it does at once: the menu closes (but on the start menu, where there is nothing to see yet), what it opens comes out of the fog before the player's eyes, and what it closes is there when the place has been drawn again. What is played meanwhile counts in this build's saved game by the players' rules, whatever the switches say. They stay as they were left.
- DB-14: The browser tests use it wherever it saves setting up a saved game, and for what no players' game has yet (a closed shop).

## 3. Acceptance (the owner, on his phone)
1. The address opens Countless Worlds Dev, with its tag on the start menu. Installed, its icon can't be mistaken for the game's.
2. New, in any grade: every built world, town and shop can be gone into, and the puzzles and surprises are awake.
3. On Tessera's map, **Starting towns** brings the fog back over Evenwheel, Fourfair and Eulerwick. With three lanterns lit it goes again.
4. **A closed shop in every town** puts a sign out front of one shop in the town, and tapping it says what opens it.
5. The game itself, opened afterwards, has its own saved game just as it was.
