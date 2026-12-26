// Warehouse Floor on the screen: chalk lines and wheels under a finger, the crew laying what was written, and the lesson
// (specs/stalls/w04-warehouse-floor.md). Every decision is made in ../logic, where things go is in ./layout.js, and how they
// look is in ./paint.js. The game round it (the chevron, the menu, sound, the saved game) is reached only through `env` (GF-28).
import { makeScope } from '../../../drawing/scope.js'
import { Counter } from '../../shared/counter.ts'
import { placeKeys } from '../../shared/keys.js'
import { clamp, FACES } from '../../shared/pen.js'
import {
  boardOf,
  choose,
  cut,
  finishJob,
  LABEL,
  lay,
  LESSON,
  move,
  NAME,
  newBoard,
  nextJob,
  OPENING,
  PICTURES,
  places,
  plain,
  pullTo,
  ready,
  startVisit,
  started,
  stepTo,
  stretches,
  tapTo,
  WHEEL,
  WHEELS,
  wipe,
  withUnfinished,
  write,
} from '../logic/index.ts'
import { counting, FALL, laying, SHOW } from './beats.js'
import {
  beside,
  inside,
  lineAt,
  lineEnd,
  lineTools,
  measure,
  partAt,
  partBox,
  partWriting,
  rails,
  touchBox,
} from './layout.js'
import { drawLesson, LESSON_MS } from './lesson.js'
import { docketOf, drawLive, drawRoom, drawWork, SWING } from './paint.js'
import css from './warehouse.css?inline'

const HTML = `
<canvas id="room" aria-hidden="true"></canvas>
<canvas id="work" aria-hidden="true"></canvas>
<canvas id="live" aria-hidden="true"></canvas>
<div id="keys"></div>
<div id="say" aria-live="polite"></div>
<i id="safe"></i>`
/** A finger that goes further than this is not tapping. */
const TAP = 7
const now = () => performance.now()

