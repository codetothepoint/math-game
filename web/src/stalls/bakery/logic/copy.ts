// specs/stalls/w04-bakery.md §8 (BK-60 to BK-63): Ada's lines and how fractions are read. Copy
// rules (tier-adventure §3.6): jobs, not questions; "Not yet", never "wrong", "incorrect", "try
// again" or an exclamation mark. Every string the stall can show is listed by all-strings.ts and
// checked by a unit test.
import { reduce, type Fraction } from './fraction.ts'
import type { FlourMeasureId, MeasureId, Round, Unit } from './pool.ts'
import type { Band } from './result.ts'
import type { SlateLine } from './slate.ts'

// Lines that are not built from a round.
export const HINT_OFFER = "The glass jug's here if you want it." // BK-87
export const JUG_FULL_LINE = "That's all the jug holds." // BK-32
export const TRAY_FULL_LINE = "That's all the tray holds." // BK-32 (build choice)

// BK-63: every interface word the player can see or hear read by a screen reader, in one place;
// the scene and the builder take them from here (BK-35, BK-36, BK-74, BK-78, BK-87, BK-92).
export const LABELS = Object.freeze({
  intoTheBowl: 'Into the bowl',
  nextBatch: 'Next batch',
  useTheJug: 'Use the jug',
  turnSideways: 'Turn the phone sideways to play.',
  menu: 'Menu',
  leave: 'Leave',
  sound: 'Sound',
  sack: 'The flour sack',
  basket: 'The egg basket',
  board: 'The board',
  emptySlot: 'Empty slot',
  slate: 'The slate',
  jug: 'The glass jug',
  eggTray: 'The egg tray',
  anEgg: 'An egg',
})

/** BK-86: the star meter's words, by stars earned (0 to 3). */
export const STAR_WORDS = Object.freeze([
  'No stars yet',
  'One star of three',
  'Two stars of three',
  'Three stars',
] as const)

/** BK-92, harness H-25: the builder's words on the Stall screen. */
export const BUILDER = Object.freeze({
  heading: 'Builder',
  starMeter: 'Star meter',
  startAtLevel: 'Start at level',
  startOver: 'Start over',
  confirmStartOver: 'Tap again to start over',
  startedOver: 'Started over: level 1, no stars, a clean slate.',
})

/** BK-92: the line confirming a builder level (the only place a level is named). */
export function builderLevelLine(level: number): string {
  return `Play starts at challenge level ${String(level)}.`
}

const NUMBER_WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
] as const

export function numberWord(n: number): string {
  const w = NUMBER_WORDS[n]
  if (w === undefined) throw new Error(`no word for ${String(n)}`)
  return w
}

const ORDINALS: Readonly<Record<number, readonly [string, string]>> = {
  2: ['half', 'halves'],
  3: ['third', 'thirds'],
  4: ['quarter', 'quarters'],
  5: ['fifth', 'fifths'],
  6: ['sixth', 'sixths'],
  8: ['eighth', 'eighths'],
  10: ['tenth', 'tenths'],
  12: ['twelfth', 'twelfths'],
  16: ['sixteenth', 'sixteenths'],
}

