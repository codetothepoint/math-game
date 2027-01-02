# Game Flow

Status: **v1, built** — Dec 25, 2026; what it says about town games was added later that day and is built in milestone W3. The grade question and what a saved game keeps open were added on Jan 1, 2027 (GF-33, GF-34; milestone W14). How the player gets from the home screen icon to a round at a stall and back out again: the opening, the start menu, the saved game, the top bar, the menu, and moving between places. Platform-neutral; the web specifics are in `specs/platform/web/README.md`. Built in milestone W2 of `specs/build-plan.md`, on the game's real page, not a demo (owner, Dec 25: "to be clear, this will be deployed to the actual game page").

What each place is and how the player moves inside it is in `specs/towns-and-stalls.md`; how places and people look is in `specs/art-direction.md`. This file is what joins them.

Marks: **(owner, *date*)** is the owner's decision; **(played, Dec 25)** is a detail of the Bakery mockup, which he played and likes as a whole ("I like the recent adjustments to the level") but has not ruled on by itself; **(proposal)** is his to accept, change or drop.

## 1. The trip
The owner (Dec 25, 2026): "I'd like to see the all layers come together starting from opening the game from the home screen icon. I feel like we need a brief intro animation. Nothing too crazy. Then we land on a simple menu with options to start a "new" game and one to "resume". There should also be an option to "explore" which takes you straight to the star map and lets you choose where to go."

| Place | Going in | The back chevron goes to |
|-------|----------|--------------------------|
| **Intro** (GF-02) | The game is opened from its icon | (no chevron; a tap skips it) |
| **Start menu** (GF-03) | The intro ends | (no chevron) |
| **Grade question** (GF-33) | **New** | The start menu |
| **Star chart** (TS-20 to TS-22, TS-48, TS-65 to TS-67) | A grade picked, **Explore**, or the chevron from a world map | The start menu |
| **World map** (TS-23, TS-24) | Landing on a world picked on the star chart, or going aboard a town's ride (TS-55) | The star chart |
| **Town** (TS-25, TS-43 to TS-47) | The ride to a town picked on the world map | The world map |
| **Stall** (`specs/towns-and-stalls.md` §5) | AST-3R goes in at its door | The town, outside the same door |
| **Town game**, a toy, a puzzle or a touch that leans in (`specs/town-games.md`) | AST-3R stops beside it and the view leans in | The town, beside the game |

## 2. The opening
- GF-01: **The icon opens the game.** Opening the game from its home screen icon goes to the intro, then the start menu. **(owner, Dec 25)** The icon is AST-3R with its tail light on **(proposal)**.
- GF-02: **The intro is brief**: "Nothing too crazy." **(owner, Dec 25)** **(proposal)** At most about 4 seconds. The icon's small light is left alone in the dark, other lights join it as stars, and it turns out to be AST-3R's tail light; the picture opens out onto the start menu. It has no words to read. A tap or a key skips it, from half a second in. It plays when the game is opened fresh, not when it is brought back to the front. The start menu loads behind it; on a slow start the light stays on until the menu is ready (GF-26). Under the platform's reduce-motion setting there is no intro.
- GF-03: **The start menu** is simple: **New**, **Resume** and **Explore**. **(owner, Dec 25)** Above them is the game's name, and the menu button (GF-23) is in its corner. Nothing else is on it. The name shown is **AST-3R**, a working title **(proposal)**.

## 3. New, Resume and Explore
- GF-04: **New** starts a new saved game **(owner, Dec 25)**. It asks for the player's grade (GF-33) and then stops at the star chart. "I would like for no auto navigation to occur. Just drop Aster at the star chart and let the player decide which world to go to when they are ready." **(owner, Dec 27)** The ship waits there, beside the world of that grade. Nothing flies, lands or opens by itself, and the first world can be any that is open (TS-62). The same holds after that: "Let the player go where they want." **(owner, Dec 26)** **(proposal, the rest)** On a world map, whoever has been in no town yet sees one line at the top, "Where to first? Tap a town", until a town is tapped. The new game is saved as soon as a grade is picked, so closing it before the first landing resumes at the star chart.
  - If there is already a saved game, New asks first: "Start a new game?", "Your saved game will be gone.", with **Keep my game** (first, and the one the back gesture picks) and **Start new**. Start new goes on to the grades, and the old game is replaced only once one of them is picked: going back from there keeps it. With no saved game, New goes straight to the grades.
  - Starting new doesn't clear what was found and left half done in a town's games (`specs/town-games.md` TG-31).
