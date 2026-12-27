import type { LessonPage } from '../logic/index.ts'
import type { Box, Window } from './layout.js'

export const LESSON_MS: number
/** Draws page `page` of lesson `book` in a box, `t` ms after it opened, as SVG text. */
export type LessonArt = (book: number, page: number, box: Box, t: number, calm: boolean) => string
/** The panel's own colors, where a stall's world isn't Tessera (specs/towns-and-stalls.md TS-37). */
export interface LessonLook {
  readonly frame: string
  readonly paper: string
  readonly art: string
  readonly ink: string
  /** The dot of this page, and the others'. */
  readonly dots: readonly [here: string, other: string]
  readonly go: { readonly fill: string; readonly edge: string }
  readonly more: { readonly fill: string; readonly edge: string }
  /** Back, and the round close button. */
  readonly quiet: { readonly fill: string; readonly edge: string }
}
export interface Lessons {
  readonly lessons: readonly (readonly LessonPage[])[]
  readonly art: LessonArt
  readonly look?: LessonLook
}
export type LessonButton = 'close' | 'turn' | 'back' | 'more'
export function lessonPage(
  at: { readonly book: number; readonly page: number },
  t: number,
  window: Window,
  calm: boolean,
  own?: Lessons,
): { svg: string; buttons: Partial<Record<LessonButton, Box>> }
