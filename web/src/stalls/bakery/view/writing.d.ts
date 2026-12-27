import type { Box } from './layout.js'

export const PRINT: string
export const CHALK: string
export const INK: string
export function fracSvg(
  n: number | string,
  d: number | string,
  look?: { size?: number; fill?: string; font?: string; weight?: number; bar?: number },
): string
export function button(
  b: Box,
  label: string,
  look?: { on?: boolean; fill?: string; edge?: string; size?: number },
): string
export function widthOf(text: string, size: number, weight?: number, font?: string): number
export function wrap(text: string, width: number, size: number): string[]
export function richText(
  text: string,
  x: number,
  y: number,
  width: number,
  size: number,
): { h: number; svg: string }
