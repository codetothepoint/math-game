export interface Pose {
  /** The way they face: 0 to us, more to the right. */
  readonly phi?: number
  readonly step?: number | null
  readonly blink?: boolean
  /** `hm`: eyes open, and no smile. */
  readonly mood?: 'calm' | 'glad' | 'sigh' | 'hm'
  readonly wave?: number | boolean
  readonly t?: number
  /** Thinner lines where a person is drawn big. */
  readonly fine?: number
}
export type Look = Readonly<Record<string, unknown>> & { readonly name: string }
export const People: {
  draw(c: CanvasRenderingContext2D, look: Look, pose?: Pose): void
  readonly CAST: Readonly<Record<string, Look>>
}
