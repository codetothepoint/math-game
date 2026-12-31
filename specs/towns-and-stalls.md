# Towns and Stalls

Status: **draft v3** — Dec 25, 2026 (v1 and v2 Dec 19). v1 recorded worlds of towns and stalls (ADR 0007). v2, later the same day, adds the four layers of the game and how the player travels at each one, the rules the owner set for every stall, and the first stall to build (ADR 0008). Dec 24: how a stall opens, the optional lessons, sound and music (§5.1), after the owner played the Bakery mockup. v3 adds the player and the people (§1.2), how towns are laid out and moved about in (§3.3), endless rounds under a plain top bar, after he played the newer mockup and walked the sample town, and the shape and the small games hidden in every town (TS-50, TS-51), after he played the live game. The opening, the start menu, saves and the top bar are in `specs/game-flow.md` (**GF-nn**). The look of worlds and towns is in `specs/art-direction.md`. Platform-neutral. Marks such as **(owner, Dec 25)** and **(proposal)** are explained in §5.1. Words follow `specs/glossary.md`. Rule ids (TS-nn) are never reused or renumbered; new ones are added at the end of the numbering, wherever they sit. Where this document and an older spec disagree, this one wins; the older specs carry a banner saying what is superseded.

## 1. The idea in one paragraph
Every grade is a **world** with a **map**, in the spirit of the Super Mario Bros. 3 and Super Mario World overworlds (Monument Valley as a visual reference). On a world's map are **towns**, one per math subject. Each town has **stalls** (shops, buildings), one per skill, and each stall is a small game: someone in the town (maybe a keeper: a storekeeper, a factory manager) needs a job done, and the decision the player makes to do the job *is* the math. **Roads** between towns are prerequisites; they open when the player becomes proficient at the stalls they start from. **Spaceships** at the edge of each world lead, through the **star chart**, to other worlds: moving to the next world is moving to the next grade. The player, a robot called **AST-3R** (§1.2), starts at a world and visits its towns. Players go at their own pace and can reach a place by more than one path. Around the stalls, a town is full of small games and surprises to find (§3.3). It is not one long line.

### 1.1 Rules for every stall
These come from the owner. Dec 19, 2026: the central goal is "to be fun"; math should be "practical", with context for how it is used; "avoid flash cards". Later: "Real maths should cover real-world scenarios or concepts/ideas."
- TS-17: **Fun first.** A stall is a game a player would choose for its own sake (constitution §2).
- TS-18: **Practical.** Every stall is a real-world scenario, or a real math concept or idea, with context for how the math is used, and it teaches the real-world notation (§5). Nothing in a stall happens by magic (`specs/art-direction.md` AD-04).
- TS-19: **No flash cards.** No stall is a flash card. What this means for the older specs' `fluency` engine and speed-based star rules is open (§11).
- TS-61: **Everything on the screen is plain or labeled.** "We need to be very explicit about [what] things are on the screen." "The visuals need to either be intuitively obvious or they need to be clearly labeled." (Owner, Dec 30, for every game in every grade: constitution §12.) He said it of a drawn spool with "12 of 20 yards left" beside it: nothing said yards of what. **(proposal, the rest)** So, in every stall of every world:
  - **A thing looks like what it is**, or its name stands on it or right beside it. A drawing that a player could take for two different things has its name.
  - **A number says what it counts**, in the words a player would use: "Fence left: 12 of 20 yards", never "12 of 20" or "yards left". The number on a thing that plainly carries it, like a price on a tag or a mark on a ruler that says "inches", has said it already.
  - **What can be moved or pressed looks it**, and what can't doesn't. A button says what it does. Nothing drawn like something to use does nothing.
  - **Who the player is and what is wanted** is on the screen before the first move: in the opening line (TS-31), or on a card with the job. It never leans on a story, a rule or a name that only these specs tell.
  - **A label is a name, in one to five words.** It is not an instruction, gives no reason and gives no answer away, so it is no exception to TS-31 or TS-32: play still starts at once, and nothing has to be read through first.
  - **Anything longer is behind a button.** How the job is done is under **Learn how** (TS-33), and where it comes from under **For real?** (TS-57). If a stall can't be played without opening one of them, its screen isn't clear yet.
  - **Checked by people who don't know.** Before a stall is built out, and again before it is merged, the opening screen of each of its levels is shown to someone who has seen nothing else of it, no spec included. They say what each thing is, what each number counts and what the player is there to do. What they get wrong or have to guess is changed on the screen, and somebody new is asked.
  - What is hidden in a place or a pattern (AD-12) is not something the player needs, so it stays unsaid.
  - The stalls built before this rule are held to it in a pass of its own, when the owner says so.

