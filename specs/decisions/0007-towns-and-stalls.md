# ADR 0007: Worlds of towns and stalls replace the site-and-engine design

Status: **accepted** — 2026-12-19. **Amended by ADR 0008** (2026-12-19): the four layers and travel, the glossary, art direction and the first stall are added, and ADR 0003 is amended (towns get their own looks). Everything else below still stands, but for the parent layer, which ADR 0010 takes out, and for roads, which are the world map's own by ADR 0010 and no longer derived from prerequisites.

## Context
The first Android spike (grey-box tiles, never pushed) was "shockingly lame" in the owner's words: the specs defined tracking, rewards and skins but not play, and the action was not the math. On Dec 19, 2026 he dropped it ("drop the spike entirely and the sample game we built") and set a new direction:

- Each grade is a world with a map, in the style of Super Mario Bros. 3 and Super Mario World (Monument Valley as a reference).
- Universe (math) > World (grade) > Town (subject) > Stall (skill, game).
- Roads between towns are prerequisites and open once requisite skills are mastered. Not "one giant linear game": players explore and reach places by different paths.
- A stall's loop: read or hear the challenge, learn the real-world notation, apply it, see the result, play rounds for as long as you like, leave at any point.
- Rounds are random and grow harder over time. Each stall sets its own proficiency threshold for opening roads.
- Stars stay, as a per-stall proficiency meter whose requirements differ by game and are not decided yet.

## Decision
- `specs/towns-and-stalls.md` is the spec for this structure and the stall loop.
- World maps are data in `specs/worlds/world-NN.yaml`, validated against the curriculum by `tools/worlds.py`. Each skill is exactly one stall; roads are derived from prerequisites.
- The curriculum (`specs/curriculum/`), the constitution, ADRs 0002–0005, and the parent layer stand unchanged.
- Superseded or on hold, flagged with a banner at the top of each file, not deleted:
  - `specs/world-map.md` — superseded in structure (sites, regions, flags, site sheet); its never-do rules (§8) stand.
  - `specs/mechanics/engine-build.md`, `specs/mechanics/engine-manipulate.md`, `specs/mechanics/recipes/` — on hold; written for the engine-per-level approach.
  - `specs/mechanics/tier-adventure.md` — on hold for identity and level-frame parts; tier tokens may be reused.
  - `specs/sessions/m3-kickoff.md` — superseded.
  - `specs/build-plan.md` M3–M7 — on hold; the web track W0 replaces them for now.
  - Stars in `specs/game-design.md` and `specs/mastery.md` §5 — under review; stars become a per-stall meter.

## Consequences
- The next design work is one stall, end to end, inside the web harness (ADR 0006).
- `core` stays valid code for the curriculum and mastery model; whether its scoring feeds the per-stall meter is an open question.
