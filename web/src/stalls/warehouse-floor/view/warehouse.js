// Warehouse Floor on the screen: chalk lines and wheels under a finger, the crew laying what was written, and the lesson
// (specs/stalls/w04-warehouse-floor.md). Every decision is made in ../logic, where things go is in ./layout.js, and how they
// look is in ./paint.js. The game round it (the chevron, the menu, sound, the saved game) is reached only through `env` (GF-28).
import { COST, FULL } from '../../../tools/room.ts'
import { due, SETTLE } from '../../shared/beats.js'
import { wheelAt } from '../../shared/bench.js'
import { Counter } from '../../shared/counter.ts'
import { makePage } from '../../shared/page.js'
import { clamp } from '../../shared/pen.js'
import { letWheelGo, wheelKeys } from '../../shared/wheel-keys.js'
import {
  ADD_AGAIN,
  boardFor,
  boardOf,
  choose,
  cut,
  finishJob,
  firstBlank,
  handOnTotal,
  isQuay,
  LABEL,
  lay,
  layRows,
  LESSON,
  move,
  NAME,
  nextJob,
  openingOf,
  openStops,
  PICTURES,
  places,
  plain,
  pullTo,
  ready,
  handShows,
  startVisit,
  started,
  stepTo,
  stretches,
  stopsOf,
  tapTo,
  TOTAL,
  WHEEL,
  WHEELS,
  wipe,
  withUnfinished,
  write,
  writtenIn,
} from '../logic/index.ts'
import { counting, FALL, laying, rowsRest, rowsShown, SHOW, turns } from './beats.js'
import {
  distance,
  FINGER,
  inside,
  lineEnd,
  lineTools,
  looks,
  measure,
  partBox,
  pxOf,
  rails,
  tileOf,
  stringTag,
  totalsOf,
  touchBox,
  withLines,
} from './layout.js'
import { drawLesson } from './lesson.js'
import { docketOf, drawLive, drawRoom, drawWork, NUDGE, SWING } from './paint.js'
import { along, pullFrom, slackOf, TAP, tapOn, touchAt } from './touch.js'

/** The string stays on its tile until the finger is this far past halfway to the next, so that it doesn't jump as it lifts. */
const HOLD = 3
/** WF-12: how long nothing is done before the total's place glows. */
const WAIT = 1500

