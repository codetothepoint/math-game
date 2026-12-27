// The two buttons on a shelf (specs/stalls/w04-ledger-office.md LO-03, LO-04): a crowbar and a strap, each with its word.
import { box, path } from '../../town-games/draw.ts'
import type { Rect } from '../shop/kind.ts'
import { sign } from '../shop/look.ts'
import { at as put } from './harbor.ts'
import { wide } from './paper.ts'
import { LABEL } from './words.ts'

const s1 = (v: number): string => v.toFixed(1)
const crowbar = (x: number, y: number, k: number): string =>
  put(
    x,
    y,
    path('M-13 11L7 -9Q12 -14 15 -8', { ink: '#33211a', w: 8 }) +
      path('M-13 11L7 -9Q12 -14 15 -8', { ink: '#dfe7ee', w: 3.6 }),
    k,
  )
const buckle = (x: number, y: number, k: number): string =>
  put(
    x,
    y,
    box(-13, -10, 26, 20, 3, { fill: '#f2cb92', ink: '#33211a', w: 3.4 }) +
      path('M-13 0H13M0 -10V10', { ink: '#33211a', w: 7 }) +
      path('M-12 0H12M0 -9V9', { ink: '#7fd0c6', w: 3.4 }),
    k,
  )
const LOOK = {
  break: { text: LABEL.break, icon: crowbar, fill: '#d9562f', edge: '#a8401f', ink: '#b23a16' },
  strap: { text: LABEL.strap, icon: buckle, fill: '#23877e', edge: '#0f4a45', ink: '#1b6a62' },
} as const
/**
 * One of them: the tool over its word, or beside it on a button that is too low, or only the word. `w` runs from 1 to 0 while it
 * wiggles (LO-09).
 */
export function tool(
  kind: 'break' | 'strap',
  r: Rect,
  as: 'on' | 'quiet' | 'off',
  { dp, w, calm }: { readonly dp: number; readonly w: number; readonly calm: boolean },
): string {
  const { text, icon, ...own } = LOOK[kind]
  const fill = as === 'off' ? '#b8a68c' : as === 'quiet' ? '#fffaf0' : own.fill
  const edge = as === 'off' ? '#8c7a62' : own.edge
  const ink = as === 'off' ? '#efe6d4' : as === 'quiet' ? own.ink : '#fff'
  const fs = Math.min(Math.max(15 * dp, r.h * 0.2), (r.w - 8 * dp) / (wide(text, 10) / 10))
  const tall = r.h > 50 * dp
  const side = !tall && r.w > wide(text, fs) + 40 * dp
  const [cx, cy] = [r.x + r.w / 2, r.y + r.h / 2]
  const turn = w > 0 && !calm ? Math.sin(w * 34) * 9 * Math.min(1, w * 1.6) : 0
  const grow = 1 + (w > 0 && !calm ? Math.sin((1 - w) * Math.PI) * 0.14 : 0)
  return (
    `<g transform="translate(${s1(cx)} ${s1(cy)}) rotate(${s1(turn)}) scale(${grow.toFixed(3)}) translate(${s1(-cx)} ${s1(-cy)})">` +
    box(r.x, r.y + 3 * dp, r.w, r.h, 9 * dp, { fill: edge, w: 0 }) +
    box(r.x, r.y, r.w, r.h, 9 * dp, {
      fill,
      ...(w > 0
        ? { ink: '#fbc84a', w: 4 * dp }
        : as === 'quiet'
          ? { ink: own.fill, w: 2.5 * dp }
          : { w: 0 }),
    }) +
    path(`M${s1(r.x + 9 * dp)} ${s1(r.y + 4 * dp)}h${s1(r.w - 18 * dp)}`, {
      ink: 'rgba(255,255,255,.4)',
      w: 2.4 * dp,
    }) +
    (tall
      ? `<g opacity="${as === 'off' ? '.55' : '1'}">${icon(cx, cy - fs * 0.62, (Math.min(r.h - fs, 46 * dp) / 40) * 0.95)}</g>` +
        sign(cx, cy + r.h * 0.5 - fs * 0.85, text, fs, ink)
      : side
        ? icon(r.x + 17 * dp, cy, 0.78 * dp) +
          sign(r.x + 32 * dp + (r.w - 36 * dp) / 2, cy, text, fs, ink)
        : sign(cx, cy, text, fs, ink)) +
    '</g>'
  )
}
