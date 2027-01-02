# ADR 0009: The published page is the game, built from joined layers

Status: **accepted** — 2026-12-25. What opens worlds and roads, left open here, is ADR 0010. Amends ADR 0008 (the harness no longer stands in for the travel layers) and ADR 0006 (what the page opens).

Amended by ADR 0011: the build harness is in the developer build alone.

## Context
By Dec 25, 2026 the owner had played a mockup of the Bakery's build v2 and walked a sample 3D Hearthbake, both separate from the live page, which still opened the build harness and Bakery v1. He asked to stitch the layers together, "starting from opening the game from the home screen icon": a brief intro, a simple menu with New, Resume and Explore, then the star map. And: "this will be deployed to the actual game page".

## Decision
- The app's address and home screen icon open **the game** (`specs/game-flow.md`): intro, start menu, star chart, world map, town, stall, and back out the same way. The harness (`specs/harness.md`) stays, at its own address, reached from the start menu's About section.
- The first trip that runs end to end is one of each layer: World 4, Hearthbake, the Bakery. Everything else shows as not built yet. Later worlds, towns and stalls join by being added, not by changing the trip.
- As a proposal the owner can still change (`specs/game-flow.md` §4), there is **one saved game**, holding every stall's state. A stall doesn't own storage; it is handed its state and hands it back (GF-28), so the town, Explore and the harness can all open it.
- Places are 3D and people are drawn (`specs/art-direction.md` AD-10). On the web that brings in one runtime library, three.js, loaded only when a 3D place is needed (`specs/platform/web/README.md`).

## Consequences
- Milestone W2 replaces what the live page opens. Bakery v1, its painted art, its speech and its rules go when it ships.
- Anyone with v1's Bakery state keeps it: it becomes the start of their saved game (GF-13).
- The town is the heaviest thing on the page. How smoothly it runs on the owner's phone is checked before anything more is added to it.
- What opens worlds, roads and paths is still open (`specs/towns-and-stalls.md` §11), and nothing in the first trip needs it, because the Bakery is open on arrival. What the first trip does need and the owner hasn't settled (each world's line on the star chart, World 4's ride, Hearthbake's plan and people) is written down as proposals: `specs/worlds/README.md`, `specs/design/world-04/places.md` and `look.md` §3.1.