### 1.2 The player and the people
- TS-41: **The player is AST-3R**, said "Aster": a gender-neutral robot on a mission to learn about the worlds. **(owner, Dec 24: "Maybe a gender neutral robot on a mission to learn about these Worlds?", "Robot it is", "I kind of like AST-3R the best")** It is a newcomer everywhere, so being shown how something is done is part of its story. It is the same robot in every world, and specs and copy call it by its name or "it". Its look is `specs/art-direction.md` AD-11. The player steers AST-3R on the star chart, the world map and in towns; inside a stall the player does the job directly (whether AST-3R is seen there is open, §11).
- TS-42: **People are named after mathematicians, scientists and engineers.** "I want the individuals the player meets to be named after mathematicians, scientists, and engineers." **(owner, Dec 24)** This holds for keepers and townspeople alike. A stall's keeper brief says who the namesake is. **(proposal)** The Bakery's Ada is named for Ada Lovelace. One name is enough ("Ada"), the namesake is not a living person, no two people in a world share a name, and the game never quizzes the player on it. Casting still follows `specs/art-direction.md` AD-08.

## 2. Layers

| Layer | Is | Example (world 4) | How the player moves here (§3) |
|-------|----|-------------------|--------------------------------|
| **Universe** | All of the math: every world | The whole game | Spaceship, then pick on the star chart |
| **World** | A grade | World 4, Tessera | Land at the spaceport, then ride to a town |
| **Town** | A subject within that grade | Octus Valley: fractions and decimals | Walk between stalls |
| **Stall** | One skill, played as one game | Bakery: equivalent fractions | The stall's own play, one round at a time |

A **road** joins two towns. It carries one or more prerequisite links, each from a stall in one town to a stall in the other (Octus Valley → Fourfair carries Juice Stand → Science Fair and Juice Stand → Festival Planner). A **round** is one job at a stall. `specs/glossary.md` has one canonical term per layer and the synonyms the game may use for each.

- TS-01: Each skill node in `specs/curriculum/` is exactly one stall. Towns group stalls; they add no skills.
- TS-02: A town's subject is chosen for play, not copied from the Common Core domain. Example: world 4's three angle skills are Common Core *Measurement & Data* but live in the geometry town, Eulerwick, because they play like geometry.
- TS-03: Prerequisites inside a town are paths between its stalls; prerequisites between towns are roads; prerequisites into earlier worlds are the way into the world.

## 3. Travel
The owner (Dec 19, 2026): "the mechanics of Navigating between the towns of a world would be different then navigating the stalls or levels of a town/city." So each layer has its own way of moving. This section fixes the structure only; how each one looks, feels and works in detail is designed later, one layer at a time (§11).

### 3.1 Universe: spaceships and the star chart
- TS-20: **Spaceships** on the outskirts of each world connect it to other worlds.
- TS-21: Reaching a spaceship expands the player's **star chart**, and the player chooses where to go next: any world they have been to before, or the new world they just unlocked. The chart shows all twelve worlds; the others are there to see, not to land on **(proposal)**. The chevron on a world map takes the player up to the chart the same way (GF-21). Until what opens a world is settled (§11), every world that is built can be landed on, in a saved game as in Explore **(proposal)**, as every town that is built can be ridden to (TS-05). (In Explore, any built world can be visited: GF-06.)
- TS-22: From the star chart the player can go back to any world they have been to (TS-21). The world a parent or teacher sets as the starting world is the one the ship waits beside as a new game opens on the chart (constitution §6, GF-04).
- TS-48: On the star chart each world is a small **globe** **(owner, Dec 24, with AD-10)**, labelled with its name. The worlds are spread through a galaxy, and one dashed line joins them all in order **(owner, Dec 25)**. **(proposal, the rest)** How they are laid out and drawn is `specs/design/universe.md`.
  - The chart is laid out wide, whichever way the window is held **(owner, Dec 26)**. In a wide or square window every name can be read as soon as it opens. An upright phone, or a window too small for twelve readable names, shows a part of it, and a finger moves it along (GF-30). A world the player can land on stands out from the rest without being tapped.
  - Two fingers bring the chart closer, and one moves it about. In a wide window neither is needed.
  - Tapping a globe or its name shows its name again and one line on what the world is about (`specs/worlds/worlds.yaml`), with a button to land there if the player can.

### 3.2 World: spaceport, world map, rides
- TS-23: Landing on a world puts the player at its **spaceport**, where they are shown the **world map**. The map is a real 3D place seen from above, with its towns and the roads between them on it (AD-10), drawn as TS-56 says. It is laid out for a wide window (GF-30) and uses all of it, with room between the towns: "We should give that map some breathing room and ensure Aster has room to travel to the destination." **(owner, Dec 26)** A town whose name says what land it is in stands in that land on the map: Octus Valley is in a valley **(owner, Dec 26)**.
- TS-24: The player chooses a town on the world map and **rides** there by some mode of transportation (a train, a boat, a wagon: whatever fits). A ride goes from wherever AST-3R is on the map: from the spaceport to a town, or from one town to another.
- TS-55: **The ride waits, and AST-3R can board it again.** "When Aster rolls back to the dock where the boat dropped them off, they should be able to get back onto the boat and enter world view again. This will let them navigate to another town. This should be a general rule for all the worlds - that Aster can get back on to the main world transport and navigate between towns/cities." **(owner, Dec 26)** **(proposal, the rest)**
  - A ride lets AST-3R off at the town's stop (a landing stage, a platform, a yard) and the player takes over there: nothing walks AST-3R on into town.
  - The ride stays at that stop for as long as AST-3R is in the town, ready to board. Tapping it sends AST-3R to the stop and aboard, and the world map opens with AST-3R at that town. It has a name in the list for keyboards and screen readers like any door (GF-31).
  - When AST-3R comes back to the stop, or lingers there, a pin hops over the ride with "All aboard!".
  - The way aboard is level or a ramp, never a step (TS-43).

