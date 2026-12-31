# Equation Building

Status: **draft v2** — Dec 24, 2026 (v1 Dec 22; the layout for an upright phone added Dec 25). How a player writes their answer as real math: cards dropped onto a board become a written equation, which the stall then plays out in its world. Not tied to one stall. Platform-neutral. The first stall to use it is the Bakery (`specs/stalls/w04-bakery.md`). The owner played it as a separate mockup of the Bakery (Dec 24), and it is in the game from milestone W2.

Every rule carries a mark:
- **(owner, *date*)**: the owner decided it, in his words where quoted.
- **(played, Dec 24)**: a detail of the mockup, which the owner played and likes as a whole ("Okay! I genuinely like this now."). He has not ruled on it by itself, so it is still his to change.
- **(proposal)**: a proposal for him to accept, change or drop.

## 1. Why
The owner, after playing the first Bakery build on his phone (Dec 22, 2026):
- "I do want the player to become familiar with the proper notations, so selecting items doesn't quite fit. The goal of the game is to get good at math while seeing the problems in context."
- "Submitting an answer should animate the scene based on what the player entered. If they got the problem right, the animation shows a successful resolution to the problem. If they get it wrong, the animation shows an undesired outcome."
- "This isn't Bakery specific."

After playing the mockup (Dec 24): "The mechanics of the game play are almost perfect. I really like how the equation spreads as you drag a card over the board. I also like how you can pull something off the board."

So the player's answer is not a count of taps on objects. It is an equation, written by the player in real notation, and the scene shows what that equation does.

## 2. Parts

| Part | What it is |
|------|-----------|
| **Board** | Where the equation is written. Screen-space interface, along the bottom of the window (§6) |
| **Equation** | What the board holds: written math, two sides joined by `=`. One side is usually **given** by the job (the amount the recipe asks for); the other is **built** by the player |
| **Slot** | An open place in the equation, written as a blank `_`. A scalar card fills it |
| **Value** | A number written in a slot, from a scalar card |
| **Card** | One piece of notation the player can move. Cards are only ever in a pile or in the player's hand, never on the board (EQ-26). Two kinds, below |
| **Scalar card** | A value to write: a whole number, a fraction, later a variable. It fills a slot and does nothing else. "Numbers or fractions or variables are just scalers." **(owner, Dec 22)** |
| **Operator card** | `+` now; later `−`, `×`, the fraction bar and others (§8). It extends the equation: dropped at a snap point, it writes its operator and the new slot or slots it needs. "Operators are how you extend elements." **(owner, Dec 22)** |
| **Given** | Written on the board by the round before the player starts (a slot and its `+` at an early challenge level, the amount on the given side). It can't be pulled off |
| **Pile** | A stack of one card. The player drags cards off it. A pile never runs out |
| **Element** | Any piece of the written equation: a value, a slot, an operator |
| **Snap point** | A place on a value or slot where an operator can join (the owner also calls it a merge point). It is never drawn; the equation opens there (EQ-03) |
| **Submit** | The green button that sends the equation into the scene |

## 3. Building

