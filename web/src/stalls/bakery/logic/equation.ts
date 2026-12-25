// The written equation: specs/equation-building.md §3 and §7, for sums. A stall draws it, and
// reads fingers against it; everything that decides what a drop or a pull does is here.
// The built side is a sum: terms with a `+` between each pair. A term is a slot, open or holding a
// value; `given` ones came with the round and stay put (EQ-07).
import { add, compare, frac, type Fraction } from './fraction.ts'

export type Origin = 'given' | 'placed'

/** A value written in a slot, from a scalar pile. */
export interface Value<Pile extends string> {
  readonly id: number
  readonly pile: Pile
}

export interface Term<Pile extends string> {
  readonly id: number
  readonly origin: Origin
  value: Value<Pile> | null
}

export interface Plus {
  readonly id: number
  readonly origin: Origin
}

export interface Rules<Pile extends string> {
  /** How many slots the round gives, joined by given `+`. */
  readonly given: number
  /** The slot limit (EQ-09). */
  readonly limit: number
  /** What each scalar pile is worth. */
  readonly worth: Readonly<Record<Pile, Fraction>>
  /** The scalar piles on this round's bench. */
  readonly piles: readonly Pile[]
  /** A limit from the stall's world, such as the Bakery's jug (EQ-09). */
  readonly most?: Fraction
}

/** An unfinished equation as plain data, to store (GF-10): each slot and `+`, in order. */
export interface Written {
  readonly terms: readonly (readonly [Origin, string | null])[]
  readonly pluses: readonly Origin[]
}

let ids = 0
const newId = (): number => ++ids

export class Equation<Pile extends string> {
  readonly rules: Rules<Pile>
  readonly terms: Term<Pile>[]
  readonly pluses: Plus[]

  constructor(rules: Rules<Pile>) {
    this.rules = rules
    this.terms = Array.from({ length: rules.given }, () => ({
      id: newId(),
      origin: 'given',
      value: null,
    }))
    this.pluses = Array.from({ length: rules.given - 1 }, () => ({ id: newId(), origin: 'given' }))
  }

  /** EQ-20: exact. Open slots count for nothing. */
  total(): Fraction {
    return this.terms.reduce(
      (sum, t) => (t.value ? add(sum, this.rules.worth[t.value.pile]) : sum),
      frac(0),
    )
  }

  /** The values in the order they are written; what the stall plays out (EQ-19). */
  values(): Pile[] {
    return this.terms.flatMap((t) => (t.value ? [t.value.pile] : []))
  }

  /** EQ-18: no open slot, and at least one value. */
  complete(): boolean {
    return this.terms.length > 0 && this.terms.every((t) => t.value !== null)
  }

  /** EQ-09: whether a `+` may still open the equation. */
  canExtend(): boolean {
    return this.terms.length < this.rules.limit
  }

  /**
   * EQ-02: write a value in an open slot. False where the world's limit refuses it; then the slot
   * and its `+` go too if the player added them (BK-122).
   */
  write(term: Term<Pile>, pile: Pile): boolean {
    const { most, worth } = this.rules
    if (most && compare(add(this.total(), worth[pile]), most) > 0) {
      const plus = this.plusOf(term)
      if (plus) this.removePlus(plus)
      return false
    }
    term.value = { id: newId(), pile }
    return true
  }

  /** EQ-03, EQ-04: `+` on a side of a term writes itself and a new slot. Null at the slot limit. */
  extend(term: Term<Pile>, side: -1 | 1): Term<Pile> | null {
    const i = this.terms.indexOf(term)
    if (i < 0 || !this.canExtend()) return null
    const slot: Term<Pile> = { id: newId(), origin: 'placed', value: null }
    this.terms.splice(side > 0 ? i + 1 : i, 0, slot)
    this.pluses.splice(i, 0, { id: newId(), origin: 'placed' })
    return slot
  }

  /**
   * EQ-07: the slot a placed `+` takes with it. The given `+`s split the sum into stretches, each
   * with one given slot; a placed `+` takes the slot next to it on the side away from its stretch's
   * given slot. Read from where it stands now, because a later `+` can land in between.
   */
  slotOf(plus: Plus): Term<Pile> | undefined {
    const i = this.pluses.indexOf(plus)
    return this.terms[i < this.givenIn(i) ? i : i + 1]
  }

  /** The placed `+` that goes with a placed slot; null for a given slot. */
  plusOf(term: Term<Pile>): Plus | null {
    if (term.origin === 'given') return null
    return this.pluses.find((p) => p.origin === 'placed' && this.slotOf(p) === term) ?? null
  }

  /** EQ-07: pull a placed `+` off, with its slot. */
  removePlus(plus: Plus): Term<Pile> | null {
    const slot = plus.origin === 'placed' ? this.slotOf(plus) : undefined
    if (!slot) return null
    this.terms.splice(this.terms.indexOf(slot), 1)
    this.pluses.splice(this.pluses.indexOf(plus), 1)
    return slot
  }

  /** The index of the given slot in the stretch that holds the `+` at `i`. */
  private givenIn(i: number): number {
    let from = i
    while (from > 0 && this.pluses[from - 1]?.origin === 'placed') from--
    let given = from
    while (this.terms[given]?.origin !== 'given') given++
    return given
  }

  written(): Written {
    return {
      terms: this.terms.map((t) => [t.origin, t.value?.pile ?? null] as const),
      pluses: this.pluses.map((p) => p.origin),
    }
  }

  /** GF-10: the equation as it was, or null where the data can't be one of this round's. */
  static from<Pile extends string>(rules: Rules<Pile>, w: Written): Equation<Pile> | null {
    const { terms, pluses } = w
    if (terms.length < rules.given || terms.length > rules.limit) return null
    if (pluses.length !== terms.length - 1) return null
    const e = new Equation(rules)
    e.terms.length = 0
    e.pluses.length = 0
    for (const [origin, pile] of terms) {
      const known = rules.piles.find((p) => p === pile)
      if (pile !== null && known === undefined) return null
      e.terms.push({ id: newId(), origin, value: known ? { id: newId(), pile: known } : null })
    }
    for (const origin of pluses) e.pluses.push({ id: newId(), origin })
    // One given slot in every stretch between given `+`s, as every equation built by hand has.
    let givens = 0
    for (const [i, t] of e.terms.entries()) {
      if (t.origin === 'given') givens++
      const next = e.pluses[i]
      if (next === undefined || next.origin === 'given') {
        if (givens !== 1) return null
        givens = 0
      }
    }
    if (e.pluses.filter((p) => p.origin === 'given').length !== rules.given - 1) return null
    if (rules.most && compare(e.total(), rules.most) > 0) return null
    return e
  }
}
