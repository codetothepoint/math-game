// Loading Dock on the screen: wheels and a big lever under a finger, the crane giving every truck the same, the problem getting
// smaller with every good lift, and the lesson (specs/stalls/w04-loading-dock.md). Every decision is made in ../logic, where
// things go is in ./layout.js, which crate goes where is in ./crane.js, what the docket says is in ./docket.js, and how it all
// looks is in ./paint.js. The game round it is reached only through `env` (GF-28).
import { COST } from '../../../tools/room.ts'
import { due, SETTLE } from '../../shared/beats.js'
import { inside, SLIP, TAP, wheelAt } from '../../shared/bench.js'
import { Counter } from '../../shared/counter.ts'
import { makePage } from '../../shared/page.js'
import { letWheelGo, wheelKeys } from '../../shared/wheel-keys.js'
import {
  boardOf,
  canPull,
  canSend,
  CARGO,
  choose,
  complete,
  FITS,
  finishJob,
  FIRST,
  fitsAll,
  GOOD,
  LABEL,
  LESSON,
  live,
  NAME,
  newBoard,
  newLeftovers,
  nextJob,
  NOT_YET,
  openWheels,
  pageOf,
  OPENING,
  plain,
  pull,
  send,
  SIGN,
  started,
  startVisit,
  teaches,
  THE_END,
  TOO_MANY,
  TOO_MANY_SHORT,
  turnTo,
  WAYS,
  WHEEL,
  WHEELS,
  withUnfinished,
  WRITE,
  WRITE_IT,
  writes,
  writing,
} from '../logic/index.ts'
import { sheetOf } from './docket.js'
import {
  ADD,
  bumped,
  BREATH,
  BUMP,
  END,
  HANG,
  JOY,
  LEFT,
  over,
  PULSE,
  pulsing,
  SLOW,
  SOON,
  SPLIT,
} from './beats.js'
import { rig } from './crane.js'
import { measure, pulled, signsAt } from './layout.js'
import { choosing } from './leftovers.js'
import { drawLesson } from './lesson.js'
import { drawBench, drawDock, drawRoom, handPull } from './paint.js'

/** The lever goes off when it is this far down, and then swings back up by itself. */
const FIRES = 0.8
const SPRING = 380
/** How long new trucks take to back in, and the crates to be set down. It holds nothing up. */
const ARRIVE = 850
/** How long a wheel that was tapped too soon gives a little. */
const NUDGE = 300
/** How long Mary's words take to go once the player goes on. */
const FADE = 150
/** LD-05: how long a shutter takes to roll down. */
const ROLL = 240
/** LD-06: how long the ring round the lever takes as it comes alive. */
const WAKE = 500
/**
 * LD-16: on the first round ever the small hand shows each thing once, this long after it is time for it: the lever as the round
 * opens, a wheel, and the lever again once a number is set. After that it comes back when nothing has been done for a while. In
 * level 4's first round it shows the plates in the same way: a wheel, and **Send**.
 */
const SHOWS = { open: 700, wheel: 700, lever: 1700, send: 1700 }
const IDLE = 6000
/** LD-22: on every other round, how long nothing is done before the next thing to touch glows. */
const PATIENCE = 8000
/** LD-20: how long the plates shake their heads at a number that is off. */
const SHAKE = 420
/** The four notes the trucks toot: do, mi, so and do again. */
const TUNE = [0, 2, 4, 7]

