// specs/stalls/w04-bakery.md BK-10: every amount and measure is an exact fraction. No floating
// point anywhere in a decision or a result. A Fraction keeps the form it was written in (BK-20,
// BK-70 need 6/8 and 2/4 shown unreduced); comparisons go by value.

export interface Fraction {
  /** Numerator as written. */
  readonly n: number
  /** Denominator as written, always a positive integer. */
  readonly d: number
}

export function frac(n: number, d = 1): Fraction {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d)) {
    throw new Error(`fraction parts must be integers: ${String(n)}/${String(d)}`)
  }
  if (d <= 0) throw new Error(`fraction denominator must be positive: ${String(n)}/${String(d)}`)
  if (n < 0) throw new Error(`fraction must not be negative: ${String(n)}/${String(d)}`)
  return Object.freeze({ n, d })
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a)
  let y = Math.abs(b)
  while (y !== 0) {
    const t = x % y
    x = y
    y = t
  }
  return x
}

/** Lowest terms. 0 reduces to 0/1. */
export function reduce(f: Fraction): Fraction {
  if (f.n === 0) return frac(0, 1)
  const g = gcd(f.n, f.d)
  return frac(f.n / g, f.d / g)
}

/** Same value (3/4 equals 6/8). */
export function equals(a: Fraction, b: Fraction): boolean {
  return a.n * b.d === b.n * a.d
}

/** Same written form (3/4 is not 6/8). */
export function sameWritten(a: Fraction, b: Fraction): boolean {
  return a.n === b.n && a.d === b.d
}

/** Negative, zero or positive as a is less than, equal to or greater than b. */
export function compare(a: Fraction, b: Fraction): number {
  return Math.sign(a.n * b.d - b.n * a.d)
}

export function times(a: Fraction, b: Fraction): Fraction {
  return reduce(frac(a.n * b.n, a.d * b.d))
}

export function timesInt(a: Fraction, k: number): Fraction {
  return reduce(frac(a.n * k, a.d))
}

export function dividedBy(a: Fraction, b: Fraction): Fraction {
  if (b.n === 0) throw new Error('division by zero')
  return reduce(frac(a.n * b.d, a.d * b.n))
}

/** True when the value is a whole number (8/8, 2/1). */
export function isWhole(f: Fraction): boolean {
  return f.n % f.d === 0
}

/** As written: "3/4", or "1" for a whole written with denominator 1. */
export function toText(f: Fraction): string {
  return f.d === 1 ? String(f.n) : `${String(f.n)}/${String(f.d)}`
}
