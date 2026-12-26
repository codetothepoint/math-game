// Calendar days, "YYYY-MM-DD" in the device's local time (specs/stalls/w04-bakery.md BK-81). Only `localDay` is ever given a
// clock's time; the rules are handed the day as text.
export function localDay(now: Date): string {
  const two = (n: number): string => String(n).padStart(2, '0')
  return `${String(now.getFullYear())}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}

export function isDay(s: unknown): s is string {
  return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
}
