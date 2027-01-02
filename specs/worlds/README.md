# World maps

The names of the twelve worlds, and one file per world that has a drafted town map (`specs/towns-and-stalls.md`). Worlds 4 and 9 so far, and both are built, world 9 with one of its towns.

```
specs/worlds/
  README.md            this file
  worlds.yaml          every world's name and what it is about (hand-written)
  world-04.yaml        World 4: roads, towns, their stalls and their games (hand-written)
  world-09.yaml        World 9: roads, towns and their stalls (hand-written)
  generated/
    worlds.json        built by tools/worlds.py; do not edit by hand
```

## A world file
```yaml
world: 4                    # must match the file name; the world's name is in worlds.yaml
roads:                      # the ones the world map draws, each with the town that it opens from (TS-07)
  - { from: hearthbake, to: cogsworth }
towns:
  - id: port-ledger         # lowercase slug, unique in the world
    name: Port Myriad
    subject: Big numbers
    blurb: One or two sentences about the place.
    opens_after: 4          # optional: how many stalls of the town before it open this one (TS-62); 3 where it is left out
    stalls:
      - id: counting-house  # lowercase slug, unique in the world
        name: Counting House
        skill: w04.nbt.place-value-ten-times   # a curriculum skill in this world
        job: What someone needs done.
        decision: The one decision that is the math.
        after: another-stall   # optional: closed until the player does well at this stall of the same town (TS-53); none is today
    games:                  # optional: the town's games (specs/town-games.md)
      - id: pigeon-pizza    # lowercase slug, unique in the town's games
        name: Pigeon pizza  # what the player and a screen reader get
        kind: toy           # touch, toy, puzzle or prank
        opening: Swipe to slice for every pigeon, then ring   # a toy's or a puzzle's opening line (TG-27), never a touch's: 8 words at most, no mark at its end
        echoes: pizza-counter   # a stall of the same town, or none (which no stall may be called)
        dare: Bet you can't fill the whole square with bubbles.   # a prank only, and only where a child dares the player (TG-33): 12 words at most
```
Every skill of the world must be one stall. A second stall of the same skill and the same town has `shares: <the first one's id>` (TS-01). The one that `after` names is open itself. A stall that builds on the skill names only the first one in its `needs`, and only the first one names it in its `leads_to`: that of the second is empty. The order of the towns in the file decides which comes first where a rule needs one (TS-62, TS-63). A road joins two different towns, no two towns have two, and each town is at the start of one or can be come to along them. Links between towns and "open on arrival" are not written here: they come from the curriculum's prerequisites. A town without games leaves `games` out. Every value is a non-empty one-line string, no key appears twice, no two worlds share a name (nor two towns of a world, nor a town and its world), and any other file name in this folder (a `.yml`, say) is an error rather than ignored.

## The names
Names are shown to the player and used in the specs. Nothing else rests on them: files, folders, ids and saved games go by a world's number and a town's id, and an id keeps its first form when a name changes (Octus Valley's id is `hearthbake`). So a new name is a change to `worlds.yaml` or `world-NN.yaml`, a run of `tools/worlds.py`, and the words of the live specs and guides; code and tests read it from the data. Decision records (`specs/decisions/`), superseded specs and early sketches keep the names of their day. The World 4 map's folder (`river-valley/`) and its id in a saved game (`valley`) also keep theirs: they mean Tessera's map, not Octus Valley.

**World 4 is Tessera.** "Tessera is perfect! I think this has a nice ring to it. Let's keep it." **(owner, Dec 25)** It is Greek for four, and the word for one tile of a mosaic: a piece of a whole. **World 9 is Equilibria**, with its five towns: "These work" **(owner, Dec 26)**. For the towns he asked for "a touch of geology along with the maths terms. I like "-bluff", "-bute", etc". The rest are **working names**: "These new names work for now. Some still need a bit [of] workshopping, but we can revisit the names as we build." **(owner, Dec 25)** Each hides something true of the place (`specs/art-direction.md` AD-12), and for a world "the name needs to feel grand and large" **(owner, Dec 25)**.

| World | Name | What is hidden in it |
|-------|------|----------------------|
| 1 | Tally | Counting by marks |
| 2 | Halfpast | Telling the time (half past itself is a World 1 skill; clocks go on in World 2) |
| 3 | Arraya | An array: equal rows |
| 4 | **Tessera** | Four, and one tile of a mosaic |
| 5 | Cartesia | Cartesian coordinates |
| 6 | Zeroshore | Zero as a shoreline: numbers above it and below it |
| 7 | Roundabout | Circles |
| 8 | Hypotenuse Heights | The long side of a right triangle |
| 9 | **Equilibria** | Equilibrium: an equation says that two sides balance |
| 10 | Elementa | Euclid's *Elements* |
| 11 | Imaginary Isles | Imaginary numbers |
| 12 | Asymptopia | Asymptotes: lines a curve comes as close to as you like |

| Tessera's town | Id | What is hidden in it |
|----------------|----|----------------------|
| Octus Valley (the owner's own) | `hearthbake` | Eight: it has eight stalls, and its round floor is cut into twice eight parts |
| Port Myriad | `port-ledger` | A myriad, ten thousand: a hundred hundreds. Napier's Landing is the place in it where the boats tie up |
| Evenwheel | `cogsworth` | A ring of cogs turns only if there is an even number of them |
| Fourfair | `fairgrounds` | Four tents that need four colors |
| Eulerwick, said "Oiler-wick" | `compass-point` | Euler, whose walk along every lane works here |

| Equilibria's town | Id | What is hidden in it |
|-------------------|----|----------------------|
| Balance Bluff | `equations` | Both sides of an equation balance |
| Vertex Falls | `quadratics` | The vertex of a parabola, where it turns over |
| Domain Mesa | `functions` | The domain of a function: what may go in |
| Halflife Hollow | `growth` | Half-life: the time in which half of something fades away |
| Outlier Butte | `data` | An outlier, a reading far from the rest; the butte stands far from the rest |

The towns' shapes are `specs/design/world-04/places.md` §3 and `specs/design/world-09/places.md` §3. What each world is about, the line the star chart shows for it, is `about` in `worlds.yaml` **(proposal)**.

A town's line on the world map is its `subject`. Where the towns stand is in the world's design folder (`specs/design/world-04/places.md`, `specs/design/world-09/places.md`).

## Build
```
python3 tools/worlds.py          # validate, then write generated/worlds.json
python3 tools/worlds.py --check  # validate, and fail if generated/worlds.json is stale (CI)
python3 tools/test_worlds.py     # the validator's own tests
```
Run it after editing a world file or the curriculum, and commit the generated file. The web harness reads `generated/worlds.json` directly.
