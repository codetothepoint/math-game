# Design

Status: **proposal** — Dec 20, 2026. Paper designs for one stall at a time, made before any art is generated. Nothing in this folder is decided until the owner says so; every open choice is listed at the end of each file.

These files sit beside the rules, not inside them:
- `specs/towns-and-stalls.md` says how every stall plays (the loop, rounds, stars as a meter).
- `specs/art-direction.md` (on its way in a separate PR) says what every world and town must look like (unique, consistent, no magic, no single genre).
- This folder applies those rules to a real place: what one world, one town and one stall actually look, sound and play like.

```
specs/design/
  README.md                       this file
  canvas.md                       one scene for every screen shape: plate, core, tray, scaling
  world-04/
    look.md                       World 4 and Hearthbake: palettes, motifs, sound, light
    hearthbake/
      bakery.md                   the Bakery stall: keeper, room, rounds, results, meter
      bakery-art.md               the Retro Diffusion brief, prompts and results by round
      art/round-1/ to round-3/    generated plates, keeper, props, tray pieces and screen mock-ups
    sketches/                     rough SVG sketches (flat colour, not final art)
      palette-board.svg
      hearthbake-street.svg
      keeper-ada.svg
      bakery-room.svg
      scoop-and-pour.svg
      oven-results.svg
```

## Casting (owner's rule, Dec 21, 2026)
Keepers and workers across the universe show varied, unexpected representation. In the owner's words: "I really want to ensure there is unexpected representation of characters... I don't just want a bunch of White dudes as the shop keepers. I want to see woman running factory floors, people's of color owning businesses, different people working together, etc." Every stall's keeper brief states who the keeper is, and a world's set of keepers is checked as a whole so no one kind of person dominates. This belongs in `specs/art-direction.md` once that file is on main.

## How a paper design is used
1. The owner reviews the outline, palette and sketches and answers the open choices.
2. The settled parts move into the stall's data (`specs/worlds/world-04.yaml`) and, where they are rules, into the specs above.
3. Only then does art go to the generator (Retro Diffusion), using the palette and motif list here as the brief. The sketches are layout and intent, not a style to copy.

CLAUDE.md still holds: placeholder art until a stall's play is proven. A paper design is how the play gets proven cheaply.
