// The docket at Loading Dock (specs/stalls/w04-loading-dock.md LD-11, LD-12): the job at the top, and under it the small
// problems it is broken into, with the one to solve now framed. `docketOf` works out every piece of the writing at a moment, so
// that a test can read it; `drawDocket` draws it on the port's ledger paper.
import { drawDocket as drawPaper, JOB_INK, OWN_INK } from '../../shared/docket.js'
import { box, clamp, HAND, lerp, shape, stroke, widthOf, word } from '../../shared/pen.js'
import { EACH, pageOf, WRITE, writes, writing } from '../logic/index.ts'
import { ADD, END, part, SOON, SPLIT, splitting } from './beats.js'

const SPACE = 0.3,
  /** How far the small problems stand in from the job, in the writing's size. */
  IN = 0.75,
  FRAME = '#d9562f',
  /** How close its lines may stand, and how small it may get for a line more. */
  CLOSE = 1.24,
  READABLE = 16
/** How much of a line that is done, or that waits, still shows. */
const BACK = 0.62,
  WAITS = 0.45

/**
 * The sheet for a round: the writing's size, its lines, and where each column begins. It stays as it is for the whole round.
 */
export function sheetOf(c, M, load) {
  const b = M.docket,
    em = (t) => widthOf(c, t, 100, HAND) / 100,
    left = b.x + clamp(b.w * 0.075, 17, 40),
    room = { w: b.x + b.w - 15 - left, h: b.h - 26 },
    trucks = em(String(load.trucks)),
    num = Math.max(em(WRITE.number(load.crates)), 1.1),
    most = WRITE.number(Number('8'.repeat(M.counter.wheels.length))),
    to = IN + num + SPACE + em('÷') + SPACE + trucks + SPACE + em('=') + SPACE,
    // The one to solve: how many each truck gets stands where a done one has its = sign.
    asks = to - em('=') - SPACE + em(most) + 0.4 + SPACE + em(EACH) + 0.35,
    wide = Math.max(to + Math.max(em(most) + 1.15, em(`${most} R 8`) - IN + 0.1), asks),
    // One line more, so that three digits can each have their own, wherever that leaves it easy to read.
    room4 = Math.min(room.w / wide, (room.h / 4) * 0.8, 58),
    room5 = Math.min(room4, room.h / 5 / CLOSE),
    lines = room5 >= room4 || (M.counter.wheels.length > 2 && room5 >= READABLE) ? 5 : 4,
    size = lines > 4 ? room5 : room4,
    lh = Math.min(room.h / lines, size * 1.95),
    top = b.y + 15 + (room.h - lh * lines) / 2
  return {
    b,
    size,
    lh,
    top,
    lines,
    left,
    wide: room.w,
    y: (line) => top + lh * (line + 0.5),
    /** Where the pieces of a line begin, `into` the job or not. */
    at(into) {
      const x = left + (into ? IN * size : 0),
        over = x + (num + SPACE) * size,
        by = over + (em('÷') + SPACE) * size,
        is = by + (trucks + SPACE) * size
      return {
        x,
        end: x + num * size,
        over,
        by,
        is,
        own: is + (em('=') + SPACE) * size,
        each: is + (em(most) + 0.4 + SPACE) * size,
      }
    },
    /** The box for a number on the wheels. */
    box: (em(most) + 0.4) * size,
    width: (t, k = 1) => em(t) * size * k,
  }
}

/**
 * Everything written at this moment. `S`: the `board` as it is known, and the one `before` the last good lift where that is still
 * being told; `since`: how long ago its crates came down, in the writing's own time; `set`: what is on the wheels; `end`: how
 * long the end has lasted, or null. In between, from level 4, the player writes what every truck got (LD-20).
 */