function ordinal(d: number, plural: boolean): string {
  const o = ORDINALS[d]
  if (!o) throw new Error(`no ordinal for ${String(d)}`)
  return plural ? o[1] : o[0]
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function whole(f: Fraction, unit: Unit): string {
  const k = f.n / f.d
  return k === 1 ? `one ${unit}` : `${numberWord(k)} ${unit}s`
}

/**
 * BK-61: a fraction of a unit read aloud, as written ("three quarters of a cup", "six eighths of
 * a cup", "half a dozen", "one cup").
 */
export function readAmount(f: Fraction, unit: Unit): string {
  if (f.d === 1) return whole(f, unit)
  if (f.n === 1) {
    if (f.d === 2) return `half a ${unit}`
    if (f.d === 3) return `a third of a ${unit}`
    if (f.d === 4) return `a quarter of a ${unit}`
    return `one ${ordinal(f.d, false)} of a ${unit}`
  }
  return `${numberWord(f.n)} ${ordinal(f.d, true)} of a ${unit}`
}

/** The fraction alone, as written ("three quarters", "six eighths", "a half"); wholes keep the unit. */
export function readBare(f: Fraction, unit: Unit): string {
  if (f.d === 1) return whole(f, unit)
  if (f.n === 1) {
    if (f.d === 2 || f.d === 3 || f.d === 4) return `a ${ordinal(f.d, false)}`
    return `one ${ordinal(f.d, false)}`
  }
  return `${numberWord(f.n)} ${ordinal(f.d, true)}`
}

/** The other way a fraction is said, where it differs (quarters are also fourths). */
function otherWay(f: Fraction): string | null {
  if (f.d !== 4) return null
  return f.n === 1 ? 'a fourth' : `${numberWord(f.n)} fourths`
}

/** BK-61: tapping a fraction on an object reads it, both ways where they differ. */
export function readOnTap(f: Fraction, unit: Unit): string {
  const other = otherWay(f)
  return `${capitalize(readBare(f, unit))}${other ? `, also said ${other}` : ''}.`
}

const MEASURE_NAMES: Readonly<Record<FlourMeasureId, string>> = {
  half: 'half cup',
  third: 'third cup',
  quarter: 'quarter cup',
  eighth: 'little eighth scoop',
}

/** BK-61: "the half cup" … "the little eighth scoop", without the article. */
export function measureName(m: FlourMeasureId): string {
  return MEASURE_NAMES[m]
}

/** A measure piece's name on the tray ("Half cup", "Little eighth scoop", "An egg"). */
export function measureLabel(m: MeasureId): string {
  return m === 'egg' ? LABELS.anEgg : capitalize(measureName(m))
}

/** A filled slot's name: the measure in it, which a tap tips back (BK-33). */
export function slotLabel(m: MeasureId): string {
  return `${measureLabel(m)}, tip it back`
}

/** The recipe card's name, with its amount read aloud (BK-61). */
export function cardLabel(amount: Fraction, unit: Unit): string {
  return `The recipe card: ${readAmount(amount, unit)}`
}

function flourMeasure(m: MeasureId): FlourMeasureId {
  if (m === 'egg') throw new Error('eggs are not a flour measure')
  return m
}

const BATCH_TEXT = {
  rolls: 'a tray of rolls',
  biscuits: 'a pan of biscuits',
  cake: 'a cake',
} as const

/**
 * BK-60: the job line. `firstOfVisit` adds the reason clause at levels 1 and 2.
 * QUESTION: BK-24 names the batch "a tray of rolls"; D §4.1's example says "Tray of rolls next."
 * Built: BK-24's words, capitalised ("A tray of rolls next."), matching level 3's "A cake next."
 */
export function jobLine(round: Round, firstOfVisit: boolean): string {
  const amount = capitalize(readAmount(round.amount, round.unit))
  const batch = capitalize(BATCH_TEXT[round.batch])
  switch (round.level) {
    case 1:
    case 2: {
      const m = measureName(flourMeasure(round.measures[0] ?? 'egg'))
      const tail = firstOfVisit
        ? `The other cups have gone next door, so all we've got is the ${m}.`
        : `Use the ${m}.`
      return `${batch} next. ${amount} of flour. ${tail}`
    }
    case 3:
      return `A cake next. ${amount} eggs.`
    case 4: {
      const m = measureName(flourMeasure(round.measures[0] ?? 'egg'))
      return `One of my old cards. ${amount} of flour. The ${m} is back, so use that.`
    }
    case 5:
      return `${batch} next. ${amount} of flour. Pick a measure off the tray.`
  }
}

/**
 * BK-62, the card: on the first round whose amount is a fraction.
 * QUESTION: the line says "the cup is split"; if the first fraction round is an egg round (only
 * possible from the builder), built: the round's unit ("the dozen is split").
 * QUESTION: BK-62 adds "also said three fourths" for 3/4 only; built: for every quarter amount
 * (1/4 gets "also said a fourth"), as BK-61's tap reading does.
 */
export function cardTeachingLine(amount: Fraction, unit: Unit): string {
  const other = otherWay(amount)
  return (
    `${capitalize(readBare(amount, unit))}${other ? `, also said ${other}` : ''}. ` +
    `The bottom number says the ${unit} is split into ${String(amount.d)} equal parts. ` +
    `The top number says take ${String(amount.n)} of them.`
  )
}

/** BK-62, each flour measure the first time it is in play. */
export function measureTeachingLine(m: FlourMeasureId): string {
  const d = { half: 2, third: 3, quarter: 4, eighth: 8 }[m]
  return `This ${measureName(m)} holds one ${ordinal(d, false)}. ${capitalize(numberWord(d))} of them fill the cup.`
}

/**
 * BK-62, the slate, on the first proper result: "{left} is the same amount of flour as {right}.
 * Same flour, smaller scoops." ("bigger" where the measure is bigger than the amount's parts, as at
 * level 4); for eggs "{left} is the same number of eggs as {right}. Same eggs, counted in
 * twelfths." An equality whose sides are written the same is never chalked (BK-70), so never
 * taught.
 * QUESTION: BK-62 writes "{left} ... {right}"; D §5's own example ("Six eighths is the same amount
 * of flour as three quarters") puts the slate's right side (the count) first. Built: D's order,
 * since the design wins over the build spec (§14), for eggs as for flour.
 */
export function slateTeachingLine(line: SlateLine): string {
  const first = capitalize(readBare(line.right, line.unit))
  const second = readBare(line.left, line.unit)
  if (line.unit === 'dozen') {
    return `${first} is the same number of eggs as ${second}. Same eggs, counted in twelfths.`
  }
  const size = line.right.d < line.left.d ? 'bigger' : 'smaller'
  return `${first} is the same amount of flour as ${second}. Same flour, ${size} scoops.`
}

/** BK-62, the first egg round. */
export function eggTeachingLine(amount: Fraction): string {
  return `A dozen is 12. ${capitalize(readAmount(amount, 'dozen'))}.`
}

/**
 * BK-62, the first level-4 round, said before the job. It names no count: the amount's reduced
 * form ("Six eighths is three quarters") would give the count of the measure in play, so it waits
 * for the why step (`oldCardWhyLine`).
 */
export function oldCardTeachingLine(round: Round): string {
  const m = measureName(flourMeasure(round.measures[0] ?? 'egg'))
  return (
    'I wrote these when the eighth was the only scoop we had, so they count in eighths. ' +
    `The ${m} is back now.`
  )
}

/** BK-62: D §5's last sentence, said after the first level-4 round's result, in the why step. */
export function oldCardWhyLine(round: Round): string {
  return (
    `${capitalize(readBare(round.amount, round.unit))} is ` +
    `${readBare(reduce(round.amount), round.unit)}.`
  )
}

/** BK-43: Ada's line for a proper loaf (D §7: two lines, one picked at random). */
export const PROPER_LINES = [
  "That's a proper loaf.",
  "Listen to it crackle. That's bread done right.",
] as const

/** BK-43: a proper cake, which D §7 gives no line for (build choice), picked at random. */
export const PROPER_CAKE_LINES = ["That's a proper cake.", 'That cake rose just right.'] as const

const FLOUR_MISS_LINES: Readonly<Record<Exclude<Band, 'proper'>, string>> = {
  flat: 'Not yet. A touch wet. Look at the glass jug.',
  pancake: "Not yet. That's a pancake. It wanted more flour.",
  tight: 'Not yet. A touch dry. Look at the glass jug.',
  brick: 'Not yet. You could build a wall with that one. Fewer scoops.',
}

const EGG_MISS_LINES: Readonly<Record<Exclude<Band, 'proper'>, string>> = {
  flat: 'Not yet. A touch dry. Look at the tray.',
  pancake: 'Not yet. It wanted more eggs. Look at the tray.',
  tight: 'Not yet. A touch damp. Look at the tray.',
  brick: 'Not yet. Too many eggs. Look at the tray.',
}

export function resultLine(band: Band, unit: Unit, variant = 0): string {
  if (band === 'proper') {
    const lines = unit === 'dozen' ? PROPER_CAKE_LINES : PROPER_LINES
    return lines[variant % lines.length] ?? lines[0]
  }
  return (unit === 'dozen' ? EGG_MISS_LINES : FLOUR_MISS_LINES)[band]
}

/** BK-44: level 5, a measure that cannot make the amount at any count. */
export function cantBeDoneLine(amount: Fraction, measure: FlourMeasureId): string {
  const what = measure === 'eighth' ? 'scoop' : 'cup'
  return `That ${what} won't land on ${readAmount(amount, 'cup')}. Look at the other measures on the tray.`
}

/**
 * BK-72: a slate line read aloud.
 * QUESTION: the wording is not in the spec; built: "{left} is the same as {right}."
 */
export function readSlateLine(line: SlateLine): string {
  return `${capitalize(readBare(line.left, line.unit))} is the same as ${readBare(line.right, line.unit)}.`
}
