import type { LessonPage } from '../logic/index.ts'
import type { Box, Window } from './layout.js'

export const LESSON_MS: number
/** Draws page `page` of lesson `book` in a box, `t` ms after it opened, as SVG text. */
export type LessonArt = (book: number, page: number, box: Box, t: number, calm: boolean) => string
export interface Lessons {
  readonly lessons: readonly (readonly LessonPage[])[]
  readonly art: LessonArt
}
export type LessonButton = 'close' | 'turn' | 'back' | 'more'
export function lessonPage(
  at: { readonly book: number; readonly page: number },
  t: number,
  window: Window,
  calm: boolean,
  own?: Lessons,
): { svg: string; buttons: Partial<Record<LessonButton, Box>> }
