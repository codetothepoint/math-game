# World maps

One file per world that has a drafted town map (`specs/towns-and-stalls.md`). Only world 4 so far.

```
specs/worlds/
  README.md            this file
  world-04.yaml        World 4: towns and their stalls (hand-written)
  generated/
    worlds.json        built by tools/worlds.py; do not edit by hand
```

## A world file
```yaml
world: 4                    # must match the file name
name: River Valley          # the world's name on the map (placeholder)
towns:
  - id: port-ledger         # lowercase slug, unique in the world
    name: Port Ledger
    subject: Big numbers
    blurb: One or two sentences about the place.
    stalls:
      - id: counting-house  # lowercase slug, unique in the world
        name: Counting House
        skill: w04.nbt.place-value-ten-times   # a curriculum skill in this world
        job: What someone needs done.
        decision: The one decision that is the math.
    games:                  # optional: the town's games (specs/town-games.md)
      - id: pigeon-pizza    # lowercase slug, unique in the town's games
        name: Pigeon pizza  # what the player and a screen reader get
        kind: toy           # touch, toy or puzzle
        echoes: pizza-counter   # a stall of the same town, or none (which no stall may be called)
```
Every skill of the world must be exactly one stall. Roads and "open on arrival" are not written here: they come from the curriculum's prerequisites. A town without games leaves `games` out. Every value is a non-empty one-line string, no key appears twice, and any other file name in this folder (a `.yml`, say) is an error rather than ignored.

## What each world is about
The line the star chart shows under a world's name (TS-48), for every world, map or no map. **(proposal)**, written from each world's skills in `specs/curriculum/`. A world without a name of its own is "World 5" and so on.

| World | Name | Line |
|-------|------|------|
| 1 | | Counting, tens and ones, shapes |
| 2 | | Rulers, clocks and coins |
| 3 | | Equal groups, area and graphs |
| 4 | River Valley (placeholder) | Fractions, angles and big numbers |
| 5 | | Volume, decimals and finding a spot on a grid |
| 6 | | Ratios, percents and numbers below zero |
| 7 | | Circles, scale drawings and chance |
| 8 | | Slopes, right triangles and scatter plots |
| 9 | | Equations, parabolas and functions |
| 10 | | Proofs, circles and solid shapes |
| 11 | | Waves, logarithms and complex numbers |
| 12 | | Limits, vectors and spirals |

A town's line on the world map is its `subject`. Where the towns stand is in the world's design folder (`specs/design/world-04/places.md`).

## Build
```
python3 tools/worlds.py          # validate, then write generated/worlds.json
python3 tools/worlds.py --check  # validate, and fail if generated/worlds.json is stale (CI)
python3 tools/test_worlds.py     # the validator's own tests
```
Run it after editing a world file or the curriculum, and commit the generated file. The web harness reads `generated/worlds.json` directly.