- GF-33: **Which grade.** "When a player starts a new game, they should be able to choose a starting level. Basically, we need some sort of selector that lets the player indicate their grade." **(owner, Jan 1, 2027)** The screen asks **"What grade are you in?"** and has all twelve to tap. Each reads "Grade 4 - Tessera": the grade, then the name of its world. A grade whose world isn't built is grayed out. **(owner, Jan 1)** **(proposal, the rest)**
  - A gray one can't be picked, and a line under them says why: "The gray ones aren't built yet." Another says "You can change it later, in the menu on the star chart."
  - The grade says where the ship waits, and which places are open (TS-62). It changes nothing inside a stall, and it stays on the device (ADR 0004).
  - In a wide window the twelve stand in three columns, in order along each row, and in a narrow one in two or in one. In a window too low for all of them they scroll.
  - Explore doesn't ask. Its ship waits beside Tessera.
- GF-34: **Changing it** **(owner, Jan 1, that it can be changed; proposal, the rest)**. In a saved game the star chart's menu names the player's grade and has a **Change** button (GF-24), which opens the same screen with that grade marked. Another grade sends the ship to its world, along the route (TS-66), and what is open follows the new grade. Nothing the player has done is lost: every stall keeps its state, and every place they have been in or earned stays open (TS-62). Going back, or picking the same grade, changes nothing.
- GF-05: **Resume** goes back to the saved game, where the player left it. **(owner, Dec 25)** **(proposal, the rest)** No intro trip: inside a stall, the stall opens with its round as it was (GF-10) and its town outside the door. If a building stands now where AST-3R was left, it starts beside it. The button names the place under it ("Octus Valley, Bakery"). With no saved game it is shown greyed and does nothing.
- GF-06: **Explore** goes straight to the star chart, where the player chooses where to go. **(owner, Dec 25)** It "shouldn't track progress. Instead, it lets the player just roam where they please", any grade included: "Nothing wrong with jumping way ahead and seeing what math is like at future grades." **(owner, Dec 25)** **(proposal, the rest)**
  - Every world is shown, and anything built can be visited: nothing is locked, and doing well opens nothing (`specs/towns-and-stalls.md` TS-62).
  - A stall or a town game (`specs/town-games.md`) opened this way starts as it does for a new player and plays normally, but Explore never reads or changes the saved game or what the towns' games keep (TG-31).
  - What is done in Explore lasts while Explore does, so leaving a stall and going back in finds it as it was (GF-10). Going back to the start menu, or closing the game, ends Explore and forgets it all. Only the sound settings stay, because they belong to the device (TS-40).
- GF-07: **A place that isn't built yet** says so and stays closed, in every way in **(proposal)**. A world or town shows its name, one line on what it is about (`specs/worlds/worlds.yaml`), and "Not built yet" in place of the button that goes there. A stall that stands in the town but has no game yet can be visited: its keeper greets AST-3R and a card says the same. A stall with no building yet isn't shown in the town at all. Nothing about it looks broken or like the player's fault.