### 3.1 Filling and extending
- EQ-01: **Notation, not picking.** The player's answer is the equation on the board, written in the notation the skill teaches. Nothing in a stall that uses the board takes an answer any other way. **(owner, Dec 22)**
- EQ-26: **Cards become writing.** "The equation should look like a written equation (not a pile of cards). When you drag a card over the equation, merge points appear (of whatever we decided) and the contents of the card are integrated into the equation written on the board." **(owner, Dec 24)** A drop uses the card up: what it held is written into the equation, and no card stays on the board.
- EQ-02: **Scalars fill.** A scalar card dropped on an open slot writes its value there. **(owner, Dec 22: "Or, you just drop a card in an open slot")**
- EQ-03: **Operators extend, and the equation opens to show where.** While an operator card is dragged near an element, the equation spreads apart at the nearest snap point, making room for exactly what a drop would write: the operator and its new empty slot or slots, shown faintly in the opened space, which is lit. Letting go writes them there. **(owner, Dec 22, the snap points: "If you drag a card near an element, its snap points become available. If you select one of those snap points, the card extends the equation in the respective way."; Dec 24, the spreading, §1)** The player does the work of adding operators: "I kind of want the player to do the work of adding operators." **(owner, Dec 22)**
- EQ-03a: **The equation is the only cue.** While a card is dragged, no dots or other marks show where it could go; only the one opening it would drop into shows (EQ-03). **(owner, Dec 24: "Either way, those dots don't make sense.")** While a scalar card is in hand each open slot is outlined, and the one a drop would fill lights up and shows the value faintly **(played, Dec 24)**. With one value written and no card in hand, a stall may show faintly what an operator would add (the Bakery's BK-131). The cue never promises what a drop won't do: at a slot limit nothing opens. The one exception is a limit from the stall's world, which the player finds out on the drop (EQ-09).
- EQ-04: **Snap points of `+`** **(played, Dec 24)**: every value and slot on the built side has two, one on each side; operators have none. Dropping `+` on the right one turns `a` into `a + _`; on the left one, `_ + a`. A run of additions is one sum, so `a + b` with `+` on b's right becomes `a + b + _`, never a sum inside a sum (only grouping, §8.1, makes a sub-expression).
- EQ-05: **Only the right kind fits** **(played, Dec 24)**: a scalar dropped anywhere but an open slot, or an operator dropped anywhere but a snap point, slides back to its pile. Nothing is said or marked; the slide is the answer. An operator never attaches to the given side. A scalar dropped on a slot that already holds a value, with no open slot in the magnet's reach (EQ-06), slides back too and changes nothing **(proposal; whether it should replace the value is the owner's open choice, §9)**.
- EQ-06: **Magnetic drop** **(played, Dec 24)**: a card from a pile, let go within one card's width of an open slot or snap point it fits, goes to the nearest one, even from just outside the board. This keeps drops easy on a phone without zooming (§8.3). A piece pulled off the board (EQ-07) gets the magnet only while it is over the board, so pulling it clear always removes it.
- EQ-07: **Undo: pull it off the board** **(owner, Dec 24: "I also like how you can pull something off the board. It works great!"; the details, played)**.
  - *A value* pulled from the equation turns back into its card in the player's hand, and its slot stands open. Let go off the board, or on the piles, the card goes back to its pile. Let go near an open slot, it is written there. Let go anywhere else on the board, it goes back where it was.
  - *A placed operator* pulled off is removed together with one slot beside it; a value in that slot goes back to its pile. While it is in hand, the operator and the slot it would take are dimmed, and the equation doesn't open for it. Let go on the board, it goes back where it was; a pull removes an operator, it never moves one.
  - *Which slot a `+` takes:* the given `+`s split a sum into stretches, and each stretch has exactly one given slot. A placed `+` takes the slot next to it on the side away from its stretch's given slot. So each placed `+` takes a slot of its own, always one beside it, never a given one, and what is left is a complete sum. In `_ + 1/8 + 1/4`, where the blank is the given slot, the first `+` takes the 1/8 and the second the 1/4, whatever order they were added in.
  - Given pieces stay put. A single tap never removes anything (EQ-08).
