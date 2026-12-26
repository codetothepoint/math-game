export const SETTLE: number
export const LATE: number
export function due<E extends { readonly at: number }>(events: E[], t: number): E[]
