// The things on the shelf in Price Tags (specs/stalls/w04-price-tags.md PT-01): each about 100 across, standing on y = 48.
import { box, INK, oval, path } from '../../town-games/draw.ts'

export interface Thing {
  /** What a screen reader calls it. */
  readonly name: string
  readonly art: string
}
const shine = (d: string): string => path(d, { ink: 'rgba(255,255,255,.65)', w: 5 })
export const GOODS: readonly Thing[] = [
  {
    name: 'the teapot',
    art:
      path('M-30 2Q-60 -18 -52 -30L-42 -34Q-44 -18 -22 -12Z', { fill: '#5ea4d8', w: 4.5 }) +
      path('M34 -16q26 -6 22 14t-30 20', { w: 15 }) +
      path('M34 -16q26 -6 22 14t-30 20', { ink: '#5ea4d8', w: 6 }) +
      oval(2, 12, 40, 35, { fill: '#5ea4d8', w: 4.5 }) +
      path('M-22 -16Q2 -36 26 -16Q2 -6 -22 -16Z', { fill: '#fbc84a', w: 4 }) +
      oval(2, -30, 7, 7, { fill: '#e0564a', w: 4 }) +
      path('M-14 16q8 10 16 0t16 0', { ink: '#fff', w: 5 }) +
      shine('M-26 4q2 -12 10 -16') +
      path('M-18 47h40', { w: 6 }),
  },
  {
    name: 'the cactus',
    art:
      path('M-14 10V-28Q-14 -48 2 -48T18 -28V10Z', { fill: '#6fbb63', w: 4.5 }) +
      path('M-14 2h-14q-10 0 -10 -12v-12', { w: 17 }) +
      path('M-14 2h-14q-10 0 -10 -12v-12', { ink: '#6fbb63', w: 9 }) +
      path('M18 -8h10q9 0 9 -10v-8', { w: 16 }) +
      path('M18 -8h10q9 0 9 -10v-8', { ink: '#6fbb63', w: 8 }) +
      path('M-6 -34v6M6 -24v6M-5 -14v6M8 -4v5', { ink: '#2f6d36', w: 3 }) +
      oval(4, -50, 9, 7, { fill: '#ff8fa8', w: 3.5 }) +
      path('M-26 8H30L24 48H-20Z', { fill: '#e08a4a', w: 4.5 }) +
      path('M-28 6H32V18H-28Z', { fill: '#f0a468', w: 4 }),
  },
  {
    name: 'the garden gnome',
    art:
      path('M-26 48Q-32 8 0 6Q32 8 26 48Z', { fill: '#4fb0a6', w: 4.5 }) +
      path('M-22 46h18v-8h-12q-6 0 -6 8ZM4 46h18q0 -8 -6 -8H4Z', { fill: '#5a3a28', w: 3.5 }) +
      path('M-22 -8Q-26 34 0 38Q26 34 22 -8Z', { fill: '#fffaf0', w: 4 }) +
      path('M-26 -8Q-10 -20 26 -8Q12 -54 -8 -56Q-20 -34 -26 -8Z', { fill: '#e0564a', w: 4.5 }) +
      oval(0, 4, 7, 6, { fill: '#f2a07c', w: 3.5 }) +
      oval(-10, -3, 3, 4, { fill: INK, w: 0 }) +
      oval(10, -3, 3, 4, { fill: INK, w: 0 }) +
      path('M-8 16q8 6 16 0', { w: 3.5 }),
  },
  {
    name: 'the trumpet',
    art:
      path('M-50 6H20', { w: 14 }) +
      path('M-20 6v14q0 10 10 10H12q10 0 10 -10V6', { w: 12 }) +
      path('M-20 6v14q0 10 10 10H12q10 0 10 -10V6', { ink: '#f0c04a', w: 5 }) +
      path('M14 0Q36 -2 50 -26V38Q36 14 14 12Z', { fill: '#fbc84a', w: 4.5 }) +
      path('M-50 6H20', { ink: '#fbc84a', w: 6 }) +
      path('M-10 0v-14M2 0v-14M14 0v-14', { ink: '#8a5a12', w: 7 }) +
      path('M-15 -16h10M-3 -16h10M9 -16h10', { w: 6 }) +
      path('M-54 -2v16', { w: 7 }) +
      path('M-34 48L-24 30M30 48L22 30M-40 48h80', { ink: '#8a5426', w: 6 }),
  },
  {
    name: 'the rain boot',
    art:
      path('M-22 -46H16V8Q50 10 48 36H-22Z', { fill: '#fbc84a', w: 4.5 }) +
      path('M-24 36H50V48H-24Z', { fill: '#8a5a12', w: 4.5 }) +
      path('M-26 -48H20V-34H-26Z', { fill: '#fff1b8', w: 4 }) +
      path('M4 8q10 8 10 28', { ink: '#d99a1e', w: 4 }) +
      shine('M-12 -24V20'),
  },
  {
    name: 'the globe',
    art:
      path('M0 36V44M-24 48H24', { w: 9 }) +
      oval(0, -4, 34, 34, { fill: '#7fc7e8', w: 4.5 }) +
      path('M-24 -18q12 -14 22 -8q4 8 -4 12q6 10 -4 16q-14 -2 -14 -20Z', {
        fill: '#7cc36a',
        w: 3,
      }) +
      path('M10 -8q14 -8 18 4q-2 16 -12 18q-10 -8 -6 -22Z', { fill: '#7cc36a', w: 3 }) +
      path('M-26 -36Q-54 -4 -22 28Q-10 38 6 38', { ink: '#8a5426', w: 6 }) +
      oval(-20, -34, 5, 5, { fill: '#e0564a', w: 3.5 }),
  },
  {
    name: 'the goldfish bowl',
    art:
      path('M-22 -36H22Q50 -10 40 22Q32 48 0 48T-40 22Q-50 -10 -22 -36Z', {
        fill: '#d8f1f8',
        w: 4.5,
      }) +
      path('M-41 -6q10 -7 20 0t21 0t21 0t20 0Q46 46 0 46T-41 -6Z', { fill: '#8fd3ea', w: 0 }) +
      path('M12 16L30 4V28Z', { fill: '#f08a24', w: 3.5 }) +
      oval(-4, 16, 19, 12, { fill: '#ff9d3d', w: 4 }) +
      oval(-13, 13, 3, 4, { fill: INK, w: 0 }) +
      oval(-26, -2, 3, 3, { ink: '#fff', w: 3 }) +
      path('M-26 -38H26', { w: 8 }) +
      path('M20 44q-6 -14 2 -24', { ink: '#4f9a55', w: 5 }),
  },
  {
    name: 'the alarm clock',
    art:
      path('M-24 36L-34 48M24 36L34 48', { w: 8 }) +
      path('M-40 -26A20 20 0 0 1 -10 -42ZM40 -26A20 20 0 0 0 10 -42Z', {
        fill: '#fbc84a',
        w: 4.5,
      }) +
      path('M0 -34V-48M-8 -48H8', { w: 6 }) +
      oval(0, 4, 38, 38, { fill: '#e0564a', w: 4.5 }) +
      oval(0, 4, 27, 27, { fill: '#fffaf0', w: 3.5 }) +
      path('M0 4V-14M0 4L14 12', { w: 5 }) +
      path('M0 -19v2M0 25v2M-23 4h2M21 4h2', { w: 4 }),
  },
  {
    name: 'the toaster',
    art:
      path('M-20 -14V-34Q-26 -48 -8 -46H8Q26 -48 20 -34V-14Z', { fill: '#f0c78c', w: 4.5 }) +
      path('M-12 -16V-34H12V-16Z', { fill: '#fbe3b5', w: 0 }) +
      box(-46, -16, 92, 58, 18, { fill: '#b9c9d8', w: 4.5 }) +
      path('M-28 -16H28', { w: 7 }) +
      path('M46 2h12', { w: 8 }) +
      oval(-22, 22, 7, 7, { fill: '#e0564a', w: 3.5 }) +
      path('M-34 47h12M22 47h12', { w: 7 }) +
      shine('M-34 -2H10'),
  },
]
