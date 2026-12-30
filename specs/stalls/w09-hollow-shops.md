# The other seven shops of Halflife Hollow: what they share

Status: **draft v1** — Dec 28, 2026. The owner saw every one of them drawn (Dec 27) and said: "Okay, these looks good, but I really need to see them in action. Let's proceed with the build. I will provide any additional feedback after I play them". So the games are his to change once he has played them; what he has decided is marked **(owner, *date*)** where it stands, and every other rule here and in the seven stall specs is a **proposal** and carries no mark. Platform-neutral.

How any stall plays, its lessons, sound and music are `specs/towns-and-stalls.md` (**TS-nn**). The frame round a shop is Octus Valley's (`w04-octus-shops.md`, **SH-nn**), as the Culture Room has it (`w09-culture-room.md`, **CR-nn**), apart from what this file says. Each shop's own file says how it plays.

## 1. Seven different things to do
| Shop | Keeper | The player | The decision | Spec |
|------|--------|-----------|--------------|------|
| Vine Wall | Lise | pins two photos of a vine | between which two it grew fastest | `w09-vine-wall.md` |
| Fine Print | Cesar | crosses an extra off a bill | which extra is worth that much | `w09-fine-print.md` |
| Savings Office | Sameera | slides one rate that works more than once | which rate, used that often, gets there | `w09-savings-office.md` |
| Timber Lab | Emmett | puts moldy boards in order | which rule leaves the least by then | `w09-timber-lab.md` |
| Rumor Mill | Otis | sends each event out one way or the other | which way reaches more by its day | `w09-rumor-mill.md` |
| Seed Bank | Chien | plants a patch that follows a rule | which number is the start, and what the other does | `w09-seed-bank.md` |
| Luthier | Marie | fills a slot exactly | which lengths can ever add up to it | `w09-luthier.md` |

## 2. On the screen
- HS-01: **One look.** Every shop has the Culture Room's frame: at the top a banner with the keeper's face, the goal in one line with its numbers in their colors, and a smaller second line of at most eight words that says what to do (the two together are what TS-31 lets stay up); in it the **For real?** button, and beside it **Learn how**. Under it the scene, where the player works; a paper with the math; and one big button. After a result the banner says what the keeper says.
- HS-02: **A color means one thing**, on the paper, in the scene and in the banner:

| Color | Means |
|-------|-------|
| Teal | How much there is to start with, or how much there is of it |
| Coral | What happens every time: the rate, the multiplier. At the Luthier, where nothing happens again and again, coral is a root |
| Blue | How many times, or how long |
| Plum | What comes once |
| Gold | The goal |

- HS-03: **The goal, dashed** (TS-58). Where the paper ends in the target, it stands right after the equals sign in a dashed frame with "goal" beside it, because until the player has it right the line isn't true. It turns solid gold when it is right. **(owner, Dec 27, for every shop of the town)** After a miss what the work really came to stands there instead, and the goal under it.
- HS-04: **An exponent stands clearly raised**, its foot above the middle of its base, and in parentheses where it is a fraction or has more than one number in it. **(owner, Dec 27)**
- HS-05: **For real?** Every shop has the page (TS-57): three pictures with a heading and a line or two each, and one last line that ties them to the game. It says only what a source at the end of the shop's spec says, and where the game makes something simpler than it is, the spec says so.
- HS-06: Landscape first (GF-30). A wide window has the scene on the left, the paper at the right and the big button under it. The unfolded phone and an upright one have the scene over the whole width, then the paper, then the button. Nothing the player needs is ever left out for room; pictures get smaller, and what is only decoration goes.

## 3. One round
- HS-10: SH-01 to SH-08 hold: play at once, any order, change your mind, Submit live when the work can be played out, the result is what happens, then why, then Next or Again.
- HS-11: **A miss is worth looking at.** The scene plays out what the player made and shows by how much it missed. The words begin "Not yet." and say the reason in a few more. They never say which one is right.
- HS-12: **Again after a miss** gives the round back as the player left it, to put right. It counts for nothing: only a first try at a round does (as CR-11).
- HS-13: **The first round** of each level is fixed and shows what is new in it. The very first in a shop counts toward nothing, and a hand shows its first move (SH-01).
- HS-14: **Random, and harder as it goes** within a level: the round after the first is one of the easier ones, each right one in a row makes the next a little harder, and a miss goes back to the easier ones.
- HS-15: **No giveaway.** What is right is never found by a rule about the round instead of the math: not by where it lies, not by its being the biggest, the smallest or the odd one, and not by its being "the one that isn't the trap". Each shop's spec says what it varies for this, and a test counts it over all the rounds of a level.
- HS-16: Every answer is worked out in whole numbers and fractions, never in numbers the machine rounds.

