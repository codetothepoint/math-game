// What the port's stalls draw alike round their job (specs/stalls/w04-warehouse-floor.md WF-40): the bench's wood, Submit and
// what stands there after it, the keeper's words and the caption nobody says. Where they go is ./bench.js.
import { over } from './bench.js'
import { box, bubble, bubbleSize, button, clamp, PLAIN, shape, stroke } from './pen.js'

export const WOOD = '#5e3112'

export function drawDesk(c, { desk, W, wide }) {
  shape(c, box(desk.x, desk.y, desk.w + 2, desk.h + 2, 0), '#a9703c')
  if (wide) {
    for (let y = 52; y < desk.h; y += 56) stroke(c, `M${desk.x} ${y}H${W}`, '#96602f', 3)
    stroke(c, `M${desk.x + 5} 0V${desk.h}`, '#e8b377', 4)
    stroke(c, `M${desk.x} 0V${desk.h}`, WOOD, 5)
  } else {
    for (let y = desk.y + 58; y < desk.y + desk.h; y += 53) stroke(c, `M0 ${y}H${W}`, '#96602f', 3)
    stroke(c, `M0 ${desk.y + 7}H${W}`, '#e8b377', 4)
    stroke(c, `M0 ${desk.y}H${W}`, WOOD, 5)
  }
}

/** Submit, or once the result shows, the next round and the same one again. */
export function drawActions(c, M, label, { after, ready, pressed }) {
  if (after) {
    button(c, M.go, label.next, { down: pressed === 'go' })
    button(c, M.again, label.again, { look: PLAIN, down: pressed === 'again' })
  } else button(c, M.go, label.submit, { on: ready, down: pressed === 'go' })
}

/** TS-31: where the opening line goes, that nobody says. */
export function placeCaption(c, { caption: cap, wide, k }, text) {
  let size = 18,
    b = bubbleSize(c, text, Math.min(cap.w, 460 * k), size)
  while (size > 13 && b.h > cap.h + 14) b = bubbleSize(c, text, cap.w, --size)
  const slack = cap.w - b.w
  return {
    ...b,
    x: cap.x + (wide ? Math.max(0, slack / 2) : slack / 2),
    y: cap.y + Math.max(0, (cap.h - b.h) / 2),
  }
}
export const drawCaption = (c, M, text) => bubble(c, placeCaption(c, M, text), null)

/**
 * Where the keeper's words go: near their head and off what there is to see. `who`: their feet and their size, at 118 units
 * tall. `keep`: boxes to stay off, each with how much it matters. `floor`: as low as the words may go. `spots(b)`: more places a
 * bubble of that size could go, each [x, y, how far from the keeper it feels, and a floor of its own]. `tries`: how wide it may
 * be and how big the words are, the ones liked best first.
 */
export function placeSpeech(c, M, text, who, keep, floor, { spots = () => [], tries } = {}) {
  const { scene: s } = M,
    k = who.k,
    head = { x: who.x, y: who.y - 118 * k },
    size = M.wide || M.narrow ? 17 : 20 * M.k,
    all = [
      ...keep,
      { b: { x: M.learn.x - 4, y: 0, w: M.learn.w + 8, h: M.learn.y + M.learn.h + 6 }, w: 9 },
      { b: { x: 0, y: 0, w: M.left + 58, h: M.top + 58 }, w: 9 },
      { b: { x: M.right - 58, y: 0, w: 58, h: M.top + 58 }, w: 9 },
      { b: { x: who.x - 30 * k, y: head.y, w: 60 * k, h: 118 * k }, w: 5 },
    ],
    r = 34 * k
  let best = null
  for (const [most, words] of tries ?? [260, 170].map((w) => [w * M.k, size])) {
    const b = bubbleSize(c, text, most, words)
    for (const [x, y, far, lowest = floor] of [
      [who.x - b.w / 2, head.y - b.h - 16, 0],
      [who.x + r + 10, head.y - 4, 1],
      [who.x - r - 10 - b.w, head.y - 4, 1],
      [who.x + r + 10, head.y + 44 * k, 2],
      [who.x - r - 10 - b.w, head.y + 44 * k, 2],
      ...spots(b),
    ]) {
      const at = {
        ...b,
        x: clamp(x, s.x + 6, s.x + s.w - b.w - 6),
        y: clamp(y, M.top + 6, lowest - b.h - 8),
      }
      const cost = all.reduce(
        (sum, q) => sum + q.w * over(at, q.b),
        far * 300 + b.h * 6 + (size - words) * 25,
      )
      if (!best || cost < best.cost) best = { ...at, cost }
    }
  }
  return best
}
/** Draws them there. */
export const drawSpeech = (c, M, text, who, ...where) =>
  drawWords(c, placeSpeech(c, M, text, who, ...where), who)
/** The keeper's words where they were put, with their tail to where the keeper is now. */
export function drawWords(c, at, who) {
  const k = who.k,
    head = who.y - 118 * k,
    // From above, its tail comes down even where the keeper is a little to one side.
    above = at.y + at.h <= head + 4
  bubble(c, at, {
    x: above ? clamp(who.x, at.x + 1, at.x + at.w - 1) : who.x,
    y: head + 24 * k,
  })
}