## 4. The saved game
All of this is a **(proposal)**; the owner asked for New and Resume (GF-04, GF-05).
- GF-08: **One saved game** on the device. It never leaves the device (ADR 0004).
- GF-09: **What it holds:**
  - a version number;
  - the player's grade (GF-33);
  - the stalls where they have done well (TS-14), the worlds and towns that are open for good (TS-62), and which of all these they haven't been shown yet (TS-64);
  - where the player is: the star chart, and the world the ship is beside; or a world map and the spot on it (the spaceport or a town); or a town, and the stall AST-3R is inside there, if any;
  - for each town visited, where AST-3R last stood and faced, so that going in again from its own landing stage finds it there. A ride to a town ends at its landing stage instead;
  - each stall's own state, as that stall's spec lists it (the Bakery: BK-90), its unfinished round included (GF-10).

  A game saved before there was a grade question, or begun outside New (GF-13, `specs/harness.md` H-24), says no grade. The first time it is read it gets the grade of the world the player is in (on the star chart, grade 4), and everything that was built when the question came is open in it for good, so nobody loses a place they could reach: Worlds 4 and 9, World 4's five towns and Halflife Hollow. A stall that already has its second star counts as done well, and nothing is announced.

  A game saved when Octus Valley was the only town says no town: it is there. One that names no world on a map is on World 4's. A world, a town or a spot that this version of the game hasn't got is never a reason to set a saved game aside: the player starts at the nearest place there is, at that world's spaceport where the world is built, and every stall's state is kept.

  It does not hold the sound settings, a town's games (TG-31), or whether a menu, a lesson or a town game was open. A player who closes the game inside a town game resumes beside it.
- GF-10: **An unfinished round comes back as it was**: the same round, with what the player had written on the board. This holds for Resume and for going back into a stall. A stall may say when an unfinished round is put away instead (the Bakery: on a later day, BK-140). A round already submitted is finished: its result was saved at Submit, and the player comes back to the next round.
- GF-11: **Saving is automatic and silent.** The game is written when the player arrives anywhere, when a round is submitted, when something in a town game changes, when the game goes out of front, and every couple of seconds while something has changed. Nothing asks the player to save or tells them it happened. Places passed on the way out are the exception: going back out to the world map and the star chart doesn't change where the saved game says the player is, so Resume goes back to where they last played, not to the star chart every time. What is in the notepad and the calculator is saved with the stall the player is in, and is gone from the saved game as they leave it (HS-22b).
- GF-12: **A saved game that can't be read** is never silently lost: it is kept aside under a backup name (a later one takes the place of an earlier one), and the start menu shows as it does with no saved game. The same goes for the games of a town: they are kept aside and start fresh, and the saved game is not touched.
- GF-13: **Play from before.** Someone who played the Bakery in the harness before the start menu existed has a stored Bakery state and no saved game. Each time the app starts, whatever it opens on (the game or the harness), and before anything else can make a saved game, it looks: if there is neither a saved game nor a backup of one (GF-12), and that state is there, it makes a saved game from it: AST-3R in Octus Valley's square, and the Bakery's state read as BK-91 says. The old state is left where it was, and with a saved game there it is not read again.
- GF-14: **A stall that was taken out of the game** leaves nothing behind in a saved game: what it kept is dropped, without a word. A player who was inside it is in its town, at the door of the stall that has its place now, and everything else is as it was. So far that is the Vine Wall in Halflife Hollow, which made room for the Glass Studio.

## 5. The top bar and the menu
- GF-20: **The same corners everywhere.** Top left, the back chevron; top right, the menu button. A town game that fills the screen has only those, and between them its opening line until the player starts (`specs/town-games.md` TG-27), and a round **?** beside the menu button if it is one that needs a page on how it goes (TG-29). In a stall, the lesson button **Learn how** (TS-33) is between them, bigger than either, in words, and a stall that has **For real?** (TS-57) may have it and the round's goal there too. Nothing else is in the bar: no round numbers, count, level or stars. The bottom right corner of a stall is its notepad's and its calculator's (TS-59). (Owner, Dec 25, on the numbered bubbles the mockup had there: "I think those are vestigial.") Where the window is so short that a stall puts Submit in the top right corner (EQ-22), the menu button sits just to its left. **(owner, Dec 25: that a stall has a plain chevron, a clear Learn how at the top and a hamburger menu button; played, Dec 25: where each one sits; proposal: the same corners in every other place)**
- GF-21: **The back chevron.** "There should also be an [easy] to see back button allowing the player to return to the town. The back button should simply be a left pointing chevron." **(owner, Dec 25)** It goes one place out, as §1's table says, from any step of anything (TS-08). It never asks "are you sure", because nothing is lost (GF-11). The platform's own back gesture does the same; on the start menu it leaves the game **(proposal)**.
- GF-22: **Back closes what is open first** **(proposal)**. If the menu, a question, a lesson, a town game's **?** page (TG-29), a place's card or one of a stall's tools (TS-59) is open, the chevron, Escape and the back gesture close that and go nowhere. A lesson lies over an open tool and goes first. While a lesson covers the screen, its own close button stands in for the top bar.
- GF-23: **The menu controls the game, never the play.** The menu button is a hamburger that opens a panel made of sections. "A sound panel should be one of the sections of the menu. There will be others." "The menu items should only control the game - not control the game play." **(owner, Dec 25)** So the menu never holds a lesson, a hint, a round, a challenge level or the way out of a stall. Those are on the screen where the player plays.
- GF-24: **How the menu opens and closes** **(played, Dec 25)**. The panel drops from its button, which turns into an X. The X or a touch anywhere outside closes it. In a stall that touch also does what it would have done, so the round stays live behind it; the chevron is the exception, in a stall as everywhere else: with the menu open it only closes the menu (GF-22). The sections, in order:
  1. **Sound**, everywhere: TS-40.
  2. **Grade**, on the star chart of a saved game only: GF-34.
  3. **About**, on the start menu only **(proposal, until the game is released)**: the version, and a button to the build harness (`specs/harness.md`), so the owner can still reach every world, town and stall from the installed game.