## 4. The calculator and the notepad
- HS-20: Every shop of the Hollow has both tools of TS-59, and this is how they are built for every stall. **The buttons**, notepad and calculator, are each 48 dp wide and as high as Submit where they stand beside it, 48 at least, with a picture and no words. The one whose tool is open looks pressed in. **The panel** is 320 by 275 dp for either tool, so that one takes the other's place exactly, and no smaller than 284 by 236 where the window hasn't got that. Its head is a grip to drag it by, and a cross. It opens where the shop says: over the scene, at its right end, unless something the player reads is there. It opens there again whenever it is opened and when the phone is turned, wherever it was dragged.
- HS-20a: Three shops make way for it. Timber Lab and Rumor Mill have the rules on the things themselves (TL-44, RM-43), and the Luthier has its lengths only on the rack (LU-45). In the others everything the player reads is on the paper and the goal's card, which no tool covers.
- HS-21: Keys: the digits, the point, +, −, ×, ÷, a power key, ( and ), =, one step back and clear, each 48 dp at least where the window has room for that. It writes what is typed as people write it, and works it out in the usual order. **Any rule in the two shops, typed as it is written, comes to its true number.** What is typed in a ( right after the power key stands raised until its ), as `1.1^(2 × 4)` does. = closes what is still open; an empty or lonely parenthesis isn't taken; and a number right after a ), or a ( right after a number, gets a × that is written. An exponent has no exponent of its own, since 2 to the 3 to the 2 would read as 2 to the 32: `(2^3)^2` needs its parentheses. A power key there is refused, and so is the number typed after it, up to the next sign, = or step back, so that it doesn't join the 3. **A key that can't go there is seen to be refused**: for a moment the display is red-edged and says "can’t go there" where the answer stands, with reduce motion as well, and what is typed stays as it was. An answer below zero goes on in parentheses, `(−2)^2`.
- HS-21a: An answer has at most eight digits, "0.43046721" or "99,999,999". One that needs more before its point is said in words, to three digits: "≈ 215 million", up to the trillions; after that it is "too big to show". Where what is shown isn't all of it, ≈ stands in place of =. A sign after an answer goes on from all of it and not from the digits that are shown, so 1 ÷ 3, and then × 3, is 1. It never takes a number from the scene by itself: reading the rule is the player's.
- HS-22: **The notepad** is one page with faint squares. It is for both ways of jotting, on the same page: with **Aa** the player types on it, from the top left as on a sheet, and with the **pencil** draws on it with a finger or a pen. It opens with the pencil. A tap on Aa brings up the phone's keyboard, and the panel moves up so that the line being typed is in view over it. **Rub out** takes away the pencil lines the finger goes over. **Undo** takes back the last line, rubbing or stretch of typing, up to thirty of them. **New page** clears it, and undo brings the page back. The page is the same page in every window: what was drawn on the phone held upright isn't cut off or bent when it is turned, only a little bigger or smaller.
- HS-22a: To a screen reader the page is a text box named "Notes", and a drawing on it is "a drawing". Every button is one with a name. Drawing by keys isn't offered; typing is.
- HS-22b: What is in both is kept in the saved game with the stall that is open (GF-11), one page and one calculator in all. Explore keeps it until its shop is left and never writes it down (GF-06). A saved game from before there were tools opens with both empty, and notes that can't be read are dropped, since they are worth less than the game they are in.

## 5. Tests
As `w04-octus-shops.md` §9, and: the giveaways of HS-15; the calculator against exact arithmetic, and every rule of its two shops typed as it is written; with it open, every rule that the player reads (TL-44, RM-43); nothing the player reads touches anything else it reads, at every level, before and after a right and a wrong answer, in the windows CR-57 names; every page of For real? opens, reads and closes by touch, by keyboard and to a screen reader.

## 6. Not in this build
Hints; stars on the screen; sounds made for these shops; anything outside a shop that changes with how well the player does (CR-12).
