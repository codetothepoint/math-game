// Learn how at Loading Dock (specs/stalls/w04-loading-dock.md LD-31): marbles shared into bags and jars, so that no step works
// a round (TS-35).
import { makeLesson, sumLine } from '../../shared/lesson-sheet.js'
import { box, clamp, INK, lerp, oval, shape, stroke, word } from '../../shared/pen.js'
import { LABEL, LESSON } from '../logic/index.ts'

const GLASS = [
    ['#4fb0d8', '#1d5f83'],
    ['#ee8fb0', '#8f2f52'],
    ['#fbc84a', '#7d4a0c'],
    ['#7cc36b', '#2f6a28'],
  ],
  GIVE = '#c23b14'

function marble(c, x, y, r, i) {
  const [face, line] = GLASS[i % GLASS.length]
  shape(c, oval(x, y, r), face, line, Math.max(1, r * 0.22))
  if (r > 3.4) shape(c, oval(x - r * 0.32, y - r * 0.34, r * 0.26), 'rgba(255,255,255,.85)')
}
/** A cloth bag or a glass jar, with its mouth at the top. */
function bag(c, x, y, w, h) {
  shape(
    c,
    `M${x + w * 0.2} ${y}h${w * 0.6}l${-w * 0.06} ${h * 0.14}q${w * 0.3} ${h * 0.2} ${w * 0.24} ${h * 0.56}q${-w * 0.03} ${h * 0.3} ${-w * 0.2} ${h * 0.3}h${-w * 0.56}q${-w * 0.17} 0 ${-w * 0.2} ${-h * 0.3}q${-w * 0.06} ${-h * 0.36} ${w * 0.24} ${-h * 0.56}z`,
    '#fff6e0',
    '#8b5fa8',
    3,
  )
  stroke(c, `M${x + w * 0.24} ${y + h * 0.14}h${w * 0.52}`, '#e2583a', Math.max(3, h * 0.045))
}
function jar(c, x, y, w, h) {
  shape(c, box(x + w * 0.04, y + h * 0.1, w * 0.92, h * 0.9, w * 0.18), '#eefaff', '#3b6f86', 3)
  // its rim, open
  shape(c, box(x + w * 0.12, y, w * 0.76, h * 0.12, 5), '#d3f0fb', '#3b6f86', 3)
}

