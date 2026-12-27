/** How a number is written: from a thousand on with a comma (WF-18). */
export const num = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, ',')