export function docketOf(
  c,
  M,
  { board, before = null, since = Infinity, set = 0, end = null, calm },
) {
  const { load, lifts } = board,
    plates = end === null && writing(board),
    E = writes(M.level) ? SOON : END,
    sheet = sheetOf(c, M, load),
    { size, lh, y, width } = sheet,
    page = pageOf(board, sheet.lines - 1),
    items = [],
    strokes = [],
    checks = [],
    slots = [],
    frames = []
  const put = (text, x, line, more = {}) => {
    const { ink = 'job', alpha = 1, k = 1, dy = 0, center = false } = more,
      w = width(text, k)
    items.push({ text, x: center ? x - w / 2 : x, y: y(line) + dy, w, size: size * k, ink, alpha })
  }
  /**
   * One small problem: its crates and the trucks, and then what each truck got of it. One still to `solve` has no = sign, because
   * what stands there is only what the player tries: a box, empty or with a number in it, and the word each.
   */
  const problem = (
    line,
    crates,
    each,
    { alpha = 1, dy = 0, number = true, rest = 1, solve = false } = {},
  ) => {
    const at = sheet.at(true),
      text = WRITE.number(crates)
    if (number) put(text, at.end - width(text), line, { alpha, dy })
    if (rest <= 0) return
    const a = { alpha: alpha * rest, dy }
    put('÷', at.over, line, a)
    put(String(load.trucks), at.by, line, a)
    if (!solve) {
      put('=', at.is, line, a)
      put(WRITE.number(each), at.own, line, { ...a, ink: 'own' })
      return
    }
    const w = at.each - SPACE * size - at.is,
      h = Math.min(size * 1.16, lh * 0.8)
    slots.push({ x: at.is, y: y(line) + dy - h / 2, w, h, alpha: alpha * rest })
    if (each) {
      const own = WRITE.number(each)
      put(own, at.is + (w - width(own)) / 2, line, { ...a, ink: 'own' })
    }
    put(EACH, at.each, line, a)
  }
  const frame = (line, k = 1) => {
    if (k <= 0) return
    const at = sheet.at(true),
      grow = (1 - k) * size * 0.1,
      x = at.x - size * 0.24 - grow,
      h = Math.min(lh * 0.94, size * 1.5) + grow * 2,
      right = Math.min(at.each + width(EACH) + size * 0.3, sheet.b.x + sheet.b.w - 13)
    frames.push({ x, y: y(line) - h / 2, w: right - x + grow, h, alpha: k })
  }

  /* the last good lift, as it breaks the problem it was for in two */
  const was = before && since < SPLIT.done && !calm ? pageOf(before, sheet.lines - 1) : null,
    // Where nothing is left of a pile there is nothing to break: 40 ÷ 4 = 10 is done, whole.
    whole = was ? was.live === lifts.at(-1) * load.trucks : false,
    s = was ? splitting(since, whole) : null,
    n = page.done.length

  /* the job */
  const first = sheet.at(false),
    answered = end !== null && (calm || end >= E.answer),
    a = answered && !calm ? part(end, E.answer, E.answer + 380) : 1
  const crates = WRITE.number(load.crates)
  put(crates, first.end - width(crates), 0)
  put('÷', first.over, 0)
  put(String(load.trucks), first.by, 0)
  if (answered) {
    put('=', first.is, 0, { alpha: a })
    const each = WRITE.number(board.each)
    if (a >= 1) put(each, first.own, 0, { ink: 'own' })
    // What is left is there as soon as the answer is: without it that would not be true.
    if (page.left)
      put(`R ${WRITE.number(page.left)}`, first.own + width(each) + SPACE * size, 0, { alpha: a })
  }

  /* what is done, and has been moved up where the lines had to be put together */
  const up = was ? (was.done.length + 1 - n) * lh * (1 - s.room) : 0
  page.done.forEach((d, i) => {
    const fresh = s && i === n - 1,
      dy = i || n === 1 ? up : up / 2,
      // What is to be added up comes forward again.
      full = plates || (end !== null && !calm && end >= E.sum - 200 && end < E.answer)
    if (!fresh) {
      problem(i + 1, d.crates, d.each, { alpha: full ? 1 : BACK, dy })
      checks.push({ line: i + 1, dy, k: 1, alpha: full ? 1 : BACK })
      return
    }
    // The done part takes the problem's own line. Until it is there the number of the whole stands on it.
    const settled = whole || s.settle >= 1
    problem(i + 1, d.crates, d.each, {
      dy,
      number: settled,
      rest: settled ? (whole ? 1 : s.done) : 0,
      alpha: lerp(1, BACK, s.next),
    })
    if (s.done > 0)
      checks.push({
        line: i + 1,
        dy,
        k: 1 + (1 - s.done) * 0.8,
        alpha: s.done * lerp(1, BACK, s.next),
      })
  })
  const line = n + 1
  if (s && !whole) {
    const at = sheet.at(true),
      then = was.live - lifts.at(-1) * load.trucks,
      made = lifts.at(-1) * load.trucks,
      [w0, w1, w2] = [was.live, made, then].map((v) => width(WRITE.number(v))),
      // It moves in a little, and the two numbers stand under it, left and right.
      x0 = at.end - w0 / 2 + size * 0.7 * s.part,
      gap = (w1 + w2) / 4 + size * 0.75,
      [l, r] = [x0 - gap, x0 + gap],
      dy = up,
      ends = [
        [l, at.end - w1 / 2, n, made],
        [r, at.end - w2 / 2, line, then],
      ]
    if (s.gone < 1) {
      // What was written after it goes first: from now on it would not be true.
      problem(n, was.live, lifts.at(-1), { dy, number: false, rest: 1 - s.gone, solve: true })
    }
    if (s.settle < 1) put(WRITE.number(was.live), x0, n, { center: true, dy, alpha: 1 - s.settle })
    if (s.part > 0) {
      const low = y(line) - y(n) - dy
      ends.forEach(([x, home, to, v], i) => {
        if (s.settle < 1)
          strokes.push({
            d: [
              x0 + (i ? 1 : -1) * size * 0.2,
              y(n) + dy + size * 0.42,
              lerp(x0, x, 0.35 + 0.5 * s.part),
              y(n) + dy + lerp(size * 0.42, low - size * 0.42, s.part),
            ],
            ink: JOB_INK,
            w: Math.max(2.4, size / 9),
            alpha: 1 - s.settle,
          })
        // Once they are there, they are written with their lines.
        const gone = s.settle
        if (gone >= 1) return
        items.push({
          text: WRITE.number(v),
          x: lerp(lerp(x0, x, s.part), home, gone) - width(WRITE.number(v)) / 2,
          y: lerp(lerp(y(n) + dy, y(line), s.part), y(to), gone),
          w: width(WRITE.number(v)),
          size,
          ink: 'job',
          alpha: clamp(s.part * 2 - 0.7, 0, 1),
        })
      })
    }
  }

  /* the one to solve now, and the ones that wait */
  if (page.live !== null) {
    const k = s ? s.next : 1
    frame(line, k)
    problem(line, page.live, set, {
      number: !s || whole || s.settle >= 1,
      rest: whole ? 1 : k,
      solve: true,
      alpha: s && whole ? lerp(WAITS, 1, k) : 1,
    })
  }
  page.waiting.forEach((v, i) => {
    problem(line + 1 + i, v, 0, { alpha: WAITS, solve: true })
  })

  /* the end: what couldn't go round, and then the answers of the parts, put together */
  const adds = n > 1,
    sums = plates ? calm || since >= ADD.from : end !== null && adds && (calm || end >= E.sum),
    fly = !sums || calm ? 1 : plates ? part(since, ADD.from, ADD.to) : part(end, E.sum, E.sum + 420)
  if (page.left && (!sums || (plates && fly < 1)) && (!s || s.settle >= 1))
    put(WRITE.left(page.left), sheet.at(true).end - width(WRITE.number(page.left)), line, {
      alpha: sums ? 1 - fly : 1,
    })
  if (sums) {
    const parts = page.done.map((d) => d.each),
      // LD-20: the answer is a box still, for the number on the wheels.
      whole = plates
        ? sheet.box +
          parts.reduce((w, v) => w + width(WRITE.number(v)) + width('+') + SPACE * 2 * size, 0)
        : width(WRITE.sum(parts, board.each)),
      room = sheet.left + sheet.wide - sheet.at(true).x,
      k = Math.min(1, (plates ? room - size * 0.36 : room) / whole),
      told = calm || plates ? 1 : part(end, E.sum + 420, E.sum + 640)
    if (plates) {
      const x = sheet.at(true).x - size * 0.24,
        h = Math.min(lh * 0.94, size * 1.5)
      frames.push({
        x,
        y: y(line) - h / 2,
        w: whole * k + size * 0.56,
        h,
        alpha: fly,
      })
    }
    let x = sheet.at(true).x
    parts.forEach((v, i) => {
      const text = WRITE.number(v)
      items.push({
        text,
        x: lerp(sheet.at(true).own, x, fly),
        y: lerp(y(i + 1), y(line), fly),
        w: width(text, k),
        size: size * k,
        ink: 'own',
        alpha: 1,
      })
      x += width(text, k) + SPACE * size * k
      const sign = i < parts.length - 1 ? '+' : '='
      put(sign, x, line, { k, alpha: fly })
      x += width(sign, k) + SPACE * size * k
    })
    if (plates) {
      const w = sheet.box * k,
        h = Math.min(size * k * 1.16, lh * 0.8)
      slots.push({ x, y: y(line) - h / 2, w, h, alpha: fly })
      if (set) put(WRITE.number(set), x + w / 2, line, { k, ink: 'own', center: true })
    } else if (told > 0) {
      put(WRITE.number(board.each), x, line, { k, alpha: told, ink: 'own' })
      // Up it goes, and answers the job.
      if (answered && a < 1)
        items.push({
          text: WRITE.number(board.each),
          x: lerp(x, first.own, a),
          y: lerp(y(line), y(0), a),
          w: width(WRITE.number(board.each)),
          size: lerp(size * k, size, a),
          ink: 'own',
          alpha: 1,
        })
    }
  } else if (answered && a < 1)
    items.push({
      text: WRITE.number(board.each),
      x: lerp(sheet.at(true).own, first.own, a),
      y: lerp(y(1), y(0), a),
      w: width(WRITE.number(board.each)),
      size,
      ink: 'own',
      alpha: 1,
    })
  if (answered && a >= 1)
    frames.push({
      x: sheet.left - size * 0.2,
      y: y(0) - Math.min(lh * 0.94, size * 1.5) / 2,
      w: sheet.wide + size * 0.2 + 3,
      h: Math.min(lh * 0.94, size * 1.5),
      alpha: 1,
      lit: true,
    })

  /* the branches from the job to its parts: all of them together are the job */
  const parts =
    n + (page.live !== null ? 1 : 0) + page.waiting.length + (page.left && !sums ? 1 : 0)
  if (parts > 1 && !sums) {
    const x = sheet.left + size * 0.22,
      k = s && n === 1 && !page.waiting.length ? s.settle : 1
    for (let i = 1; i <= parts; i++)
      strokes.push({
        d: [x, y(0) + size * 0.5, x, y(i), x + size * 0.34, y(i)],
        ink: '#9db0c4',
        w: Math.max(2, size / 12),
        alpha: k * (s && i > n ? s.settle : 1),
        under: true,
      })
  }
  return { ...sheet, page, items, strokes, checks, slots, frames }
}

