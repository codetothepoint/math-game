// How a lesson's pictures come up one after another (specs/stalls/w04-octus-shops.md SH-20), as the Bakery's do.
/** How far along the i-th thing on a page is, from 0 to 1, `t` ms after the page opened. */
export const stepper =
  (t: number, calm: boolean) =>
  (i: number, gap = 620, ms = 380): number => {
    const k = calm ? 1 : Math.min(1, Math.max(0, (t - 250 - i * gap) / ms))
    return 1 - (1 - k) * (1 - k)
  }