export function makeWarehouse(host, env) {
  const { calm } = env
  const play = (k, x) => env.play(k, x)
  const page = makePage(host, env, {
    measure: (window) =>
      (M = withLines(
        measure(
          window,
          board.bay,
          WHEELS[job.round.level],
          phase === 'show',
          env.tools?.open ? FULL + 8 : 0,
        ),
        board.lines,
      )),
    paint,
    step,
    keys: keyList,
    down,
    move: moveTo,
    up,
    lost: (e) => D && e.pointerId === D.id && cancel(),
    cancel,
    lesson: { pages: LESSON, draw: drawLesson, plain, label: LABEL },
  })
  const { tell, clock, again, drawKeys, focused, focusOn } = page
  // TS-59: the notepad keeps off the floor and its two sides, and off the docket and the wheels.
  page.tools(
    () => [
      { at: M.docket, cost: COST.read, whole: true },
      { at: M.frame, cost: COST.read, whole: true },
      ...totalsOf(M).map((t) => ({ at: t.box, cost: COST.read, whole: true })),
      { at: M.counter, cost: COST.words * 2, whole: true },
    ],
    true,
  )

  /* ───────── the round ───────── */
  // st: what the stall keeps. job: the round on the floor. board: its lines and numbers. end: how it came out.
  let visit = startVisit(env.state, env.day()),
    st = visit.state,
    job,
    board,
    counter,
    end = null,
    dayTurned = false,
    keyed = false // Submit was pressed from the keyboard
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
    howFrom = 0,
    acted = 0, // when anything was last done
    nudge = null, // WF-09: the place that lights up once
    asked = false, // WF-12: the round opened on the total, and no wheel has been turned for it yet
    waiting = null
  // M: the window measured. D: the finger.
  let M,
    D = null

  /** GF-10, GF-11: what is on the floor now is kept at every change. */
  function keep() {
    env.save(phase === 'cut' ? withUnfinished(st, job, board) : st)
  }
  function open(next, left = null) {
    job = next
    board = left ?? boardFor(next)
    counter = new Counter(WHEELS[next.round.level], writtenIn(board), calm)
    end = null
    phase = 'cut'
    began = clock()
    pieces = []
    events = []
    tool = snap = D = nudge = null
    touched = started(job, board)
    faded = 0
    env.tools?.show(true)
    howFrom = acted = clock()
    asked = board.chosen === TOTAL && !board.total
    if (!touched)
      tell(
        job.kept
          ? `${opening()} ${NAME.total(board.total)}`
          : `${opening()}. ${NAME.bay(board.bay)}`,
      )
    page.relayout()
    keep()
  }
  /** The line nobody says, that a round opens with: WF-30, or after a missed total what is left to do (WF-12). */
  const opening = () => (job.kept ? ADD_AGAIN : openingOf(board.bay))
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

  /* ───────── drawing ───────── */
  /** The stretches on either side of a line. */
  function besideLine({ bay, lines }, side, at) {
    const run = stretches(bay[side], lines[side]),
      i = lines[side].indexOf(at)
    return [run[i].size, run[i + 1].size]
  }
  /** WF-02: the numbers on the string in hand, or on the line that is chosen or that the keyboard is on. */
  function numbers(line) {
    if (D?.pull) return D.pull.numbers
    const [, side, at] = /^line-(across|down)-(\d+)$/.exec(focused() ?? '') ?? [],
      on =
        line ?? (side && board.lines[side].includes(Number(at)) ? { side, at: Number(at) } : null)
    return phase === 'cut' && on
      ? stringTag(M, on.side, on.at, besideLine(board, on.side, on.at))
      : null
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
    const missed = phase === 'show' && end.result.outcome === 'total',
      // WF-13: the number whose rows show is lit with them.
      wrong = phase === 'show' ? missedPlaces() : [],
      rows = rowsShown(time, wrong.length, calm),
      // WF-12: once it has counted up to it, the total is the player's own again, and lit.
      added = count?.done && board.total !== null,
      glow = glowing()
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
      numbers: numbers(line),
      can: line && {
        less: stepTo(board.bay, board.lines, line.side, line.at, -1) !== null,
        more: stepTo(board.bay, board.lines, line.side, line.at, 1) !== null,
      },
      snap: snap && { ...snap, t: clock() - snap.t0 },
      pieces,
      down: phase === 'lay' ? beat.down(time) : 0,
      result: end?.result ?? null,
      pictures,
      lit:
        phase === 'lay'
          ? beat.lit(time)
          : missed
            ? turns(time, board.parts.length).lit
            : added
              ? TOTAL
              : rows
                ? wrong[rows.index]
                : (count?.lit ?? null),
      sum: added ? null : (count?.sum ?? null),
      glow: glow !== null && glow >= 0 ? glow : null,
      nudge: nudge && { place: nudge.place, t: clock() - nudge.t0 },
      said:
        phase === 'show'
          ? { text: end.result.line }
          : phase === 'cut' && (!touched || faded > 0)
            ? { text: opening(), plain: true }
            : null,
      fade: touched && phase === 'cut' ? faded : 1,
      how: phase === 'cut' && !busy() ? showing(glow) : null,
      blink: page.blink,
    }
  }
  /** The places of the parts that were short or over. */
  const missedPlaces = () => end.result.parts.flatMap((r, i) => (r.missing || r.spare ? [i] : []))
  /** Whether a finger is on something, and not only resting. */
  const busy = () => !!D && !resting(D.hit)
  /** WF-12: how long the total's place has glowed, less than 0 while it is still to come, and null where its turn hasn't come. */
  function glowing() {
    if (phase !== 'cut' || busy() || firstBlank(board) !== TOTAL) return null
    if (board.chosen === TOTAL && !asked) return null
    return clock() - acted - WAIT
  }
  /** WF-16: the small hand, on the first round ever and on level 2's first, until the player starts, and at the total on level
   * 4's while its place glows. */
  function showing(glow = glowing()) {
    const { level } = job.round
    if (handOnTotal(job)) return glow !== null && glow >= 0 ? { move: 'total', t: glow } : null
    if (touched || !job.first || !handShows(level)) return null
    return { move: level === 1 ? 'wheel' : 'string', t: clock() - howFrom }
  }
  function paint(old, { room, work, live }) {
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
  }

  /** Moves what moves. True while there is more. */
  function step(ms) {
    let more = false
    const moving = (what) => {
      again(what)
      more = true
    }
    if (counter.step(ms)) moving('work')
    if (touched && faded > 0) {
      faded = Math.max(0, faded - ms / 300)
      moving('live')
      // Its place is free now, for a note at the bay.
      if (!faded) again('work')
    }
    const p = D?.pull
    if (p && Math.abs(p.to - p.anchor) > 0.05) {
      // the string's ends catch up with the tile it is over
      p.anchor = calm ? p.to : p.to + (p.anchor - p.to) * Math.exp(-ms * 0.026)
      moving('live')
    }
    if (snap) {
      if (calm || clock() - snap.t0 > SWING) {
        snap = null
        again('live')
      } else moving('live')
    }
    if (nudge) {
      if (clock() - nudge.t0 > NUDGE) nudge = null
      moving('live')
    }
    const glow = glowing()
    if (glow !== null && glow < 0) later(-glow)
    else if (phase === 'cut' && !busy() && !calm && (glow !== null || showing(glow))) moving('live')
    if (phase !== 'cut') more = play_out() || more
    return more
  }
  /** Nothing moves till then, so nothing is drawn. */
  function later(ms) {
    page.scope.clearTimeout(waiting)
    waiting = page.scope.setTimeout(() => again('live'), ms + 10)
  }
  /** After Submit: the sounds as their moments come, and on to the result. True while there is more to move. */
  function play_out() {
    const t = clock() - began
    for (const { effect, step } of due(events, t)) play(effect, step)
    again('live')
    if (phase === 'lay') {
      if (t >= (calm ? 120 : beat.total)) showResult()
      return true
    }
    if (end.result.outcome === 'right')
      return !calm && t < SHOW.countAt + SHOW.countEach * (board.parts.length + 1)
    // WF-13: between one part's rows and the next nothing moves, so nothing is drawn.
    const missed = missedPlaces().length,
      rest = missed ? rowsRest(t, missed, calm) : turns(t, board.parts.length).rest
    if (rest && rest < Infinity) later(rest)
    return !rest
  }

  /* ───────── Submit: the crew lays what was written (EQ-19) ───────── */
  function submit() {
    if (phase !== 'cut') return
    // WF-09: not yet, and this is where to go on.
    if (!ready(board)) {
      const place = firstBlank(board)
      nudge = { place, t0: clock() }
      tell(nameOf(place))
      play('back')
      again('live')
      return
    }
    play('press')
    end = finishJob(st, job, board, env.random)
    st = end.state
    tool = nudge = null
    keyed = focused() === 'go'
    env.tools?.show(false)
    begin()
    phase = 'lay'
    faded = 0
    began = clock()
    pieces = board.parts.map((part, i) =>
      (isQuay(board.bay) ? layRows : lay)(part, board.numbers[i]),
    )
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
      {
        at: 0,
        effect: { right: 'proper', short: 'flat', over: 'tight', both: 'flat', total: 'flat' }[
          outcome
        ],
      },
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
        ...(outcome === 'total' ? [NAME.total(board.total)] : []),
      ].join(' '),
    )
    // WF-11: a finger that is still on Submit has not seen the result.
    if (D?.hit.press === 'go') D = null
    page.relayout()
    if (keyed && !focused()) focusOn('go')
  }
  /** WF-11: the next floor, or this one again. What was still to come is cut short. */
  function goOn(same) {
    const byKey = ['go', 'again'].includes(focused())
    play('press')
    const next = same && !dayTurned ? end.again : nextJob(st, env.random)
    dayTurned = false
    open(next)
    // The next thing to do, where the keys were on a button that is greyed now.
    if (byKey) focusOn(board.fixed || board.chosen === TOTAL ? 'wheel-0' : 'add-across')
  }

  /** WF-11: one more tap on Submit, just as it turns into something else. */
  const tooSoon = () => phase === 'show' && clock() - began < SETTLE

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
    M = withLines(M, board.lines)
    acted = clock()
    nudge = null
    if (!keepTool) tool = null
    if (!same || counter.number !== writtenIn(board)) counter.show(writtenIn(board))
    begin()
    keep()
    drawKeys()
    again('work', 'live')
  }
  const tellLine = (side, at) => {
    tell(NAME.line(side, at, ...besideLine(board, side, at)))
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
    // The chosen line is still the chosen one where it stands now, before anything is drawn from it. Another, moved from the
    // keyboard, has the numbers from here on.
    if (tool) tool = tool.side === side && tool.at === from ? { side, at: to } : null
    changed(move(board, side, from, to), { keepTool: true })
    play('tick')
    tellLine(side, to)
    return to
  }
  function wipeOff(side, at) {
    changed(wipe(board, side, at))
    snapDown(side, at, 0, true)
  }
  /** A place to write in: a part, or the total. */
  function pick(place) {
    const next = choose(board, place)
    if (next !== board) play('lift')
    changed(next)
    tell(nameOf(board.chosen))
  }
  /** What a screen reader calls a place, with what is written in it. */
  const nameOf = (place) =>
    place === TOTAL
      ? NAME.total(board.total)
      : NAME.part(board.parts[place], writtenIn(board, place))
  /** The chosen line is let go, with its three buttons and its numbers. */
  function dropTool() {
    if (!tool) return
    tool = null
    drawKeys()
    again('work', 'live')
  }
  /** WF-07: what is on the wheels is written as they turn. */
  function set() {
    dropTool()
    acted = clock()
    nudge = null
    asked = false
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
  const onDocket = () =>
    docketOf(page.pen, M, { board, sum: null }).pieces.filter((w) => w.place !== undefined)
  /** Where a place is written on the docket. */
  const spotOf = ({ x, y, w, h }) => ({ x, y: y - h / 2, w, h })
  /** The part, or the total, whose place on the docket is nearest a finger there. */
  function writtenAt(p) {
    let best = null
    for (const w of onDocket()) {
      // WF-12: the total's is the whole of its place and a finger's width round it, less what is another's.
      const total = w.place === TOTAL,
        on = inside(p, spotOf(w), 3),
        far = total ? distance(p, spotOf(w)) : Math.hypot(p.x - w.x - w.w / 2, (p.y - w.y) * 1.4)
      if (on) return w.place
      if (far < (total ? FINGER : 44) && (!best || far < best.far)) best = { i: w.place, far }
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
    const wheel = wheelAt(M.counter, p)
    if (wheel) return wheel
    if (inside(p, M.docket)) return { part: writtenAt(p) }
    // The bench round the docket is the total's as far as a finger is wide.
    if (board.total !== null && inside(p, M.desk) && writtenAt(p) === TOTAL) return { part: TOTAL }
    return { floor: touchAt(M, board, page.width, p) }
  }
  const partOf = ({ part, floor }) => part ?? floor?.part ?? null
  /** Whether a finger is only resting: on nothing, like a thumb that holds the phone. */
  const resting = (hit) =>
    !hit.press &&
    !hit.act &&
    hit.wheel === undefined &&
    partOf(hit) === null &&
    !hit.floor?.rail &&
    !hit.floor?.line

  function down(e) {
    if (busy() || e.button > 0) return
    acted = clock()
    const p = { x: e.clientX, y: e.clientY }
    D = { id: e.pointerId, start: p, p, hit: target(p), far: false, most: 0, pull: null }
    if (['go', 'again'].includes(D.hit.press) && tooSoon()) D.hit = {}
    page.hold(e)
    // On to something else: its buttons would be in the way of what is counted next. A line's own end may be meant for it.
    if (D.hit.wheel !== undefined || (partOf(D.hit) !== null && !D.hit.floor?.line)) dropTool()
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
    D.most = Math.max(D.most, Math.hypot(dx, dy))
    if (!D.far && D.most > (D.hit.floor ? slackOf(D.hit.floor) : TAP)) {
      D.far = true
      grab(dx, dy)
    }
    if (D.hit.wheel !== undefined && D.far) {
      if (counter.drag(dy / M.counter.pitch)) D.turned = true
      set()
    }
    if (D.pull) pullOn()
  }
  /** A finger that has gone far enough takes what it started on: a line, or a new string. */
  function grab(dx, dy) {
    const { hit, start } = D
    if (!hit.floor || phase !== 'cut') return
    const taken = pullFrom(M, board, hit.floor, start, dx, dy)
    if (!taken) return
    const { side, from: at } = taken,
      px = side === 'across' ? start.x : start.y,
      stands = at === null ? px : pxOf(M, side, at)
    begin()
    dropTool()
    D.pull = {
      side,
      from: at,
      at: at ?? clamp(Math.round(along(M, start, side)), 1, board.bay[side] - 1),
      /** On the screen, along the side: where the string's ends are, where they are going, and where the finger is. */
      anchor: stands,
      to: stands,
      finger: px,
      // How far off the line the finger took it, so that it doesn't jump there.
      grip: px - stands,
      along: 0,
      gone: false,
      board,
      numbers: null,
      key: '',
    }
    play('lift')
    pullOn()
  }
  /** How far it is from a stop to the next one that way, on the screen; `from` is where the line in hand was. */
  function toNext(side, at, way, from) {
    const { bay, lines } = board,
      stops = [...stopsOf(bay, side), ...openStops(bay, lines, side, from ?? undefined)],
      beyond = [0, ...stops, bay[side]].filter((n) => (n - at) * way > 0)
    return beyond.length
      ? Math.abs(
          pxOf(M, side, way > 0 ? Math.min(...beyond) : Math.max(...beyond)) - pxOf(M, side, at),
        )
      : 0
  }
  /** WF-02: the string follows the finger, over whole tiles only (WF-18: over the marks), and off the frame it lets go. */
  function pullOn() {
    const { pull, p } = D,
      { side, from } = pull,
      f = M.frame,
      s = M.scene
    const past = (room) => Math.min(26, Math.max(4, room * 0.5)),
      across = side === 'across'
    // As far as a string can be pulled from (WF-41): out to the bay's own tag on that side.
    const [over, before] = totalsOf(M),
      high = Math.max(64, f.y - over.box.y + 4),
      left = Math.max(64, f.x - before.box.x + 4)
    pull.gone =
      p.x < f.x - (across ? past(f.x - s.x) : left) ||
      p.x > f.x + f.w + (across ? past(s.x + s.w - f.x - f.w) : 64) ||
      p.y < f.y - (across ? high : past(f.y - s.y)) ||
      p.y > f.y + f.h + (across ? 64 : past(s.y + s.h - f.y - f.h))
    pull.finger = across ? p.x : p.y
    const px = pull.finger - pull.grip,
      off = px - pxOf(M, side, pull.at),
      // A line a tile off a mark of a quay is held where it stands from the start, and goes when it is pulled to another.
      begun = pull.key || (M.marks && from !== null),
      still =
        begun &&
        !pull.full &&
        Math.abs(off) < toNext(side, pull.at, Math.sign(off), from) / 2 + HOLD,
      to = tileOf(M, side, px),
      free = still
        ? pull.at
        : pullTo(board.bay, board.lines, side, to, from ?? undefined, looks(M, side))
    pull.full = free === null
    pull.at = free ?? clamp(Math.round(to), 1, board.bay[side] - 1)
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
    const strung = withLines(M, pull.board.lines)
    pull.to = pxOf(strung, side, pull.at)
    // Off the frame, or where no more lines can go, it makes nothing.
    const was = pull.numbers?.place
    pull.numbers =
      pull.gone || pull.full
        ? null
        : stringTag(strung, side, pull.at, besideLine(pull.board, side, pull.at), pull.along, was)
    if (pull.numbers?.place !== was) again('work')
    again('live')
  }
  function up(e) {
    if (!D || e.pointerId !== D.id) return
    acted = clock()
    const { hit, far, pull } = D
    const p = { x: e.clientX, y: e.clientY }
    if (hit.wheel !== undefined) {
      letWheelGo(counter, D)
      D = null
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
      if (hit.press && target(p).press === hit.press) return tap(hit, p)
      // And so is one on a part or its tag, where there was nothing to pull.
      const part = partOf(hit)
      if (phase === 'cut' && part !== null && part === partOf(target(p))) pick(part)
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
    const off = finger - pxOf(M, side, at)
    snapDown(side, at, (off < 0 ? -1 : 1) * clamp(Math.abs(off) * 1.6, 15, 34))
    tellLine(side, at)
  }
  function tap(hit, p) {
    if (hit.press === 'learn') return page.openLesson()
    if (hit.press === 'go') return phase === 'show' ? goOn(false) : submit()
    if (hit.press === 'again') return goOn(true)
    if (phase !== 'cut') return
    if (hit.act) {
      const { side, at } = tool
      return hit.act === 'wipe' ? wipeOff(side, at) : shift(side, at, hit.act === 'more' ? 1 : -1)
    }
    const on = hit.floor ? tapOn(M, board, hit.floor, p) : hit
    if (on?.line) return chooseLine(on.line)
    if (on?.add) return add(on.add, on.at)
    if ((on?.part ?? null) !== null) return pick(on.part)
    dropTool()
  }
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
  /** The total's place on the docket, for a keyboard. */
  const totalBox = () => {
    const w = onDocket().find((w) => w.place === TOTAL)
    return within(touchBox(spotOf(w)))
  }
  const lineKey = (side, at) => `line-${side}-${String(at)}`
  const ARROW = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }
  function keyList(put) {
    put('learn', LABEL.learnHow, M.learn, page.openLesson)
    if (phase === 'show') {
      const act = (same) => () => tooSoon() || goOn(same)
      put('go', LABEL.next, M.go, act(false))
      put('again', LABEL.again, M.again, act(true))
      return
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
          board.lines[side].forEach((at) => {
            put(
              lineKey(side, at),
              NAME.line(side, at, ...besideLine(board, side, at)),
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
      if (board.total !== null)
        put('total', NAME.total(board.total), totalBox(), () => pick(TOTAL), {
          pressed: board.chosen === TOTAL,
        })
      wheelKeys(put, page, counter, {
        names: WHEEL,
        name: NAME.wheel,
        turned() {
          set()
          sayNumber()
        },
      })
    }
    // WF-09: grey, it can still be pressed, and says where to go on.
    put('go', LABEL.submit, M.go, submit, {
      off: phase !== 'cut',
      waits: phase === 'cut' && !ready(board),
    })
  }

  // The numbers on a line come and go with the keyboard.
  for (const type of ['focusin', 'focusout'])
    page.scope.root.addEventListener(type, () => again('work', 'live'), {
      signal: page.scope.signal,
    })

  const left = st.unfinished,
    was = left && boardOf(left)
  if (was) open({ round: left.round, first: left.first, counts: left.counts }, was)
  else openNext()
  page.begun()

  return {
    ...page.game,
    /** Back at the front, maybe on a later day. */
    front: newDay,
    /** About to be left or put away: a string in hand goes back first. */
    rest() {
      cancel()
      keep()
    },
  }
}
