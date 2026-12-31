# Art Direction

Status: **draft v2** — Dec 25, 2026 (v1 Dec 19; AD-09 added Dec 22): the 3D places, the player's look, Octus Valley as the owner has seen it, and meaning under everything (AD-12). The rules every world, town and stall's look follows (ADR 0008). Platform-neutral. How each world and town actually looks is designed one at a time, starting with the first stall (`specs/towns-and-stalls.md` §10); those designs live in `specs/design/`.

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
  - **The Bakery's direction.** After playing the Bakery mockup (Dec 24): "I genuinely like how this mockup looks. It looks playful and fun." And: "Honestly, this might be good enough for the actual build (maybe with a bit more refinement)." That is the direction for the Bakery's look, to be refined: clean, bright cartoon shapes; rounded, chunky props; a plain, sunny room (pale teal wall, cream panelling, red brick oven, warm wood); Ada's face changing with the result; loaves that are funny at a glance; thick rounded lettering, and chalk writing on the board. The owner compared two generated versions (Retro Diffusion) and picked one Ada as "the perfect level of cute without being sacerine": big brown eyes, rosy cheeks, two full hair puffs with flour on one, a yellow collared shirt, a white apron and a red towel over one shoulder. She is to be redrawn from it in clean shapes, not pixels, and the scene made "more of a finished appearance". "I'm cool with sticking to having you draw the characters and scenes, but I'll need to see how you handle the 3D elements we'll face in future levels and the city and world views." So the Bakery's art is drawn in code, by Claude. That finished Ada and room are what he then saw in the mockup: "Okay! This looks great! I really like this." (Dec 24)
  - **Octus Valley follows it.** The sample town carries the same bright cartoon shapes and dark outlines outdoors: "This looks amazing and is so far beyond what I imagined." (owner, Dec 24) Whether the rest of World 4 does is open (§4).
  - **The style matures with the world and grade**, building on AD-07 and constitution §3. The owner, Dec 22: "Let's not do the style ladder yet. But we should make note of this in the specs somewhere." No style ladder (which look for which worlds) is set here.
- AD-10: **Places are built in 3D, people are drawn** **(owner, Dec 24, accepting this approach and then the sample town built with it)**.
  - Towns and world maps are real 3D models, simple and chunky, with flat colours and dark outlines, seen from above at one slant, like Monument Valley. A world map keeps one view.
  - **In a town the view turns all the way round** (`specs/towns-and-stalls.md` TS-52). "I feel that we should be able to rotate the view 360° when in the town. The constrained rotation feels restrictive." **(owner, Dec 25)** So everything in a town is finished on all its sides: no building shows a blank wall, a stall with walls has windows and a plain door at the back, and a stall's name can be read from behind as well as from the front **(proposal)**.
  - People in a town are drawn figures standing in the 3D place, so that a keeper looks the same outside as inside the stall. They are drawn from whichever side the view sees.
  - The inside of a stall is a drawn scene, like the Bakery.
  - Math that is itself 3D (boxes, volume, solids) is a 3D object the player turns with a finger, inside a drawn scene. None is built yet.
  - The star chart shows each world as a globe in one galaxy (`specs/towns-and-stalls.md` TS-48, `specs/design/universe.md`).
  - **(proposal)** Where a building, a tree or anything else solid hides AST-3R, its shape shows through in teal dots with a pale edge, so the player never loses it. A town has to move smoothly on the owner's phone; if it doesn't, the countryside is thinned first, never the stalls, the people or the ramps.
- AD-11: **AST-3R.** The owner asked for "a robot suggestive of a dog instead of being a robotic dog directly" and picked its parts from three takes **(owner, Dec 24 and 25)** (`specs/design/world-04/hearthbake/reference/ast-3r.png`):
  - **Body:** a small round teal robot on **two big wheels**, with a low bendy neck. No legs.
  - **Ears:** two floppy ears that hang at rest and lift with its mood.
  - **Face:** a rounded screen with a brass rim and chalk-white eyes and mouth that change with its mood ("The face is great!").
  - **Tail:** short, with a **small light** on the end in place of the star it had ("It might come in handy at some point").
  - **Tank:** a plain cream tank on its back, held by straps of the same teal as the body.
  - **Hubs:** plain circles.
  - **In its ship** (a round white hull with a glass dome), AST-3R is small enough that its wheels stand on the floor and its ears stay inside the glass in every mood **(owner, Dec 25, after seeing them cut through)**.

  **(proposal)** The light glows softly by day and can go dark or shine brighter when a place or a stall needs it. Its name is written on its chest. The look stays clear of other well-known robots, above all white bodies with glowing blue eyes. The name is a wink at Asta, the dog in *The Thin Man*; a web search (Dec 24) found no game, robot or toy spelled the same way, but trademark records haven't been searched, which is worth doing before a store release.
- AD-12: **Maths under everything.** "Everything should be maths inspired and be steeped in deeper meaning (whether the player knows it or not)." **(owner, Dec 25)** A town's layout, a floor's pattern, a tune, a name or a small surprise is chosen for a mathematical idea that is really in it. **(proposal, the rest)** What that means when something is designed:
  - The idea is true, not decoration: sixteen stones are sixteen equal parts, and a layout called a tetrahedron has exactly a tetrahedron's lanes.
  - It is never announced. The game doesn't name it, explain it or ask about it. A player who sees it for themselves has found something, and one who doesn't still has a nice floor.
  - It never costs the player anything. Where it pulls against fun, plain use or access on wheels, those win (constitution §2, TS-43).
  - The design writes the idea down, so that a later change doesn't break it without knowing.

- AD-13: **Nothing cuts through anything (owner, Dec 25).** A drawn thing sits whole on or in what holds it: no part sinks into the ground, a wall or a hull, and no outline breaks off or slides away, from any side it can be seen from.

## 3. Where this changes older specs
- `specs/decisions/0003-world-identities.md`: one identity per world, filled in slots that a tier spec defines, with the tier owning the shared look. Now towns get their own looks too (AD-03), and how much a tier still shares across its worlds is open (§4).
- `specs/game-design.md` *Sophistication tiers*: "Each tier gets its own visual language" and the open question "twelve distinct looks, or five tier looks with per-world variation?" AD-02 and AD-03 answer it: twelve distinct worlds, each with distinct towns.
- `specs/mechanics/tier-adventure.md` §1 (one feel for worlds 3–5), §5 (one map style for the tier) and §6 (Canyon Camp, one look for all of world 4, divided into regions): each world and each town now has its own look (AD-02, AD-03).

## 4. Open questions
- Whether the rest of World 4 takes Octus Valley's look (AD-09).
- The style ladder: how the look matures from world to world so a 12th-grade player doesn't feel they're in a kid's game (AD-09). Not started, on the owner's word. World 9's look is the first one drawn for an older player, and he accepted it for that world (Dec 27, `specs/design/world-09/look.md` §3); it sets nothing for the others.
- The themes that hold each world and each town together, starting with world 4 and Octus Valley.
- How spaceships and spaceports look when every world's style is different (they appear in every world).
- Whether a tier still shares anything across its worlds (type, motion rules, sounds), or each world sets all of it. The top bar and the menu are the same in every world (`specs/game-flow.md` GF-20).
- What "distinct aesthetic" means in practice: the art pipeline and the tools for making it.
- Where the line falls between a real-world scenario and fantasy: whether imagined creatures (the older specs' "feeding monsters" example for worlds 1–2) fit, as long as nothing happens by magic (AD-04, AD-06).