export function drawDocket(c, D) {
  const { size, lh, top, b } = D
  drawPaper(c, { b, size, lh, top, pieces: [] })
  const line = ({ d: [x, y, ...more], ink, w, alpha }) => {
    c.save()
    c.globalAlpha *= alpha
    let path = `M${x} ${y}`
    for (let i = 0; i < more.length; i += 2) path += `L${more[i]} ${more[i + 1]}`
    stroke(c, path, ink, w)
    c.restore()
  }
  for (const s of D.strokes) if (s.under) line(s)
  for (const f of D.frames) {
    c.save()
    c.globalAlpha *= clamp(f.alpha, 0, 1)
    shape(
      c,
      box(f.x, f.y, f.w, f.h, 9),
      f.lit ? '#ffe07a' : '#ffe9d9',
      f.lit ? '#d99a08' : FRAME,
      Math.max(2.6, size / 11),
    )
    c.restore()
  }
  for (const p of D.slots) {
    c.save()
    c.globalAlpha *= clamp(p.alpha, 0, 1)
    shape(c, box(p.x, p.y, p.w, p.h, size * 0.2), '#fff', OWN_INK, Math.max(1.8, size / 16))
    c.restore()
  }
  for (const s of D.strokes) if (!s.under) line(s)
  for (const p of D.items) {
    if (p.alpha <= 0) continue
    c.save()
    c.globalAlpha *= p.alpha
    word(c, p.text, p.x, p.y + p.size * 0.06, p.size, {
      fill: p.ink === 'own' ? OWN_INK : JOB_INK,
      font: HAND,
      align: 'left',
    })
    c.restore()
  }
  for (const { line: i, dy, k, alpha } of D.checks) {
    const x = b.x + b.w - 13 - size * 0.62,
      y = D.y(i) + dy,
      r = size * 0.34 * k
    c.save()
    c.globalAlpha *= clamp(alpha + 0.2, 0, 1)
    stroke(
      c,
      `M${x - r} ${y}l${r * 0.7} ${r * 0.75}l${r * 1.25} ${-r * 1.6}`,
      '#2f9a4c',
      size * 0.16,
    )
    c.restore()
  }
}
