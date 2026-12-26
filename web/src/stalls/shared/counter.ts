// The counter wheels (specs/counter-wheels.md §2): one wheel for each place, set by a finger, a tap or a key. No drawing and no
// clock of its own: `wheels.js` draws it, and the stall steps it. Digits run from the largest place to the ones.

/** CW-07: a number as digits, zeros at the front included. */
export function digitsOf(n: number, wheels: number): number[] {
  return Array.from({ length: wheels }, (_, i) => Math.floor(n / 10 ** (wheels - 1 - i)) % 10)
}
export function numberOf(digits: readonly number[]): number {
  return digits.reduce((sum, d) => sum * 10 + d, 0)
}

/** CW-04: past 9 comes 0. */
const wrap = (v: number, by: number): number => ((v % by) + by) % by

/** How quickly a wheel that was let go settles: about a tenth of a second for most of the way. */
const SETTLE = 0.018

/**
 * The wheels as they stand and turn. `at` is where each has rolled to, in digits: 3.5 is halfway from 3 to 4. The number is
 * always the digit nearest the middle, so it changes while the finger moves (WF-07) and is exactly what the wheels show.
 */
export class Counter {
  /** Where each wheel is, and where it is rolling to. It runs on past 9, so a wheel never spins back through its digits. */
  readonly at: number[]
  readonly #to: number[]
  readonly #calm: boolean
  #held: { wheel: number; from: number } | null = null

  constructor(wheels: number, n = 0, calm = false) {
    this.at = digitsOf(n, wheels)
    this.#to = [...this.at]
    this.#calm = calm
  }

  get digits(): number[] {
    return this.#to.map((v) => wrap(Math.round(v), 10))
  }
  get number(): number {
    return numberOf(this.digits)
  }
  get held(): number | null {
    return this.#held?.wheel ?? null
  }

  /** The wheels turn to another number, each the short way round (CW-24). */
  show(n: number): void {
    this.#held = null
    digitsOf(n, this.#to.length).forEach((d, i) => {
      const from = Math.round(this.#to[i] ?? 0)
      const by = wrap(d - from, 10)
      this.#roll(i, from + (by > 5 ? by - 10 : by))
    })
  }
  #roll(i: number, to: number): void {
    this.#to[i] = to
    if (this.#calm) this.at[i] = to
  }

  /** CW-03: one more or one less, by a tap or a key. */
  turn(i: number, by: number): void {
    this.#roll(i, Math.round(this.#to[i] ?? 0) + by)
  }
  /** CW-03: a digit key. */
  set(i: number, digit: number): void {
    const digits = this.digits
    digits[i] = digit
    this.show(numberOf(digits))
  }

  /** A finger takes a wheel, and it follows: `moved` is how far down the finger has gone, in digits. */
  grab(i: number): void {
    this.#held = { wheel: i, from: Math.round(this.#to[i] ?? 0) }
  }
  /** Returns true where the digit changed. */
  drag(moved: number): boolean {
    if (!this.#held) return false
    const { wheel, from } = this.#held
    const was = Math.round(this.#to[wheel] ?? 0)
    this.#to[wheel] = from + moved
    // CW-10: under reduce motion a digit changes at once, with no roll.
    this.at[wheel] = this.#calm ? Math.round(from + moved) : from + moved
    return Math.round(from + moved) !== was
  }
  /** Let go, it settles on the digit it shows. */
  release(): void {
    if (!this.#held) return
    const { wheel } = this.#held
    this.#held = null
    this.#roll(wheel, Math.round(this.#to[wheel] ?? 0))
  }

  /** `ms` later. Returns true while a wheel is still rolling. */
  step(ms: number): boolean {
    let rolling = false
    this.at.forEach((v, i) => {
      const to = this.#to[i] ?? 0
      if (this.held === i) return
      if (Math.abs(to - v) < 0.004) {
        this.at[i] = to
        return
      }
      this.at[i] = to + (v - to) * Math.exp(-ms * SETTLE)
      rolling = true
    })
    return rolling
  }
}