export function makeWarehouse(host, env) {
  const scope = makeScope(host, css, HTML),
    { calm } = env,
    { document, addEventListener, requestAnimationFrame, setTimeout, setInterval } = scope
  const say = document.getElementById('say'),
    keys = document.getElementById('keys'),
    safeProbe = document.getElementById('safe'),
    sheets = ['room', 'work', 'live'].map((id) => document.getElementById(id)),
    [room, work, live] = sheets.map((s) => s.getContext('2d')),
    canvas = sheets[2]
  const play = (k, x) => env.play(k, x)
  const tell = (text) => {
    // The same words again are new to a screen reader.
    say.textContent = say.textContent === text ? `${text}\u00a0` : text
  }

  /* ───────── the round ───────── */
  // st: what the stall keeps. job: the round on the floor. board: its lines and numbers. end: how it came out.
  let visit = startVisit(env.state, env.day()),
    st = visit.state,
    job,
    board,
    counter,
    end = null,
    dayTurned = false
  let phase = 'cut', // then 'lay', while the crew works, then 'show'
    began = 0, // when this phase began, by the round's own clock
    pieces = [],
    pictures = [],
    beat = null,
    events = [],
    seen = '' // what of the docket's lighting is drawn
  let touched = false,
    faded = 0,
    tool = null, // the line whose three buttons show
    snap = null,
    blink = false,
    lesson = null,
    howFrom = 0
  // M: the window measured. D: the finger.
  let M,
    D = null
  const old = { room: true, work: true, live: true }

  /** GF-10, GF-11: what is on the floor now is kept at every change. */
  function keep() {
    env.save(phase === 'cut' ? withUnfinished(st, job, board) : st)
  }
  function open(next, left = null) {
    job = next
    board = left ?? newBoard(next.round)
    counter = new Counter(WHEELS[next.round.level], board.numbers[board.chosen], calm)
    end = null
    phase = 'cut'
    began = clock()
    pieces = []
    events = []
    tool = snap = D = null
    touched = started(job, board)
    faded = 0
    howFrom = clock()
    if (!touched) tell(`${OPENING}. ${NAME.bay(board.bay)}`)
    relayout()
    keep()
  }
  const openNext = () => open(nextJob(st, env.random))
  /** BK-81: the game came back to the front on a later day than this visit's. */
  function newDay() {
    const v = startVisit(st, env.day())
    if (v.state === st) return
    visit = v
    st = v.state
    if (v.later && phase === 'cut') {
      cancel()
      openNext()
      return
    }
    dayTurned = v.later
    keep()
  }

  /* ───────── the round's clock: everything waits while a lesson is open (TS-34) ───────── */
  let halted = 0,
    since = 0
  function clock() {
    return (lesson ? since : now()) - halted
  }

  /* ───────── layout and drawing ───────── */
  const topBar = () =>
    env.topBar({ menuRight: M.menuRight, menuBottom: M.menuBottom, hidden: !!lesson })
  const px = (v) => Number.parseFloat(v) || 0
  function relayout() {
    const c = getComputedStyle(safeProbe),
      safe = { top: px(c.top), right: px(c.right), bottom: px(c.bottom), left: px(c.left) }
    const W = Math.max(280, canvas.clientWidth || innerWidth),
      H = Math.max(240, canvas.clientHeight || innerHeight),
      dots = Math.min(2.5, globalThis.devicePixelRatio || 1)
    M = measure({ W, H, safe }, board.bay, WHEELS[job.round.level], phase === 'show')
    for (const [i, s] of sheets.entries()) {
      if (s.width !== Math.round(W * dots)) s.width = Math.round(W * dots)
      if (s.height !== Math.round(H * dots)) s.height = Math.round(H * dots)
      ;[room, work, live][i]?.setTransform(dots, 0, 0, dots, 0, 0)
    }
    topBar()
    old.room = old.work = old.live = true
    drawKeys()
    kick()
  }
  function again(...what) {
    for (const k of what) old[k] = true
    kick()
  }
  /** Everything a picture is drawn from (./paint.js). */
  function scene() {
    const t = clock() - began,
      time = calm ? (phase === 'lay' ? beat.total : t) : t,
      shown = D?.pull?.board ?? board
    const count =
      phase === 'show' && end.result.outcome === 'right'
        ? counting(calm ? Infinity : time, board.numbers)
        : null
    const line = tool && board.lines[tool.side].includes(tool.at) ? tool : null
    return {
      phase,
      t: time,
      calm,
      board: shown,
      chosen: D?.pull ? null : board.chosen,
      counter,
      ready: phase === 'cut' && !D?.pull && ready(board),
      pressed: D?.hit?.press ?? null,
      pull: D?.pull ?? null,
      tool: D?.pull ? null : line,
      can: line && {
        less: stepTo(board.bay, board.lines, line.side, line.at, -1) !== null,
        more: stepTo(board.bay, board.lines, line.side, line.at, 1) !== null,
      },
      snap: snap && { ...snap, t: clock() - snap.t0 },
      pieces,
      down: phase === 'lay' ? beat.down(time) : 0,
      result: end?.result ?? null,
      pictures,
      lit: phase === 'lay' ? beat.lit(time) : (count?.lit ?? null),
      sum: count?.sum ?? null,
      said:
        phase === 'show'
          ? { text: end.result.line }
          : phase === 'cut' && (!touched || faded > 0)
            ? { text: OPENING, plain: true }
            : null,
      fade: touched && phase === 'cut' ? faded : 1,
      how: phase === 'cut' && !touched && !D ? showing() : null,
      blink,
    }
  }
  /** WF-16: the small hand, on the first round ever and on level 2's first, until the player starts. */
  function showing() {
    const { level } = job.round
    if (!job.first || level > 2) return null
    return { move: level === 1 ? 'wheel' : 'string', t: clock() - howFrom }
  }
  function draw() {
    if (lesson) {
      if (!old.live) return
      live.clearRect(0, 0, M.W, M.H)
      drawLesson(live, lesson.page, now() - lesson.t0, M, calm, lesson.pressed)
      old.live = false
      return
    }
    const S = scene(),
      lit = `${S.down}/${S.lit}/${S.sum}`
    if (lit !== seen) {
      seen = lit
      old.work = true
    }
    if (old.room) drawRoom(room, M)
    if (old.work) {
      work.clearRect(0, 0, M.W, M.H)
      drawWork(work, M, S)
    }
    if (old.live) {
      live.clearRect(0, 0, M.W, M.H)
      drawLive(live, M, S)
    }
    old.room = old.work = old.live = false
  }

  /* ───────── one clock for everything that moves ───────── */
  let running = false,
    last = 0
  function kick() {
    if (running) return
    running = true
    last = now()
    requestAnimationFrame(tick)
  }
  function tick() {
    const t = now(),
      ms = Math.min(50, t - last)
    last = t
    let busy = false
    const moving = (...what) => {
      for (const k of what) old[k] = true
      busy = true
    }
    if (lesson) {
      if (t - lesson.t0 < LESSON_MS + 200 && !calm) moving('live')
    } else {
      if (counter.step(ms)) moving('work')
      if (touched && faded > 0) {
        faded = Math.max(0, faded - ms / 300)
        moving('live')
      }
      const p = D?.pull
      if (p && Math.abs(p.at - p.anchor) > 0.004) {
        // the string's ends catch up with the tile it is over
        p.anchor = calm ? p.at : p.at + (p.anchor - p.at) * Math.exp(-ms * 0.026)
        moving('live')
      }
      if (snap) {
        if (calm || clock() - snap.t0 > SWING) {
          snap = null
          old.live = true
        } else moving('live')
      }
      if (!touched && phase === 'cut' && !D && !calm && showing()) moving('live')
      if (phase !== 'cut') busy = play_out() || busy
    }
    draw()
    if (busy) requestAnimationFrame(tick)
    else running = false
  }
  /** After Submit: the sounds as their moments come, and on to the result. True while there is more to move. */
  function play_out() {
    const t = clock() - began
    while (events.length && events[0].at <= t) {
      const { effect, step } = events.shift()
      play(effect, step)
    }
    old.live = true
    if (phase === 'lay') {
      if (t >= (calm ? 120 : beat.total)) showResult()
      return true
    }
    if (calm && !turns()) return false
    if (end.result.outcome === 'right')
      return t < SHOW.countAt + SHOW.countEach * (board.parts.length + 1)
    if (t < SHOW.rowsAt + SHOW.rowsEach) return true
    if (!turns()) return false
    // Between one part's rows and the next nothing moves, so nothing is drawn.
    const into = (t - SHOW.rowsAt) % SHOW.rowsEach
    if (into < 1000 && !calm) return true
    setTimeout(() => again('live'), SHOW.rowsEach - into + 10)
    return false
  }
  /** Whether more than one part was missed, so that they take turns. */
  const turns = () => end.result.parts.filter((r) => r.missing || r.spare).length > 1

  /* ───────── Submit: the crew lays what was written (EQ-19) ───────── */
  function submit() {
    if (phase !== 'cut' || !ready(board)) return
    play('press')
    end = finishJob(st, job, board, env.random)
    st = end.state
    tool = null
    begin()
    phase = 'lay'
    faded = 0
    began = clock()
    pieces = board.parts.map((part, i) => lay(part, board.numbers[i]))
    beat = laying(pieces.map((l) => l.length))
    const first = PICTURES.indexOf(end.picture)
    pictures = PICTURES.map((_, i) => PICTURES[(first + i) % PICTURES.length])
    events = []
    let heard = -Infinity
    pieces.forEach((list, i) =>
      list.forEach((p, j) => {
        const at = beat.at(i, j) + FALL
        if (at - heard < (p.kind === 'slab' ? 0 : 60)) return
        heard = at
        events.push({ at, effect: p.kind === 'slab' ? 'thump' : 'clack' })
      }),
    )
    if (calm) events = [{ at: 0, effect: 'thump' }]
    env.save(st) // now, so leaving while they work keeps it
    drawKeys()
    again('work', 'live')
  }
  function showResult() {
    const { result } = end,
      { outcome, spare } = result
    phase = 'show'
    began = clock()
    events = [
      { at: 0, effect: { right: 'proper', short: 'flat', over: 'tight', both: 'flat' }[outcome] },
    ]
    if (outcome === 'right' && !calm) {
      events.push({ at: SHOW.slideAt, effect: 'fling' })
      board.parts.forEach((_, i) =>
        events.push({ at: SHOW.countAt + i * SHOW.countEach, effect: 'jug', step: i + 1 }),
      )
      events.push({ at: SHOW.countAt + board.parts.length * SHOW.countEach, effect: 'write' })
    }
    if (spare && !calm)
      for (let i = 0; i < Math.min(60, spare); i += 5)
        events.push({ at: SHOW.spareAt + i * SHOW.spareEach, effect: 'dime' })
    events.sort((a, b) => a.at - b.at)
    // WF-43: the result, part by part
    tell(
      [
        result.line,
        ...result.parts.map((r) => NAME.laid(r.part, r.missing, r.spare)),
        ...(result.total === null ? [] : [NAME.number(result.total)]),
      ].join(' '),
    )
    relayout()
  }
  /** WF-11: the next floor, or this one again. What was still to come is cut short. */
  function goOn(same) {
    play('press')
    const next = same && !dayTurned ? end.again : nextJob(st, env.random)
    dayTurned = false
    open(next)
  }

  /* ───────── the player's moves ───────── */
  /** The round has started: the opening line fades and the small hand goes. */
  function begin() {
    if (touched) return
    touched = true
    faded = calm ? 0 : 1
  }
  function changed(next, { keepTool = false } = {}) {
    const same = next.chosen === board.chosen && next.parts === board.parts
    board = next
    if (!keepTool) tool = null
    if (!same || counter.number !== board.numbers[board.chosen])
      counter.show(board.numbers[board.chosen])
    begin()
    keep()
    drawKeys()
    again('work', 'live')
  }
  const tellLine = (side, at) => {
    const run = stretches(board.bay[side], board.lines[side]),
      i = board.lines[side].indexOf(at)
    tell(NAME.line(side, at, run[i].size, run[i + 1].size))
  }
  function snapDown(side, at, from = 16, wiped = false) {
    snap = { side, at, from, wiped, t0: clock() }
    play(wiped ? 'sponge' : 'boing')
  }
  function add(side, at) {
    if (at === null) return play('back')
    const next = cut(board, side, at)
    if (next === board) return play('back')
    changed(next)
    snapDown(side, at)
    tellLine(side, at)
  }
  function shift(side, from, by) {
    const to = stepTo(board.bay, board.lines, side, from, by)
    if (to === null) return
    changed(move(board, side, from, to), { keepTool: true })
    if (tool) tool = { side, at: to }
    play('tick')
    tellLine(side, to)
    return to
  }
  function wipeOff(side, at) {
    changed(wipe(board, side, at))
    snapDown(side, at, 0, true)
  }
  function pick(i) {
    const next = choose(board, i)
    if (next !== board) play('lift')
    changed(next)
    tell(NAME.part(board.parts[board.chosen], board.numbers[board.chosen]))
  }
  /** WF-07: what is on the wheels is written as they turn. */
  function set() {
    const next = write(board, counter.number)
    if (next !== board) {
      play('peg')
      board = next
      keep()
      drawKeys()
    }
    begin()
    again('work', 'live')
  }
  const sayNumber = () => tell(NAME.number(counter.number))

  /* ───────── a finger ───────── */
  function lineNear(p) {
    let best = null
    for (const side of ['across', 'down'])
      for (const at of board.lines[side]) {
        const { x0, y0, x1, y1 } = lineAt(M, side, at),
          far = side === 'across' ? Math.abs(p.x - x0) : Math.abs(p.y - y0),
          past = side === 'across' ? Math.max(y0 - p.y, p.y - y1) : Math.max(x0 - p.x, p.x - x1)
        if (far > 24 || past > 34) continue
        if (!best || far < best.far) best = { side, at, far, end: !inside(p, touchBox(M.bay)) }
      }
    return best
  }
  /** The part whose tag beside the bay, or whose place on the docket, is under a finger. */
  function writtenAt(p) {
    const small = board.parts.filter(
      (part, i) =>
        partWriting(M, part, board.numbers[i] ? String(board.numbers[i]) : '', (t, size, own) => {
          live.font = `700 ${size}px ${own ? 'Kalam' : 'Fredoka'}`
          return live.measureText(t).width
        }).how === 'tag',
    )
    const tag = beside(M, small).find((b) => inside(p, b, 3))
    if (tag) return board.parts.indexOf(tag.part)
    if (!inside(p, M.docket)) return null
    let best = null
    for (const w of docketOf(live, M, { board, sum: null }).pieces) {
      if (w.place === undefined) continue
      const far = Math.hypot(p.x - w.x - w.w / 2, (p.y - w.y) * 1.4)
      if (far < 44 && (!best || far < best.far)) best = { i: w.place, far }
    }
    return best?.i ?? null
  }
  function target(p) {
    if (inside(p, M.learn, 2)) return { press: 'learn' }
    if (inside(p, M.go, 4)) return { press: 'go' }
    if (phase === 'show' && inside(p, M.again, 2)) return { press: 'again' }
    if (phase !== 'cut') return {}
    if (tool) {
      const b = lineTools(M, tool.side, tool.at).find((b) => inside(p, b, 2))
      if (b) return { act: b.act }
    }
    if (p.y >= M.counter.y && p.y <= M.counter.y + M.counter.h) {
      const wheel = M.counter.wheels.findIndex((b) => p.x >= b.x - 3.5 && p.x < b.x + b.w + 3.5)
      if (wheel >= 0) {
        const b = M.counter.wheels[wheel]
        return { wheel, by: p.y < b.y + b.h / 2 ? 1 : -1 }
      }
    }
    const rail = rails(M).find((b) => inside(p, b))
    return {
      line: board.fixed ? null : lineNear(p),
      rail: board.fixed ? null : (rail?.side ?? null),
      bay: inside(p, M.bay),
      part: writtenAt(p) ?? partAt(M, board.parts, p),
    }
  }
  const along = (p, side) => (side === 'across' ? (p.x - M.bay.x) / M.U : (p.y - M.bay.y) / M.U)

  function down(e) {
    if (lesson) return lessonDown(e)
    if (D || e.button > 0) return
    const p = { x: e.clientX, y: e.clientY }
    D = { id: e.pointerId, start: p, p, hit: target(p), far: false, pull: null }
    try {
      canvas.setPointerCapture(e.pointerId)
    } catch {
      /* a pointer already gone */
    }
    e.preventDefault()
    if (D.hit.wheel !== undefined) {
      counter.grab(D.hit.wheel)
      again('work')
    } else if (D.hit.press) again('work')
    again('live')
  }
  function moveTo(e) {
    if (!D || e.pointerId !== D.id) return
    D.p = { x: e.clientX, y: e.clientY }
    const dx = D.p.x - D.start.x,
      dy = D.p.y - D.start.y
    if (!D.far && Math.hypot(dx, dy) > TAP) {
      D.far = true
      grab(dx, dy)
    }
    if (D.hit.wheel !== undefined && D.far) {
      counter.drag(dy / M.counter.pitch)
      set()
    }
    if (D.pull) pullOn()
  }
  /** A finger that has gone far enough takes what it started on: a line, or a new string. */
  function grab(dx, dy) {
    const { hit } = D
    if (hit.press || hit.act || hit.wheel !== undefined || phase !== 'cut' || board.fixed) return
    const line = hit.line && (hit.line.far < 20 || hit.line.end) ? hit.line : null
    const side =
      line?.side ?? hit.rail ?? (hit.bay ? (Math.abs(dy) > Math.abs(dx) ? 'across' : 'down') : null)
    if (!side) return
    begin()
    tool = null
    const at = line?.at ?? null
    D.pull = {
      side,
      from: at,
      at: at ?? clamp(Math.round(along(D.start, side)), 1, board.bay[side] - 1),
      anchor: at ?? along(D.start, side),
      finger: 0,
      along: 0,
      gone: false,
      board,
      key: '',
    }
    play('lift')
    pullOn()
  }
  /** WF-02: the string follows the finger, over whole tiles only, and off the frame it lets go. */
  function pullOn() {
    const { pull, p } = D,
      { side, from } = pull,
      f = M.frame,
      s = M.scene
    const past = (room) => Math.min(26, Math.max(4, room * 0.5)),
      across = side === 'across'
    pull.gone =
      p.x < f.x - (across ? past(f.x - s.x) : 64) ||
      p.x > f.x + f.w + (across ? past(s.x + s.w - f.x - f.w) : 64) ||
      p.y < f.y - (across ? 64 : past(f.y - s.y)) ||
      p.y > f.y + f.h + (across ? 64 : past(s.y + s.h - f.y - f.h))
    const free = pullTo(board.bay, board.lines, side, along(p, side), from ?? undefined)
    pull.full = free === null
    pull.at = free ?? clamp(Math.round(along(p, side)), 1, board.bay[side] - 1)
    pull.finger = along(p, side)
    pull.along = across ? p.y : p.x
    const key = `${pull.at}${pull.gone}`
    if (key !== pull.key) {
      if (pull.key) play('tick')
      pull.key = key
      pull.board = pull.gone
        ? from === null
          ? board
          : wipe(board, side, from)
        : from === null
          ? cut(board, side, pull.at)
          : move(board, side, from, pull.at)
      again('work')
    }
    again('live')
  }
  function up(e) {
    if (lesson) return lessonUp(e)
    if (!D || e.pointerId !== D.id) return
    const { hit, far, pull } = D
    const p = { x: e.clientX, y: e.clientY }
    if (hit.wheel !== undefined) {
      counter.release()
      D = null
      if (!far) counter.turn(hit.wheel, hit.by)
      set()
      return sayNumber()
    }
    if (pull) {
      D = null
      return letGo(pull)
    }
    D = null
    again('work', 'live')
    if (far) {
      // A thumb that slid a little on a button still pressed it.
      if (hit.press && target(p).press === hit.press) tap(hit, p)
      return
    }
    tap(hit, p)
  }
  function letGo({ side, from, at, gone, full, board: next, finger }) {
    again('work', 'live')
    if (gone || full) {
      // WF-03, WF-04: a line is wiped off, and a new string slides back.
      if (from !== null && gone) return wipeOff(side, from)
      return play('back')
    }
    if (next !== board) changed(next)
    const off = (finger - at) * M.U
    snapDown(side, at, (off < 0 ? -1 : 1) * clamp(Math.abs(off) * 1.6, 15, 34))
    tellLine(side, at)
  }
  function tap(hit, p) {
    if (hit.press === 'learn') return openLesson()
    if (hit.press === 'go') return phase === 'show' ? goOn(false) : submit()
    if (hit.press === 'again') return goOn(true)
    if (phase !== 'cut') return
    if (hit.act) {
      const { side, at } = tool
      return hit.act === 'wipe' ? wipeOff(side, at) : shift(side, at, hit.act === 'more' ? 1 : -1)
    }
    const { line } = hit
    // On the frame a line's end is the line. Inside the bay the parts come first, unless they have room to spare.
    if (line && (line.end ? line.far < 24 && !hit.bay : line.far < 9 && roomBeside(line)))
      return chooseLine(line)
    if (hit.part !== null && hit.part !== undefined) return pick(hit.part)
    if (hit.rail) return add(hit.rail, tapTo(board.bay, board.lines, hit.rail, along(p, hit.rail)))
    if (tool) {
      tool = null
      drawKeys()
      again('work', 'live')
    }
  }
  const roomBeside = ({ side, at }) =>
    stretches(board.bay[side], board.lines[side])
      .filter((s) => s.at === at || s.at + s.size === at)
      .every((s) => s.size * M.U >= 68)
  function chooseLine({ side, at }) {
    tool = tool && tool.side === side && tool.at === at ? null : { side, at }
    play('lift')
    begin()
    drawKeys()
    if (tool) tellLine(side, at)
    again('work', 'live')
  }
  /** The finger was taken away: everything is as it was. */
  function cancel() {
    if (!D) return
    if (D.hit.wheel !== undefined) {
      counter.release()
      set()
    }
    D = null
    again('work', 'live')
  }

  /* ───────── the same moves from a keyboard (WF-05, CW-03, GF-31) ───────── */
  const within = (b) => {
    const w = Math.max(48, Math.min(b.w, M.right - M.left)),
      h = Math.max(48, b.h)
    return {
      x: clamp(b.x, M.left, M.right - w),
      y: clamp(b.y, M.top, M.foot - h),
      w,
      h,
    }
  }
  const focusOn = (id) => {
    drawKeys()
    ;[...keys.children].find((k) => k.dataset.id === id)?.focus({ preventScroll: true })
  }
  const lineKey = (side, at) => `line-${side}-${String(at)}`
  const ARROW = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }
  function drawKeys() {
    const list = [],
      put = (id, label, b, act, more = {}) => list.push({ id, label, b, act, ...more })
    if (lesson) {
      const b = lesson.buttons
      put('close', LABEL.close, b.close, closeLesson)
      if (b.back) put('back', LABEL.back, b.back, () => turnPage(-1))
      put('turn', lesson.page === LESSON.length - 1 ? LABEL.play : LABEL.turn, b.turn, () =>
        turnPage(1),
      )
      return placeKeys(scope, keys, list)
    }
    put('learn', LABEL.learnHow, M.learn, openLesson)
    if (phase === 'show') {
      put('go', LABEL.next, M.go, () => goOn(false))
      put('again', LABEL.again, M.again, () => goOn(true))
      return placeKeys(scope, keys, list)
    }
    if (phase === 'cut') {
      if (!board.fixed) {
        const [top, , left] = rails(M)
        for (const [side, b] of [
          ['across', top],
          ['down', left],
        ])
          put(
            `add-${side}`,
            NAME.frame(side, board.bay),
            within(b),
            () => {
              const at = tapTo(board.bay, board.lines, side, board.bay[side])
              add(side, at)
              if (at !== null) focusOn(lineKey(side, at))
            },
            { off: !places(board.bay, board.lines, side).length },
          )
        for (const side of ['across', 'down'])
          board.lines[side].forEach((at, i) => {
            const run = stretches(board.bay[side], board.lines[side])
            put(
              lineKey(side, at),
              NAME.line(side, at, run[i].size, run[i + 1].size),
              within(lineEnd(M, side, at)),
              () => chooseLine({ side, at }),
              {
                pressed: tool?.side === side && tool.at === at,
                key: (e) => {
                  if (e.key === 'Delete' || e.key === 'Backspace') {
                    e.preventDefault()
                    wipeOff(side, at)
                    focusOn(`add-${side}`)
                  } else if (ARROW[e.key]) {
                    e.preventDefault()
                    const to = shift(side, at, ARROW[e.key] * (e.shiftKey ? 10 : 1))
                    if (to !== undefined) focusOn(lineKey(side, to))
                  }
                },
              },
            )
          })
        if (tool)
          for (const b of lineTools(M, tool.side, tool.at))
            put(`tool-${b.act}`, NAME[b.act], b, () => tap({ act: b.act }))
      }
      board.parts.forEach((part, i) =>
        put(
          `part-${String(i)}`,
          NAME.part(part, board.numbers[i]),
          within(touchBox(partBox(M, part))),
          () => pick(i),
          { pressed: i === board.chosen, off: board.given[i] },
        ),
      )
      const names = WHEEL.slice(-counter.digits.length)
      counter.digits.forEach((digit, i) =>
        put(
          `wheel-${String(i)}`,
          NAME.wheel(names[i].place, names[i].counts, digit),
          M.counter.wheels[i],
          () => {
            counter.turn(i, 1)
            set()
            sayNumber()
          },
          {
            key: (e) => {
              const by = { ArrowUp: 1, ArrowDown: -1 }[e.key]
              if (by) counter.turn(i, by)
              else if (/^\d$/.test(e.key)) counter.set(i, Number(e.key))
              else {
                const to = { ArrowLeft: i - 1, ArrowRight: i + 1 }[e.key]
                if (to !== undefined && names[to]) focusOn(`wheel-${String(to)}`)
                return
              }
              e.preventDefault()
              set()
              sayNumber()
            },
          },
        ),
      )
    }
    put('go', LABEL.submit, M.go, submit, { off: phase !== 'cut' || !ready(board) })
    placeKeys(scope, keys, list)
  }

  /* ───────── the lesson: optional, over everything, and the round waits underneath ───────── */
  let swipe = null
  function showPage(page) {
    lesson = { page, t0: now(), buttons: lesson?.buttons ?? {}, pressed: null }
    lesson.buttons = drawLesson(live, page, 0, M, calm)
    tell(plain(LESSON[page]))
    drawKeys()
    again('live')
  }
  function openLesson() {
    play('lift')
    cancel()
    since = now()
    showPage(0)
    topBar()
  }
  function closeLesson() {
    play('back')
    halted += now() - since
    lesson = null
    swipe = null
    say.textContent = ''
    topBar()
    drawKeys()
    again('live')
  }
  function turnPage(d) {
    const page = lesson.page + d
    if (page < 0) return
    if (page >= LESSON.length) return closeLesson()
    play('lift')
    showPage(page)
  }
  const lessonHit = (p) =>
    Object.keys(lesson.buttons).find((k) => lesson.buttons[k] && inside(p, lesson.buttons[k], 4)) ??
    null
  function lessonDown(e) {
    if (e.button > 0) return
    swipe = { id: e.pointerId, x: e.clientX, y: e.clientY }
    lesson.pressed = lessonHit(swipe)
    try {
      canvas.setPointerCapture(e.pointerId)
    } catch {
      /* a pointer already gone */
    }
    e.preventDefault()
    again('live')
  }
  function lessonUp(e) {
    if (!swipe || e.pointerId !== swipe.id) return
    const dx = e.clientX - swipe.x,
      dy = e.clientY - swipe.y
    swipe = null
    lesson.pressed = null
    again('live')
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      if (dx > 0 || lesson.page < LESSON.length - 1) turnPage(dx < 0 ? 1 : -1)
      return
    }
    if (Math.hypot(dx, dy) > 14) return
    const on = lessonHit({ x: e.clientX, y: e.clientY })
    if (on === 'close') closeLesson()
    else if (on) turnPage(on === 'turn' ? 1 : -1)
  }
  addEventListener('keydown', (e) => {
    if (!lesson) return
    if (e.key === 'ArrowRight' && lesson.page < LESSON.length - 1) turnPage(1)
    else if (e.key === 'ArrowLeft') turnPage(-1)
  })

  const on = (t, f, o) => canvas.addEventListener(t, f, { signal: scope.signal, ...o })
  on('pointerdown', down)
  on('pointermove', moveTo)
  on('pointerup', up)
  const lost = (e) => {
    swipe = null
    if (D && e.pointerId === D.id) cancel()
  }
  on('pointercancel', lost)
  on('lostpointercapture', lost)
  on('contextmenu', (e) => e.preventDefault())
  on('touchmove', (e) => e.preventDefault(), { passive: false })
  addEventListener('blur', () => {
    swipe = null
    cancel()
  })
  addEventListener('resize', () => {
    swipe = null
    cancel()
    relayout()
    if (lesson) showPage(lesson.page)
  })
  setInterval(() => {
    if (lesson || calm) return
    blink = true
    again('live')
    setTimeout(() => {
      blink = false
      again('live')
    }, 130)
  }, 3800)

  const left = st.unfinished,
    was = left && boardOf(left)
  if (was) open({ round: left.round, first: left.first, counts: left.counts }, was)
  else openNext()
  // Words drawn before their face has loaded are drawn again in it.
  Promise.all(FACES.map((f) => document.fonts?.load?.(f, 'A1')))
    .catch(() => undefined)
    .then(() => {
      if (!scope.signal.aborted) relayout()
    })

  return {
    /** GF-22: closes what is open first. True where that was all the step back did. */
    back() {
      if (!lesson) return false
      closeLesson()
      return true
    },
    covered: () => !!lesson,
    /** Back at the front, maybe on a later day. */
    front: newDay,
    /** About to be left or put away: a string in hand goes back first. */
    rest() {
      cancel()
      keep()
    },
    stop() {
      scope.over()
    },
  }
}
