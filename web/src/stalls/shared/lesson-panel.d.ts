export interface Box {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
export interface PanelFrame {
  readonly side: boolean
  readonly left: number
  readonly right: number
  /** The top of the row of buttons, and its height. */
  readonly nav: number
  readonly bh: number
  /** The words' left edge and width. */
  readonly tx: number
  readonly tw: number
  readonly buttons: {
    readonly close: Box
    readonly turn: Box
    readonly back?: Box
    readonly more?: Box
  }
}
export function panelFrame(
  window: {
    readonly W: number
    readonly H: number
    readonly safe: {
      readonly top: number
      readonly right: number
      readonly bottom: number
      readonly left: number
    }
  },
  step: { readonly back: boolean; readonly more: boolean },
): PanelFrame
