# Equation Building

Status: **draft v1** — Dec 22, 2026. How a player writes their answer as real math: cards dropped onto a board to build an equation, which the stall then plays out in its world. Not tied to one stall. Platform-neutral. The first stall to use it is the Bakery (`specs/stalls/w04-bakery.md`). Nothing here is built yet.

Every rule is marked **(owner, Dec 22)** where the owner decided it, in his words where quoted, or **(proposal)** where it is a proposal for him to accept, change or drop.

## 1. Why
The owner, after playing the first Bakery build on his phone (Dec 22, 2026):
- "I do want the player to become familiar with the proper notations, so selecting items doesn't quite fit. The goal of the game is to get good at math while seeing the problems in context."
- "Submitting an answer should animate the scene based on what the player entered. If they got the problem right, the animation shows a successful resolution to the problem. If they get it wrong, the animation shows an undesired outcome."
- "This isn't Bakery specific."

So the player's answer is not a count of taps on objects. It is an equation, written by the player in real notation, and the scene shows what that equation does.

## 2. Parts

| Part | What it is |
|------|-----------|
| **Board** | Where the equation is built. Screen-space interface, along the bottom of the window (§6) |
| **Equation** | What the board holds: two sides joined by `=`. One side is usually **given** by the job (the amount the recipe asks for); the other is **built** by the player |
| **Slot** | An empty place in the equation, drawn as a blank `_`. A scalar card fills it |
| **Card** | One piece of notation the player can move. Two kinds, below |
| **Scalar card** | A value: a whole number, a fraction, later a variable. It fills a slot and does nothing else. "Numbers or fractions or variables are just scalers." **(owner, Dec 22)** |
| **Operator card** | `+` now; later `−`, `×`, the fraction bar and others (§8). It extends the equation: dropped on a snap point, it adds itself and the new slot or slots it needs. "Operators are how you extend elements." **(owner, Dec 22)** |
| **Given card** | A card the round puts on the board before the player starts (a slot's `+` at an early challenge level, the amount on the given side). Drawn as printed on the board, not as a loose card. It can't be moved or removed |
| **Pile** | A stack of one card. The player drags cards off it. A pile never runs out |
| **Element** | Any card or slot on the board |
| **Snap point** | A place on an element where an operator card can attach. Snap points appear only while an operator card is being dragged near that element |
| **Submit** | The green button that sends the equation into the scene |

## 3. Building

### 3.1 Filling and extending
- EQ-01: **Notation, not picking.** The player's answer is the equation on the board, written in the notation the skill teaches. Nothing in a stall that uses the board takes an answer any other way. **(owner, Dec 22)**
- EQ-02: **Scalars fill.** A scalar card dropped on an open slot fills it. **(owner, Dec 22: "Or, you just drop a card in an open slot")**
- EQ-03: **Operators extend.** While an operator card is dragged near an element, that element's snap points show. Dropping the card on a snap point extends the equation the way that operator does, and adds the new empty slot or slots. "If you drag a card near an element, its snap points become available. If you select one of those snap points, the card extends the equation in the respective way." **(owner, Dec 22)** The player does the work of adding operators: "I kind of want the player to do the work of adding operators." **(owner, Dec 22)**
- EQ-04: **Snap points of `+`** **(proposal)**: every scalar card and slot on the built side has two, one on each side; operator cards have none. Dropping `+` on the right one turns `a` into `a + _`; on the left one, `_ + a`. A run of additions is one sum, so `a + b` with `+` on b's right becomes `a + b + _`, never a sum inside a sum (only grouping, §8.1, makes a sub-expression).
- EQ-05: **Only the right kind fits** **(proposal)**: a scalar dropped anywhere but an open slot, or an operator dropped anywhere but a snap point, slides back to its pile. Nothing is said or marked; the slide is the answer. An operator never attaches to the given side.
- EQ-06: **Magnetic drop** **(proposal)**: a card let go within one card's width of a slot or snap point it fits goes to the nearest one. This keeps drops easy on a phone without zooming (§8.3).
- EQ-07: **Undo** **(proposal)**: dragging a placed scalar card off the board (back to its pile, or anywhere outside the board) takes it out and leaves its slot open. Dragging a placed operator card off takes it out together with the slot it added (§7); a card in that slot goes back to its pile. With taps alone: tapping a placed card lifts it (shown raised), and tapping its pile or anywhere off the board then sends it back; tapping it again puts it down where it was. A single tap never removes anything. Given cards and given slots stay put.
- EQ-08: **Taps alone** **(proposal)**: every move also works without dragging, for players who find a drag hard on a small screen. Tapping a pile picks up its card (shown lifted). While a card is lifted, the board shows only where it can go: open slots for a scalar; for an operator, the cards slide apart and each snap point shows as its own 48 dp target in the gap (tier-adventure §3.3), so no target overlaps a card. Tapping one puts the card there; tapping the pile again, or anywhere else, puts it down. While a card is lifted, placed cards can't be tapped. A press held long enough to show a card's name (EQ-25) and let go is not a tap.
- EQ-09: **Limits** **(proposal)**: a stall sets how many scalar slots its board can hold at each challenge level and any limit from its world (the Bakery's jug). A drop past a limit slides back; the stall may give a line for it. The limit is never shown in advance.

### 3.2 Piles
- EQ-10: **Piles come from the scene.** Every scalar pile is a tool or thing really present in the scene, and the round's story says what is there and what is missing. When the recipe's own cup is missing, there is no card for it: "in this case, the 1/4 cup is missing, so there wouldn't be a 1/4 card available." **(owner, Dec 22)**
- EQ-11: **More than one pile.** A round may offer piles that don't make the job, alongside the one or ones that do (the owner liked having other card piles, Dec 22). **(owner, Dec 22)** Which piles each round offers is the stall's design.
- EQ-12: Operator piles (`+`) are part of the board's interface, not tools in the scene, and are drawn plainly. An operator pile is offered only on rounds where the player is meant to extend the equation (§4) **(proposal)**.

### 3.3 What the board never does
- EQ-13: The board never shows a running total, a value of the built side, or any mark that says whether the equation is true before Submit (as the Bakery's R-04). **(proposal, carried from the Bakery design)**
- EQ-14: The board shows no score, timer or the word "test" (constitution §1, CLAUDE.md copy rule).

## 4. Scaffolding: given early, built later
- EQ-15: Each challenge level of a stall says how much of the equation arrives on the board. "Early rounds provide the player with more on the board. Later rounds push the player to build more of the equation." **(owner, Dec 22)**
- EQ-16: The steps, from most given to least **(proposal)**; a stall uses the ones that fit its skill:
  1. **Full shape:** every slot and operator is given; the player fills the slots (Bakery level 1: `_ + _ = 1/4`).
  2. **One slot:** the given side and one open slot (`_ = 1/4`); the player fills it and extends it with operator cards. A one-term answer is that slot filled.
  3. **Both sides built:** the board starts as `_ = _` and the player writes the whole equation (a later world's job, such as writing the formula itself).
- EQ-17a: The first round of each challenge level is fixed and shows that level's board mechanics (TS-29, owner, Dec 22), for example the first time `+` cards are on the bench. A first round may give the decision away when it is there to teach.
- EQ-17: When a board's shape gives away the decision (a full shape with one pile shows the count in its slots), the round must still carry the decision somewhere else, such as which pile, or it is a teaching round only (TS-10). Each stall says which **(proposal)**.

## 5. Submit
- EQ-18: **Submit** is a green button, at least 96 dp wide and 56 dp tall. It is live when the board has no open slot and holds at least one card the player placed; until then it is shown greyed. Pressing it locks the board until the next round. **(owner, Dec 22, the green Submit; the rest is proposal)**
- EQ-19: **The scene plays the equation as entered.** The owner: "Submitting an answer should animate the scene based on what the player entered. If they got the problem right, the animation shows a successful resolution to the problem. If they get it wrong, the animation shows an undesired outcome." **(owner, Dec 22)** How **(proposal)**: Submit hands the stall the equation exactly as built (every card, its order and its structure, §7), not only its value, and the stall's scene plays it out step by step from that (in the Bakery, Ada scoops once per card).
- EQ-20: Values are exact: whole numbers and fractions are kept as exact fractions, never floating point **(proposal; the Bakery's BK-10 rule, made general)**.
- EQ-21: A miss is shown in the world, never as a red X, and its copy follows tier-adventure §3.6: "not yet", never "wrong" (TS rules, CLAUDE.md).

## 6. Layout, now
What the first stalls need. The later layout is in §8.
- EQ-22: The board replaces the stall tray in screen space (`specs/design/canvas.md` CV-05, CV-06, which named a tray of objects): the board along the bottom of the window, the piles at its left end, the equation after them. The board keeps CV-06's height rule: one row of cards on windows under 480 dp tall (the folded phone), two rows otherwise; and CV-12's corner: on one-row windows Submit sits in the top right corner, otherwise at the board's right end **(proposal)**.
- EQ-23: Card sizes **(proposal)**: every card, slot, operator and the `=` is 56 × 56 dp (tier-adventure §3.3, CV-05's 56 dp for pieces the player moves), 4 dp apart. Fractions are stacked (numerator over a bar over denominator), at least 14 dp type (tier-adventure §3.2).
- EQ-24: **Long equations** **(proposal; the owner's lean, Dec 22, with the choice left to the build: "I say we tackle this when we get there. But my intuition says we scroll. In general, I think we should allow for 'planning' around the workspace if needed.", read as panning)**. Panning around the workspace when it needs more room is allowed in general. The equation reads left to right. On two-row windows it breaks after an operator onto the second row where one row doesn't fit, as written math does; the piles sit at the left of the first row. Where the board's rows can't hold the equation (one row on the folded phone; two rows in the longest cases), the last row scrolls sideways, with the given side pinned at its right end and the piles at the left of the first row. The board never grows (it would shrink the scene and put bars at its sides, CV-09 to CV-11) and never changes height mid-round.
- EQ-24a: **Scrolling and dragging** **(proposal)**. On a scrolling row: a quick sideways swipe scrolls it; a placed card lifts only on a press held still for about 150 ms or a drag that starts mostly upward (cards come off toward the scene). A tap while the row is still moving stops it and does nothing else. While a card is dragged near either end of the row, the row scrolls that way. After the player scrolls back to look, the row stays where they left it until they place a card, which scrolls it into view. The row shows that there is more to either side (a soft fade at the cut edge), never how much.
- EQ-25: Holding a card for half a second shows its name in words above it ("one eighth") **(proposal)**: reading support as text, in place of read-aloud. The owner asked for printed text in place of the phone's voice (Dec 22: "The fake voice has to go. That is no good. If anything, we should just print text to be read."); tier-adventure §3.6 and §3.7's read-aloud rules are under review for it (their banner).

## 7. Data
**(proposal)** Platform-neutral. An equation is a tree:
- `Equation { left: Node, right: Node }`, with each side marked given or built.
- Every element has an `id` and an `origin`: `given` (put there by the round) or `placed` (by the player).
- `Node` is one of: `Slot { id, origin }`; `Scalar { id, origin, value: exact fraction (later: variable name), label, pile: id }`; `Op { id, kind, terms }`.
- A `sum` keeps its parts in order: nodes with an operator card between each pair, `OperatorCard { id, kind: '+', origin, adds: slotId }`. A placed operator card records the slot it added (`adds`), whichever side it snapped on: a's right snap gives `a + _` and a's left snap `_ + a`, the new `+` always between `a` and the new slot. Removing that card removes it and exactly that slot (EQ-07). A given operator card has no `adds`. Given and placed `+` mix freely in one sum.
- Later kinds (§8) each declare their snap points and their terms or parts the same way.
- A stall reads the tree on Submit (EQ-19). Evaluation is exact (EQ-20). The tree is what a template saves (§8.2).

## 8. Later (recorded, not to build now)
The owner: "We don't need to develop the full system yet. Maybe the system evolves the deeper a player gets into the game. But we'll want to establish some basic mechanics for simple addition with fractions." (Dec 22) And: "I just want to ensure we have a system that doesn't limit us from more complex constructions." The rules in §3 to §7 are written so the parts below arrive as new operator kinds with their own snap points, not as new rules.

### 8.1 New operators as the worlds go up
Each world opens new operator cards, each with its own snap points **(proposal)**:

| Operator | Snap points on an element `a` | Makes |
|----------|-------------------------------|-------|
| `+`, `−` | left, right | `_ + a`, `a + _`, `a − _` |
| Negation `−` | left | `−a` (its own card, drawn raised and short, so it is never mistaken for the binary `−`) |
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
- **(proposal)** Textbook layout: the board sets the equation as a printed page would (stacked fractions, superscripts, roots over their contents), and scales cards down as the equation grows, never below a minimum card size; past that it breaks onto more lines.
- **(proposal)** Magnetic snap to the nearest fitting slot or snap point (EQ-06) does the work zoom would have done.
- **(proposal)** A finished sub-expression can fold into one chip, to keep the board short; tapping the chip unfolds it to edit.
- **(proposal)** A side workbench where the player builds a piece on its own, then drags it into the equation as one chip.

### 8.4 How far it has to reach
The system should be able to express something like the quadratic formula, `x = (−b ± √(b² − 4ac)) / 2a` (usually Algebra 1, around 9th grade): a fraction bar over a `±` of `−b` and a root over a difference of a power and a product, about five operators deep: the fraction bar over `−b ± √(…)` and `2 × a`; the root over `b^2 − 4 × a × c`. Because snap points sit on scalars and slots only (EQ-04), it is built slot first: an operator goes on, then its slots are filled. It is not designed here (owner, Dec 22: "I don't want to solve for building the quadratic equation right now"). The check is that every part of it is one of the operators in §8.1 placed by EQ-03.

## 9. Open questions
- Whether every stall answers on the board, or only stalls whose answer is an equation (a protractor stall might still turn an arm).
- Which operators open in which world (§8.1).
- Whether a wrong-kind drop should ever explain itself in a line (EQ-05 says no).
- The notebook: where it lives, how a template is named, and whether templates can be shared between players on one device.
