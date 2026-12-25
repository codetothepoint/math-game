# Art Direction

Status: **draft v1** — Dec 19, 2026; AD-09 added Dec 22 and updated Dec 24. The rules every world, town and stall's look follows (ADR 0008). Platform-neutral. How each world and town actually looks is designed one at a time, starting with the first stall (`specs/towns-and-stalls.md` §10); those designs live in `specs/design/`.

## 1. The owner's words
Dec 19, 2026, accepting the Bakery as the first stall: "I want the game to have a distinct aesthetic. Each world should be unique and each town within each world should be unique, but there should be common themes that make a town and a world consistent. The entire game shouldn't have a single "sci fi" or "fantasy" theme, but should be fluid..the one thing I want to avoid is "magic". This is not a game about magic. Real maths should cover real-world scenarios or concepts/ideas."

Dec 20, 2026, on casting the Bakery's keeper: "I really want to ensure there is unexpected representation of characters... I don't just want a bunch of White dudes as the shop keepers. I want to see woman running factory floors, people's of color owning businesses, different people working together, etc."

## 2. Rules
- AD-01: **A distinct aesthetic.** The game has a distinct look of its own.
- AD-02: **Every world is unique.** No two worlds share a setting or a look.
- AD-03: **Every town is unique within its world.** Each town has its own look.
- AD-04: **No magic.** Nothing in the game happens by magic. Every result has a real-world cause the player can follow: the bread rises because the measure was right, the ship docks because the berth was deep enough. Stalls are real-world scenarios or real math concepts and ideas (`specs/towns-and-stalls.md` TS-18).
- AD-05: **Common themes.** A world's towns share themes that make the world feel like one place, and a town has common themes that keep it consistent. Which themes, for each world and town, is designed with that world.
- AD-06: **No single game-wide genre.** The game as a whole is not "sci-fi" or "fantasy". The style is fluid from world to world.
- AD-07: The constitution's rule that sophistication scales with the player still holds (constitution §3): a 1st-grade world and a 12th-grade world look like they belong to different games that share a universe.
- AD-08: **Varied, unexpected casting.** Keepers and workers across the universe show varied, unexpected representation: women running factory floors, people of color owning businesses, different people working together. Every stall's keeper brief states who the keeper is, and a world's set of keepers is checked as a whole so no one kind of person dominates. (Moved here from `specs/design/README.md`.)

- AD-09: **Cartoonish and cute, and maturing with the grade (owner, Dec 22 and 24, 2026).** After playing the first Bakery build (Dec 22): "I'm also not thrilled with the look of the scene and character. I think we're teetering on the uncanny valley. I think we need to revisit the look and feel of the game to be more cartoonish and cute. I'm open to ideas, but I think the pixilated 'painted' look won't cut it." And: "the visual style should be appealing to a player of an age consistent with the grade/world they are playing. The higher the world, the more 'mature' the world appears. This way, a highschool senior could play this game and not feel like they're playing a 'kid's' game." So the painted pixel look (`specs/design/world-04/hearthbake/bakery-art.md`) is not where the Bakery is going.
  - **The Bakery's direction.** After playing the Bakery mockup (Dec 24): "I genuinely like how this mockup looks. It looks playful and fun." And: "Honestly, this might be good enough for the actual build (maybe with a bit more refinement)." That is the direction for the Bakery's look, to be refined: clean, bright cartoon shapes; rounded, chunky props; a plain, sunny room (pale teal wall, cream panelling, red brick oven, warm wood); Ada's face changing with the result; loaves that are funny at a glance; thick rounded lettering, and chalk writing on the board. The owner compared two generated versions (Retro Diffusion) and picked one Ada as "the perfect level of cute without being sacerine": big brown eyes, rosy cheeks, two full hair puffs with flour on one, a yellow collared shirt, a white apron and a red towel over one shoulder. She is to be redrawn from it in clean shapes, not pixels, and the scene made "more of a finished appearance". "I'm cool with sticking to having you draw the characters and scenes, but I'll need to see how you handle the 3D elements we'll face in future levels and the city and world views." So the Bakery's art is drawn in code, by Claude; how towns, worlds and 3D pieces are made, and whether the rest of Hearthbake and World 4 follow this look, is open (§4).
  - **The style matures with the world and grade**, building on AD-07 and constitution §3. The owner, Dec 22: "Let's not do the style ladder yet. But we should make note of this in the specs somewhere." No style ladder (which look for which worlds) is set here.

## 3. Where this changes older specs
- `specs/decisions/0003-world-identities.md`: one identity per world, filled in slots that a tier spec defines, with the tier owning the shared look. Now towns get their own looks too (AD-03), and how much a tier still shares across its worlds is open (§4).
- `specs/game-design.md` *Sophistication tiers*: "Each tier gets its own visual language" and the open question "twelve distinct looks, or five tier looks with per-world variation?" AD-02 and AD-03 answer it: twelve distinct worlds, each with distinct towns.
- `specs/mechanics/tier-adventure.md` §1 (one feel for worlds 3–5), §5 (one map style for the tier) and §6 (Canyon Camp, one look for all of world 4, divided into regions): each world and each town now has its own look (AD-02, AD-03).

## 4. Open questions
- Whether the rest of Hearthbake and World 4 take the Bakery's look (AD-09).
- How the 3D pieces of later stalls, the towns and the world maps are drawn (AD-09).
- The style ladder: how the look matures from world to world so a 12th-grade player doesn't feel they're in a kid's game (AD-09). Not started, on the owner's word.
- The themes that hold each world and each town together, starting with world 4 and Hearthbake.
- How spaceships, spaceports and the star chart look when every world's style is different (they appear in every world).
- Whether a tier still shares anything across its worlds (type, motion rules, interface chrome, sounds), or each world sets all of it.
- What "distinct aesthetic" means in practice: the art pipeline and the tools for making it.
- Where the line falls between a real-world scenario and fantasy: whether imagined creatures (the older specs' "feeding monsters" example for worlds 1–2) fit, as long as nothing happens by magic (AD-04, AD-06).