/** What each step shows: `first` and `then`, how many go in each, one after the other. */
const STEPS = [
  { all: 65, into: 5, first: 0, then: 0 },
  { all: 65, into: 5, first: 0, then: 10 },
  { all: 65, into: 5, first: 10, then: 3 },
  { all: 92, into: 8, first: 10, then: 1 },
]
/** `step(i)`: how far the i-th thing of the drawing has come, 0 to 1. */
function art(c, page, a, step) {
  const { all, into, first, then } = STEPS[page],
    jars = page === 3,
    words = clamp(a.w / 20, 15, 26),
    foot = words * 2.1,
    tableH = (a.h - foot) * 0.4,
    // the marbles lie in rows of ten, in two blocks
    r = clamp(Math.min(a.w / 46, tableH / 11.5), 2.2, 10),
    deep = r * 11 + 26, // of the marbles, down to the bags
    left0 = all - into * first,
    rowsAt = (i) => {
      const block = Math.floor(i / 50),
        row = Math.floor((i % 50) / 10)
      return {
        x: a.x + a.w / 2 + (i % 10) * r * 2.1 + (block - (all > 50 ? 1 : 0.5)) * r * 22.4 + r * 1.4,
        y: top + r + 3 + row * r * 2.2,
      }
    },
    // the bags: in one row or in two, whichever makes them bigger
    shapes = [1, 2].map((lines) => {
      const per = Math.ceil(into / lines),
        room = (a.h - foot - deep - (lines - 1) * 8) / lines
      return { lines, per, room, bw: Math.min((a.w - (per - 1) * 6) / per, room, 150) }
    }),
    { lines, per, room, bw } = shapes[0].bw >= shapes[1].bw ? shapes[0] : shapes[1],
    bh = Math.min(room, bw * 1.5),
    gap = Math.min(20, (a.w - bw * per) / Math.max(1, per - 1)),
    // all of it in the middle of the panel
    top = a.y + Math.max(0, (a.h - foot - deep - lines * bh - (lines - 1) * 8) / 2),
    left = (row) => {
      const n = Math.min(per, into - row * per)
      return a.x + (a.w - bw * n - gap * (n - 1)) / 2
    },
    bagAt = (i) => ({
      x: left(Math.floor(i / per)) + (i % per) * (bw + gap),
      y: top + deep + Math.floor(i / per) * (bh + 8),
    }),
    q = Math.min(r, bw * 0.074, bh * 0.07),
    inBag = (i, j) => {
      const b = bagAt(i)
      return {
        x: b.x + bw / 2 + ((j % 5) - 2) * q * 2.15,
        y: b.y + bh * (jars ? 0.92 : 0.9) - q - Math.floor(j / 5) * q * 2.2,
      }
    }
  for (let i = 0; i < into; i++) {
    const { x, y } = bagAt(i)
    ;(jars ? jar : bag)(c, x, y, bw, bh)
  }
  // The last step gives ten, then one more. The others give once.
  const gave = [jars ? first : 0, then],
    was = jars ? 0 : first
  let given = 0
  const flying = []
  for (let i = 0; i < into; i++)
    for (let j = 0; j < was; j++) {
      const p = inBag(i, j)
      marble(c, p.x, p.y, q, i + j)
    }
  const stock = jars ? all : left0
  // The fifty go first, so that the 15 stand by themselves, a smaller problem. Of the 92 the last ones go first.
  const goes = (i) => (jars ? stock - 1 - i : i)
  gave.forEach((n, turn) => {
    for (let i = 0; i < into; i++)
      for (let j = 0; j < n; j++) {
        const from = rowsAt(goes(given++)),
          to = inBag(i, was + (turn ? gave[0] : 0) + j),
          k = step((jars ? turn * 1.9 : 0.4) + i * (jars ? 0.09 : 0.16), 460),
          b = bagAt(i),
          // in by its mouth, and down
          mouth = { x: b.x + bw / 2 + (to.x - b.x - bw / 2) * 0.7, y: b.y - q },
          [p, g, u] = k < 0.6 ? [from, mouth, k / 0.6] : [mouth, to, (k - 0.6) / 0.4]
        flying.push([lerp(p.x, g.x, u), lerp(p.y, g.y, u), lerp(r, q, k), i + j])
      }
  })
  for (let i = given; i < stock; i++) {
    const p = rowsAt(goes(i))
    marble(c, p.x, p.y, r, i)
  }
  for (const f of flying) marble(c, ...f)
  // and what it comes to, once it is there
  const told = [
    [
      ['65', INK],
      ['÷', INK],
      ['5', INK],
    ],
    [
      ['50 ÷ 5', INK],
      ['=', INK],
      ['10', GIVE],
    ],
    [
      ['10', INK],
      ['+', INK],
      ['3', GIVE],
      ['=', INK],
      ['13', INK],
    ],
    [
      ['92 ÷ 8', INK],
      ['=', INK],
      ['11 R 4', GIVE],
    ],
  ][page]
  c.save()
  c.globalAlpha *= page ? step(3.4, 300) : 1
  sumLine(
    c,
    told,
    a.x + a.w / 2,
    top + deep + lines * bh + (lines - 1) * 8 + foot * 0.6,
    words * 1.2,
    a.w - 16,
  )
  c.restore()
  if (page && stock - given) {
    // the ones that wait for the next step, counted
    c.save()
    c.globalAlpha *= step(3, 300)
    const { x, y } = rowsAt(jars ? stock - given - 1 : stock - 1)
    word(c, `${String(stock - given)} left`, x + r * 3, y, words, { align: 'left', fill: GIVE })
    c.restore()
  }
}

/** Draws one step for a window, and says where its buttons are. */
export const drawLesson = makeLesson({ pages: LESSON, label: LABEL, art })
