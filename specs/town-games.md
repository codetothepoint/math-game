# Town Games

Status: **v1** — Dec 25, 2026. Small games, toys and surprises to find while walking around a town, outside its stalls. This file is the rules for all of them, in any town. The games themselves are designed one town at a time in `specs/games/`; Octus Valley's sixteen are in `specs/games/w04-hearthbake.md`. Platform-neutral.

The owner, Dec 25, 2026: "small Easter eggs all over the game. The town is a perfect spot for fun little interactions." "Playing around the town and having fun there should be fun." "Nothing too "hard" or "lesson-y". Just fun little things." "Maybe maths games can litter the town, but maths lessons occur in the shops. We should look for ways to correlate the maths puzzles/games with the lessons covered in the shops."

Why a town needs them as much as its stalls is `specs/vision.md` §2.

Marks are those of `specs/towns-and-stalls.md` §5.1: **(owner, *date*)** is his decision, **(proposal)** is his to accept, change or drop. He saw the design of Octus Valley's sixteen games on Dec 25 and answered "I love the games you've outlined" and "please proceed with building all of them", so the games are his decision. Everything else here without a mark of its own is a proposal.

## 1. What they are
- TG-01: **Three kinds.** A **tiny touch** is one thing that reacts when it is tapped or rolled over. A **toy** is something to fiddle with for as long as you like, with no end to reach. A **puzzle** has an end to reach and can always be reached. **(owner, Dec 25)**
- TG-02: **Fun first, and never a lesson.** A town game would be fun if it taught nothing (constitution §2). It has no **Learn how**, no keeper giving a job and no explanation of its math. Lessons are in the stalls (TS-33). **(owner, Dec 25)** The one thing a toy or a puzzle says is its opening line, which tells what to do and never why it works (TG-27). A tiny touch shows no words at all. Any other words are a few at most and never block play **(proposal)**.
- TG-03: **It counts for nothing.** Playing one, or never finding one, changes no challenge level, star, proficiency threshold, path or road, and it shows no score, timer, count of moves or best result (constitution §1, TS-28). What the player has found could one day feed a passive kind of achievement, which the owner has asked to think about later; nothing of that is designed.
- TG-04: **It can't be failed.** Every touch gets a reaction worth having, a silly one included. A puzzle can be solved from every position the player can get it into, so there is never a need to start over. This is proved by a test for each puzzle, not assumed. **(owner, Dec 25: the design he accepted says so)**
- TG-05: **It echoes a stall where it honestly can.** Where a game's math is really that of a stall in the same town, it echoes that stall. **(owner, Dec 25)** It belongs with that stall where there is a good spot (TG-17), and it never says so. Where there is no honest link, there is none, and the town's file says that too **(proposal)**.
- TG-06: **Everything has a real cause** (AD-04). Stones ring because they are ringing stones; the frog is clockwork. What only pictures a sound or a mood (a note in the air, a ripple) may be drawn as cartoons draw it.

## 2. In the town
- TG-10: **Always there, never pointed at.** A game has no sign, arrow or badge, and nothing shows from afar where one is. Now and then, one near AST-3R stirs by itself (a duck quacks, a cog ticks), which is how it gets noticed. **(proposal)**
- TG-11: **Reachable on wheels** (TS-43). A toy or a puzzle has a spot beside it where AST-3R stops, and AST-3R can get there without a step. A tiny touch can be seen and tapped from somewhere AST-3R can go.
- TG-12: **Out of the way.** It is solid like everything else (TS-44), unless it is flat in the ground and can be rolled over, and it never narrows a lane, a ramp, a doorway or a counter below what someone pushing a cart needs.
- TG-13: **Right from every side.** What stands in the town looks finished from any direction the view can turn to, and nothing a player needs to see is only on its back.
- TG-14: **What a tap does** **(proposal)**. Tapping a tiny touch sets it off at once, wherever AST-3R is; AST-3R turns to look. Tapping a toy or a puzzle sends AST-3R to its spot, and it opens there. A tap on a person or a stall still does what it did (TS-25, TS-47): where two things overlap, the nearer one gets the tap. A game's own file may add to this.
- TG-15: **By name too** (GF-31). Every game is in the town's list of places for a keyboard and a screen reader, by its name. When a tiny touch goes off, a screen reader is told what happened, in a sentence that isn't shown.
- TG-16: **Light.** All of a town's games together add little enough drawing that the town moves as smoothly with them as without **(proposal: at most a tenth more triangles and a sixth more draw calls than the town alone)**.
- TG-17: **At home in the town.** A game is part of something the town would have anyway, and looks as if it had always been there; it is never set down on an open patch by itself. After playing them all, the owner found them "placed in relatively random spots" and asked "to incorporate the games a bit more into the features of the town": the sliding picture, he said, "would be perfect as a feature on a tiled wall that serves as a monument to something". **(owner, Dec 25)** So, for each game, ask what in this town it would naturally belong to, and build that too: the shed for the rain barrel, the playground for the seesaw. **(proposal, the rest)**
  - Each has room of its own. No two that open up close are side by side, and none crowds a stall.
  - It is in plain sight from the usual view (TS-52), and from at least half of the way round.
  - When a town is laid out again, a player whose saved spot now has something on it is set down at the nearest free one.

