// What a stall that draws on canvas draws with: filled shapes with one dark line round them, words, the green button, Learn
// how, a speech bubble and a hand (specs/design/world-04/look.md). Every function takes the context it draws on.
export const INK = '#4a2318'
export const PRINT = 'Fredoka, "Trebuchet MS", sans-serif'
export const HAND = 'Kalam, "Comic Sans MS", cursive'
/** The faces a drawing needs before its words are measured. */
export const FACES = ['700 20px Fredoka', '500 20px Fredoka', '700 20px Kalam']

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const ease = (t) => t * t * (3 - 2 * t)
/** The same numbers every time, for grain that must not flicker. */
export const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647

export const box = (x, y, w, h, r) => {
  const p = new Path2D()
  p.roundRect(x, y, Math.max(0, w), Math.max(0, h), Math.max(0, Math.min(r, w / 2, h / 2)))
  return p
}
export const oval = (x, y, a, b = a) => {
  const p = new Path2D()
  p.ellipse(x, y, a, b, 0, 0, Math.PI * 2)
  return p
}
export function shape(c, d, fill, line, w = 3) {
  const p = typeof d === 'string' ? new Path2D(d) : d
  if (fill) {
    c.fillStyle = fill
    c.fill(p)
  }
  if (line) {
    c.strokeStyle = line
    c.lineWidth = w
    c.lineJoin = c.lineCap = 'round'
    c.stroke(p)
  }
}
export const stroke = (c, d, line, w = 3) => shape(c, d, null, line, w)
export function at(c, x, y, k, draw, turn = 0) {
  c.save()
  c.translate(x, y)
  if (turn) c.rotate(turn)
  c.scale(k, k)
  draw(c)
  c.restore()
}
const fontOf = (size, font, weight) => `${weight} ${size}px ${font}`
export function widthOf(c, t, size, font = PRINT, weight = 700) {
  c.save()
  c.font = fontOf(size, font, weight)
  const w = c.measureText(t).width
  c.restore()
  return w
}
/** Words with their middle at `y`. Returns how wide they are. */
export function word(
  c,
  t,
  x,
  y,
  size,
  { fill = INK, font = PRINT, weight = 700, align = 'center', halo = null, hw = size * 0.22 } = {},
) {
  c.save()
  c.font = fontOf(size, font, weight)
  c.textAlign = align
  c.textBaseline = 'middle'
  if (halo) {
    c.strokeStyle = halo
    c.lineWidth = hw
    c.lineJoin = 'round'
    c.strokeText(t, x, y)
  }
  c.fillStyle = fill
  c.fillText(t, x, y)
  const w = c.measureText(t).width
  c.restore()
  return w
}
export function wrapped(c, t, w, size, weight = 700) {
  const lines = []
  let line = ''
  // Something written in numbers stays on one line.
  for (const k of t.split(/(?<![×+=]) (?![×+=] )/)) {
    const next = line ? `${line} ${k}` : k
    if (line && widthOf(c, next, size, PRINT, weight) > w) {
      lines.push(line)
      line = k
    } else line = next
  }
  return [...lines, line]
}
export function shade(c, x, y, a, b, k = 0.22) {
  shape(c, oval(x, y, a, b), `rgba(90,45,25,${k})`)
}

