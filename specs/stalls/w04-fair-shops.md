# Fourfair's four stalls: what they share

Status: **draft v1** — Dec 31, 2026. The owner played a rough build of all four and asked for the whole town (Dec 30: "Please proceed with this full build. Please ensure the final gameplay is smooth and well laid out"). What he said of each is in its own file and marked **(owner, Dec 30)**: three of the four games are as he played them, and the Science Fair is thought out again from his notes. The levels, words, keepers and buildings, and everything without a mark, are a **proposal**, his to accept, change or drop.

They are shops of the kind Octus Valley has: `w04-octus-shops.md` §2 to §7 and §9 (**SH-nn**) hold for them, and so do PT-01 to PT-04 and PT-06 of `w04-port-shops.md` and EW-01 to EW-04 of `w04-wheel-shops.md`. This file says what is added. The town is `specs/design/world-04/fairgrounds/fourfair.md`.

## 1. Four different things to do
| Stall | Keeper | The player | The decision | Spec |
|-------|--------|-----------|--------------|------|
| Paddock Builder | Wangari | pulls the corner of a fence until there is grass for every animal, or the roll of fence runs out | which shape gives enough room | `w04-paddock-builder.md` |
| Rope and Tailor | Rayhan | pulls rope along a ruler in small units, and cuts it | how many small units a big one is | `w04-rope-and-tailor.md` |
| Science Fair | Percy | is the judge: measures each plant, writes its height in the ledger, and gives the ribbon | which eighth the tip stands at, and which height is more, or by how much | `w04-science-fair.md` |
| Festival Planner | Hedy | puts acts on a stage until its time is filled exactly | which measures add up, in which units | `w04-festival-planner.md` |

Together they are what measuring is for: making a thing fit. What is measured is drawn at one scale wherever it is there to be measured.

## 2. What these four add
- FR-01: **Everything has its name** (TS-61). The owner on the spool of fence in the first build: "That's just a circle with a "x of y yards left" label. Yards of what?" "We need to be very explicit about [what] things are on the screen." **(owner, Dec 30)** So each stall's file lists what is on its screen and what it is called there, and nothing is on the screen that isn't in that list, but for the room and the keeper.
- FR-02: **The job stays in sight.** What the keeper says at the start is the job, in at most a dozen words, and it stays until Submit, in place of the opening line that fades (as TE-20 has it). Only where nothing more can be done until something is taken back does the keeper say that instead, for as long as it is so (RO-17).
- FR-03: **Nothing lies over anything that is used.** "In the demo, the slider runs under the -/+ buttons." "Please ensure the final gameplay is smooth and well laid out." **(owner, Dec 30)** What a finger drags has its whole way to itself: no button, card or label is on it or comes within 8 dp of it, from its one end to its other, in every window of SH-30 and in the unfolded phone's two shapes (1000 by 900 and 900 by 1000).
- FR-04: **Easy to take hold of.** What can be dragged is taken by a touch anywhere on it or within 16 dp of it, the nearest one if there are two. It follows the finger from the first movement, a little above it, so that the finger doesn't hide it. Where it would go is lit while it is held, and a drop within 40 dp of a place goes there. A drop anywhere else takes it back, with no word. Each can be done by taps as well (SH-33).
- FR-05: **The last part of a slow pull is easy.** Where a drag sets a number, two buttons beside the number take it one less and one more.
- FR-06: **The notepad only lies over the shop.** Its button has its corner (SH-35), and when it is open nothing in the shop moves or changes its size for it. **(owner, Dec 30)** It can be dragged, and one tap puts it away. So of SH-36 these four keep only where it opens.
- FR-07: **The smallest phones.** In windows of 320 by 568, 568 by 320, 360 by 640 and 640 by 360 every level of all four can be played and read. Things may stand closer together there, decoration may be left out, and so may what is said twice, but everything to touch is in the window, 44 dp or more, with nothing over it, and no words lie over others. FR-03's 8 dp and SH-30's sizes for words don't hold there: words are about 10 dp or more, but for the number on a ribbon and the name of the ledger that the goat has in its mouth. What each stall does for it is in its own file (PB-07, SN-07, FV-06). Rope and Tailor has the same bands as elsewhere, and only leaves out the arrow before "put back" where that is narrow.

## 3. In the town
- FR-10: All four are built, each behind the flap of its own tent (as PT-10). No stall is locked (SH-61).

## 4. Tests
As `w04-octus-shops.md` §9, and for FR-03: at every level and in every window it names, the box of each thing that is dragged, all along its way, touches no button, card or label. For FR-07: in its four windows, at every level, at the start, with work done and at a result, everything to touch is inside, 44 dp or more in the clear and uncovered, a finger on it does what its key does, nothing that is read touches anything else that is read, and it is as big as FR-07 has it.

## 5. Not in this build
As `w04-octus-shops.md` §10.