## 3. Up close
- TG-20: **Toys and puzzles lean in.** Their pieces are too small to touch from above the town, so the view leans in and the game fills the screen, drawn like the inside of a stall (AD-10). Tiny touches happen in the town itself. **(owner, Dec 25: the design he accepted says so)**
- TG-21: **The same corners** (GF-20): the chevron at the top left, the menu button at the top right, and nothing between them but the opening line, until play starts (TG-27).
- TG-22: **Leaving is one step** (GF-21). The chevron and the back gesture lean back out, with AST-3R beside the game. Nothing asks, and nothing is lost (TG-30).
- TG-23: **The town rests** while a game is open and is as the player left it afterwards, as it is for a stall (GF-27).
- TG-24: **Touch.** Every move can be made by dragging where that feels right, and also with taps alone (as EQ-08). Anything to be touched is at least 48 × 48 dp and clear of cutouts (GF-31), in every window shape (GF-30). Every move can be made from a keyboard, and what a screen reader says is enough to play.
- TG-25: **Ready to play.** A game opens ready to play. A small movement shows the first thing to do until the player does something. **(proposal)**
- TG-26: **A move counts at once, and the picture catches up** **(proposal)**. The game's rules settle the moment a move is made; the wobble, the sneeze or the stolen cherry that follows is only shown. A tap while one is showing hurries it to its end and does nothing else, unless the game's file says more. Leaving in the middle of one is leaving after it, and what is kept (TG-30) is always the settled state. This holds for tiny touches too.
- TG-27: **The opening line.** Every toy and puzzle says what the player is there to do, in one simple phrase, as a stall's round does (TS-31). After playing them all with the owner, a player of about the right age asked "what do I do here?", and he answered: "We need to provide minimal instructions for each of the small games. They can be written as a simple phrase stating the intent that disappear once the player begins interacting with the game." **(owner, Dec 25)** That is for the ones that lean in. A tiny touch has no line, in **Explore** or out of it: "let's not put explanations on the points of interest in the town - like the ringing stones and the ducks. Those items just happen." **(owner, Dec 25)** The rest is **(proposal)**:
  - **What it says**: something to do, never a question, in at most eight words a player of eight can read. It names what is in front of the player, gives away no math (TG-02) and none of the surprises that come of playing on, and is true however the game was left. Where it wouldn't be (a picture already mended, a quilt sewn or with no pattern in chalk, a pizza with all its cuts), it doesn't show. The lines are in the world's data (TG-60).
  - **Where**: at the top, between the corners, each time it is opened. It fades once the player starts: takes a piece along or in hand, or does the first thing that changes the game. A touch that only gets a small answer (TG-04) leaves it there.
  - It never takes a touch, never blocks play, and a screen reader says it once when it shows.
- TG-28: **Up close is the same place.** "Once you zoom into a puzzle the background looks like a wallpapered wall. This doesn't seem right since each game is outdoors. The backgrounds should be consistent with where the games are placed in the towns." **(owner, Dec 25)** What is behind a game up close is what is behind it in the town: the shop's wall and awning, the garden and its fence, the trees and roofs across the green, or the grass and paving it stands on where it is seen from above. It is paler than the pieces and has no dark outlines of its own where they are played, so that the pieces stand out, and it takes no touch. It fills the window in every shape (GF-30). **(proposal, the rest)**

## 4. What is kept
- TG-30: **Each game keeps its own state**, listed in the town's file: a half-built tower, the frog's pennies. A tiny touch keeps at least that it has been found, that is, set off once. A game that lists nothing else has nothing else to lose. It is written whenever it changes (GF-11), and going back finds the game as it was.
- TG-31: **It belongs to the town, not to a saved game** **(proposal)**. What is found and left half done is kept on the device, apart from the saved game (GF-09), and starting a new game doesn't clear it. **Explore** keeps nothing here either: in it the games start as for a new player, last while Explore does, and leave what is kept alone (GF-06; owner, Dec 25: it "shouldn't track progress"). When profiles exist (`specs/parent-portal.md`), what is kept belongs to the player. State that can't be read is set aside and the game starts fresh (as GF-12).

## 5. Sound
- TG-40: Town games use the game's one player and obey its controls and TS-38: soft sounds, several versions, none twice in a row.
- TG-41: **A note keeps its pitch.** Where a sound is one musical note, its versions differ in touch and never in pitch.
- TG-42: **Notes that go together.** All the notes a town game can play are from one scale in which any two sound well together, so nothing a player does is a mistake.
- TG-43: **The music makes room** **(proposal)**. While a player is making notes, the tune fades down almost to nothing (or less far, where the game's file says so), and it comes back a few seconds after the last one.

## 6. Reduce motion
- TG-50: Under the platform's reduce-motion setting, leaning in is a quick fade (GF-25), nothing stirs by itself (TG-10), and a reaction that is a movement shows its start and its end. The game plays the same.

## 7. Data and code
- TG-60: A town's games are listed with their town in `specs/worlds/world-NN.yaml` (`games`: id, name, kind, a toy's or a puzzle's opening line, and the stall each one echoes, or none; `specs/worlds/README.md`). The names and opening lines shown to the player come from there. Where each one stands is in the world's design folder.
- TG-61: Built games are in one **town game registry**, like the stall registry (H-20): adding a game there is what makes it appear in the town. A game on the list and not in the registry isn't shown at all, and nothing about the town looks as if it were missing.
- TG-62: Each game is its own part, with rules that need no screen and are tested by themselves. What a game and the game around it say to each other is what a stall may say (GF-28), without the lesson.