### 3.3 Town: walking
- TS-25: Inside a town the player **walks** between its stalls (AST-3R rolls, on wheels). Tapping a place sends AST-3R there by itself; tapping a stall sends it to the stall's door and in **(proposal)**. What is tapped while AST-3R is still coming out of a stall is where it goes once it is out. The way back to the world map is the chevron (GF-21).
- TS-26: The roads to other towns are on the town's **outskirts**.

TS-43 is the owner's rule for every place in the game. TS-44 to TS-46 are what he asked for after walking the first sample of Octus Valley; that they hold for every other town, and wherever else people move about, is a **(proposal)**.
- TS-43: **Accessible everywhere.** "All the areas must show accessible design for AST-3R." Other people use the ramps as well, "but some may need to use the ramps." **(owner, Dec 25)** So:
  - Every place the player can go, every stall's door or counter included, can be reached on wheels, without a step. Where there are steps there is a ramp.
  - **(proposal)** The ramp is part of the main way in, wide and in plain sight, never round the side. AST-3R always uses it.
  - Townspeople use the ramps too: some by choice, and some who need them **(owner, Dec 25)**: people in wheelchairs, walking with a cane, or pushing a pram or a cart **(proposal)**.
  - Main ramps rise about 1 in 12, or less. A bridge or a lane may be a little steeper (the sample town's steepest is 1 in 7) **(proposal)**.
- TS-44: **Everything is solid.** Nobody walks through another person, a wall or a thing, and nobody's drawing cuts into a building. ("Characters were walking through each other and some were clipping into walls. We just need better edge detection in general.") **(owner, Dec 25)** People see each other coming, step aside and find a way round, and nobody stays stuck **(proposal)**.
- TS-45: **Room to breathe, laid out as if it grew.** Buildings and structures have space around them, with gardens, trees and lanes between. "Everything should feel organic and [well] laid out": the town follows its square, its water and its roads, not a grid. **(owner, Dec 25)** Playing it live he still found it "a bit crowded" and asked for "yet more breathing room", so it is better to give a town more land than to fill the gaps in it. It is still small enough that no two neighbouring stalls are more than about ten seconds apart **(proposal)**.
- TS-46: **The outskirts are full of something.** "Farm fields, forests, terrain, or whatever", whatever belongs in that world. **(owner, Dec 25)** The land runs past every edge of the screen in every window shape, so the player never sees where it stops **(proposal)**.
- TS-47: **A town that is alive** **(proposal)**. Townspeople go about their own errands, and tapping one shows their name. None of it is needed to play, and none of it interrupts the player.
- TS-52: **The view turns all the way round.** (Owner, Dec 25: AD-10.) The player never has to turn it: the usual view shows every stall's front, and a town opens in it. **(proposal, the rest)**
  - Wherever the view is, it turns round the middle of the screen **(owner, Dec 26)**.
  - One finger dragged sideways turns it, about a third of the way round for a swipe across the screen, and it runs on a little when let go. Two fingers turn and zoom it too, and move it (TS-54). A touch that hardly moves is still a tap, so turning never sends AST-3R walking. Someone who is new to the town and has neither turned nor moved the view after a while is told once, in a few words, that they can.
  - It stays as the player has turned it for as long as they are in the town. From a keyboard, Shift with the left and right arrows turns it, and the arrows alone walk as the screen shows it.
  - It never turns by itself, except when AST-3R goes in at a door that faces away: then it comes round until the door shows.
  - Under reduce motion it doesn't run on.
- TS-54: **The view moves about without AST-3R.** "I would like to be able to pan around the map (maybe with a two-finger swipe) without moving Aster." **(owner, Dec 26)** Until it is moved, the view goes along with AST-3R, who is in the middle of it. **(proposal, the rest)**
  - Two fingers going the same way move it, and it runs on a little when they let go. A pinch or a twist never moves it, even with the thumb held still, and a swipe that isn't quite level never turns or zooms it. Moved so little that it was a slip of the fingers, it goes back. From a keyboard, Shift with the up and down arrows moves it that way on the screen, which with turning reaches everywhere. With a mouse, a drag with Shift held moves it.
  - It goes a little further than AST-3R could ever stand, and no further, so the land still runs past every edge of the screen (TS-46).
  - Away from AST-3R, a round button in the bottom right corner brings the view back to it, turned as it is. "A re-center button that only appears when you pan away from Aster." **(owner, Dec 26)** It is not there inside a stall.
  - Everything the view shows can be tapped as always. A tap that sends AST-3R somewhere leaves the view where it is, and the view goes along with AST-3R again once AST-3R gets there. Moved again meanwhile, it stays with the player. It comes back by itself when AST-3R is walked from the keyboard, is sent by a place's name, or goes in at a door.
  - Under reduce motion it doesn't run on, and the button brings it back at once.
- TS-50: **A town's layout is a famous shape.** "The town layouts could be famous graphs from Graph Theory (if possible, of course) or other topologies." **(owner, Dec 25)** The stalls (or the pieces of land they share) and the main lanes between them make one graph or other shape worth knowing, and no two towns of a world share one. **(proposal, the rest)** Which shape, and why, is in the world's design folder; Octus Valley's is a cube (`specs/design/world-04/places.md` §3, §4).
  - It is laid over a town that looks as if it grew (TS-45): curved lanes (TS-56) and gardens, never a diagram.
  - Paths between stalls (TS-03) run along its lanes, so that what is learned next is along a lane from what was learned before.
  - Other ways to walk are fine: a square stays open to cross. The shape's own lanes share an edging the others don't have.
  - The towns of a world and the roads between them are not a shape of their own: roads come from the curriculum (TS-07).
- TS-56: **Roads, lanes and the ways to doors are smooth curves that meet.** Every road and lane, and every way to a door, is drawn in Bézier curves, in towns and on world maps alike: "Let's make sure we use these going forward for road/path design." **(owner, Dec 27)** Halflife Hollow is the pattern (`specs/design/world-09/growth/halflife-hollow.md` §3). **(proposal, the rest)**
  - Where one curve goes on into the next, both go the same way there, so no bend has a corner in it, and none is drawn so coarsely that its pieces show.
  - A way leaves a door straight ahead and comes to a road square on. There it opens out: both its sides turn along the road's edge and go on as that edge, and no line runs across a way, there or anywhere else along it. Two roads that join do so with the same rounded corners.
  - Where the line of a road is itself the town's shape, like the Hollow's spiral, it keeps that line, with Bézier curves where a road leaves it. A shape that only says which stalls are joined (TS-50) gives no such leave: its lanes curve like any other.
  - Straight is right where the thing itself is straight or there is no room to bend: a ramp, a bridge, rails, the paving of a quay or a square, a door right by the road. It can't always come in square on, but it opens out and joins the edge in the same way.
  - A curve changes nothing about how wide or how steep a way may be (TS-43).
  - Places built before this rule keep their roads until they are redrawn for another reason. What is added to them follows it.
- TS-53: **No door in a town is locked** **(proposal)**. Once the player can go to a town, every stall built there is open. A path (TS-03) says what helps with what; it never holds anyone back. (The owner: "I don't want one giant linear game", Dec 19.) So:
  - A stall's first challenge level needs only the skills of earlier worlds, wherever its skill allows that. Where it can't (comparing decimals needs reading them first), the pointer below shows from the start.
  - Where a player misses again and again at that first level, and a stall the path comes from is built, the keeper may point to it once, in one short line. It is an offer, and nothing changes if it is passed over.
  - A stall whose path starts at one not yet built is open like any other, and nothing mentions the missing one. Port Myriad needed this: it opened with two stalls whose paths start at the Counting House, which was built later.
  - Roads to other towns, and spaceships, still wait for proficiency (TS-05, TS-14). "Open on arrival" (TS-04) keeps its meaning for them: it says which stalls rest on nothing else in the world.
- TS-51: **Small games and surprises to find.** Lessons happen in the stalls, and math games litter the town around them. **(owner, Dec 25)** They are tiny touches, toys and puzzles that count for nothing, can't be failed and echo a stall where they honestly can. Their rules are `specs/town-games.md`; each town's games are in `specs/games/`.

### 3.4 Stall: the job
- TS-27: Entering a stall, the player is greeted by the job, maybe from a **keeper** (a storekeeper, a factory manager, a baker). That is where the math starts (§5). Whether every stall has a keeper is open (§11).

## 4. The world map
- TS-04: A stall is **open on arrival** when all of its prerequisites are in earlier worlds. World 4 has 9, spread across all 5 towns. Whether a new arrival can ride to all of them depends on an open question (§11).
- TS-05: A road opens when the player meets the proficiency threshold (§7) at the stall it starts from. Roads never close again. For a road with more than one link, whether one link or all of them open it is open (§11). Until what opens a road is settled there, every town that is built can be ridden to **(proposal)**.
- TS-06: There is no single way through. Where the skill graph allows, a stall can be reached from more than one town.
- TS-07: Roads and "open on arrival" are derived from the curriculum's prerequisites by `tools/worlds.py`, never written by hand (§8).

## 5. How a stall plays
Every stall runs the same loop. The player controls its length.

1. **The challenge.** The player sees the job: one short line of text at most (TS-31), and what is asked for, in the scene (the recipe card says 3/4 cup and the only scoop on the bench is the 1/8). They can start at once.
2. **The notation.** The stall shows the real-world notation for the skill on an object in the scene (3/4 on the recipe card, the degree sign on the protractor). Its lesson explains it to a player who wants that (TS-33).
3. **Apply it.** The player does the job using the skill and the notation. Where the answer is an equation, the player writes it on the equation board (`specs/equation-building.md`; whether every stall uses it is open there, §9). Where it is a big whole number, the player sets it on the counter wheels (`specs/counter-wheels.md`) **(proposal)**.
4. **See the result.** The world shows what their work did, played out from exactly what the player entered (EQ-19): the bread rises or falls flat, the ship docks or runs aground. A miss shows up in the world, never as a red X.
5. **More rounds.** As many as the player likes.

- TS-08: Nothing ends a session and nothing blocks leaving. The player can leave a stall at any moment, from any step, with the back chevron at the top left (GF-21), and nothing is lost by it (GF-10).
- TS-09: The notation is on the object in every round, as a reminder. Explaining it is the lesson's job (TS-33).
- TS-10: One decision per job, and that decision is the math. If the player could do the job without the math, the stall is wrong.

### 5.1 Starting, lessons, sound and music
From the owner, Dec 24, 2026, after he and a player of about the right age played the Bakery mockup: "the player at this point needs simple game play with less up-front instructions. If they want to open the lesson, they can. Or, they can just dive in and practice. They may already know how to do the thing and just want to practice. Or they may intuit what to do. A player may also just need a refresher". And: "Again, the game should be fun. So, lessons are optional".

Marks, here and in the rest of this file: **(owner, *date*)** is his decision; **(played, *date*)** is a detail of the mockup he played and likes as a whole, not ruled on by itself; **(proposal)** is his to accept, change or drop.

- TS-31: **Play at once.** A round opens ready to play. The stall may show one short line saying what the player is there to do, and one small animation of the first move. Neither ever blocks the player, and the line fades when they start. **(owner, Dec 24)** A goal with numbers in it that the player has to look back at may stay up until the result **(proposal; the Culture Room's does, CR-45)**. Nothing else has to be read, tapped through or closed before playing, in any round. The names and labels of TS-61 are there to be looked at when they are wanted.
- TS-58: **A goal is in dashes until it is reached.** Where a stall in World 9 writes a number that the player has to make true, right after an equals sign, it isn't true yet. So it is an outline in dashes with the word "goal" beside it, and turns solid gold when the answer is right. After a miss what it really came to stands there instead, in red on white, with what is needed small under it, in every window: "you need 800". A goal that is a rule and not a number (the Seed Bank's) has its whole line in the frame, and after a miss it stays, with what the work really follows in red on white right under it. **(owner, Dec 27, for the Culture Room and the Hollow's other stalls: "Culture Room too")** The gold is the same wherever that number is, on the goal's card and on the drawing.
- TS-32: **A few words after a result.** The world shows the result (step 4); any words with it are a few at most, and nobody has to dismiss them to go on. **(played, Dec 24)**
- TS-33: **Lessons are optional.** Every stall has a lesson on the math it covers, opened with a **Learn how** button that is in view in every round. **(owner, Dec 24)** "The lessons should be a clear button at the top. That shouldn't be buried in a menu. Those should be major features of the levels that a [player] should want to explore." **(owner, Dec 25)** So it is the biggest thing in the top bar (GF-20) and looks worth opening. It never opens by itself and nothing asks the player to open it. Opening it counts for nothing and against nothing: no level, star, threshold or hint **(proposal)**.
- TS-34: **What a lesson is.** A panel of its own that covers the screen, with drawn examples, simple words and simple steps, and not too many of them. **(owner, Dec 24)** One idea to a step. The player can go back, or close it at any step, and the round is exactly as they left it: anything moving in the scene waits. **(played, Dec 24)**
- TS-35: **A lesson never works a round.** Its worked examples are never a round the stall can offer, and never use the pieces its rounds put in front of the player to make an amount, so no step can be copied as an answer. It may show what a single piece of notation means (a half is one of 2 equal parts), since that is what the lesson is for. **(proposal; the lesson the owner played follows it)**
- TS-36: **Learn more.** The end of the lesson has a **Learn more** button, which opens a second, deeper lesson: the proper words for what the player has been using, and the other ways they may see it written ("sometimes it's written like ..."). It is as optional as the first, and TS-33 to TS-35 hold for it. **(owner, Dec 24)** It may show a word or a notation from a later world, since no round needs it (TS-30) **(proposal)**.
- TS-57: **"For real?"** Every new stall has a **For real?** button, which opens a page on where its job comes from in the real world. "Maybe a button to open an explainer of the real-world context. This might be a pattern we want to adopt as problems become more and more abstract (or even explainers for activities of any level!)." "Let's just do it for the Culture Shop now and make it a rule going forward." **(owner, Dec 27)** The stalls built before the rule (Octus Valley's and Port Myriad's) get theirs in a pass of its own, later, when he says so. The first to have one is the Culture Room (`specs/stalls/w09-culture-room.md` CR-61).
  - **It keeps the round clean.** What a job is for in the world goes on that page, so that nothing on the stall's screen is there only to explain why.
  - **The page** is one page over everything, that needs no turning: a question for its heading, three pictures with a few words each, and a line at the foot that ties it to a number of the round. **(proposal)**
  - **It is true.** Each claim on it has a source in the stall's spec, and what is simplified is said there too (AD-04).
  - It is as optional as a lesson: TS-33's "never opens by itself" and TS-34's "the round is exactly as they left it" hold for it. A cross, a tap beside the page, Escape and the phone's own back all close it. Its cross is "Close" to a screen reader. It isn't there while a result plays out.
  - In a window too low for the pictures the page is its words alone, and all of them are there.
  - It is smaller than **Learn how** and stands near the goal or beside Learn how, wherever the window has room, always as big as a finger.
- TS-59: **Every stall has a notepad, and a calculator that fits its grade.** "I think we need to add a calculator widget to each game that a player can quickly pull up and close." "The second widget should be a notepad. A notepad should allow for typing or drawing." "Same widget toggled by the same action positioned in the same location every time." **(owner, Dec 29)** "Plan on adding a calculator that matches the grade to every game, respectively. Let's add a notepad in all games." "Let's go ahead and add these to each level we've built thus far and ensure we have a rule to cover these going forward". **(owner, Dec 30)** A small town game has neither (TG-02): it is a fidget, not a job.
  - **They belong to the game and not to a stall.** There is one notepad and one calculator, drawn over whatever stall is open. A stall never has one of its own, never leaves one out, and never says which it has: that comes from its world's grade (TS-60).
  - **The same place.** Their buttons are in the window's bottom right corner in every stall, 48 dp wide on every screen: the notepad in the corner itself, and the calculator, where there is one, at its left. Submit is at their left or over them, or, in the lowest windows of the Bakery, in the top right corner (EQ-22). They are there in every round until its result plays out, and again in the next round.
  - **The same action.** A tap on its button opens a tool, and another puts it away; so does its cross. Escape and the phone's own back put it away before anything else (GF-22). One is open at a time: opening the other puts the first away. Submit puts away what is open, so that nothing lies over the result.
  - **Nothing in it is lost by putting it away.** What was typed, worked out, written or drawn is there when it is opened again, in the same round and in the next ones, and after the game was closed or the phone put it away. **Both are cleared when the player leaves the stall, and only then**, or by their own clear buttons. "These two widgets should clear only when the player leaves the game (exits the shop/stall)." **(owner, Dec 29)**
  - **It lies over the scene, beside what the player reads.** Every number and rule the round asks the player to use can be read with a tool open, in every window but the smallest (HS-20a), where the tool is dragged by its top edge or put away. The stall says where its tool opens, or leaves it to the game, which finds the place where it hides the least of what is read and worked with. Where it would still cover something the player needs, the stall's things make way for as long as it is open, or the same numbers stand beside the tool.
  - They count for nothing and against nothing, say nothing about whether an answer is right, and take no number from the scene by themselves: reading it is the player's.
- TS-60: **Which calculator.** Schools bring calculators in at grade 6, and what the state's own tests allow is the measure: none to grade 5, a basic one in grade 6, a scientific one in grades 7 and 8, a graphing one from grade 9. This table is the only place that says so, and one function of the game reads a world's grade by it (`web/src/tools/set.ts`):

  | Worlds | Calculator | What it adds |
  | --- | --- | --- |
  | 1 to 5 | none | the notepad alone |
  | 6 | basic | + − × ÷, the point |
  | 7, 8 | scientific | powers, roots and parentheses, in the usual order |
  | 9 to 12 | graphing | draws a rule as a line on a grid |

  Every stall that is built has its world's tools, and one test opens each of them by the list of built stalls, so that a new one is held to TS-59 from its first day.

  Built so far is one calculator, the Hollow's (`specs/stalls/w09-hollow-shops.md` HS-21). It is the scientific one but for a root key, and World 9 has it until there is a graphing one **(proposal)**. Each grade's tests also have a part without a calculator, so a stall whose whole skill is reckoning may only stand in a world where the calculator would not do it for the player; from World 6 on that is checked as each stall is designed. (Source: Washington's OSPI, *Calculator policy for the Smarter Balanced mathematics assessment*.)
- TS-37: **Lessons grow up with the player.** "As the player progresses through the grades, these lessons may become more sophisticated to match the learning level of the player." **(owner, Dec 24)** Each stall's lesson is written for its world's grade (constitution §3). How the panel itself changes from world to world is not designed yet.
- TS-38: **Sounds are soft and unhurried, and they vary.** "In general, the sounds need to be slowed down." "We should have different versions of the same sound that are chosen at random so the game doesn't sound too repetitive." "The more frequent the action, the more options for that sound we'll need so as to keep the overall soundscape fresh". **(owner, Dec 24)** So every action that can happen more than once in a round has several versions of its sound, and an action that happens more often never has fewer versions than one that happens less often. A sound with more than one version never plays the same one twice in a row, and no sound is sped up or cut short to keep pace with the action: sounds ring out over each other instead. A sound that is a musical note keeps its pitch in every version (`specs/town-games.md` TG-41). Each one still starts the moment it is touched off and plays at its natural speed, so "soft" never means late or dragging (after a slower set, he asked: "Are they just playing too slow now?", Dec 24) **(proposal; how many versions each action has and how long a sound lasts is the stall's design)**.
- TS-39: **Music.** "Simple and playful", with "nothing overbearing. It needs to blend in and play on repeat (so nothing too short)." It starts "from the beginning of the level", not with the first move. **(owner, Dec 24)** It sits well under the sound effects, repeats with no gap or jolt, and has sections that vary, two minutes or more before it comes round again **(proposal)**. The music belongs to the whole game: it starts with the player's first touch (a device may allow no sound before that; any tap on the intro or the start menu counts), plays on through every place, round and lesson without starting over, and pauses while the game is not in front **(proposal)**.
- TS-49: **Five tunes, and Off.** "How about 5 different music options. Each option should be unique and different. The \"vibes\" should be chill and calming. But still positive and upbeat. The sound control panel should provide the option to switch between any one of the five options (and off)." **(owner, Dec 24)** The five made so far **(played, Dec 25)**: **Morning Bake** (the first one made, and what a new player hears), **Paper Boats** (a gentle waltz), **Cozy Clouds** (slow and swaying, soft drums), **Island Breeze** (sunny and bouncy) and **Star Drift** (floating bells). The player's pick plays everywhere, so a world, town or stall has no music of its own; whether later worlds bring more tunes is open (§11). Switching fades from one tune to the next.
- TS-40: **Music and sound effects are controlled separately.** "The game should allow the player to control the music independently of the sound effects". **(owner, Dec 24)** The controls are the **Sound** section of the menu (GF-23, GF-24) **(owner, Dec 25)**: for music, a volume and six choices, the five tunes and Off; for sound effects, a volume and an on/off switch **(played, Dec 25)**. Both are on for a new player. Off remembers the last tune, and picking a tune turns the music back on. They are one setting for the whole game, remembered on the device apart from the saved game. The sounds of the place (a crackling fire, the street) count as sound effects **(proposal)**.

## 6. Rounds
- TS-11: Each round is generated at random within the stall's current challenge level, except the fixed rounds of TS-29.
- TS-12: The challenge rises the longer the player stays and the better they do. How each stall measures "better" and how fast it climbs is that stall's design.
- TS-13: Rounds never run out. "The rounds should be random and continue on as long as the player keeps going." No round has a number, and nothing shows which round this is, how many there have been or how many are left. **(owner, Dec 25)**
- TS-29: **Fixed first rounds.** The first time a player reaches a challenge level, its first round is a fixed round that shows that level's mechanics; the rounds after it are random (TS-11), and the challenge rises from there as TS-12 says. A stall may fix a few more rounds where a level needs more instruction, and lists its fixed rounds. A fixed round may give the decision away to teach (an exception to TS-10); such a **teaching round** counts toward no level, star or threshold. (Owner, Dec 22, 2026.)
- TS-30: **No later skill needed.** Every round can be solved with the skills of its own world and earlier worlds. A player who reaches the answer with a later skill (adding unlike fractions in World 4) is not wrong, and the world shows what their answer did as usual. (Owner, Dec 22, 2026.)

## 7. Proficiency and stars
- TS-14: Each stall sets its own **proficiency threshold** for opening the roads that start from it. Examples: a number of rounds right in a row, a number of rounds done within a time window, or something else that suits the game.
- TS-15: Each stall shows up to three **stars** as a proficiency meter. (Where it shows is open: the top bar has no place for it, GF-20, and the Bakery counts its stars without showing them for now, BK-86.) Each stall sets its own requirements for each star. What the stars take, and how they relate to the road threshold, is **not decided yet** (owner, Dec 19: "We don't need to decide the 3-star requirements now").
- TS-16: Thresholds and star requirements are data that belongs to a stall, not rules hard-coded in the map.
- TS-28: The player never sees a threshold, a challenge level or a star requirement as a number, a counter, a streak or a timer (constitution §1; `specs/world-map.md` §8).
- The constitution still holds: no tests, no quizzes, nothing shown to the player that reads as a score or a grade (constitution §1, §4).

## 8. Data
- `specs/worlds/worlds.yaml` holds the name of each of the twelve worlds and the line the star chart shows for it (TS-48).
- `specs/worlds/world-NN.yaml` holds one world's map: its towns (id, name, subject, blurb) and each town's stalls (id, name, skill id, job, decision) and town games (id, name, kind, a toy's or a puzzle's opening line, echoes). See `specs/worlds/README.md`.
- `tools/worlds.py` validates every map against the curriculum (every skill of the world is exactly one stall) and writes `specs/worlds/generated/worlds.json`, which adds the derived `needs`, `leads_to`, `earlier_needs`, `open_on_arrival` and the roads, and lists every world's skills even where no map is drafted yet.
- Worlds 4 and 9 have a map so far. Both are built, World 9 with one town so far, and all eight of its stalls (`specs/build-plan.md` W7, W10); `specs/worlds/world-09.yaml` belongs to its design (`specs/design/world-09/`). `specs/worlds/world-04.yaml` holds what the owner's "Math game: World 4 map" design doc (Dec 19, 2026) says about each town and stall: names, blurbs, jobs and decisions (five decision lines reworded for the copy rule, six stalls' lines rewritten with their designs, and the towns renamed since). The roads and the stalls open on arrival that the doc lists match what `tools/worlds.py` derives. The repo copy is now the source; the doc is a record of the conversation.
- Spaceports, spaceships, transport, keepers, thresholds, stars and each world's and town's look have no data yet. They get fields when they are designed. Which stalls and town games are built is not map data: it is the stall registry (`specs/harness.md` H-20) and the town game registry (`specs/town-games.md` TG-61).

## 9. What this replaces
- `specs/world-map.md` (sites, regions, flags, site sheet, jobs per engine): the structure is replaced by towns, stalls, roads and the travel in §3. Its "what the map never does" rules (§8) still hold.
- `specs/mechanics/engine-build.md`, `engine-manipulate.md`, `recipes/`, `specs/sessions/m3-kickoff.md`: written for the grey-box engine approach the owner dropped ("drop the spike entirely and the sample game we built"). On hold (ADR 0007); a stall may reuse parts of them.
- `specs/build-plan.md` M3–M7: replaced by the web harness track (W0 onward).
- The core loop and stars in `specs/game-design.md`, and stars in `specs/mastery.md` §5: now the stall loop (§5) and a per-stall meter (§7); the mastery model's scoring may still feed the meter, undecided.

## 10. First stall
The owner accepted the **Bakery** in Octus Valley as the first stall to build (Dec 19, 2026: "I like this! This will work."): the recipe needs 3/4 cup of flour and the only scoop left holds 1/8 cup; how many scoops? It is open on arrival, so it needs no road or town logic, and it is where the look and feel and the basic mechanics of stalls get set (`specs/build-plan.md` W1).

## 11. Open questions
Travel (§3), left open on purpose:
- What opens a world's spaceship, and how many a world has.
- Whether worlds before the starting world can be landed on before the player has visited them (the mastery model treats them as assumed and playable, `specs/mastery.md` §6.3).
- Which towns the player can ride to from the spaceport (any town with an open stall, or only along open roads), and whether locked roads and towns show on the map.
- Whether a ride between two towns goes through the world map, along the road from a town's outskirts, or both.
- The mode of transportation in each world. World 4's is a paddle steamer (`specs/design/world-04/places.md`) and World 9's is cable cars (`specs/design/world-09/places.md` §2), both as proposals.
- Whether every stall has a keeper.
- Whether AST-3R is seen inside a stall, and doing what (TS-41).
- Whether the planned layouts of World 4's towns (`specs/design/world-04/places.md` §3, §4) are the ones to build. The owner asked for them in the specs and is still reading their design (Dec 25), so no lane is built from them yet.

Stalls and progress:
- Star requirements and road thresholds per stall (§7); for a road with several links, whether one or all open it (TS-05).
- Whether TS-53 is right: that nothing in a town is locked, and a path only suggests.
- The proposals in §5.1: a lesson counting for nothing (TS-33), what it may show (TS-35), notation from later worlds (TS-36), no version twice in a row (TS-38), the details of the music and its controls (TS-39, TS-40), and those in §1.2 and §3.
- Whether later worlds bring tunes of their own (TS-49).
- What each stall's lesson covers beyond the Bakery's, and how the lesson panel changes with the grade (TS-37).
- How a round feeds the mastery model (`specs/mastery.md` items and levels), if it does.
- What "avoid flash cards" (TS-19) means for the older specs' `fluency` engine (fast recall) and the fluency gate on ★★★ (`specs/mastery.md` §5).

Look (`specs/art-direction.md`):
- World and town settings, and the themes that hold each together. The names of worlds and towns are working names, except Tessera, and Equilibria and its towns (`specs/worlds/README.md`); older specs use others.
