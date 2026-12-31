export const JOB_INK: string
export const OWN_INK: string
export function drawDocket(
  c: CanvasRenderingContext2D,
  docket: object,
  how?: {
    readonly framed?: number | string | null
    readonly lit?: number | string | null
    readonly right?: boolean
  },
): void