## 6. Moving between places
- GF-25: **Short, and skippable** **(proposal)**. Every move has a small animation that shows where the player is going: a landing, a ride, a door. The landing and the ride take a few seconds at most and a tap hurries them; the player never waits on an animation that could have been skipped. Under reduce motion each one becomes a quick fade.
- GF-26: **Loading** **(proposal)**. Each place starts loading while the player is still in the one before it, so that most moves don't wait. Where one does wait, a small turning wheel shows. If a place can't load, the game says so in words with a **Try again** button, and the player can still go back. A second failure opens the whole page afresh, which a saved game comes back from; in Explore, whose place isn't saved, it only tries again, and going back to the start menu opens the page afresh. Never a blank or broken screen (H-42).
- GF-27: **One place at a time** **(proposal)**. A place that is left stops everything it started: its timers, its drawing and any sound that would go on by itself. A short sound already playing rings out (TS-38), and the music plays on (TS-39). A stall, or a town game that has leaned in, sits inside its town: the town rests while it is open and is as the player left it when they come out.
- GF-28: **A stall and the game around it** **(proposal)**. The top bar, the menu, the notepad and the calculator (TS-59), the sounds and the saved game belong to the game; the round belongs to the stall.
  - The game opens a stall with its stored state (or none) and its unfinished round (or none).
  - The game tells an open stall when the menu opens and closes (which pauses nothing, GF-24), when the game goes out of front and comes back to the front, and when it is about to be left (so that a lifted piece goes back first, EQ-08).
  - The stall tells the game when its state or round has changed, which sounds to play, that the player has met its threshold (TS-14) or keeps missing at its first challenge level (TS-68), that a result has played out (TS-64), where the top bar's pieces go on its layout, what **Learn how** opens, and whether a lesson is open (so that back closes it first, GF-22).
  - The game hands a stall its tools, and the stall says how high Submit is, the colors of its town, and when they are there: not beside a result. Nothing in the stall changes for one that is open. It never sees what is in them.
  - A town game that leans in passes the same things, without a round, a lesson or Learn how (`specs/town-games.md` TG-62).
  - Nothing else passes between them. So a stall opens the same way from the town, from Explore and from the build harness (H-24), and a new stall needs only its registry entry (H-20) to stand behind its own door.

## 7. Every screen
- GF-30: **Landscape first.** "In general, I think we should favor landscape view. The game should work on portrait view, but should really be designed for landscape on a bigger screen." **(owner, Dec 26)** **(proposal, the rest)**
  - Every screen is designed for a wide window on a bigger screen: an open folding phone or a tablet held sideways (`specs/platform/target-screens.md`). A folded phone held sideways comes next. Where shapes want different things, the wide one decides.
  - It then works in every other window shape, upright included: everything can be read, reached and touched, nothing is cut off, and a window that turns or unfolds in the middle of something goes on where it was. An upright window may show less at once, such as part of a map that a finger moves. The Bakery's own layouts are BK-74 and BK-76.
  - No screen asks the player to turn the device.