const GREEN = { face: '#3fa45a', edge: '#1f6a34', line: '#17512a', text: '#fff', gloss: 0.35 }
const GREY = { face: '#c9c3b4', edge: '#8b867a', line: '#8b867a', text: '#6f695b', gloss: 0.3 }
export const PLAIN = {
  face: '#fff3da',
  edge: '#9a7a4c',
  line: '#7a5a32',
  text: INK,
  gloss: 0.7,
}
/** A button, pressed down where `down`. A greyed one can't be pressed yet (EQ-18). */
export function button(c, { x, y, w, h }, text, { on = true, look = GREEN, down = false } = {}) {
  const l = on ? look : GREY,
    d = down ? 4 : 0,
    r = Math.min(18, h * 0.3)
  let size = h * 0.4
  while (size > 13 && widthOf(c, text, size) > w - 14) size -= 0.5
  shape(c, box(x, y + 6, w, h - 6, r), l.edge)
  shape(c, box(x + 1.5, y + d + 1.5, w - 3, h - 9, r), l.face, l.line, 3)
  shape(c, box(x + 9, y + d + 5, w - 18, 6, 3), `rgba(255,255,255,${l.gloss})`)
  word(c, text, x + w / 2, y + d + h / 2 - 1.5, size, { fill: l.text })
}
/** The lesson button, the biggest thing in the top bar (GF-20). */
export function learnButton(c, { x, y, w, h }, text) {
  const k = h / 56
  shape(c, box(x, y + 5 * k, w, h - 5 * k, 18 * k), '#a63a25')
  shape(c, box(x + 1, y + 1, w - 2, h - 7 * k, 18 * k), '#e2583a', '#8f2f1c', 2.4)
  at(c, x, y, k, (c) => {
    shape(c, 'M18 14q12 -5 20 2q8 -7 20 -2v24q-12 -5 -20 2q-8 -7 -20 -2z', '#fff', '#8f2f1c', 2)
    stroke(c, 'M38 16v24', '#8f2f1c', 2)
  })
  const left = 66 * k
  let size = 26 * k
  while (size > 14 && widthOf(c, text, size) > w - left - 14 * k) size -= 0.5
  word(c, text, x + (left + w - 8 * k) / 2, y + h / 2 - 2.5 * k, size, { fill: '#fff' })
}
/** A few words in a white bubble; `tip` is what its tail points at, or null for a caption nobody says. */
export function bubble(c, { x, y, w, h, lines, size }, tip) {
  const lh = size * 1.25
  shape(c, box(x + 1, y + 5, w, h, 16), 'rgba(60,30,15,.22)')
  if (tip) {
    // from the nearest edge, toward the one who speaks
    const down = tip.y > y + h,
      up = tip.y < y,
      beside = tip.x < x || tip.x > x + w
    if ((down || up) && !beside) {
      const bx = clamp(tip.x, x + 24, x + w - 24),
        by = down ? y + h - 3 : y + 3,
        ty = down ? Math.min(tip.y, by + 24) : Math.max(tip.y, by - 24)
      shape(
        c,
        `M${bx - 11} ${by}L${clamp(tip.x, bx - 16, bx + 16)} ${ty}L${bx + 11} ${by}z`,
        '#fff',
      )
    } else {
      const left = tip.x < x,
        bx = left ? x + 3 : x + w - 3,
        by = clamp(tip.y, y + 20, y + h - 20),
        tx = left ? Math.max(tip.x, bx - 22) : Math.min(tip.x, bx + 22)
      shape(c, `M${bx} ${by - 10}L${tx} ${by + 4}L${bx} ${by + 10}z`, '#fff')
    }
  }
  shape(c, box(x, y, w, h, 16), '#fff')
  lines.forEach((l, i) =>
    word(c, l, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * lh, size),
  )
}
/** The size of a bubble for some words, no wider than `most`. */
export function bubbleSize(c, text, most, size) {
  let lines = wrapped(c, text, most - 30, size)
  // More than one line breaks between its sentences, where they fit.
  const sentences = text.split(/(?<=\.) /)
  if (lines.length > 1 && sentences.every((l) => widthOf(c, l, size) <= most - 30))
    lines = sentences
  return {
    lines,
    size,
    w: Math.max(...lines.map((l) => widthOf(c, l, size))) + 30,
    h: lines.length * size * 1.25 + 20,
  }
}
/** The small hand that shows a first move; its fingertip is at the point. */
export function hand(c, x, y, k = 1, alpha = 1, turn = 0) {
  c.save()
  c.globalAlpha *= alpha
  c.translate(x, y)
  if (turn) c.rotate(turn)
  at(c, -6 * k, -2 * k, k, (c) =>
    shape(
      c,
      'M2 0q8 -8 14 0l2 20l4 -10q8 -4 12 2l0 10q8 -3 12 3l0 8q8 0 9 7l-2 22q-4 20 -26 20q-20 0 -28 -18l-14 -24q-2 -10 9 -8l8 8z',
      '#fff',
      INK,
      3.4,
    ),
  )
  c.restore()
}
