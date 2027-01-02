# Constitution

The purpose: "a playable Universe of mathematics that really teaches and actually feels fun" (owner, Dec 25, 2026; `specs/vision.md`).

Non-negotiable principles for Countless Worlds. Every spec, plan, task, and code review is checked against these. If a feature idea conflicts with a principle, the principle wins or the principle is amended here first.

## 1. No tests. No quizzes.
Nothing in the game is framed as an assessment. There are no placement tests, unit tests, or quizzes. Progress is tracked by playing games. The game always knows what the player can do because it watches them do it.

## 2. Fun first.
Every game must be fun on its own terms — something a player would choose to play even if it taught nothing. A worksheet with a skin is a failure. If a mechanic is only fun because of the stars attached to it, it is not fun.

## 3. Sophistication scales with the player.
A game about addition looks, sounds, and feels different from a game about limits. Art style, pacing, UI density, tone, music, and mechanical depth mature along with the skills. A 1st-grade world and a 12th-grade world should look like they belong to different games that share a universe.

## 4. Mastery, not completion.
Finishing a level proves nothing. Stars and progression reflect understanding that holds up over time, across representations, and without hints. Mastery can decay; the game revisits it.

## 5. Grades are worlds.
1st through 12th grade are twelve worlds. Each world contains skills that build on skills from earlier worlds. Within a world, skills form a graph, not a line.

## 6. Self-paced. The player picks the starting grade.
A new game asks the player which grade they are in, and starts at that grade's world. (Owner, Jan 1, 2027.) From there the player moves at their own pace along whichever open road they like. The game never gates the player with an exam.

## 7. Common Core is the backbone, not the boundary.
The curriculum graph starts from the Common Core State Standards for Mathematics domains and progressions because they are a published, well-structured K–12 sequence. Skills, connections, and ideas outside Common Core are welcome when they make the game better or the math deeper.

## 8. Specs are the source of truth.
`specs/` drives the build. The curriculum is data, not prose, so levels and games are generated from it. Code that disagrees with a spec is a bug in one or the other, and the spec is fixed first.

## 9. Getting good at the math opens the world.
A game the player keeps is one they earn their way through: new areas open "as the player builds proficiency with skills" (owner, Jan 1, 2027). Beyond the start of the grade they picked, only playing well opens a place, never a wait, a payment or an exam. What opens it is always near it, in the same world or the one before (or, for a younger world, anywhere further on), and is said where the player meets it. What was earned stays open. Whoever would rather roam has Explore, where every world, town and shop is open and the puzzles and surprises, which are for a game of one's own, are asleep. There are no parent settings, and no prizes that someone else hands out.

## 10. Understanding over memorization.
Representations are mixed (symbolic, visual, verbal, physical). Strategy matters, not just answers. A skill is not mastered until it transfers to a representation the player did not drill.

## 11. Specs are platform-neutral.
The first build target is an installable web app (ADR 0006); native Android and iOS come later. Every spec describes behavior, data, visuals, and interaction in platform-independent terms. Holding only `specs/`, a team could generate an exact iOS equivalent. Platform-specific detail lives in `specs/platform/`, never in the game, curriculum, or mechanics specs. See ADR 0001 and ADR 0006.

## 12. Everything on the screen is plain or labeled.
"No player is going to have access to any of the information of our chat sessions. So, the visuals need to either be [intuitively] obvious or they need to be clearly labeled. If things need an explainer, that's fine, but that should be accessible from some button or something." (Owner, Dec 30, 2026, for every game "up and down the grades".) Someone who has never heard of the game can tell what each thing on the screen is, what each number counts, and what they are there to do. This holds on every screen of the game: the star chart, maps, towns, menus and tools as well. How it is met in a stall is `specs/towns-and-stalls.md` TS-61, and in a town game `specs/town-games.md` TG-29. It is about what a player needs. What is only there to be come upon, like a surprise in a town (TG-10) or an idea hidden in a pattern (AD-12), stays unsaid.

## 13. Nothing that could look violent.
"I would [like] to avoid anything that could appear remotely violent." (Owner, Jan 1, 2027, turning down a prank in which a cottage's chimney was stopped up with a turnip: "That was a real domestic terrorist tactic to flush people out of their homes.") So it isn't enough that something is meant as a joke. Of each thing that happens to anyone in the game, a person or an animal, ask what it copies from real life, and how it would look to a family it was once done to. Blocking, trapping, burying, burning, breaking in, chasing or frightening somebody in their own home, treating a person as cargo, and shaming somebody before a crowd are out, however softly they are drawn. So is a crime played straight, such as opening a vault. Cheek is fine: the owner kept a pizza thief who takes a slice whenever the cook looks away. This holds for stalls, town games, lessons, words, pictures and sounds, in every world.
