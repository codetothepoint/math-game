# Design

Status: **proposal** — Dec 20, 2026. Paper designs for one stall at a time, made before any art is generated. Nothing in this folder is decided until the owner says so; every open choice is listed at the end of each file.

These files sit beside the rules, not inside them:
- `specs/towns-and-stalls.md` says how every stall plays (the loop, rounds, stars as a meter).
- `specs/art-direction.md` says what every world and town must look like and who is in it (unique, consistent, no magic, no single genre, varied casting).
- This folder applies those rules to a real place: what one world, one town and one stall actually look, sound and play like.

```
specs/design/
  README.md                       this file
  canvas.md                       one scene for every screen shape: plate, core, tray, scaling
  universe.md                     the star chart: where the twelve worlds are in their galaxy, and how it is drawn
  world-04/
    look.md                       World 4 and Octus Valley: palettes, motifs, sound, light, who is there
    places.md                     where things stand: World 4's map, Octus Valley's plan and its games; the shapes
                                  planned for World 4's five towns
    hearthbake/
      bakery.md                   the Bakery stall: keeper, room, rounds, results, meter
      bakery-art.md               the Retro Diffusion brief, prompts and results by round
      reference/                  pictures of the look the owner likes: town, ramp, AST-3R, the Bakery
      art/round-1/ to round-3/    generated plates, keeper, props, tray pieces and screen mock-ups
    port-ledger/
      port-myriad.md              Port Myriad: look, layout and people
      reference/                  pictures of it and its first two stalls
    sketches/                     rough SVG sketches (flat colour, not final art)
      palette-board.svg
      hearthbake-street.svg
      keeper-ada.svg
      bakery-room.svg
      scoop-and-pour.svg
      oven-results.svg
  world-09/
    look.md                       World 9, Equilibria: the idea, what its towns share, colours, what is hidden
    places.md                     its map, its ride, and the shapes of its five towns
    reference/                    a picture of the world map
    growth/
      halflife-hollow.md          Halflife Hollow, the lab town: look, layout and people
      reference/                  pictures of the town and of its first stall, the Culture Room
```

## Casting (owner's rule, Dec 20, 2026)
The owner's casting rule is now `specs/art-direction.md` AD-08: varied, unexpected representation across keepers and workers, stated in every keeper brief and checked across each world's set of keepers.

## How a paper design is used
1. The owner reviews the outline, palette and sketches and answers the open choices.
2. The settled parts move into the stall's data (`specs/worlds/world-04.yaml`) and, where they are rules, into the specs above.
3. Only then does art go to the generator (Retro Diffusion), using the palette and motif list here as the brief. The sketches are layout and intent, not a style to copy.

CLAUDE.md still holds: placeholder art until a stall's play is proven. A paper design is how the play gets proven cheaply.
