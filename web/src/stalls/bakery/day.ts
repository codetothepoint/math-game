/** The device's calendar day, "YYYY-MM-DD" (specs/stalls/w04-bakery.md BK-81). */
export function localDay(now: Date): string {
  const two = (n: number): string => String(n).padStart(2, '0')
  return `${String(now.getFullYear())}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}