- GF-31: Touch targets are at least 48 × 48 dp and keep clear of camera cutouts and the gesture bar (H-31, H-34). Everything that can be tapped on a map can also be reached by keyboard and screen reader, by name. Townspeople, whose tap only shows their name (TS-47), are read out together instead of one by one.
- GF-32: Everything works offline after the first load (H-41), except a tune that hasn't been fetched yet, which stays silent until it has.

## 8. Acceptance (the owner, on his phone)
1. Tapping the icon plays the intro and lands on the start menu, with New, Resume and Explore. A tap skips the intro.
2. With no saved game, Resume is greyed. New asks what grade you are in: Grade 4 - Tessera and Grade 9 - Equilibria can be tapped, and the other ten are gray. Grade 4 opens the star chart, with the ship beside Tessera, and stops there for as long as you like. Tapping Tessera and **Land here** lands at its spaceport, and AST-3R stops there too. Tapping Octus Valley and **Ride there** takes the steamer to its landing stage, and it stops again.
3. Tapping the Bakery sends AST-3R to its door by the ramp, and in. The music is already playing.
4. In the Bakery the top bar has the chevron, a big Learn how, and the menu button, and no numbers. Rounds keep coming for as long as you play.
5. The chevron comes back out at the Bakery's door; from there it goes to the world map, the star chart and the start menu, one at a time. The phone's back gesture does the same.
6. Half-write an equation, close the game from the phone's app switcher, open it again and press Resume: the same round is there with what you wrote.
7. New, with a saved game, asks first, and Keep my game changes nothing. Start new and then the chevron, before a grade is picked, changes nothing either.
8. Explore shows all twelve worlds, opens World 4 and World 9, and says "Not built yet" for the rest. After playing there, in the Bakery and with the town's games, Resume still has the saved game and those games as they were.
9. The menu has Sound in every place, with five tunes and Off. A change made in the Bakery holds in the town and after closing the game.
10. On the start menu, the menu's About section shows the version and opens the build harness.
11. All of it works folded and unfolded, upright and sideways, and in airplane mode once it has been opened online.
12. On World 4's map, Port Myriad stands in color like Octus Valley. Tapping it and **Ride there** takes the steamer to its landing stage; its Warehouse Floor opens, and the chevron comes back out to the map, where the steamer now lies at Port Myriad. From there it rides back to Octus Valley. In either town, rolling back to the landing stage and tapping the steamer goes aboard and out to the map (TS-55). Resume goes to whichever town was played last.
13. On the star chart Equilibria is in full color. **Land here** lands AST-3R at its spaceport, where a tap on Halflife Hollow and **Ride there** takes a cable car over the lake to the town's rim. AST-3R rolls down the road, or along the rim, to the Culture Room and in, and a round plays. The chevron, or the cable car, goes back out to the map, and from there the ship flies back to Tessera. (In Explore, or a game started in grade 9.)
14. In a new game in grade 4, Octus Valley and Port Myriad can be gone into, and the other three towns are plainly closed, each with a place for the three shops it takes. Tapping one says what opens it. Doing well at a shop in Port Myriad says so, and on the map it counts at Eulerwick. The third one brings "Eulerwick is open!", and on the map the way there opens. Fourfair then says that it takes three shops in Eulerwick. Equilibria lies in dust, and its card says there is no safe way there yet.
15. On the star chart, the worlds that can't be gone to are gray and lie in dust. From Tessera to Equilibria and back, in Explore, the ship follows the dashed line past every world between.
16. On the star chart the menu names your grade. Changed from 4 to 9, the ship flies out to Equilibria, and World 4's towns are all open. Changed back, every town you have been in is still open.
17. A game saved before the grade question goes on as it was, with every town it had.

## 9. Open questions
- The game's name. AST-3R is the player's name and only a working title for the game (GF-03).
- Whether New should leave what was found in a town's games (GF-04).
- What the menu's other sections are (GF-23).
- Whether a new player's very first trip should say anything about who AST-3R is and why it has come.
