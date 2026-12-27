# Counter Wheels

Status: **proposal** — Dec 26, 2026. How a player writes a whole number too big for cards: a row of wheels, one for each place, like the counter on an old machine. Not tied to one stall. The first two stalls to use it are Port Myriad's Warehouse Floor and Loading Dock (`specs/stalls/w04-warehouse-floor.md`, `specs/stalls/w04-loading-dock.md`). Built (`web/src/stalls/shared/`) in the rough playable versions of both, for the owner to try. Every rule is still a proposal for him to accept, change or drop. Platform-neutral.

## 1. Why
The equation board (`specs/equation-building.md`, **EQ-nn**) writes with cards from a pile, one card for each number the round needs. That suits a few fractions. A round about 23 × 14 could need any number up to 999, and a pile for each would be a keypad, which turns a job into a worksheet (constitution §2, TS-19). The wheels are a real thing in a port, where machines count cargo, and they show place value under the finger: one click of the middle wheel is ten more tiles, or ten more crates.

The owner asked that the player write real notation (EQ-01) and that what is submitted plays out in the scene (EQ-19). Both hold here: the wheels set the number, the docket writes it, and the scene plays it.

## 2. The wheels
- CW-01: **One wheel for each place**, the largest place at the left. Each shows one digit, 0 to 9, with a little of the digit before and after it.
- CW-02: **A picture over each wheel** of what one click of it counts in that stall: a slab, a strip, a tile; a stack, a row, a crate. It shows how many, always ten of the one to its right. It doesn't promise that they stay together: ten tiles may be laid as a strip or one by one.
- CW-03: **Turning.** Drag a wheel up or down and it follows the finger, one digit at a time: the next digit comes down from above. Tap above its middle for one more and below it for one less; a tap that slides a little is still a tap. From a keyboard, left and right choose a wheel, and up and down turn it or a digit key sets it. When the wheels are free, and what becomes of a tap before that, is the stall's rule (LD-19).
- CW-04: **Each wheel turns by itself.** Past 9 comes 0, and the wheel beside it doesn't move. The number is always exactly what the player set.
- CW-05: **How many wheels** is fixed by the stall's challenge level, never by the round, so that the number of wheels says nothing about the answer. A stall may shut the ones that can't be used for the moment, where showing that is part of what it teaches: Loading Dock does, because the next place to work in is how long division goes (LD-05). A shut wheel has a shutter over it, can't be turned, and tells a screen reader so.
- CW-06: **They say nothing about being right.** No total, mark, color or sound changes with the number, as on the board (EQ-13). A shutter goes by the problem and never by the number.
- CW-07: They start at 0 for each new number, and stay as they are where the same one has to be set again. Zeros at the front show on the wheels and are left out of the writing: 0 3 0 is written 30.
- CW-08: **Size and sound.** A wheel is at least 56 dp wide and 96 dp tall, so that each half is a full touch target (GF-31), and the wheels stand at least 6 dp apart. Where four or five of them are too many for the room there is, they go down to that, and the frame round them gets thinner. They never go below it. Each click is one soft sound with as many versions as any in the stall (TS-38).
- CW-09: A screen reader says the whole number after each change, and what the wheel counts when it is chosen ("tens, strips: 3").
- CW-10: Under reduce motion a digit changes at once, with no roll.

## 3. The docket
- CW-20: **The docket** is a sheet of ledger paper on a clipboard beside the wheels, where the job is written in real notation. It stands where another stall has the equation board, and it is where the number set on the wheels is written, as it changes.
- CW-21: **Two inks** (as EQ-27): dark blue for what the job gave and what the scene has worked out, red-orange for what the player wrote. Nothing depends on telling them apart.
- CW-22: The docket only ever writes what is true: what the job asks, what the player has set, and what has already happened in the scene. A place still to be written is a blank.
- CW-23: **Submit** is the same green button as on the board, at the right (EQ-18). When it is live is the stall's rule. A stall whose number is acted on at once has something else in that place, and no Submit: Loading Dock has its lever (LD-06), and one button of its own for the last number of a load, that sends the trucks off with it (LD-20).
- CW-24: **One number at a time.** The wheels always set the one place on the docket that is framed. Tapping another place that is the player's to fill moves the frame, and the wheels turn to what is written there. Nothing else moves it, unless the framed place is gone (a part that has just been cut): then the frame goes to the first new one in the stall's order, at 0.

## 4. Which stalls use what
A stall whose answer is an equation of small values uses the board. A stall whose answer is a whole number of two digits or more uses the wheels. One stall doesn't use both. Whether a later world needs places after a decimal point on the wheels is left to the stall that first wants them.