- EQ-08: **Taps alone** **(proposal)**: every move also works without dragging, for players who find a drag hard on a small screen. Tapping a pile picks up its card (shown lifted); tapping another pile swaps to that card. While a card is lifted, the board shows only where it can go: open slots are outlined for a scalar; for an operator, the equation opens once at the left of the first slot and once at the right of every slot, each opening 48 dp wide with the operator shown faintly in it (tier-adventure §3.3). (So the space between two slots has one opening, which is the left one's right snap point.) It wraps and scrolls like any longer equation while it is open (EQ-24). (A tap has no finger to follow, so all the places show; this is the only time they do.) Tapping one writes the card there. Tapping the lifted card's own pile, or anywhere else, puts it down. To undo by taps, tap a value or a placed operator: it lifts as a card. Then tapping an open slot moves a value there, tapping a pile or anywhere off the board removes it as a pull would (EQ-07), and tapping anywhere else on the board puts it back. The menu, Learn how (`specs/game-flow.md` GF-20) and the stall's own controls (a hint) act as usual and leave a lifted card lifted. Leaving the stall, or closing the game, puts a lifted or dragged piece back first: a card to its pile, a written piece to where it was. A press held long enough to show a name (EQ-25) and let go is not a tap.
- EQ-09: **Limits** **(proposal)**: a stall sets how many slots its board can hold at each challenge level (the slot limit) and any limit from its world (the Bakery's jug). A drop past a limit slides back; the stall may give a short line for it. No limit is shown or told before the player reaches it: at the slot limit the equation simply stops opening for an operator card.

### 3.2 Piles
- EQ-10: **Piles come from the scene.** Every scalar pile is a tool or thing really present in the scene, and the round's story says what is there and what is missing. When the recipe's own cup is missing, there is no card for it: "in this case, the 1/4 cup is missing, so there wouldn't be a 1/4 card available." **(owner, Dec 22)**
- EQ-11: **More than one pile.** A round may offer piles that don't make the job, alongside the one or ones that do (the owner liked having other card piles, Dec 22). **(owner, Dec 22)** Which piles each round offers is the stall's design.
- EQ-12: Operator piles (`+`) are part of the board's interface, not tools in the scene, and are drawn plainly. An operator pile is offered only on rounds where the player is meant to extend the equation (§4) **(proposal)**.

### 3.3 What the board never does
- EQ-13: The board never shows a running total, a value of the built side, or any mark that says whether the equation is true before Submit (as the Bakery's R-04). **(proposal, carried from the Bakery design)**
- EQ-14: The board shows no score, timer or the word "test" (constitution §1, CLAUDE.md copy rule).
- EQ-28: The board never waits for reading. Any opening line or animation leaves it live from the first moment (`specs/towns-and-stalls.md` TS-31), and a lesson opened and closed leaves the equation as it was (TS-34). A card lifted by a tap is still lifted; a card being dragged as the lesson opens goes back where it came from.

## 4. Scaffolding: given early, built later
- EQ-15: Each challenge level of a stall says how much of the equation arrives on the board. "Early rounds provide the player with more on the board. Later rounds push the player to build more of the equation." **(owner, Dec 22)**
- EQ-16: The steps, from most given to least **(proposal)**; a stall uses the ones that fit its skill:
  1. **Full shape:** every slot and operator is given; the player fills the slots (Bakery level 1: `_ + _ = 1/4`).
  2. **One slot:** the given side and one open slot (`_ = 1/4`); the player fills it and extends it with operator cards. A one-term answer is that slot filled.
  3. **Both sides built:** the board starts as `_ = _` and the player writes the whole equation (a later world's job, such as writing the formula itself).
- EQ-17: **(owner, Dec 22)** A level's fixed first round (TS-29) shows that level's board mechanics, such as the first time `+` cards are on the bench, and may give the decision away when it is there to teach (a teaching round, TS-29). **(proposal)** Every other round whose board shape gives the decision away (a full shape with one pile shows the count in its slots) must carry the decision somewhere else, such as which pile (TS-10).

## 5. Submit
- EQ-18: **Submit** is a green button, at least 96 dp wide and 56 dp tall. It is live when the equation has no open slot, holds at least one value the player placed, and no piece of it is in the player's hand; until then it is shown greyed. Pressing it locks the board until the next round. **(owner, Dec 22, the green Submit; the rest is proposal)**
- EQ-19: **The scene plays the equation as entered.** The owner: "Submitting an answer should animate the scene based on what the player entered. If they got the problem right, the animation shows a successful resolution to the problem. If they get it wrong, the animation shows an undesired outcome." **(owner, Dec 22)** How **(proposal)**: Submit hands the stall the equation exactly as built (every value and operator, their order and structure, §7), not only its value, and the stall's scene plays it out step by step from that (in the Bakery, Ada scoops once per value).
- EQ-20: Values are exact: whole numbers and fractions are kept as exact fractions, never floating point **(proposal; the Bakery's BK-10 rule, made general)**.
- EQ-21: A miss is shown in the world, never as a red X, and its copy follows tier-adventure §3.6: "not yet", never "wrong" (TS rules, CLAUDE.md).

## 6. Layout, now
What the first stalls need. The later layout is in §8.
- EQ-22: The board replaces the stall tray in screen space (`specs/design/canvas.md` CV-05, CV-06, which named a tray of objects): the board along the bottom of the window, the piles at its left end, the equation after them. The board keeps CV-06's height rule: one line of writing on windows under 480 dp tall (the folded phone), two lines otherwise; and CV-12's corner: on one-line windows Submit sits in the top right corner, otherwise at the board's right end **(proposal)**. On a window much narrower than tall (width ÷ height under 0.9, a folded phone held upright), the piles have a row of their own, 84 dp tall, the board is under them, across the whole width, 184 dp tall for up to three lines of writing, and Submit is under the board, in a row of 80 dp that ends in the notepad's corner: 348 dp in all, above the bottom safe inset, whatever the round **(proposal; the row under the board since Dec 30)**. The bottom right corner is the notepad's in every window (TS-59): the board of a one-line window ends at its left, and at the end of a two-line board Submit is over it.
- EQ-27: **One hand, two inks** **(played, Dec 24)**: the whole equation is written in one style, along its line, as someone would write it on a board. Its face may look handwritten, an exception to tier-adventure §3.7's numeral face, as long as every numeral is plain and can't be taken for another. What the round gave is in one colour and what the player wrote in another, so the player can see their own work. Nothing depends on telling the colours apart (tier-adventure §3.7): the only difference in play is that a given piece doesn't lift. The surface and the colours are the stall's.
- EQ-23: Sizes **(played, Dec 24)**: a card is 56 × 56 dp (tier-adventure §3.3, CV-05's 56 dp for pieces the player moves). Written pieces are set closer, so they read as writing: a value or slot takes 50 dp of the line, an operator 34, the `=` 40, a given amount 54. On the one line of a low window an equation that has no room beside the notepad gives 2 dp of each before it scrolls. Lines are 58 dp apart, so that one or two of them and a thin frame fit CV-06's height above the phone's bottom inset **(proposal; the mockup leaves the inset out and uses 64)**. Fractions are stacked (numerator over a bar over denominator), at least 14 dp type (tier-adventure §3.2); one with a two-digit number, such as 1/12, is set smaller so it keeps to its place **(proposal; not in the mockup)**. A finger takes the written piece whose place on the line it is in, over the line's full height. An operator's 34 dp is narrower than tier-adventure §3.3's 48: a **(proposal)** for an exception, since wider operators would break up the writing, and a missed pull changes nothing (EQ-07).
- EQ-24: **Long equations.** The workspace gives the player room to plan and move around it when an equation needs more space (owner, Dec 22: allow for "planning" around the workspace). Scrolling is the owner's lean; the behaviour below is a **(proposal)**, settled in the first build that needs it. The equation reads left to right. On windows with more than one line it breaks after an operator onto the next line where one doesn't fit, as written math does; every line starts to the right of the piles (at the board's left edge on an upright phone, EQ-22). Where the board's lines can't hold the equation (one line on the folded phone held sideways; two or three in the longest cases), the last line scrolls sideways, with the given side pinned at its right end and the piles staying at the left. The board never grows (it would shrink the scene and put bars at its sides, CV-09 to CV-11) and never changes height mid-round. When the equation opens for an operator (EQ-03), it breaks and scrolls exactly as it will once the card is dropped.
- EQ-24a: **Scrolling and dragging** **(proposal)**. On a scrolling line: a quick sideways swipe scrolls it; a written piece lifts only on a drag that starts after a still press of about 150 ms, or one that starts mostly upward (pieces come off toward the scene). A tap while the line is still moving stops it and does nothing else. While a card is dragged near either end of the line, the line scrolls that way. After the player scrolls back to look, the line stays where they left it until they drop a card, which scrolls what it wrote into view. The line shows that there is more to either side (a soft fade at the cut edge), never how much.
- EQ-25: Holding a card, a written value or the given amount for half a second shows its name in words above it ("one eighth") **(proposal)**: reading support as text, in place of read-aloud. The owner asked for printed text in place of the phone's voice (Dec 22: "The fake voice has to go. That is no good. If anything, we should just print text to be read."); tier-adventure §3.6 and §3.7's read-aloud rules are under review for it (their banner).

## 7. Data
**(proposal)** Platform-neutral. An equation is a tree:
- `Equation { left: Node, right: Node }`, with each side marked given or built.
- Every element has an `id` and an `origin`: `given` (put there by the round) or `placed` (by the player). Cards are not in the tree: a card is input, and what it wrote is an element.
- `Node` is one of: `Slot { id, origin, holds: Value or nothing }`; `Op { id, kind, … }`.
- `Value { id, origin, amount: exact fraction (later: variable name), label, pile: id, or none for a given value }`. Pulling a value empties its slot; the slot keeps its own `id` and `origin`.
- A `sum` is an `Op` that keeps its parts in order: nodes with an `Operator { id, kind: '+', origin }` between each pair. A `+` dropped on `a`'s right snap point puts itself and then a new placed slot straight after `a`; on its left, a new placed slot and then itself straight before `a`. Given and placed `+` mix freely in one sum.
- A placed `+` does not record a slot. Which slot goes with it is worked out from where it stands when it is pulled (EQ-07), because a later `+` can land between a `+` and the slot it came with.
- Later kinds (§8) each declare their snap points and their terms or parts the same way.
- A stall reads the tree on Submit (EQ-19). Evaluation is exact (EQ-20). The tree is what a template saves (§8.2).

## 8. Later (recorded, not to build now)
The owner: "We don't need to develop the full system yet. Maybe the system evolves the deeper a player gets into the game. But we'll want to establish some basic mechanics for simple addition with fractions." (Dec 22) And: "I just want to ensure we have a system that doesn't limit us from more complex constructions." The rules in §3 to §7 are written so the parts below arrive as new operator kinds with their own snap points and their own answer to what a pull takes with it (EQ-07), not as new rules.

### 8.1 New operators as the worlds go up
Each world opens new operator cards, each with its own snap points **(proposal)**:

| Operator | Snap points on an element `a` | Makes |
|----------|-------------------------------|-------|
| `+`, `−` | left, right | `_ + a`, `a + _`, `a − _` |
| Negation `−` | left | `−a` (its own card, drawn and written raised and short, so it is never mistaken for the binary `−`) |
| `×` | left, right | `_ × a`, `a × _` (repeated addition grows into this: `6 × 1/8`). The textbook layout (§8.3) may show a product of a number and a variable written together, `4ac`, as textbooks do; the card is still `×` |
| Fraction bar | above, below | `_ / a`, `a / _` (the player builds a fraction from two scalars) |
| Grouping `( )` | around | `(a)`, so an operator can apply to a whole sub-expression |
| Power | top right | `a^_` |
| Root | around | `√a` |
| `±` | left, right | `± a` (sign, its own card like negation), `a ± _` (binary) |

Each operator card has one meaning; where one symbol has two uses (`−`, `±`) they are two cards. A sum placed inside a product is grouped, and the textbook layout (§8.3) always prints its parentheses: `a × (b + _)`, never `a × b + _`. Variables (`x`, `a`, `b`, `c`) arrive as scalar cards, and later boards have both sides built (EQ-16, step 3).

### 8.2 Templates and the notebook
The owner likes "building a 'template' or an 'equation' then reusing the template later in the game" (Dec 22). **(proposal)** A player can save an equation or part of one they built as a template in a notebook they carry between stalls. A saved template comes back later as a card pile of its own (a formula with open slots, such as `a × _`). The tree (§7) is what is saved.

### 8.3 Layout for bigger equations
- **Rejected: zooming into slots.** The owner: "I'm not sold on the zooming-in aspect." (Dec 22) No stall zooms the board.
- **(proposal)** Textbook layout: the board sets the equation as a printed page would (stacked fractions, superscripts, roots over their contents), and scales the writing down as the equation grows, never below a minimum size; past that it breaks onto more lines.
- **(proposal)** Magnetic snap to the nearest fitting slot or snap point (EQ-06) does the work zoom would have done.
- **(proposal)** A finished sub-expression can fold into one chip, to keep the board short; tapping the chip unfolds it to edit.
- **(proposal)** A side workbench where the player builds a piece on its own, then drags it into the equation as one chip.

### 8.4 How far it has to reach
The system should be able to express something like the quadratic formula, `x = (−b ± √(b² − 4ac)) / 2a` (usually Algebra 1, around 9th grade): a fraction bar over a `±` of `−b` and a root over a difference of a power and a product, about five operators deep: the fraction bar over `−b ± √(…)` and `2 × a`; the root over `b^2 − 4 × a × c`. Because snap points sit on values and slots only (EQ-04), it is built slot first: an operator goes on, then its slots are filled. It is not designed here (owner, Dec 22: "I don't want to solve for building the quadratic equation right now"). The check is that every part of it is one of the operators in §8.1 placed by EQ-03.

## 9. Open questions
- Whether every stall answers on the board, or only stalls whose answer is an equation (a protractor stall might still turn an arm). For big whole numbers there is a proposal: `specs/counter-wheels.md`.
- Which operators open in which world (§8.1).
- Whether a scalar card dropped on a slot that already holds a value should replace it (EQ-05). Until the owner says, it slides back.
- Whether a wrong-kind drop should ever explain itself in a line (EQ-05 says no).
- The notebook: where it lives, how a template is named, and whether templates can be shared between players on one device.