export function makeDock(host, env) {
  const { calm } = env
  const play = (k, x) => env.play(k, x)
  const page = makePage(host, env, {
    measure: layOut,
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
  // TS-59: the notepad keeps off the docket, that says every number of the round, and off the wheels and the lever.
  page.tools(() => [
    { at: M.docket, cost: COST.read, whole: true },
    { at: M.lever, cost: COST.never, whole: true },
    { at: M.counter, cost: COST.words * 2, whole: true },
    { at: { ...M.pile, y: M.sign.y, h: M.sign.h }, cost: COST.hold },
    { at: { ...M.caption, h: 40 }, cost: COST.line },
  ])

  /* ───────── the round ───────── */
  // st: what the stall keeps. job: the round on the dock. board: what is shared and what is still to share. end: how it came out.
  let visit = startVisit(env.state, env.day()),
    st = visit.state,
    job,
    board,
    counter,
    end = null,
    dayTurned = false
  let phase = 'set', // then 'lift', while the crane works, and once loading is finished 'show'
    began = 0, // when the last lift, or the end, began, by the round's own clock
    // The last lift: the board before it, where its crates are at any moment, when it began, and when the wheels and the lever
    // are free again. It is still here while the empty hooks go home, which holds nothing up.
    crane = null,
    told = null, // LD-02: the last good lift as the docket tells it: the board before it, and when its crates came down
    soon = [], // LD-19: what was tapped while the crane worked, { turn, wheel }: a turn of a wheel, or none for the lever
    ending = null, // LD-50: when a round that came back with nothing more to share ends
    count = null, // LD-20: since when the first truck shows how it is counted
    off = -Infinity, // when a number for the plates was last off
    // LD-15: the crates that are left, once the trucks are gone: { at, from, again, play: { way, t0, fits } }. `cargo`: the last one.
    left = null,
    cargo = null,
    events = [],
    landed = -Infinity, // when the numbers last changed
    line = null, // what Mary says while the round goes on: { kind, text, from, to }
    shut = [], // LD-05: how far down each wheel's shutter is, 0 to 1
    seen = '', // what of the bench is drawn
    rows = 3 // LD-11: how many lines the docket has under the job
  let touched = false,
    faded = 0,
    arrived = 0, // when the trucks began to back in
    sprung = null, // the lever, let go: { from, t0 }
    given = { wheel: null, t0: -Infinity }, // a wheel tapped before it is free
    ready = false, // whether the lever was alive when last looked at, and since when
    woke = -Infinity,
    moved = 0, // when the player last did something, or the wheels were last free
    shown = new Set(), // LD-16: what the small hand has shown
    alarm = 0
  // M: the window measured. D: the finger.
  let M,
    D = null

  /** GF-10, GF-11: what is on the dock now is kept at every change. A lift is kept the moment the lever is pulled. */
  function keep() {
    env.save(phase === 'show' ? st : withUnfinished(st, job, board))
  }
  function open(next, was = null, come = true) {
    job = next
    board = was ?? newBoard(next.round)
    counter = new Counter(WHEELS[next.round.level], board.set, calm)
    end = crane = told = line = ending = count = left = null
    phase = 'set'
    soon = []
    began = moved = clock()
    events = []
    D = sprung = null
    landed = woke = off = given.t0 = -Infinity
    ready = able()
    shown = new Set()
    shut = openWheels(board).map((is) => (is ? 0 : 1))
    touched = started(job, board)
    faded = 0
    arrived = come && !calm ? clock() : -Infinity
    if (complete(board)) ending = clock() + BREATH
    env.tools?.show(true)
    page.relayout()
    if (touched && writing(board)) askPlates()
    else if (touched)
      tell(
        complete(board)
          ? ''
          : NAME.now(
              board.load,
              board.written ? [board.each].filter(Boolean) : board.lifts,
              live(board),
            ),
      )
    else tell(`${OPENING}. ${NAME.job(board.load, board.piles)}`)
    keep()
  }
  const openNext = () => open(nextJob(st, env.random))
  /** CW-24, LD-05: the wheels and the lever are the player's, from the moment the crates of a lift are down. */
  const turns = () => phase === 'set' && ending === null
  /** LD-20: whether it is the plates that are to be written now, and **Send** stands where the lever was. */
  const atPlates = () => phase === 'set' && writing(board)
  /** Whether what stands there can be pressed. */
  const able = () => (atPlates() ? canSend(board) : canPull(board))
  const isOpen = (wheel) => !!openWheels(board)[wheel]
  /** The wheel to turn next: the one that made it too many, or the largest that is open. At the plates it is the largest. */
  function nextWheel() {
    const stuck = board.stuck === null ? -1 : counter.digits.findIndex(Boolean)
    return stuck >= 0 ? stuck : Math.max(0, openWheels(board).indexOf(true))
  }
  /** BK-81: the game came back to the front on a later day than this visit's. */
  function newDay() {
    const v = startVisit(st, env.day())
    if (v.state === st) return
    visit = v
    st = v.state
    if (v.later && phase !== 'show') {
      cancel()
      openNext()
      return
    }
    dayTurned = v.later
    keep()
  }
  function layOut(window) {
    M = measure(window, job.round)
    rows = sheetOf(page.pen, M, job.round.load).lines - 1
    if (crane) crane.rig = rig(M, crane.before, crane.after)
    return M
  }

  /* ───────── drawing ───────── */
  /** LD-16, LD-22: there is always one next thing to touch: the lever once it can be pulled, and a wheel until then. */
  const nextMove = () =>
    able()
      ? { move: atPlates() ? 'send' : 'lever', wheel: null }
      : { move: 'wheel', wheel: nextWheel() }
  const nameOfMove = (move) => `${move} ${String(board.lifts.length)}`
  /** LD-16: the first round ever, and the first plates ever, have the small hand. */
  const handy = () => teaches(job) || (job.first && job.round.level === 4 && atPlates())
  /** What points at it, and for how long: the small hand on the first round ever, and a glow on any other. */
  function pointer() {
    if (D && !resting(D.hit)) return null
    // LD-22: the leftovers' signs, all that stand. None of them gives away which one fits.
    if (left && choosing({ ...left.at, play: left.play }))
      return { move: 'signs', wheel: null, hand: false, t: clock() - moved - PATIENCE }
    // And from level 4 the next load too, once nothing else is left to see to.
    if (
      phase === 'show' &&
      writes(job.round.level) &&
      (!left || left.at.settled) &&
      !waitsForLeft()
    )
      return { move: 'next', wheel: null, hand: false, t: clock() - moved - PATIENCE }
    // While a truck is counted that is what points.
    if (!turns() || count !== null) return null
    const next = nextMove(),
      first = handy()
    let wait = PATIENCE
    if (first) wait = shown.has(nameOfMove(next.move)) ? IDLE : SHOWS[touched ? next.move : 'open']
    return { ...next, hand: first, t: clock() - moved - wait }
  }
  /** Looks again in a while, without a frame in between. */
  function lookIn(ms) {
    page.scope.clearTimeout(alarm)
    alarm = page.scope.setTimeout(() => again('work', 'live'), Math.max(20, ms + 4))
  }
  function lever(how) {
    const is = turns() && able(),
      t = clock()
    let k = 0
    if (D?.hit.lever) k = D.k
    else if (sprung) {
      // A tap throws it down first.
      const u = (t - sprung.t0) / SPRING
      k =
        sprung.tap && u < 0.25 ? u * 4 : Math.max(0, 1 - Math.max(0, u - 0.25) / 0.75) * sprung.from
    } else if (how?.hand && how.move === 'lever' && !calm) k = handPull(how.t)
    return {
      send: atPlates(),
      k,
      live: is,
      held: !!D?.hit.lever || D?.hit.press === 'send',
      woke: calm ? 1 : Math.min(1, (t - woke) / WAKE),
      glow:
        how && !how.hand && ['lever', 'send'].includes(how.move) ? (calm ? 1 : pulsing(how.t)) : 0,
    }
  }
  /** LD-20, LD-42: what is on every truck's plate: its count, or a blank and what the player writes there. */
  function plateOf(at) {
    if (at.written) return { text: WRITE.number(at.each), own: false, framed: false }
    const now = atPlates()
    return { text: now && at.set ? WRITE.number(at.set) : '', own: true, framed: now }
  }
  /** LD-15: the leftovers at this moment (./leftovers.js). */
  function leftNow(how) {
    const { at, from, again: back, play: p } = left,
      t = p && (calm ? LEFT.play - 1 : clock() - p.t0)
    return {
      ...at,
      left: board.left,
      load: board.load,
      calm,
      t: clock() - from,
      again: back,
      play: p && { way: p.way, fits: p.fits, t },
      pressed: WAYS.includes(D?.hit.press) ? D.hit.press : null,
      glow: how?.move === 'signs' ? (calm ? 1 : pulsing(how.t)) : 0,
    }
  }
  /** Everything a picture is drawn from (./paint.js). */
  function scene() {
    const t = clock() - began,
      p = pointer(),
      how = p && p.t >= 0 ? p : null,
      working = phase === 'lift',
      // Until the crates are down, the platform and the trucks are as they were, and so is every number.
      still = working && !(crane.good && clock() >= landed)
    const at = still ? crane.before : board,
      u = (clock() - given.t0) / NUDGE,
      give = calm || u >= 1 ? 0 : 0.17 * Math.sin(u * 15) * (1 - u),
      says = line && clock() >= line.from && clock() < line.to ? line : null,
      since = clock() - landed
    return {
      phase,
      t,
      calm,
      board: at,
      counter,
      shut,
      give:
        u < 1
          ? { wheel: given.wheel, by: give }
          : how?.hand && how.move === 'wheel' && !calm
            ? { wheel: how.wheel, by: 0.42 * handPull(how.t) }
            : null,
      glow:
        how && !how.hand && how.move === 'wheel'
          ? { wheel: how.wheel, k: calm ? 1 : pulsing(how.t) }
          : null,
      pressed: D?.hit.press ?? null,
      next: how?.move === 'next' ? (calm ? 1 : pulsing(how.t)) : 0,
      write: atPlates(),
      plate: plateOf(at),
      count: count === null ? null : clock() - count,
      shake:
        calm || clock() - off >= SHAKE
          ? 0
          : Math.sin((clock() - off) / 28) * (1 - (clock() - off) / SHAKE),
      left: left && leftNow(how),
      lever: lever(how),
      lift: crane && { rig: crane.rig, t: clock() - crane.t0, working },
      docket: {
        board: at,
        before: still ? null : (told?.before ?? null),
        since: told ? (clock() - told.at) / told.slow : Infinity,
        set: at.set,
        end: phase === 'show' ? t : null,
        calm,
      },
      best: !!end?.result.best,
      arrive: calm ? 1 : Math.min(1, (clock() - arrived) / ARRIVE),
      bump: calm ? 0 : bumped(since),
      since: calm ? Infinity : since,
      flip: calm || since < 0 ? 1 : Math.min(1, since / BUMP),
      words:
        phase === 'show' && !left
          ? { text: end.result.line, kind: 'end' }
          : says
            ? { text: says.text, kind: says.kind, piles: board.piles }
            : !touched || faded > 0
              ? { text: OPENING, kind: 'opening' }
              : null,
      fade: says
        ? calm
          ? 1
          : Math.min(1, (says.to - clock()) / FADE)
        : touched && phase !== 'show'
          ? faded
          : 1,
      how: how?.hand ? how : null,
      blink: page.blink,
    }
  }
  function paint(old, { room, work, live: top }) {
    const S = scene(),
      { k, woke: ring, glow } = S.lever,
      is = `${S.phase}/${S.docket.since > SPLIT.done}/${S.board.lifts.length}/${k}/${ring}/${glow}/${S.give?.by}/${S.glow?.k}/${shut.join()}/${S.next}/${S.count === null}`
    if (is !== seen) {
      seen = is
      old.work = true
    }
    if (old.room) {
      drawRoom(room, M)
      rows = sheetOf(work, M, board.load).lines - 1
    }
    if (old.work) {
      work.clearRect(0, 0, M.W, M.H)
      drawBench(work, M, S)
    }
    if (old.live) {
      top.clearRect(0, 0, M.W, M.H)
      drawDock(top, M, S)
    }
  }

  /* ───────── one clock for everything that moves ───────── */
  /** Moves what moves. True while there is more. */
  function step(ms) {
    let busy = false
    const moving = (...what) => {
        again(...what)
        busy = true
      },
      t = clock()
    if (counter.step(ms)) moving('work')
    if (touched && faded > 0) {
      faded = Math.max(0, faded - ms / 300)
      moving('live')
    }
    if (sprung) {
      if (calm || t - sprung.t0 >= SPRING) sprung = null
      moving('work')
    }
    // LD-05: the shutters roll as the problem changes, and never under a finger.
    if (phase === 'set') {
      const under = D?.hit.wheel ?? D?.hit.later?.wheel
      openWheels(board).forEach((is, i) => {
        const to = is || complete(board) ? 0 : 1
        if (shut[i] === to || under === i) return
        const by = calm ? 1 : ms / ROLL
        shut[i] = to ? Math.min(1, shut[i] + by) : Math.max(0, shut[i] - by)
        moving('work')
      })
    }
    // LD-06: a ring goes round the lever as it comes alive.
    const is = turns() && able()
    if (is && !ready) woke = t
    ready = is
    if (!calm && t - woke < WAKE + 60) moving('work')
    if (t - given.t0 < NUDGE + 60) moving('work')
    if (t - arrived < ARRIVE + 60 || t - landed < 760) moving('live')
    if (told && t - told.at < (writing(board) ? ADD.to : SPLIT.done) * told.slow + 80)
      moving('work')
    if (count !== null && !calm) moving('work', 'live')
    if (t - off < SHAKE + 60) moving('live')
    if (line) {
      if (t >= line.to) line = null
      if (!line || t < line.from + 60 || line.to < Infinity) moving('live')
    }
    const p = pointer()
    if (p && p.t < 0) lookIn(-p.t)
    else if (p && !calm) {
      if (p.hand) moving('work', 'live')
      else if (p.t % PULSE.every < PULSE.long + 40) moving(p.move === 'signs' ? 'live' : 'work')
      else lookIn(PULSE.every - (p.t % PULSE.every))
    }
    return playOut() || busy
  }
  /** The sounds as their moments come, and on to what follows. True while there is more to move. */
  function playOut() {
    for (const { effect, step: note } of due(events, clock() - began)) play(effect, note)
    if (phase === 'lift' && clock() - crane.t0 >= crane.free) setFree()
    if (phase !== 'lift' && crane && clock() - crane.t0 >= crane.rig.beat.total) crane = null
    if (ending !== null && clock() >= ending) finish()
    const E = beats(),
      t = clock() - began,
      telling = phase === 'show' && t < Math.max(over(board.load.trucks, E), JOY) + 80
    if (waitsForLeft() && t >= leftAt()) showLeft()
    const more =
      telling ||
      phase === 'lift' ||
      !!crane ||
      ending !== null ||
      events.length > 0 ||
      waitsForLeft() ||
      playLeft()
    if (more) again('live')
    if (telling && t < E.answer + 900) again('work')
    return more
  }

  /* ───────── the lever (LD-06) ───────── */
  /** What the space bar and a tap there do: the lever is pulled, or the plates are sent. */
  const press = () => (atPlates() ? sendOff() : pullLever())
  function pullLever({ tap = true } = {}) {
    if (phase === 'lift') return later()
    if (!turns() || !canPull(board)) return
    const before = board,
      low = crane ? crane.rig.hookAt(0, clock() - crane.t0).y - M.rest : 0
    begin()
    board = pull(board)
    const good = board.lifts.length > before.lifts.length,
      early = !good && fitsAll(before)
    sprung = { from: 1, t0: clock() - (tap ? 0 : SPRING / 4), tap }
    arrived = -Infinity
    phase = 'lift'
    began = clock()
    crane = { before, after: board, good, rig: rig(M, before, board, low), t0: began }
    const { beat, amounts } = crane.rig
    // LD-44: under reduce motion a good lift is simply done, and one that ran short shows where it stopped, for as long as it does
    // with motion.
    crane.free = !calm ? beat.free : good ? beat.land + 120 : beat.jerk + HANG
    const shows = beat.land ?? beat.jerk
    if (calm) began = crane.t0 -= shows
    const at = crane.t0 + shows,
      done = complete(board)
    if (good) {
      landed = at
      told = {
        before,
        at,
        slow: job.first && job.round.level === 2 && !before.lifts.length ? SLOW : 1,
      }
      if (writing(board)) line = { kind: 'write', text: WRITE_IT, from: at, to: Infinity }
      else if (!done) line = { kind: 'good', text: GOOD(live(board)), from: at, to: Infinity }
    } else
      line = early
        ? { kind: 'first', text: FIRST(live(before)), from: at, to: Infinity }
        : { kind: 'many', text: M.terse ? TOO_MANY_SHORT : TOO_MANY, from: at, to: Infinity }
    play('button')
    events = []
    if (!calm) {
      events.push({ at: 80, effect: 'dig' })
      if (beat.opens) events.push({ at: 40, effect: 'slide' })
      let heard = -Infinity
      amounts.forEach((n, i) => {
        const at = beat.fill(i) + 210
        if (!n || at - heard < 85) return
        heard = at
        events.push({ at, effect: 'clack' })
      })
      if (good) {
        events.push({ at: beat.down, effect: 'creak' }, { at: beat.land, effect: 'thump' })
        // LD-04: the trucks toot together, short and soft. The last lift's toot is the tune.
        if (!done) events.push({ at: beat.land + 100, effect: 'jug', step: 4 })
      } else events.push({ at: beat.jerk, effect: 'wobble' }, { at: beat.back, effect: 'back' })
      events.sort((a, b) => a.at - b.at)
    } else events.push({ at: shows, effect: good ? 'thump' : 'wobble' })
    keep()
    const { load } = board
    tell(
      !good
        ? early
          ? NAME.tooSoon(load, live(before))
          : NAME.tooMany(load, before.set, live(before))
        : done || writing(board)
          ? NAME.number(before.set)
          : NAME.lifted(load, before.set, live(board)),
    )
    drawKeys()
    again('work', 'live')
  }
  /** The crates are down, or back, and what was tapped meanwhile is done, in turn. Or loading is finished (LD-07). */
  function setFree() {
    const at = focused(),
      { good } = crane
    // Only hooks that are down have a way to go.
    if (calm || !good) crane = null
    phase = 'set'
    moved = clock()
    if (complete(board)) return finish()
    if (writing(board)) {
      // LD-20: what was meant for the lever is dropped, for there is none now.
      soon = soon.filter((tap) => tap.turn)
      play('slide')
      askPlates()
    }
    // LD-03: after one too many the wheels stay as they are, one tap away from fewer.
    counter.show(board.set)
    drawKeys()
    again('work', 'live')
    let turned = false
    while (soon.length && turns()) {
      const { turn, wheel } = soon.shift()
      if (turn && !isOpen(wheel)) continue
      if (turn) turn()
      const more = soon.some((tap) => tap.turn && isOpen(tap.wheel))
      if (turn ? !more : turned) set()
      turned = !!turn
      if (!turn) pullLever()
      else if (!more) sayNumber()
    }
    // Where the keys were on something that can't be pressed now, they go to what comes next.
    if (!turns() || !at) return
    const wheel = /^wheel-(\d)$/.exec(at)?.[1]
    if (
      atPlates()
        ? wheel || at === 'lever'
        : wheel
          ? !isOpen(Number(wheel))
          : at === 'lever' && !canPull(board)
    )
      focusOn(`wheel-${String(nextWheel())}`)
  }
  /** LD-19: a tap while the crane works is done as soon as it is free, in its turn. No `turn`: the lever's. */
  function later(turn = null, wheel = null) {
    // What is tapped before anyone can see that it runs short is meant for a lift that goes through.
    if (!crane.good && clock() < crane.t0 + crane.rig.beat.jerk) return
    soon.push({ turn, wheel })
    given = { wheel, t0: clock() }
    play('tick')
    again('work')
  }

  /* ───────── the plates (LD-20) ───────── */
  /** The wheels stand at the number that was off, and no finger is on one. */
  const stillOff = () =>
    atPlates() && board.last !== null && board.set === board.last && D?.hit.wheel === undefined
  /** Mary says so, and the first truck shows how to count it. */
  function countTruck() {
    count = moved = clock()
    line = { kind: 'count', text: NOT_YET, from: clock(), to: Infinity }
    tell(NAME.count(board.each, board.wheels))
    again('work', 'live')
  }
  /** What a screen reader hears: the sum to do, and never its answer. */
  function askPlates() {
    if (stillOff()) return countTruck()
    line ??= { kind: 'write', text: WRITE_IT, from: clock(), to: Infinity }
    tell(NAME.write(sumOf(board), board.left))
  }
  /** What each truck got in each done part, as the docket has them. */
  const sumOf = (b) => pageOf(b, rows).done.map((d) => d.each)
  /** The trucks go if the number is what is on them. If it isn't, nothing leaves, and the first of them shows how to count it. */
  function sendOff() {
    if (stillOff()) {
      // The same number again: so that nobody presses it and nothing happens, it is all said once more.
      off = clock()
      play('wobble')
      return countTruck()
    }
    if (!turns() || !canSend(board)) return
    const at = focused()
    begin()
    told = null
    count = null
    board = send(board)
    play('button')
    landed = clock()
    if (complete(board)) return finish()
    off = clock()
    play('wobble')
    keep()
    countTruck()
    drawKeys()
    if (at === 'lever') focusOn(`wheel-${String(nextWheel())}`)
  }

  /* ───────── the end (LD-07) ───────── */
  /** LD-12: how the end goes: from level 4 the player has written the sum already. */
  const beats = () => (writes(job.round.level) ? SOON : END)
  /** Fewer are left than there are trucks, so loading is finished, by itself. */
  function finish() {
    const at = focused()
    cancel()
    end = finishJob(st, job, board)
    st = end.state
    begin()
    faded = 0
    ending = line = count = null
    soon = []
    phase = 'show'
    env.tools?.show(false)
    began = clock()
    const { result } = end,
      { load, lifts } = board,
      // As the docket adds it up.
      done = sumOf(board),
      E = beats()
    if (calm) events = [{ at: 0, effect: 'proper' }]
    else {
      events = TUNE.map((note, i) => ({ at: E.toot + i * E.note, effect: 'jug', step: note }))
      if (result.best) events.push({ at: E.toot + 4 * E.note + 120, effect: 'proper' })
      if (lifts.length > 1 && E.sum > 0) events.push({ at: E.sum, effect: 'write' })
      events.push({ at: E.answer, effect: 'write' }, { at: E.roll, effect: 'windup' })
      if (load.trucks > 4) events.push({ at: E.roll + 520, effect: 'windup' })
    }
    tell(
      [
        THE_END(board.left),
        ...(done.length > 1 ? [`${WRITE.sum(done, board.each)}.`] : []),
        `${WRITE.answer(load, board.each, board.left)}.`,
      ].join(' '),
    )
    env.save(st) // now, so leaving while the trucks toot keeps it
    page.relayout()
    if (at && at !== 'learn') focusOn('go')
  }

  /* ───────── the leftovers (LD-15) ───────── */
  /** They are still to come: some are left, from level 4, and the trucks are on their way. */
  const waitsForLeft = () => phase === 'show' && !left && writes(job.round.level) && board.left > 0
  /** When the trucks have rolled off. */
  const leftAt = () => (calm ? SOON.roll + 100 : over(board.load.trucks, SOON) - 150)
  function showLeft() {
    left = { at: newLeftovers(cargo, env.random), from: clock(), again: false, play: null }
    cargo = left.at.cargo
    line = { kind: 'asks', text: CARGO[cargo].asks, from: clock(), to: Infinity }
    moved = clock()
    play('hover')
    tell(NAME.leftovers(cargo, left.at.signs))
    drawKeys()
    again('work', 'live')
  }
  /** One of the signs: what comes of it plays, and then it is settled, or it all goes back and that sign is gone. */
  function pickSign(way) {
    if (!left || !choosing({ ...left.at, play: left.play })) return
    const t0 = clock(),
      fits = FITS[cargo] === way,
      say = calm ? 0 : LEFT.says
    left = { ...left, at: choose(left.at, way), play: { way, t0, fits } }
    line = { kind: fits ? 'fits' : 'silly', text: CARGO[cargo][way], from: t0 + say, to: Infinity }
    moved = t0
    play('press')
    const at = (ms, effect, note) =>
        events.push({ at: t0 - began + ms, effect, ...(note === undefined ? {} : { step: note }) }),
      ends = fits ? 'proper' : 'wobble'
    events = []
    if (calm) at(0, ends)
    else {
      if (way === 'trip') {
        at(40, 'windup')
        for (let i = 0; i < Math.min(5, board.left); i++) at(600 + i * 90, 'clack')
      } else if (way === 'share') {
        at(80, 'creak')
        for (let i = 0; i < 5; i++) at(420 + i * 130, 'clack')
      }
      at(LEFT.says, ends)
      if (way === 'trip' && fits) at(LEFT.says + 120, 'windup')
      if (!fits) at(LEFT.play, 'back')
      events.sort((a, b) => a.at - b.at)
    }
    tell(CARGO[cargo][way])
    // After the one that fits no sign is left, and the keys go to the next load.
    if (fits && focused()?.startsWith('sign')) focusOn('go')
    drawKeys()
    again('work', 'live')
  }
  /** True while one of the scenes moves. */
  function playLeft() {
    if (!left) return false
    const { play: p, from, again: back } = left
    if (!p) return clock() - from < (back ? 0 : LEFT.up) + LEFT.rise + 260
    const t = clock() - p.t0
    if (p.fits) return t < LEFT.play + 60
    if (t < (calm ? LEFT.hold : LEFT.play + LEFT.back)) return true
    const at = focused()
    left = { ...left, from: clock(), again: true, play: null }
    moved = clock()
    drawKeys()
    // The sign the keys were on is gone, and they go to the next one that stands.
    if (at?.startsWith('sign')) focusOn(`sign-${left.at.signs[0]}`)
    again('work', 'live')
    return true
  }

  /** LD-09: the next load, or this one again. What was still to come is cut short. */
  function goOn(same) {
    const byKey = ['go', 'again'].includes(focused())
    play('press')
    const next = same && !dayTurned ? end.again : nextJob(st, env.random)
    dayTurned = false
    open(next)
    if (byKey) focusOn(able() ? 'lever' : `wheel-${String(nextWheel())}`)
  }
  /** WF-11: one more tap on the lever, just as it turns into something else. */
  const tooSoon = () => phase === 'show' && clock() - began < SETTLE

  /* ───────── the player's moves ───────── */
  /** What Mary says goes at the first touch, once the player can do something. */
  function hush() {
    if (line && turns()) line.to = Math.min(line.to, clock() + (calm ? 0 : FADE))
  }
  /** The round goes on: what Mary says and the opening line fade, and what points at the next thing goes. */
  function begin() {
    const p = pointer()
    if (p?.hand && p.t >= 0) shown.add(nameOfMove(p.move))
    moved = clock()
    hush()
    if (touched) return
    touched = true
    faded = calm ? 0 : 1
  }
  /** What is on the wheels is written as they turn. */
  function set() {
    if (!turns()) return
    begin()
    count = null
    const next = turnTo(board, counter.number)
    if (next !== board) {
      play('peg')
      board = next
      // LD-20: once a number is written the sum is there to be written in.
      if (writing(board)) told = null
      keep()
      drawKeys()
    }
    if (stillOff()) countTruck()
    again('work', 'live')
  }
  /** While a truck is counted that has been said instead. */
  const sayNumber = () =>
    count === null && tell((atPlates() ? NAME.plates : NAME.number)(counter.number))

  /* ───────── a finger ───────── */
  function target(p) {
    if (inside(p, M.learn, 2)) return { press: 'learn' }
    if (phase === 'show') {
      if (inside(p, M.go, 3)) return { press: 'go' }
      if (inside(p, M.again, 3)) return { press: 'again' }
      const i = left && !left.play ? signsAt(M).findIndex((b) => inside(p, b, 3)) : -1
      return left?.at.signs.includes(WAYS[i]) ? { press: WAYS[i] } : {}
    }
    if (atPlates() && inside(p, M.lever, 4))
      return turns() && (canSend(board) || stillOff()) ? { press: 'send' } : {}
    if (inside(p, M.lever, 4))
      return phase === 'lift'
        ? { later: 'lever' }
        : turns() && canPull(board)
          ? { lever: true }
          : {}
    const on = wheelAt(M.counter, p)
    if (!on || ending !== null) return {}
    // LD-19: while the crane works nobody can know which wheels the next problem leaves open.
    return phase === 'lift' ? { later: on } : isOpen(on.wheel) ? on : {}
  }
  const resting = ({ press, lever: on, wheel, later }) =>
    !press && !on && !later && wheel === undefined
  function down(e) {
    // A thumb that only holds the phone stops nobody.
    if ((D && !resting(D.hit)) || e.button > 0) return
    const p = { x: e.clientX, y: e.clientY }
    const hit = tooSoon() ? {} : target(p),
      points = pointer()
    // A touch anywhere is something done: what points at the next thing goes, and comes back in its time.
    if (points?.hand && points.t >= 0) shown.add(nameOfMove(points.move))
    moved = clock()
    D = { id: e.pointerId, start: p, hit, far: false, most: 0, k: 0 }
    page.hold(e)
    // What Mary says of a number that was off stays as long as it stands there.
    if (!stillOff()) hush()
    take()
    again('work', 'live')
  }
  function take() {
    if (D.hit.wheel !== undefined) {
      counter.grab(D.hit.wheel)
      count = null
    }
    if (D.hit.lever) play('lift')
  }
  /** A finger that came a moment too soon has what it is on once that is free, from where it is now. */
  function ripe(p) {
    const { later: on } = D.hit
    if (!on || !turns()) return
    const hit =
      on !== 'lever' ? (isOpen(on.wheel) ? on : {}) : canPull(board) ? { lever: true } : {}
    D = { ...D, start: p, far: false, most: 0, hit }
    take()
  }
  function moveTo(e) {
    if (!D || e.pointerId !== D.id) return
    ripe({ x: e.clientX, y: e.clientY })
    const dx = e.clientX - D.start.x,
      dy = e.clientY - D.start.y
    D.most = Math.max(D.most, Math.hypot(dx, dy))
    if (D.most > TAP) D.far = true
    if (!D.far) return
    if (D.hit.wheel !== undefined) {
      if (counter.drag(dy / M.counter.pitch)) D.turned = true
      set()
    }
    if (D.hit.later === 'lever' && pulled(M, dy) >= FIRES) {
      D = null
      return later()
    }
    if (D.hit.lever) {
      D.k = pulled(M, dy)
      again('work')
      if (D.k >= FIRES) {
        D = null
        pullLever({ tap: false })
      }
    }
  }
  function up(e) {
    if (!D || e.pointerId !== D.id) return
    const p = { x: e.clientX, y: e.clientY }
    if (D.most <= SLIP) ripe(p)
    const { hit, far, most, k, start } = D
    if (hit.wheel !== undefined) {
      letWheelGo(counter, D)
      D = null
      set()
      return sayNumber()
    }
    D = null
    again('work', 'live')
    if (hit.later) {
      const slid = p.y - start.y,
        { wheel, by } = hit.later
      if (hit.later === 'lever') return most > SLIP ? undefined : later()
      // A swipe turns it as far as it would have, and by one at least.
      const turns =
        most <= SLIP
          ? by
          : Math.sign(slid) * Math.max(1, Math.round(Math.abs(slid) / M.counter.pitch))
      return turns ? later(() => counter.turn(wheel, turns), wheel) : undefined
    }
    if (hit.lever) {
      // A tap pulls it, one that slid a little too. Let go halfway, it swings back and nothing is lifted.
      if (most <= SLIP && inside(p, M.lever, SLIP)) return pullLever()
      sprung = { from: k, t0: clock() - SPRING / 4, tap: false }
      return play('back')
    }
    if (!hit.press || (far && target(p).press !== hit.press)) return
    if (hit.press === 'learn') page.openLesson()
    else if (hit.press === 'send') sendOff()
    else if (WAYS.includes(hit.press)) pickSign(hit.press)
    else goOn(hit.press === 'again')
  }
  /** The finger was taken away: everything is as it was. */
  function cancel() {
    if (!D) return
    if (D.hit.wheel !== undefined) {
      counter.release()
      set()
    }
    if (D.hit.lever && D.k) sprung = { from: D.k, t0: clock() - SPRING / 4, tap: false }
    D = null
    if (count === null && stillOff()) countTruck()
    again('work', 'live')
  }

  /* ───────── the same moves from a keyboard (LD-06, CW-03, GF-31) ───────── */
  function keyList(put) {
    put('learn', LABEL.learnHow, M.learn, page.openLesson)
    if (phase === 'show') {
      const act = (same) => () => tooSoon() || goOn(same)
      put('go', LABEL.next, M.go, act(false))
      put('again', LABEL.again, M.again, act(true))
      // LD-15: the signs are buttons too. While one plays none does anything, and the focus stays where it is.
      if (left)
        signsAt(M).forEach((b, i) => {
          const way = WAYS[i],
            waits = !!left.play
          if (left.at.signs.includes(way) || (left.play?.way === way && !left.play.fits))
            put(`sign-${way}`, SIGN[way], b, () => pickSign(way), { waits })
        })
      return
    }
    // While the crane works nothing here does anything, but nothing goes, so the focus stays where it is.
    const waits = !turns(),
      free = openWheels(board)
    wheelKeys(put, page, counter, {
      names: WHEEL,
      name: NAME.wheel,
      waits,
      early: (i, turn) => later(turn, i),
      // LD-05: a shut wheel can't be turned. Its shutter rolls once the crane is done.
      shut: (i) => !waits && !free[i],
      turned() {
        set()
        sayNumber()
      },
      // LD-06: the space bar is the lever's, wherever the keys are.
      key(e) {
        if (e.key !== ' ') return false
        e.preventDefault()
        if (!e.repeat) press()
        return true
      },
    })
    put('lever', (atPlates() ? NAME.send : NAME.lever)(board.set), M.lever, press, {
      waits,
      off: !able() && !waits,
    })
  }

  // The space bar pulls the lever from a wheel too, so it must not turn the wheel as it comes up, and it does with the keys on
  // nothing at all.
  page.scope.document
    .getElementById('keys')
    .addEventListener(
      'keyup',
      (e) => e.key === ' ' && focused()?.startsWith('wheel') && e.preventDefault(),
      { signal: page.scope.signal },
    )
  page.scope.addEventListener('keydown', (e) => {
    const { activeElement: at, body } = page.scope.page
    if (e.key !== ' ' || e.repeat || (at && at !== body) || page.game.covered()) return
    e.preventDefault()
    press()
  })

  const jobOf = ({ round, first, counts }) => ({ round, first, counts })
  const kept = st.unfinished,
    was = kept && boardOf(kept)
  if (was) open(jobOf(kept), was, false)
  else openNext()
  page.begun()

  return {
    ...page.game,
    /** Back at the front, maybe on a later day. */
    front: newDay,
    /** About to be left or put away: the lever goes back up first. */
    rest() {
      cancel()
      keep()
    },
  }
}
